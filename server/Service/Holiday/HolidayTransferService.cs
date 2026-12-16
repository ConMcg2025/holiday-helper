using Infrastructure.Entities;
using LinqToDB;
using LinqToDB.Async;
using LinqToDB.Data;
using Service.Accountant;
namespace Service.Holiday;

public sealed class HolidayTransferService(DataConnection db, HolidayBalanceService balances)
{
    private static DateOnly Today => DateOnly.FromDateTime(DateTime.UtcNow);
    public async Task<object> ListAsync(Guid? employee, CancellationToken ct) => await (
        from t in db.GetTable<HolidayTransfer>()
        join a in db.GetTable<HolidayAccount>() on t.SourceAccountId equals a.Id
        join b in db.GetTable<HolidayAccount>() on t.TargetAccountId equals b.Id
        join u in db.GetTable<AppUser>() on t.EmployeeUserId equals u.Id
        where employee == null || t.EmployeeUserId == employee
        orderby t.CreatedAtUtc descending
        select new { t.Id, t.SourceAccountId, t.TargetAccountId, t.Hours, t.Agreement, t.Status,
            t.DecisionComment, t.CreatedAtUtc, t.DecidedAtUtc, a.AccountType, a.UsageEnd,
            TargetUsageEnd = b.UsageEnd, EmployeeName = u.FullName }).ToListAsync(ct);

    private async Task<(HolidayAccount Target, Guid ScheduleId, decimal Maximum)> Eligibility(Guid employee, Guid sourceId, CancellationToken ct)
    {
        var today = Today;
        var result = await balances.GetCoreAsync(employee, today, today, ct) ?? throw new KeyNotFoundException();
        var accounts = await db.GetTable<HolidayAccount>().Where(x => x.EmployeeUserId == employee).ToListAsync(ct);
        var source = accounts.SingleOrDefault(x => x.Id == sourceId) ?? throw new KeyNotFoundException();
        if (today < source.UsageStart || today > source.UsageEnd || today <= source.EarningEnd)
            throw new ArgumentException("Only completed earning periods with unexpired usage are eligible.");
        if (source.AccountType == HolidayAccountTypes.Week6 && today > new DateOnly(source.UsageEnd.Year - 1, 9, 30))
            throw new ArgumentException("The sixth-week written agreement deadline has passed.");
        if (await db.GetTable<HolidayTransfer>().AnyAsync(x => x.SourceAccountId == sourceId && x.Status == "Approved", ct))
            throw new ArgumentException("This account has already been transferred.");
        var target = accounts.SingleOrDefault(x => x.AccountType == source.AccountType && x.EarningStart == source.EarningStart.AddYears(1))
            ?? throw new ArgumentException("The next earning account does not exist yet.");
        if (target.UsageEnd <= source.UsageEnd) throw new ArgumentException("The next account must have a later expiry date.");
        var schedule = await db.GetTable<WorkingSchedule>().Where(x => x.EmployeeUserId == employee && x.EffectiveFrom <= today)
            .OrderByDescending(x => x.EffectiveFrom).FirstOrDefaultAsync(ct)
            ?? throw new ArgumentException("No current working schedule.");
        var days = await db.GetTable<WorkingScheduleDay>().Where(x => x.ScheduleId == schedule.Id).ToListAsync(ct);
        var weekly = HolidayBalanceConversionCalculator.CalculateWeeklyHours(days);
        var balance = result.Accounts.Single(x => x.AccountId == sourceId);
        // Conservative eligibility: do not transfer the protected first four weeks.
        // Require four weeks of already taken approved leave, not future bookings.
        if (source.AccountType == HolidayAccountTypes.Weeks1To5)
        {
            var used = await (from a in db.GetTable<HolidayRequestAllocation>()
                join r in db.GetTable<HolidayRequest>() on a.RequestId equals r.Id
                where a.AccountId == sourceId && r.Status == "Approved" && a.HolidayDate < today
                select a).ToListAsync(ct);
            var schedules = await db.GetTable<WorkingSchedule>().Where(x => x.EmployeeUserId == employee).ToListAsync(ct);
            var ids = schedules.Select(x => x.Id).ToArray();
            var allDays = await db.GetTable<WorkingScheduleDay>().Where(x => ids.Contains(x.ScheduleId)).ToListAsync(ct);
            var hours = allDays.GroupBy(x => x.ScheduleId).ToDictionary(x => x.Key, x => HolidayBalanceConversionCalculator.CalculateWeeklyHours(x));
            if (used.Sum(x => x.Hours / hours[x.ScheduleId]) < 4m)
                throw new ArgumentException("Four weeks of approved holiday must already have been taken before transferring the fifth week.");
        }
        // Do not re-transfer incoming hours: conservative restriction for this release.
        if (await db.GetTable<HolidayTransfer>().AnyAsync(x => x.TargetAccountId == sourceId && x.Status == "Approved", ct))
            throw new ArgumentException("Accounts containing previously transferred holiday cannot be transferred again.");
        return (target, schedule.Id, Math.Max(0m, Math.Min(weekly, balance.AvailableHours)));
    }

    public async Task SubmitAsync(Guid employee, Guid source, decimal hours, string? agreement, CancellationToken ct)
    {
        if (hours <= 0 || hours != decimal.Round(hours, 2) || string.IsNullOrWhiteSpace(agreement) || agreement.Trim().Length > 2000)
            throw new ArgumentException("Enter positive hours (two decimals) and a written agreement of at most 2000 characters.");
        using var tx = await db.BeginTransactionAsync(System.Data.IsolationLevel.Serializable, ct);
        await balances.LockAsync(ct);
        var eligible = await Eligibility(employee, source, ct);
        if (hours > eligible.Maximum) throw new ArgumentException($"Maximum transferable hours: {eligible.Maximum}.");
        if (await db.GetTable<HolidayTransfer>().AnyAsync(x => x.SourceAccountId == source && x.Status == "Pending", ct))
            throw new ArgumentException("A transfer request is already pending.");
        await db.InsertAsync(new HolidayTransfer { Id = Guid.NewGuid(), EmployeeUserId = employee, SourceAccountId = source,
            TargetAccountId = eligible.Target.Id, ScheduleId = eligible.ScheduleId, Hours = hours,
            Agreement = agreement.Trim(), CreatedAtUtc = DateTime.UtcNow }, token: ct);
        await tx.CommitAsync(ct);
    }

    public async Task DecideAsync(Guid id, Guid actor, bool approve, string? comment, CancellationToken ct)
    {
        if ((!approve && string.IsNullOrWhiteSpace(comment)) || comment?.Trim().Length > 1000)
            throw new ArgumentException("A decline explanation is required; maximum 1000 characters.");
        using var tx = await db.BeginTransactionAsync(System.Data.IsolationLevel.Serializable, ct);
        await balances.LockAsync(ct);
        var t = await db.GetTable<HolidayTransfer>().FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new KeyNotFoundException();
        if (t.Status != "Pending") throw new ArgumentException("Transfer already decided.");
        if (approve)
        {
            var eligible = await Eligibility(t.EmployeeUserId, t.SourceAccountId, ct);
            if (eligible.ScheduleId != t.ScheduleId || eligible.Target.Id != t.TargetAccountId || t.Hours > eligible.Maximum)
                throw new ArgumentException("Eligibility changed; decline this request and ask the employee to submit again.");
        }
        await db.GetTable<HolidayTransfer>().Where(x => x.Id == id && x.Status == "Pending")
            .Set(x => x.Status, approve ? "Approved" : "Declined")
            .Set(x => x.DecidedByUserId, (Guid?)actor).Set(x => x.DecidedAtUtc, (DateTime?)DateTime.UtcNow)
            .Set(x => x.DecisionComment, comment == null ? null : comment.Trim()).UpdateAsync(ct);
        await tx.CommitAsync(ct);
    }
}
