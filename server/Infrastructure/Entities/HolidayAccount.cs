using LinqToDB.Mapping;

namespace Infrastructure.Entities;

[Table("holiday_accounts", Schema = "dbo")]
public sealed class HolidayAccount
{
    [PrimaryKey, Column("id")]
    public Guid Id { get; set; }

    [Column("employee_user_id")]
    public Guid EmployeeUserId { get; set; }

    [Column("account_type")]
    public string AccountType { get; set; } = string.Empty;

    [Column("earning_start")]
    public DateOnly EarningStart { get; set; }

    [Column("earning_end")]
    public DateOnly EarningEnd { get; set; }

    [Column("usage_start")]
    public DateOnly UsageStart { get; set; }

    [Column("usage_end")]
    public DateOnly UsageEnd { get; set; }

    [Column("rule_id")]
    public Guid RuleId { get; set; }
}
