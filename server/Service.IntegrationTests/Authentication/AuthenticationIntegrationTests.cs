using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Infrastructure.Entities;
using LinqToDB;
using LinqToDB.Async;
using LinqToDB.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;
using Service.Accountant;
using Service.IntegrationTests.Infrastructure;

namespace Service.IntegrationTests.Authentication;

public sealed class AuthenticationIntegrationTests
{
    private static HttpClient Client(HolidayApiFactory factory) => factory.CreateClient(new WebApplicationFactoryClientOptions
    {
        BaseAddress = new Uri("https://localhost"), AllowAutoRedirect = false
    });

    [IntegrationFact]
    public async Task Login_ValidAndInvalidPassword_ReturnExpectedResults()
    {
        using var factory = new HolidayApiFactory();
        using var client = Client(factory);
        using var scope = factory.Services.CreateScope();
        var database = scope.ServiceProvider.GetRequiredService<DataConnection>();
        var hasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher<AppUser>>();
        var id = Guid.NewGuid();
        var password = Guid.NewGuid().ToString("N");
        var user = new AppUser
        {
            Id = id, Email = $"integration-{id:N}@example.invalid",
            FullName = "Integration Test Employee", Role = UserRoles.Employee,
            CreatedAtUtc = DateTime.UtcNow
        };
        user.PasswordHash = hasher.HashPassword(user, password);
        try
        {
            await database.InsertAsync(user);
            using var valid = await client.PostAsJsonAsync("/api/auth/login", new LoginRequest(user.Email.ToUpperInvariant(), password));
            Assert.Equal(HttpStatusCode.OK, valid.StatusCode);
            var login = await valid.Content.ReadFromJsonAsync<LoginResponse>();
            Assert.NotNull(login);
            Assert.Equal(id, login.UserId);
            Assert.Equal(UserRoles.Employee, login.Role);
            Assert.False(string.IsNullOrWhiteSpace(login.AccessToken));
            Assert.True(login.ExpiresAtUtc > DateTime.UtcNow);
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", login.AccessToken);
            using var forbidden = await client.GetAsync("/api/accountant/holiday-requests");
            Assert.Equal(HttpStatusCode.Forbidden, forbidden.StatusCode);
            client.DefaultRequestHeaders.Authorization = null;
            using var invalid = await client.PostAsJsonAsync("/api/auth/login", new LoginRequest(user.Email, password + "wrong"));
            Assert.Equal(HttpStatusCode.Unauthorized, invalid.StatusCode);
        }
        finally
        {
            await database.GetTable<AppUser>().Where(x => x.Id == id && x.Email == user.Email).DeleteAsync();
            Assert.False(await database.GetTable<AppUser>().AnyAsync(x => x.Id == id));
        }
    }

    [IntegrationFact]
    public async Task Login_UnknownUser_ReturnsUnauthorized()
    {
        using var factory = new HolidayApiFactory();
        using var client = Client(factory);
        using var response = await client.PostAsJsonAsync("/api/auth/login", new LoginRequest($"integration-{Guid.NewGuid():N}@example.invalid", "UnknownPassword123!"));
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [IntegrationFact]
    public async Task Login_EmptyCredentials_ReturnsBadRequest()
    {
        using var factory = new HolidayApiFactory();
        using var client = Client(factory);
        using var response = await client.PostAsJsonAsync("/api/auth/login", new LoginRequest("", ""));
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [IntegrationFact]
    public async Task RolePolicies_EnforceExpectedAccess()
    {
        using var factory = new HolidayApiFactory();
        using var client = Client(factory);
        var config = factory.Services.GetRequiredService<IConfiguration>();
        foreach (var role in new[] { UserRoles.Admin, UserRoles.Accountant, UserRoles.Employee })
        {
            var token = new JwtSecurityToken(config["Authentication:Jwt:Issuer"], config["Authentication:Jwt:Audience"],
                new[] { new Claim(JwtRegisteredClaimNames.Sub, Guid.NewGuid().ToString()), new Claim(ClaimTypes.Role, role) },
                DateTime.UtcNow.AddMinutes(-1), DateTime.UtcNow.AddMinutes(5),
                new SigningCredentials(new SymmetricSecurityKey(Encoding.UTF8.GetBytes(config["Authentication:Jwt:SigningKey"]!)), SecurityAlgorithms.HmacSha256));
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", new JwtSecurityTokenHandler().WriteToken(token));
            using var admin = await client.GetAsync("/api/admin/employees");
            Assert.Equal(role == UserRoles.Admin ? HttpStatusCode.OK : HttpStatusCode.Forbidden, admin.StatusCode);
            using var accountant = await client.GetAsync("/api/accountant/holiday-requests");
            Assert.Equal(role == UserRoles.Accountant ? HttpStatusCode.OK : HttpStatusCode.Forbidden, accountant.StatusCode);
        }
    }

    [IntegrationFact]
    public async Task InvalidToken_ReturnsUnauthorized()
    {
        using var factory = new HolidayApiFactory();
        using var client = Client(factory);
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", "invalid-token");
        using var response = await client.GetAsync("/api/accountant/holiday-requests");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }
}
