namespace Service.Admin;

// Nullable inputs distinguish omitted values from intentional zero or false.
public sealed class CreateHolidayRuleRequest
{
    public DateOnly? EffectiveFrom { get; init; }
    public decimal? Weeks1To5DaysPerMonth { get; init; }
    public decimal? Week6HoursPerMonth { get; init; }
    public decimal? FullTimeWeeklyHours { get; init; }
    public bool? Week6Enabled { get; init; }
    public int? Weeks1To5EarningStartMonth { get; init; }
    public int? Weeks1To5UsageMonths { get; init; }
    public int? Week6EarningStartMonth { get; init; }
    public int? Week6UsageOffsetMonths { get; init; }
    public int? Week6UsageMonths { get; init; }
    public int? MainHolidayWorkingDays { get; init; }
    public int? MainHolidayStartMonth { get; init; }
    public int? MainHolidayEndMonth { get; init; }
    public int? MainHolidayNoticeMonths { get; init; }
    public int? OtherHolidayNoticeMonths { get; init; }
    public decimal? Weeks1To5MaxDebtWeeks { get; init; }
}

public sealed record HolidayRuleDetails(
    Guid Id,
    DateOnly EffectiveFrom,
    decimal Weeks1To5DaysPerMonth,
    decimal Week6HoursPerMonth,
    decimal FullTimeWeeklyHours,
    bool Week6Enabled,
    int Weeks1To5EarningStartMonth,
    int Weeks1To5UsageMonths,
    int Week6EarningStartMonth,
    int Week6UsageOffsetMonths,
    int Week6UsageMonths,
    int MainHolidayWorkingDays,
    int MainHolidayStartMonth,
    int MainHolidayEndMonth,
    int MainHolidayNoticeMonths,
    int OtherHolidayNoticeMonths,
    decimal Weeks1To5MaxDebtWeeks,
    DateTime CreatedAtUtc);

public sealed class HolidayRuleConflictException(string message) : Exception(message) { }
