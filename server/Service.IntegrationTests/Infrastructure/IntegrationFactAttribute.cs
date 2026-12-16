namespace Service.IntegrationTests.Infrastructure;

public sealed class IntegrationFactAttribute : FactAttribute
{
    public IntegrationFactAttribute()
    {
        if (!IntegrationTestSettings.Enabled)
            Skip = "Set HOLIDAY_HELPER_RUN_INTEGRATION_TESTS=true to enable database integration tests.";
    }
}
