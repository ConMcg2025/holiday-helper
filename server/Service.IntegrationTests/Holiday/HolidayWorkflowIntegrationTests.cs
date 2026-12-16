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
using Service.Holiday;
using Service.IntegrationTests.Infrastructure;

namespace Service.IntegrationTests.Holiday;

public sealed class HolidayWorkflowIntegrationTests
{
    private const string Requests = "/api/employee/holiday-requests";
    private static HttpClient Client(HolidayApiFactory factory) => factory.CreateClient(new WebApplicationFactoryClientOptions
    { BaseAddress = new Uri("https://localhost"), AllowAutoRedirect = false });

    private static void AuthorizeAdmin(HttpClient client, IConfiguration config)
    {
        var token = new JwtSecurityToken(config["Authentication:Jwt:Issuer"], config["Authentication:Jwt:Audience"],
            new[] { new Claim(JwtRegisteredClaimNames.Sub, Guid.NewGuid().ToString()), new Claim(ClaimTypes.Role, UserRoles.Admin) },
            DateTime.UtcNow.AddMinutes(-1), DateTime.UtcNow.AddMinutes(10),
            new SigningCredentials(new SymmetricSecurityKey(Encoding.UTF8.GetBytes(config["Authentication:Jwt:SigningKey"]!)), SecurityAlgorithms.HmacSha256));
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", new JwtSecurityTokenHandler().WriteToken(token));
    }

    private static async Task Login(HttpClient client, string email, string password, string role)
    {
        using var response = await client.PostAsJsonAsync("/api/auth/login", new LoginRequest(email, password));
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var login = await response.Content.ReadFromJsonAsync<LoginResponse>();
        Assert.NotNull(login);
        Assert.Equal(role, login.Role);
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", login.AccessToken);
    }

    private static async Task<HolidayBalanceResult> Balance(HttpClient client, DateOnly date)
    {
        using var response = await client.GetAsync($"/api/employee/holiday-balance?asOf={date:yyyy-MM-dd}");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<HolidayBalanceResult>())!;
    }

    [IntegrationFact]
    public Task Approval_ConvertsReservationToApprovedUsage() => Workflow(true);

    [IntegrationFact]
    public Task Decline_ReleasesReservationAndStoresComment() => Workflow(false);

    private static async Task Workflow(bool approve)
    {
        using var factory = new HolidayApiFactory();
        using var admin = Client(factory);
        using var employeeClient = Client(factory);
        using var accountantClient = Client(factory);
        using var scope = factory.Services.CreateScope();
        var database = scope.ServiceProvider.GetRequiredService<DataConnection>();
        var hasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher<AppUser>>();
        AuthorizeAdmin(admin, scope.ServiceProvider.GetRequiredService<IConfiguration>());
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var rules = await database.GetTable<HolidayRule>().ToListAsync();
        var rule = rules.Where(x => x.EffectiveFrom <= today).MaxBy(x => x.EffectiveFrom);
        Assert.NotNull(rule);
        var start = today.AddMonths(1);
        var calendar = await database.GetTable<NonWorkingDay>().Where(x => x.CalendarDate >= start && x.CalendarDate <= start.AddDays(30)).ToListAsync();
        var date = Enumerable.Range(0, 31).Select(start.AddDays).First(d =>
            (int)d.DayOfWeek >= 1 && (int)d.DayOfWeek <= 4 &&
            calendar.Where(x => x.CalendarDate == d && x.EffectiveFrom <= d).MaxBy(x => x.EffectiveFrom)?.IsNonWorking != true);
        var email = $"integration-{Guid.NewGuid():N}@example.invalid";
        var password = Guid.NewGuid().ToString("N");
        var accountantId = Guid.NewGuid();
        var accountant = new AppUser { Id = accountantId, Email = $"integration-{accountantId:N}@example.invalid", FullName = "Integration Test Accountant", Role = UserRoles.Accountant, CreatedAtUtc = DateTime.UtcNow };
        accountant.PasswordHash = hasher.HashPassword(accountant, password);
        try
        {
            var input = new CreateEmployeeRequest(email, "Integration Test Employee", password, UserRoles.Employee, "Integration Testing", rule.EffectiveFrom,
                Enumerable.Range(1, 5).Select(d => new WorkingDayInput(d, TimeSpan.FromHours(8), TimeSpan.FromHours(d == 5 ? 13 : 16))).ToArray());
            using var created = await admin.PostAsJsonAsync("/api/admin/employees", input);
            Assert.Equal(HttpStatusCode.Created, created.StatusCode);
            var employee = await created.Content.ReadFromJsonAsync<EmployeeDetails>();
            Assert.NotNull(employee);
            await database.InsertAsync(accountant);
            await Login(employeeClient, email, password, UserRoles.Employee);
            await Login(accountantClient, accountant.Email, password, UserRoles.Accountant);
            var before = await Balance(employeeClient, date);
            Assert.NotEmpty(before.Accounts);
            var request = new SubmitHolidayRequest(HolidayAccountTypes.Weeks1To5, date, date);
            using var submitted = await employeeClient.PostAsJsonAsync(Requests, request);
            Assert.True(submitted.StatusCode == HttpStatusCode.Created, await submitted.Content.ReadAsStringAsync());
            var result = await submitted.Content.ReadFromJsonAsync<SubmittedHolidayRequest>();
            Assert.NotNull(result);
            Assert.Equal(8m, result.RequestedHours);
            Assert.Equal(HolidayRequestStatuses.Pending, result.Status);
            var allocations = await database.GetTable<HolidayRequestAllocation>().Where(x => x.RequestId == result.Id && x.EmployeeUserId == employee.Id).ToListAsync();
            Assert.Equal(8m, allocations.Sum(x => x.Hours));
            var pending = await Balance(employeeClient, date);
            Assert.Equal(8m, pending.Accounts.Sum(x => x.ReservedHours));
            var own = await employeeClient.GetFromJsonAsync<EmployeeHolidayRequestDetails[]>(Requests);
            Assert.Equal(result.Id, Assert.Single(own!).Id);
            using var overlap = await employeeClient.PostAsJsonAsync(Requests, request);
            Assert.Equal(HttpStatusCode.BadRequest, overlap.StatusCode);
            using var forbidden = await employeeClient.PostAsync($"/api/accountant/holiday-requests/{result.Id}/approve", null);
            Assert.Equal(HttpStatusCode.Forbidden, forbidden.StatusCode);
            const string comment = "Integration test decline";
            var path = $"/api/accountant/holiday-requests/{result.Id}";
            using var decision = approve ? await accountantClient.PostAsync(path + "/approve", null) : await accountantClient.PostAsJsonAsync(path + "/decline", new DeclineHolidayRequestBody(comment));
            Assert.Equal(HttpStatusCode.NoContent, decision.StatusCode);
            var stored = await database.GetTable<HolidayRequest>().SingleAsync(x => x.Id == result.Id && x.EmployeeUserId == employee.Id);
            Assert.Equal(approve ? HolidayRequestStatuses.Approved : HolidayRequestStatuses.Declined, stored.Status);
            Assert.Equal(accountantId, stored.DecidedByUserId);
            Assert.NotNull(stored.DecidedAtUtc);
            Assert.Equal(approve ? null : comment, stored.DeclineComment);
            var after = await Balance(employeeClient, date);
            Assert.Equal(0m, after.Accounts.Sum(x => x.ReservedHours));
            Assert.Equal(approve ? 8m : 0m, after.Accounts.Sum(x => x.ApprovedHours));
            using var repeated = await accountantClient.PostAsync(path + "/approve", null);
            Assert.Equal(HttpStatusCode.Conflict, repeated.StatusCode);
        }
        finally
        {
            using var tx = await database.BeginTransactionAsync();
            var users = await database.GetTable<AppUser>().Where(x => x.Email == email).ToListAsync();
            foreach (var user in users)
            {
                var id = user.Id;
                await database.GetTable<HolidayRequestAllocation>().Where(x => x.EmployeeUserId == id).DeleteAsync();
                await database.GetTable<HolidayRequest>().Where(x => x.EmployeeUserId == id).DeleteAsync();
                var accounts = await database.GetTable<HolidayAccount>().Where(x => x.EmployeeUserId == id).ToListAsync();
                foreach (var account in accounts)
                    await database.GetTable<HolidayLedgerEntry>().Where(x => x.AccountId == account.Id).DeleteAsync();
                await database.GetTable<HolidayAccount>().Where(x => x.EmployeeUserId == id).DeleteAsync();
                var schedules = await database.GetTable<WorkingSchedule>().Where(x => x.EmployeeUserId == id).ToListAsync();
                foreach (var schedule in schedules)
                    await database.GetTable<WorkingScheduleDay>().Where(x => x.ScheduleId == schedule.Id).DeleteAsync();
                await database.GetTable<WorkingSchedule>().Where(x => x.EmployeeUserId == id).DeleteAsync();
                await database.GetTable<EmployeeProfile>().Where(x => x.UserId == id).DeleteAsync();
                await database.GetTable<AppUser>().Where(x => x.Id == id && x.Email == email).DeleteAsync();
            }
            await database.GetTable<AppUser>().Where(x => x.Id == accountantId && x.Email == accountant.Email).DeleteAsync();
            await tx.CommitAsync();
            Assert.False(await database.GetTable<AppUser>().AnyAsync(x => x.Email == email || x.Email == accountant.Email));
        }
    }
}
