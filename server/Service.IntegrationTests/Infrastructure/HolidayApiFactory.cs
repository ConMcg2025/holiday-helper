using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using System.Security.Cryptography;

namespace Service.IntegrationTests.Infrastructure;

internal sealed class HolidayApiFactory : WebApplicationFactory<Program>
{
    private readonly Dictionary<string, string?> settings = new()
    {
        ["ConnectionStrings:HolidayDatabase"] = IntegrationTestSettings.ConnectionString,
        ["Authentication:Jwt:Issuer"] = "HolidayHelper.IntegrationTests",
        ["Authentication:Jwt:Audience"] = "HolidayHelper.IntegrationTests",
        ["Authentication:Jwt:SigningKey"] = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32)),
        ["Bootstrap:AccountantEmail"] = "",
        ["Bootstrap:AccountantFullName"] = "",
        ["Bootstrap:AccountantPassword"] = ""
    };

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("IntegrationTesting");
        builder.ConfigureAppConfiguration((_, config) => config.AddInMemoryCollection(settings));
    }

    protected override IHost CreateHost(IHostBuilder builder)
    {
        // Supply configuration before the minimal API reads its startup settings.
        builder.ConfigureHostConfiguration(config => config.AddInMemoryCollection(settings));
        return base.CreateHost(builder);
    }
}
