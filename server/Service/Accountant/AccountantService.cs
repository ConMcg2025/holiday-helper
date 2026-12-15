using Infrastructure.Entities;
using LinqToDB;
using LinqToDB.Async;
using LinqToDB.Data;
using Service.Holiday;

namespace Service.Accountant;

public sealed class AccountantService(DataConnection database, HolidayBalanceService balances)
{
    // Returns employees only, not accountant or administrator accounts
    public async Task<IReadOnlyList<AccountantEmployeeListItem>> GetEmployeesAsync(
        CancellationToken cancellationToken = default)
    {
        return await (
                from user in database.GetTable<AppUser>()
                join profile in database.GetTable<EmployeeProfile>()
                    on user.Id equals profile.UserId
                where user.Role == UserRoles.Employee
                orderby user.FullName, user.Id
                select new AccountantEmployeeListItem(
                    user.Id,
                    user.Email,
                    user.FullName,
                    user.Department,
                    profile.EmploymentStartDate))
            .ToListAsync(cancellationToken);
    }

    // Returns all registered working-schedule versions for one employee
    // Returns null if the supplied ID does not belong to an employee
    public async Task<IReadOnlyList<AccountantWorkingSchedule>?> GetEmployeeSchedulesAsync(
        Guid employeeId,
        CancellationToken cancellationToken = default)
    {
        var isEmployee = await database.GetTable<AppUser>()
            .AnyAsync(
                user => user.Id == employeeId &&
                        user.Role == UserRoles.Employee,
                cancellationToken);

        if (!isEmployee)
            return null;

        var schedules = await database.GetTable<WorkingSchedule>()
            .Where(schedule => schedule.EmployeeUserId == employeeId)
            .OrderBy(schedule => schedule.EffectiveFrom)
            .ToListAsync(cancellationToken);

        var days = await (
                from day in database.GetTable<WorkingScheduleDay>()
                join schedule in database.GetTable<WorkingSchedule>()
                    on day.ScheduleId equals schedule.Id
                where schedule.EmployeeUserId == employeeId
                orderby day.Weekday
                select day)
            .ToListAsync(cancellationToken);

        return schedules.Select(schedule =>
        {
            var workingDays = days
                .Where(day => day.ScheduleId == schedule.Id)
                .Select(day => new AccountantWorkingDay(
                    day.Weekday,
                    day.StartTime,
                    day.EndTime))
                .ToArray();

            var weeklyHours = workingDays.Sum(day =>
                (decimal)(day.EndTime - day.StartTime).Ticks /
                TimeSpan.TicksPerHour);

            return new AccountantWorkingSchedule(
                schedule.Id,
                schedule.EffectiveFrom,
                workingDays,
                weeklyHours);
        }).ToArray();
    }

    public async Task<IReadOnlyList<HolidayRequestListItem>> GetRequestsAsync(
        string? status,
        CancellationToken cancellationToken = default)
    {
        var query =
            from request in database.GetTable<HolidayRequest>()
            join employee in database.GetTable<AppUser>()
                on request.EmployeeUserId equals employee.Id
            select new HolidayRequestListItem(
                request.Id,
                request.EmployeeUserId,
                employee.FullName,
                employee.Email,
                request.AccountType,
                request.StartDate,
                request.EndDate,
                request.RequestedHours,
                request.Status,
                request.CreatedAtUtc,
                request.DecidedByUserId,
                request.DecidedAtUtc,
                request.DeclineComment);

        if (!string.IsNullOrWhiteSpace(status))
        {
            if (!HolidayRequestStatuses.IsKnown(status))
                throw new ArgumentException(
                    "Status must be Pending, Approved or Declined",
                    nameof(status));

            query = query.Where(request => request.Status == status);
        }

        return await query
            .OrderByDescending(request => request.CreatedAtUtc)
            .ToListAsync(cancellationToken);
    }

    public async Task<HolidayRequestListItem?> GetRequestAsync(
        Guid requestId,
        CancellationToken cancellationToken = default)
    {
        return await (
                from request in database.GetTable<HolidayRequest>()
                join employee in database.GetTable<AppUser>()
                    on request.EmployeeUserId equals employee.Id
                where request.Id == requestId
                select new HolidayRequestListItem(
                    request.Id,
                    request.EmployeeUserId,
                    employee.FullName,
                    employee.Email,
                    request.AccountType,
                    request.StartDate,
                    request.EndDate,
                    request.RequestedHours,
                    request.Status,
                    request.CreatedAtUtc,
                    request.DecidedByUserId,
                    request.DecidedAtUtc,
                    request.DeclineComment))
            .FirstOrDefaultAsync(cancellationToken);
    }
    
    
public async Task<IReadOnlyList<AccountantApprovedAllocation>>
    GetApprovedAllocationsAsync(
        CancellationToken cancellationToken = default)
{
    var allocations =
        from allocation in database.GetTable<HolidayRequestAllocation>()
        join request in database.GetTable<HolidayRequest>()
            on allocation.RequestId equals request.Id
        join employee in database.GetTable<AppUser>()
            on allocation.EmployeeUserId equals employee.Id
        where request.Status == HolidayRequestStatuses.Approved
        orderby allocation.HolidayDate, employee.FullName
        select new AccountantApprovedAllocation(
            allocation.Id,
            request.Id,
            employee.Id,
            employee.FullName,
            employee.Email,
            allocation.AccountType,
            allocation.HolidayDate,
            allocation.Hours,
            request.StartDate,
            request.EndDate);

    return await allocations.ToListAsync(cancellationToken);
}

public async Task<IReadOnlyList<AccountantDecisionHistoryItem>>
    GetDecisionHistoryAsync(
        CancellationToken cancellationToken = default)
{
    var decisions =
        await (
            from request in database.GetTable<HolidayRequest>()
            join employee in database.GetTable<AppUser>()
                on request.EmployeeUserId equals employee.Id
            where request.DecidedAtUtc != null
            orderby request.DecidedAtUtc descending
            select new
            {
                Request = request,
                EmployeeName = employee.FullName,
                EmployeeEmail = employee.Email
            })
            .ToListAsync(cancellationToken);

    var accountantIds = decisions
        .Where(x => x.Request.DecidedByUserId.HasValue)
        .Select(x => x.Request.DecidedByUserId!.Value)
        .Distinct()
        .ToArray();

    var accountants = accountantIds.Length == 0
        ? new List<AppUser>()
        : await database.GetTable<AppUser>()
            .Where(user => accountantIds.Contains(user.Id))
            .ToListAsync(cancellationToken);

    var accountantNames = accountants.ToDictionary(
        user => user.Id,
        user => user.FullName);

    return decisions.Select(item =>
    {
        var request = item.Request;

        var decidedBy =
            request.DecidedByUserId.HasValue &&
            accountantNames.TryGetValue(
                request.DecidedByUserId.Value,
                out var name)
                ? name
                : "Unknown";

        return new AccountantDecisionHistoryItem(
            request.Id,
            request.EmployeeUserId,
            item.EmployeeName,
            item.EmployeeEmail,
            request.AccountType,
            request.StartDate,
            request.EndDate,
            request.RequestedHours,
            request.Status,
            request.DeclineComment,
            request.CreatedAtUtc,
            request.DecidedAtUtc!.Value,
            decidedBy);
    }).ToArray();
}


    public Task<DecisionResult> ApproveAsync(
        Guid requestId,
        Guid accountantUserId,
        CancellationToken cancellationToken = default) =>
        DecideAsync(
            requestId,
            accountantUserId,
            HolidayRequestStatuses.Approved,
            null,
            cancellationToken);

    public Task<DecisionResult> DeclineAsync(
        Guid requestId,
        Guid accountantUserId,
        string declineComment,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(declineComment))
            throw new ArgumentException(
                "A decline comment is required.",
                nameof(declineComment));

        if (declineComment.Trim().Length > 1000)
            throw new ArgumentException(
                "The decline comment cannot exceed 1000 characters",
                nameof(declineComment));

        return DecideAsync(
            requestId,
            accountantUserId,
            HolidayRequestStatuses.Declined,
            declineComment.Trim(),
            cancellationToken);
    }

    private async Task<DecisionResult> DecideAsync(
        Guid requestId,
        Guid accountantUserId,
        string newStatus,
        string? declineComment,
        CancellationToken cancellationToken)
    {
        using var tx = await database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable, cancellationToken);
        await balances.LockAsync(cancellationToken);

        // Only a Pending request can be decided
        // The conditional update makes the decision atomic
        var updated = await database.GetTable<HolidayRequest>()
            .Where(request =>
                request.Id == requestId &&
                request.Status == HolidayRequestStatuses.Pending)
            .Set(request => request.Status, newStatus)
            .Set(request => request.DecidedByUserId, (Guid?)accountantUserId)
            .Set(request => request.DecidedAtUtc, (DateTime?)DateTime.UtcNow)
            .Set(request => request.DeclineComment, declineComment)
            .UpdateAsync(cancellationToken);

        if (updated == 1)
        {
            await tx.CommitAsync(cancellationToken);
            return DecisionResult.Success;
        }

        var exists = await database.GetTable<HolidayRequest>()
            .AnyAsync(
                request => request.Id == requestId,
                cancellationToken);

        await tx.CommitAsync(cancellationToken);
        return exists
            ? DecisionResult.AlreadyDecided
            : DecisionResult.NotFound;
    }
}