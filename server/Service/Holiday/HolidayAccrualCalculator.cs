using Infrastructure.Entities;

namespace Service.Holiday;

public static class HolidayAccrualCalculator
{
    public static IReadOnlyList<OrdinaryAccrualSegment> CalculateOrdinary(
        DateOnly employmentStart, DateOnly asOf,
        IReadOnlyList<HolidayRule> rules, IReadOnlyList<WorkingSchedule> schedules,
        IReadOnlyList<WorkingScheduleDay> workingDays)
    {
        var result = new List<OrdinaryAccrualSegment>();
        var totals = new Dictionary<DateOnly, decimal>();
        var periods = new Dictionary<DateOnly, (DateOnly End, DateOnly UsageEnd)>();
        var month = new DateOnly(employmentStart.Year, employmentStart.Month, 1);
        var cutoff = new DateOnly(asOf.Year, asOf.Month, 1);
        var weeklyHours = workingDays.GroupBy(x => x.ScheduleId).ToDictionary(
            g => g.Key, g => g.Sum(x => (decimal)(x.EndTime - x.StartTime).Ticks / TimeSpan.TicksPerHour));
        while (month < cutoff)
        {
            var nextMonth = month.AddMonths(1);
            var first = employmentStart > month ? employmentStart : month;
            var employedDays = nextMonth.DayNumber - first.DayNumber;
            var fullMonth = first == month;
            var day = first;
            while (day < nextMonth)
            {
                var rule = rules.Where(x => x.EffectiveFrom <= day).MaxBy(x => x.EffectiveFrom)
                           ?? throw new InvalidOperationException($"No holiday rule applies on {day:yyyy-MM-dd}.");
                var schedule = schedules.Where(x => x.EffectiveFrom <= day).MaxBy(x => x.EffectiveFrom)
                               ?? throw new InvalidOperationException(
                                   $"No working schedule applies on {day:yyyy-MM-dd}.");
                if (!weeklyHours.TryGetValue(schedule.Id, out var hours) || hours <= 0)
                    throw new InvalidOperationException("Working schedule has no positive weekly hours.");
                var end = nextMonth;
                foreach (var date in rules.Select(x => x.EffectiveFrom).Concat(schedules.Select(x => x.EffectiveFrom)))
                    if (date > day && date < end)
                        end = date;
                var start = new DateOnly(day.Year, rule.Weeks1To5EarningStartMonth, 1);
                if (start > day) start = start.AddYears(-1);
                var earningEnd = start.AddYears(1).AddDays(-1);
                var usageEnd = start.AddMonths(rule.Weeks1To5UsageMonths).AddDays(-1);
                if (periods.TryGetValue(start, out var period) && period != (earningEnd, usageEnd) ||
                    periods.Any(x => x.Key != start && x.Key <= earningEnd && x.Value.End >= start))
                    throw new InvalidOperationException(
                        "Overlapping or changed earning periods require a transition policy.");
                periods[start] = (earningEnd, usageEnd);
                var dailyRate = rule.Weeks1To5DaysPerMonth / employedDays;
                if (!fullMonth) dailyRate = Math.Min(0.07m, dailyRate);
                var raw = dailyRate * (end.DayNumber - day.DayNumber) * hours / 5m;
                var previous = totals.GetValueOrDefault(start);
                var cumulative = previous + raw;
                totals[start] = cumulative;
                var rounded = Round(cumulative) - Round(previous);
                if (rounded > 0)
                    result.Add(new(end.AddDays(-1), start, earningEnd, usageEnd, rule.Id, schedule.Id, rounded));
                day = end;
            }

            month = nextMonth;
        }

        return result;
    }

    public static IReadOnlyList<Week6AccrualSegment> CalculateWeek6(
        DateOnly employmentStart, DateOnly asOf,
        IReadOnlyList<HolidayRule> rules, IReadOnlyList<WorkingSchedule> schedules,
        IReadOnlyList<WorkingScheduleDay> workingDays)
    {
        var result = new List<Week6AccrualSegment>();
        var totals = new Dictionary<DateOnly, decimal>();
        var periods = new Dictionary<DateOnly, (DateOnly End, DateOnly UsageStart, DateOnly UsageEnd)>();
        var month = new DateOnly(employmentStart.Year, employmentStart.Month, 1);
        var cutoff = new DateOnly(asOf.Year, asOf.Month, 1);
        var weeklyHours = workingDays.GroupBy(x => x.ScheduleId).ToDictionary(
            g => g.Key, g => g.Sum(x => (decimal)(x.EndTime - x.StartTime).Ticks / TimeSpan.TicksPerHour));
        while (month < cutoff)
        {
            var nextMonth = month.AddMonths(1);
            var first = employmentStart > month ? employmentStart : month;
            var day = first;
            while (day < nextMonth)
            {
                var rule = rules.Where(x => x.EffectiveFrom <= day).MaxBy(x => x.EffectiveFrom)
                           ?? throw new InvalidOperationException($"No holiday rule applies on {day:yyyy-MM-dd}.");
                var schedule = schedules.Where(x => x.EffectiveFrom <= day).MaxBy(x => x.EffectiveFrom)
                               ?? throw new InvalidOperationException(
                                   $"No working schedule applies on {day:yyyy-MM-dd}.");
                if (!weeklyHours.TryGetValue(schedule.Id, out var hours) || hours <= 0)
                    throw new InvalidOperationException("Working schedule has no positive weekly hours.");
                var end = nextMonth;
                foreach (var date in rules.Select(x => x.EffectiveFrom).Concat(schedules.Select(x => x.EffectiveFrom)))
                    if (date > day && date < end)
                        end = date;
                var start = new DateOnly(day.Year, rule.Week6EarningStartMonth, 1);
                if (start > day) start = start.AddYears(-1);
                var earningEnd = start.AddYears(1).AddDays(-1);
                var usageStart = start.AddMonths(rule.Week6UsageOffsetMonths);
                var usageEnd = usageStart.AddMonths(rule.Week6UsageMonths).AddDays(-1);
                if (periods.TryGetValue(start, out var period) && period != (earningEnd, usageStart, usageEnd) ||
                    periods.Any(x => x.Key != start && x.Key <= earningEnd && x.Value.End >= start))
                    throw new InvalidOperationException(
                        "Overlapping or changed earning periods require a transition policy.");
                periods[start] = (earningEnd, usageStart, usageEnd);
                var raw = rule.Week6Enabled
                    ? rule.Week6HoursPerMonth * hours / rule.FullTimeWeeklyHours
                    * (end.DayNumber - day.DayNumber) / (nextMonth.DayNumber - month.DayNumber)
                    : 0m;
                var previous = totals.GetValueOrDefault(start);
                var cumulative = previous + raw;
                totals[start] = cumulative;
                var rounded = Round(cumulative) - Round(previous);
                if (rounded > 0)
                    result.Add(new(end.AddDays(-1), start, earningEnd, usageStart, usageEnd, rule.Id, schedule.Id,
                        rounded));
                day = end;
            }

            month = nextMonth;
        }

        return result;
    }

    private static decimal Round(decimal hours) => decimal.Round(hours, 2, MidpointRounding.AwayFromZero);
}