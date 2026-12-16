using Infrastructure.Entities;
using LinqToDB;
using LinqToDB.Async;
using LinqToDB.Data;
using Service.Accountant;

namespace Service.Holiday;

public sealed class HolidayBalanceService(DataConnection database, HolidayAccrualService accrual)
{
    private sealed record Segment(string Type, DateOnly Date, DateOnly Start, DateOnly End,
        DateOnly UsageStart, DateOnly UsageEnd, Guid Rule, Guid Schedule, decimal Hours);
    private sealed record Allocation(HolidayRequestAllocation Item, HolidayRequest Request);

    public async Task<HolidayBalanceResult?> GetAsync(Guid employeeId, DateOnly asOf, CancellationToken ct)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        if (asOf < today || asOf > today.AddYears(2))
            throw new ArgumentException("Choose today or a date within the next two years.");
        using var tx = await database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable, ct);
        await LockAsync(ct);
        var result = await GetCoreAsync(employeeId, asOf, today, ct);
        await tx.CommitAsync(ct);
        return result;
    }

    // Load the batch under the same locks and isolation used for individual balances.
    public async Task<IReadOnlyDictionary<Guid, HolidayBalanceResult>> GetManyAsync(
        IEnumerable<Guid> employeeIds, DateOnly asOf, CancellationToken ct)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        if (asOf < today || asOf > today.AddYears(2))
            throw new ArgumentException("Choose today or a date within the next two years.");
        var ids = employeeIds.Distinct().ToArray();
        var results = new Dictionary<Guid, HolidayBalanceResult>();
        if (ids.Length == 0) return results;

        using var tx = await database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable, ct);
        await LockAsync(ct);
        var rules = await database.GetTable<HolidayRule>().ToListAsync(ct);
        // Bound the size of SQL IN predicates without releasing transaction locks.
        foreach (var batch in ids.Chunk(500))
        {
            var employees = await database.GetTable<EmployeeProfile>()
                .Where(x => batch.Contains(x.UserId)).ToListAsync(ct);
            var schedules = await database.GetTable<WorkingSchedule>()
                .Where(x => batch.Contains(x.EmployeeUserId)).ToListAsync(ct);
            var days = await (from d in database.GetTable<WorkingScheduleDay>()
                              join s in database.GetTable<WorkingSchedule>() on d.ScheduleId equals s.Id
                              where batch.Contains(s.EmployeeUserId) select d).ToListAsync(ct);
            var accounts = await database.GetTable<HolidayAccount>()
                .Where(x => batch.Contains(x.EmployeeUserId)).ToListAsync(ct);
            var ledger = await (from e in database.GetTable<HolidayLedgerEntry>()
                                join a in database.GetTable<HolidayAccount>() on e.AccountId equals a.Id
                                where batch.Contains(a.EmployeeUserId) select e).ToListAsync(ct);
            var requests = await database.GetTable<HolidayRequest>()
                .Where(x => batch.Contains(x.EmployeeUserId)).ToListAsync(ct);
            var allocations = await database.GetTable<HolidayRequestAllocation>()
                .Where(x => batch.Contains(x.EmployeeUserId)).ToListAsync(ct);

            var transfers = await database.GetTable<HolidayTransfer>()
                .Where(x => batch.Contains(x.EmployeeUserId) && x.Status == "Approved").ToListAsync(ct);
            var transfersByEmployee = transfers.ToLookup(x => x.EmployeeUserId);
            var profilesById = employees.ToDictionary(x => x.UserId);
            var schedulesByEmployee = schedules.ToLookup(x => x.EmployeeUserId);
            var daysBySchedule = days.ToLookup(x => x.ScheduleId);
            var accountsByEmployee = accounts.ToLookup(x => x.EmployeeUserId);
            var ledgerByAccount = ledger.ToLookup(x => x.AccountId);
            var requestsByEmployee = requests.ToLookup(x => x.EmployeeUserId);
            var allocationsByEmployee = allocations.ToLookup(x => x.EmployeeUserId);
            foreach (var id in batch)
            {
                ct.ThrowIfCancellationRequested();
                if (!profilesById.TryGetValue(id, out var employee)) continue;
                var employeeSchedules = schedulesByEmployee[id].ToList();
                var employeeDays = employeeSchedules.SelectMany(x => daysBySchedule[x.Id]).ToList();
                var employeeAccounts = accountsByEmployee[id].ToList();
                var employeeLedger = employeeAccounts.SelectMany(x => ledgerByAccount[x.Id]).ToList();
                await accrual.PersistOrdinaryAsync(employee, today, rules, employeeSchedules, employeeDays,
                    employeeAccounts, employeeLedger, ct);
                await accrual.PersistWeek6Async(employee, today, rules, employeeSchedules, employeeDays,
                    employeeAccounts, employeeLedger, ct);
                results.Add(id, await CalculateValidatedAsync(employee, asOf, today, rules, employeeSchedules,
                    employeeDays, employeeAccounts, employeeLedger, requestsByEmployee[id].ToList(),
                    allocationsByEmployee[id].ToList(), false, true, ct, transfersByEmployee[id].ToList()));
            }
        }
        await tx.CommitAsync(ct);
        return results;
    }

    internal async Task LockAsync(CancellationToken ct)
    {
        foreach (var resource in new[]
                 {
                     "HolidayRules",
                     "WorkingSchedules",
                     "HolidayAccrual",
                     "NonWorkingDays",
                     "HolidayRequests"
                 })
        {
            await database.ExecuteAsync($"""
                                         DECLARE @lockResult int;
                                         DECLARE @resource nvarchar(255) =
                                             N'HolidayHelper:{resource}';

                                         EXEC @lockResult = sys.sp_getapplock
                                             @Resource = @resource,
                                             @LockMode = N'Exclusive',
                                             @LockOwner = N'Transaction',
                                             @LockTimeout = 15000;

                                         IF @lockResult < 0
                                         BEGIN
                                             DECLARE @message nvarchar(2048) =
                                                 CONCAT(
                                                     N'Could not acquire holiday balance lock: ',
                                                     @resource,
                                                     N'. SQL lock result: ',
                                                     @lockResult
                                                 );

                                             THROW 51000, @message, 1;
                                         END;
                                         """, ct);
        }
    }

    // Caller owns the transaction and must acquire LockAsync first.
    internal async Task<HolidayBalanceResult?> GetCoreAsync(Guid employeeId, DateOnly asOf, DateOnly today, CancellationToken ct, bool holidayDateBasis = false, bool persist = true)
    {
        var employee = await database.GetTable<EmployeeProfile>().FirstOrDefaultAsync(x => x.UserId == employeeId, ct);
        if (employee is null) return null;
        var rules = await database.GetTable<HolidayRule>().ToListAsync(ct);
        var schedules = await database.GetTable<WorkingSchedule>().Where(x => x.EmployeeUserId == employeeId).ToListAsync(ct);
        var days = await (from d in database.GetTable<WorkingScheduleDay>()
                          join s in database.GetTable<WorkingSchedule>() on d.ScheduleId equals s.Id
                          where s.EmployeeUserId == employeeId select d).ToListAsync(ct);
        var accounts = await database.GetTable<HolidayAccount>().Where(x => x.EmployeeUserId == employeeId).ToListAsync(ct);
        var ledger = await (from e in database.GetTable<HolidayLedgerEntry>()
                            join a in database.GetTable<HolidayAccount>() on e.AccountId equals a.Id
                            where a.EmployeeUserId == employeeId select e).ToListAsync(ct);
        // Reuse the transaction's loaded data for both accrual types and balance calculation.
        if (persist)
        {
            await accrual.PersistOrdinaryAsync(employee, today, rules, schedules, days, accounts, ledger, ct);
            await accrual.PersistWeek6Async(employee, today, rules, schedules, days, accounts, ledger, ct);
        }
        var requests = await database.GetTable<HolidayRequest>().Where(x => x.EmployeeUserId == employeeId).ToListAsync(ct);
        var allocations = await database.GetTable<HolidayRequestAllocation>().Where(x => x.EmployeeUserId == employeeId).ToListAsync(ct);
        var transfers = await database.GetTable<HolidayTransfer>().Where(x => x.EmployeeUserId == employeeId && x.Status == "Approved").ToListAsync(ct);
        return await CalculateValidatedAsync(employee, asOf, today, rules, schedules, days, accounts, ledger,
            requests, allocations, holidayDateBasis, persist, ct, transfers);
    }

    private async Task<HolidayBalanceResult> CalculateValidatedAsync(EmployeeProfile employee, DateOnly asOf, DateOnly today,
        List<HolidayRule> rules, List<WorkingSchedule> schedules, List<WorkingScheduleDay> days,
        List<HolidayAccount> accounts, List<HolidayLedgerEntry> ledger, List<HolidayRequest> requests,
        List<HolidayRequestAllocation> allocations, bool holidayDateBasis, bool persist, CancellationToken ct, List<HolidayTransfer>? transfers = null)
    {
        foreach (var request in requests.Where(x => x.Status != HolidayRequestStatuses.Declined && x.Status != HolidayRequestStatuses.Cancelled))
            if (allocations.Where(x => x.RequestId == request.Id).Sum(x => x.Hours) != request.RequestedHours)
                throw new InvalidOperationException("Holiday request allocations are incomplete.");
        return await CalculateAsync(employee, asOf, today, rules, schedules, days, accounts, ledger, requests, allocations, holidayDateBasis, persist, ct, transfers);
    }

    internal async Task<HolidayBalanceResult> CalculateAsync(EmployeeProfile employee, DateOnly asOf, DateOnly today,
        List<HolidayRule> rules, List<WorkingSchedule> schedules, List<WorkingScheduleDay> days,
        List<HolidayAccount> accounts, List<HolidayLedgerEntry> ledger, List<HolidayRequest> requests,
        List<HolidayRequestAllocation> allocations, bool holidayDateBasis, bool persist, CancellationToken ct, List<HolidayTransfer>? transfers = null)
    {
        var segments = HolidayAccrualCalculator.CalculateOrdinary(employee.EmploymentStartDate, asOf, rules, schedules, days)
            .Select(x => new Segment(HolidayAccountTypes.Weeks1To5, x.EffectiveDate, x.EarningStart, x.EarningEnd, x.EarningStart, x.UsageEnd, x.RuleId, x.ScheduleId, x.Hours))
            .Concat(HolidayAccrualCalculator.CalculateWeek6(employee.EmploymentStartDate, asOf, rules, schedules, days)
            .Select(x => new Segment(HolidayAccountTypes.Week6, x.EffectiveDate, x.EarningStart, x.EarningEnd, x.UsageStart, x.UsageEnd, x.RuleId, x.ScheduleId, x.Hours))).ToList();
        var keys = segments.Select(x => (Type: x.Type, Start: x.Start))
            .Concat(accounts.Select(x => (Type: x.AccountType, Start: x.EarningStart))).Distinct();
        var result = new List<HolidayAccountBalance>();
        var weekly = days.GroupBy(x => x.ScheduleId).ToDictionary(x => x.Key,
            x => HolidayBalanceConversionCalculator.CalculateWeeklyHours(x));
        var ordered = schedules.OrderBy(x => x.EffectiveFrom).ToArray();
        WorkingSchedule ScheduleAt(DateOnly date) => ordered.Last(x => x.EffectiveFrom <= date);
        HolidayRule RuleAt(DateOnly date) => rules.Where(x => x.EffectiveFrom <= date).MaxBy(x => x.EffectiveFrom)
            ?? throw new InvalidOperationException("No applicable holiday rule.");
        foreach (var key in keys)
        {
            var account = accounts.SingleOrDefault(x => x.AccountType == key.Type && x.EarningStart == key.Start);
            var earned = segments.Where(x => x.Type == key.Type && x.Start == key.Start).ToList();
            var first = earned.FirstOrDefault();
            var end = account?.EarningEnd ?? first!.End;
            var usageStart = account?.UsageStart ?? first!.UsageStart;
            var usageEnd = account?.UsageEnd ?? first!.UsageEnd;
            var items = allocations.Where(x => account != null && x.AccountId == account.Id)
                .Select(x => new Allocation(x, requests.Single(r => r.Id == x.RequestId))).ToList();
            decimal balance = 0, accrued = 0, adjustment = 0, approved = 0, reserved = 0;
            var debits = new Dictionary<Guid, decimal>();
            // Actual holiday debits occur on the holiday date, never the booking date.
            // Declined requests have no active allocation. Existing historical ledger
            // adjustments are checked rather than silently rewritten.
            items = items.Where(x => x.Request.Status != HolidayRequestStatuses.Declined && x.Request.Status != HolidayRequestStatuses.Cancelled).ToList();
            var movements = (transfers ?? new List<HolidayTransfer>()).Where(t => account != null && t.Status == "Approved" && t.DecidedAtUtc.HasValue && (t.SourceAccountId == account.Id || t.TargetAccountId == account.Id)).ToList();
            var dates = earned.Select(x => AvailableOn(x.Date))
                .Concat(ordered.Skip(1).Select(x => x.EffectiveFrom))
                .Concat(items.Select(x => x.Item.HolidayDate))
                .Concat(movements.Select(t => DateOnly.FromDateTime(t.DecidedAtUtc!.Value)))
                .Where(x => x <= asOf && x <= usageEnd).Distinct().OrderBy(x => x);
            foreach (var date in dates)
            {
                decimal delta = 0;
                var transition = Array.FindIndex(ordered, x => x.EffectiveFrom == date);
                if (transition > 0)
                {
                    var oldHours = weekly[ordered[transition - 1].Id];
                    var newHours = weekly[ordered[transition].Id];
                    var converted = HolidayBalanceConversionCalculator.Calculate(balance, oldHours, newHours);
                    delta += converted.AdjustmentHours;
                    balance = converted.ConvertedHours;
                    foreach (var id in debits.Keys.ToArray())
                        debits[id] = HolidayBalanceConversionCalculator.Calculate(debits[id], oldHours, newHours).ConvertedHours;
                }
                foreach (var segment in earned.Where(x => AvailableOn(x.Date) == date))
                {
                    accrued += segment.Hours;
                    var converted = HolidayBalanceConversionCalculator.Calculate(segment.Hours, weekly[segment.Schedule], weekly[ScheduleAt(date).Id]);
                    balance += converted.ConvertedHours;
                    delta += converted.AdjustmentHours;
                }
                foreach (var item in items.Where(x => x.Item.HolidayDate == date))
                {
                    balance -= item.Item.Hours;
                    debits.Add(item.Item.Id, item.Item.Hours);
                }
                foreach (var movement in movements.Where(t => DateOnly.FromDateTime(t.DecidedAtUtc!.Value) == date))
                {
                    var hours = HolidayBalanceConversionCalculator.Calculate(movement.Hours, weekly[movement.ScheduleId], weekly[ScheduleAt(date).Id]).ConvertedHours;
                    var signed = movement.SourceAccountId == account!.Id ? -hours : hours;
                    balance += signed;
                    adjustment += signed;
                }
                adjustment += delta;
                if (persist && date <= today && account != null)
                {
                    var existing = ledger.SingleOrDefault(x => x.AccountId == account.Id && x.EffectiveDate == date && x.EntryType == "ScheduleAdjustment");
                    if (existing != null && existing.Hours != delta)
                        throw new InvalidOperationException("Existing schedule adjustment differs from calculated history.");
                    if (existing == null && delta != 0)
                        await database.InsertAsync(new HolidayLedgerEntry { Id = Guid.NewGuid(), AccountId = account.Id,
                            EffectiveDate = date, EntryType = "ScheduleAdjustment", Hours = delta,
                            RuleId = RuleAt(date).Id, ScheduleId = ScheduleAt(date).Id, CreatedAtUtc = DateTime.UtcNow }, token: ct);
                }
            }
            foreach (var item in items)
            {
                if (!debits.TryGetValue(item.Item.Id, out var hours))
                {
                    if (holidayDateBasis || item.Item.HolidayDate <= asOf || asOf < employee.EmploymentStartDate || asOf > usageEnd)
                        continue;
                    // Express a future reservation in the schedule units of the displayed date.
                    hours = HolidayBalanceConversionCalculator.Calculate(item.Item.Hours,
                        weekly[item.Item.ScheduleId], weekly[ScheduleAt(asOf).Id]).ConvertedHours;
                    balance -= hours;
                }
                {
                    if (item.Request.Status == HolidayRequestStatuses.Approved) approved += hours;
                    else if (item.Request.Status == HolidayRequestStatuses.Pending) reserved += hours;
                }
            }
            result.Add(new(account?.Id, key.Type, key.Start, end, usageStart, usageEnd,
                accrued, adjustment, approved, reserved, balance,
                asOf >= usageStart && asOf <= usageEnd ? balance : 0m));
        }
        return new(asOf, asOf > today, result.OrderBy(x => x.AccountType).ThenBy(x => x.UsageEnd).ToArray());
    }

    private static DateOnly AvailableOn(DateOnly date) => new DateOnly(date.Year, date.Month, 1).AddMonths(1);
}
