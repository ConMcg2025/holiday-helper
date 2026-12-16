using Service.Admin;

namespace Service.UnitTests.Admin;

public sealed class AdminNonWorkingDayServiceTests
{
    // These inputs must be rejected before any database access.
    private readonly AdminNonWorkingDayService service = new(null!);
    private static DateOnly FutureDate => DateOnly.FromDateTime(DateTime.UtcNow).AddDays(30);

    public static TheoryData<string?> InvalidNames => new()
    {
        null, "", " ", "\t\r\n", new string('a', 201), " " + new string('a', 201) + " "
    };

    public static TheoryData<string?> InvalidKinds => new()
    {
        null, "", " ", "Holiday", "publicholiday", "companydayoff",
        "PUBLICHOLIDAY", "CompanyDayOff ", " PublicHoliday"
    };

    [Fact]
    public async Task CreateAsync_MissingCalendarDate_ThrowsArgumentException()
    {
        var request = new CreateNonWorkingDayRequest(null, "Holiday", "PublicHoliday");
        var exception = await Assert.ThrowsAsync<ArgumentException>(() =>
            service.CreateAsync(request, CancellationToken.None));
        Assert.Equal("CalendarDate is required.", exception.Message);
    }

    [Theory]
    [MemberData(nameof(InvalidNames))]
    public async Task CreateAsync_InvalidName_ThrowsArgumentException(string? name)
    {
        var request = new CreateNonWorkingDayRequest(FutureDate, name, "PublicHoliday");
        var exception = await Assert.ThrowsAsync<ArgumentException>(() =>
            service.CreateAsync(request, CancellationToken.None));
        Assert.Equal("Name must contain between 1 and 200 characters", exception.Message);
    }

    [Theory]
    [MemberData(nameof(InvalidKinds))]
    public async Task CreateAsync_InvalidKind_ThrowsArgumentException(string? kind)
    {
        var request = new CreateNonWorkingDayRequest(FutureDate, "Holiday", kind);
        var exception = await Assert.ThrowsAsync<ArgumentException>(() =>
            service.CreateAsync(request, CancellationToken.None));
        Assert.Equal("Kind must be PublicHoliday or CompanyDayOff", exception.Message);
    }

    [Theory]
    [MemberData(nameof(InvalidNames))]
    public void UpdateAsync_InvalidName_ThrowsArgumentException(string? name)
    {
        var request = new UpdateNonWorkingDayRequest(name, "CompanyDayOff");
        var exception = Assert.Throws<ArgumentException>(() =>
        {
            _ = service.UpdateAsync(Guid.NewGuid(), request, CancellationToken.None);
        });
        Assert.Equal("Name must contain between 1 and 200 characters", exception.Message);
    }

    [Theory]
    [MemberData(nameof(InvalidKinds))]
    public void UpdateAsync_InvalidKind_ThrowsArgumentException(string? kind)
    {
        var request = new UpdateNonWorkingDayRequest("Holiday", kind);
        var exception = Assert.Throws<ArgumentException>(() =>
        {
            _ = service.UpdateAsync(Guid.NewGuid(), request, CancellationToken.None);
        });
        Assert.Equal("Kind must be PublicHoliday or CompanyDayOff", exception.Message);
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task ListAsync_ReversedDateRange_ThrowsArgumentException(bool includeHistory)
    {
        var exception = await Assert.ThrowsAsync<ArgumentException>(() =>
            service.ListAsync(new DateOnly(2027, 2, 1), new DateOnly(2027, 1, 31),
                null, includeHistory, CancellationToken.None));
        Assert.Equal("From must not be later than to.", exception.Message);
    }
}
