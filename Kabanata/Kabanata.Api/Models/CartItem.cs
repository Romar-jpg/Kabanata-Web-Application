
namespace Kabanata.Api.Models;

public class CartItem
{
    public int Id { get; set; }

    public string BookId { get; set; } = string.Empty;

    public string Title { get; set; } = string.Empty;

    public decimal Price { get; set; }

    public DateTime CreatedAt { get; set; }
        = DateTime.UtcNow;

    public string Image { get; set; } = string.Empty;

}
