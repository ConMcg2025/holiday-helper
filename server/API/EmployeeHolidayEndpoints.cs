using System.Security.Claims;
using Service.Accountant;
using Service.Holiday;

namespace API;

public static class EmployeeHolidayEndpoints
{
    public static void MapEmployeeHolidayEndpoints(this WebApplication app)
    {
        app.MapGet("/api/employee/holiday-balance", async (DateOnly? asOf, ClaimsPrincipal principal,
            HolidayBalanceService service, CancellationToken ct) =>
        {
            if (!Guid.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var id))
                return Results.Unauthorized();
            try
            {
                var result = await service.GetAsync(id, asOf ?? DateOnly.FromDateTime(DateTime.UtcNow), ct);
                return result is null ? Results.NotFound() : Results.Ok(result);
            }
            catch (ArgumentException ex) { return Results.BadRequest(new { message = ex.Message }); }
        }).RequireAuthorization(policy => policy.RequireAuthenticatedUser().RequireRole(UserRoles.Employee))
          .WithTags("Employee").WithName("GetEmployeeHolidayBalance")
          .WithSummary("Get your holiday balances and expiry dates, optionally projected to a future date.");
    }
}
