using LinqToDB.Mapping;

namespace Infrastructure.Entities;

[Table("working_schedule_days", Schema = "public")]
public sealed class WorkingScheduleDay
{
    [PrimaryKey(0), Column("schedule_id")]
    public Guid ScheduleId { get; set; }
    [PrimaryKey(1), Column("weekday")]
    public int Weekday { get; set; }
    [Column("start_time")]
    public TimeOnly StartTime { get; set; }
    [Column("end_time")]
    public TimeOnly EndTime { get; set; }
}
