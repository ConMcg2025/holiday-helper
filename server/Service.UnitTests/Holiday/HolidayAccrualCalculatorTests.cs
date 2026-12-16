using Infrastructure.Entities;
using Service.Holiday;

namespace Service.UnitTests.Holiday;

public sealed class HolidayAccrualCalculatorTests
{
    private static readonly DateOnly January = new(2026, 1, 1);
    private static readonly DateOnly February = new(2026, 2, 1);

    private static HolidayRule Rule(DateOnly effectiveFrom) => new()
    {
        Id = Guid.NewGuid(), EffectiveFrom = effectiveFrom,
        Weeks1To5DaysPerMonth = 2.08m, Week6HoursPerMonth = 3.083m,
        FullTimeWeeklyHours = 37m, Week6Enabled = true,
        Weeks1To5EarningStartMonth = 9, Weeks1To5UsageMonths = 16,
        Week6EarningStartMonth = 1, Week6UsageOffsetMonths = 16,
        Week6UsageMonths = 12
    };

    private static (WorkingSchedule Schedule, WorkingScheduleDay[] Days) Schedule(
        DateOnly effectiveFrom, bool halfTime = false)
    {
        var schedule = new WorkingSchedule { Id = Guid.NewGuid(), EffectiveFrom = effectiveFrom };
        var days = Enumerable.Range(1, 5).Select(day => new WorkingScheduleDay
        {
            ScheduleId = schedule.Id, Weekday = day,
            StartTime = TimeSpan.FromHours(8),
            EndTime = TimeSpan.FromHours(8 + (day == 5 ? 5 : 8) / (halfTime ? 2.0 : 1.0))
        }).ToArray();
        return (schedule, days);
    }

    [Theory]
    [InlineData(false, 1539, 308)]
    [InlineData(true, 770, 154)]
    public void CompletedMonth_AccruesProportionalHours(bool halfTime, int ordinaryHundredths, int week6Hundredths)
    {
        var rule = Rule(January);
        var (schedule, days) = Schedule(January, halfTime);
        var ordinary = Assert.Single(HolidayAccrualCalculator.CalculateOrdinary(January, February, [rule], [schedule], days));
        var week6 = Assert.Single(HolidayAccrualCalculator.CalculateWeek6(January, February, [rule], [schedule], days));
        Assert.Equal(ordinaryHundredths / 100m, ordinary.Hours);
        Assert.Equal(week6Hundredths / 100m, week6.Hours);
    }

    [Fact]
    public void OrdinaryAccrual_FullEarningYear_RoundsCumulatively()
    {
        var start = new DateOnly(2026, 9, 1);
        var (schedule, days) = Schedule(start);
        var result = HolidayAccrualCalculator.CalculateOrdinary(start, start.AddYears(1), [Rule(start)], [schedule], days);
        Assert.Equal(12, result.Count);
        Assert.Equal(184.70m, result.Sum(x => x.Hours));
    }

    [Fact]
    public void Week6Accrual_FullEarningYear_RoundsCumulatively()
    {
        var (schedule, days) = Schedule(January);
        var result = HolidayAccrualCalculator.CalculateWeek6(January, January.AddYears(1), [Rule(January)], [schedule], days);
        Assert.Equal(12, result.Count);
        Assert.Equal(37.00m, result.Sum(x => x.Hours));
    }

    [Theory]
    [InlineData(2025, 12, 31)]
    [InlineData(2026, 1, 31)]
    public void NoCompletedEmploymentMonth_ReturnsNoAccrual(int year, int month, int day)
    {
        var asOf = new DateOnly(year, month, day);
        var (schedule, days) = Schedule(January);
        var rule = Rule(January);
        Assert.Empty(HolidayAccrualCalculator.CalculateOrdinary(January, asOf, [rule], [schedule], days));
        Assert.Empty(HolidayAccrualCalculator.CalculateWeek6(January, asOf, [rule], [schedule], days));
    }

    [Fact]
    public void PartialJanuary_AccruesOnlyEmployedCalendarDays()
    {
        var start = new DateOnly(2026, 1, 16);
        var (schedule, days) = Schedule(start);
        var rule = Rule(January);
        Assert.Equal(8.29m, Assert.Single(HolidayAccrualCalculator.CalculateOrdinary(start, February, [rule], [schedule], days)).Hours);
        Assert.Equal(1.59m, Assert.Single(HolidayAccrualCalculator.CalculateWeek6(start, February, [rule], [schedule], days)).Hours);
    }

    [Fact]
    public void DisabledWeek6_DoesNotAffectOrdinaryAccrual()
    {
        var rule = Rule(January);
        rule.Week6Enabled = false;
        var (schedule, days) = Schedule(January);
        Assert.Empty(HolidayAccrualCalculator.CalculateWeek6(January, February, [rule], [schedule], days));
        Assert.Equal(15.39m, Assert.Single(HolidayAccrualCalculator.CalculateOrdinary(January, February, [rule], [schedule], days)).Hours);
    }

    [Fact]
    public void HistoricalRateChange_PreservesEarlierAccrual()
    {
        var oldRule = Rule(January);
        var newRule = Rule(February);
        newRule.Weeks1To5DaysPerMonth = 2.16m;
        newRule.Week6HoursPerMonth = 4m;
        var (schedule, days) = Schedule(January);
        var march = February.AddMonths(1);
        var ordinary = HolidayAccrualCalculator.CalculateOrdinary(January, march, [oldRule, newRule], [schedule], days);
        var week6 = HolidayAccrualCalculator.CalculateWeek6(January, march, [oldRule, newRule], [schedule], days);
        Assert.Collection(ordinary,
            x => { Assert.Equal(oldRule.Id, x.RuleId); Assert.Equal(15.39m, x.Hours); },
            x => { Assert.Equal(newRule.Id, x.RuleId); Assert.Equal(15.99m, x.Hours); });
        Assert.Collection(week6,
            x => { Assert.Equal(oldRule.Id, x.RuleId); Assert.Equal(3.08m, x.Hours); },
            x => { Assert.Equal(newRule.Id, x.RuleId); Assert.Equal(4m, x.Hours); });
    }

    [Fact]
    public void AccrualSegments_UseSeparateEarningAndUsagePeriods()
    {
        var rule = Rule(January);
        var (schedule, days) = Schedule(January);
        var ordinary = Assert.Single(HolidayAccrualCalculator.CalculateOrdinary(January, February, [rule], [schedule], days));
        var week6 = Assert.Single(HolidayAccrualCalculator.CalculateWeek6(January, February, [rule], [schedule], days));
        Assert.Equal(new DateOnly(2025, 9, 1), ordinary.EarningStart);
        Assert.Equal(new DateOnly(2026, 8, 31), ordinary.EarningEnd);
        Assert.Equal(new DateOnly(2026, 12, 31), ordinary.UsageEnd);
        Assert.Equal(January, week6.EarningStart);
        Assert.Equal(new DateOnly(2026, 12, 31), week6.EarningEnd);
        Assert.Equal(new DateOnly(2027, 5, 1), week6.UsageStart);
        Assert.Equal(new DateOnly(2028, 4, 30), week6.UsageEnd);
        Assert.Equal(new DateOnly(2026, 1, 31), ordinary.EffectiveDate);
        Assert.Equal(ordinary.EffectiveDate, week6.EffectiveDate);
        Assert.Equal(schedule.Id, ordinary.ScheduleId);
        Assert.Equal(schedule.Id, week6.ScheduleId);
    }

    [Fact]
    public void MissingSchedule_RejectsAccrual()
    {
        var rule = Rule(January);
        Assert.Throws<InvalidOperationException>(() => HolidayAccrualCalculator.CalculateOrdinary(January, February, [rule], [], []));
        Assert.Throws<InvalidOperationException>(() => HolidayAccrualCalculator.CalculateWeek6(January, February, [rule], [], []));
    }
}
