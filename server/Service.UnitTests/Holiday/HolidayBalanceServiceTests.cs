using Infrastructure.Entities;
using Service.Holiday;
using Service.Accountant;

namespace Service.UnitTests.Holiday;

public sealed class HolidayBalanceServiceTests
{
    private static readonly DateOnly Start = new(2026, 1, 1);
    private static readonly DateOnly Today = new(2026, 2, 1);

    [Fact]
    public async Task Calculate_CurrentBalance_SeparatesAccounts()
    {
        var result = await Calculate(Today);
        Assert.False(result.IsProjection);
        Assert.Equal(Today, result.AsOf);
        Assert.Equal(2, result.Accounts.Count);
        var ordinary = Assert.Single(result.Accounts, x => x.AccountType == "Weeks1To5");
        Assert.Equal(15.39m, ordinary.AvailableHours);
        var sixth = Assert.Single(result.Accounts, x => x.AccountType == "Week6");
        Assert.Equal(3.08m, sixth.RemainingHours);
        Assert.Equal(0m, sixth.AvailableHours);
    }

    [Fact]
    public async Task Calculate_FutureBalance_IncludesCompletedMonths()
    {
        var result = await Calculate(new(2026, 4, 1));
        Assert.True(result.IsProjection);
        Assert.Equal(46.18m, Assert.Single(result.Accounts, x => x.AccountType == "Weeks1To5").AccruedHours);
        Assert.Equal(9.25m, Assert.Single(result.Accounts, x => x.AccountType == "Week6").AccruedHours);
    }

    [Theory]
    [InlineData(2026, 12, 31, true)]
    [InlineData(2027, 1, 1, false)]
    public async Task Calculate_OrdinaryExpiry(int year, int month, int day, bool available)
    {
        var result = await Calculate(new(year, month, day));
        var account = Assert.Single(result.Accounts, x => x.AccountType == "Weeks1To5" && x.EarningStart == new DateOnly(2025, 9, 1));
        Assert.Equal(new DateOnly(2026, 12, 31), account.UsageEnd);
        Assert.Equal(123.14m, account.RemainingHours);
        Assert.Equal(available ? 123.14m : 0m, account.AvailableHours);
    }

    [Theory]
    [InlineData(2027, 4, 30, false)]
    [InlineData(2027, 5, 1, true)]
    [InlineData(2028, 4, 30, true)]
    [InlineData(2028, 5, 1, false)]
    public async Task Calculate_Week6UsageWindow(int year, int month, int day, bool available)
    {
        var result = await Calculate(new(year, month, day));
        var account = Assert.Single(result.Accounts, x => x.AccountType == "Week6" && x.EarningStart == Start);
        Assert.Equal(new DateOnly(2027, 5, 1), account.UsageStart);
        Assert.Equal(new DateOnly(2028, 4, 30), account.UsageEnd);
        Assert.Equal(37m, account.RemainingHours);
        Assert.Equal(available ? 37m : 0m, account.AvailableHours);
    }

    [Theory]
    [InlineData("Pending", 8, 0)]
    [InlineData("Approved", 0, 8)]
    [InlineData("Declined", 0, 0)]
    public async Task Calculate_RequestStatus_ControlsReservationAndDeduction(string status, int reserved, int approved)
    {
        var result = await Calculate(Today, status);
        var account = Assert.Single(result.Accounts, x => x.AccountType == "Weeks1To5");
        Assert.Equal((decimal)reserved, account.ReservedHours);
        Assert.Equal((decimal)approved, account.ApprovedHours);
        Assert.Equal(15.39m - reserved - approved, account.AvailableHours);
    }

    private static Task<HolidayBalanceResult> Calculate(DateOnly asOf, string? status = null)
    {
        var employee = new EmployeeProfile { UserId = Guid.NewGuid(), EmploymentStartDate = Start };
        var rule = new HolidayRule { Id = Guid.NewGuid(), EffectiveFrom = Start,
            Weeks1To5DaysPerMonth = 2.08m, Week6HoursPerMonth = 3.083m, FullTimeWeeklyHours = 37m,
            Week6Enabled = true, Weeks1To5EarningStartMonth = 9, Weeks1To5UsageMonths = 16,
            Week6EarningStartMonth = 1, Week6UsageOffsetMonths = 16, Week6UsageMonths = 12 };
        var schedule = new WorkingSchedule { Id = Guid.NewGuid(), EmployeeUserId = employee.UserId, EffectiveFrom = Start };
        var days = Enumerable.Range(1, 5).Select(day => new WorkingScheduleDay { ScheduleId = schedule.Id,
            Weekday = day, StartTime = TimeSpan.FromHours(8), EndTime = TimeSpan.FromHours(day == 5 ? 13 : 16) }).ToList();
        var accounts = new List<HolidayAccount>();
        var requests = new List<HolidayRequest>();
        var allocations = new List<HolidayRequestAllocation>();
        if (status is not null)
        {
            var account = new HolidayAccount { Id = Guid.NewGuid(), EmployeeUserId = employee.UserId,
                AccountType = "Weeks1To5", EarningStart = new(2025, 9, 1), EarningEnd = new(2026, 8, 31),
                UsageStart = new(2025, 9, 1), UsageEnd = new(2026, 12, 31), RuleId = rule.Id };
            var date = new DateOnly(2026, 2, 2);
            var request = new HolidayRequest { Id = Guid.NewGuid(), EmployeeUserId = employee.UserId,
                AccountType = account.AccountType, StartDate = date, EndDate = date, RequestedHours = 8m, Status = status };
            accounts.Add(account);
            requests.Add(request);
            allocations.Add(new HolidayRequestAllocation { Id = Guid.NewGuid(), RequestId = request.Id,
                AccountId = account.Id, EmployeeUserId = employee.UserId, AccountType = account.AccountType,
                HolidayDate = date, Hours = 8m, ScheduleId = schedule.Id, RuleId = rule.Id });
        }
        var service = new HolidayBalanceService(null!, null!);
        return service.CalculateAsync(employee, asOf, Today, [rule], [schedule], days,
            accounts, [], requests, allocations, false, false, CancellationToken.None);
    }
}
