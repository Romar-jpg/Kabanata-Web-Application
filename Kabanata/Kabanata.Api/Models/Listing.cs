
namespace Kabanata.Api.Models;

public class Listing
{
    public int Id { get; set; }

    public int BookId { get; set; }

    public Book? Book { get; set; }

    public string MarketType { get; set; } = "sale";

    public decimal? Price { get; set; }

    public string? Condition { get; set; }

    public string Seller { get; set; } = string.Empty;
}
