namespace Service.Holiday;

public sealed record HolidayAccountBalance(Guid? AccountId, string AccountType,
    DateOnly EarningStart, DateOnly EarningEnd, DateOnly UsageStart, DateOnly UsageEnd,
    decimal AccruedHours, decimal AdjustmentHours, decimal ApprovedHours,
    decimal ReservedHours, decimal RemainingHours, decimal AvailableHours);

public sealed record HolidayBalanceResult(DateOnly AsOf, bool IsProjection,
    IReadOnlyList<HolidayAccountBalance> Accounts);
