using Infrastructure.Entities;
using Service.Holiday;

namespace Service.UnitTests.Holiday;

public sealed class HolidayBalanceConversionCalculatorTests
{
    [Theory]
    [InlineData(7400, 3700, 1850, 3700, -3700)]
    [InlineData(3700, 1850, 3700, 7400, 3700)]
    [InlineData(7400, 3700, 3700, 7400, 0)]
    [InlineData(0, 3700, 1850, 0, 0)]
    [InlineData(-7400, 3700, 1850, -3700, 3700)]
    [InlineData(1, 3700, 1850, 1, 0)]
    [InlineData(-1, 3700, 1850, -1, 0)]
    public void Calculate_ConvertsBalanceAndAdjustment(int remaining, int previousWeekly,
        int newWeekly, int expected, int adjustment)
    {
        var result = HolidayBalanceConversionCalculator.Calculate(
            remaining / 100m, previousWeekly / 100m, newWeekly / 100m);

        Assert.Equal(remaining / 100m, result.PreviousHours);
        Assert.Equal(expected / 100m, result.ConvertedHours);
        Assert.Equal(adjustment / 100m, result.AdjustmentHours);
    }

    [Theory]
    [InlineData(0, 37, "previousWeeklyHours")]
    [InlineData(-1, 37, "previousWeeklyHours")]
    [InlineData(37, 0, "newWeeklyHours")]
    [InlineData(37, -1, "newWeeklyHours")]
    public void Calculate_RejectsNonPositiveWeeklyHours(int previous, int next, string parameter)
    {
        Assert.Throws<ArgumentOutOfRangeException>(parameter, () =>
            HolidayBalanceConversionCalculator.Calculate(74m, previous, next));
    }

    [Fact]
    public void Calculate_RejectsExcessBalancePrecision()
    {
        Assert.Throws<ArgumentException>("remainingHours", () =>
            HolidayBalanceConversionCalculator.Calculate(1.001m, 37m, 18.5m));
    }

    [Fact]
    public void CalculateWeeklyHours_FullTimeSchedule_IncludesEntireShift()
    {
        var id = Guid.NewGuid();
        var days = Enumerable.Range(1, 5)
            .Select(day => Day(id, day, 480, day == 5 ? 780 : 960)).ToArray();
        Assert.Equal(37m, HolidayBalanceConversionCalculator.CalculateWeeklyHours(days));
    }

    [Fact]
    public void CalculateWeeklyHours_PartTimeSchedule_AllowsFewerWorkingDays()
    {
        var id = Guid.NewGuid();
        WorkingScheduleDay[] days = [Day(id, 1, 480, 960), Day(id, 3, 480, 930), Day(id, 5, 480, 660)];
        Assert.Equal(18.5m, HolidayBalanceConversionCalculator.CalculateWeeklyHours(days));
    }

    [Theory]
    [InlineData(0, 480, 960)]
    [InlineData(6, 480, 960)]
    [InlineData(7, 480, 960)]
    [InlineData(1, 480, 480)]
    [InlineData(1, 960, 480)]
    public void CalculateWeeklyHours_RejectsInvalidDay(int weekday, int start, int end)
    {
        Assert.Throws<ArgumentException>("days", () =>
            HolidayBalanceConversionCalculator.CalculateWeeklyHours([Day(Guid.NewGuid(), weekday, start, end)]));
    }

    [Fact]
    public void CalculateWeeklyHours_RejectsDuplicateWeekdays()
    {
        var id = Guid.NewGuid();
        Assert.Throws<ArgumentException>("days", () =>
            HolidayBalanceConversionCalculator.CalculateWeeklyHours([Day(id, 1, 480, 960), Day(id, 1, 480, 780)]));
    }

    [Fact]
    public void CalculateWeeklyHours_RejectsMixedSchedules()
    {
        Assert.Throws<ArgumentException>("days", () =>
            HolidayBalanceConversionCalculator.CalculateWeeklyHours([Day(Guid.NewGuid(), 1, 480, 960), Day(Guid.NewGuid(), 2, 480, 960)]));
    }

    [Fact]
    public void CalculateWeeklyHours_RejectsEmptySchedule()
    {
        Assert.Throws<ArgumentException>("days", () =>
            HolidayBalanceConversionCalculator.CalculateWeeklyHours(Array.Empty<WorkingScheduleDay>()));
    }

    [Fact]
    public void CalculateWeeklyHours_RejectsNullSchedule()
    {
        Assert.Throws<ArgumentNullException>("days", () =>
            HolidayBalanceConversionCalculator.CalculateWeeklyHours(null!));
    }

    private static WorkingScheduleDay Day(Guid id, int weekday, int start, int end) => new()
    {
        ScheduleId = id, Weekday = weekday,
        StartTime = TimeSpan.FromMinutes(start), EndTime = TimeSpan.FromMinutes(end)
    };
}
