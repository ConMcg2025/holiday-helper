using System.Security.Claims;
using Service.Holiday;
using Service.Accountant;
namespace API;
public static class HolidayCancellationEndpoints
{
    public sealed record SubmitBody(Guid RequestId, string? Reason);
    public sealed record DecisionBody(bool Approve, string? Comment);
    public static void MapHolidayCancellationEndpoints(this WebApplication app)
    {
        var employee = app.MapGroup("/api/employee/cancellations").RequireAuthorization(p => p.RequireRole(UserRoles.Employee));
        var accountant = app.MapGroup("/api/accountant/cancellations").RequireAuthorization(p => p.RequireRole(UserRoles.Accountant));
        employee.MapGet("", async (ClaimsPrincipal user, HolidayCancellationService service, CancellationToken ct) =>
            Guid.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier), out var id)
                ? Results.Ok(await service.ListAsync(id, ct)) : Results.Unauthorized());
        employee.MapPost("", async (SubmitBody body, ClaimsPrincipal user, HolidayCancellationService service, CancellationToken ct) =>
        {
            if (!Guid.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier), out var id)) return Results.Unauthorized();
            try { await service.SubmitAsync(id, body.RequestId, body.Reason, ct); return Results.NoContent(); }
            catch (KeyNotFoundException) { return Results.NotFound(); }
            catch (ArgumentException ex) { return Results.BadRequest(new { message = ex.Message }); }
        });
        accountant.MapGet("", async (HolidayCancellationService service, CancellationToken ct) => Results.Ok(await service.ListAsync(null, ct)));
        accountant.MapPost("/{id:guid}/decision", async (Guid id, DecisionBody body, ClaimsPrincipal user, HolidayCancellationService service, CancellationToken ct) =>
        {
            if (!Guid.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier), out var actor)) return Results.Unauthorized();
            try { await service.DecideAsync(id, actor, body.Approve, body.Comment, ct); return Results.NoContent(); }
            catch (KeyNotFoundException) { return Results.NotFound(); }
            catch (ArgumentException ex) { return Results.BadRequest(new { message = ex.Message }); }
        });
    }
}
