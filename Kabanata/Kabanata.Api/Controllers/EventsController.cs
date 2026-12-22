using Kabanata.Api.Data;
using Kabanata.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace Kabanata.Api.Controllers;

// Events corkboard (ported from the community-sync branch).
// Routes and JSON shapes match the original BookProxyApi endpoints.
[ApiController]
[Route("api/events")]
public class EventsController : ControllerBase
{
    private const int MaxTitleLength = 200;
    private const int MaxShortFieldLength = 100;
    private const int MaxNotesLength = 1000;

    private readonly KabanataDbContext _db;

    public EventsController(KabanataDbContext db)
    {
        _db = db;
    }

    // "Host" is still accepted for compatibility but ignored: the host is
    // the logged-in user.
    public record CreateEventRequest(
        string? Title,
        string? DateLabel,
        string? Location,
        string? Host,
        string? Notes
    );

    // GET: api/events
    // Newest pins first.
    [HttpGet]
    public async Task<IActionResult> GetEvents()
    {
        var events = await _db.PinnedEvents
            .AsNoTracking()
            .OrderByDescending(e => e.CreatedAt)
            .ToListAsync();

        return Ok(events.Select(ToResponse));
    }

    // POST: api/events
    [Authorize]
    [HttpPost]
    public async Task<IActionResult> CreateEvent(
        [FromBody] CreateEventRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Title))
        {
            return BadRequest(new { error = "Event title is required." });
        }

        var title = request.Title.Trim();

        var dateLabel = string.IsNullOrWhiteSpace(request.DateLabel)
            ? "Upcoming"
            : request.DateLabel.Trim();

        var location = string.IsNullOrWhiteSpace(request.Location)
            ? "Metro Manila"
            : request.Location.Trim();

        var notes = request.Notes?.Trim() ?? "";

        if (title.Length > MaxTitleLength ||
            dateLabel.Length > MaxShortFieldLength ||
            location.Length > MaxShortFieldLength ||
            notes.Length > MaxNotesLength)
        {
            return BadRequest(new { error = "A field is too long." });
        }

        var pinnedEvent = new PinnedEvent
        {
            Id = $"ev-{Guid.NewGuid():N}"[..11],
            Title = title,
            DateLabel = dateLabel,
            Location = location,
            Host = CurrentHandle(),
            Notes = notes,
            RsvpCount = 1,
            CreatedAt = DateTime.UtcNow
        };

        _db.PinnedEvents.Add(pinnedEvent);
        await _db.SaveChangesAsync();

        return Created($"/api/events/{pinnedEvent.Id}", ToResponse(pinnedEvent));
    }

    // The logged-in user's handle, e.g. "@aaron_k".
    private string CurrentHandle()
    {
        var username = User.FindFirstValue(ClaimTypes.Name);

        return string.IsNullOrWhiteSpace(username)
            ? "@kabanata_reader"
            : $"@{username}";
    }

    private static object ToResponse(PinnedEvent e) => new
    {
        id = e.Id,
        title = e.Title,
        dateLabel = e.DateLabel,
        location = e.Location,
        host = e.Host,
        notes = e.Notes,
        rsvpCount = e.RsvpCount
    };
}
