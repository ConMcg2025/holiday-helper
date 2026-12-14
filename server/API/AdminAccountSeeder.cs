using System.Net.Mail;
using Infrastructure.Entities;
using LinqToDB;
using LinqToDB.Async;
using LinqToDB.Data;
using Microsoft.AspNetCore.Identity;
using Service.Accountant;

namespace API;

public static class AdminAccountSeeder
{
    public static async Task SeedFromConfigurationAsync(
        IConfiguration configuration, IServiceProvider services,
        CancellationToken cancellationToken = default)
    {
        var email = configuration["Bootstrap:AdminEmail"]?.Trim().ToLowerInvariant();
        var name = configuration["Bootstrap:AdminFullName"]?.Trim();
        var password = configuration["Bootstrap:AdminPassword"];
        if (email is null && name is null && password is null) return;
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(name) ||
            string.IsNullOrWhiteSpace(password) || name.Length > 200 ||
            !MailAddress.TryCreate(email, out var address) || address.Address != email)
            throw new InvalidOperationException("Invalid or incomplete admin bootstrap settings.");

        using var scope = services.CreateScope();
        var database = scope.ServiceProvider.GetRequiredService<DataConnection>();
        var hasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher<AppUser>>();
        using var transaction = await database.BeginTransactionAsync(cancellationToken);
        // Serialize bootstrap writes even when multiple development instances start.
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
            cancellationToken);
        var users = database.GetTable<AppUser>();
        var admins = await users.Where(u => u.Role == UserRoles.Admin).ToListAsync(cancellationToken);
        if (admins.Count > 1 || (admins.Count == 1 && admins[0].Email != email))
            throw new InvalidOperationException("A different or duplicate admin already exists.");
        if (admins.Count == 0)
        {
            if (await users.AnyAsync(u => u.Email == email, cancellationToken))
                throw new InvalidOperationException("Admin bootstrap email is already in use.");
            var user = new AppUser { Id = Guid.NewGuid(), Email = email, FullName = name,
                Role = UserRoles.Admin, CreatedAtUtc = DateTime.UtcNow };
            user.PasswordHash = hasher.HashPassword(user, password);
            await database.InsertAsync(user, token: cancellationToken);
        }
        await transaction.CommitAsync(cancellationToken);
    }
}
