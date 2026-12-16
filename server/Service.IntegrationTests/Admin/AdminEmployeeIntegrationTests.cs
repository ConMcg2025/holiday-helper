using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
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
using Service.Admin;
using Service.IntegrationTests.Infrastructure;

namespace Service.IntegrationTests.Admin;

public sealed class AdminEmployeeIntegrationTests
{
    private const string Path = "/api/admin/employees";

    private static HttpClient Client(HolidayApiFactory factory)
    {
        var client = factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            BaseAddress = new Uri("https://localhost"), AllowAutoRedirect = false
        });
        var config = factory.Services.GetRequiredService<IConfiguration>();
        var token = new JwtSecurityToken(config["Authentication:Jwt:Issuer"],
            config["Authentication:Jwt:Audience"],
            new[] { new Claim(JwtRegisteredClaimNames.Sub, Guid.NewGuid().ToString()),
                new Claim(ClaimTypes.Role, UserRoles.Admin) },
            DateTime.UtcNow.AddMinutes(-1), DateTime.UtcNow.AddMinutes(5),
            new SigningCredentials(new SymmetricSecurityKey(Encoding.UTF8.GetBytes(
                config["Authentication:Jwt:SigningKey"]!)), SecurityAlgorithms.HmacSha256));
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer",
            new JwtSecurityTokenHandler().WriteToken(token));
        return client;
    }

    private static CreateEmployeeRequest Request() => new(
        $"integration-{Guid.NewGuid():N}@example.invalid", "Integration Test Employee",
        Guid.NewGuid().ToString("N"), UserRoles.Employee, "Integration Testing",
        DateOnly.FromDateTime(DateTime.UtcNow),
        Enumerable.Range(1, 5).Select(day => new WorkingDayInput(day,
            TimeSpan.FromHours(8), TimeSpan.FromHours(day == 5 ? 13 : 16))).ToArray());

    private static async Task Cleanup(DataConnection database, string email)
    {
        using var transaction = await database.BeginTransactionAsync();
        var users = await database.GetTable<AppUser>().Where(x => x.Email == email).ToListAsync();
        foreach (var user in users)
        {
            var id = user.Id;
            var schedules = await database.GetTable<WorkingSchedule>()
                .Where(x => x.EmployeeUserId == id).ToListAsync();
            foreach (var schedule in schedules)
                await database.GetTable<WorkingScheduleDay>().Where(x => x.ScheduleId == schedule.Id).DeleteAsync();
            await database.GetTable<WorkingSchedule>().Where(x => x.EmployeeUserId == id).DeleteAsync();
            await database.GetTable<EmployeeProfile>().Where(x => x.UserId == id).DeleteAsync();
            await database.GetTable<AppUser>().Where(x => x.Id == id && x.Email == email).DeleteAsync();
        }
        await transaction.CommitAsync();
        Assert.False(await database.GetTable<AppUser>().AnyAsync(x => x.Email == email));
    }

    private static async Task<EmployeeDetails> Create(HttpClient client, CreateEmployeeRequest request)
    {
        using var response = await client.PostAsJsonAsync(Path, request);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var employee = await response.Content.ReadFromJsonAsync<EmployeeDetails>();
        Assert.NotNull(employee);
        return employee;
    }

    [IntegrationFact]
    public async Task CreateEmployee_PersistsAccountProfileAndSchedule()
    {
        using var factory = new HolidayApiFactory();
        using var client = Client(factory);
        using var scope = factory.Services.CreateScope();
        var database = scope.ServiceProvider.GetRequiredService<DataConnection>();
        var request = Request();
        try
        {
            var employee = await Create(client, request);
            var user = await database.GetTable<AppUser>().SingleAsync(x => x.Id == employee.Id);
            Assert.Equal(request.Email, user.Email);
            Assert.Equal(request.FullName, user.FullName);
            Assert.Equal(request.Role, user.Role);
            Assert.Equal(request.Department, user.Department);
            Assert.NotEqual(request.Password, user.PasswordHash);
            var hasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher<AppUser>>();
            Assert.NotEqual(PasswordVerificationResult.Failed,
                hasher.VerifyHashedPassword(user, user.PasswordHash, request.Password));
            var profile = await database.GetTable<EmployeeProfile>().SingleAsync(x => x.UserId == user.Id);
            Assert.Equal(request.EmploymentStartDate, profile.EmploymentStartDate);
            var schedule = await database.GetTable<WorkingSchedule>().SingleAsync(x => x.EmployeeUserId == user.Id);
            Assert.Equal(request.EmploymentStartDate, schedule.EffectiveFrom);
            var days = await database.GetTable<WorkingScheduleDay>().Where(x => x.ScheduleId == schedule.Id)
                .OrderBy(x => x.Weekday).ToListAsync();
            Assert.Equal(request.WorkingDays.ToArray(), days.Select(x => new WorkingDayInput(x.Weekday, x.StartTime, x.EndTime)).ToArray());
        }
        finally { await Cleanup(database, request.Email); }
    }

    [IntegrationFact]
    public async Task GetEmployeeAndSchedule_ReturnPersistedDetails()
    {
        using var factory = new HolidayApiFactory();
        using var client = Client(factory);
        using var scope = factory.Services.CreateScope();
        var database = scope.ServiceProvider.GetRequiredService<DataConnection>();
        var request = Request();
        try
        {
            var employee = await Create(client, request);
            using var response = await client.GetAsync($"{Path}/{employee.Id}");
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            Assert.Equal(employee, await response.Content.ReadFromJsonAsync<EmployeeDetails>());
            using var schedules = await client.GetAsync($"{Path}/{employee.Id}/working-schedules");
            Assert.Equal(HttpStatusCode.OK, schedules.StatusCode);
            var rows = await schedules.Content.ReadFromJsonAsync<WorkingScheduleDetails[]>();
            Assert.NotNull(rows);
            var schedule = Assert.Single(rows);
            Assert.Equal(37m, schedule.WeeklyHours);
            Assert.Equal(request.EmploymentStartDate, schedule.EffectiveFrom);
            Assert.Equal(request.WorkingDays.ToArray(), schedule.WorkingDays.ToArray());
        }
        finally { await Cleanup(database, request.Email); }
    }

    [IntegrationFact]
    public async Task CreateEmployee_DuplicateEmail_ReturnsConflict()
    {
        using var factory = new HolidayApiFactory();
        using var client = Client(factory);
        using var scope = factory.Services.CreateScope();
        var database = scope.ServiceProvider.GetRequiredService<DataConnection>();
        var request = Request();
        try
        {
            var employee = await Create(client, request);
            using var duplicate = await client.PostAsJsonAsync(Path, request);
            Assert.Equal(HttpStatusCode.Conflict, duplicate.StatusCode);
            var users = await database.GetTable<AppUser>().Where(x => x.Email == request.Email).ToListAsync();
            Assert.Equal(employee.Id, Assert.Single(users).Id);
        }
        finally { await Cleanup(database, request.Email); }
    }

    [IntegrationFact]
    public async Task CreateEmployee_WeekendSchedule_ReturnsBadRequest()
    {
        using var factory = new HolidayApiFactory();
        using var client = Client(factory);
        using var scope = factory.Services.CreateScope();
        var database = scope.ServiceProvider.GetRequiredService<DataConnection>();
        var request = Request() with { WorkingDays = new[] { new WorkingDayInput(6, TimeSpan.FromHours(8), TimeSpan.FromHours(16)) } };
        try
        {
            using var response = await client.PostAsJsonAsync(Path, request);
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
            Assert.False(await database.GetTable<AppUser>().AnyAsync(x => x.Email == request.Email));
        }
        finally { await Cleanup(database, request.Email); }
    }

    [IntegrationFact]
    public async Task GetEmployee_UnknownId_ReturnsNotFound()
    {
        using var factory = new HolidayApiFactory();
        using var client = Client(factory);
        using var response = await client.GetAsync($"{Path}/{Guid.NewGuid()}");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }
}
