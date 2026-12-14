using LinqToDB.Mapping;

namespace Infrastructure.Entities;

[Table("non_working_days", Schema = "public")]
public sealed class NonWorkingDay
{
    [PrimaryKey, Column("id")] public Guid Id { get; set; }
    [Column("calendar_date")] public DateOnly CalendarDate { get; set; }
    [Column("effective_from")] public DateOnly EffectiveFrom { get; set; }
    [Column("name"), NotNull] public string Name { get; set; } = string.Empty;
    [Column("kind"), NotNull] public string Kind { get; set; } = string.Empty;
    [Column("is_non_working")] public bool IsNonWorking { get; set; }
    [Column("created_at_utc")] public DateTime CreatedAtUtc { get; set; }
}
