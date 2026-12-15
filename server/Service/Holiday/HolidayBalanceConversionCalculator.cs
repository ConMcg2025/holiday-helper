using Infrastructure.Entities;

namespace Service.Holiday;

public sealed record HolidayBalanceConversionResult(
    decimal PreviousHours, decimal ConvertedHours, decimal AdjustmentHours);

public static class HolidayBalanceConversionCalculator
{
    public static HolidayBalanceConversionResult Calculate(
        decimal remainingHours, decimal previousWeeklyHours, decimal newWeeklyHours)
    {
        if (previousWeeklyHours <= 0m)
            throw new ArgumentOutOfRangeException(nameof(previousWeeklyHours));
        if (newWeeklyHours <= 0m)
            throw new ArgumentOutOfRangeException(nameof(newWeeklyHours));
        if (remainingHours != decimal.Round(remainingHours, 2))
            throw new ArgumentException("The ledger balance must have at most two decimal places.", nameof(remainingHours));

        var converted = decimal.Round(remainingHours * newWeeklyHours / previousWeeklyHours,
            2, MidpointRounding.AwayFromZero);
        return new(remainingHours, converted, converted - remainingHours);
    }

    public static decimal CalculateWeeklyHours(IEnumerable<WorkingScheduleDay> days)
    {
        ArgumentNullException.ThrowIfNull(days);
        var scheduleDays = days.ToList();
        if (scheduleDays.Count == 0 || scheduleDays.Select(x => x.ScheduleId).Distinct().Count() != 1 ||
            scheduleDays.Select(x => x.Weekday).Distinct().Count() != scheduleDays.Count ||
            scheduleDays.Any(x => x.Weekday is < 1 or > 5 || x.EndTime <= x.StartTime))
            throw new ArgumentException("Expected valid Monday-Friday days for one working schedule.", nameof(days));

        return scheduleDays.Sum(x => (decimal)(x.EndTime - x.StartTime).Ticks / TimeSpan.TicksPerHour);
    }
}
