namespace Service.Accountant;

public static class UserRoles
{
    public const string Employee = "Employee";
    public const string Accountant = "Accountant";
    public const string SystemOwner = "SystemOwner";
}

public static class HolidayRequestStatuses
{
    public const string Pending = "Pending";
    public const string Approved = "Approved";
    public const string Declined = "Declined";

    public static bool IsKnown(string value) =>
        value is Pending or Approved or Declined;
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
    string? EmployeeComment,
    DateTime CreatedAtUtc,
    Guid? DecidedByUserId,
    DateTime? DecidedAtUtc);

public sealed record LoginRequest(string Email, string Password);

public sealed record LoginResponse(
    string AccessToken,
    DateTime ExpiresAtUtc,
    Guid UserId,
    string FullName,
    string Role);

public enum DecisionResult
{
    Success,
    NotFound,
    AlreadyDecided
}
