using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Kabanata.Api.Data;
using Kabanata.Api.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Kabanata.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly KabanataDbContext _db;
    private readonly IPasswordHasher<User> _passwordHasher;

    public AuthController(
        KabanataDbContext db,
        IPasswordHasher<User> passwordHasher)
    {
        _db = db;
        _passwordHasher = passwordHasher;
    }

    public record SignupRequest(
        string Username,
        string DisplayName,
        string Password
    );

    [HttpPost("signup")]
    public async Task<IActionResult> Signup(
        [FromBody] SignupRequest request)
    {
        // Validate required fields
        if (string.IsNullOrWhiteSpace(request.Username) ||
            string.IsNullOrWhiteSpace(request.DisplayName) ||
            string.IsNullOrWhiteSpace(request.Password))
        {
            return BadRequest(new
            {
                message = "Please complete all required fields."
            });
        }

        // Normalize the username
        var username = request.Username.Trim().ToLowerInvariant();

        if (username.Length < 3 || username.Length > 30)
        {
            return BadRequest(new
            {
                message = "Username must be between 3 and 30 characters."
            });
        }

        if (request.Password.Length < 8)
        {
            return BadRequest(new
            {
                message = "Password must be at least 8 characters."
            });
        }

        // Check whether the username already exists
        var existingUser = await _db.Users
            .FirstOrDefaultAsync(u => u.Username == username);

        if (existingUser != null)
        {
            return Conflict(new
            {
                message = "That username is already taken."
            });
        }

        // Create the new user
        var user = new User
        {
            Username = username,
            DisplayName = request.DisplayName.Trim()
        };

        // Hash the password before storing it
        user.PasswordHash = _passwordHasher.HashPassword(
            user,
            request.Password
        );

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        return Ok(new
        {
            message = "Account created successfully.",
            user = new
            {
                user.Id,
                user.Username,
                user.DisplayName
            }
        });
    }


    public record LoginRequest(
        string Username,
        string Password
    );

    [HttpPost("login")]
    public async Task<IActionResult> Login(
        [FromBody] LoginRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Username) ||
            string.IsNullOrWhiteSpace(request.Password))
        {
            return BadRequest(new
            {
                message = "Please enter your username and password."
            });
        }

        var username = request.Username.Trim().ToLowerInvariant();

        var user = await _db.Users
    .FirstOrDefaultAsync(u => u.Username == username);

        // Reject nonexistent or deactivated accounts.
        if (user == null || user.IsDeleted)
        {
            return Unauthorized(new
            {
                message = "Invalid username or password."
            });
        }

        // Reject accounts without a password.
        if (string.IsNullOrEmpty(user.PasswordHash))
        {
            return Unauthorized(new
            {
                message = "Invalid username or password."
            });
        }

        // Verify the submitted password against the stored hash.
        var verificationResult = _passwordHasher.VerifyHashedPassword(
            user,
            user.PasswordHash,
            request.Password
        );

        if (verificationResult == PasswordVerificationResult.Failed)
        {
            return Unauthorized(new
            {
                message = "Invalid username or password."
            });
        }

        // Create the user's authentication identity.
        var claims = new List<System.Security.Claims.Claim>
        {
            new(System.Security.Claims.ClaimTypes.NameIdentifier,
                user.Id.ToString()),

            new(System.Security.Claims.ClaimTypes.Name,
                user.Username),

            new("DisplayName", user.DisplayName)
        };

        var identity = new System.Security.Claims.ClaimsIdentity(
            claims,
            Microsoft.AspNetCore.Authentication.Cookies.CookieAuthenticationDefaults.AuthenticationScheme
        );

        var principal = new System.Security.Claims.ClaimsPrincipal(identity);

        await HttpContext.SignInAsync(
            Microsoft.AspNetCore.Authentication.Cookies.CookieAuthenticationDefaults.AuthenticationScheme,
            principal
        );

        return Ok(new
        {
            message = "Login successful.",
            user = new
            {
                user.Id,
                user.Username,
                user.DisplayName
            }
        });
    }
    [Authorize]
    [HttpGet("me")]
    public IActionResult GetCurrentUser()
    {
        return Ok(new
        {
            id = User.FindFirst(
                System.Security.Claims.ClaimTypes.NameIdentifier
            )?.Value,

            username = User.Identity?.Name,

            displayName = User.FindFirst("DisplayName")?.Value
        });
    }

        [Authorize]
    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await HttpContext.SignOutAsync(
            Microsoft.AspNetCore.Authentication.Cookies.CookieAuthenticationDefaults.AuthenticationScheme
        );

        return Ok(new
        {
            message = "Logout successful."
        });
    }

        [Authorize]
    [HttpDelete("delete-account")]
    public async Task<IActionResult> DeleteAccount()
    {
        // Get the ID of the currently logged-in user.
        var userId = User.FindFirst(
            System.Security.Claims.ClaimTypes.NameIdentifier
        )?.Value;

        if (!int.TryParse(userId, out var id))
        {
            return Unauthorized(new
            {
                message = "Invalid account session."
            });
        }

        // Find the account in the database.
        var user = await _db.Users
            .FirstOrDefaultAsync(u => u.Id == id);

        if (user == null || user.IsDeleted)
        {
            return NotFound(new
            {
                message = "Account not found."
            });
        }

        // Soft-delete the account.
        user.IsDeleted = true;

        await _db.SaveChangesAsync();

        // Sign out the current user.
        await HttpContext.SignOutAsync(
            Microsoft.AspNetCore.Authentication.Cookies.CookieAuthenticationDefaults.AuthenticationScheme
        );

        return Ok(new
        {
            message = "Account deleted successfully."
        });
    }
}
