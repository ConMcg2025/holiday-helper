
namespace Service.Accountant;

public static class UserRoles
{
    public const string Employee = "Employee";
    public const string Accountant = "Accountant";
    public const string Admin = "Admin";
}

public static class HolidayRequestStatuses
{
    public const string Pending = "Pending";
    public const string Approved = "Approved";
    public const string Declined = "Declined";

    public const string Cancelled = "Cancelled";

    public static bool IsKnown(string value) =>
        value is Pending or Approved or Declined or Cancelled;
}

public static class HolidayAccountTypes
{
    public const string Weeks1To5 = "Weeks1To5";
    public const string Week6 = "Week6";
}

public sealed record HolidayRequestListItem(
    Guid Id,
    Guid EmployeeUserId,
    string EmployeeName,
    string EmployeeEmail,
    string AccountType,
    DateOnly StartDate,
    DateOnly EndDate,
    decimal RequestedHours,
    string Status,
    DateTime CreatedAtUtc,
    Guid? DecidedByUserId,
    DateTime? DecidedAtUtc,
    string? DeclineComment);

// The body sent by the frontend when declining a request
public sealed record DeclineHolidayRequestBody(string? Comment);

public enum DecisionResult
{
    Success,
    NotFound,
    AlreadyDecided
}

public sealed record LoginRequest(string Email, string Password);

public sealed record LoginResponse(
    string AccessToken,
    DateTime ExpiresAtUtc,
    Guid UserId,
    string FullName,
    string Role);

// Employee information visible to accountants
public sealed record AccountantEmployeeListItem(
    Guid Id,
    string Email,
    string FullName,
    string? Department,
    DateOnly EmploymentStartDate);

// One working day in an employee's schedule
// Weekday: Monday = 1, Tuesday = 2, ... Friday = 5
public sealed record AccountantWorkingDay(
    int Weekday,
    TimeSpan StartTime,
    TimeSpan EndTime);

public sealed record AccountantWorkingSchedule(
    Guid Id,
    DateOnly EffectiveFrom,
    IReadOnlyList<AccountantWorkingDay> WorkingDays,
    decimal WeeklyHours);


public sealed record AccountantApprovedAllocation(
    Guid AllocationId,
    Guid RequestId,
    Guid EmployeeUserId,
    string EmployeeName,
    string EmployeeEmail,
    string AccountType,
    DateOnly HolidayDate,
    decimal Hours,
    DateOnly RequestStartDate,
    DateOnly RequestEndDate);

public sealed record AccountantDecisionHistoryItem(
    Guid RequestId,
    Guid EmployeeUserId,
    string EmployeeName,
    string EmployeeEmail,
    string AccountType,
    DateOnly StartDate,
    DateOnly EndDate,
    decimal RequestedHours,
    string Status,
    string? DeclineComment,
    DateTime CreatedAtUtc,
    DateTime DecidedAtUtc,
    string DecidedBy);

