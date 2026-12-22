namespace Kabanata.Api.Models;

// A community thread posted inside a reading circle (e.g. "r/PinoyMythology").
public class BlogPost
{
    public string Id { get; set; } = string.Empty;

    public string Circle { get; set; } = "r/PinoyMythology";

    public string Author { get; set; } = "@kabanata_reader";

    public string Category { get; set; } = "Community Thread";

    public string Title { get; set; } = string.Empty;

    public string Body { get; set; } = string.Empty;

    public string TaggedBook { get; set; } = string.Empty;

    public bool IsSpoiler { get; set; }

    public int Upvotes { get; set; } = 1;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public List<BlogReply> Replies { get; set; } = new();
}
