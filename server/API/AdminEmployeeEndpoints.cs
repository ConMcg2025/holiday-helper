using Service.Admin;

namespace API;

public static class AdminEmployeeEndpoints
{
    public static void MapAdminEmployeeEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/admin/employees").RequireAuthorization("AdminOnly").WithTags("Admin");
        group.MapGet("", async (AdminEmployeeService service, CancellationToken ct) =>
            Results.Ok(await service.ListAsync(ct)));
        group.MapGet("/{employeeId:guid}",
            async (Guid employeeId, AdminEmployeeService service, CancellationToken ct) =>
                Found(await service.GetAsync(employeeId, ct)));
        group.MapPost("", (CreateEmployeeRequest request, AdminEmployeeService service, CancellationToken ct) =>
            Handle(async () =>
            {
                var employee = await service.CreateAsync(request, ct);
                return Results.Created($"/api/admin/employees/{employee.Id}", employee);
            }));
        group.MapPut("/{employeeId:guid}",
            (Guid employeeId, UpdateEmployeeRequest request, AdminEmployeeService service, CancellationToken ct) =>
                Handle(async () => Found(await service.UpdateAsync(employeeId, request, ct))));
        group.MapGet("/{employeeId:guid}/working-schedules",
            async (Guid employeeId, AdminEmployeeService service, CancellationToken ct) =>
                Found(await service.GetSchedulesAsync(employeeId, ct)));
        group.MapPost("/{employeeId:guid}/working-schedules", (Guid employeeId, CreateWorkingScheduleRequest request,
                AdminEmployeeService service, CancellationToken ct) =>
            Handle(async () =>
            {
                var schedule = await service.AddScheduleAsync(employeeId, request, ct);
                return schedule is null
                    ? Results.NotFound()
                    : Results.Created($"/api/admin/employees/{employeeId}/working-schedules", schedule);
            }));
    }

    private static IResult Found<T>(T? value) where T : class => value is null ? Results.NotFound() : Results.Ok(value);

    private static async Task<IResult> Handle(Func<Task<IResult>> action)
    {
        try
        {
            return await action();
        }
        catch (ArgumentException ex)
        {
            return Results.BadRequest(new { message = ex.Message });
        }
        catch (EmployeeConflictException ex)
        {
            return Results.Conflict(new { message = ex.Message });
        }
    }
}
