using Microsoft.Data.Sqlite;
using Microsoft.Extensions.FileProviders;

var builder = WebApplication.CreateBuilder(args);

// Open Library recommends identifying your app with a User-Agent and contact email
builder.Services.AddHttpClient("OpenLibrary", client =>
{
    client.BaseAddress = new Uri("https://openlibrary.org/");
    client.DefaultRequestHeaders.UserAgent.ParseAdd("BookProxyApp/1.0 (your-email@example.com)");
});

builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendPolicy", policy =>
    {
        policy.WithOrigins(
                "https://your-username.github.io",
                "http://localhost:5173",
                "http://localhost:5109",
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

record CartItemDto(string Id, string Title, double Price);