using System.Security.Claims;
using Service.Accountant;
using Service.Holiday;
using Infrastructure.Entities;
using LinqToDB;
using LinqToDB.Async;
using LinqToDB.Data;
using Service.Admin;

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
                catch (ArgumentException ex)
                {
                    return Results.BadRequest(new { message = ex.Message });
                }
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
                catch (ArgumentException ex)
                {
                    return Results.BadRequest(new { message = ex.Message });
                }
            }).RequireAuthorization(policy => policy.RequireAuthenticatedUser().RequireRole(UserRoles.Employee))
            .WithTags("Employee").WithName("GetEmployeeHolidayRequests")
            .WithSummary("Get your holiday requests, optionally filtered by status, newest first.")
            .Produces<IReadOnlyList<EmployeeHolidayRequestDetails>>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status400BadRequest)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden);


        app.MapGet("/api/employee/holiday-request-preview",
                async (
                    string accountType,
                    DateOnly startDate,
                    DateOnly endDate,
                    ClaimsPrincipal principal,
                    HolidayRequestService service,
                    CancellationToken ct) =>
                {
                    if (!Guid.TryParse(
                            principal.FindFirstValue(ClaimTypes.NameIdentifier),
                            out var id))
                        return Results.Unauthorized();

                    try
                    {
                        var result = await service.PreviewAsync(
                            id,
                            accountType,
                            startDate,
                            endDate,
                            ct
                        );

                        return result is null
                            ? Results.NotFound()
                            : Results.Ok(result);
                    }
                    catch (ArgumentException ex)
                    {
                        return Results.BadRequest(
                            new { message = ex.Message }
                        );
                    }
                })
            .RequireAuthorization(policy =>
                policy.RequireAuthenticatedUser()
                    .RequireRole(UserRoles.Employee))
            .WithTags("Employee")
            .WithName("PreviewEmployeeHolidayRequest")
            .WithSummary("Preview the hours and balance for a holiday request.");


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
                    return result is null
                        ? Results.NotFound()
                        : Results.Json(result, statusCode: StatusCodes.Status201Created);
                }
                catch (ArgumentException ex)
                {
                    return Results.BadRequest(new { message = ex.Message });
                }
            }).RequireAuthorization(policy => policy.RequireAuthenticatedUser().RequireRole(UserRoles.Employee))
            .WithTags("Employee").WithName("SubmitEmployeeHolidayRequest")
            .WithSummary("Submit a holiday request and reserve its hours pending accountant review.")
            .Produces<SubmittedHolidayRequest>(StatusCodes.Status201Created)
            .Produces(StatusCodes.Status400BadRequest)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden)
            .Produces(StatusCodes.Status404NotFound);


        app.MapGet("/api/employee/profile", async (
                ClaimsPrincipal principal,
                DataConnection database,
                CancellationToken ct) =>
            {
                if (!Guid.TryParse(
                        principal.FindFirstValue(ClaimTypes.NameIdentifier),
                        out var id))
                    return Results.Unauthorized();

                var profile = await (
                    from user in database.GetTable<AppUser>()
                    join employee in database.GetTable<EmployeeProfile>()
                        on user.Id equals employee.UserId
                    where user.Id == id
                    select new
                    {
                        user.Id,
                        user.FullName,
                        user.Email,
                        user.Department,
                        employee.EmploymentStartDate
                    }
                ).FirstOrDefaultAsync(ct);

                return profile is null
                    ? Results.NotFound(new
                    {
                        message = "No employee profile was found for the logged-in user"
                    })
                    : Results.Ok(profile);
            })
            .RequireAuthorization(policy =>
                policy.RequireAuthenticatedUser()
                    .RequireRole(UserRoles.Employee));


        app.MapGet("/api/employee/calendar-events", async (
                ClaimsPrincipal principal,
                AdminNonWorkingDayService calendarService,
                DataConnection database,
                CancellationToken ct) =>
            {
                if (!Guid.TryParse(
                        principal.FindFirstValue(ClaimTypes.NameIdentifier),
                        out var id))
                    return Results.Unauthorized();

                var today = DateOnly.FromDateTime(DateTime.UtcNow);

                var companyDays = await calendarService.ListAsync(
                    null,
                    null,
                    today,
                    false,
                    ct
                );

                var employeeEvents = await (
                    from request in database.GetTable<HolidayRequest>()
                    join user in database.GetTable<AppUser>()
                        on request.EmployeeUserId equals user.Id
                    where request.Status == HolidayRequestStatuses.Approved ||
                          (request.EmployeeUserId == id &&
                           request.Status == HolidayRequestStatuses.Pending)
                    select new
                    {
                        id = request.Id.ToString(),
                        startDate = request.StartDate,
                        endDate = request.EndDate,
                        title = "Holiday",
                        type = request.Status == HolidayRequestStatuses.Approved
                            ? "approved"
                            : "pending",
                        employeeName = request.EmployeeUserId == id
                            ? (string?)null
                            : user.FullName
                    }
                ).ToListAsync(ct);

                var companyEvents = companyDays.Select(day => new
                {
                    id = day.Id.ToString(),
                    startDate = day.CalendarDate,
                    endDate = day.CalendarDate,
                    title = day.Name,
                    type = "company-holiday",
                    employeeName = (string?)null
                });

                var events = companyEvents
                    .Concat(employeeEvents)
                    .OrderBy(item => item.startDate)
                    .ToArray();

                return Results.Ok(events);
            })
            .RequireAuthorization(policy =>
                policy.RequireAuthenticatedUser()
                    .RequireRole(UserRoles.Employee));
    }
}