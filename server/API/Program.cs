using System.Security.Claims;
using System.Text;
using API;
using Infrastructure.Entities;
using LinqToDB;
using LinqToDB.Data;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;
using Service.Accountant;
using Service.Admin;
using Service.Authentication;
using Service.Holiday;

var builder = WebApplication.CreateBuilder(args);

var connectionString =
    builder.Configuration.GetConnectionString("HolidayDatabase")
    ?? throw new InvalidOperationException(
        "Set ConnectionStrings:HolidayDatabase to a SQL Server connection string.");

var jwtIssuer = builder.Configuration["Authentication:Jwt:Issuer"]
                ?? throw new InvalidOperationException("Missing Authentication:Jwt:Issuer.");
var jwtAudience = builder.Configuration["Authentication:Jwt:Audience"]
                  ?? throw new InvalidOperationException("Missing Authentication:Jwt:Audience.");
var jwtSigningKey = builder.Configuration["Authentication:Jwt:SigningKey"]
                    ?? throw new InvalidOperationException("Missing Authentication:Jwt:SigningKey.");

if (Encoding.UTF8.GetByteCount(jwtSigningKey) < 32)
    throw new InvalidOperationException(
        "Authentication:Jwt:SigningKey must contain at least 32 UTF-8 bytes.");

builder.Services.AddOpenApi();

builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        policy.WithOrigins("http://localhost:3000")
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

builder.Services.AddScoped(_ =>
    new DataConnection(new DataOptions().UseSqlServer(connectionString)));
builder.Services.AddScoped<IPasswordHasher<AppUser>, PasswordHasher<AppUser>>();
builder.Services.AddScoped<AuthenticationService>();
builder.Services.AddScoped<AccountantService>();
builder.Services.AddScoped<AdminEmployeeService>();
builder.Services.AddScoped<AdminHolidayRuleService>();
builder.Services.AddScoped<AdminNonWorkingDayService>();
builder.Services.AddScoped<HolidayAccrualService>();
builder.Services.AddScoped<HolidayBalanceService>();
builder.Services.AddScoped<HolidayRequestService>();
builder.Services.AddScoped<HolidayCancellationService>();
builder.Services.AddScoped<HolidayTransferService>();

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwtIssuer,
            ValidateAudience = true,
            ValidAudience = jwtAudience,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(jwtSigningKey)),
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromSeconds(30),
            RoleClaimType = ClaimTypes.Role,
            NameClaimType = ClaimTypes.Name
        };
    });

builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("AdminOnly", policy =>
        policy.RequireAuthenticatedUser().RequireRole(UserRoles.Admin));
    options.AddPolicy("AccountantOnly", policy =>
        policy.RequireAuthenticatedUser()
            .RequireRole(UserRoles.Accountant));
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();

    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint(
            "/openapi/v1.json",
            "Holiday Helper API v1");
    });
}


// Fly terminates HTTPS at its edge; local non-container hosting retains redirection.
if (!app.Environment.IsDevelopment() &&
    !builder.Configuration.GetValue<bool>("Deployment:BehindHttpsProxy"))
{
    app.UseHttpsRedirection();
}

app.UseStaticFiles();

app.UseCors("Frontend");
app.UseAuthentication();
app.UseAuthorization();

app.MapPost("/api/auth/login", async (
        LoginRequest request,
        AuthenticationService authentication,
        CancellationToken cancellationToken) =>
    {
        if (string.IsNullOrWhiteSpace(request.Email) ||
            string.IsNullOrEmpty(request.Password))
            return Results.BadRequest(new { message = "Email and password are required." });

        var result = await authentication.LoginAsync(
            request.Email, request.Password, cancellationToken);

        return result is null
            ? Results.Unauthorized()
            : Results.Ok(result);
    })
    .AllowAnonymous()
    .WithName("Login")
    .WithSummary("Authenticate a user and issue a JWT access token.");

var accountant = app.MapGroup("/api/accountant")
    .RequireAuthorization("AccountantOnly")
    .WithTags("Accountant");

accountant.MapGet("/holiday-requests", async (
        string? status,
        AccountantService service,
        CancellationToken cancellationToken) =>
    {
        try
        {
            var requests = await service.GetRequestsAsync(status, cancellationToken);
            return Results.Ok(requests);
        }
        catch (ArgumentException exception)
        {
            return Results.BadRequest(new { message = exception.Message });
        }
    })
    .WithName("GetHolidayRequests")
    .WithSummary("List holiday requests, optionally filtered by status.");

accountant.MapGet("/holiday-requests/{requestId:guid}", async (
        Guid requestId,
        AccountantService service,
        CancellationToken cancellationToken) =>
    {
        var request = await service.GetRequestAsync(requestId, cancellationToken);
        return request is null ? Results.NotFound() : Results.Ok(request);
    })
    .WithName("GetHolidayRequest")
    .WithSummary("Get the details of one holiday request.");

// Retrieve calculated holiday balances for all employees
accountant.MapGet("/employees/holiday-balances", async (
        AccountantService service,
        HolidayBalanceService balanceService,
        CancellationToken ct) =>
    {
        var employees = await service.GetEmployeesAsync(ct);

        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        var results = new List<object>();

        var balances = await balanceService.GetManyAsync(employees.Select(employee => employee.Id), today, ct);
        foreach (var employee in employees)
        {
            if (!balances.TryGetValue(employee.Id, out var balance))
                continue;

            foreach (var account in balance.Accounts)
            {
                results.Add(new
                {
                    employeeUserId = employee.Id,
                    employeeName = employee.FullName,
                    employeeEmail = employee.Email,
                    department = employee.Department,

                    accountType = account.AccountType,

                    earningStart = account.EarningStart,
                    earningEnd = account.EarningEnd,

                    usageStart = account.UsageStart,
                    usageEnd = account.UsageEnd,

                    accruedHours = account.AccruedHours,
                    approvedHours = account.ApprovedHours,
                    reservedHours = account.ReservedHours,
                    remainingHours = account.RemainingHours,
                    availableHours = account.AvailableHours
                });
            }
        }

        return Results.Ok(results);
    })
    .WithName("GetAccountantEmployeeHolidayBalances")
    .WithSummary("Retrieve calculated holiday balances and expiry dates for all employees.");

accountant.MapGet("/approved-allocations", async (
    AccountantService service,
    CancellationToken cancellationToken) =>
{
    var allocations = await service.GetApprovedAllocationsAsync(
        cancellationToken);

    return Results.Ok(allocations);
});

accountant.MapGet("/decision-history", async (
    AccountantService service,
    CancellationToken cancellationToken) =>
{
    var history = await service.GetDecisionHistoryAsync(
        cancellationToken);

    return Results.Ok(history);
});

accountant.MapGet("/employees", async (
        AccountantService service,
        CancellationToken ct) =>
    {
        var employees = await service.GetEmployeesAsync(ct);
        return Results.Ok(employees);
    })
    .WithName("GetAccountantEmployees")
    .WithSummary("List employee accounts visible to accountants");

accountant.MapGet("/employees/{employeeId:guid}/working-schedules",
        async (
            Guid employeeId,
            AccountantService service,
            CancellationToken ct) =>
        {
            var schedules = await service.GetEmployeeSchedulesAsync(
                employeeId,
                ct
            );

            return schedules is null
                ? Results.NotFound()
                : Results.Ok(schedules);
        })
    .WithName("GetAccountantEmployeeSchedules")
    .WithSummary("Retrieve an employee's working schedule history");

// Accountants may create new schedule periods for employees
// We reuse the admin service so validation and persistence rules stay consistent
accountant.MapPost("/employees/{employeeId:guid}/working-schedules", async (
        Guid employeeId,
        CreateWorkingScheduleRequest request,
        AdminEmployeeService service,
        CancellationToken ct) =>
    {
        try
        {
            var schedule = await service.AddScheduleAsync(employeeId, request, ct);
            return schedule is null
                ? Results.NotFound()
                : Results.Created(
                    $"/api/accountant/employees/{employeeId}/working-schedules",
                    schedule);
        }
        catch (ArgumentException ex)
        {
            return Results.BadRequest(new { message = ex.Message });
        }
        catch (EmployeeConflictException ex)
        {
            return Results.Conflict(new { message = ex.Message });
        }
    })
    .WithName("CreateAccountantEmployeeWorkingSchedule")
    .WithSummary("Create a new working schedule period for an employee.");

accountant.MapGet("/calendar-events", async (
        AccountantService service,
        AdminNonWorkingDayService calendarService,
        CancellationToken ct) =>
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        var companyDays = await calendarService.ListAsync(
            null,
            null,
            today,
            false,
            ct
        );

        var requests = await service.GetRequestsAsync(null, ct);

        var companyEvents = companyDays.Select(day => new
        {
            id = day.Id.ToString(),
            startDate = day.CalendarDate,
            endDate = day.CalendarDate,
            title = day.Name,
            type = "company-holiday",
            employeeName = (string?)null
        });

        var employeeEvents = requests
            .Where(request =>
                request.Status == HolidayRequestStatuses.Approved ||
                request.Status == HolidayRequestStatuses.Pending)
            .Select(request => new
            {
                id = request.Id.ToString(),
                startDate = request.StartDate,
                endDate = request.EndDate,
                title = "Holiday",
                type = request.Status == HolidayRequestStatuses.Approved
                    ? "approved"
                    : "pending",
                employeeName = (string?)request.EmployeeName
            });

        var events = companyEvents
            .Concat(employeeEvents)
            .OrderBy(item => item.startDate)
            .ToArray();

        return Results.Ok(events);
    })
    .WithName("GetAccountantCalendarEvents")
    .WithSummary("Retrieve company holidays and employee holiday requests");


accountant.MapPost("/holiday-requests/{requestId:guid}/approve", async (
        Guid requestId,
        ClaimsPrincipal principal,
        AccountantService service,
        CancellationToken cancellationToken) =>
    {
        var userId = GetUserId(principal);
        if (userId is null)
            return Results.Unauthorized();

        var result = await service.ApproveAsync(requestId, userId.Value, cancellationToken);
        return MapDecisionResult(result);
    })
    .WithName("ApproveHolidayRequest")
    .WithSummary("Approve a pending holiday request.");


accountant.MapPost("/holiday-requests/{requestId:guid}/decline", async (
        Guid requestId,
        DeclineHolidayRequestBody request,
        ClaimsPrincipal principal,
        AccountantService service,
        CancellationToken cancellationToken) =>
    {
        var userId = GetUserId(principal);
        if (userId is null)
            return Results.Unauthorized();

        if (string.IsNullOrWhiteSpace(request.Comment))
            return Results.BadRequest(new
            {
                message = "A comment is required when declining a holiday request"
            });

        if (request.Comment.Trim().Length > 1000)
            return Results.BadRequest(new
            {
                message = "The decline comment cannot exceed 1000 characters"
            });

        try
        {
            var result = await service.DeclineAsync(
                requestId,
                userId.Value,
                request.Comment,
                cancellationToken);

            return MapDecisionResult(result);
        }
        catch (ArgumentException exception)
        {
            return Results.BadRequest(new
            {
                message = exception.Message
            });
        }
    })
    .WithName("DeclineHolidayRequest")
    .WithSummary("Decline a pending holiday request and save a comment explaining the reason for the decline");


app.MapAdminEmployeeEndpoints();
app.MapAdminHolidayRuleEndpoints();
app.MapAdminNonWorkingDayEndpoints();
app.MapEmployeeHolidayEndpoints();
app.MapHolidayCancellationEndpoints();
app.MapHolidayTransferEndpoints();

// Keep unknown API routes as 404s instead of returning the React application.
app.MapFallback("/api/{*path}", () => Results.NotFound());
app.MapFallbackToFile("index.html");

await AccountantAccountSeeder.SeedFromConfigurationAsync(
    builder.Configuration, app.Services);

if (app.Environment.IsDevelopment())
    await AdminAccountSeeder.SeedFromConfigurationAsync(
        builder.Configuration, app.Services);

app.Run();

static Guid? GetUserId(ClaimsPrincipal principal)
{
    var value = principal.FindFirstValue(ClaimTypes.NameIdentifier);
    return Guid.TryParse(value, out var userId) ? userId : null;
}

static IResult MapDecisionResult(DecisionResult result) =>
    result switch
    {
        DecisionResult.Success => Results.NoContent(),
        DecisionResult.NotFound => Results.NotFound(),
        DecisionResult.AlreadyDecided => Results.Conflict(new
        {
            message = "This holiday request is no longer pending."
        }),
        _ => Results.Problem("An unexpected decision result occurred.")
    };

public partial class Program;
