using Infrastructure.Entities;
using LinqToDB;
using LinqToDB.Async;
using LinqToDB.Data;

namespace Service.Accountant;

public sealed class AccountantService(DataConnection database)
{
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
                request.EmployeeComment,
                request.CreatedAtUtc,
                request.DecidedByUserId,
                request.DecidedAtUtc);

        if (!string.IsNullOrWhiteSpace(status))
        {
            if (!HolidayRequestStatuses.IsKnown(status))
                throw new ArgumentException(
                    "Status must be Pending, Approved or Declined.", nameof(status));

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
                request.EmployeeComment,
                request.CreatedAtUtc,
                request.DecidedByUserId,
                request.DecidedAtUtc))
            .FirstOrDefaultAsync(cancellationToken);
    }

    public Task<DecisionResult> ApproveAsync(
        Guid requestId,
        Guid accountantUserId,
        CancellationToken cancellationToken = default) =>
        DecideAsync(requestId, accountantUserId, HolidayRequestStatuses.Approved, cancellationToken);

    public Task<DecisionResult> DeclineAsync(
        Guid requestId,
        Guid accountantUserId,
        CancellationToken cancellationToken = default) =>
        DecideAsync(requestId, accountantUserId, HolidayRequestStatuses.Declined, cancellationToken);

    private async Task<DecisionResult> DecideAsync(
        Guid requestId,
        Guid accountantUserId,
        string newStatus,
        CancellationToken cancellationToken)
    {
        // Conditional update makes the decision atomic: only a Pending request
        // can be approved or declined, even if two accountants act concurrently.
        var updated = await database.GetTable<HolidayRequest>()
            .Where(request =>
                request.Id == requestId &&
                request.Status == HolidayRequestStatuses.Pending)
            .Set(request => request.Status, newStatus)
            .Set(request => request.DecidedByUserId, (Guid?)accountantUserId)
            .Set(request => request.DecidedAtUtc, (DateTime?)DateTime.UtcNow)
            .UpdateAsync(cancellationToken);

        if (updated == 1)
            return DecisionResult.Success;

        var exists = await database.GetTable<HolidayRequest>()
            .AnyAsync(request => request.Id == requestId, cancellationToken);

        return exists ? DecisionResult.AlreadyDecided : DecisionResult.NotFound;
    }
}
