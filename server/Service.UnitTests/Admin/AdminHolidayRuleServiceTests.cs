using Service.Admin;

namespace Service.UnitTests.Admin;

public sealed class AdminHolidayRuleServiceTests
{
    // Each case starts with a valid configuration and changes only one property.
    private static CreateHolidayRuleRequest ValidRequest(
        string? property = null, object? value = null) => new()
    {
        EffectiveFrom = property == nameof(CreateHolidayRuleRequest.EffectiveFrom) ? (DateOnly?)value : DateOnly.FromDateTime(DateTime.UtcNow).AddDays(7),
        Weeks1To5DaysPerMonth = property == nameof(CreateHolidayRuleRequest.Weeks1To5DaysPerMonth) ? (decimal?)value : 2.08m,
        Week6HoursPerMonth = property == nameof(CreateHolidayRuleRequest.Week6HoursPerMonth) ? (decimal?)value : 3.083m,
        FullTimeWeeklyHours = property == nameof(CreateHolidayRuleRequest.FullTimeWeeklyHours) ? (decimal?)value : 37m,
        Week6Enabled = property == nameof(CreateHolidayRuleRequest.Week6Enabled) ? (bool?)value : true,
        Weeks1To5EarningStartMonth = property == nameof(CreateHolidayRuleRequest.Weeks1To5EarningStartMonth) ? (int?)value : 9,
        Weeks1To5UsageMonths = property == nameof(CreateHolidayRuleRequest.Weeks1To5UsageMonths) ? (int?)value : 16,
        Week6EarningStartMonth = property == nameof(CreateHolidayRuleRequest.Week6EarningStartMonth) ? (int?)value : 1,
        Week6UsageOffsetMonths = property == nameof(CreateHolidayRuleRequest.Week6UsageOffsetMonths) ? (int?)value : 16,
        Week6UsageMonths = property == nameof(CreateHolidayRuleRequest.Week6UsageMonths) ? (int?)value : 12,
        MainHolidayWorkingDays = property == nameof(CreateHolidayRuleRequest.MainHolidayWorkingDays) ? (int?)value : 15,
        MainHolidayStartMonth = property == nameof(CreateHolidayRuleRequest.MainHolidayStartMonth) ? (int?)value : 5,
        MainHolidayEndMonth = property == nameof(CreateHolidayRuleRequest.MainHolidayEndMonth) ? (int?)value : 9,
        MainHolidayNoticeMonths = property == nameof(CreateHolidayRuleRequest.MainHolidayNoticeMonths) ? (int?)value : 3,
        OtherHolidayNoticeMonths = property == nameof(CreateHolidayRuleRequest.OtherHolidayNoticeMonths) ? (int?)value : 1,
        Weeks1To5MaxDebtWeeks = property == nameof(CreateHolidayRuleRequest.Weeks1To5MaxDebtWeeks) ? (decimal?)value : 1m,
    };

    [Fact]
    public void ValidateAndCreate_ValidRequest_PreservesAllProperties()
    {
        var request = ValidRequest();
        var rule = AdminHolidayRuleService.ValidateAndCreate(request);
        Assert.NotEqual(Guid.Empty, rule.Id);
        Assert.Equal(request.EffectiveFrom!.Value, rule.EffectiveFrom);
        Assert.Equal(request.Weeks1To5DaysPerMonth!.Value, rule.Weeks1To5DaysPerMonth);
        Assert.Equal(request.Week6HoursPerMonth!.Value, rule.Week6HoursPerMonth);
        Assert.Equal(request.FullTimeWeeklyHours!.Value, rule.FullTimeWeeklyHours);
        Assert.Equal(request.Week6Enabled!.Value, rule.Week6Enabled);
        Assert.Equal(request.Weeks1To5EarningStartMonth!.Value, rule.Weeks1To5EarningStartMonth);
        Assert.Equal(request.Weeks1To5UsageMonths!.Value, rule.Weeks1To5UsageMonths);
        Assert.Equal(request.Week6EarningStartMonth!.Value, rule.Week6EarningStartMonth);
        Assert.Equal(request.Week6UsageOffsetMonths!.Value, rule.Week6UsageOffsetMonths);
        Assert.Equal(request.Week6UsageMonths!.Value, rule.Week6UsageMonths);
        Assert.Equal(request.MainHolidayWorkingDays!.Value, rule.MainHolidayWorkingDays);
        Assert.Equal(request.MainHolidayStartMonth!.Value, rule.MainHolidayStartMonth);
        Assert.Equal(request.MainHolidayEndMonth!.Value, rule.MainHolidayEndMonth);
        Assert.Equal(request.MainHolidayNoticeMonths!.Value, rule.MainHolidayNoticeMonths);
        Assert.Equal(request.OtherHolidayNoticeMonths!.Value, rule.OtherHolidayNoticeMonths);
        Assert.Equal(request.Weeks1To5MaxDebtWeeks!.Value, rule.Weeks1To5MaxDebtWeeks);
    }

    [Fact]
    public void ValidateAndCreate_NullRequest_Throws() =>
        Assert.Throws<ArgumentNullException>(() => AdminHolidayRuleService.ValidateAndCreate(null!));

    [Theory]
    [InlineData(nameof(CreateHolidayRuleRequest.EffectiveFrom))]
    [InlineData(nameof(CreateHolidayRuleRequest.Weeks1To5DaysPerMonth))]
    [InlineData(nameof(CreateHolidayRuleRequest.Week6HoursPerMonth))]
    [InlineData(nameof(CreateHolidayRuleRequest.FullTimeWeeklyHours))]
    [InlineData(nameof(CreateHolidayRuleRequest.Week6Enabled))]
    [InlineData(nameof(CreateHolidayRuleRequest.Weeks1To5EarningStartMonth))]
    [InlineData(nameof(CreateHolidayRuleRequest.Weeks1To5UsageMonths))]
    [InlineData(nameof(CreateHolidayRuleRequest.Week6EarningStartMonth))]
    [InlineData(nameof(CreateHolidayRuleRequest.Week6UsageOffsetMonths))]
    [InlineData(nameof(CreateHolidayRuleRequest.Week6UsageMonths))]
    [InlineData(nameof(CreateHolidayRuleRequest.MainHolidayWorkingDays))]
    [InlineData(nameof(CreateHolidayRuleRequest.MainHolidayStartMonth))]
    [InlineData(nameof(CreateHolidayRuleRequest.MainHolidayEndMonth))]
    [InlineData(nameof(CreateHolidayRuleRequest.MainHolidayNoticeMonths))]
    [InlineData(nameof(CreateHolidayRuleRequest.OtherHolidayNoticeMonths))]
    [InlineData(nameof(CreateHolidayRuleRequest.Weeks1To5MaxDebtWeeks))]
    public void ValidateAndCreate_MissingProperty_Throws(string property)
    {
        var exception = Assert.Throws<ArgumentException>(() =>
            AdminHolidayRuleService.ValidateAndCreate(ValidRequest(property)));
        Assert.Contains(property, exception.Message);
    }

    [Theory]
    [InlineData(-1)]
    [InlineData(0)]
    public void ValidateAndCreate_NonFutureDate_Throws(int offset)
    {
        var date = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(offset);
        Assert.Throws<ArgumentException>(() => AdminHolidayRuleService.ValidateAndCreate(
            ValidRequest(nameof(CreateHolidayRuleRequest.EffectiveFrom), date)));
    }

    [Theory]
    [InlineData(nameof(CreateHolidayRuleRequest.Weeks1To5EarningStartMonth), 0)]
    [InlineData(nameof(CreateHolidayRuleRequest.Weeks1To5EarningStartMonth), 13)]
    [InlineData(nameof(CreateHolidayRuleRequest.Weeks1To5UsageMonths), 11)]
    [InlineData(nameof(CreateHolidayRuleRequest.Week6EarningStartMonth), 0)]
    [InlineData(nameof(CreateHolidayRuleRequest.Week6EarningStartMonth), 13)]
    [InlineData(nameof(CreateHolidayRuleRequest.Week6UsageOffsetMonths), 11)]
    [InlineData(nameof(CreateHolidayRuleRequest.Week6UsageMonths), 0)]
    [InlineData(nameof(CreateHolidayRuleRequest.MainHolidayWorkingDays), 0)]
    [InlineData(nameof(CreateHolidayRuleRequest.MainHolidayStartMonth), 0)]
    [InlineData(nameof(CreateHolidayRuleRequest.MainHolidayStartMonth), 13)]
    [InlineData(nameof(CreateHolidayRuleRequest.MainHolidayEndMonth), 0)]
    [InlineData(nameof(CreateHolidayRuleRequest.MainHolidayEndMonth), 13)]
    [InlineData(nameof(CreateHolidayRuleRequest.MainHolidayNoticeMonths), -1)]
    [InlineData(nameof(CreateHolidayRuleRequest.OtherHolidayNoticeMonths), -1)]
    public void ValidateAndCreate_InvalidInteger_Throws(string property, int value)
    {
        var exception = Assert.Throws<ArgumentException>(() =>
            AdminHolidayRuleService.ValidateAndCreate(ValidRequest(property, value)));
        Assert.Contains(property, exception.Message);
    }

    [Theory]
    [InlineData(nameof(CreateHolidayRuleRequest.Weeks1To5DaysPerMonth), "0")]
    [InlineData(nameof(CreateHolidayRuleRequest.Weeks1To5DaysPerMonth), "10000")]
    [InlineData(nameof(CreateHolidayRuleRequest.Weeks1To5DaysPerMonth), "2.08001")]
    [InlineData(nameof(CreateHolidayRuleRequest.Week6HoursPerMonth), "-0.0001")]
    [InlineData(nameof(CreateHolidayRuleRequest.Week6HoursPerMonth), "10000")]
    [InlineData(nameof(CreateHolidayRuleRequest.Week6HoursPerMonth), "3.08301")]
    [InlineData(nameof(CreateHolidayRuleRequest.FullTimeWeeklyHours), "0")]
    [InlineData(nameof(CreateHolidayRuleRequest.FullTimeWeeklyHours), "10000")]
    [InlineData(nameof(CreateHolidayRuleRequest.FullTimeWeeklyHours), "37.001")]
    [InlineData(nameof(CreateHolidayRuleRequest.Weeks1To5MaxDebtWeeks), "-0.01")]
    [InlineData(nameof(CreateHolidayRuleRequest.Weeks1To5MaxDebtWeeks), "1000")]
    [InlineData(nameof(CreateHolidayRuleRequest.Weeks1To5MaxDebtWeeks), "1.001")]
    public void ValidateAndCreate_InvalidDecimal_Throws(string property, string value)
    {
        var number = decimal.Parse(value, System.Globalization.CultureInfo.InvariantCulture);
        var exception = Assert.Throws<ArgumentException>(() =>
            AdminHolidayRuleService.ValidateAndCreate(ValidRequest(property, number)));
        Assert.Contains(property, exception.Message);
    }

    [Fact]
    public void ValidateAndCreate_Week6Disabled_IsAccepted()
    {
        var rule = AdminHolidayRuleService.ValidateAndCreate(
            ValidRequest(nameof(CreateHolidayRuleRequest.Week6Enabled), false));
        Assert.False(rule.Week6Enabled);
    }

    [Theory]
    [InlineData(nameof(CreateHolidayRuleRequest.Week6HoursPerMonth))]
    [InlineData(nameof(CreateHolidayRuleRequest.Weeks1To5MaxDebtWeeks))]
    public void ValidateAndCreate_AllowedZeroDecimal_IsAccepted(string property)
    {
        var rule = AdminHolidayRuleService.ValidateAndCreate(ValidRequest(property, 0m));
        Assert.Equal(0m, property == nameof(CreateHolidayRuleRequest.Week6HoursPerMonth)
            ? rule.Week6HoursPerMonth : rule.Weeks1To5MaxDebtWeeks);
    }
}
