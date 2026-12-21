
using Kabanata.Api.Data;
using Kabanata.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Kabanata.Api.Controllers;

[ApiController]
[Route("api/cart")]
public class CartController : ControllerBase
{
    private readonly KabanataDbContext _db;

    public CartController(KabanataDbContext db)
    {
        _db = db;
    }

    // GET: api/cart
    [HttpGet]
    public async Task<IActionResult> GetCart()
    {
        var items = await _db.CartItems
            .OrderBy(item => item.Id)
            .Select(item => new
            {
                id = item.BookId,
                title = item.Title,
                price = item.Price,
                image = item.Image
            })
            .ToListAsync();

        return Ok(items);
    }

    // POST: api/cart
    [HttpPost]
    public async Task<IActionResult> AddToCart(CartItemDto item)
    {
        if (string.IsNullOrWhiteSpace(item.Id) ||
            string.IsNullOrWhiteSpace(item.Title))
        {
            return BadRequest(new
            {
                error = "Id and Title are required."
            });
        }

        var existingItem = await _db.CartItems
            .FirstOrDefaultAsync(cart => cart.BookId == item.Id);

        if (existingItem != null)
        {
            existingItem.Title = item.Title;
            existingItem.Price = item.Price;
            existingItem.Image = item.Image;
        }
        else
        {
            _db.CartItems.Add(new CartItem
            {
                BookId = item.Id,
                Title = item.Title,
                Price = item.Price,
                Image = item.Image
            });
        }

        await _db.SaveChangesAsync();

        return Ok(item);
    }

    // DELETE: api/cart/{bookId}
    [HttpDelete("{bookId}")]
    public async Task<IActionResult> RemoveFromCart(string bookId)
    {
        var item = await _db.CartItems
            .FirstOrDefaultAsync(cart => cart.BookId == bookId);

        if (item == null)
            return NoContent();

        _db.CartItems.Remove(item);
        await _db.SaveChangesAsync();

        return NoContent();
    }
}

public record CartItemDto(string Id, string Title, decimal Price, string Image);
