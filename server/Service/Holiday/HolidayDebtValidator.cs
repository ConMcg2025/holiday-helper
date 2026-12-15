using Service.Accountant;

namespace Service.Holiday;

public sealed record HolidayDebtCheckpoint(DateOnly Date, decimal WeeklyHours,
    decimal MaximumDebtWeeks, decimal OrdinaryHours, decimal Week6Hours);

public sealed record HolidayDebtViolation(DateOnly Date, string AccountType,
    decimal ProjectedHours, decimal MinimumHours, string Message);

public static class HolidayDebtValidator
{
    public static decimal MinimumOrdinaryHours(decimal weeklyHours, decimal maximumDebtWeeks)
    {
        if (weeklyHours <= 0m)
            throw new ArgumentOutOfRangeException(nameof(weeklyHours));
        if (maximumDebtWeeks < 0m)
            throw new ArgumentOutOfRangeException(nameof(maximumDebtWeeks));

        return -decimal.Floor(weeklyHours * maximumDebtWeeks * 100m) / 100m;
    }

    public static HolidayDebtViolation? Validate(DateOnly from, DateOnly through,
        IEnumerable<HolidayDebtCheckpoint> checkpoints)
    {
        ArgumentNullException.ThrowIfNull(checkpoints);
        if (through < from)
            throw new ArgumentOutOfRangeException(nameof(through));
        var firstDeadline = new DateOnly(from.Year, 8, 31);
        if (firstDeadline < from) firstDeadline = firstDeadline.AddYears(1);
        if (through < firstDeadline)
            throw new ArgumentException("Projection must include the August repayment deadline.", nameof(through));

        var ordered = checkpoints.OrderBy(x => x.Date).ToArray();
        if (ordered.Length != through.DayNumber - from.DayNumber + 1)
            throw new ArgumentException("A checkpoint is required for every projected day.", nameof(checkpoints));
        for (var i = 0; i < ordered.Length; i++)
        {
            var point = ordered[i];
            if (point.Date != from.AddDays(i))
                throw new ArgumentException("Projection dates must be unique and consecutive.", nameof(checkpoints));
            if (point.OrdinaryHours != decimal.Round(point.OrdinaryHours, 2) ||
                point.Week6Hours != decimal.Round(point.Week6Hours, 2))
                throw new ArgumentException("Balances must have at most two decimal places.", nameof(checkpoints));
            var minimum = MinimumOrdinaryHours(point.WeeklyHours, point.MaximumDebtWeeks);
            if (point.Date.Month == 8 && point.Date.Day == 31) minimum = 0m;
            if (point.OrdinaryHours < minimum)
                return new(point.Date, HolidayAccountTypes.Weeks1To5, point.OrdinaryHours, minimum,
                    minimum == 0m && point.Date.Month == 8 && point.Date.Day == 31
                        ? "Ordinary holiday debt must be repaid by 31 August."
                        : "Ordinary holiday balance exceeds the permitted debt limit.");
            if (point.Week6Hours < 0m)
                return new(point.Date, HolidayAccountTypes.Week6, point.Week6Hours, 0m,
                    "Sixth-week holiday debt is not permitted.");
        }
        return null;
    }
}
