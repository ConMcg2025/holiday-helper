using LinqToDB.Mapping;

namespace Infrastructure.Entities;

[Table("app_users", Schema = "dbo")]
public sealed class AppUser
{
    [PrimaryKey]
    [Column("id")]
    public Guid Id { get; set; }

    [Column("email")]
    [NotNull]
    public string Email { get; set; } = string.Empty;

    [Column("full_name")]
    [NotNull]
    public string FullName { get; set; } = string.Empty;

    [Column("password_hash")]
    [NotNull]
    public string PasswordHash { get; set; } = string.Empty;

    [Column("role")]
    [NotNull]
    public string Role { get; set; } = string.Empty;
    
    // The ? is there bc it's optional since idk if we are putting admins into a department
    [Column("department")]
    public string? Department { get; set; }

    [Column("created_at_utc")]
    public DateTime CreatedAtUtc { get; set; }
}
