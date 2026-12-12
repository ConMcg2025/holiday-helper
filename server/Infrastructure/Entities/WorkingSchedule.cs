using LinqToDB.Mapping;

namespace Infrastructure.Entities;

[Table("working_schedules", Schema = "public")]
public sealed class WorkingSchedule
{
    [PrimaryKey, Column("id")]
    public Guid Id { get; set; }
    [Column("employee_user_id")]
    public Guid EmployeeUserId { get; set; }
    [Column("effective_from")]
    public DateOnly EffectiveFrom { get; set; }
    [Column("created_at_utc")]
    public DateTime CreatedAtUtc { get; set; }
}
