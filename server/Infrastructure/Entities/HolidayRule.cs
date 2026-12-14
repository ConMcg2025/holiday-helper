using LinqToDB.Mapping;

namespace Infrastructure.Entities;

[Table("holiday_rules", Schema = "public")]
public sealed class HolidayRule
{
    [PrimaryKey, Column("id")]
    public Guid Id { get; set; }

    [Column("effective_from")]
    public DateOnly EffectiveFrom { get; set; }

    [Column("weeks_1_to_5_days_per_month")]
    public decimal Weeks1To5DaysPerMonth { get; set; }

    [Column("week_6_hours_per_month")]
    public decimal Week6HoursPerMonth { get; set; }

    [Column("full_time_weekly_hours")]
    public decimal FullTimeWeeklyHours { get; set; }

    [Column("week_6_enabled")]
    public bool Week6Enabled { get; set; }

    [Column("weeks_1_to_5_earning_start_month")]
    public int Weeks1To5EarningStartMonth { get; set; }

    [Column("weeks_1_to_5_usage_months")]
    public int Weeks1To5UsageMonths { get; set; }

    [Column("week_6_earning_start_month")]
    public int Week6EarningStartMonth { get; set; }

    [Column("week_6_usage_offset_months")]
    public int Week6UsageOffsetMonths { get; set; }

    [Column("week_6_usage_months")]
    public int Week6UsageMonths { get; set; }

    [Column("main_holiday_working_days")]
    public int MainHolidayWorkingDays { get; set; }

    [Column("main_holiday_start_month")]
    public int MainHolidayStartMonth { get; set; }

    [Column("main_holiday_end_month")]
    public int MainHolidayEndMonth { get; set; }

    [Column("main_holiday_notice_months")]
    public int MainHolidayNoticeMonths { get; set; }

    [Column("other_holiday_notice_months")]
    public int OtherHolidayNoticeMonths { get; set; }

    [Column("weeks_1_to_5_max_debt_weeks")]
    public decimal Weeks1To5MaxDebtWeeks { get; set; }

    [Column("created_at_utc")]
    public DateTime CreatedAtUtc { get; set; }
}
