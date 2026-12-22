using System.Text.Json;
using Microsoft.Data.Sqlite;
using Microsoft.Extensions.FileProviders;

var builder = WebApplication.CreateBuilder(args);

// Open Library recommends identifying your app with a User-Agent and contact email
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
                "http://127.0.0.1:5500",
                "http://localhost:5500",
                "http://127.0.0.1:5501"
              )
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? "Data Source=kabanata.db";

InitializeDatabase(connectionString);

var app = builder.Build();

// Resolve the Frontend folder sitting next to BookProxyApi (../Frontend from src)
var frontendPath = Path.GetFullPath(Path.Combine(builder.Environment.ContentRootPath, "..", "..", "Frontend"));

if (Directory.Exists(frontendPath))
{
    var fileProvider = new PhysicalFileProvider(frontendPath);

    app.UseDefaultFiles(new DefaultFilesOptions
    {
        FileProvider = fileProvider
    });

    app.UseStaticFiles(new StaticFileOptions
    {
        FileProvider = fileProvider
    });
}

app.UseCors("FrontendPolicy");

// ==================== JSON FILE PERSISTENCE STORE (community sync) ====================
var dataDir = Path.Combine(builder.Environment.ContentRootPath, "App_Data");
Directory.CreateDirectory(dataDir);
var dbFilePath = Path.Combine(dataDir, "kabanata_store.json");
var storeLock = new object();
var jsonOpts = new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.CamelCase, WriteIndented = true };

KabanataStore LoadStore()
{
    lock (storeLock)
    {
        if (!File.Exists(dbFilePath))
        {
            var initial = CreateDefaultStore();
            File.WriteAllText(dbFilePath, JsonSerializer.Serialize(initial, jsonOpts));
            return initial;
        }
        var raw = File.ReadAllText(dbFilePath);
        return JsonSerializer.Deserialize<KabanataStore>(raw, jsonOpts) ?? CreateDefaultStore();
    }
}

void SaveStore(KabanataStore store)
{
    lock (storeLock)
    {
        File.WriteAllText(dbFilePath, JsonSerializer.Serialize(store, jsonOpts));
    }
}

// ==================== 1. OPEN LIBRARY SEARCH PROXY ====================
app.MapGet("/api/books/search", async (
    string q,
    IHttpClientFactory httpClientFactory,
    CancellationToken ct) =>
{
    if (string.IsNullOrWhiteSpace(q))
        return Results.BadRequest(new { error = "Query parameter 'q' is required." });

    var client = httpClientFactory.CreateClient("OpenLibrary");

    // Request only the fields your UI needs for faster responses
    var requestUri = $"search.json?q={Uri.EscapeDataString(q)}&fields=key,title,author_name,first_publish_year,cover_i&limit=20";
    var response = await client.GetAsync(requestUri, ct);

    var json = await response.Content.ReadAsStringAsync(ct);
    return Results.Content(json, "application/json", statusCode: (int)response.StatusCode);
});

// ==================== 2. SHOPPING CART API (SQLite) ====================
app.MapGet("/api/cart", async () =>
{
    var items = new List<object>();
    await using var conn = new SqliteConnection(connectionString);
    await conn.OpenAsync();

    var cmd = conn.CreateCommand();
    cmd.CommandText = "SELECT BookId, Title, Price FROM CartItems ORDER BY Id ASC";

    await using var reader = await cmd.ExecuteReaderAsync();
    while (await reader.ReadAsync())
    {
        items.Add(new
        {
            id = reader.GetString(0),
            title = reader.GetString(1),
            price = reader.GetDouble(2)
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
        INSERT INTO CartItems (BookId, Title, Price)
        VALUES ($id, $title, $price)
        ON CONFLICT(BookId) DO UPDATE SET
            Title = excluded.Title,
            Price = excluded.Price;
        """;
    cmd.Parameters.AddWithValue("$id", item.Id);
    cmd.Parameters.AddWithValue("$title", item.Title);
    cmd.Parameters.AddWithValue("$price", item.Price);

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

// ==================== 3. BLOGS & READING CIRCLES API ====================
app.MapGet("/api/blogs", () =>
{
    var store = LoadStore();
    return Results.Ok(store.BlogPosts);
});

app.MapPost("/api/blogs", (CreateBlogPostDto dto) =>
{
    if (string.IsNullOrWhiteSpace(dto.Title) || string.IsNullOrWhiteSpace(dto.Body))
        return Results.BadRequest(new { error = "Title and body are required." });

    var store = LoadStore();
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

    store.BlogPosts.Insert(0, post);
    SaveStore(store);
    return Results.Created($"/api/blogs/{post.Id}", post);
});

app.MapPost("/api/blogs/{id}/upvote", (string id, UpvoteDto? dto) =>
{
    var store = LoadStore();
    var post = store.BlogPosts.FirstOrDefault(p => p.Id == id);
    if (post is null) return Results.NotFound();

    int delta = dto?.Delta ?? 1;
    post.Upvotes = Math.Max(0, post.Upvotes + delta);
    SaveStore(store);
    return Results.Ok(new { post.Id, post.Upvotes });
});

app.MapPost("/api/blogs/{id}/replies", (string id, CreateReplyDto dto) =>
{
    if (string.IsNullOrWhiteSpace(dto.Text))
        return Results.BadRequest(new { error = "Reply text is required." });

    var store = LoadStore();
    var post = store.BlogPosts.FirstOrDefault(p => p.Id == id);
    if (post is null) return Results.NotFound();

    var reply = new BlogReplyRecord
    {
        Id = $"rep-{Guid.NewGuid():N}"[..12],
        Author = string.IsNullOrWhiteSpace(dto.Author) ? "@kabanata_reader" : dto.Author.Trim(),
        TimeAgo = "Just now",
        Text = dto.Text.Trim()
    };

    post.Replies.Add(reply);
    SaveStore(store);
    return Results.Ok(reply);
});

// ==================== 4. EVENTS CORKBOARD API ====================
app.MapGet("/api/events", () =>
{
    var store = LoadStore();
    return Results.Ok(store.PinnedEvents);
});

app.MapPost("/api/events", (CreatePinnedEventDto dto) =>
{
    if (string.IsNullOrWhiteSpace(dto.Title))
        return Results.BadRequest(new { error = "Event title is required." });

    var store = LoadStore();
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

    store.PinnedEvents.Insert(0, ev);
    SaveStore(store);
    return Results.Created($"/api/events/{ev.Id}", ev);
});

// ==================== 5. TBR SHELF & BOOK REVIEWS API (JSON store) ====================
app.MapGet("/api/shelf", (string? handle) =>
{
    var user = string.IsNullOrWhiteSpace(handle) ? "@kabanata_reader" : handle;
    var store = LoadStore();
    var items = store.ShelfByUser.TryGetValue(user, out var slugs) ? slugs : new List<string>();
    return Results.Ok(items.Select(slug => new { book = new { slug } }));
});

app.MapPost("/api/shelf/toggle", (ToggleShelfDto dto) =>
{
    var user = string.IsNullOrWhiteSpace(dto.UserHandle) ? "@kabanata_reader" : dto.UserHandle;
    if (string.IsNullOrWhiteSpace(dto.BookSlug)) return Results.BadRequest();

    var store = LoadStore();
    if (!store.ShelfByUser.ContainsKey(user))
        store.ShelfByUser[user] = new List<string>();

    var list = store.ShelfByUser[user];
    if (list.Contains(dto.BookSlug))
        list.Remove(dto.BookSlug);
    else
        list.Add(dto.BookSlug);

    SaveStore(store);
    return Results.Ok(new { saved = list.Contains(dto.BookSlug), count = list.Count });
});

app.MapGet("/api/books", () =>
{
    var store = LoadStore();
    return Results.Ok(store.BookReviews.Select(kv => new
    {
        slug = kv.Key,
        reviews = kv.Value
    }));
});

app.MapPost("/api/reviews", (CreateReviewDto dto) =>
{
    if (string.IsNullOrWhiteSpace(dto.BookSlug) || string.IsNullOrWhiteSpace(dto.Comment))
        return Results.BadRequest();

    var store = LoadStore();
    if (!store.BookReviews.ContainsKey(dto.BookSlug))
        store.BookReviews[dto.BookSlug] = new List<BookReviewRecord>();

    var review = new BookReviewRecord
    {
        Handle = string.IsNullOrWhiteSpace(dto.Handle) ? "@kabanata_reader" : dto.Handle,
        Rating = Math.Clamp(dto.Rating, 1, 5),
        Comment = dto.Comment.Trim()
    };

    store.BookReviews[dto.BookSlug].Insert(0, review);
    SaveStore(store);
    return Results.Ok(review);
});

app.Run();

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
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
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
            book_id TEXT NOT NULL,
            added_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(user_id, book_id)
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
            CreatedAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        INSERT OR IGNORE INTO users (id, username, display_name)
        VALUES (1, 'aaron_k', 'Aaron Kerk P. Mendoza');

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

        INSERT OR IGNORE INTO tbr_shelf (id, user_id, book_id)
        VALUES
            (1, 1, 'ella'),
            (2, 1, 'mamasusan');

        INSERT OR IGNORE INTO reviews (id, book_id, reviewer, rating, comment)
        VALUES
            (1, 'gasp', '@sinta_reads', 4.8, 'Lyrical, haunting, and impossible to put down.'),
            (2, 'ella', '@komiks_ph', 4.9, 'Raw, socially grounded, and visually stunning Pinoy komiks.');
        """;
    cmd.ExecuteNonQuery();
}

// ==================== SEED DATA & MODELS (community sync) ====================
static KabanataStore CreateDefaultStore() => new()
{
    BlogPosts = new List<BlogPostRecord>
    {
        new()
        {
            Id = "seed-ella-janus",
            Circle = "r/PinoyMythology",
            Author = "@juan_reads",
            TimeAgo = "2h ago",
            Category = "Discussion",
            Title = "[SPOILER] Ella Arcangel & Janus Sílang Lore Connections",
            Body = "Anyone else notice how modern Pinoy urban fantasy blends Visayan and Tagalog folklore creatures in Metro Manila settings?\n\nBetween Ella Arcangel's mambabarang roots in Barangay Masikap and Janus Sílang's encounters with the Tiyanak ng Tábon and Bagobo lore, both series treat Philippine mythology not as museum relics, but as living forces woven into modern jeepney routes and city barangays.",
            TaggedBook = "Ella Arcangel: Lupa at Dugo",
            IsSpoiler = true,
            Upvotes = 34,
            Replies = new List<BlogReplyRecord>
            {
                new() { Id = "rep-1", Author = "@sinta_bookworm", TimeAgo = "1h ago", Text = "Yes! Both Julius Villanueva and Edgar Calabia Samar make Metro Manila feel genuinely enchanted and eerie." }
            }
        },
        new()
        {
            Id = "seed-sept-wrapup",
            Circle = "r/MIBFBookClub",
            Author = "@sinta_bookworm",
            TimeAgo = "5h ago",
            Category = "Reading Wrap-Up",
            Title = "September Reading Wrap-Up: Top Indie Komiks & Non-Fiction Hauls!",
            Body = "Just finished Atom Araullo's A View from the Ground and Bob Ong's Mama Susan. Drop your TBR lists below!",
            TaggedBook = "A View from the Ground",
            IsSpoiler = false,
            Upvotes = 29,
            Replies = new List<BlogReplyRecord>()
        }
    },
    ShelfByUser = new Dictionary<string, List<string>>
    {
        ["@kabanata_reader"] = new() { "ella", "mamasusan" }
    }
};

class KabanataStore
{
    public List<BlogPostRecord> BlogPosts { get; set; } = new();
    public List<PinnedEventRecord> PinnedEvents { get; set; } = new();
    public Dictionary<string, List<string>> ShelfByUser { get; set; } = new();
    public Dictionary<string, List<BookReviewRecord>> BookReviews { get; set; } = new();
}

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

class BookReviewRecord
{
    public string Handle { get; set; } = "";
    public int Rating { get; set; }
    public string Comment { get; set; } = "";
}

record CartItemDto(string Id, string Title, double Price);
record CreateBlogPostDto(string Title, string Body, string? Circle, string? Author, string? Category, string? TaggedBook, bool IsSpoiler);
record UpvoteDto(int Delta);
record CreateReplyDto(string Text, string? Author);
record CreatePinnedEventDto(string Title, string? DateLabel, string? Location, string? Host, string? Notes);
record ToggleShelfDto(string? UserHandle, string BookSlug);
record CreateReviewDto(string BookSlug, string? Handle, int Rating, string Comment);
