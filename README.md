# 📖 Kabanata — Read, Connect and Discover

**Kabanata** is a Filipino literary discovery, community, and book marketplace platform built by BSCS 3-1 (Group 5, Polytechnic University of the Philippines) to celebrate Philippine literature, independent komiks, and local reading circles.

---

## 📁 Project Structure

```text
Kabanata/
├── api/
│   └── index.py            # FastAPI serverless backend for Vercel + Turso (cloud SQLite)
├── Frontend/
│   ├── index.html          # Home page, Author of the Day, Upcoming Releases & Behind the Shelf
│   ├── explore.html        # Explore & Shop catalog, Open Library search & sidebar filters
│   ├── events.html         # Literary Gatherings corkboard, event pinning & RSVPs
│   ├── blogs.html          # Reading Circles, nested discussion threads & personal reader blog
│   ├── checkout.html       # Library-card checkout slip & order summary
│   ├── style.css           # Cherry Velvet literary theme, responsive grids, popovers & modals
│   ├── js/
│   │   ├── shared.js       # Auth session, backend sync, TBR/Cart drawer, modals & notifications
│   │   ├── home.js         # Trending marquee, Pinoy Lit showcase & trivia flashcards
│   │   ├── explore.js      # Catalog filtering, sorting & Open Library search integration
│   │   ├── events.js       # Event corkboard rendering, pinning & check-in state
│   │   ├── blogs.js        # Reading circle threads, replies, upvotes & spoiler toggles
│   │   └── team.js         # Turn.js interactive "Behind the Shelf" flipbook for Group 5
│   └── assets/             # Book covers, brand lockup, author portraits & event graphics
├── BookProxyApi/           # Local ASP.NET Core Web API + SQLite backend (port 5109)
│   └── src/
│       └── Program.cs      # Minimal API endpoints, session cookies & SQLite schema initialization
├── requirements.txt        # Python dependencies for Vercel serverless deployment
├── vercel.json             # Vercel static outputDirectory & /api/* rewrite configuration
├── .gitignore              # Excludes local kabanata.db, bin/, obj/, and IDE build artifacts
└── README.md               # Project documentation, features & local/cloud setup guide
```

---

## ✅ Key Features

### 1. Multi-Page Architecture, Auth & Full-Stack Persistence

* **Multi-Page Web App:** Dedicated pages for **Home** (`index.html`), **Explore & Shop** (`explore.html`), **Events** (`events.html`), **Blogs & Reading Circles** (`blogs.html`), and **Checkout** (`checkout.html`), unified by a persistent Cherry Velvet header and footer.
* **Account Authentication & Session Management:** Full Sign Up, Log In, Sign Out, and Delete Account flows backed by salted SHA-256 password hashing and `HttpOnly` session cookies (`kabanata_session`), plus a dynamic reader profile dropdown and personal blog shortcut.
* **Persistent TBR Shelf & Shopping Cart:** Slide-out drawer tracking To-Be-Read (TBR) books and Shopping Cart items with live header counter updates, automatic PHP subtotal calculation, SQLite persistence (`tbr_shelf` & `CartItems`), and `localStorage` fallback.
* **Unified Activity Notification Bell:** Interactive navbar notification popover (`🔔`) tracking TBR saves, cart additions, published reviews, swap proposals, event RSVPs, and reading circle posts across all pages.

### 2. Home Page (`Frontend/index.html`)

* **Hero Banner & Quick CTAs:** Full-width introduction linking directly to the catalog and trending titles.
* **Infinite Trending Marquee:** Seamlessly looping horizontal carousel with local cover asset fallbacks.
* **Glide-In Hover Popovers:** Viewport-aware floating preview cards displaying publisher tags, fractional star ratings, clean synopses, reader snippets, and quick TBR/Buy/Swap actions.
* **3-Column Community & Editorial Spotlight:**
  * **Author of the Day (Lualhati Bautista):** Framed editorial portrait, metadata chips, *Dekada '70* quote card, Wikipedia biography link, catalog filter link, and interactive `2:3` cover cards.
  * **Reading Community Feed:** Live-synced preview of active reading circle discussions linking into `blogs.html`.
  * **Upcoming Releases:** Vertical `2:3` cover showcase featuring Danton Remoto's *Landscapes of Feeling*, Julie Soto's *Vine of Hearts*, and Brandon Sanderson's *The Fires of December* with automated countdown badges.
* **Pinoy Lit Showcase & Trivia Flashcard:** Theme-filterable showcase (`All`, `Folklore & Myth`, `Contemporary & Art`, `Speculative & Sci-Fi`, `Tagalog & Social Realism`, `Komiks & Indie`, `Mystery/Horror`) paired with a cycling *Did You Know?* Philippine literature trivia box.
* **Behind the Shelf (`#view-team`) & Legal/Support Views:** Interactive Turn.js flipbook profiling the 5 student authors of Group 5, plus dedicated Help & FAQ and Philippine Data Privacy Act (R.A. 10173) views.

### 3. Explore & Shop (`Frontend/explore.html`), Events (`events.html`) & Blogs (`blogs.html`)

* **Catalog Search, Filters & Book Detail Modal:** Live Open Library API search proxied through the backend alongside curated Filipiniana titles, sidebar filters (Marketplace Listing, Publishers, Language, Format), sorting, cover carousels, and SQLite-persisted star reviews.
* **Literary Gatherings Corkboard (`events.html`):** Interactive event pinning, location/date details, and RSVP check-ins persisted in SQLite (`pinned_events`).
* **Reading Circles & Personal Blog (`blogs.html`):** Community discussion threads with circle tags, spoiler shields, upvotes, nested replies (`blog_posts` & `blog_replies`), and a customizable personal reader blog view.

### 4. Dual Backend Support (Local C# API & Vercel + Turso Cloud)

* **Local Development (`BookProxyApi/src/Program.cs`):** ASP.NET Core Minimal API serving both the static `Frontend/` files and `/api/*` endpoints backed by local SQLite (`kabanata.db`) on `http://localhost:5109`.
* **Cloud Deployment (`api/index.py` + `vercel.json`):** Python FastAPI serverless backend mirroring all `/api/*` routes and connecting to **Turso** (cloud SQLite) for zero-cold-start Vercel hosting.

---

## 🚀 How to Run Locally

1. **Clone this repository:**

   ```bash
   git clone https://github.com/derpis404/Kabanata.git
   ```
2. **Start the ASP.NET Core Backend (`BookProxyApi/src`):**

   ```bash
   cd BookProxyApi/src
   dotnet run
   ```
   * The server starts at **`http://localhost:5109`**, automatically initializes `kabanata.db`, and serves `Frontend/` directly.
3. **Open the App in Your Browser:**
   * Visit **`http://localhost:5109/index.html`** (recommended so auth session cookies work on the same origin) or open `Frontend/index.html` with VS Code Live Server.

---

## ☁️ Deploying to Vercel with Turso

1. Create a SQLite database in [Turso](https://turso.tech) and copy your **`TURSO_DATABASE_URL`** (`libsql://...`) and **`TURSO_AUTH_TOKEN`**.
2. Import this GitHub repository into [Vercel](https://vercel.com/new) with **Root Directory** set to `./`.
3. Add `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` under **Project Settings → Environment Variables** and deploy.