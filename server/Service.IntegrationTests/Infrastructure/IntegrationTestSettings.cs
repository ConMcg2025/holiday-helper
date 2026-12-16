namespace Service.IntegrationTests.Infrastructure;

internal static class IntegrationTestSettings
{
    public static bool Enabled => string.Equals(
        Environment.GetEnvironmentVariable("HOLIDAY_HELPER_RUN_INTEGRATION_TESTS"),
        "true", StringComparison.OrdinalIgnoreCase);

    public static string ConnectionString => Enabled &&
        Environment.GetEnvironmentVariable("HOLIDAY_HELPER_TEST_CONNECTION_STRING") is { } value &&
        !string.IsNullOrWhiteSpace(value)
            ? value
            : throw new InvalidOperationException("Integration tests require explicit opt-in and a connection string.");
}
