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

        app.MapGet("/api/employee/holiday-requests", async (string? status,
            ClaimsPrincipal principal, HolidayRequestService service, CancellationToken ct) =>
        {
            if (!Guid.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var id))
                return Results.Unauthorized();
            try
            {
                return Results.Ok(await service.GetRequestsAsync(id, status, ct));
            }
            catch (ArgumentException ex) { return Results.BadRequest(new { message = ex.Message }); }
        }).RequireAuthorization(policy => policy.RequireAuthenticatedUser().RequireRole(UserRoles.Employee))
          .WithTags("Employee").WithName("GetEmployeeHolidayRequests")
          .WithSummary("Get your holiday requests, optionally filtered by status, newest first.")
          .Produces<IReadOnlyList<EmployeeHolidayRequestDetails>>(StatusCodes.Status200OK)
          .Produces(StatusCodes.Status400BadRequest)
          .Produces(StatusCodes.Status401Unauthorized)
          .Produces(StatusCodes.Status403Forbidden);

        app.MapGet("/api/employee/holiday-requests/{requestId:guid}", async (Guid requestId,
            ClaimsPrincipal principal, HolidayRequestService service, CancellationToken ct) =>
        {
            if (!Guid.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var id))
                return Results.Unauthorized();
            var result = await service.GetRequestAsync(id, requestId, ct);
            return result is null ? Results.NotFound() : Results.Ok(result);
        }).RequireAuthorization(policy => policy.RequireAuthenticatedUser().RequireRole(UserRoles.Employee))
          .WithTags("Employee").WithName("GetEmployeeHolidayRequest")
          .WithSummary("Get one of your holiday requests by ID.")
          .Produces<EmployeeHolidayRequestDetails>(StatusCodes.Status200OK)
          .Produces(StatusCodes.Status401Unauthorized)
          .Produces(StatusCodes.Status403Forbidden)
          .Produces(StatusCodes.Status404NotFound);

        app.MapPost("/api/employee/holiday-requests", async (SubmitHolidayRequest input,
            ClaimsPrincipal principal, HolidayRequestService service, CancellationToken ct) =>
        {
            if (!Guid.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var id))
                return Results.Unauthorized();
            try
            {
                var result = await service.SubmitAsync(id, input, ct);
                return result is null ? Results.NotFound() : Results.Json(result, statusCode: StatusCodes.Status201Created);
            }
            catch (ArgumentException ex) { return Results.BadRequest(new { message = ex.Message }); }
        }).RequireAuthorization(policy => policy.RequireAuthenticatedUser().RequireRole(UserRoles.Employee))
          .WithTags("Employee").WithName("SubmitEmployeeHolidayRequest")
          .WithSummary("Submit a holiday request and reserve its hours pending accountant review.")
          .Produces<SubmittedHolidayRequest>(StatusCodes.Status201Created)
          .Produces(StatusCodes.Status400BadRequest)
          .Produces(StatusCodes.Status401Unauthorized)
          .Produces(StatusCodes.Status403Forbidden)
          .Produces(StatusCodes.Status404NotFound);
    }
}
