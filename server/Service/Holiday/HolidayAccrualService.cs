using Infrastructure.Entities;
using LinqToDB;
using LinqToDB.Async;
using LinqToDB.Data;
using Service.Accountant;

namespace Service.Holiday;

public sealed class HolidayAccrualService(DataConnection database)
{
    public async Task<OrdinaryAccrualResult> AccrueOrdinaryAsync(Guid employeeId, DateOnly asOf, CancellationToken ct)
    {
        if (asOf > DateOnly.FromDateTime(DateTime.UtcNow))
            throw new ArgumentException("Future accrual cannot be persisted.", nameof(asOf));
        using var transaction = await database.BeginTransactionAsync(System.Data.IsolationLevel.ReadCommitted, ct);
        foreach (var resource in new[] { "HolidayRules", "WorkingSchedules", "HolidayAccrual" })
        {
            await database.ExecuteAsync($"""
                DECLARE @lockResult int;
                EXEC @lockResult = sys.sp_getapplock
                    @Resource = N'HolidayHelper:{resource}',
                    @LockMode = N'Exclusive',
                    @LockOwner = N'Transaction',
                    @LockTimeout = 15000;
                IF @lockResult < 0
                    THROW 51000, 'Could not acquire holiday accrual lock.', 1;
                """, ct);
        }
        var result = await AccrueOrdinaryCoreAsync(employeeId, asOf, ct);
        await transaction.CommitAsync(ct);
        return result;
    }

    internal async Task<OrdinaryAccrualResult> AccrueOrdinaryCoreAsync(Guid employeeId, DateOnly asOf, CancellationToken ct)
    {
        var employee = await database.GetTable<EmployeeProfile>().FirstOrDefaultAsync(x => x.UserId == employeeId, ct)
            ?? throw new ArgumentException("Employee profile not found.", nameof(employeeId));
        var rules = await database.GetTable<HolidayRule>().ToListAsync(ct);
        var schedules = await database.GetTable<WorkingSchedule>().Where(x => x.EmployeeUserId == employeeId).ToListAsync(ct);
        var days = await (from d in database.GetTable<WorkingScheduleDay>()
                          join s in database.GetTable<WorkingSchedule>() on d.ScheduleId equals s.Id
                          where s.EmployeeUserId == employeeId select d).ToListAsync(ct);
        var accounts = await database.GetTable<HolidayAccount>()
            .Where(x => x.EmployeeUserId == employeeId && x.AccountType == HolidayAccountTypes.Weeks1To5).ToListAsync(ct);
        var entries = await (from e in database.GetTable<HolidayLedgerEntry>()
                             join a in database.GetTable<HolidayAccount>() on e.AccountId equals a.Id
                             where a.EmployeeUserId == employeeId && a.AccountType == HolidayAccountTypes.Weeks1To5 && e.EntryType == "Accrual"
                             select e).ToListAsync(ct);
        return await PersistOrdinaryAsync(employee, asOf, rules, schedules, days, accounts, entries, ct);
    }

    internal async Task<OrdinaryAccrualResult> PersistOrdinaryAsync(EmployeeProfile employee, DateOnly asOf,
        List<HolidayRule> rules, List<WorkingSchedule> schedules, List<WorkingScheduleDay> days,
        List<HolidayAccount> allAccounts, List<HolidayLedgerEntry> allEntries, CancellationToken ct)
    {
        var employeeId = employee.UserId;
        var segments = HolidayAccrualCalculator.CalculateOrdinary(employee.EmploymentStartDate, asOf, rules, schedules, days);
        var accounts = allAccounts.Where(x => x.AccountType == HolidayAccountTypes.Weeks1To5).ToList();
        var accountIds = accounts.Select(x => x.Id).ToHashSet();
        var entries = allEntries.Where(x => accountIds.Contains(x.AccountId) && x.EntryType == "Accrual").ToList();
        var accountsCreated = 0;
        var entriesCreated = 0;
        decimal hoursAdded = 0;
        foreach (var segment in segments)
        {
            var account = accounts.SingleOrDefault(x => x.EarningStart == segment.EarningStart);
            if (account is null)
            {
                if (accounts.Any(x => x.EarningStart <= segment.EarningEnd && x.EarningEnd >= segment.EarningStart))
                    throw new InvalidOperationException("Existing earning periods overlap the calculated account.");
                account = new HolidayAccount
                {
                    Id = Guid.NewGuid(), EmployeeUserId = employeeId, AccountType = HolidayAccountTypes.Weeks1To5,
                    EarningStart = segment.EarningStart, EarningEnd = segment.EarningEnd,
                    UsageStart = segment.EarningStart, UsageEnd = segment.UsageEnd, RuleId = segment.RuleId
                };
                await database.InsertAsync(account, token: ct);
                accounts.Add(account);
                allAccounts.Add(account);
                accountsCreated++;
            }
            if (account.EarningEnd != segment.EarningEnd || account.UsageEnd != segment.UsageEnd || account.UsageStart != segment.EarningStart)
                throw new InvalidOperationException("Existing holiday account has different period boundaries.");
            var existing = entries.SingleOrDefault(x => x.AccountId == account.Id && x.EffectiveDate == segment.EffectiveDate);
            if (existing is not null)
            {
                if (existing.Hours != segment.Hours || existing.RuleId != segment.RuleId || existing.ScheduleId != segment.ScheduleId)
                    throw new InvalidOperationException("Existing accrual differs from calculated history.");
                continue;
            }
            var entry = new HolidayLedgerEntry
            {
                Id = Guid.NewGuid(), AccountId = account.Id, EffectiveDate = segment.EffectiveDate,
                EntryType = "Accrual", Hours = segment.Hours, RuleId = segment.RuleId,
                ScheduleId = segment.ScheduleId, CreatedAtUtc = DateTime.UtcNow
            };
            await database.InsertAsync(entry, token: ct);
            entries.Add(entry);
            allEntries.Add(entry);
            entriesCreated++;
            hoursAdded += entry.Hours;
        }
        return new(accountsCreated, entriesCreated, hoursAdded);
    }

    public async Task<Week6AccrualResult> AccrueWeek6Async(Guid employeeId, DateOnly asOf, CancellationToken ct)
    {
        if (asOf > DateOnly.FromDateTime(DateTime.UtcNow))
            throw new ArgumentException("Future accrual cannot be persisted.", nameof(asOf));
        using var transaction = await database.BeginTransactionAsync(System.Data.IsolationLevel.ReadCommitted, ct);
        foreach (var resource in new[] { "HolidayRules", "WorkingSchedules", "HolidayAccrual" })
        {
            await database.ExecuteAsync($"""
                DECLARE @lockResult int;
                EXEC @lockResult = sys.sp_getapplock
                    @Resource = N'HolidayHelper:{resource}',
                    @LockMode = N'Exclusive',
                    @LockOwner = N'Transaction',
                    @LockTimeout = 15000;
                IF @lockResult < 0
                    THROW 51000, 'Could not acquire holiday accrual lock.', 1;
                """, ct);
        }
        var result = await AccrueWeek6CoreAsync(employeeId, asOf, ct);
        await transaction.CommitAsync(ct);
        return result;
    }

    internal async Task<Week6AccrualResult> AccrueWeek6CoreAsync(Guid employeeId, DateOnly asOf, CancellationToken ct)
    {
        var employee = await database.GetTable<EmployeeProfile>().FirstOrDefaultAsync(x => x.UserId == employeeId, ct)
            ?? throw new ArgumentException("Employee profile not found.", nameof(employeeId));
        var rules = await database.GetTable<HolidayRule>().ToListAsync(ct);
        var schedules = await database.GetTable<WorkingSchedule>().Where(x => x.EmployeeUserId == employeeId).ToListAsync(ct);
        var days = await (from d in database.GetTable<WorkingScheduleDay>()
                          join s in database.GetTable<WorkingSchedule>() on d.ScheduleId equals s.Id
                          where s.EmployeeUserId == employeeId select d).ToListAsync(ct);
        var accounts = await database.GetTable<HolidayAccount>()
            .Where(x => x.EmployeeUserId == employeeId && x.AccountType == HolidayAccountTypes.Week6).ToListAsync(ct);
        var entries = await (from e in database.GetTable<HolidayLedgerEntry>()
                             join a in database.GetTable<HolidayAccount>() on e.AccountId equals a.Id
                             where a.EmployeeUserId == employeeId && a.AccountType == HolidayAccountTypes.Week6 && e.EntryType == "Accrual"
                             select e).ToListAsync(ct);
        return await PersistWeek6Async(employee, asOf, rules, schedules, days, accounts, entries, ct);
    }

    internal async Task<Week6AccrualResult> PersistWeek6Async(EmployeeProfile employee, DateOnly asOf,
        List<HolidayRule> rules, List<WorkingSchedule> schedules, List<WorkingScheduleDay> days,
        List<HolidayAccount> allAccounts, List<HolidayLedgerEntry> allEntries, CancellationToken ct)
    {
        var employeeId = employee.UserId;
        var segments = HolidayAccrualCalculator.CalculateWeek6(employee.EmploymentStartDate, asOf, rules, schedules, days);
        var accounts = allAccounts.Where(x => x.AccountType == HolidayAccountTypes.Week6).ToList();
        var accountIds = accounts.Select(x => x.Id).ToHashSet();
        var entries = allEntries.Where(x => accountIds.Contains(x.AccountId) && x.EntryType == "Accrual").ToList();
        var accountsCreated = 0;
        var entriesCreated = 0;
        decimal hoursAdded = 0;
        foreach (var segment in segments)
        {
            var account = accounts.SingleOrDefault(x => x.EarningStart == segment.EarningStart);
            if (account is null)
            {
                if (accounts.Any(x => x.EarningStart <= segment.EarningEnd && x.EarningEnd >= segment.EarningStart))
                    throw new InvalidOperationException("Existing earning periods overlap the calculated account.");
                account = new HolidayAccount
                {
                    Id = Guid.NewGuid(), EmployeeUserId = employeeId, AccountType = HolidayAccountTypes.Week6,
                    EarningStart = segment.EarningStart, EarningEnd = segment.EarningEnd,
                    UsageStart = segment.UsageStart, UsageEnd = segment.UsageEnd, RuleId = segment.RuleId
                };
                await database.InsertAsync(account, token: ct);
                accounts.Add(account);
                allAccounts.Add(account);
                accountsCreated++;
            }
            if (account.EarningEnd != segment.EarningEnd || account.UsageEnd != segment.UsageEnd || account.UsageStart != segment.UsageStart)
                throw new InvalidOperationException("Existing holiday account has different period boundaries.");
            var existing = entries.SingleOrDefault(x => x.AccountId == account.Id && x.EffectiveDate == segment.EffectiveDate);
            if (existing is not null)
            {
                if (existing.Hours != segment.Hours || existing.RuleId != segment.RuleId || existing.ScheduleId != segment.ScheduleId)
                    throw new InvalidOperationException("Existing accrual differs from calculated history.");
                continue;
            }
            var entry = new HolidayLedgerEntry
            {
                Id = Guid.NewGuid(), AccountId = account.Id, EffectiveDate = segment.EffectiveDate,
                EntryType = "Accrual", Hours = segment.Hours, RuleId = segment.RuleId,
                ScheduleId = segment.ScheduleId, CreatedAtUtc = DateTime.UtcNow
            };
            await database.InsertAsync(entry, token: ct);
            entries.Add(entry);
            allEntries.Add(entry);
            entriesCreated++;
            hoursAdded += entry.Hours;
        }
        return new(accountsCreated, entriesCreated, hoursAdded);
    }
}
