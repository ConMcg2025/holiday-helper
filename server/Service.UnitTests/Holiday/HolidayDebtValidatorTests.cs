using Service.Accountant;
using Service.Holiday;

namespace Service.UnitTests.Holiday;

public sealed class HolidayDebtValidatorTests
{
    private static readonly DateOnly From = new(2027, 8, 29);
    private static readonly DateOnly Deadline = new(2027, 8, 31);

    private static HolidayDebtCheckpoint[] Points(decimal ordinary = 0m, decimal week6 = 0m,
        decimal weekly = 37m, decimal debtWeeks = 1m) =>
        [new(From, weekly, debtWeeks, ordinary, week6),
         new(From.AddDays(1), weekly, debtWeeks, 0m, 0m),
         new(Deadline, weekly, debtWeeks, 0m, 0m)];

    [Theory]
    [InlineData(37, 1, -37)]
    [InlineData(18.5, 1, -18.5)]
    [InlineData(37, 0, 0)]
    [InlineData(37, 0.333, -12.32)]
    public void MinimumOrdinaryHours_CalculatesLimit(decimal weekly, decimal weeks, decimal expected)
        => Assert.Equal(expected, HolidayDebtValidator.MinimumOrdinaryHours(weekly, weeks));

    [Theory]
    [InlineData(0, 1)]
    [InlineData(-1, 1)]
    [InlineData(37, -1)]
    public void MinimumOrdinaryHours_RejectsInvalidInputs(decimal weekly, decimal weeks)
        => Assert.Throws<ArgumentOutOfRangeException>(() => HolidayDebtValidator.MinimumOrdinaryHours(weekly, weeks));

    [Theory]
    [InlineData(0, 37)]
    [InlineData(-37, 37)]
    [InlineData(-18.5, 18.5)]
    public void Validate_AcceptsPermittedDebtRepaidByDeadline(decimal ordinary, decimal weekly)
        => Assert.Null(HolidayDebtValidator.Validate(From, Deadline, Points(ordinary, weekly: weekly)));

    [Theory]
    [InlineData(-37.01, 37, 1, -37)]
    [InlineData(-18.51, 18.5, 1, -18.5)]
    [InlineData(-0.01, 37, 0, 0)]
    public void Validate_RejectsExcessOrdinaryDebt(decimal ordinary, decimal weekly, decimal weeks, decimal minimum)
    {
        var result = Assert.IsType<HolidayDebtViolation>(HolidayDebtValidator.Validate(From, Deadline,
            Points(ordinary, weekly: weekly, debtWeeks: weeks)));
        Assert.Equal(From, result.Date);
        Assert.Equal(HolidayAccountTypes.Weeks1To5, result.AccountType);
        Assert.Equal(ordinary, result.ProjectedHours);
        Assert.Equal(minimum, result.MinimumHours);
    }

    [Fact]
    public void Validate_RejectsWeek6Debt()
    {
        var result = Assert.IsType<HolidayDebtViolation>(HolidayDebtValidator.Validate(From, Deadline, Points(week6: -0.01m)));
        Assert.Equal(HolidayAccountTypes.Week6, result.AccountType);
        Assert.Equal(From, result.Date);
        Assert.Equal(-0.01m, result.ProjectedHours);
        Assert.Equal(0m, result.MinimumHours);
    }

    [Fact]
    public void Validate_RejectsUnpaidDebtOnAugust31()
    {
        var points = Points(-10m);
        points[2] = points[2] with { OrdinaryHours = -0.01m };
        var result = Assert.IsType<HolidayDebtViolation>(HolidayDebtValidator.Validate(From, Deadline, points));
        Assert.Equal(Deadline, result.Date);
        Assert.Equal(HolidayAccountTypes.Weeks1To5, result.AccountType);
        Assert.Equal(0m, result.MinimumHours);
    }

    [Fact]
    public void Validate_UsesChangedWeeklyHours()
    {
        var points = Points(-30m);
        points[1] = points[1] with { WeeklyHours = 18.5m, OrdinaryHours = -20m };
        var result = Assert.IsType<HolidayDebtViolation>(HolidayDebtValidator.Validate(From, Deadline, points));
        Assert.Equal(From.AddDays(1), result.Date);
        Assert.Equal(-18.5m, result.MinimumHours);
    }

    [Fact]
    public void Validate_AcceptsUnorderedConsecutiveCheckpoints()
        => Assert.Null(HolidayDebtValidator.Validate(From, Deadline, Points().Reverse()));

    [Fact]
    public void Validate_RejectsMissingDay()
        => Assert.Throws<ArgumentException>(() => HolidayDebtValidator.Validate(From, Deadline, Points().Take(2)));

    [Fact]
    public void Validate_RejectsDuplicateDay()
    {
        var points = Points();
        points[1] = points[0];
        Assert.Throws<ArgumentException>(() => HolidayDebtValidator.Validate(From, Deadline, points));
    }

    [Fact]
    public void Validate_RequiresNextAugustDeadline()
    {
        var september = new DateOnly(2027, 9, 1);
        Assert.Throws<ArgumentException>(() => HolidayDebtValidator.Validate(september, september, []));
    }

    [Fact]
    public void Validate_RejectsReversedDateRange()
        => Assert.Throws<ArgumentOutOfRangeException>(() => HolidayDebtValidator.Validate(Deadline, From, Points()));

    [Fact]
    public void Validate_RejectsNullCheckpoints()
        => Assert.Throws<ArgumentNullException>(() => HolidayDebtValidator.Validate(From, Deadline, null!));

    [Theory]
    [InlineData(0.001, 0)]
    [InlineData(0, 0.001)]
    public void Validate_RejectsExcessBalancePrecision(decimal ordinary, decimal week6)
        => Assert.Throws<ArgumentException>(() => HolidayDebtValidator.Validate(From, Deadline, Points(ordinary, week6)));
}
