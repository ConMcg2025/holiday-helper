using LinqToDB.Mapping;

namespace Infrastructure.Entities;

[Table("holiday_requests", Schema = "dbo")]
public sealed class HolidayRequest
{
    [PrimaryKey]
    [Column("id")]
    public Guid Id { get; set; }

    [Column("employee_user_id")]
    public Guid EmployeeUserId { get; set; }

    // Separate balances; do not combine these
    // Allowed values: Weeks1To5 or Week6
    [Column("account_type")]
    [NotNull]
    public string AccountType { get; set; } = string.Empty;

    [Column("start_date")]
    public DateOnly StartDate { get; set; }

    [Column("end_date")]
    public DateOnly EndDate { get; set; }

    [Column("requested_hours")]
    public decimal RequestedHours { get; set; }

    // Allowed values: Pending, Approved or Declined
    [Column("status")]
    [NotNull]
    public string Status { get; set; } = "Pending";

    [Column("employee_comment")]
    public string? EmployeeComment { get; set; }

    // The accountant's explanation when declining a request
    [Column("decline_comment")]
    public string? DeclineComment { get; set; }

    [Column("created_at_utc")]
    public DateTime CreatedAtUtc { get; set; }

    [Column("decided_by_user_id")]
    public Guid? DecidedByUserId { get; set; }

    [Column("decided_at_utc")]
    public DateTime? DecidedAtUtc { get; set; }
}