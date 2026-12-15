namespace Service.Holiday;

public sealed record SubmitHolidayRequest(string AccountType, DateOnly StartDate,
    DateOnly EndDate, string? EmployeeComment);

public sealed record SubmittedHolidayRequest(Guid Id, string AccountType, DateOnly StartDate,
    DateOnly EndDate, decimal RequestedHours, string Status, IReadOnlyList<string> Warnings);
