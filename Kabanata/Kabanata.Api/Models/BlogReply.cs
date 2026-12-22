namespace Kabanata.Api.Models;

public class BlogReply
{
    public string Id { get; set; } = string.Empty;

    public string PostId { get; set; } = string.Empty;

    public BlogPost? Post { get; set; }

    public string Author { get; set; } = "@kabanata_reader";

    public string Text { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
