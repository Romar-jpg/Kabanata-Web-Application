namespace Kabanata.Api.Models;

// An event pinned to the community corkboard.
public class PinnedEvent
{
    public string Id { get; set; } = string.Empty;

    public string Title { get; set; } = string.Empty;

    public string DateLabel { get; set; } = "Upcoming";

    public string Location { get; set; } = "Metro Manila";

    public string Host { get; set; } = "@kabanata_reader";

    public string Notes { get; set; } = string.Empty;

    public int RsvpCount { get; set; } = 1;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
