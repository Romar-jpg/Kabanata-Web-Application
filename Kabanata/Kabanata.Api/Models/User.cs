
namespace Kabanata.Api.Models;

public class User
{
    public int Id { get; set; }

    public string Username { get; set; } = string.Empty;

    public string DisplayName { get; set; } = string.Empty;

    // Stores the securely hashed password, never the plain password.
    // Nullable so existing accounts without passwords are preserved.
    public string? PasswordHash { get; set; }

    public bool IsDeleted { get; set; } = false;

    public DateTime CreatedAt { get; set; }
        = DateTime.UtcNow;
}
