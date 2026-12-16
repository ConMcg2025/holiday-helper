using LinqToDB.Mapping;
namespace Infrastructure.Entities;
[Table("holiday_cancellations", Schema = "dbo")]
public sealed class HolidayCancellation
{
    [PrimaryKey, Column("id")] public Guid Id { get; set; }
    [Column("request_id")] public Guid RequestId { get; set; }
    [Column("reason")] public string Reason { get; set; } = "";
    [Column("status")] public string Status { get; set; } = "Pending";
    [Column("created_at_utc")] public DateTime CreatedAtUtc { get; set; }
    [Column("decided_at_utc")] public DateTime? DecidedAtUtc { get; set; }
    [Column("decided_by_user_id")] public Guid? DecidedByUserId { get; set; }
    [Column("decision_comment")] public string? DecisionComment { get; set; }
}
