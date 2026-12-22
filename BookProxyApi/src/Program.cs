using System.Security.Cryptography;
using System.Text;
using Microsoft.Data.Sqlite;
using Microsoft.Extensions.FileProviders;

var builder = WebApplication.CreateBuilder(args);

// Open Library proxy client
builder.Services.AddHttpClient("OpenLibrary", client =>
{
    client.BaseAddress = new Uri("https://openlibrary.org/");
    client.DefaultRequestHeaders.UserAgent.ParseAdd("BookProxyApp/1.0 (kabanata-app@example.com)");
});

builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendPolicy", policy =>
    {
        policy.WithOrigins(
                "https://romar-jpg.github.io",
                "http://localhost:5173",
                "http://localhost:5109",
                "http://localhost:5228",
                "http://127.0.0.1:5500",
                "http://localhost:5500",
                "http://127.0.0.1:5501",
                "http://localhost:5501"
              )
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? "Data Source=kabanata.db";

InitializeDatabase(connectionString);

var app = builder.Build();

// Serve Frontend folder sitting next to BookProxyApi (../Frontend from src)
var frontendPath = Path.GetFullPath(Path.Combine(builder.Environment.ContentRootPath, "..", "..", "Frontend"));
if (Directory.Exists(frontendPath))
{
    var fileProvider = new PhysicalFileProvider(frontendPath);
    app.UseDefaultFiles(new DefaultFilesOptions { FileProvider = fileProvider });
    app.UseStaticFiles(new StaticFileOptions { FileProvider = fileProvider });
}

app.UseCors("FrontendPolicy");

const string SessionCookieName = "kabanata_session";

async Task<(int Id, string Username, string DisplayName)?> GetAuthenticatedUserAsync(HttpContext http)
{
    if (!http.Request.Cookies.TryGetValue(SessionCookieName, out var token) || string.IsNullOrWhiteSpace(token))
        return null;

    await using var conn = new SqliteConnection(connectionString);
    await conn.OpenAsync();

    var cmd = conn.CreateCommand();
    cmd.CommandText = """
        SELECT u.id, u.username, u.display_name
        FROM user_sessions s
        INNER JOIN users u ON u.id = s.user_id
        WHERE s.token = $token AND datetime(s.expires_at) > datetime('now')
        LIMIT 1;
        """;
    cmd.Parameters.AddWithValue("$token", token);

    await using var reader = await cmd.ExecuteReaderAsync();
    if (!await reader.ReadAsync())
        return null;

    return (reader.GetInt32(0), reader.GetString(1), reader.GetString(2));
}

// ==================== 0. AUTHENTICATION & ACCOUNT API ====================
app.MapPost("/api/auth/signup", async (SignupDto dto) =>
{
    var username = dto.Username?.Trim() ?? "";
    var displayName = dto.DisplayName?.Trim() ?? "";
    var password = dto.Password ?? "";

    if (string.IsNullOrWhiteSpace(username) || string.IsNullOrWhiteSpace(displayName) || string.IsNullOrWhiteSpace(password))
        return Results.BadRequest(new { message = "Username, display name, and password are required." });

    if (password.Length < 4)
        return Results.BadRequest(new { message = "Password must be at least 4 characters long." });

    await using var conn = new SqliteConnection(connectionString);
    await conn.OpenAsync();

    var checkCmd = conn.CreateCommand();
    checkCmd.CommandText = "SELECT COUNT(1) FROM users WHERE LOWER(username) = LOWER($username)";
    checkCmd.Parameters.AddWithValue("$username", username);

    if (Convert.ToInt64(await checkCmd.ExecuteScalarAsync()) > 0)
        return Results.Conflict(new { message = "That username is already taken." });

    var passwordHash = HashPassword(password);

    var insertCmd = conn.CreateCommand();
    insertCmd.CommandText = """
        INSERT INTO users (username, display_name, password_hash)
        VALUES ($username, $displayName, $passwordHash);
        """;
    insertCmd.Parameters.AddWithValue("$username", username);
    insertCmd.Parameters.AddWithValue("$displayName", displayName);
    insertCmd.Parameters.AddWithValue("$passwordHash", passwordHash);
    await insertCmd.ExecuteNonQueryAsync();

    return Results.Ok(new { message = "Account created successfully!" });
});

app.MapPost("/api/auth/login", async (LoginDto dto, HttpContext http) =>
{
    var username = dto.Username?.Trim() ?? "";
    var password = dto.Password ?? "";

    if (string.IsNullOrWhiteSpace(username) || string.IsNullOrWhiteSpace(password))
        return Results.BadRequest(new { message = "Username and password are required." });

    await using var conn = new SqliteConnection(connectionString);
    await conn.OpenAsync();

    var cmd = conn.CreateCommand();
    cmd.CommandText = """
        SELECT id, username, display_name, password_hash
        FROM users
        WHERE LOWER(username) = LOWER($username)
        LIMIT 1;
        """;
    cmd.Parameters.AddWithValue("$username", username);

    await using var reader = await cmd.ExecuteReaderAsync();
    if (!await reader.ReadAsync())
        return Results.Unauthorized();

    var userId = reader.GetInt32(0);
    var dbUsername = reader.GetString(1);
    var displayName = reader.GetString(2);
    var storedHash = reader.IsDBNull(3) ? "" : reader.GetString(3);

    if (!VerifyPassword(password, storedHash))
        return Results.Json(new { message = "Invalid username or password." }, statusCode: 401);

    var sessionToken = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
    var expiresAt = DateTime.UtcNow.AddDays(7).ToString("yyyy-MM-dd HH:mm:ss");

    var sessionCmd = conn.CreateCommand();
    sessionCmd.CommandText = """
        INSERT INTO user_sessions (token, user_id, expires_at)
        VALUES ($token, $userId, $expiresAt);
        """;
    sessionCmd.Parameters.AddWithValue("$token", sessionToken);
    sessionCmd.Parameters.AddWithValue("$userId", userId);
    sessionCmd.Parameters.AddWithValue("$expiresAt", expiresAt);
    await sessionCmd.ExecuteNonQueryAsync();

    http.Response.Cookies.Append(SessionCookieName, sessionToken, new CookieOptions
    {
        HttpOnly = true,
        SameSite = SameSiteMode.Lax,
        Path = "/",
        Expires = DateTimeOffset.UtcNow.AddDays(7)
    });

    return Results.Ok(new
    {
        id = userId,
        username = dbUsername,
        displayName
    });
});

app.MapGet("/api/auth/me", async (HttpContext http) =>
{
    var user = await GetAuthenticatedUserAsync(http);
    if (user is null)
        return Results.Unauthorized();

    return Results.Ok(new
    {
        id = user.Value.Id,
        username = user.Value.Username,
        displayName = user.Value.DisplayName
    });
});

app.MapPost("/api/auth/logout", async (HttpContext http) =>
{
    if (http.Request.Cookies.TryGetValue(SessionCookieName, out var token) && !string.IsNullOrWhiteSpace(token))
    {
        await using var conn = new SqliteConnection(connectionString);
        await conn.OpenAsync();

        var cmd = conn.CreateCommand();
        cmd.CommandText = "DELETE FROM user_sessions WHERE token = $token";
        cmd.Parameters.AddWithValue("$token", token);
        await cmd.ExecuteNonQueryAsync();
    }

    http.Response.Cookies.Delete(SessionCookieName, new CookieOptions { Path = "/" });
    return Results.Ok(new { message = "Signed out successfully." });
});

app.MapDelete("/api/auth/delete-account", async (HttpContext http) =>
{
    var user = await GetAuthenticatedUserAsync(http);
    if (user is null)
        return Results.Json(new { message = "Not signed in." }, statusCode: 401);

    await using var conn = new SqliteConnection(connectionString);
    await conn.OpenAsync();

    var delShelf = conn.CreateCommand();
    delShelf.CommandText = "DELETE FROM tbr_shelf WHERE user_handle = $handle";
    delShelf.Parameters.AddWithValue("$handle", $"@{user.Value.Username}");
    await delShelf.ExecuteNonQueryAsync();

    var delSessions = conn.CreateCommand();
    delSessions.CommandText = "DELETE FROM user_sessions WHERE user_id = $userId";
    delSessions.Parameters.AddWithValue("$userId", user.Value.Id);
    await delSessions.ExecuteNonQueryAsync();

    var delUser = conn.CreateCommand();
    delUser.CommandText = "DELETE FROM users WHERE id = $userId";
    delUser.Parameters.AddWithValue("$userId", user.Value.Id);
    await delUser.ExecuteNonQueryAsync();

    http.Response.Cookies.Delete(SessionCookieName, new CookieOptions { Path = "/" });
    return Results.Ok(new { message = "Account deleted successfully." });
});

// ==================== 1. OPEN LIBRARY SEARCH PROXY ====================
app.MapGet("/api/books/search", async (
    string q,
    IHttpClientFactory httpClientFactory,
    CancellationToken ct) =>
{
    if (string.IsNullOrWhiteSpace(q))
        return Results.BadRequest(new { error = "Query parameter 'q' is required." });

    var client = httpClientFactory.CreateClient("OpenLibrary");
    var requestUri = $"search.json?q={Uri.EscapeDataString(q)}&fields=key,title,author_name,publisher,language,first_publish_year,cover_i,ratings_average,subject&limit=20";
    var response = await client.GetAsync(requestUri, ct);

    var json = await response.Content.ReadAsStringAsync(ct);
    return Results.Content(json, "application/json", statusCode: (int)response.StatusCode);
});

// ==================== 2. BOOKS CATALOG & REVIEWS API ====================
app.MapGet("/api/books", async () =>
{
    await using var conn = new SqliteConnection(connectionString);
    await conn.OpenAsync();

    var reviewsByBook = new Dictionary<string, List<object>>();
    var revCmd = conn.CreateCommand();
    revCmd.CommandText = "SELECT book_id, reviewer, rating, comment FROM reviews ORDER BY id DESC";

    await using (var revReader = await revCmd.ExecuteReaderAsync())
    {
        while (await revReader.ReadAsync())
        {
            var bookId = revReader.GetString(0);
            if (!reviewsByBook.ContainsKey(bookId))
                reviewsByBook[bookId] = new List<object>();

            reviewsByBook[bookId].Add(new
            {
                handle = revReader.GetString(1),
                rating = revReader.GetDouble(2),
                comment = revReader.GetString(3)
            });
        }
    }

    var books = new List<object>();
    var seenIds = new HashSet<string>();
    var bookCmd = conn.CreateCommand();
    bookCmd.CommandText = """
        SELECT b.id, b.title, b.author, b.publisher, b.language, b.format,
               b.trope, b.rating, b.image, b.fallback_bg, b.synopsis,
               l.market_type, l.price, l.condition, l.seller
        FROM books b
        LEFT JOIN listings l ON l.book_id = b.id
        ORDER BY b.rowid ASC
        """;

    int idx = 1;
    await using (var reader = await bookCmd.ExecuteReaderAsync())
    {
        while (await reader.ReadAsync())
        {
            var slug = reader.GetString(0);
            seenIds.Add(slug);

            books.Add(new
            {
                slug,
                title = reader.GetString(1),
                author = reader.GetString(2),
                publisher = reader.GetString(3),
                language = reader.GetString(4),
                format = reader.GetString(5),
                trope = reader.GetString(6),
                rating = reader.GetDouble(7),
                trending = idx++,
                image = reader.GetString(8),
                fallbackBg = reader.GetString(9),
                synopsis = reader.GetString(10),
                marketType = reader.IsDBNull(11) ? "library" : reader.GetString(11),
                price = reader.IsDBNull(12) ? (double?)null : reader.GetDouble(12),
                condition = reader.IsDBNull(13) ? null : reader.GetString(13),
                seller = reader.IsDBNull(14) ? "Community Archive" : reader.GetString(14),
                reviews = reviewsByBook.TryGetValue(slug, out var list) ? list : new List<object>()
            });
        }
    }

    foreach (var kv in reviewsByBook)
    {
        if (!seenIds.Contains(kv.Key))
        {
            books.Add(new
            {
                slug = kv.Key,
                reviews = kv.Value
            });
        }
    }

    return Results.Ok(books);
});

app.MapPost("/api/reviews", async (CreateReviewDto dto) =>
{
    if (string.IsNullOrWhiteSpace(dto.BookSlug) || string.IsNullOrWhiteSpace(dto.Comment))
        return Results.BadRequest(new { error = "BookSlug and Comment are required." });

    var handle = string.IsNullOrWhiteSpace(dto.Handle) ? "@kabanata_reader" : dto.Handle.Trim();
    var rating = Math.Clamp(dto.Rating, 1, 5);
    var comment = dto.Comment.Trim();

    await using var conn = new SqliteConnection(connectionString);
    await conn.OpenAsync();

    if (!string.IsNullOrWhiteSpace(dto.Title))
    {
        var upsertBook = conn.CreateCommand();
        upsertBook.CommandText = """
            INSERT OR IGNORE INTO books (id, title, author, publisher, language, format, image, fallback_bg)
            VALUES ($id, $title, $author, $publisher, 'English', 'Novel', $image, 'linear-gradient(145deg, #5E2724, #23120B)');
            """;
        upsertBook.Parameters.AddWithValue("$id", dto.BookSlug.Trim());
        upsertBook.Parameters.AddWithValue("$title", dto.Title.Trim());
        upsertBook.Parameters.AddWithValue("$author", string.IsNullOrWhiteSpace(dto.Author) ? "Unknown Author" : dto.Author.Trim());
        upsertBook.Parameters.AddWithValue("$publisher", string.IsNullOrWhiteSpace(dto.Publisher) ? "Indie Press" : dto.Publisher.Trim());
        upsertBook.Parameters.AddWithValue("$image", dto.Image?.Trim() ?? "");
        await upsertBook.ExecuteNonQueryAsync();
    }

    var cmd = conn.CreateCommand();
    cmd.CommandText = """
        INSERT INTO reviews (book_id, reviewer, rating, comment)
        VALUES ($bookId, $reviewer, $rating, $comment);
        """;
    cmd.Parameters.AddWithValue("$bookId", dto.BookSlug.Trim());
    cmd.Parameters.AddWithValue("$reviewer", handle);
    cmd.Parameters.AddWithValue("$rating", rating);
    cmd.Parameters.AddWithValue("$comment", comment);
    await cmd.ExecuteNonQueryAsync();

    return Results.Ok(new { handle, rating, comment });
});

// ==================== 3. TBR SHELF API ====================
app.MapGet("/api/shelf", async (string? handle, HttpContext http) =>
{
    var authUser = await GetAuthenticatedUserAsync(http);
    if (authUser is null && string.IsNullOrWhiteSpace(handle))
        return Results.Ok(Array.Empty<object>());

    var userHandle = !string.IsNullOrWhiteSpace(handle)
        ? handle.Trim()
        : $"@{authUser!.Value.Username}";

    await using var conn = new SqliteConnection(connectionString);
    await conn.OpenAsync();

    var cmd = conn.CreateCommand();
    cmd.CommandText = "SELECT book_id FROM tbr_shelf WHERE user_handle = $handle ORDER BY id ASC";
    cmd.Parameters.AddWithValue("$handle", userHandle);

    var items = new List<object>();
    await using var reader = await cmd.ExecuteReaderAsync();
    while (await reader.ReadAsync())
    {
        items.Add(new { book = new { slug = reader.GetString(0) } });
    }

    return Results.Ok(items);
});

app.MapPost("/api/shelf/toggle", async (ToggleShelfDto dto, HttpContext http) =>
{
    if (string.IsNullOrWhiteSpace(dto.BookSlug))
        return Results.BadRequest(new { error = "BookSlug is required." });

    var authUser = await GetAuthenticatedUserAsync(http);
    var userHandle = !string.IsNullOrWhiteSpace(dto.UserHandle)
        ? dto.UserHandle.Trim()
        : authUser is not null
            ? $"@{authUser.Value.Username}"
            : "@kabanata_reader";
    var slug = dto.BookSlug.Trim();

    await using var conn = new SqliteConnection(connectionString);
    await conn.OpenAsync();

    if (!string.IsNullOrWhiteSpace(dto.Title))
    {
        var upsertBook = conn.CreateCommand();
        upsertBook.CommandText = """
            INSERT OR IGNORE INTO books (id, title, author, publisher, language, format, image, fallback_bg)
            VALUES ($id, $title, $author, $publisher, 'English', 'Novel', $image, 'linear-gradient(145deg, #5E2724, #23120B)');
            """;
        upsertBook.Parameters.AddWithValue("$id", slug);
        upsertBook.Parameters.AddWithValue("$title", dto.Title.Trim());
        upsertBook.Parameters.AddWithValue("$author", string.IsNullOrWhiteSpace(dto.Author) ? "Unknown Author" : dto.Author.Trim());
        upsertBook.Parameters.AddWithValue("$publisher", string.IsNullOrWhiteSpace(dto.Publisher) ? "Indie Press" : dto.Publisher.Trim());
        upsertBook.Parameters.AddWithValue("$image", dto.Image?.Trim() ?? "");
        await upsertBook.ExecuteNonQueryAsync();
    }

    var checkCmd = conn.CreateCommand();
    checkCmd.CommandText = "SELECT COUNT(1) FROM tbr_shelf WHERE user_handle = $handle AND book_id = $slug";
    checkCmd.Parameters.AddWithValue("$handle", userHandle);
    checkCmd.Parameters.AddWithValue("$slug", slug);

    var exists = Convert.ToInt64(await checkCmd.ExecuteScalarAsync()) > 0;
    bool saved;

    if (exists)
    {
        var delCmd = conn.CreateCommand();
        delCmd.CommandText = "DELETE FROM tbr_shelf WHERE user_handle = $handle AND book_id = $slug";
        delCmd.Parameters.AddWithValue("$handle", userHandle);
        delCmd.Parameters.AddWithValue("$slug", slug);
        await delCmd.ExecuteNonQueryAsync();
        saved = false;
    }
    else
    {
        var insCmd = conn.CreateCommand();
        insCmd.CommandText = "INSERT INTO tbr_shelf (user_id, user_handle, book_id) VALUES ($userId, $handle, $slug)";
        insCmd.Parameters.AddWithValue("$userId", authUser?.Id ?? 1);
        insCmd.Parameters.AddWithValue("$handle", userHandle);
        insCmd.Parameters.AddWithValue("$slug", slug);
        await insCmd.ExecuteNonQueryAsync();
        saved = true;
    }

    var countCmd = conn.CreateCommand();
    countCmd.CommandText = "SELECT COUNT(1) FROM tbr_shelf WHERE user_handle = $handle";
    countCmd.Parameters.AddWithValue("$handle", userHandle);
    var count = Convert.ToInt32(await countCmd.ExecuteScalarAsync());

    return Results.Ok(new { saved, count });
});

// ==================== 4. SHOPPING CART API ====================
app.MapGet("/api/cart", async () =>
{
    var items = new List<object>();
    await using var conn = new SqliteConnection(connectionString);
    await conn.OpenAsync();

    var cmd = conn.CreateCommand();
    cmd.CommandText = "SELECT BookId, Title, Price, Image FROM CartItems ORDER BY Id ASC";

    await using var reader = await cmd.ExecuteReaderAsync();
    while (await reader.ReadAsync())
    {
        items.Add(new
        {
            id = reader.GetString(0),
            title = reader.GetString(1),
            price = reader.GetDouble(2),
            image = reader.GetString(3)
        });
    }

    return Results.Ok(items);
});

app.MapPost("/api/cart", async (CartItemDto item) =>
{
    if (string.IsNullOrWhiteSpace(item.Id) || string.IsNullOrWhiteSpace(item.Title))
        return Results.BadRequest(new { error = "Id and Title are required." });

    await using var conn = new SqliteConnection(connectionString);
    await conn.OpenAsync();

    var cmd = conn.CreateCommand();
    cmd.CommandText = """
        INSERT INTO CartItems (BookId, Title, Price, Image)
        VALUES ($id, $title, $price, $image)
        ON CONFLICT(BookId) DO UPDATE SET
            Title = excluded.Title,
            Price = excluded.Price,
            Image = excluded.Image;
        """;
    cmd.Parameters.AddWithValue("$id", item.Id);
    cmd.Parameters.AddWithValue("$title", item.Title);
    cmd.Parameters.AddWithValue("$price", item.Price);
    cmd.Parameters.AddWithValue("$image", item.Image ?? "");

    await cmd.ExecuteNonQueryAsync();
    return Results.Ok(item);
});

app.MapDelete("/api/cart/{bookId}", async (string bookId) =>
{
    await using var conn = new SqliteConnection(connectionString);
    await conn.OpenAsync();

    var cmd = conn.CreateCommand();
    cmd.CommandText = "DELETE FROM CartItems WHERE BookId = $id";
    cmd.Parameters.AddWithValue("$id", bookId);

    await cmd.ExecuteNonQueryAsync();
    return Results.NoContent();
});

// ==================== 5. BLOGS & READING CIRCLES API ====================
app.MapGet("/api/blogs", async () =>
{
    await using var conn = new SqliteConnection(connectionString);
    await conn.OpenAsync();

    var repliesByPost = new Dictionary<string, List<BlogReplyRecord>>();
    var repCmd = conn.CreateCommand();
    repCmd.CommandText = "SELECT id, post_id, author, time_ago, text FROM blog_replies ORDER BY rowid ASC";

    await using (var repReader = await repCmd.ExecuteReaderAsync())
    {
        while (await repReader.ReadAsync())
        {
            var postId = repReader.GetString(1);
            if (!repliesByPost.ContainsKey(postId))
                repliesByPost[postId] = new List<BlogReplyRecord>();

            repliesByPost[postId].Add(new BlogReplyRecord
            {
                Id = repReader.GetString(0),
                Author = repReader.GetString(2),
                TimeAgo = repReader.GetString(3),
                Text = repReader.GetString(4)
            });
        }
    }

    var posts = new List<BlogPostRecord>();
    var postCmd = conn.CreateCommand();
    postCmd.CommandText = """
        SELECT id, circle, author, time_ago, category, title, body, tagged_book, is_spoiler, upvotes
        FROM blog_posts
        ORDER BY rowid DESC
        """;

    await using (var reader = await postCmd.ExecuteReaderAsync())
    {
        while (await reader.ReadAsync())
        {
            var id = reader.GetString(0);
            posts.Add(new BlogPostRecord
            {
                Id = id,
                Circle = reader.GetString(1),
                Author = reader.GetString(2),
                TimeAgo = reader.GetString(3),
                Category = reader.GetString(4),
                Title = reader.GetString(5),
                Body = reader.GetString(6),
                TaggedBook = reader.GetString(7),
                IsSpoiler = reader.GetInt32(8) == 1,
                Upvotes = reader.GetInt32(9),
                Replies = repliesByPost.TryGetValue(id, out var reps) ? reps : new List<BlogReplyRecord>()
            });
        }
    }

    return Results.Ok(posts);
});

app.MapPost("/api/blogs", async (CreateBlogPostDto dto) =>
{
    if (string.IsNullOrWhiteSpace(dto.Title) || string.IsNullOrWhiteSpace(dto.Body))
        return Results.BadRequest(new { error = "Title and body are required." });

    var circle = string.IsNullOrWhiteSpace(dto.Circle) ? "r/PinoyMythology" : dto.Circle.Trim();
    if (!circle.StartsWith("r/")) circle = $"r/{circle}";

    var post = new BlogPostRecord
    {
        Id = $"post-{Guid.NewGuid():N}"[..13],
        Circle = circle,
        Author = string.IsNullOrWhiteSpace(dto.Author) ? "@kabanata_reader" : dto.Author.Trim(),
        TimeAgo = "Just now",
        Category = string.IsNullOrWhiteSpace(dto.Category) ? "Community Thread" : dto.Category.Trim(),
        Title = dto.Title.Trim(),
        Body = dto.Body.Trim(),
        TaggedBook = dto.TaggedBook?.Trim() ?? "",
        IsSpoiler = dto.IsSpoiler || dto.Title.Contains("[SPOILER]", StringComparison.OrdinalIgnoreCase),
        Upvotes = 1,
        Replies = new List<BlogReplyRecord>()
    };

    await using var conn = new SqliteConnection(connectionString);
    await conn.OpenAsync();

    var cmd = conn.CreateCommand();
    cmd.CommandText = """
        INSERT INTO blog_posts (id, circle, author, time_ago, category, title, body, tagged_book, is_spoiler, upvotes)
        VALUES ($id, $circle, $author, $timeAgo, $category, $title, $body, $taggedBook, $isSpoiler, $upvotes);
        """;
    cmd.Parameters.AddWithValue("$id", post.Id);
    cmd.Parameters.AddWithValue("$circle", post.Circle);
    cmd.Parameters.AddWithValue("$author", post.Author);
    cmd.Parameters.AddWithValue("$timeAgo", post.TimeAgo);
    cmd.Parameters.AddWithValue("$category", post.Category);
    cmd.Parameters.AddWithValue("$title", post.Title);
    cmd.Parameters.AddWithValue("$body", post.Body);
    cmd.Parameters.AddWithValue("$taggedBook", post.TaggedBook);
    cmd.Parameters.AddWithValue("$isSpoiler", post.IsSpoiler ? 1 : 0);
    cmd.Parameters.AddWithValue("$upvotes", post.Upvotes);

    await cmd.ExecuteNonQueryAsync();
    return Results.Created($"/api/blogs/{post.Id}", post);
});

app.MapPost("/api/blogs/{id}/upvote", async (string id, UpvoteDto? dto) =>
{
    int delta = dto?.Delta ?? 1;

    await using var conn = new SqliteConnection(connectionString);
    await conn.OpenAsync();

    var updateCmd = conn.CreateCommand();
    updateCmd.CommandText = """
        UPDATE blog_posts
        SET upvotes = MAX(0, upvotes + $delta)
        WHERE id = $id;
        """;
    updateCmd.Parameters.AddWithValue("$delta", delta);
    updateCmd.Parameters.AddWithValue("$id", id);

    var affected = await updateCmd.ExecuteNonQueryAsync();
    if (affected == 0) return Results.NotFound();

    var getCmd = conn.CreateCommand();
    getCmd.CommandText = "SELECT upvotes FROM blog_posts WHERE id = $id";
    getCmd.Parameters.AddWithValue("$id", id);
    var upvotes = Convert.ToInt32(await getCmd.ExecuteScalarAsync());

    return Results.Ok(new { id, upvotes });
});

app.MapPost("/api/blogs/{id}/replies", async (string id, CreateReplyDto dto) =>
{
    if (string.IsNullOrWhiteSpace(dto.Text))
        return Results.BadRequest(new { error = "Reply text is required." });

    await using var conn = new SqliteConnection(connectionString);
    await conn.OpenAsync();

    var existsCmd = conn.CreateCommand();
    existsCmd.CommandText = "SELECT COUNT(1) FROM blog_posts WHERE id = $id";
    existsCmd.Parameters.AddWithValue("$id", id);
    if (Convert.ToInt64(await existsCmd.ExecuteScalarAsync()) == 0)
        return Results.NotFound();

    var reply = new BlogReplyRecord
    {
        Id = $"rep-{Guid.NewGuid():N}"[..12],
        Author = string.IsNullOrWhiteSpace(dto.Author) ? "@kabanata_reader" : dto.Author.Trim(),
        TimeAgo = "Just now",
        Text = dto.Text.Trim()
    };

    var cmd = conn.CreateCommand();
    cmd.CommandText = """
        INSERT INTO blog_replies (id, post_id, author, time_ago, text)
        VALUES ($id, $postId, $author, $timeAgo, $text);
        """;
    cmd.Parameters.AddWithValue("$id", reply.Id);
    cmd.Parameters.AddWithValue("$postId", id);
    cmd.Parameters.AddWithValue("$author", reply.Author);
    cmd.Parameters.AddWithValue("$timeAgo", reply.TimeAgo);
    cmd.Parameters.AddWithValue("$text", reply.Text);

    await cmd.ExecuteNonQueryAsync();
    return Results.Ok(reply);
});

// ==================== 6. EVENTS CORKBOARD API ====================
app.MapGet("/api/events", async () =>
{
    var events = new List<PinnedEventRecord>();
    await using var conn = new SqliteConnection(connectionString);
    await conn.OpenAsync();

    var cmd = conn.CreateCommand();
    cmd.CommandText = """
        SELECT id, title, date_label, location, host, notes, rsvp_count
        FROM pinned_events
        ORDER BY rowid DESC
        """;

    await using var reader = await cmd.ExecuteReaderAsync();
    while (await reader.ReadAsync())
    {
        events.Add(new PinnedEventRecord
        {
            Id = reader.GetString(0),
            Title = reader.GetString(1),
            DateLabel = reader.GetString(2),
            Location = reader.GetString(3),
            Host = reader.GetString(4),
            Notes = reader.GetString(5),
            RsvpCount = reader.GetInt32(6)
        });
    }

    return Results.Ok(events);
});

app.MapPost("/api/events", async (CreatePinnedEventDto dto) =>
{
    if (string.IsNullOrWhiteSpace(dto.Title))
        return Results.BadRequest(new { error = "Event title is required." });

    var ev = new PinnedEventRecord
    {
        Id = $"ev-{Guid.NewGuid():N}"[..11],
        Title = dto.Title.Trim(),
        DateLabel = string.IsNullOrWhiteSpace(dto.DateLabel) ? "Upcoming" : dto.DateLabel.Trim(),
        Location = string.IsNullOrWhiteSpace(dto.Location) ? "Metro Manila" : dto.Location.Trim(),
        Host = string.IsNullOrWhiteSpace(dto.Host) ? "@kabanata_reader" : dto.Host.Trim(),
        Notes = dto.Notes?.Trim() ?? "",
        RsvpCount = 1
    };

    await using var conn = new SqliteConnection(connectionString);
    await conn.OpenAsync();

    var cmd = conn.CreateCommand();
    cmd.CommandText = """
        INSERT INTO pinned_events (id, title, date_label, location, host, notes, rsvp_count)
        VALUES ($id, $title, $dateLabel, $location, $host, $notes, $rsvpCount);
        """;
    cmd.Parameters.AddWithValue("$id", ev.Id);
    cmd.Parameters.AddWithValue("$title", ev.Title);
    cmd.Parameters.AddWithValue("$dateLabel", ev.DateLabel);
    cmd.Parameters.AddWithValue("$location", ev.Location);
    cmd.Parameters.AddWithValue("$host", ev.Host);
    cmd.Parameters.AddWithValue("$notes", ev.Notes);
    cmd.Parameters.AddWithValue("$rsvpCount", ev.RsvpCount);

    await cmd.ExecuteNonQueryAsync();
    return Results.Created($"/api/events/{ev.Id}", ev);
});

app.Run();

// ==================== PASSWORD HASHING HELPERS ====================
static string HashPassword(string password)
{
    byte[] salt = RandomNumberGenerator.GetBytes(16);
    byte[] hash = SHA256.HashData(salt.Concat(Encoding.UTF8.GetBytes(password)).ToArray());
    return $"{Convert.ToHexString(salt)}:{Convert.ToHexString(hash)}";
}

static bool VerifyPassword(string password, string storedHash)
{
    var parts = storedHash.Split(':');
    if (parts.Length != 2) return false;

    byte[] salt = Convert.FromHexString(parts[0]);
    byte[] expected = Convert.FromHexString(parts[1]);
    byte[] actual = SHA256.HashData(salt.Concat(Encoding.UTF8.GetBytes(password)).ToArray());
    return CryptographicOperations.FixedTimeEquals(expected, actual);
}

// ==================== SQLITE SCHEMA & SEED DATA ====================
static void InitializeDatabase(string connString)
{
    using var conn = new SqliteConnection(connString);
    conn.Open();

    var cmd = conn.CreateCommand();
    cmd.CommandText = """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            display_name TEXT NOT NULL,
            password_hash TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS user_sessions (
            token TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL,
            expires_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS books (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            author TEXT NOT NULL,
            publisher TEXT NOT NULL,
            language TEXT NOT NULL,
            format TEXT NOT NULL,
            trope TEXT NOT NULL DEFAULT 'All',
            rating REAL NOT NULL DEFAULT 4.8,
            image TEXT NOT NULL DEFAULT '',
            fallback_bg TEXT NOT NULL DEFAULT '',
            synopsis TEXT NOT NULL DEFAULT ''
        );

        CREATE TABLE IF NOT EXISTS listings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            book_id TEXT NOT NULL,
            market_type TEXT NOT NULL,
            price REAL,
            condition TEXT,
            seller TEXT NOT NULL,
            FOREIGN KEY (book_id) REFERENCES books(id)
        );

        CREATE TABLE IF NOT EXISTS tbr_shelf (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL DEFAULT 1,
            user_handle TEXT NOT NULL DEFAULT '@kabanata_reader',
            book_id TEXT NOT NULL,
            added_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(user_handle, book_id)
        );

        CREATE TABLE IF NOT EXISTS reviews (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            book_id TEXT NOT NULL,
            reviewer TEXT NOT NULL,
            rating REAL NOT NULL DEFAULT 5.0,
            comment TEXT NOT NULL,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL DEFAULT 1,
            total REAL NOT NULL,
            status TEXT NOT NULL DEFAULT 'pending',
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS iso_requests (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL DEFAULT 1,
            title TEXT NOT NULL,
            author TEXT,
            notes TEXT,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS CartItems (
            Id INTEGER PRIMARY KEY AUTOINCREMENT,
            BookId TEXT NOT NULL UNIQUE,
            Title TEXT NOT NULL,
            Price REAL NOT NULL DEFAULT 0,
            Image TEXT NOT NULL DEFAULT '',
            CreatedAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS blog_posts (
            id TEXT PRIMARY KEY,
            circle TEXT NOT NULL,
            author TEXT NOT NULL,
            time_ago TEXT NOT NULL,
            category TEXT NOT NULL,
            title TEXT NOT NULL,
            body TEXT NOT NULL,
            tagged_book TEXT NOT NULL DEFAULT '',
            is_spoiler INTEGER NOT NULL DEFAULT 0,
            upvotes INTEGER NOT NULL DEFAULT 1
        );

        CREATE TABLE IF NOT EXISTS blog_replies (
            id TEXT PRIMARY KEY,
            post_id TEXT NOT NULL,
            author TEXT NOT NULL,
            time_ago TEXT NOT NULL,
            text TEXT NOT NULL,
            FOREIGN KEY (post_id) REFERENCES blog_posts(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS pinned_events (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            date_label TEXT NOT NULL,
            location TEXT NOT NULL,
            host TEXT NOT NULL,
            notes TEXT NOT NULL DEFAULT '',
            rsvp_count INTEGER NOT NULL DEFAULT 1
        );
        """;
    cmd.ExecuteNonQuery();

    // Ensure password_hash column exists if kabanata.db was created earlier
    var pragmaCmd = conn.CreateCommand();
    pragmaCmd.CommandText = "PRAGMA table_info(users);";
    bool hasPasswordCol = false;
    using (var r = pragmaCmd.ExecuteReader())
    {
        while (r.Read())
        {
            if (string.Equals(r.GetString(1), "password_hash", StringComparison.OrdinalIgnoreCase))
                hasPasswordCol = true;
        }
    }
    if (!hasPasswordCol)
    {
        var alterCmd = conn.CreateCommand();
        alterCmd.CommandText = "ALTER TABLE users ADD COLUMN password_hash TEXT NOT NULL DEFAULT '';";
        alterCmd.ExecuteNonQuery();
    }

    var seedCmd = conn.CreateCommand();
    seedCmd.CommandText = """
        INSERT OR IGNORE INTO users (id, username, display_name, password_hash)
        VALUES (1, 'aaron_k', 'Aaron Kerk P. Mendoza', '');

        INSERT OR IGNORE INTO books (id, title, author, publisher, language, format, trope, rating, image, fallback_bg, synopsis)
        VALUES
            ('gasp', 'The End Comes Without a Gasp', 'Trish Shishikura', 'Penguin SEA', 'English', 'Novel', 'Campus Life', 4.8, 'assets/book1.jpg', 'linear-gradient(145deg, #2C3E50, #5E2724)', 'An atmospheric contemporary novel tracing memory, quiet heartbreak, and distance in Manila and beyond.'),
            ('ella', 'Ella Arcangel: Lupa at Dugo', 'Julius Villanueva', 'Komiket', 'Tagalog', 'Komiks', 'Mythology', 4.9, 'assets/book2.png', 'linear-gradient(145deg, #5E2724, #23120B)', 'Young mambabarang Ella Arcangel protects Barangay Masikap from engkantos and aswang.'),
            ('mamasusan', 'Ang mga Kaibigan ni Mama Susan', 'Bob Ong', 'Visprint', 'Tagalog', 'Novel', 'Horror', 4.9, 'assets/book3.jpg', 'linear-gradient(145deg, #23120B, #76332F)', 'A college student''s provincial stay spirals into creeping dread and occult ritual.');

        INSERT OR IGNORE INTO listings (id, book_id, market_type, price, condition, seller)
        VALUES
            (1, 'gasp', 'sale', 495, NULL, 'Fully Booked Official'),
            (2, 'ella', 'sale', 380, NULL, 'Komiket Store'),
            (3, 'mamasusan', 'swap', NULL, 'Pre-Loved (Like New)', '@pup_bibliophile');

        INSERT OR IGNORE INTO reviews (id, book_id, reviewer, rating, comment)
        VALUES
            (1, 'gasp', '@sinta_reads', 4.8, 'Lyrical, haunting, and impossible to put down.'),
            (2, 'ella', '@komiks_ph', 4.9, 'Raw, socially grounded, and visually stunning Pinoy komiks.');

        INSERT OR IGNORE INTO blog_posts (id, circle, author, time_ago, category, title, body, tagged_book, is_spoiler, upvotes)
        VALUES
            ('seed-sept-wrapup', 'r/MIBFBookClub', '@sinta_bookworm', '5h ago', 'Reading Wrap-Up',
             'September Reading Wrap-Up: Top Indie Komiks & Non-Fiction Hauls!',
             'Just finished Atom Araullo''s A View from the Ground and Bob Ong''s Mama Susan. Drop your TBR lists below!',
             'A View from the Ground', 0, 29),
            ('seed-ella-janus', 'r/PinoyMythology', '@juan_reads', '2h ago', 'Discussion',
             '[SPOILER] Ella Arcangel & Janus Sílang Lore Connections',
             'Anyone else notice how modern Pinoy urban fantasy blends Visayan and Tagalog folklore creatures in Metro Manila settings?' || char(10) || char(10) || 'Between Ella Arcangel''s mambabarang roots in Barangay Masikap and Janus Sílang''s encounters with the Tiyanak ng Tábon and Bagobo lore, both series treat Philippine mythology not as museum relics, but as living forces woven into modern jeepney routes and city barangays.',
             'Ella Arcangel: Lupa at Dugo', 1, 34);

        INSERT OR IGNORE INTO blog_replies (id, post_id, author, time_ago, text)
        VALUES
            ('rep-1', 'seed-ella-janus', '@sinta_bookworm', '1h ago',
             'Yes! Both Julius Villanueva and Edgar Calabia Samar make Metro Manila feel genuinely enchanted and eerie.');
        """;
    seedCmd.ExecuteNonQuery();
}

// ==================== MODELS & DTOs ====================
class BlogPostRecord
{
    public string Id { get; set; } = "";
    public string Circle { get; set; } = "";
    public string Author { get; set; } = "";
    public string TimeAgo { get; set; } = "";
    public string Category { get; set; } = "";
    public string Title { get; set; } = "";
    public string Body { get; set; } = "";
    public string TaggedBook { get; set; } = "";
    public bool IsSpoiler { get; set; }
    public int Upvotes { get; set; }
    public List<BlogReplyRecord> Replies { get; set; } = new();
}

class BlogReplyRecord
{
    public string Id { get; set; } = "";
    public string Author { get; set; } = "";
    public string TimeAgo { get; set; } = "";
    public string Text { get; set; } = "";
}

class PinnedEventRecord
{
    public string Id { get; set; } = "";
    public string Title { get; set; } = "";
    public string DateLabel { get; set; } = "";
    public string Location { get; set; } = "";
    public string Host { get; set; } = "";
    public string Notes { get; set; } = "";
    public int RsvpCount { get; set; }
}

record SignupDto(string? Username, string? DisplayName, string? Password);
record LoginDto(string? Username, string? Password);
record CartItemDto(string Id, string Title, double Price, string? Image = "");
record CreateBlogPostDto(string Title, string Body, string? Circle, string? Author, string? Category, string? TaggedBook, bool IsSpoiler);
record UpvoteDto(int Delta);
record CreateReplyDto(string Text, string? Author);
record CreatePinnedEventDto(string Title, string? DateLabel, string? Location, string? Host, string? Notes);
record ToggleShelfDto(string? UserHandle, string BookSlug, string? Title = null, string? Author = null, string? Publisher = null, string? Image = null);
record CreateReviewDto(string BookSlug, string? Handle, int Rating, string Comment, string? Title = null, string? Author = null, string? Publisher = null, string? Image = null);
