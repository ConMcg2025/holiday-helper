namespace Service.Admin;

public sealed record CreateNonWorkingDayRequest(DateOnly? CalendarDate, string? Name, string? Kind);
public sealed record UpdateNonWorkingDayRequest(string? Name, string? Kind);
public sealed record NonWorkingDayDetails(Guid Id, DateOnly CalendarDate, DateOnly EffectiveFrom,
    string Name, string Kind, bool IsNonWorking, DateTime CreatedAtUtc);
public sealed class CalendarConflictException(string message) : Exception(message) { }
