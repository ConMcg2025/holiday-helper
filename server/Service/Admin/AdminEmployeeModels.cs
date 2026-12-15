namespace Service.Admin;

public sealed record WorkingDayInput(int Weekday, TimeSpan StartTime, TimeSpan EndTime);

public sealed record CreateEmployeeRequest(
    string Email,
    string FullName,
    string Password,
    string Role,
    string Department,
    DateOnly EmploymentStartDate,
    IReadOnlyList<WorkingDayInput> WorkingDays);

public sealed record UpdateEmployeeRequest(string Email, string FullName);

public sealed record CreateWorkingScheduleRequest(DateOnly EffectiveFrom, IReadOnlyList<WorkingDayInput> WorkingDays);

public sealed record EmployeeDetails(
    Guid Id,
    string Email,
    string FullName,
    string? Department,
    string Role,
    DateOnly EmploymentStartDate);

public sealed record WorkingScheduleDetails(
    Guid Id,
    DateOnly EffectiveFrom,
    IReadOnlyList<WorkingDayInput> WorkingDays,
    decimal WeeklyHours);

public sealed record CreateAccountantRequest(
    string Email,
    string FullName,
    string Password);

public sealed record AdminUserDetails(
    Guid Id,
    string Email,
    string FullName,
    string Role,
    string? Department,
    DateTime CreatedAtUtc);

public sealed class EmployeeConflictException(string message) : Exception(message)
{
}