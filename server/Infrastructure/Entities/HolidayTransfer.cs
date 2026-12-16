using LinqToDB.Mapping;
namespace Infrastructure.Entities;
[Table("holiday_transfers", Schema = "dbo")]
public sealed class HolidayTransfer
{
    [PrimaryKey, Column("id")] public Guid Id { get; set; }
    [Column("employee_user_id")] public Guid EmployeeUserId { get; set; }
    [Column("source_account_id")] public Guid SourceAccountId { get; set; }
    [Column("target_account_id")] public Guid TargetAccountId { get; set; }
    [Column("hours")] public decimal Hours { get; set; }
    [Column("schedule_id")] public Guid ScheduleId { get; set; }
    [Column("agreement")] public string Agreement { get; set; } = "";
    [Column("status")] public string Status { get; set; } = "Pending";
    [Column("created_at_utc")] public DateTime CreatedAtUtc { get; set; }
    [Column("decided_at_utc")] public DateTime? DecidedAtUtc { get; set; }
    [Column("decided_by_user_id")] public Guid? DecidedByUserId { get; set; }
    [Column("decision_comment")] public string? DecisionComment { get; set; }
}
