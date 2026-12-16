using System.Net.Mail;
using Infrastructure.Entities;
using LinqToDB;
using LinqToDB.Async;
using LinqToDB.Data;
using Microsoft.AspNetCore.Identity;
using Service.Accountant;

namespace Service.Admin;

public sealed class AdminEmployeeService(DataConnection database, IPasswordHasher<AppUser> passwordHasher)
{
    private IQueryable<EmployeeDetails> Employees =>
        from user in database.GetTable<AppUser>()
        join profile in database.GetTable<EmployeeProfile>() on user.Id equals profile.UserId
        where user.Role == UserRoles.Employee ||
              user.Role == UserRoles.Accountant
        select new EmployeeDetails(
            user.Id,
            user.Email,
            user.FullName,
            user.Department,
            user.Role,
            profile.EmploymentStartDate
        );

    public async Task<IReadOnlyList<EmployeeDetails>> ListAsync(CancellationToken ct) =>
        await Employees.OrderBy(x => x.FullName).ThenBy(x => x.Id).ToListAsync(ct);

    public Task<EmployeeDetails?> GetAsync(Guid id, CancellationToken ct) =>
        Employees.FirstOrDefaultAsync(x => x.Id == id, ct);

    public async Task<EmployeeDetails> CreateAsync(CreateEmployeeRequest request, CancellationToken ct)
    {
        var (email, name) = ValidateIdentity(request.Email, request.FullName);
        if (string.IsNullOrWhiteSpace(request.Password) || request.Password.Length < 8 ||
            request.Password.Length > 256)
            throw new ArgumentException("Password must contain 8 to 256 characters");

        var role = request.Role?.Trim();
        if (role != UserRoles.Employee && role != UserRoles.Accountant)
        {
            throw new ArgumentException(
                "Only Employee and Accountant accounts can be created");
        }

        var department = request.Department?.Trim();
        if (string.IsNullOrWhiteSpace(department) || department.Length > 100)
            throw new ArgumentException("A valid department is required.");
        if (request.EmploymentStartDate == default)
            throw new ArgumentException("Employment start date is required.");
        ValidateDays(request.WorkingDays);
        var user = new AppUser
        {
            Id = Guid.NewGuid(), Email = email, FullName = name,
            Role = role, Department = department, CreatedAtUtc = DateTime.UtcNow
        };
        user.PasswordHash = passwordHasher.HashPassword(user, request.Password);
        using var transaction = await database.BeginTransactionAsync(ct);
        await database.ExecuteAsync(
            """
            DECLARE @lockResult int;
            EXEC @lockResult = sys.sp_getapplock
                @Resource = N'HolidayHelper:AppUsers',
                @LockMode = N'Exclusive',
                @LockOwner = N'Transaction',
                @LockTimeout = 15000;

            IF @lockResult < 0
                THROW 51000, 'Could not acquire the AppUsers lock.', 1;
            """,
            ct);
        await EnsureEmailAvailable(email, user.Id, ct);
        await database.InsertAsync(user, token: ct);
        await database.InsertAsync(
            new EmployeeProfile { UserId = user.Id, EmploymentStartDate = request.EmploymentStartDate }, token: ct);
        await InsertSchedule(user.Id, request.EmploymentStartDate, request.WorkingDays, ct);
        await transaction.CommitAsync(ct);
        return new EmployeeDetails(user.Id, email, name, department, role, request.EmploymentStartDate);
    }


    public async Task<EmployeeDetails?> UpdateAsync(Guid id, UpdateEmployeeRequest request, CancellationToken ct)
    {
        var (email, name) = ValidateIdentity(request.Email, request.FullName);
        using var transaction = await database.BeginTransactionAsync(ct);

        await database.ExecuteAsync(
            """
            DECLARE @lockResult int;
            EXEC @lockResult = sys.sp_getapplock
                @Resource = N'HolidayHelper:AppUsers',
                @LockMode = N'Exclusive',
                @LockOwner = N'Transaction',
                @LockTimeout = 15000;

            IF @lockResult < 0
                THROW 51000, 'Could not acquire the AppUsers lock.', 1;
            """,
            ct);

        var employee = await GetAsync(id, ct);
        if (employee is null) return null;

        await EnsureEmailAvailable(email, id, ct);

        var affectedRows = await database.GetTable<AppUser>()
            .Where(x => x.Id == id && x.Role == UserRoles.Employee)
            .Set(x => x.Email, email)
            .Set(x => x.FullName, name)
            .UpdateAsync(ct);

        if (affectedRows != 1)
            return null;

        await transaction.CommitAsync(ct);

        return employee with { Email = email, FullName = name };
    }


    public async Task<IReadOnlyList<WorkingScheduleDetails>?> GetSchedulesAsync(Guid id, CancellationToken ct)
    {
        if (await GetAsync(id, ct) is null) return null;
        var schedules = await database.GetTable<WorkingSchedule>().Where(x => x.EmployeeUserId == id)
            .OrderBy(x => x.EffectiveFrom).ToListAsync(ct);
        var days = await (from day in database.GetTable<WorkingScheduleDay>()
            join schedule in database.GetTable<WorkingSchedule>() on day.ScheduleId equals schedule.Id
            where schedule.EmployeeUserId == id
            select day).ToListAsync(ct);
        return schedules.Select(s => Describe(s, days.Where(d => d.ScheduleId == s.Id).OrderBy(d => d.Weekday)
            .Select(d => new WorkingDayInput(d.Weekday, d.StartTime, d.EndTime)).ToArray())).ToArray();
    }

    public async Task<WorkingScheduleDetails?> AddScheduleAsync(Guid id, CreateWorkingScheduleRequest request,
        CancellationToken ct)
    {
        ValidateDays(request.WorkingDays);
        if (request.EffectiveFrom == default) throw new ArgumentException("Effective date is required.");
        using var transaction = await database.BeginTransactionAsync(ct);
        await database.ExecuteAsync(
            """
            DECLARE @lockResult int;
            EXEC @lockResult = sys.sp_getapplock
                @Resource = N'HolidayHelper:WorkingSchedules',
                @LockMode = N'Exclusive',
                @LockOwner = N'Transaction',
                @LockTimeout = 15000;

            IF @lockResult < 0
                THROW 51000, 'Could not acquire the WorkingSchedules lock.', 1;
            """,
            ct);
        var employee = await GetAsync(id, ct);
        if (employee is null) return null;
        if (request.EffectiveFrom < employee.EmploymentStartDate ||
            request.EffectiveFrom <= DateOnly.FromDateTime(DateTime.UtcNow))
            throw new ArgumentException(
                "New schedules must start in the future and not before they even start working");
        if (await database.GetTable<WorkingSchedule>()
                .AnyAsync(x => x.EmployeeUserId == id && x.EffectiveFrom >= request.EffectiveFrom, ct))
            throw new EmployeeConflictException("New schedules must start after the latest registered schedule");
        // Until balance recalculation is implemented, do not invalidate existing requests.
        if (await database.GetTable<HolidayRequest>()
                .AnyAsync(x => x.EmployeeUserId == id && x.EndDate >= request.EffectiveFrom && x.Status != "Declined",
                    ct))
            throw new EmployeeConflictException("A holiday request overlaps the proposed schedule period");
        var result = await InsertSchedule(id, request.EffectiveFrom, request.WorkingDays, ct);
        await transaction.CommitAsync(ct);
        return result;
    }

    private async Task<WorkingScheduleDetails> InsertSchedule(Guid id, DateOnly effectiveFrom,
        IReadOnlyList<WorkingDayInput> days, CancellationToken ct)
    {
        var schedule = new WorkingSchedule
            { Id = Guid.NewGuid(), EmployeeUserId = id, EffectiveFrom = effectiveFrom, CreatedAtUtc = DateTime.UtcNow };
        await database.InsertAsync(schedule, token: ct);
        foreach (var day in days)
            await database.InsertAsync(
                new WorkingScheduleDay
                {
                    ScheduleId = schedule.Id, Weekday = day.Weekday, StartTime = day.StartTime, EndTime = day.EndTime
                }, token: ct);
        return Describe(schedule, days.OrderBy(x => x.Weekday).ToArray());
    }

    private static WorkingScheduleDetails Describe(WorkingSchedule schedule, IReadOnlyList<WorkingDayInput> days) =>
        new(schedule.Id, schedule.EffectiveFrom, days,
            days.Sum(d => (decimal)(d.EndTime - d.StartTime).Ticks / TimeSpan.TicksPerHour));

    private async Task EnsureEmailAvailable(string email, Guid id, CancellationToken ct)
    {
        if (await database.GetTable<AppUser>().AnyAsync(x => x.Email == email && x.Id != id, ct))
            throw new EmployeeConflictException("Email is already in use");
    }

    private static (string Email, string Name) ValidateIdentity(string? email, string? name)
    {
        email = email?.Trim().ToLowerInvariant();
        name = name?.Trim();
        if (string.IsNullOrWhiteSpace(email) || !MailAddress.TryCreate(email, out var parsed) ||
            parsed.Address != email || email.Length > 254)
            throw new ArgumentException("A valid email is required");
        if (string.IsNullOrWhiteSpace(name) || name.Length > 200)
            throw new ArgumentException("Full name is required and must not exceed 200 characters");
        return (email, name);
    }

    private static void ValidateDays(IReadOnlyList<WorkingDayInput>? days)
    {
        if (days is null || days.Count is < 1 or > 5 ||
            days.Any(d => d is null || d.Weekday is < 1 or > 5 || d.EndTime <= d.StartTime) ||
            days.Select(d => d.Weekday).Distinct().Count() != days.Count)
            throw new ArgumentException(
                "Please provide one to five distinct weekdays (Monday=1 to Friday=5) (and don't end the shift before it even starts");
    }
}