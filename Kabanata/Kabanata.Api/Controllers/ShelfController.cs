
using Kabanata.Api.Data;
using Kabanata.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace Kabanata.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class ShelfController : ControllerBase
{
    private readonly KabanataDbContext _db;

    public ShelfController(KabanataDbContext db)
    {
        _db = db;
    }

    public record ToggleTbrRequest(
        string BookSlug,
        string? Title,
        string? Author,
        string? Publisher,
        string? Image
    );

    // Get the currently authenticated and active user.
    private async Task<User?> GetCurrentActiveUserAsync()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (!int.TryParse(userId, out var id))
        {
            return null;
        }

        return await _db.Users
            .FirstOrDefaultAsync(u => u.Id == id && !u.IsDeleted);
    }

    // GET: api/shelf
    [HttpGet]
    public async Task<IActionResult> GetUserTbr()
    {
        var user = await GetCurrentActiveUserAsync();

        if (user == null)
        {
            return Unauthorized();
        }

        var items = await _db.TbrItems
            .Include(t => t.Book)
            .Where(t => t.UserHandle == user.Username)
            .OrderByDescending(t => t.AddedAt)
            .Select(t => new
            {
                t.Id,
                t.UserHandle,
                t.AddedAt,
                Book = t.Book
            })
            .ToListAsync();

        return Ok(items);
    }

    // POST: api/shelf/toggle
    [HttpPost("toggle")]
    public async Task<IActionResult> ToggleTbr(
        [FromBody] ToggleTbrRequest req)
    {
        var user = await GetCurrentActiveUserAsync();

        if (user == null)
        {
            return Unauthorized();
        }

        var handle = user.Username;

        var book = await _db.Books
            .FirstOrDefaultAsync(b => b.Slug == req.BookSlug);

        if (book == null)
        {
            book = new Book
            {
                Slug = req.BookSlug,
                ExternalApiId = req.BookSlug,
                Title = string.IsNullOrWhiteSpace(req.Title)
                    ? "Untitled Book" : req.Title,
                Author = string.IsNullOrWhiteSpace(req.Author)
                    ? "Unknown Author" : req.Author,
                Publisher = string.IsNullOrWhiteSpace(req.Publisher)
                    ? "Indie Press" : req.Publisher,
                Image = req.Image ?? "",
                MarketType = "library"
            };

            _db.Books.Add(book);
            await _db.SaveChangesAsync();
        }

        var existing = await _db.TbrItems
            .FirstOrDefaultAsync(t =>
                t.UserHandle == handle && t.BookId == book.Id);

        if (existing != null)
        {
            _db.TbrItems.Remove(existing);
            await _db.SaveChangesAsync();

            return Ok(new
            {
                saved = false,
                bookSlug = req.BookSlug
            });
        }

        _db.TbrItems.Add(new TbrItem
        {
            UserHandle = handle,
            BookId = book.Id,
            AddedAt = DateTime.UtcNow
        });

        await _db.SaveChangesAsync();

        return Ok(new
        {
            saved = true,
            bookSlug = req.BookSlug
        });
    }
}
