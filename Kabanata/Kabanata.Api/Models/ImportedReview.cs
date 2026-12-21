
namespace Kabanata.Api.Models;

public class ImportedReview
{
    public int SourceReviewId { get; set; }

    public string BookSlug { get; set; } = string.Empty;

    public string Reviewer { get; set; } = string.Empty;

    public double Rating { get; set; }

    public string Comment { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; }
        = DateTime.UtcNow;
}
