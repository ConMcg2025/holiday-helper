using Service.Accountant;

namespace Service.UnitTests.Accountant;

public sealed class AccountantServiceTests
{
    [Theory]
    [InlineData("Pending")]
    [InlineData("Approved")]
    [InlineData("Declined")]
    [InlineData("Cancelled")]
    public void IsKnown_RecognisesSupportedStatus(string status)
    {
        Assert.True(HolidayRequestStatuses.IsKnown(status));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData(" ")]
    [InlineData("pending")]
    [InlineData("approved")]
    [InlineData("declined")]
    [InlineData("PENDING")]
    [InlineData(" Pending ")]
    [InlineData("Rejected")]
    [InlineData("Unknown")]
    public void IsKnown_RejectsUnsupportedStatus(string? status)
    {
        Assert.False(HolidayRequestStatuses.IsKnown(status!));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData(" ")]
    [InlineData("   ")]
    [InlineData("\t")]
    [InlineData("\r\n")]
    [InlineData(" \t\r\n ")]
    public void DeclineAsync_RejectsMissingOrWhitespaceComment(string? comment)
    {
        // Invalid comments must be rejected before any database access.
        var service = new AccountantService(null!, null!);

        var exception = Assert.Throws<ArgumentException>(() =>
        {
            _ = service.DeclineAsync(Guid.NewGuid(), Guid.NewGuid(), comment!);
        });

        Assert.Equal("declineComment", exception.ParamName);
        Assert.Contains("A decline comment is required.", exception.Message);
    }

    [Theory]
    [InlineData(1001, false)]
    [InlineData(1001, true)]
    [InlineData(2000, false)]
    [InlineData(2000, true)]
    public void DeclineAsync_RejectsCommentExceedingMaximumTrimmedLength(int length, bool padded)
    {
        var service = new AccountantService(null!, null!);
        var comment = new string('a', length);
        if (padded)
            comment = "  " + comment + "  ";

        var exception = Assert.Throws<ArgumentException>(() =>
        {
            _ = service.DeclineAsync(Guid.NewGuid(), Guid.NewGuid(), comment);
        });

        Assert.Equal("declineComment", exception.ParamName);
        Assert.Contains("The decline comment cannot exceed 1000 characters", exception.Message);
    }
}
