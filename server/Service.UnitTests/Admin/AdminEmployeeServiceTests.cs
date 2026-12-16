using Service.Admin;

namespace Service.UnitTests.Admin;

public sealed class AdminEmployeeServiceTests
{
    // Invalid requests must be rejected before either dependency is used.
    private readonly AdminEmployeeService service = new(null!, null!);

    private static WorkingDayInput Day(int weekday = 1, int start = 8, int end = 16) =>
        new(weekday, TimeSpan.FromHours(start), TimeSpan.FromHours(end));

    private static CreateEmployeeRequest ValidRequest() => new(
        "employee@businessesbjerg.com", "Test Employee", "TestPassword123",
        "Employee", "Administration", new DateOnly(2026, 1, 1), new[] { Day() });

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("invalid-email")]
    [InlineData("Test Employee <employee@example.com>")]
    public async Task CreateAsync_RejectsInvalidEmail(string? email)
    {
        await Assert.ThrowsAsync<ArgumentException>(() => service.CreateAsync(
            ValidRequest() with { Email = email! }, CancellationToken.None));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public async Task CreateAsync_RejectsMissingName(string? name)
    {
        await Assert.ThrowsAsync<ArgumentException>(() => service.CreateAsync(
            ValidRequest() with { FullName = name! }, CancellationToken.None));
    }

    [Fact]
    public async Task CreateAsync_RejectsLongName()
    {
        await Assert.ThrowsAsync<ArgumentException>(() => service.CreateAsync(
            ValidRequest() with { FullName = new string('a', 201) }, CancellationToken.None));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("        ")]
    [InlineData("1234567")]
    public async Task CreateAsync_RejectsInvalidPassword(string? password)
    {
        await Assert.ThrowsAsync<ArgumentException>(() => service.CreateAsync(
            ValidRequest() with { Password = password! }, CancellationToken.None));
    }

    [Fact]
    public async Task CreateAsync_RejectsLongPassword()
    {
        await Assert.ThrowsAsync<ArgumentException>(() => service.CreateAsync(
            ValidRequest() with { Password = new string('a', 257) }, CancellationToken.None));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("Admin")]
    [InlineData("Unknown")]
    public async Task CreateAsync_RejectsInvalidRole(string? role)
    {
        await Assert.ThrowsAsync<ArgumentException>(() => service.CreateAsync(
            ValidRequest() with { Role = role! }, CancellationToken.None));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public async Task CreateAsync_RejectsMissingDepartment(string? department)
    {
        await Assert.ThrowsAsync<ArgumentException>(() => service.CreateAsync(
            ValidRequest() with { Department = department! }, CancellationToken.None));
    }

    [Fact]
    public async Task CreateAsync_RejectsLongDepartment()
    {
        await Assert.ThrowsAsync<ArgumentException>(() => service.CreateAsync(
            ValidRequest() with { Department = new string('a', 101) }, CancellationToken.None));
    }

    [Fact]
    public async Task CreateAsync_RejectsMissingEmploymentStartDate()
    {
        await Assert.ThrowsAsync<ArgumentException>(() => service.CreateAsync(
            ValidRequest() with { EmploymentStartDate = default }, CancellationToken.None));
    }

    public static TheoryData<WorkingDayInput[]?> InvalidSchedules => new()
    {
        null,
        Array.Empty<WorkingDayInput>(),
        new[] { Day(1), Day(2), Day(3), Day(4), Day(5), Day(6) },
        new[] { Day(1), Day(1) },
        new[] { Day(0) },
        new[] { Day(6) },
        new[] { Day(7) },
        new[] { Day(1, 16, 8) },
        new[] { Day(1, 8, 8) },
        new WorkingDayInput[] { null! }
    };

    [Theory]
    [MemberData(nameof(InvalidSchedules))]
    public async Task CreateAsync_RejectsInvalidSchedule(WorkingDayInput[]? days)
    {
        await Assert.ThrowsAsync<ArgumentException>(() => service.CreateAsync(
            ValidRequest() with { WorkingDays = days! }, CancellationToken.None));
    }

    [Theory]
    [MemberData(nameof(InvalidSchedules))]
    public async Task AddScheduleAsync_RejectsInvalidSchedule(WorkingDayInput[]? days)
    {
        var request = new CreateWorkingScheduleRequest(new DateOnly(2099, 1, 1), days!);
        await Assert.ThrowsAsync<ArgumentException>(() => service.AddScheduleAsync(
            Guid.NewGuid(), request, CancellationToken.None));
    }

    [Fact]
    public async Task AddScheduleAsync_RejectsMissingEffectiveDate()
    {
        var request = new CreateWorkingScheduleRequest(default, new[] { Day() });
        await Assert.ThrowsAsync<ArgumentException>(() => service.AddScheduleAsync(
            Guid.NewGuid(), request, CancellationToken.None));
    }

    [Theory]
    [InlineData("invalid-email", "Test Employee")]
    [InlineData("employee@example.com", "")]
    public async Task UpdateAsync_RejectsInvalidIdentity(string email, string name)
    {
        await Assert.ThrowsAsync<ArgumentException>(() => service.UpdateAsync(
            Guid.NewGuid(), new UpdateEmployeeRequest(email, name), CancellationToken.None));
    }
}
