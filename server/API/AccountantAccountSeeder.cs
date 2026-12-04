using Infrastructure.Entities;
using LinqToDB;
using LinqToDB.Async;
using LinqToDB.Data;
using Microsoft.AspNetCore.Identity;
using Service.Accountant;

namespace API;

public static class AccountantAccountSeeder
{
    // Creates the first accountant only when all bootstrap values are supplied.
    // No default credentials are included in source control.
    public static async Task SeedFromConfigurationAsync(
        IConfiguration configuration,
        IServiceProvider services,
        CancellationToken cancellationToken = default)
    {
        var email = configuration["Bootstrap:AccountantEmail"]?
            .Trim().ToLowerInvariant();
        var fullName = configuration["Bootstrap:AccountantFullName"]?.Trim();
        var password = configuration["Bootstrap:AccountantPassword"];

        if (string.IsNullOrWhiteSpace(email) ||
            string.IsNullOrWhiteSpace(fullName) ||
            string.IsNullOrWhiteSpace(password))
            return;

        using var scope = services.CreateScope();
        var database = scope.ServiceProvider.GetRequiredService<DataConnection>();
        var hasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher<AppUser>>();

        var existing = await database.GetTable<AppUser>()
            .FirstOrDefaultAsync(user => user.Email == email, cancellationToken);

        if (existing is not null)
        {
            if (existing.Role != UserRoles.Accountant)
                throw new InvalidOperationException(
                    $"Bootstrap email '{email}' already belongs to a non-accountant user.");
            return;
        }

        var account = new AppUser
        {
            Id = Guid.NewGuid(),
            Email = email,
            FullName = fullName,
            Role = UserRoles.Accountant,
            CreatedAtUtc = DateTime.UtcNow
        };
        account.PasswordHash = hasher.HashPassword(account, password);

        await database.InsertAsync(account, token: cancellationToken);
    }
}
