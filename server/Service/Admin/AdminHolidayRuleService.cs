using Infrastructure.Entities;
using LinqToDB;
using LinqToDB.Async;
using LinqToDB.Data;

namespace Service.Admin;

public sealed class AdminHolidayRuleService(DataConnection database)
{
    private IQueryable<HolidayRule> Rules => database.GetTable<HolidayRule>();

    public async Task<IReadOnlyList<HolidayRuleDetails>> ListAsync(CancellationToken ct)
    {
        var rules = await Rules.OrderByDescending(x => x.EffectiveFrom).ToListAsync(ct);
        return rules.Select(Describe).ToArray();
    }

    public async Task<HolidayRuleDetails?> GetAsync(Guid id, CancellationToken ct)
    {
        var rule = await Rules.FirstOrDefaultAsync(x => x.Id == id, ct);
        return rule is null ? null : Describe(rule);
    }

    public Task<HolidayRuleDetails?> GetCurrentAsync(CancellationToken ct) =>
        GetApplicableAsync(DateOnly.FromDateTime(DateTime.UtcNow), ct);

    public async Task<HolidayRuleDetails?> GetApplicableAsync(DateOnly date, CancellationToken ct)
    {
        var rule = await Rules.Where(x => x.EffectiveFrom <= date)
            .OrderByDescending(x => x.EffectiveFrom).FirstOrDefaultAsync(ct);
        return rule is null ? null : Describe(rule);
    }

    public async Task<HolidayRuleDetails> CreateAsync(CreateHolidayRuleRequest request, CancellationToken ct)
    {
        var rule = ValidateAndCreate(request);
        using var transaction = await database.BeginTransactionAsync(System.Data.IsolationLevel.ReadCommitted, ct);
        await database.ExecuteAsync(
            """
            DECLARE @lockResult int;
            EXEC @lockResult = sys.sp_getapplock
                @Resource = N'HolidayHelper:HolidayRules',
                @LockMode = N'Exclusive',
                @LockOwner = N'Transaction',
                @LockTimeout = 15000;

            IF @lockResult < 0
                THROW 51000, 'Could not acquire the HolidayRules lock.', 1;
            """,
            ct);
        if (rule.EffectiveFrom <= DateOnly.FromDateTime(DateTime.UtcNow))
            throw new ArgumentException("New rules must become effective in the future.");
        if (await Rules.AnyAsync(x => x.EffectiveFrom >= rule.EffectiveFrom, ct))
            throw new HolidayRuleConflictException("New rules must start after the latest registered version.");
        rule.CreatedAtUtc = DateTime.UtcNow;
        await database.InsertAsync(rule, token: ct);
        await transaction.CommitAsync(ct);
        return Describe(rule);
    }

    public static HolidayRule ValidateAndCreate(CreateHolidayRuleRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);
        if (request.EffectiveFrom is null) throw new ArgumentException("EffectiveFrom is required.");
        if (request.Weeks1To5DaysPerMonth is null) throw new ArgumentException("Weeks1To5DaysPerMonth is required.");
        if (request.Week6HoursPerMonth is null) throw new ArgumentException("Week6HoursPerMonth is required.");
        if (request.FullTimeWeeklyHours is null) throw new ArgumentException("FullTimeWeeklyHours is required.");
        if (request.Week6Enabled is null) throw new ArgumentException("Week6Enabled is required.");
        if (request.Weeks1To5EarningStartMonth is null) throw new ArgumentException("Weeks1To5EarningStartMonth is required.");
        if (request.Weeks1To5UsageMonths is null) throw new ArgumentException("Weeks1To5UsageMonths is required.");
        if (request.Week6EarningStartMonth is null) throw new ArgumentException("Week6EarningStartMonth is required.");
        if (request.Week6UsageOffsetMonths is null) throw new ArgumentException("Week6UsageOffsetMonths is required.");
        if (request.Week6UsageMonths is null) throw new ArgumentException("Week6UsageMonths is required.");
        if (request.MainHolidayWorkingDays is null) throw new ArgumentException("MainHolidayWorkingDays is required.");
        if (request.MainHolidayStartMonth is null) throw new ArgumentException("MainHolidayStartMonth is required.");
        if (request.MainHolidayEndMonth is null) throw new ArgumentException("MainHolidayEndMonth is required.");
        if (request.MainHolidayNoticeMonths is null) throw new ArgumentException("MainHolidayNoticeMonths is required.");
        if (request.OtherHolidayNoticeMonths is null) throw new ArgumentException("OtherHolidayNoticeMonths is required.");
        if (request.Weeks1To5MaxDebtWeeks is null) throw new ArgumentException("Weeks1To5MaxDebtWeeks is required.");
        if (request.EffectiveFrom <= DateOnly.FromDateTime(DateTime.UtcNow))
            throw new ArgumentException("New rules must become effective in the future.");
        ValidateDecimal(request.Weeks1To5DaysPerMonth.Value, 0.0001m, 9999.9999m, 4, nameof(request.Weeks1To5DaysPerMonth));
        ValidateDecimal(request.Week6HoursPerMonth.Value, 0m, 9999.9999m, 4, nameof(request.Week6HoursPerMonth));
        ValidateDecimal(request.FullTimeWeeklyHours.Value, 0.01m, 9999.99m, 2, nameof(request.FullTimeWeeklyHours));
        ValidateDecimal(request.Weeks1To5MaxDebtWeeks.Value, 0m, 999.99m, 2, nameof(request.Weeks1To5MaxDebtWeeks));
        if (request.Weeks1To5EarningStartMonth.Value is < 1 or > 12) throw new ArgumentException("Weeks1To5EarningStartMonth must be between 1 and 12.");
        if (request.Weeks1To5UsageMonths.Value < 12) throw new ArgumentException("Weeks1To5UsageMonths must be at least 12.");
        if (request.Week6EarningStartMonth.Value is < 1 or > 12) throw new ArgumentException("Week6EarningStartMonth must be between 1 and 12.");
        if (request.Week6UsageOffsetMonths.Value < 12) throw new ArgumentException("Week6UsageOffsetMonths must be at least 12.");
        if (request.Week6UsageMonths.Value < 1) throw new ArgumentException("Week6UsageMonths must be at least 1.");
        if (request.MainHolidayWorkingDays.Value < 1) throw new ArgumentException("MainHolidayWorkingDays must be at least 1.");
        if (request.MainHolidayStartMonth.Value is < 1 or > 12) throw new ArgumentException("MainHolidayStartMonth must be between 1 and 12.");
        if (request.MainHolidayEndMonth.Value is < 1 or > 12) throw new ArgumentException("MainHolidayEndMonth must be between 1 and 12.");
        if (request.MainHolidayNoticeMonths.Value < 0) throw new ArgumentException("MainHolidayNoticeMonths must be at least 0.");
        if (request.OtherHolidayNoticeMonths.Value < 0) throw new ArgumentException("OtherHolidayNoticeMonths must be at least 0.");
        return new HolidayRule
        {
            Id = Guid.NewGuid(),
            EffectiveFrom = request.EffectiveFrom.Value,
            Weeks1To5DaysPerMonth = request.Weeks1To5DaysPerMonth.Value,
            Week6HoursPerMonth = request.Week6HoursPerMonth.Value,
            FullTimeWeeklyHours = request.FullTimeWeeklyHours.Value,
            Week6Enabled = request.Week6Enabled.Value,
            Weeks1To5EarningStartMonth = request.Weeks1To5EarningStartMonth.Value,
            Weeks1To5UsageMonths = request.Weeks1To5UsageMonths.Value,
            Week6EarningStartMonth = request.Week6EarningStartMonth.Value,
            Week6UsageOffsetMonths = request.Week6UsageOffsetMonths.Value,
            Week6UsageMonths = request.Week6UsageMonths.Value,
            MainHolidayWorkingDays = request.MainHolidayWorkingDays.Value,
            MainHolidayStartMonth = request.MainHolidayStartMonth.Value,
            MainHolidayEndMonth = request.MainHolidayEndMonth.Value,
            MainHolidayNoticeMonths = request.MainHolidayNoticeMonths.Value,
            OtherHolidayNoticeMonths = request.OtherHolidayNoticeMonths.Value,
            Weeks1To5MaxDebtWeeks = request.Weeks1To5MaxDebtWeeks.Value,
        };
    }

    private static void ValidateDecimal(decimal value, decimal min, decimal max, int scale, string name)
    {
        if (value < min || value > max || decimal.Round(value, scale) != value)
            throw new ArgumentException($"{name} is outside the permitted range or precision.");
    }

    private static HolidayRuleDetails Describe(HolidayRule rule) => new(
        rule.Id,
        rule.EffectiveFrom,
        rule.Weeks1To5DaysPerMonth,
        rule.Week6HoursPerMonth,
        rule.FullTimeWeeklyHours,
        rule.Week6Enabled,
        rule.Weeks1To5EarningStartMonth,
        rule.Weeks1To5UsageMonths,
        rule.Week6EarningStartMonth,
        rule.Week6UsageOffsetMonths,
        rule.Week6UsageMonths,
        rule.MainHolidayWorkingDays,
        rule.MainHolidayStartMonth,
        rule.MainHolidayEndMonth,
        rule.MainHolidayNoticeMonths,
        rule.OtherHolidayNoticeMonths,
        rule.Weeks1To5MaxDebtWeeks,
        rule.CreatedAtUtc);
}
