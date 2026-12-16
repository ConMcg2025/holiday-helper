using Infrastructure.Entities;
using LinqToDB;
using LinqToDB.Async;
using LinqToDB.Data;
using Service.Accountant;

namespace Service.Holiday;

public sealed class HolidayRequestService(DataConnection database, HolidayBalanceService balances)
{
    public async Task<IReadOnlyList<EmployeeHolidayRequestDetails>> GetRequestsAsync(
        Guid employeeId, string? status, CancellationToken ct)
    {
        var query = database.GetTable<HolidayRequest>().Where(x => x.EmployeeUserId == employeeId);
        if (!string.IsNullOrWhiteSpace(status))
        {
            if (!HolidayRequestStatuses.IsKnown(status))
                throw new ArgumentException("Status must be Pending, Approved or Declined.", nameof(status));
            query = query.Where(x => x.Status == status);
        }

        return await query.OrderByDescending(x => x.CreatedAtUtc).ThenBy(x => x.Id)
            .Select(x => new EmployeeHolidayRequestDetails(x.Id, x.AccountType, x.StartDate,
                x.EndDate, x.RequestedHours, x.Status, x.DeclineComment, x.CreatedAtUtc, x.DecidedAtUtc))
            .ToListAsync(ct);
    }

    public async Task<EmployeeHolidayRequestDetails?> GetRequestAsync(
        Guid employeeId, Guid requestId, CancellationToken ct)
    {
        return await database.GetTable<HolidayRequest>()
            .Where(x => x.EmployeeUserId == employeeId && x.Id == requestId)
            .Select(x => new EmployeeHolidayRequestDetails(x.Id, x.AccountType, x.StartDate,
                x.EndDate, x.RequestedHours, x.Status, x.DeclineComment, x.CreatedAtUtc, x.DecidedAtUtc))
            .FirstOrDefaultAsync(ct);
    }


    public async Task<HolidayRequestPreview?> PreviewAsync(
        Guid employeeId,
        string accountType,
        DateOnly startDate,
        DateOnly endDate,
        CancellationToken ct)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        if (accountType is not (
            HolidayAccountTypes.Weeks1To5 or
            HolidayAccountTypes.Week6))
            throw new ArgumentException("Please choose a valid holiday account");

        if (startDate < today ||
            endDate < startDate ||
            endDate > today.AddYears(2))
            throw new ArgumentException("Please choose valid dates");

        var employee = await database.GetTable<EmployeeProfile>()
            .FirstOrDefaultAsync(x => x.UserId == employeeId, ct);

        if (employee is null)
            return null;

        if (startDate < employee.EmploymentStartDate)
            throw new ArgumentException("Holiday precedes employment..?");

        var schedules = await database.GetTable<WorkingSchedule>()
            .Where(x => x.EmployeeUserId == employeeId)
            .ToListAsync(ct);

        var days = await (
            from d in database.GetTable<WorkingScheduleDay>()
            join s in database.GetTable<WorkingSchedule>()
                on d.ScheduleId equals s.Id
            where s.EmployeeUserId == employeeId
            select d
        ).ToListAsync(ct);

        var rules = await database.GetTable<HolidayRule>()
            .ToListAsync(ct);

        var calendar = await database.GetTable<NonWorkingDay>()
            .Where(x =>
                x.CalendarDate >= startDate &&
                x.CalendarDate <= endDate)
            .ToListAsync(ct);

        var requests = await database.GetTable<HolidayRequest>()
            .Where(x => x.EmployeeUserId == employeeId)
            .ToListAsync(ct);

        if (requests.Any(x =>
                x.Status != HolidayRequestStatuses.Declined && x.Status != HolidayRequestStatuses.Cancelled &&
                x.StartDate <= endDate &&
                x.EndDate >= startDate))
            throw new ArgumentException(
                "An already active holiday request overlaps these dates");

        WorkingSchedule ScheduleAt(DateOnly date) =>
            schedules.Where(x => x.EffectiveFrom <= date)
                .MaxBy(x => x.EffectiveFrom)
            ?? throw new InvalidOperationException(
                "No applicable working schedule");

        HolidayRule RuleAt(DateOnly date) =>
            rules.Where(x => x.EffectiveFrom <= date)
                .MaxBy(x => x.EffectiveFrom)
            ?? throw new InvalidOperationException(
                "No applicable holiday rule");

        decimal requestedHours = 0;

        for (var date = startDate; date <= endDate; date = date.AddDays(1))
        {
            ct.ThrowIfCancellationRequested();

            if (date.DayOfWeek is
                DayOfWeek.Saturday or DayOfWeek.Sunday)
                continue;

            if (calendar.Where(x =>
                        x.CalendarDate == date &&
                        x.EffectiveFrom <= date)
                    .MaxBy(x => x.EffectiveFrom)?.IsNonWorking == true)
                continue;

            var schedule = ScheduleAt(date);

            var day = days.SingleOrDefault(x =>
                x.ScheduleId == schedule.Id &&
                x.Weekday == (int)date.DayOfWeek);

            if (day is null)
                continue;

            var rule = RuleAt(date);

            if (accountType == HolidayAccountTypes.Week6 &&
                !rule.Week6Enabled)
                throw new ArgumentException(
                    "Sixth-week holiday is disabled on a requested date");

            var hours = decimal.Round(
                (decimal)(day.EndTime - day.StartTime).Ticks /
                TimeSpan.TicksPerHour,
                2,
                MidpointRounding.AwayFromZero);

            if (hours <= 0)
                throw new InvalidOperationException(
                    "Working day has no chargeable hours");

            requestedHours += hours;
        }

        if (requestedHours == 0)
            throw new ArgumentException(
                "The request contains no working days?");

        var balance = await balances.GetAsync(
            employeeId, today, ct);

        if (balance is null)
            return null;

        var availableHours = balance.Accounts
            .Where(x => x.AccountType == accountType)
            .Sum(x => x.AvailableHours);

        return new HolidayRequestPreview(
            accountType,
            startDate,
            endDate,
            requestedHours,
            availableHours,
            availableHours - requestedHours
        );
    }

    public async Task<SubmittedHolidayRequest?> SubmitAsync(Guid employeeId, SubmitHolidayRequest input,
        CancellationToken ct)
    {
        var now = DateTime.UtcNow;
        var today = DateOnly.FromDateTime(now);
        if (input.AccountType is not (HolidayAccountTypes.Weeks1To5 or HolidayAccountTypes.Week6))
            throw new ArgumentException("Choose Weeks1To5 or Week6.");
        if (input.StartDate < today || input.EndDate < input.StartDate || input.EndDate > today.AddYears(2))
            throw new ArgumentException("Choose valid dates within the next two years.");
        using var tx = await database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable, ct);
        await balances.LockAsync(ct);
        var employee = await database.GetTable<EmployeeProfile>().FirstOrDefaultAsync(x => x.UserId == employeeId, ct);
        if (employee is null) return null;
        if (input.StartDate < employee.EmploymentStartDate) throw new ArgumentException("Holiday precedes employment.");
        await balances.GetCoreAsync(employeeId, today, today, ct);
        var rules = await database.GetTable<HolidayRule>().ToListAsync(ct);
        var schedules = await database.GetTable<WorkingSchedule>().Where(x => x.EmployeeUserId == employeeId)
            .ToListAsync(ct);
        var days = await (from d in database.GetTable<WorkingScheduleDay>()
            join s in database.GetTable<WorkingSchedule>()
                on d.ScheduleId equals s.Id
            where s.EmployeeUserId == employeeId
            select d).ToListAsync(ct);
        var accounts = await database.GetTable<HolidayAccount>().Where(x => x.EmployeeUserId == employeeId)
            .ToListAsync(ct);
        var requests = await database.GetTable<HolidayRequest>().Where(x => x.EmployeeUserId == employeeId)
            .ToListAsync(ct);
        var allocations = await database.GetTable<HolidayRequestAllocation>().Where(x => x.EmployeeUserId == employeeId)
            .ToListAsync(ct);
        var calendar = await database.GetTable<NonWorkingDay>()
            .Where(x => x.CalendarDate >= input.StartDate && x.CalendarDate <= input.EndDate).ToListAsync(ct);
        if (requests.Any(x =>
                x.Status != HolidayRequestStatuses.Declined && x.Status != HolidayRequestStatuses.Cancelled && x.StartDate <= input.EndDate &&
                x.EndDate >= input.StartDate))
            throw new ArgumentException("An active holiday request overlaps these dates.");

        HolidayRule RuleAt(DateOnly date) => rules.Where(x => x.EffectiveFrom <= date).MaxBy(x => x.EffectiveFrom)
                                             ?? throw new InvalidOperationException("No applicable holiday rule.");

        WorkingSchedule ScheduleAt(DateOnly date) =>
            schedules.Where(x => x.EffectiveFrom <= date).MaxBy(x => x.EffectiveFrom)
            ?? throw new InvalidOperationException("No applicable working schedule.");

        decimal Weekly(DateOnly date) =>
            HolidayBalanceConversionCalculator.CalculateWeeklyHours(
                days.Where(x => x.ScheduleId == ScheduleAt(date).Id));

        var transfers = await database.GetTable<HolidayTransfer>().Where(x => x.EmployeeUserId == employeeId && x.Status == "Approved").ToListAsync(ct);
        Task<HolidayBalanceResult> Project(DateOnly date) => balances.CalculateAsync(employee, date, today, rules,
            schedules, days,
            accounts, new List<HolidayLedgerEntry>(), requests, allocations, true, false, ct, transfers);

        var request = new HolidayRequest
        {
            Id = Guid.NewGuid(), EmployeeUserId = employeeId, AccountType = input.AccountType,
            StartDate = input.StartDate, EndDate = input.EndDate, CreatedAtUtc = now,
            Status = HolidayRequestStatuses.Pending
        };
        var proposed = new List<HolidayRequestAllocation>();
        requests.Add(request);
        var newAccounts = new List<HolidayAccount>();

        HolidayAccount EnsureAccount(string type, DateOnly start, DateOnly end, DateOnly usageStart, DateOnly usageEnd,
            Guid ruleId)
        {
            var account = accounts.SingleOrDefault(x => x.AccountType == type && x.EarningStart == start);
            if (account != null) return account;
            if (accounts.Any(x => x.AccountType == type && x.EarningStart <= end && x.EarningEnd >= start))
                throw new InvalidOperationException("Overlapping earning periods require a transition policy.");
            account = new HolidayAccount
            {
                Id = Guid.NewGuid(), EmployeeUserId = employeeId, AccountType = type,
                EarningStart = start, EarningEnd = end, UsageStart = usageStart, UsageEnd = usageEnd, RuleId = ruleId
            };
            accounts.Add(account);
            newAccounts.Add(account);
            return account;
        }

        void Allocate(HolidayAccount account, DateOnly date, decimal hours, Guid scheduleId, Guid ruleId)
        {
            var existing = proposed.SingleOrDefault(x => x.AccountId == account.Id && x.HolidayDate == date);
            if (existing != null)
            {
                existing.Hours += hours;
                return;
            }

            var item = new HolidayRequestAllocation
            {
                Id = Guid.NewGuid(), RequestId = request.Id, AccountId = account.Id,
                EmployeeUserId = employeeId, AccountType = input.AccountType, HolidayDate = date, Hours = hours,
                ScheduleId = scheduleId, RuleId = ruleId
            };
            proposed.Add(item);
            allocations.Add(item);
        }

        var workingDates = new List<DateOnly>();
        for (var date = input.StartDate; date <= input.EndDate; date = date.AddDays(1))
        {
            ct.ThrowIfCancellationRequested();
            if (date.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday) continue;
            if (calendar.Where(x => x.CalendarDate == date && x.EffectiveFrom <= date).MaxBy(x => x.EffectiveFrom)
                    ?.IsNonWorking == true) continue;
            var schedule = ScheduleAt(date);
            var day = days.SingleOrDefault(x => x.ScheduleId == schedule.Id && x.Weekday == (int)date.DayOfWeek);
            if (day is null) continue;
            var rule = RuleAt(date);
            if (input.AccountType == HolidayAccountTypes.Week6 && !rule.Week6Enabled)
                throw new ArgumentException("Sixth-week holiday is disabled on a requested date.");
            var hours = decimal.Round((decimal)(day.EndTime - day.StartTime).Ticks / TimeSpan.TicksPerHour, 2,
                MidpointRounding.AwayFromZero);
            if (hours <= 0) throw new InvalidOperationException("Working day has no chargeable hours.");
            workingDates.Add(date);
            request.RequestedHours += hours;
            var projection = await Project(date);
            foreach (var available in projection.Accounts
                         .Where(x => x.AccountType == input.AccountType && x.AvailableHours > 0)
                         .OrderBy(x => x.UsageEnd))
            {
                var amount = Math.Min(hours, available.AvailableHours);
                var account = EnsureAccount(input.AccountType, available.EarningStart, available.EarningEnd,
                    available.UsageStart,
                    available.UsageEnd,
                    RuleAt(available.EarningStart > employee.EmploymentStartDate
                        ? available.EarningStart
                        : employee.EmploymentStartDate).Id);
                Allocate(account, date, amount, schedule.Id, rule.Id);
                hours -= amount;
                if (hours == 0) break;
            }

            if (hours > 0)
            {
                if (input.AccountType == HolidayAccountTypes.Week6)
                    throw new ArgumentException("Insufficient sixth-week holiday hours.");
                var start = new DateOnly(date.Year, rule.Weeks1To5EarningStartMonth, 1);
                if (start > date) start = start.AddYears(-1);
                var account = EnsureAccount(input.AccountType, start, start.AddYears(1).AddDays(-1), start,
                    start.AddMonths(rule.Weeks1To5UsageMonths).AddDays(-1), rule.Id);
                Allocate(account, date, hours, schedule.Id, rule.Id);
            }
        }

        if (workingDates.Count == 0) throw new ArgumentException("The request contains no working days.");
        var last = requests.Where(x => x.Status != HolidayRequestStatuses.Declined && x.Status != HolidayRequestStatuses.Cancelled).Max(x => x.EndDate);
        var through = new DateOnly(last.Year, 8, 31);
        if (through < last) through = through.AddYears(1);
        var checkpoints = new List<HolidayDebtCheckpoint>();
        var from = today > employee.EmploymentStartDate ? today : employee.EmploymentStartDate;
        for (var date = from; date <= through; date = date.AddDays(1))
        {
            ct.ThrowIfCancellationRequested();
            var projection = await Project(date);
            var active = projection.Accounts.Where(x => x.UsageStart <= date && x.UsageEnd >= date).ToArray();
            // A positive balance in a different earning period must not hide unpaid debt.
            if (projection.Accounts.Any(x => x.UsageEnd < date && x.RemainingHours < 0) ||
                active.Any(x => x.AccountType == HolidayAccountTypes.Week6 && x.RemainingHours < 0) ||
                active.Any(x =>
                    x.AccountType == HolidayAccountTypes.Weeks1To5 && x.EarningEnd <= date && x.RemainingHours < 0))
                throw new ArgumentException(
                    $"Holiday debt cannot be repaid within its earning period ({date:yyyy-MM-dd}).");
            checkpoints.Add(new(date, Weekly(date), RuleAt(date).Weeks1To5MaxDebtWeeks,
                active.Where(x => x.AccountType == HolidayAccountTypes.Weeks1To5)
                    .Sum(x => Math.Min(0m, x.RemainingHours)),
                active.Where(x => x.AccountType == HolidayAccountTypes.Week6).Sum(x => x.RemainingHours)));
        }

        var violation = HolidayDebtValidator.Validate(from, through, checkpoints);
        if (violation != null) throw new ArgumentException($"{violation.Message} ({violation.Date:yyyy-MM-dd})");
        var warnings = new List<string>();
        var firstRule = RuleAt(workingDates[0]);
        var main = input.AccountType == HolidayAccountTypes.Weeks1To5 &&
                   workingDates.Count >= firstRule.MainHolidayWorkingDays &&
                   workingDates.All(x =>
                       x.Month >= firstRule.MainHolidayStartMonth && x.Month <= firstRule.MainHolidayEndMonth);
        var notice = main ? firstRule.MainHolidayNoticeMonths : firstRule.OtherHolidayNoticeMonths;
        if (today.AddMonths(notice) > workingDates[0])
            warnings.Add("The configured notice period is not met; accountant review is required.");
        foreach (var account in newAccounts) await database.InsertAsync(account, token: ct);
        await database.InsertAsync(request, token: ct);
        foreach (var item in proposed) await database.InsertAsync(item, token: ct);
        await tx.CommitAsync(ct);
        return new(request.Id, request.AccountType, request.StartDate, request.EndDate, request.RequestedHours,
            request.Status, warnings);
    }
}