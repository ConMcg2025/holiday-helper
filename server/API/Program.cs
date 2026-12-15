using System.IdentityModel.Tokens.Jwt;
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
    app.MapOpenApi();

if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}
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
    ClaimsPrincipal principal,
    AccountantService service,
    CancellationToken cancellationToken) =>
{
    var userId = GetUserId(principal);
    if (userId is null)
        return Results.Unauthorized();

    var result = await service.DeclineAsync(requestId, userId.Value, cancellationToken);
    return MapDecisionResult(result);
})
.WithName("DeclineHolidayRequest")
.WithSummary("Decline a pending holiday request.");

app.MapAdminEmployeeEndpoints();
app.MapAdminHolidayRuleEndpoints();
app.MapAdminNonWorkingDayEndpoints();
app.MapEmployeeHolidayEndpoints();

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
