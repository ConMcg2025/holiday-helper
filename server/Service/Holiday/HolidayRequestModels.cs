namespace Service.Holiday;

public sealed record SubmitHolidayRequest(
    string AccountType,
    DateOnly StartDate,
    DateOnly EndDate);

public sealed record SubmittedHolidayRequest(
    Guid Id,
    string AccountType,
    DateOnly StartDate,
    DateOnly EndDate,
    decimal RequestedHours,
    string Status,
    IReadOnlyList<string> Warnings);

public sealed record EmployeeHolidayRequestDetails(
    Guid Id,
    string AccountType,
    DateOnly StartDate,
    DateOnly EndDate,
    decimal RequestedHours,
    string Status,
    string? DeclineComment,
    DateTime CreatedAtUtc,
    DateTime? DecidedAtUtc);

public sealed record HolidayRequestPreview(
    string AccountType,
    DateOnly StartDate,
    DateOnly EndDate,
    decimal RequestedHours,
    decimal AvailableHours,
    decimal RemainingHours
);

