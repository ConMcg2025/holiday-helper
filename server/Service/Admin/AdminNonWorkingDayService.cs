using Infrastructure.Entities;
using LinqToDB;
using LinqToDB.Async;
using LinqToDB.Data;

namespace Service.Admin;

public sealed class AdminNonWorkingDayService(DataConnection database)
{
    private IQueryable<NonWorkingDay> Days => database.GetTable<NonWorkingDay>();
    private static DateOnly Today => DateOnly.FromDateTime(DateTime.UtcNow);

    public async Task<IReadOnlyList<NonWorkingDayDetails>> ListAsync(DateOnly? from, DateOnly? to,
        DateOnly? asOf, bool includeHistory, CancellationToken ct)
    {
        if (from.HasValue && to.HasValue && from.Value > to.Value)
            throw new ArgumentException("From must not be later than to.");
        var query = Days;
        if (from.HasValue) query = query.Where(x => x.CalendarDate >= from.Value);
        if (to.HasValue) query = query.Where(x => x.CalendarDate <= to.Value);
        if (!includeHistory || asOf.HasValue)
        {
            var cutoff = asOf ?? Today;
            query = query.Where(x => x.EffectiveFrom <= cutoff);
        }

        var rows = await query.OrderBy(x => x.CalendarDate).ThenByDescending(x => x.EffectiveFrom).ToListAsync(ct);
        IEnumerable<NonWorkingDay> selected = rows;
        if (!includeHistory)
            selected = rows.GroupBy(x => x.CalendarDate).Select(g => g.First()).Where(x => x.IsNonWorking);
        return selected.Select(Describe).ToArray();
    }

    public async Task<NonWorkingDayDetails?> GetAsync(Guid id, CancellationToken ct)
    {
        var row = await Days.FirstOrDefaultAsync(x => x.Id == id, ct);
        return row is null ? null : Describe(row);
    }

    public async Task<bool> IsNonWorkingAsync(DateOnly date, DateOnly asOf, CancellationToken ct)
    {
        var row = await Days.Where(x => x.CalendarDate == date && x.EffectiveFrom <= asOf)
            .OrderByDescending(x => x.EffectiveFrom).FirstOrDefaultAsync(ct);
        return row?.IsNonWorking == true;
    }

    public async Task<NonWorkingDayDetails> CreateAsync(CreateNonWorkingDayRequest request, CancellationToken ct)
    {
        if (!request.CalendarDate.HasValue) throw new ArgumentException("CalendarDate is required.");
        var date = request.CalendarDate.Value;
        var (name, kind) = ValidateMetadata(request.Name, request.Kind);
        using var transaction = await database.BeginTransactionAsync(System.Data.IsolationLevel.ReadCommitted, ct);
        await LockAsync(ct);
        var today = Today;
        ValidateDate(date, today);
        var latest = await LatestAsync(date, ct);
        if (latest?.IsNonWorking == true) throw new CalendarConflictException("This date is already registered.");
        await EnsureChangeAllowedAsync(date, today, latest, ct);
        var result = await InsertAsync(date, today, name, kind, true, ct);
        await transaction.CommitAsync(ct);
        return result;
    }

    public Task<NonWorkingDayDetails?> UpdateAsync(Guid id, UpdateNonWorkingDayRequest request, CancellationToken ct)
    {
        var (name, kind) = ValidateMetadata(request.Name, request.Kind);
        return ReviseAsync(id, name, kind, false, ct);
    }

    public Task<NonWorkingDayDetails?> RemoveAsync(Guid id, CancellationToken ct) =>
        ReviseAsync(id, null, null, true, ct);

    private async Task<NonWorkingDayDetails?> ReviseAsync(Guid id, string? name, string? kind, bool remove,
        CancellationToken ct)
    {
        using var transaction = await database.BeginTransactionAsync(System.Data.IsolationLevel.ReadCommitted, ct);
        await LockAsync(ct);
        var original = await Days.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (original is null) return null;
        var today = Today;
        ValidateDate(original.CalendarDate, today);
        var latest = await LatestAsync(original.CalendarDate, ct);
        if (latest is null || latest.Id != id || !latest.IsNonWorking)
            throw new CalendarConflictException("Only the latest active version can be changed");
        await EnsureChangeAllowedAsync(original.CalendarDate, today, latest, ct);
        var result = await InsertAsync(original.CalendarDate, today, name ?? original.Name,
            kind ?? original.Kind, !remove, ct);
        await transaction.CommitAsync(ct);
        return result;
    }

    private async Task LockAsync(CancellationToken ct)
    {
        await database.ExecuteAsync(
            """
            DECLARE @lockResult int;
            EXEC @lockResult = sys.sp_getapplock
                @Resource = N'HolidayHelper:NonWorkingDays',
                @LockMode = N'Exclusive',
                @LockOwner = N'Transaction',
                @LockTimeout = 15000;

            IF @lockResult < 0
                THROW 51000, 'Could not acquire the NonWorkingDays lock', 1;
            """,
            ct);
        await database.ExecuteAsync(
            """
            DECLARE @lockResult int;
            EXEC @lockResult = sys.sp_getapplock
                @Resource = N'HolidayHelper:HolidayRequests',
                @LockMode = N'Exclusive',
                @LockOwner = N'Transaction',
                @LockTimeout = 15000;

            IF @lockResult < 0
                THROW 51000, 'Could not acquire the HolidayRequests lock', 1;
            """,
            ct);
    }

    private async Task<NonWorkingDay?> LatestAsync(DateOnly date, CancellationToken ct) =>
        await Days.Where(x => x.CalendarDate == date).OrderByDescending(x => x.EffectiveFrom).FirstOrDefaultAsync(ct);

    private async Task EnsureChangeAllowedAsync(DateOnly date, DateOnly today, NonWorkingDay? latest,
        CancellationToken ct)
    {
        if (latest is not null && latest.EffectiveFrom >= today)
            throw new CalendarConflictException("Only one version per calendar date per UTC day is supported");
        if (await database.GetTable<HolidayRequest>().AnyAsync(x => x.StartDate <= date && x.EndDate >= date
                && (x.Status == "Pending" || x.Status == "Approved"), ct))
            throw new CalendarConflictException("A pending or approved holiday request overlaps this date");
    }

    private async Task<NonWorkingDayDetails> InsertAsync(DateOnly date, DateOnly effectiveFrom,
        string name, string kind, bool active, CancellationToken ct)
    {
        var row = new NonWorkingDay
        {
            Id = Guid.NewGuid(), CalendarDate = date, EffectiveFrom = effectiveFrom,
            Name = name, Kind = kind, IsNonWorking = active, CreatedAtUtc = DateTime.UtcNow
        };
        await database.InsertAsync(row, token: ct);
        return Describe(row);
    }

    private static void ValidateDate(DateOnly date, DateOnly today)
    {
        if (date <= today) throw new ArgumentException("Calendar changes must concern future dates");
        if (date.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday)
            throw new ArgumentException("Only Monday through Friday can be registered");
    }

    private static (string Name, string Kind) ValidateMetadata(string? name, string? kind)
    {
        name = name?.Trim();
        if (string.IsNullOrEmpty(name) || name.Length > 200)
            throw new ArgumentException("Name must contain between 1 and 200 characters");
        if (kind is not ("PublicHoliday" or "CompanyDayOff"))
            throw new ArgumentException("Kind must be PublicHoliday or CompanyDayOff");
        return (name, kind);
    }

    private static NonWorkingDayDetails Describe(NonWorkingDay row) => new(row.Id, row.CalendarDate,
        row.EffectiveFrom, row.Name, row.Kind, row.IsNonWorking, row.CreatedAtUtc);
}