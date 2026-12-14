using Service.Admin;

namespace API;

public static class AdminHolidayRuleEndpoints
{
    public static void MapAdminHolidayRuleEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/admin/holiday-rules")
            .RequireAuthorization("AdminOnly").WithTags("Admin");

        group.MapGet("", async (AdminHolidayRuleService service, CancellationToken ct) =>
            Results.Ok(await service.ListAsync(ct)))
            .WithName("ListHolidayRules");
        group.MapGet("/current", async (AdminHolidayRuleService service, CancellationToken ct) =>
            Found(await service.GetCurrentAsync(ct)))
            .WithName("GetCurrentHolidayRules");
        group.MapGet("/{ruleId:guid}", async (Guid ruleId, AdminHolidayRuleService service, CancellationToken ct) =>
            Found(await service.GetAsync(ruleId, ct)))
            .WithName("GetHolidayRule");
        group.MapPost("", async (CreateHolidayRuleRequest request, AdminHolidayRuleService service, CancellationToken ct) =>
        {
            try
            {
                var rule = await service.CreateAsync(request, ct);
                return Results.Created($"/api/admin/holiday-rules/{rule.Id}", rule);
            }
            catch (ArgumentException ex) { return Results.BadRequest(new { message = ex.Message }); }
            catch (HolidayRuleConflictException ex) { return Results.Conflict(new { message = ex.Message }); }
        }).WithName("CreateHolidayRule");
    }

    private static IResult Found(HolidayRuleDetails? rule) =>
        rule is null ? Results.NotFound() : Results.Ok(rule);
}
