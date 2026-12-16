using Infrastructure.Entities;
using LinqToDB;
using LinqToDB.Async;
using LinqToDB.Data;
using Service.Accountant;
namespace Service.Holiday;

public sealed class HolidayCancellationService(DataConnection db, HolidayBalanceService balances)
{
    public async Task<object> ListAsync(Guid? employeeId, CancellationToken ct)
    {
        return await (from c in db.GetTable<HolidayCancellation>()
            join r in db.GetTable<HolidayRequest>() on c.RequestId equals r.Id
            join u in db.GetTable<AppUser>() on r.EmployeeUserId equals u.Id
            where employeeId == null || r.EmployeeUserId == employeeId
            orderby c.CreatedAtUtc descending
            select new { c.Id, c.RequestId, c.Reason, c.Status, c.CreatedAtUtc,
                c.DecidedAtUtc, c.DecisionComment, r.StartDate, r.EndDate, r.RequestedHours,
                r.AccountType, EmployeeName = u.FullName }).ToListAsync(ct);
    }

    public async Task SubmitAsync(Guid employeeId, Guid requestId, string? reason, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(reason) || reason.Trim().Length > 1000)
            throw new ArgumentException("Enter a reason of 1–1000 characters.");
        using var tx = await db.BeginTransactionAsync(System.Data.IsolationLevel.Serializable, ct);
        await balances.LockAsync(ct);
        var r = await db.GetTable<HolidayRequest>().FirstOrDefaultAsync(x => x.Id == requestId && x.EmployeeUserId == employeeId, ct);
        if (r == null) throw new KeyNotFoundException();
        if (r.Status != HolidayRequestStatuses.Approved || r.StartDate <= DateOnly.FromDateTime(DateTime.UtcNow))
            throw new ArgumentException("Only approved holidays that have not started can be cancelled.");
        if (await db.GetTable<HolidayCancellation>().AnyAsync(x => x.RequestId == requestId && x.Status == "Pending", ct))
            throw new ArgumentException("A cancellation request is already pending.");
        await db.InsertAsync(new HolidayCancellation { Id = Guid.NewGuid(), RequestId = requestId,
            Reason = reason.Trim(), CreatedAtUtc = DateTime.UtcNow }, token: ct);
        await tx.CommitAsync(ct);
    }

    public async Task DecideAsync(Guid id, Guid accountantId, bool approve, string? comment, CancellationToken ct)
    {
        if ((!approve && string.IsNullOrWhiteSpace(comment)) || comment?.Trim().Length > 1000)
            throw new ArgumentException("A decline reason is required and comments must not exceed 1000 characters.");
        using var tx = await db.BeginTransactionAsync(System.Data.IsolationLevel.Serializable, ct);
        await balances.LockAsync(ct);
        var c = await db.GetTable<HolidayCancellation>().FirstOrDefaultAsync(x => x.Id == id, ct);
        if (c == null) throw new KeyNotFoundException();
        if (c.Status != "Pending") throw new ArgumentException("Cancellation already decided.");
        if (approve)
        {
            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            var count = await db.GetTable<HolidayRequest>().Where(x => x.Id == c.RequestId && x.Status == "Approved" && x.StartDate > today)
                .Set(x => x.Status, HolidayRequestStatuses.Cancelled).UpdateAsync(ct);
            if (count != 1) throw new ArgumentException("Holiday is no longer eligible for cancellation.");
        }
        await db.GetTable<HolidayCancellation>().Where(x => x.Id == id && x.Status == "Pending")
            .Set(x => x.Status, approve ? "Approved" : "Declined")
            .Set(x => x.DecidedByUserId, (Guid?)accountantId)
            .Set(x => x.DecidedAtUtc, (DateTime?)DateTime.UtcNow)
            .Set(x => x.DecisionComment, comment == null ? null : comment.Trim()).UpdateAsync(ct);
        await tx.CommitAsync(ct);
    }
}
