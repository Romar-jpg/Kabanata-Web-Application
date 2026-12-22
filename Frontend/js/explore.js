/* ==========================================================================
   KABANATA EXPLORE & SHOP SCRIPT (Frontend/js/explore.js)
   Covers: Search, Marketplace Filters, Active Filter Chips, & Catalog API
   ========================================================================== */

let activeQuickTag = "All";
let exploreSearchTimer;

const tagSearchQueries = {
  "Mythology": "Philippine mythology folklore",
  "Horror": "Philippine horror ghost stories",
  "Komiks": "Filipino comics graphic novel",
  "Non-Fiction": "Philippines history essays journalism",
  "Historical": "Philippine historical fiction",
  "Romance": "Filipino romance contemporary novel",
  "Poetry": "Philippine poetry anthology"
};

async function setQuickTag(tag, btn) {
  activeQuickTag = tag;
  document.querySelectorAll(".pill").forEach(p => p.classList.remove("active"));
  if (btn) btn.classList.add("active");

  if (tag === "All") {
    const searchEl = document.getElementById("searchInput");
    if (searchEl) searchEl.value = "";
    filterBooks();
    return;
  }

  const apiQuery = tagSearchQueries[tag] || `${tag} Philippines`;
  await fetchBooksFromAPI(apiQuery);
}

function getCheckedValues(selector) {
  return Array.from(document.querySelectorAll(selector + ":checked")).map(cb => cb.value);
}

function getBookPriceTier(book) {
  if (book.marketType !== "sale" || !book.price) return "free";
  if (book.price < 300) return "under300";
  if (book.price <= 500) return "300to500";
  return "above500";
}

function handleExploreSearch(searchNow = false) {
  const input = document.getElementById("searchInput");
  if (!input) return;
  const query = input.value.trim();

  activeQuickTag = "All";
  document.querySelectorAll(".pill").forEach(p => p.classList.remove("active"));
  document.querySelector('.pill[onclick*="All"]')?.classList.add("active");

  clearTimeout(exploreSearchTimer);

  if (!query) {
    searchedBooks = [];
    filterBooks();
    return;
  }

  filterBooks();

  if (searchNow) {
    fetchBooksFromAPI(query);
    return;
  }

  exploreSearchTimer = setTimeout(() => {
    fetchBooksFromAPI(query);
  }, 500);
}

function filterBooks() {
  const searchEl = document.getElementById("searchInput");
  const sortEl = document.getElementById("sortSelect");
  if (!searchEl || !sortEl) return;

  const query = searchEl.value.toLowerCase();
  const markets = [
    ...getCheckedValues(".market-filter"),
    ...getCheckedValues('.filter-cb[data-filter="marketType"]')
  ];
  const pubs = [
    ...getCheckedValues(".pub-filter"),
    ...getCheckedValues('.filter-cb[data-filter="publisher"]')
  ];
  const langs = [
    ...getCheckedValues(".lang-filter"),
    ...getCheckedValues('.filter-cb[data-filter="language"]')
  ];
  const fmts = [
    ...getCheckedValues(".fmt-filter"),
    ...getCheckedValues('.filter-cb[data-filter="format"]')
  ];
  const priceTiers = [
    ...getCheckedValues(".price-filter"),
    ...getCheckedValues('.filter-cb[data-filter="priceTier"]')
  ];
  const conditions = [
    ...getCheckedValues(".condition-filter"),
    ...getCheckedValues('.filter-cb[data-filter="condition"]')
  ];
  const minRating = Number(document.querySelector('input[name="minRating"]:checked')?.value || 0);
  const sort = sortEl.value;

  let filtered = [...booksData, ...searchedBooks].filter(b => {
    const matchesQuery =
      String(b.title || "").toLowerCase().includes(query) ||
      String(b.author || "").toLowerCase().includes(query) ||
      String(b.publisher || "").toLowerCase().includes(query) ||
      String(b.trope || "").toLowerCase().includes(query);

    const matchesMarket = markets.length === 0 || markets.includes(b.marketType);
    const matchesPub = pubs.length === 0 || pubs.includes(b.publisher);
    const matchesLang = langs.length === 0 || langs.includes(b.language);
    const matchesFmt = fmts.length === 0 || fmts.includes(b.format);
    const matchesPrice = priceTiers.length === 0 || priceTiers.includes(getBookPriceTier(b));

    const bookCond = b.condition || (b.marketType === "sale" ? "Brand New" : "Pre-Loved");
    const matchesCondition =
      conditions.length === 0 ||
      conditions.some(c => bookCond.toLowerCase().includes(c.toLowerCase()));

    const matchesRating = (Number(b.rating) || 0) >= minRating;
    const matchesTag =
      activeQuickTag === "All" ||
      b.trope === activeQuickTag ||
      b.format === activeQuickTag ||
      b.matchedQuickTag === activeQuickTag;

    return (
      matchesQuery &&
      matchesMarket &&
      matchesPub &&
      matchesLang &&
      matchesFmt &&
      matchesPrice &&
      matchesCondition &&
      matchesRating &&
      matchesTag
    );
  });

  if (sort === "rating") filtered.sort((a, b) => b.rating - a.rating);
  else if (sort === "title") filtered.sort((a, b) => a.title.localeCompare(b.title));
  else if (sort === "price-low") filtered.sort((a, b) => (a.price || 9999) - (b.price || 9999));
  else filtered.sort((a, b) => a.trending - b.trending);

  renderActiveFilterChips({ markets, pubs, langs, fmts, priceTiers, conditions, minRating });
  renderExploreGrid(filtered);
}

function renderActiveFilterChips({ markets, pubs, langs, fmts, priceTiers, conditions, minRating }) {
  const container = document.getElementById("activeFilterChips");
  if (!container) return;

  const priceLabels = {
    under300: "Under ₱300",
    "300to500": "₱300 – ₱500",
    above500: "Above ₱500",
    free: "Swap / Digital Only"
  };

  const labels = [
    ...markets,
    ...pubs,
    ...langs,
    ...fmts,
    ...priceTiers.map(p => priceLabels[p] || p),
    ...conditions,
    ...(minRating > 0 ? [`${minRating}★ & up`] : [])
  ];

  container.innerHTML = labels
    .map(label => `<span class="filter-chip">${label}</span>`)
    .join("");
}

function renderExploreGrid(list) {
  const grid = document.getElementById("bookGrid");
  const countEl = document.getElementById("bookCount");
  if (!grid || !countEl) return;

  countEl.textContent = `Showing ${list.length} book${list.length === 1 ? "" : "s"}`;

  grid.innerHTML = list.map(b => {
    const isAdded = tbrSet.has(b.id);
    let marketBadge = "";
    let priceLine = "";
    let primaryBtn = "";

    if (b.marketType === "sale") {
      marketBadge = `<span class="market-badge sale">For Sale</span>`;
      priceLine = `<div class="price-tag">₱ ${b.price}.00</div>`;
      primaryBtn = `<button class="shop-action-btn" onclick="addToCart('${b.id}')">Add to Cart</button>`;
    } else if (b.marketType === "swap") {
      marketBadge = `<span class="market-badge swap">Open for Swap</span>`;
      priceLine = `<div class="swap-tag">🔄 ${b.condition}</div>`;
      primaryBtn = `<button class="shop-action-btn swap" onclick="showToast('Swap proposal sent to ${b.seller}!')">Propose Swap</button>`;
    } else {
      marketBadge = `<span class="market-badge library">Library Archive</span>`;
      priceLine = `<div class="library-tag">Digital TBR Tracking</div>`;
    }

    return `
      <article class="book-card" onclick="openBookModal('${b.id}')" onmouseenter="showBookPopover(event, '${b.id}')" onmouseleave="scheduleHidePopover()">
        <div class="book-cover" style="background: ${b.fallbackBg}">
          <div class="cover-top-row">
            <span class="cover-tag">${b.publisher}</span>
            ${marketBadge}
          </div>
          ${b.image ? `<img src="${b.image}" alt="${b.title}" class="grid-cover-img" onerror="this.style.display='none'">` : ''}
          <div class="cover-title-art">${b.title}</div>
          <span style="font-size:0.75rem; opacity:0.88; position:relative; z-index:2;">${b.author}</span>
        </div>
        ${priceLine}
        <div class="stars">${renderStarRating(b.rating)} <span style="color:var(--text-muted); font-size:0.78rem;">(${b.rating})</span></div>
        <div class="book-title">${b.title}</div>
        <div class="book-author">by ${b.author}</div>
        <div class="book-meta">
          <span class="meta-chip">${b.language}</span>
          <span class="meta-chip">${b.format}</span>
        </div>
        <div class="card-btn-row" onclick="event.stopPropagation()">
          ${primaryBtn}
          <button class="tbr-btn ${isAdded ? 'added' : ''}" onclick="toggleTBR('${b.id}')">
            ${isAdded ? '✓ On TBR' : '+ TBR'}
          </button>
        </div>
      </article>
    `;
  }).join("");
}

function resetFilters() {
  document.querySelectorAll('.filter-sidebar input[type="checkbox"], .filter-cb').forEach(cb => {
    cb.checked = false;
  });
  const defaultRatingRadio = document.querySelector('input[name="minRating"][value="0"]');
  if (defaultRatingRadio) defaultRatingRadio.checked = true;

  const searchEl = document.getElementById("searchInput");
  if (searchEl) searchEl.value = "";
  searchedBooks = [];
  activeQuickTag = "All";
  document.querySelectorAll(".pill").forEach((p, idx) => p.classList.toggle("active", idx === 0));
  filterBooks();
}

const resetAllExploreFilters = resetFilters;

const fallbackGradients = [
  "linear-gradient(145deg, #2C3E50, #5E2724)",
  "linear-gradient(145deg, #5E2724, #23120B)",
  "linear-gradient(145deg, #4E5438, #23120B)",
  "linear-gradient(145deg, #8C583A, #23120B)"
];

function mapOpenLibraryDocs(docs) {
  return (docs || []).map((doc, index) => {
    const cleanId = (doc.key || `book_${index}`).replace("/works/", "ol_");
    const mappedLang = doc.language?.[0] === "tgl" ? "Tagalog" : "English";
    const marketModes = ["sale", "swap", "library"];
    const marketType = marketModes[index % 3];

    const coverUrl = doc.cover_i
      ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`
      : "";

    const parsedRating = doc.ratings_average
      ? Number(Number(doc.ratings_average).toFixed(1))
      : 4.7;

    const title = doc.title || "Untitled Work";
    const author = Array.isArray(doc.author_name) && doc.author_name.length > 0
      ? doc.author_name.slice(0, 2).join(", ")
      : "Unknown Author";
    const matchedTag = activeQuickTag === "All" ? "" : activeQuickTag;

    return {
      id: cleanId,
      workKey: doc.key,
      title,
      author,
      publisher: Array.isArray(doc.publisher) && doc.publisher.length > 0
        ? doc.publisher[0]
        : "Indie Press",
      language: mappedLang,
      format: "Novel",
      trope: "All",
      matchedQuickTag: matchedTag,
      rating: parsedRating,
      trending: booksData.length + index + 1,
      marketType,
      price: marketType === "sale" ? 350 + index * 35 : undefined,
      condition: marketType === "swap" ? "Pre-Loved (Good)" : undefined,
      seller: marketType === "sale" ? "Partner Bookstore" : "@kabanata_reader",
      gallery: coverUrl ? [coverUrl] : [],
      image: coverUrl,
      fallbackBg: fallbackGradients[index % fallbackGradients.length],
      synopsis: "Loading full synopsis...",
      reviews: generateLivelyReviews(title, author, parsedRating, matchedTag)
    };
  });
}

async function fetchBooksFromAPI(searchTerm) {
  try {
    const url = `${API_BASE_URL}/books/search?q=${encodeURIComponent(searchTerm)}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error("Backend request failed");

    const data = await response.json();
    const apiBooks = mapOpenLibraryDocs(data.docs || []);
    apiBooks.forEach(applySavedReviews);

    searchedBooks = apiBooks;
    appendDynamicTags(data.docs || []);
    filterBooks();
  } catch (error) {
    console.error("Backend API error:", error);
    await fetchFromOpenLibraryFallback(searchTerm);
  }
}

function appendDynamicTags(docs) {
  const pillContainer = document.querySelector(".quick-pills");
  if (!pillContainer) return;

  const discoveredSubjects = new Set();
  docs.forEach(doc => {
    const subjects = doc.subject || [];
    subjects.slice(0, 3).forEach(rawSubject => {
      const cleanTag = rawSubject.split("/")[0].trim();
      if (cleanTag && cleanTag.length <= 22) {
        discoveredSubjects.add(cleanTag);
      }
    });
  });

  discoveredSubjects.forEach(tag => {
    const alreadyExists = Array.from(pillContainer.querySelectorAll(".pill"))
      .some(p => p.textContent.trim().toLowerCase() === tag.toLowerCase());

    if (!alreadyExists && pillContainer.querySelectorAll(".pill").length < 20) {
      const newPill = document.createElement("button");
      newPill.className = "pill";
      newPill.textContent = tag;
      newPill.onclick = function () {
        setQuickTag(tag, this);
      };
      pillContainer.appendChild(newPill);
    }
  });
}

async function fetchFromOpenLibraryFallback(searchTerm) {
  try {
    const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(searchTerm)}&limit=12&fields=key,title,author_name,publisher,language,cover_i,ratings_average,subject`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Open Library HTTP ${response.status}`);

    const data = await response.json();
    const apiBooks = mapOpenLibraryDocs(data.docs || []);
    apiBooks.forEach(applySavedReviews);

    searchedBooks = apiBooks;
    appendDynamicTags(data.docs || []);
    filterBooks();
  } catch (fallbackErr) {
    console.error("Open Library fallback failed:", fallbackErr);
    filterBooks();
  }
}

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".filter-cb, .filter-radio").forEach(el => {
    el.addEventListener("change", filterBooks);
  });

  const params = new URLSearchParams(window.location.search);
  const presetQuery = params.get("author") || params.get("q");
  const searchInput = document.getElementById("searchInput");
  if (presetQuery && searchInput) {
    searchInput.value = presetQuery;
    handleExploreSearch(true);
  } else {
    filterBooks();
  }
});
