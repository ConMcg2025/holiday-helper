namespace Service.Holiday;

public sealed record OrdinaryAccrualSegment(
    DateOnly EffectiveDate, DateOnly EarningStart, DateOnly EarningEnd,
    DateOnly UsageEnd, Guid RuleId, Guid ScheduleId, decimal Hours);

public sealed record OrdinaryAccrualResult(int AccountsCreated, int EntriesCreated, decimal HoursAdded);

public sealed record Week6AccrualSegment(
    DateOnly EffectiveDate, DateOnly EarningStart, DateOnly EarningEnd,
    DateOnly UsageStart, DateOnly UsageEnd, Guid RuleId, Guid ScheduleId, decimal Hours);

public sealed record Week6AccrualResult(int AccountsCreated, int EntriesCreated, decimal HoursAdded);
