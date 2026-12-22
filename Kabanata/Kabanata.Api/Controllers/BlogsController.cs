using Kabanata.Api.Data;
using Kabanata.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace Kabanata.Api.Controllers;

// Reading circles & community threads (ported from the community-sync branch).
// Routes and JSON shapes match the original BookProxyApi endpoints.
[ApiController]
[Route("api/blogs")]
public class BlogsController : ControllerBase
{
    private const int MaxTitleLength = 200;
    private const int MaxBodyLength = 5000;
    private const int MaxReplyLength = 2000;
    private const int MaxShortFieldLength = 100;

    private readonly KabanataDbContext _db;

    public BlogsController(KabanataDbContext db)
    {
        _db = db;
    }

    // Request bodies keep the original field names. "Author" is still accepted
    // for compatibility but ignored: the author is the logged-in user.
    public record CreateBlogPostRequest(
        string? Title,
        string? Body,
        string? Circle,
        string? Author,
        string? Category,
        string? TaggedBook,
        bool IsSpoiler
    );

    public record UpvoteRequest(int Delta);

    public record CreateReplyRequest(string? Text, string? Author);

    // GET: api/blogs
    // Newest threads first, each with its replies (oldest reply first).
    [HttpGet]
    public async Task<IActionResult> GetBlogs()
    {
        var posts = await _db.BlogPosts
            .AsNoTracking()
            .Include(p => p.Replies)
            .OrderByDescending(p => p.CreatedAt)
            .ToListAsync();

        return Ok(posts.Select(ToResponse));
    }

    // POST: api/blogs
    [Authorize]
    [HttpPost]
    public async Task<IActionResult> CreateBlog(
        [FromBody] CreateBlogPostRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Title) ||
            string.IsNullOrWhiteSpace(request.Body))
        {
            return BadRequest(new { error = "Title and body are required." });
        }

        var title = request.Title.Trim();
        var body = request.Body.Trim();

        if (title.Length > MaxTitleLength || body.Length > MaxBodyLength)
        {
            return BadRequest(new { error = "Title or body is too long." });
        }

        var circle = string.IsNullOrWhiteSpace(request.Circle)
            ? "r/PinoyMythology"
            : request.Circle.Trim();

        if (!circle.StartsWith("r/"))
        {
            circle = $"r/{circle}";
        }

        var category = string.IsNullOrWhiteSpace(request.Category)
            ? "Community Thread"
            : request.Category.Trim();

        var taggedBook = request.TaggedBook?.Trim() ?? "";

        if (circle.Length > MaxShortFieldLength ||
            category.Length > MaxShortFieldLength ||
            taggedBook.Length > MaxTitleLength)
        {
            return BadRequest(new { error = "A field is too long." });
        }

        var post = new BlogPost
        {
            Id = $"post-{Guid.NewGuid():N}"[..13],
            Circle = circle,
            Author = CurrentHandle(),
            Category = category,
            Title = title,
            Body = body,
            TaggedBook = taggedBook,
            IsSpoiler = request.IsSpoiler ||
                title.Contains("[SPOILER]", StringComparison.OrdinalIgnoreCase),
            Upvotes = 1,
            CreatedAt = DateTime.UtcNow
        };

        _db.BlogPosts.Add(post);
        await _db.SaveChangesAsync();

        return Created($"/api/blogs/{post.Id}", ToResponse(post));
    }

    // POST: api/blogs/{id}/upvote
    [Authorize]
    [HttpPost("{id}/upvote")]
    public async Task<IActionResult> Upvote(
        string id,
        [FromBody] UpvoteRequest? request)
    {
        var post = await _db.BlogPosts.FirstOrDefaultAsync(p => p.Id == id);

        if (post == null)
        {
            return NotFound();
        }

        // One vote step at a time (+1 / -1), never below zero.
        var delta = Math.Clamp(request?.Delta ?? 1, -1, 1);
        post.Upvotes = Math.Max(0, post.Upvotes + delta);

        await _db.SaveChangesAsync();

        return Ok(new { post.Id, post.Upvotes });
    }

    // POST: api/blogs/{id}/replies
    [Authorize]
    [HttpPost("{id}/replies")]
    public async Task<IActionResult> AddReply(
        string id,
        [FromBody] CreateReplyRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Text))
        {
            return BadRequest(new { error = "Reply text is required." });
        }

        var text = request.Text.Trim();

        if (text.Length > MaxReplyLength)
        {
            return BadRequest(new { error = "Reply is too long." });
        }

        var postExists = await _db.BlogPosts.AnyAsync(p => p.Id == id);

        if (!postExists)
        {
            return NotFound();
        }

        var reply = new BlogReply
        {
            Id = $"rep-{Guid.NewGuid():N}"[..12],
            PostId = id,
            Author = CurrentHandle(),
            Text = text,
            CreatedAt = DateTime.UtcNow
        };

        _db.BlogReplies.Add(reply);
        await _db.SaveChangesAsync();

        return Ok(ToResponse(reply));
    }

    // DELETE: api/blogs/{id}
    // Authors can remove their own posts (replies go with them).
    [Authorize]
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteBlog(string id)
    {
        var post = await _db.BlogPosts.FirstOrDefaultAsync(p => p.Id == id);

        if (post == null)
        {
            return NotFound();
        }

        if (!string.Equals(post.Author, CurrentHandle(), StringComparison.OrdinalIgnoreCase))
        {
            return StatusCode(
                StatusCodes.Status403Forbidden,
                new { error = "You can only delete your own posts." });
        }

        _db.BlogPosts.Remove(post);
        await _db.SaveChangesAsync();

        return NoContent();
    }

    // The logged-in user's handle, e.g. "@aaron_k".
    private string CurrentHandle()
    {
        var username = User.FindFirstValue(ClaimTypes.Name);

        return string.IsNullOrWhiteSpace(username)
            ? "@kabanata_reader"
            : $"@{username}";
    }

    private static object ToResponse(BlogPost post) => new
    {
        id = post.Id,
        circle = post.Circle,
        author = post.Author,
        timeAgo = TimeAgo.From(post.CreatedAt),
        category = post.Category,
        title = post.Title,
        body = post.Body,
        taggedBook = post.TaggedBook,
        isSpoiler = post.IsSpoiler,
        upvotes = post.Upvotes,
        replies = post.Replies
            .OrderBy(r => r.CreatedAt)
            .Select(ToResponse)
            .ToList()
    };

    private static object ToResponse(BlogReply reply) => new
    {
        id = reply.Id,
        author = reply.Author,
        timeAgo = TimeAgo.From(reply.CreatedAt),
        text = reply.Text
    };
}

// Turns a timestamp into the short labels the community UI shows
// ("Just now", "2h ago", "3d ago").
internal static class TimeAgo
{
    public static string From(DateTime utc)
    {
        var elapsed = DateTime.UtcNow - utc;

        if (elapsed.TotalMinutes < 1) return "Just now";
        if (elapsed.TotalMinutes < 60) return $"{(int)elapsed.TotalMinutes}m ago";
        if (elapsed.TotalHours < 24) return $"{(int)elapsed.TotalHours}h ago";
        if (elapsed.TotalDays < 30) return $"{(int)elapsed.TotalDays}d ago";

        return utc.ToString("MMM d, yyyy");
    }
}
