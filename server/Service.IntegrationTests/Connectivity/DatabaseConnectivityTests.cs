using Infrastructure.Entities;
using LinqToDB;
using LinqToDB.Async;
using LinqToDB.Data;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Service.IntegrationTests.Infrastructure;
using System.Net;

namespace Service.IntegrationTests.Connectivity;

public sealed class DatabaseConnectivityTests
{
    [IntegrationFact]
    public async Task ApiDatabase_CanReadUsers()
    {
        using var factory = new HolidayApiFactory();
        using var scope = factory.Services.CreateScope();
        var database = scope.ServiceProvider.GetRequiredService<DataConnection>();
        var count = await database.GetTable<AppUser>().CountAsync();
        Assert.True(count >= 0);
    }

    [IntegrationFact]
    public async Task AccountantEndpoint_WithoutToken_ReturnsUnauthorized()
    {
        using var factory = new HolidayApiFactory();
        using var client = factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            BaseAddress = new Uri("https://localhost"),
            AllowAutoRedirect = false
        });
        using var response = await client.GetAsync("/api/accountant/holiday-requests");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }
}
