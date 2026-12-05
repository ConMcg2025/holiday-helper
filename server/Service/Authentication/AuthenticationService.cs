using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Infrastructure.Entities;
using LinqToDB;
using LinqToDB.Async;
using LinqToDB.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using Service.Accountant;

namespace Service.Authentication;

public sealed class AuthenticationService(
    DataConnection database,
    IConfiguration configuration,
    IPasswordHasher<AppUser> passwordHasher)
{
    public async Task<LoginResponse?> LoginAsync(
        string email,
        string password,
        CancellationToken cancellationToken = default)
    {
        var normalizedEmail = email.Trim().ToLowerInvariant();

        var user = await database.GetTable<AppUser>()
            .FirstOrDefaultAsync(
                candidate => candidate.Email == normalizedEmail,
                cancellationToken);

        if (user is null)
            return null;

        var verification = passwordHasher.VerifyHashedPassword(
            user, user.PasswordHash, password);

        if (verification == PasswordVerificationResult.Failed)
            return null;

        if (verification == PasswordVerificationResult.SuccessRehashNeeded)
        {
            user.PasswordHash = passwordHasher.HashPassword(user, password);
            await database.UpdateAsync(user);
        }

        var issuer = RequiredSetting("Authentication:Jwt:Issuer");
        var audience = RequiredSetting("Authentication:Jwt:Audience");
        var signingKey = RequiredSetting("Authentication:Jwt:SigningKey");

        if (Encoding.UTF8.GetByteCount(signingKey) < 32)
            throw new InvalidOperationException(
                "Authentication:Jwt:SigningKey must contain at least 32 UTF-8 bytes.");

        var expiresAt = DateTime.UtcNow.AddHours(2);
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(signingKey));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new Claim(JwtRegisteredClaimNames.Email, user.Email),
            new Claim(ClaimTypes.Name, user.FullName),
            new Claim(ClaimTypes.Role, user.Role)
        };

        var token = new JwtSecurityToken(
            issuer,
            audience,
            claims,
            notBefore: DateTime.UtcNow,
            expires: expiresAt,
            signingCredentials: credentials);

        return new LoginResponse(
            new JwtSecurityTokenHandler().WriteToken(token),
            expiresAt,
            user.Id,
            user.FullName,
            user.Role);
    }

    private string RequiredSetting(string key) =>
        configuration[key] is { Length: > 0 } value
            ? value
            : throw new InvalidOperationException($"Missing configuration value: {key}");
}
