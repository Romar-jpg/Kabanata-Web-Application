import hashlib
import hmac
import os
import secrets
import sqlite3
from datetime import datetime, timedelta, timezone
from typing import Optional

import httpx
import libsql_client
from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="Kabanata API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5109",
        "http://localhost:5500",
        "http://127.0.0.1:5500",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

SESSION_COOKIE = "kabanata_session"
TURSO_URL = os.getenv("TURSO_DATABASE_URL", "").strip()
TURSO_TOKEN = os.getenv("TURSO_AUTH_TOKEN", "").strip()


# ==================== DATABASE HELPER (TURSO OR LOCAL SQLITE) ====================
class DbAdapter:
    def __init__(self):
        self.use_turso = bool(TURSO_URL)
        if self.use_turso:
            http_url = TURSO_URL.replace("libsql://", "https://")
            self.client = libsql_client.create_client(url=http_url, auth_token=TURSO_TOKEN)
        else:
            self.conn = sqlite3.connect("/tmp/kabanata.db", check_same_thread=False)
            self.conn.row_factory = sqlite3.Row

    async def execute(self, sql: str, params: list = None):
        params = params or []
        if self.use_turso:
            res = await self.client.execute(sql, params)
            cols = res.columns
            return [dict(zip(cols, row)) for row in res.rows]
        cur = self.conn.cursor()
        cur.execute(sql, params)
        self.conn.commit()
        if cur.description:
            return [dict(r) for r in cur.fetchall()]
        return []

    async def close(self):
        if self.use_turso:
            await self.client.close()
        else:
            self.conn.close()


_schema_ready = False


async def get_db() -> DbAdapter:
    global _schema_ready
    db = DbAdapter()
    if not _schema_ready:
        await init_schema(db)
        _schema_ready = True
    return db


async def init_schema(db: DbAdapter):
    statements = [
        """CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            display_name TEXT NOT NULL,
            password_hash TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )""",
        """CREATE TABLE IF NOT EXISTS user_sessions (
            token TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL,
            expires_at TEXT NOT NULL
        )""",
        """CREATE TABLE IF NOT EXISTS books (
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
        )""",
        """CREATE TABLE IF NOT EXISTS listings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            book_id TEXT NOT NULL,
            market_type TEXT NOT NULL,
            price REAL,
            condition TEXT,
            seller TEXT NOT NULL
        )""",
        """CREATE TABLE IF NOT EXISTS tbr_shelf (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL DEFAULT 1,
            user_handle TEXT NOT NULL DEFAULT '@kabanata_reader',
            book_id TEXT NOT NULL,
            added_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(user_handle, book_id)
        )""",
        """CREATE TABLE IF NOT EXISTS reviews (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            book_id TEXT NOT NULL,
            reviewer TEXT NOT NULL,
            rating REAL NOT NULL DEFAULT 5.0,
            comment TEXT NOT NULL,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )""",
        """CREATE TABLE IF NOT EXISTS CartItems (
            Id INTEGER PRIMARY KEY AUTOINCREMENT,
            BookId TEXT NOT NULL UNIQUE,
            Title TEXT NOT NULL,
            Price REAL NOT NULL DEFAULT 0,
            Image TEXT NOT NULL DEFAULT '',
            CreatedAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )""",
        """CREATE TABLE IF NOT EXISTS blog_posts (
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
        )""",
        """CREATE TABLE IF NOT EXISTS blog_replies (
            id TEXT PRIMARY KEY,
            post_id TEXT NOT NULL,
            author TEXT NOT NULL,
            time_ago TEXT NOT NULL,
            text TEXT NOT NULL
        )""",
        """CREATE TABLE IF NOT EXISTS pinned_events (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            date_label TEXT NOT NULL,
            location TEXT NOT NULL,
            host TEXT NOT NULL,
            notes TEXT NOT NULL DEFAULT '',
            rsvp_count INTEGER NOT NULL DEFAULT 1
        )""",
        """INSERT OR IGNORE INTO books (id, title, author, publisher, language, format, trope, rating, image, fallback_bg, synopsis)
           VALUES
           ('gasp', 'The End Comes Without a Gasp', 'Trish Shishikura', 'Penguin SEA', 'English', 'Novel', 'Campus Life', 4.8, 'assets/book1.jpg', 'linear-gradient(145deg, #2C3E50, #5E2724)', 'An atmospheric contemporary novel tracing memory, quiet heartbreak, and distance in Manila and beyond.'),
           ('ella', 'Ella Arcangel: Lupa at Dugo', 'Julius Villanueva', 'Komiket', 'Tagalog', 'Komiks', 'Mythology', 4.9, 'assets/book2.png', 'linear-gradient(145deg, #5E2724, #23120B)', 'Young mambabarang Ella Arcangel protects Barangay Masikap from engkantos and aswang.'),
           ('mamasusan', 'Ang mga Kaibigan ni Mama Susan', 'Bob Ong', 'Visprint', 'Tagalog', 'Novel', 'Horror', 4.9, 'assets/book3.jpg', 'linear-gradient(145deg, #23120B, #76332F)', 'A college student''s provincial stay spirals into creeping dread and occult ritual.')""",
        """INSERT OR IGNORE INTO listings (id, book_id, market_type, price, condition, seller)
           VALUES
           (1, 'gasp', 'sale', 495, NULL, 'Fully Booked Official'),
           (2, 'ella', 'sale', 380, NULL, 'Komiket Store'),
           (3, 'mamasusan', 'swap', NULL, 'Pre-Loved (Like New)', '@pup_bibliophile')""",
        """INSERT OR IGNORE INTO blog_posts (id, circle, author, time_ago, category, title, body, tagged_book, is_spoiler, upvotes)
           VALUES
           ('seed-sept-wrapup', 'r/MIBFBookClub', '@sinta_bookworm', '5h ago', 'Reading Wrap-Up',
            'September Reading Wrap-Up: Top Indie Komiks & Non-Fiction Hauls!',
            'Just finished Atom Araullo''s A View from the Ground and Bob Ong''s Mama Susan. Drop your TBR lists below!',
            'A View from the Ground', 0, 29),
           ('seed-ella-janus', 'r/PinoyMythology', '@juan_reads', '2h ago', 'Discussion',
            '[SPOILER] Ella Arcangel & Janus Sílang Lore Connections',
            'Anyone else notice how modern Pinoy urban fantasy blends Visayan and Tagalog folklore creatures in Metro Manila settings?',
            'Ella Arcangel: Lupa at Dugo', 1, 34)""",
        """INSERT OR IGNORE INTO blog_replies (id, post_id, author, time_ago, text)
           VALUES ('rep-1', 'seed-ella-janus', '@sinta_bookworm', '1h ago',
           'Yes! Both Julius Villanueva and Edgar Calabia Samar make Metro Manila feel genuinely enchanted and eerie.')""",
    ]
    for sql in statements:
        await db.execute(sql)


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.sha256(salt + password.encode("utf-8")).hexdigest().upper()
    return f"{salt.hex().upper()}:{digest}"


def verify_password(password: str, stored: str) -> bool:
    parts = stored.split(":")
    if len(parts) != 2:
        return False
    salt = bytes.fromhex(parts[0])
    expected = parts[1].upper()
    actual = hashlib.sha256(salt + password.encode("utf-8")).hexdigest().upper()
    return hmac.compare_digest(expected, actual)


async def get_auth_user(request: Request, db: DbAdapter) -> Optional[dict]:
    token = request.cookies.get(SESSION_COOKIE)
    if not token:
        return None
    rows = await db.execute(
        """SELECT u.id, u.username, u.display_name
           FROM user_sessions s
           INNER JOIN users u ON u.id = s.user_id
           WHERE s.token = ? AND datetime(s.expires_at) > datetime('now')
           LIMIT 1""",
        [token],
    )
    return rows[0] if rows else None


# ==================== DTO MODELS ====================
class SignupDto(BaseModel):
    username: str
    displayName: str
    password: str


class LoginDto(BaseModel):
    username: str
    password: str


class CartItemDto(BaseModel):
    id: str
    title: str
    price: float = 0
    image: Optional[str] = ""


class CreateReviewDto(BaseModel):
    bookSlug: str
    handle: Optional[str] = "@kabanata_reader"
    rating: int = 5
    comment: str
    title: Optional[str] = None
    author: Optional[str] = None
    publisher: Optional[str] = None
    image: Optional[str] = None


class ToggleShelfDto(BaseModel):
    userHandle: Optional[str] = None
    bookSlug: str
    title: Optional[str] = None
    author: Optional[str] = None
    publisher: Optional[str] = None
    image: Optional[str] = None


class CreateBlogPostDto(BaseModel):
    title: str
    body: str
    circle: Optional[str] = "r/PinoyMythology"
    author: Optional[str] = "@kabanata_reader"
    category: Optional[str] = "Community Thread"
    taggedBook: Optional[str] = ""
    isSpoiler: bool = False


class UpvoteDto(BaseModel):
    delta: int = 1


class CreateReplyDto(BaseModel):
    text: str
    author: Optional[str] = "@kabanata_reader"


class CreatePinnedEventDto(BaseModel):
    title: str
    dateLabel: Optional[str] = "Upcoming"
    location: Optional[str] = "Metro Manila"
    host: Optional[str] = "@kabanata_reader"
    notes: Optional[str] = ""


# ==================== 0. AUTHENTICATION ROUTES ====================
@app.post("/api/auth/signup")
async def signup(dto: SignupDto):
    username = dto.username.strip()
    display_name = dto.displayName.strip()
    if not username or not display_name or len(dto.password) < 4:
        raise HTTPException(status_code=400, detail="Valid username, display name, and 4+ char password required.")

    db = await get_db()
    try:
        existing = await db.execute("SELECT id FROM users WHERE LOWER(username) = LOWER(?)", [username])
        if existing:
            raise HTTPException(status_code=409, detail="That username is already taken.")

        await db.execute(
            "INSERT INTO users (username, display_name, password_hash) VALUES (?, ?, ?)",
            [username, display_name, hash_password(dto.password)],
        )
        return {"message": "Account created successfully!"}
    finally:
        await db.close()


@app.post("/api/auth/login")
async def login(dto: LoginDto, response: Response):
    db = await get_db()
    try:
        rows = await db.execute(
            "SELECT id, username, display_name, password_hash FROM users WHERE LOWER(username) = LOWER(?) LIMIT 1",
            [dto.username.strip()],
        )
        if not rows or not verify_password(dto.password, rows[0]["password_hash"]):
            raise HTTPException(status_code=401, detail="Invalid username or password.")

        user = rows[0]
        token = secrets.token_hex(32)
        expires_at = (datetime.now(timezone.utc) + timedelta(days=7)).strftime("%Y-%m-%d %H:%M:%S")
        await db.execute(
            "INSERT INTO user_sessions (token, user_id, expires_at) VALUES (?, ?, ?)",
            [token, user["id"], expires_at],
        )

        response.set_cookie(
            key=SESSION_COOKIE,
            value=token,
            httponly=True,
            samesite="lax",
            secure=bool(os.getenv("VERCEL")),
            path="/",
            max_age=7 * 24 * 3600,
        )
        return {"id": user["id"], "username": user["username"], "displayName": user["display_name"]}
    finally:
        await db.close()


@app.get("/api/auth/me")
async def auth_me(request: Request):
    db = await get_db()
    try:
        user = await get_auth_user(request, db)
        if not user:
            raise HTTPException(status_code=401, detail="Not signed in.")
        return {"id": user["id"], "username": user["username"], "displayName": user["display_name"]}
    finally:
        await db.close()


@app.post("/api/auth/logout")
async def logout(request: Request, response: Response):
    token = request.cookies.get(SESSION_COOKIE)
    if token:
        db = await get_db()
        try:
            await db.execute("DELETE FROM user_sessions WHERE token = ?", [token])
        finally:
            await db.close()
    response.delete_cookie(SESSION_COOKIE, path="/")
    return {"message": "Signed out successfully."}


@app.delete("/api/auth/delete-account")
async def delete_account(request: Request, response: Response):
    db = await get_db()
    try:
        user = await get_auth_user(request, db)
        if not user:
            raise HTTPException(status_code=401, detail="Not signed in.")
        await db.execute("DELETE FROM tbr_shelf WHERE user_handle = ?", [f"@{user['username']}"])
        await db.execute("DELETE FROM user_sessions WHERE user_id = ?", [user["id"]])
        await db.execute("DELETE FROM users WHERE id = ?", [user["id"]])
        response.delete_cookie(SESSION_COOKIE, path="/")
        return {"message": "Account deleted successfully."}
    finally:
        await db.close()


# ==================== 1. OPEN LIBRARY PROXY ====================
@app.get("/api/books/search")
async def search_books(q: str):
    if not q.strip():
        raise HTTPException(status_code=400, detail="Query parameter 'q' is required.")
    url = "https://openlibrary.org/search.json"
    params = {
        "q": q,
        "fields": "key,title,author_name,publisher,language,first_publish_year,cover_i,ratings_average,subject",
        "limit": 20,
    }
    async with httpx.AsyncClient(headers={"User-Agent": "BookProxyApp/1.0 (kabanata-app@example.com)"}) as client:
        res = await client.get(url, params=params, timeout=15.0)
        return res.json()


# ==================== 2. BOOKS & REVIEWS ====================
@app.get("/api/books")
async def get_books():
    db = await get_db()
    try:
        rev_rows = await db.execute("SELECT book_id, reviewer, rating, comment FROM reviews ORDER BY id DESC")
        reviews_by_book = {}
        for r in rev_rows:
            reviews_by_book.setdefault(r["book_id"], []).append(
                {"handle": r["reviewer"], "rating": r["rating"], "comment": r["comment"]}
            )

        book_rows = await db.execute(
            """SELECT b.id, b.title, b.author, b.publisher, b.language, b.format,
                      b.trope, b.rating, b.image, b.fallback_bg, b.synopsis,
                      l.market_type, l.price, l.condition, l.seller
               FROM books b
               LEFT JOIN listings l ON l.book_id = b.id
               ORDER BY b.rowid ASC"""
        )

        seen = set()
        books = []
        for idx, b in enumerate(book_rows, start=1):
            slug = b["id"]
            seen.add(slug)
            books.append(
                {
                    "slug": slug,
                    "title": b["title"],
                    "author": b["author"],
                    "publisher": b["publisher"],
                    "language": b["language"],
                    "format": b["format"],
                    "trope": b["trope"],
                    "rating": b["rating"],
                    "trending": idx,
                    "image": b["image"],
                    "fallbackBg": b["fallback_bg"],
                    "synopsis": b["synopsis"],
                    "marketType": b["market_type"] or "library",
                    "price": b["price"],
                    "condition": b["condition"],
                    "seller": b["seller"] or "Community Archive",
                    "reviews": reviews_by_book.get(slug, []),
                }
            )

        for slug, revs in reviews_by_book.items():
            if slug not in seen:
                books.append({"slug": slug, "reviews": revs})
        return books
    finally:
        await db.close()


@app.post("/api/reviews")
async def create_review(dto: CreateReviewDto):
    db = await get_db()
    try:
        slug = dto.bookSlug.strip()
        handle = (dto.handle or "@kabanata_reader").strip()
        rating = max(1, min(5, dto.rating))
        if dto.title:
            await db.execute(
                """INSERT OR IGNORE INTO books (id, title, author, publisher, language, format, image, fallback_bg)
                   VALUES (?, ?, ?, ?, 'English', 'Novel', ?, 'linear-gradient(145deg, #5E2724, #23120B)')""",
                [slug, dto.title.strip(), dto.author or "Unknown Author", dto.publisher or "Indie Press", dto.image or ""],
            )
        await db.execute(
            "INSERT INTO reviews (book_id, reviewer, rating, comment) VALUES (?, ?, ?, ?)",
            [slug, handle, rating, dto.comment.strip()],
        )
        return {"handle": handle, "rating": rating, "comment": dto.comment.strip()}
    finally:
        await db.close()


# ==================== 3. TBR SHELF ====================
@app.get("/api/shelf")
async def get_shelf(request: Request, handle: Optional[str] = None):
    db = await get_db()
    try:
        user = await get_auth_user(request, db)
        if not user and not handle:
            return []
        user_handle = handle.strip() if handle else f"@{user['username']}"
        rows = await db.execute(
            "SELECT book_id FROM tbr_shelf WHERE user_handle = ? ORDER BY id ASC",
            [user_handle],
        )
        return [{"book": {"slug": r["book_id"]}} for r in rows]
    finally:
        await db.close()


@app.post("/api/shelf/toggle")
async def toggle_shelf(dto: ToggleShelfDto, request: Request):
    db = await get_db()
    try:
        user = await get_auth_user(request, db)
        user_handle = (dto.userHandle or (f"@{user['username']}" if user else "@kabanata_reader")).strip()
        slug = dto.bookSlug.strip()

        if dto.title:
            await db.execute(
                """INSERT OR IGNORE INTO books (id, title, author, publisher, language, format, image, fallback_bg)
                   VALUES (?, ?, ?, ?, 'English', 'Novel', ?, 'linear-gradient(145deg, #5E2724, #23120B)')""",
                [slug, dto.title.strip(), dto.author or "Unknown Author", dto.publisher or "Indie Press", dto.image or ""],
            )

        existing = await db.execute(
            "SELECT id FROM tbr_shelf WHERE user_handle = ? AND book_id = ?",
            [user_handle, slug],
        )
        if existing:
            await db.execute("DELETE FROM tbr_shelf WHERE user_handle = ? AND book_id = ?", [user_handle, slug])
            saved = False
        else:
            await db.execute(
                "INSERT INTO tbr_shelf (user_id, user_handle, book_id) VALUES (?, ?, ?)",
                [user["id"] if user else 1, user_handle, slug],
            )
            saved = True

        count_rows = await db.execute("SELECT COUNT(1) AS cnt FROM tbr_shelf WHERE user_handle = ?", [user_handle])
        return {"saved": saved, "count": count_rows[0]["cnt"]}
    finally:
        await db.close()


# ==================== 4. SHOPPING CART ====================
@app.get("/api/cart")
async def get_cart():
    db = await get_db()
    try:
        rows = await db.execute("SELECT BookId, Title, Price, Image FROM CartItems ORDER BY Id ASC")
        return [{"id": r["BookId"], "title": r["Title"], "price": r["Price"], "image": r["Image"]} for r in rows]
    finally:
        await db.close()


@app.post("/api/cart")
async def add_cart(item: CartItemDto):
    db = await get_db()
    try:
        await db.execute(
            """INSERT INTO CartItems (BookId, Title, Price, Image)
               VALUES (?, ?, ?, ?)
               ON CONFLICT(BookId) DO UPDATE SET Title = excluded.Title, Price = excluded.Price, Image = excluded.Image""",
            [item.id, item.title, item.price, item.image or ""],
        )
        return item
    finally:
        await db.close()


@app.delete("/api/cart/{book_id}")
async def delete_cart(book_id: str):
    db = await get_db()
    try:
        await db.execute("DELETE FROM CartItems WHERE BookId = ?", [book_id])
        return Response(status_code=204)
    finally:
        await db.close()


# ==================== 5. BLOGS & READING CIRCLES ====================
@app.get("/api/blogs")
async def get_blogs():
    db = await get_db()
    try:
        rep_rows = await db.execute("SELECT id, post_id, author, time_ago, text FROM blog_replies ORDER BY rowid ASC")
        replies_map = {}
        for r in rep_rows:
            replies_map.setdefault(r["post_id"], []).append(
                {"id": r["id"], "author": r["author"], "timeAgo": r["time_ago"], "text": r["text"]}
            )

        post_rows = await db.execute(
            """SELECT id, circle, author, time_ago, category, title, body, tagged_book, is_spoiler, upvotes
               FROM blog_posts ORDER BY rowid DESC"""
        )
        return [
            {
                "id": p["id"],
                "circle": p["circle"],
                "author": p["author"],
                "timeAgo": p["time_ago"],
                "category": p["category"],
                "title": p["title"],
                "body": p["body"],
                "taggedBook": p["tagged_book"],
                "isSpoiler": bool(p["is_spoiler"]),
                "upvotes": p["upvotes"],
                "replies": replies_map.get(p["id"], []),
            }
            for p in post_rows
        ]
    finally:
        await db.close()


@app.post("/api/blogs", status_code=201)
async def create_blog(dto: CreateBlogPostDto):
    db = await get_db()
    try:
        circle = (dto.circle or "r/PinoyMythology").strip()
        if not circle.startswith("r/"):
            circle = f"r/{circle}"
        post_id = f"post-{secrets.token_hex(4)}"
        is_spoiler = dto.isSpoiler or ("[spoiler]" in dto.title.lower())
        author = (dto.author or "@kabanata_reader").strip()

        await db.execute(
            """INSERT INTO blog_posts (id, circle, author, time_ago, category, title, body, tagged_book, is_spoiler, upvotes)
               VALUES (?, ?, ?, 'Just now', ?, ?, ?, ?, ?, 1)""",
            [post_id, circle, author, dto.category or "Community Thread", dto.title.strip(), dto.body.strip(), dto.taggedBook or "", 1 if is_spoiler else 0],
        )
        return {
            "id": post_id,
            "circle": circle,
            "author": author,
            "timeAgo": "Just now",
            "category": dto.category or "Community Thread",
            "title": dto.title.strip(),
            "body": dto.body.strip(),
            "taggedBook": dto.taggedBook or "",
            "isSpoiler": is_spoiler,
            "upvotes": 1,
            "replies": [],
        }
    finally:
        await db.close()


@app.post("/api/blogs/{post_id}/upvote")
async def upvote_blog(post_id: str, dto: Optional[UpvoteDto] = None):
    delta = dto.delta if dto else 1
    db = await get_db()
    try:
        await db.execute("UPDATE blog_posts SET upvotes = MAX(0, upvotes + ?) WHERE id = ?", [delta, post_id])
        rows = await db.execute("SELECT upvotes FROM blog_posts WHERE id = ?", [post_id])
        if not rows:
            raise HTTPException(status_code=404, detail="Post not found")
        return {"id": post_id, "upvotes": rows[0]["upvotes"]}
    finally:
        await db.close()


@app.post("/api/blogs/{post_id}/replies")
async def reply_blog(post_id: str, dto: CreateReplyDto):
    db = await get_db()
    try:
        rep_id = f"rep-{secrets.token_hex(4)}"
        author = (dto.author or "@kabanata_reader").strip()
        await db.execute(
            "INSERT INTO blog_replies (id, post_id, author, time_ago, text) VALUES (?, ?, ?, 'Just now', ?)",
            [rep_id, post_id, author, dto.text.strip()],
        )
        return {"id": rep_id, "author": author, "timeAgo": "Just now", "text": dto.text.strip()}
    finally:
        await db.close()


# ==================== 6. EVENTS CORKBOARD ====================
@app.get("/api/events")
async def get_events():
    db = await get_db()
    try:
        rows = await db.execute(
            "SELECT id, title, date_label, location, host, notes, rsvp_count FROM pinned_events ORDER BY rowid DESC"
        )
        return [
            {
                "id": e["id"],
                "title": e["title"],
                "dateLabel": e["date_label"],
                "location": e["location"],
                "host": e["host"],
                "notes": e["notes"],
                "rsvpCount": e["rsvp_count"],
            }
            for e in rows
        ]
    finally:
        await db.close()


@app.post("/api/events", status_code=201)
async def create_event(dto: CreatePinnedEventDto):
    db = await get_db()
    try:
        ev_id = f"ev-{secrets.token_hex(4)}"
        host = (dto.host or "@kabanata_reader").strip()
        await db.execute(
            """INSERT INTO pinned_events (id, title, date_label, location, host, notes, rsvp_count)
               VALUES (?, ?, ?, ?, ?, ?, 1)""",
            [ev_id, dto.title.strip(), dto.dateLabel or "Upcoming", dto.location or "Metro Manila", host, dto.notes or ""],
        )
        return {
            "id": ev_id,
            "title": dto.title.strip(),
            "dateLabel": dto.dateLabel or "Upcoming",
            "location": dto.location or "Metro Manila",
            "host": host,
            "notes": dto.notes or "",
            "rsvpCount": 1,
        }
    finally:
        await db.close()
