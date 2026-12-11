using LinqToDB.Mapping;

namespace Infrastructure.Entities;

[Table("employee_profiles", Schema = "public")]
public sealed class EmployeeProfile
{
    [PrimaryKey, Column("user_id")]
    public Guid UserId { get; set; }
    [Column("employment_start_date")]
    public DateOnly EmploymentStartDate { get; set; }
}
