namespace Service.Admin;

public sealed record WorkingDayInput(int Weekday, TimeOnly StartTime, TimeOnly EndTime);
public sealed record CreateEmployeeRequest(string Email, string FullName, string Password,
    DateOnly EmploymentStartDate, IReadOnlyList<WorkingDayInput> WorkingDays);
public sealed record UpdateEmployeeRequest(string Email, string FullName);
public sealed record CreateWorkingScheduleRequest(DateOnly EffectiveFrom, IReadOnlyList<WorkingDayInput> WorkingDays);
public sealed record EmployeeDetails(Guid Id, string Email, string FullName, DateOnly EmploymentStartDate);
public sealed record WorkingScheduleDetails(Guid Id, DateOnly EffectiveFrom,
    IReadOnlyList<WorkingDayInput> WorkingDays, decimal WeeklyHours);
public sealed class EmployeeConflictException(string message) : Exception(message) { }
