
namespace Kabanata.Api.Models;

public class Order
{
    public int Id { get; set; }

    public int UserId { get; set; }

    public User? User { get; set; }

    public decimal Total { get; set; }

    public string Status { get; set; } = "pending";

    public DateTime CreatedAt { get; set; }
        = DateTime.UtcNow;
}
