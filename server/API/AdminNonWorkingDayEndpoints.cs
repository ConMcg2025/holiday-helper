using Service.Admin;

namespace API;

public static class AdminNonWorkingDayEndpoints
{
    public static void MapAdminNonWorkingDayEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/admin/non-working-days")
            .RequireAuthorization("AdminOnly").WithTags("Admin");
        group.MapGet("", async (DateOnly? from, DateOnly? to, DateOnly? asOf, bool? includeHistory,
            AdminNonWorkingDayService service, CancellationToken ct) =>
        {
            try { return Results.Ok(await service.ListAsync(from, to, asOf, includeHistory ?? false, ct)); }
            catch (ArgumentException ex) { return Results.BadRequest(new { message = ex.Message }); }
        }).WithName("ListNonWorkingDays");
        group.MapGet("/{id:guid}", async (Guid id, AdminNonWorkingDayService service, CancellationToken ct) =>
            Found(await service.GetAsync(id, ct))).WithName("GetNonWorkingDay");
        group.MapPost("", async (CreateNonWorkingDayRequest request, AdminNonWorkingDayService service, CancellationToken ct) =>
        {
            try
            {
                var day = await service.CreateAsync(request, ct);
                return Results.Created($"/api/admin/non-working-days/{day.Id}", day);
            }
            catch (ArgumentException ex) { return Results.BadRequest(new { message = ex.Message }); }
            catch (CalendarConflictException ex) { return Results.Conflict(new { message = ex.Message }); }
        }).WithName("CreateNonWorkingDay");
        group.MapPut("/{id:guid}", async (Guid id, UpdateNonWorkingDayRequest request, AdminNonWorkingDayService service, CancellationToken ct) =>
        {
            try { return Found(await service.UpdateAsync(id, request, ct)); }
            catch (ArgumentException ex) { return Results.BadRequest(new { message = ex.Message }); }
            catch (CalendarConflictException ex) { return Results.Conflict(new { message = ex.Message }); }
        }).WithName("UpdateNonWorkingDay");
        group.MapDelete("/{id:guid}", async (Guid id, AdminNonWorkingDayService service, CancellationToken ct) =>
        {
            try { return Found(await service.RemoveAsync(id, ct)); }
            catch (ArgumentException ex) { return Results.BadRequest(new { message = ex.Message }); }
            catch (CalendarConflictException ex) { return Results.Conflict(new { message = ex.Message }); }
        }).WithName("RemoveNonWorkingDay");
    }

    private static IResult Found(NonWorkingDayDetails? day) =>
        day is null ? Results.NotFound() : Results.Ok(day);
}
