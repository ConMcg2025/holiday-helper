using LinqToDB.Mapping;

namespace Infrastructure.Entities;

[Table("holiday_request_allocations", Schema = "dbo")]
public sealed class HolidayRequestAllocation
{
    [PrimaryKey, Column("id")] public Guid Id { get; set; }
    [Column("request_id")] public Guid RequestId { get; set; }
    [Column("account_id")] public Guid AccountId { get; set; }
    [Column("employee_user_id")] public Guid EmployeeUserId { get; set; }
    [Column("account_type")] public string AccountType { get; set; } = string.Empty;
    [Column("holiday_date")] public DateOnly HolidayDate { get; set; }
    [Column("hours")] public decimal Hours { get; set; }
    [Column("schedule_id")] public Guid ScheduleId { get; set; }
    [Column("rule_id")] public Guid RuleId { get; set; }
}
