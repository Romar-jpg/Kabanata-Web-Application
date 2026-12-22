/* ==========================================================================
   KABANATA EVENTS CORKBOARD SCRIPT (Frontend/js/events.js)
   Covers: Corkboard Events, Calendar Widget, Red Yarn SVG, Live Floor Feed,
           & Polaroid Memory Gallery
   ========================================================================== */

const EVENTS_STORAGE_KEY = "kabanata_events_board_v7";

const POLAROIDS_PER_CORKBOARD = 6;
let currentCorkboardEventId = null;
let currentCorkboardPage = 0;

const INLINE_MODAL_POLAROIDS_PER_PAGE = 2;
let inlineCorkboardEventId = null;
let inlineCorkboardPage = 0;

let pendingNewEventPhotos = [];
let pendingBookConfirmAction = null;
let pendingNewEventBgImageUrl = null;
let pendingNewEventBgTheme = "dark";
let editingEventId = null;
let pendingLiveFloorPhotos = [];

function compressImageFileToDataUrl(file, maxDim = 900, quality = 0.82) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = () => resolve(reader.result);
      img.src = reader.result;
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

function isHexColorDark(hex) {
  const clean = String(hex || "").replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.52;
}

function hexToRgba(hex, alpha = 0.78) {
  const clean = String(hex || "").replace("#", "");
  if (clean.length !== 6) return `rgba(35, 18, 11, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const CUSTOM_THEMES_STORAGE_KEY = "kabanata_custom_polaroid_themes_v1";
let customPolaroidThemes = [];

const BUILTIN_LIVE_CATEGORIES = [
  "Booth Stock",
  "Author Signing",
  "Crowd & Queue",
  "Meetup Spot"
];
const CUSTOM_LIVE_CATEGORIES_STORAGE_KEY = "kabanata_custom_live_categories_v1";
let customLiveCategories = [];

function getAllLiveCategories(ev = null) {
  const seen = new Set();
  const ordered = [];

  const addUnique = (raw) => {
    const clean = String(raw || "").trim().replace(/\s+/g, " ");
    if (!clean) return;
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    ordered.push(clean);
  };

  BUILTIN_LIVE_CATEGORIES.forEach(addUnique);
  customLiveCategories.forEach(addUnique);
  if (ev && Array.isArray(ev.floorUpdates)) {
    ev.floorUpdates.forEach((u) => addUnique(u.tag));
  }

  return ordered;
}

function loadCustomLiveCategories() {
  const saved = loadStoredData(CUSTOM_LIVE_CATEGORIES_STORAGE_KEY, []);
  customLiveCategories = Array.isArray(saved)
    ? saved.map((c) => String(c || "").trim()).filter(Boolean)
    : [];
  renderLiveUpdateCategoryOptions();
}

function ensureCustomLiveCategoryBox(selectEl) {
  let box = document.getElementById("customLiveCategoryBox");
  if (box || !selectEl) return box;

  box = document.createElement("div");
  box.id = "customLiveCategoryBox";
  box.className = "custom-live-category-box";
  box.style.display = "none";
  box.innerHTML = `
    <input
      type="text"
      id="customLiveCategoryInput"
      class="paper-input"
      maxlength="32"
      placeholder="New category (e.g., Freebies, Panel Q&A)..."
      aria-label="Custom update category name"
    />
  `;

  selectEl.insertAdjacentElement("afterend", box);
  return box;
}

function renderLiveUpdateCategoryOptions(selectedValue = null) {
  const select = document.getElementById("liveUpdateTagSelect");
  if (!select) return;

  ensureCustomLiveCategoryBox(select);

  if (!select.dataset.customCategoryBound) {
    select.dataset.customCategoryBound = "true";
    select.addEventListener("change", () => {
      handleLiveUpdateCategoryChange(select.value);
    });
  }

  const allCategories = getAllLiveCategories();
  const prevVal = selectedValue || select.value || BUILTIN_LIVE_CATEGORIES[0];

  const optionsHtml = allCategories
    .map(
      (cat) =>
        `<option value="${escapeEventHtml(cat)}">${escapeEventHtml(cat)}</option>`
    )
    .join("");

  select.innerHTML = `${optionsHtml}<option value="__custom__">Add Custom Category...</option>`;

  if (prevVal === "__custom__" || allCategories.includes(prevVal)) {
    select.value = prevVal;
  } else {
    select.value = BUILTIN_LIVE_CATEGORIES[0];
  }

  handleLiveUpdateCategoryChange(select.value);
}

function handleLiveUpdateCategoryChange(value) {
  const select = document.getElementById("liveUpdateTagSelect");
  const box = ensureCustomLiveCategoryBox(select);
  const input = document.getElementById("customLiveCategoryInput");
  if (!box) return;

  const isCustom = value === "__custom__";
  box.style.display = isCustom ? "block" : "none";
  if (isCustom && input) {
    input.focus();
  }
}

function renderLiveFloorTagPills(ev) {
  const pillContainer = document.querySelector(
    "#liveFloorModalBackdrop .live-tag-pill"
  )?.parentElement;
  if (!pillContainer) return;

  const categories = getAllLiveCategories(ev);
  if (
    activeLiveTagFilter !== "All" &&
    !categories.includes(activeLiveTagFilter)
  ) {
    activeLiveTagFilter = "All";
  }

  const allTags = ["All", ...categories];
  pillContainer.innerHTML = allTags
    .map((tag) => {
      const isActive = activeLiveTagFilter === tag;
      const label = tag === "All" ? "All Updates" : tag;
      return `
        <button
          type="button"
          class="live-tag-pill ${isActive ? "active" : ""}"
          data-tag="${escapeEventHtml(tag)}"
          aria-pressed="${String(isActive)}"
        >${escapeEventHtml(label)}</button>
      `;
    })
    .join("");

  pillContainer.querySelectorAll(".live-tag-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      setLiveTagFilter(btn.dataset.tag || "All", btn);
    });
  });
}


const DEFAULT_EVENTS = [
  {
    id: "evt-mibf-archive-2026",
    title: "Manila International Book Fair (MIBF) 2026",
    category: "Book Fairs",
    status: "archive",
    isoDate: "2026-09-14",
    displayDate: "Sept 9-13, 2026",
    venue: "SMX Convention Center, Pasay",
    meetupPoint: "Hall 2 Anvil & Adarna Pavilion",
    baseAttendees: 42,
    style: "archive",
    tilt: "neg",
    pinColor: "brass",
    themePoster: "assets/mibf_poster.jpeg",
    notes: [
      {
        handle: "@romskii",
        tag: "Archive Host",
        text: "Over 40 Kabanata readers showed up for our group haul photo!"
      }
    ],
    polaroids: [
      {
        id: "pol-mibf-1",
        image: "assets/mibf_haul.jpeg",
        theme: "mibf-haul",
        caption: "Look what I got from MIBF! Sobrang Sulit!",
        handle: "@jasmine.reads",
        dateStamp: "Sept 14, 2026",
        pinStyle: "red",
        reactions: { heart: 18, sparkle: 9, book: 14 }
      },
      {
        id: "pol-mibf-2",
        image: "assets/ticket.jpg",
        theme: "ticket-secured",
        caption: "Ticket secured from Fully Booked! Now counting down the days till MIBF!",
        handle: "@aaron_is_lit",
        dateStamp: "Aug 7, 2026",
        pinStyle: "washi",
        reactions: { heart: 24, sparkle: 12, book: 11 }
      },
      {
        id: "pol-mibf-3",
        image: "assets/crowd.jpg",
        theme: "event-crowd",
        caption: "OMGG! Buong Pilipinas nasa MIBF HAHAHA",
        handle: "@cyrus_pages",
        dateStamp: "Sept 9, 2026",
        pinStyle: "brass",
        reactions: { heart: 15, sparkle: 7, book: 8 }
      },
      {
        id: "pol-mibf-4",
        theme: "group-pic",
        image: "assets/friends.jpg",
        caption: "#NakaabotPaSaBigSale! See you next year, MIBF!",
        handle: "@armie.ink",
        dateStamp: "Sept 13, 2026",
        pinStyle: "red",
        reactions: { heart: 19, sparkle: 11, book: 10 }
      },
      {
        id: "pol-mibf-5",
        theme: "book-haul",
        image: "assets/book-haul.jpg",
        caption: "Ayun nakadali ng malala! #BookHaul",
        handle: "@romskii_rules",
        dateStamp: "Sept 14, 2026",
        pinStyle: "brass",
        reactions: { heart: 27, sparkle: 19, book: 2 }
      },
      {
        id: "pol-mibf-6",
        theme: "author-signing",
        image: "assets/mibf_author_signing.jpg",
        caption: "Book signed by Sir Ambeth Ocampo",
        handle: "@edwin_0912",
        dateStamp: "Sept 11, 2026",
        pinStyle: "washi",
        reactions: { heart: 17, sparkle: 39, book: 2 }
      },
      {
        id: "pol-mibf-7",
        theme: "event-crowd",
        image: "assets/mibf_crowd.jpg",
        caption: "Andaming tao goshhh",
        handle: "@little_reader",
        dateStamp: "Sept 12, 2026",
        pinStyle: "washi",
        reactions: { heart: 33, sparkle: 19, book: 8 }
      },
      {
        id: "pol-mibf-8",
        image: "assets/mibf_child.jpg",
        theme: "bring-daughter-to-mibf",
        caption: "My daughter's first time at MIBF :)",
        handle: "@emotionally_booked",
        dateStamp: "Sept 12, 2026",
        pinStyle: "washi",
        reactions: { heart: 56, sparkle: 12, book: 10 }
      }
    ]
  },
  {
    id: "evt-pbf-archive-2026",
    title: "Philippine Book Festival 2026",
    category: "Book Fairs",
    status: "archive",
    isoDate: "2026-03-15",
    displayDate: "Mar 12–15, 2026",
    venue: "Megatrade Hall, SM Megamall",
    meetupPoint: "NBDB Filipiniana Pavilion at 1:00 PM",
    baseAttendees: 58,
    style: "archive",
    tilt: "slight-pos",
    pinColor: "brass",
    themePoster: "assets/pbf_2026.jpeg",
    notes: [
      {
        handle: "@nbdb_readers",
        tag: "Archive Host",
        text: "Four unforgettable days celebrating Filipino stories, komiks, and local presses at Megatrade Hall!"
      }
    ],
    polaroids: [
      {
        id: "pol-pbf-1",
        theme: "mibf-book-signing",
        image: "assets/pbf-book-signing.jpg",
        caption: "Just got my book signed! Attend na guyss!",
        handle: "@sinta_reads",
        dateStamp: "Mar 14, 2026",
        pinStyle: "washi",
        reactions: { heart: 32, sparkle: 19, book: 21 }
      },
      {
        id: "pol-pbf-2",
        theme: "celeb-appearances",
        image: "assets/pbf_celebs.jpg",
        caption: "OMG!! Nandito yung cast ng Encantadia! ",
        handle: "@alena_bias",
        dateStamp: "Mar 15, 2026",
        pinStyle: "red",
        reactions: { heart: 27, sparkle: 15, book: 14 }
      },
      {
        id: "pol-pbf-3",
        theme: "event-backdrop",
        image: "assets/pbf_backdrop.jpeg",
        caption: "Just arrived at the event, excited na ko!",
        handle: "@romskii",
        dateStamp: "Mar 12, 2026",
        pinStyle: "brass",
        reactions: { heart: 24, sparkle: 11, book: 16 }
      }
    ]
  },
  {
    id: "evt-komiket-live-2026",
    title: "Komiket: Holiday Indie Zine & Komiks Market",
    category: "Zine Conventions",
    status: "live",
    isoDate: "2026-11-27",
    displayDate: "Nov 27, 2026",
    venue: "Megatrade Hall 2, SM Megamall",
    meetupPoint: "Near Coffee Cart by Hall 2 Entrance at 6:15 PM",
    baseAttendees: 31,
    style: "live",
    tilt: "slight-neg",
    pinColor: "red",
    telemetry: {
      crowdLevel: "Moderate",
      activeReaders: 31,
      lastUpdated: "2 mins ago"
    },
    floorUpdates: [
      {
        id: "fu-1",
        tag: "Booth Stock",
        handle: "@velvetspines",
        time: "2 mins ago",
        text: "Signed copies of Janus Sílang still available at the Adarna booth!",
        upvotes: 14
      },
      {
        id: "fu-2",
        tag: "Crowd & Queue",
        handle: "@quietShelves",
        time: "8 mins ago",
        text: "Line at Komiket Artist Alley Aisle B moves fast (~10 mins)",
        upvotes: 9
      },
      {
        id: "fu-3",
        tag: "Meetup Spot",
        handle: "@shelfaware",
        time: "14 mins ago",
        text: "Kabanata readers meeting near the coffee cart at 6:15 PM",
        upvotes: 17
      },
      {
        id: "fu-4",
        tag: "Author Signing",
        handle: "@LibraryGremlin_09",
        time: "21 mins ago",
        text: "Live komiks sketching & bookmark signing happening now at Table C-08!",
        upvotes: 11
      }
    ],
    notes: [
      {
        handle: "@romskii",
        tag: "On the floor now",
        text: "Kabanata readers meeting near the coffee cart at 6:15 PM!"
      }
    ]
  },
  {
    id: "evt-pbf-holiday-2026",
    title: "Philippine Book Festival: Holiday Edition",
    category: "Book Fairs",
    status: "upcoming",
    isoDate: "2026-12-05",
    displayDate: "Dec 5, 2026",
    venue: "World Trade Center, Pasay",
    meetupPoint: "Avenida & University Press Booths at 2:00 PM",
    baseAttendees: 24,
    style: "ticket",
    tilt: "pos",
    pinColor: "red",
    notes: [
      {
        handle: "@FictionOverReality",
        tag: "Group buddy walk",
        text: "Meeting at the main lobby fountain at 2:00 PM before touring Filipiniana booths!"
      },
      {
        handle: "@hailee's_pages",
        tag: "Free bookmarks",
        text: "Bringing printed Kabanata Cherry Velvet bookmarks for everyone in the group!"
      }
    ]
  },
  {
    id: "evt-cubao-zine-swap",
    title: "Zine Orgy & Small Press Holiday Swap",
    category: "Zine Conventions",
    status: "upcoming",
    isoDate: "2026-12-12",
    displayDate: "Dec 12, 2026",
    venue: "Cubao Expo, Quezon City",
    meetupPoint: "Bellini's Courtyard before zine walk at 3:00 PM",
    baseAttendees: 18,
    style: "zine",
    tilt: "slight-neg",
    pinColor: "red",
    notes: [
      {
        handle: "@derpis404",
        tag: "Zine trading",
        text: "Looking to trade poetry chapbooks and local mythology zines."
      }
    ]
  },
  {
    id: "evt-visayas-fair-2026",
    title: "Visayas Regional Book Fair & Komiks Summit",
    category: "Regional Fairs",
    status: "upcoming",
    isoDate: "2026-12-19",
    displayDate: "Dec 19, 2026",
    venue: "SM Seaside City Cebu",
    meetupPoint: "Sky Park Amphitheater Steps at 1:30 PM",
    baseAttendees: 15,
    style: "notebook",
    tilt: "slight-pos",
    pinColor: "brass",
    notes: [
      {
        handle: "@cebu_sugilanon",
        tag: "Bisaya lit circle",
        text: "Gathering Cebuano readers & indie komikeros before the afternoon panel!"
      }
    ]
  },
  {
    id: "evt-baguio-regional-2027",
    title: "North Luzon Regional Kapihan & Book Swap",
    category: "Regional Fairs",
    status: "upcoming",
    isoDate: "2027-01-10",
    displayDate: "Jan 10, 2027",
    venue: "Mt. Cloud Bookshop, Baguio City",
    meetupPoint: "Bookshop Porch at 10:00 AM",
    baseAttendees: 12,
    style: "polaroid",
    tilt: "neg",
    pinColor: "brass",
    notes: [
      {
        handle: "@cordillera_verses",
        tag: "Morning kapihan",
        text: "Warm Benguet coffee on the porch + paperback swap!"
      }
    ]
  }
];

let eventsList = [];
let rsvpMap = {};
let upvotedUpdatesMap = {};
let polaroidReactionsMap = {};
let activeEventCategory = "All";
let selectedEventIsoDate = null;
let eventCalendarYear = 2026;
let eventCalendarMonth = 10;
let showRedYarn = true;
let activeEventModalId = null;
let activeLiveTagFilter = "All";
let liveTickerIndex = 0;
let liveTickerTimer = null;

function getPolaroidArtworkSvg(theme) {
  const artworks = {
    "mibf-haul": `
      <svg viewBox="0 0 240 180" xmlns="http://www.w3.org/2000/svg">
        <rect width="240" height="180" fill="#F5E6D3"/>
        <circle cx="195" cy="36" r="24" fill="#C99A5B" opacity="0.35"/>
        <rect x="28" y="132" width="184" height="14" rx="4" fill="#3E1F14"/>
        <rect x="44" y="106" width="142" height="26" rx="4" fill="#5E2724"/>
        <rect x="52" y="111" width="126" height="4" rx="2" fill="#F5E6D3" opacity="0.7"/>
        <rect x="56" y="82" width="124" height="24" rx="4" fill="#9A9B73"/>
        <rect x="64" y="87" width="108" height="4" rx="2" fill="#23120B" opacity="0.65"/>
        <rect x="48" y="58" width="132" height="24" rx="4" fill="#C99A5B"/>
        <text x="114" y="74" font-family="Georgia, serif" font-size="11" font-weight="bold" fill="#23120B" text-anchor="middle">DEKADA '70</text>
        <rect x="68" y="36" width="96" height="22" rx="4" fill="#7A3632"/>
        <text x="116" y="50" font-family="Georgia, serif" font-size="9.5" font-weight="bold" fill="#FAF2E6" text-anchor="middle">JANUS SÍLANG</text>
      </svg>`,
    "book-sale": `
      <svg viewBox="0 0 240 180" xmlns="http://www.w3.org/2000/svg">
        <rect width="240" height="180" fill="#FAF2E6"/>
        <circle cx="120" cy="86" r="52" fill="#B82925"/>
        <circle cx="120" cy="86" r="44" fill="none" stroke="#F7E58B" stroke-width="2" stroke-dasharray="5 3"/>
        <text x="120" y="79" font-family="Georgia, serif" font-size="18" font-weight="bold" fill="#FFFDF9" text-anchor="middle">50% OFF</text>
        <text x="120" y="99" font-family="monospace" font-size="10" font-weight="bold" fill="#F7E58B" text-anchor="middle">BOOK FAIR SALE</text>
        <text x="120" y="156" font-family="Georgia, serif" font-size="11" font-weight="bold" fill="#5E2724" text-anchor="middle">Big Bad Wolf / MIBF Haul</text>
      </svg>`,
    "group-meetup": `
      <svg viewBox="0 0 240 180" xmlns="http://www.w3.org/2000/svg">
        <rect width="240" height="180" fill="#E8D3B9"/>
        <rect x="36" y="28" width="168" height="114" rx="8" fill="#5E2724"/>
        <circle cx="84" cy="74" r="16" fill="#F5E6D3"/>
        <path d="M62 118 C62 100 106 100 106 118 Z" fill="#C99A5B"/>
        <circle cx="156" cy="74" r="16" fill="#F5E6D3"/>
        <path d="M134 118 C134 100 178 100 178 118 Z" fill="#9A9B73"/>
        <circle cx="120" cy="68" r="18" fill="#FFFDF9"/>
        <path d="M94 118 C94 98 146 98 146 118 Z" fill="#F7E58B"/>
        <text x="120" y="160" font-family="Georgia, serif" font-size="11" font-weight="bold" fill="#23120B" text-anchor="middle">Kabanata Barkada Meetup</text>
      </svg>`,
    "author-signing": `
      <svg viewBox="0 0 240 180" xmlns="http://www.w3.org/2000/svg">
        <rect width="240" height="180" fill="#FAF2E6"/>
        <rect x="34" y="26" width="172" height="128" rx="8" fill="#FFFDF9" stroke="#5E2724" stroke-width="2"/>
        <line x1="120" y1="26" x2="120" y2="154" stroke="#E8D3B9" stroke-width="2"/>
        <text x="77" y="58" font-family="Georgia, serif" font-size="11" font-weight="bold" fill="#5E2724" text-anchor="middle">Para sa</text>
        <text x="77" y="75" font-family="Georgia, serif" font-size="11" font-weight="bold" fill="#5E2724" text-anchor="middle">Kabanata!</text>
        <path d="M52 104 Q75 86 92 106 T108 98" fill="none" stroke="#B82925" stroke-width="2.5" stroke-linecap="round"/>
        <circle cx="162" cy="74" r="22" fill="#5E2724"/>
        <text x="162" y="78" font-family="Georgia, serif" font-size="11" font-weight="bold" fill="#F7E58B" text-anchor="middle">MIBF '26</text>
        <path d="M142 126 L186 96 L193 103 L149 133 Z" fill="#C99A5B"/>
        <polygon points="142,126 136,136 149,133" fill="#23120B"/>
      </svg>`,
    "indie-zines": `
      <svg viewBox="0 0 240 180" xmlns="http://www.w3.org/2000/svg">
        <rect width="240" height="180" fill="#E8D3B9"/>
        <g transform="rotate(-7 78 92)">
          <rect x="34" y="32" width="84" height="114" rx="4" fill="#FFFDF9" stroke="#23120B" stroke-width="2"/>
          <rect x="42" y="42" width="68" height="54" fill="#5E2724"/>
          <circle cx="76" cy="69" r="16" fill="#F7E58B"/>
          <text x="76" y="114" font-family="monospace" font-size="10" font-weight="bold" fill="#23120B" text-anchor="middle">KOMIKS #04</text>
          <text x="76" y="130" font-family="monospace" font-size="8" fill="#5E2724" text-anchor="middle">RISO PRINT</text>
        </g>
        <g transform="rotate(6 162 94)">
          <rect x="120" y="34" width="84" height="114" rx="4" fill="#F7E58B" stroke="#23120B" stroke-width="2"/>
          <rect x="128" y="44" width="68" height="54" fill="#9A9B73"/>
          <polygon points="162,52 182,88 142,88" fill="#5E2724"/>
          <text x="162" y="116" font-family="monospace" font-size="10" font-weight="bold" fill="#23120B" text-anchor="middle">ZINE FEST</text>
          <text x="162" y="132" font-family="monospace" font-size="8" fill="#23120B" text-anchor="middle">MANILA</text>
        </g>
      </svg>`,
    "kapihan-meetup": `
      <svg viewBox="0 0 240 180" xmlns="http://www.w3.org/2000/svg">
        <rect width="240" height="180" fill="#F5E6D3"/>
        <ellipse cx="120" cy="144" rx="76" ry="14" fill="#C99A5B" opacity="0.45"/>
        <path d="M72 78 H156 V116 C156 134 140 144 114 144 C88 144 72 134 72 116 Z" fill="#5E2724"/>
        <path d="M156 86 H172 C180 86 184 94 184 102 C184 112 178 118 170 118 H156" fill="none" stroke="#5E2724" stroke-width="7" stroke-linecap="round"/>
        <ellipse cx="114" cy="78" rx="42" ry="9" fill="#3E1F14"/>
        <path d="M96 58 Q90 46 98 36" fill="none" stroke="#9A9B73" stroke-width="3" stroke-linecap="round"/>
        <path d="M116 54 Q110 42 118 32" fill="none" stroke="#9A9B73" stroke-width="3" stroke-linecap="round"/>
        <path d="M134 58 Q128 46 136 36" fill="none" stroke="#9A9B73" stroke-width="3" stroke-linecap="round"/>
        <text x="120" y="168" font-family="Georgia, serif" font-size="11" font-weight="bold" fill="#23120B" text-anchor="middle">Kabanata Kapihan</text>
      </svg>`
  };

  if (typeof theme === "string" && theme.startsWith("custom-")) {
    const custom = customPolaroidThemes.find((t) => t.id === theme) || {
      label: "Reader Memory",
      icon: "📖",
      color: "parchment"
    };

    const palettes = {
      parchment: { bg: "#F5E6D3", card: "#FFFDF9", accent: "#5E2724", text: "#23120B", badge: "#C99A5B" },
      mulberry:  { bg: "#5C1647", card: "#FDF5EC", accent: "#8F246B", text: "#3B102E", badge: "#F2B84B" },
      cobalt:    { bg: "#154E85", card: "#FFFFFF", accent: "#74152E", text: "#154E85", badge: "#F4B844" },
      sage:      { bg: "#6B7B53", card: "#FAF6EE", accent: "#3F4D2E", text: "#252E1A", badge: "#D4A359" },
      marigold:  { bg: "#D99B26", card: "#FFFDF7", accent: "#5E2724", text: "#2B170A", badge: "#1F8599" }
    };
    const p = palettes[custom.color] || palettes.parchment;
    const safeLabel = escapeEventHtml(custom.label);
    const safeIcon = escapeEventHtml(custom.icon || "📖");

    return `
      <svg viewBox="0 0 240 180" xmlns="http://www.w3.org/2000/svg">
        <rect width="240" height="180" fill="${p.bg}"/>
        <circle cx="34" cy="30" r="22" fill="${p.badge}" opacity="0.32"/>
        <circle cx="208" cy="152" r="28" fill="${p.badge}" opacity="0.28"/>
        <rect x="24" y="24" width="192" height="132" rx="10" fill="${p.card}" stroke="${p.accent}" stroke-width="2"/>
        <line x1="42" y1="42" x2="198" y2="42" stroke="${p.badge}" stroke-width="1.5" stroke-dasharray="4 3"/>
        <circle cx="120" cy="76" r="24" fill="${p.bg}" opacity="0.22"/>
        <text x="120" y="85" font-size="28" text-anchor="middle">${safeIcon}</text>
        <text x="120" y="118" font-family="Georgia, serif" font-size="11.5" font-weight="bold" fill="${p.text}" text-anchor="middle">${safeLabel}</text>
        <rect x="74" y="130" width="92" height="15" rx="7.5" fill="${p.accent}"/>
        <text x="120" y="140.5" font-family="sans-serif" font-size="7.5" font-weight="bold" letter-spacing="1" fill="#FFFDF9" text-anchor="middle">KABANATA ARCHIVE</text>
      </svg>`;
  }

  return artworks[theme] || artworks["mibf-haul"];
}

function escapeEventHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderPolaroidMediaMarkup(pol) {
  const imgSrc = pol.image || pol.uploadedImageUrl;
  if (imgSrc) {
    return `<img src="${escapeEventHtml(imgSrc)}" alt="${escapeEventHtml(pol.caption)}" onerror="this.outerHTML = getPolaroidArtworkSvg('${escapeEventHtml(pol.theme || "mibf-haul")}')" />`;
  }
  return getPolaroidArtworkSvg(pol.theme || "mibf-haul");
}

function loadEventsBoardState() {
  const parsed = loadStoredData(EVENTS_STORAGE_KEY, null);
  if (parsed && Array.isArray(parsed.eventsList) && parsed.eventsList.length) {
    const storedMap = new Map(parsed.eventsList.map((e) => [e.id, e]));

    const mergedEvents = DEFAULT_EVENTS.map((defEv) => {
      const savedEv = storedMap.get(defEv.id);
      if (!savedEv) return structuredClone(defEv);

      // 1. Sync default Polaroids while keeping user-added Polaroids & reaction counts
      const defaultPolIds = new Set((defEv.polaroids || []).map((p) => p.id));
      const userAddedPolaroids = (savedEv.polaroids || []).filter(
        (p) => !defaultPolIds.has(p.id)
      );
      const savedPolMap = new Map((savedEv.polaroids || []).map((p) => [p.id, p]));
      const syncedDefaultPolaroids = (defEv.polaroids || []).map((defPol) => {
        const savedPol = savedPolMap.get(defPol.id);
        return savedPol
          ? { ...defPol, reactions: savedPol.reactions || defPol.reactions }
          : structuredClone(defPol);
      });

      // 2. Sync default Floor Updates while keeping user-added updates & upvote counts
      const defaultFuIds = new Set((defEv.floorUpdates || []).map((u) => u.id));
      const userAddedFloorUpdates = (savedEv.floorUpdates || []).filter(
        (u) => !defaultFuIds.has(u.id)
      );
      const savedFuMap = new Map((savedEv.floorUpdates || []).map((u) => [u.id, u]));
      const syncedDefaultFloorUpdates = (defEv.floorUpdates || []).map((defFu) => {
        const savedFu = savedFuMap.get(defFu.id);
        return savedFu
          ? { ...defFu, upvotes: savedFu.upvotes ?? defFu.upvotes }
          : structuredClone(defFu);
      });

      // 3. Sync default Meetup Notes while keeping user-appended notes
      const defNotes = structuredClone(defEv.notes || []);
      const extraUserNotes =
        Array.isArray(savedEv.notes) && savedEv.notes.length > defNotes.length
          ? savedEv.notes.slice(defNotes.length)
          : [];

      return {
        ...savedEv,
        ...defEv,
        notes: [...defNotes, ...extraUserNotes],
        floorUpdates:
          defEv.floorUpdates || savedEv.floorUpdates
            ? [...userAddedFloorUpdates, ...syncedDefaultFloorUpdates]
            : undefined,
        polaroids: [...userAddedPolaroids, ...syncedDefaultPolaroids]
      };
    });

    const defaultEventIds = new Set(DEFAULT_EVENTS.map((e) => e.id));
    const customEvents = parsed.eventsList.filter((e) => !defaultEventIds.has(e.id));

    eventsList = [...mergedEvents, ...customEvents];
    rsvpMap = parsed.rsvpMap || {};
    upvotedUpdatesMap = parsed.upvotedUpdatesMap || {};
    polaroidReactionsMap = parsed.polaroidReactionsMap || {};
    return;
  }
  eventsList = structuredClone(DEFAULT_EVENTS);
  rsvpMap = {};
  upvotedUpdatesMap = {};
  polaroidReactionsMap = {};
}

function saveEventsBoardState() {
  saveStoredData(EVENTS_STORAGE_KEY, {
    eventsList,
    rsvpMap,
    upvotedUpdatesMap,
    polaroidReactionsMap
  });
}

function formatEventDisplayDate(isoStr) {
  const [y, m, d] = isoStr.split("-").map(Number);
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

function formatEventTime(timeStr) {
  if (!timeStr || !timeStr.includes(":")) return "";
  const [hourStr, minStr] = timeStr.split(":");
  let hours = Number(hourStr);
  const minutes = String(Number(minStr)).padStart(2, "0");
  if (Number.isNaN(hours)) return "";
  const suffix = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  return `${hours}:${minutes} ${suffix}`;
}

function parseTimeMinutes(timeStr) {
  if (!timeStr || !timeStr.includes(":")) return null;
  const [h, m] = timeStr.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

function formatDurationMinutes(totalMins) {
  if (totalMins <= 0) return "";
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m`;
  if (hrs > 0) return `${hrs} hr${hrs === 1 ? "" : "s"}`;
  return `${mins} min${mins === 1 ? "" : "s"}`;
}

function formatEventTimeRange(startTimeStr, endTimeStr) {
  const startFormatted = formatEventTime(startTimeStr);
  if (!startFormatted) return "";
  const endFormatted = formatEventTime(endTimeStr);
  if (!endFormatted) return startFormatted;

  const startMins = parseTimeMinutes(startTimeStr);
  const endMins = parseTimeMinutes(endTimeStr);
  if (startMins !== null && endMins !== null && endMins > startMins) {
    const durLabel = formatDurationMinutes(endMins - startMins);
    return `${startFormatted} – ${endFormatted} (${durLabel})`;
  }
  return `${startFormatted} – ${endFormatted}`;
}

function parseLocalIsoDate(isoStr) {
  const [y, m, d] = String(isoStr).split("-").map(Number);
  return new Date(y, m - 1, d);
}

function addDaysToIsoDate(isoStr, daysToAdd) {
  const dt = parseLocalIsoDate(isoStr);
  dt.setDate(dt.getDate() + daysToAdd);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getEventDurationDays(startIso, endIso) {
  if (!startIso || !endIso || endIso <= startIso) return 1;
  const start = parseLocalIsoDate(startIso);
  const end = parseLocalIsoDate(endIso);
  const diffDays = Math.round((end - start) / (1000 * 60 * 60 * 24));
  return Math.max(1, diffDays + 1);
}

function formatEventDateRange(startIso, endIso) {
  if (!endIso || endIso <= startIso) {
    return formatEventDisplayDate(startIso);
  }

  const start = parseLocalIsoDate(startIso);
  const end = parseLocalIsoDate(endIso);
  const startMonth = start.toLocaleDateString("en-US", { month: "short" });
  const endMonth = end.toLocaleDateString("en-US", { month: "short" });

  if (start.getFullYear() === end.getFullYear()) {
    if (start.getMonth() === end.getMonth()) {
      return `${startMonth} ${start.getDate()}–${end.getDate()}, ${start.getFullYear()}`;
    }
    return `${startMonth} ${start.getDate()} – ${endMonth} ${end.getDate()}, ${start.getFullYear()}`;
  }

  return `${formatEventDisplayDate(startIso)} – ${formatEventDisplayDate(endIso)}`;
}

function isIsoDateInEventRange(targetIso, ev) {
  if (!targetIso || !ev) return false;
  if (ev.endIsoDate && ev.endIsoDate > ev.isoDate) {
    return targetIso >= ev.isoDate && targetIso <= ev.endIsoDate;
  }
  return ev.isoDate === targetIso;
}

function getFilteredEvents() {
  const sorted = [...eventsList].sort((a, b) => a.isoDate.localeCompare(b.isoDate));
  return sorted.filter((ev) => {
    if (selectedEventIsoDate && !isIsoDateInEventRange(selectedEventIsoDate, ev)) return false;
    if (activeEventCategory === "Live") return ev.status === "live";
    if (activeEventCategory === "Past Archives") return ev.status === "archive";
    if (activeEventCategory === "My RSVPs") return Boolean(rsvpMap[ev.id]);
    if (activeEventCategory !== "All" && ev.category !== activeEventCategory) return false;
    return true;
  });
}

function updateEventFilterCounts() {
  const myRsvpCount = eventsList.filter((ev) => rsvpMap[ev.id]).length;
  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };

  setText("countAll", eventsList.length);
  setText("countLive", eventsList.filter((e) => e.status === "live").length);
  setText("countFairs", eventsList.filter((e) => e.category === "Book Fairs").length);
  setText("countZines", eventsList.filter((e) => e.category === "Zine Conventions").length);
  setText("countRegional", eventsList.filter((e) => e.category === "Regional Fairs").length);
  setText("countArchives", eventsList.filter((e) => e.status === "archive").length);
  setText("countMyRsvps", myRsvpCount);

  const pillEl = document.getElementById("eventsRsvpPill");
  if (pillEl) {
    pillEl.textContent = myRsvpCount === 1 ? "🗓️ 1 Upcoming RSVP" : `🗓️ ${myRsvpCount} Upcoming RSVPs`;
  }
}

function setEventCategoryFilter(category, btnEl) {
  activeEventCategory = category;
  document.querySelectorAll(".paper-tab-btn").forEach((btn) => {
    const isMatch = btn === btnEl;
    btn.classList.toggle("active", isMatch);
    btn.setAttribute("aria-pressed", String(isMatch));
  });
  renderEventsBoard();
}

function toggleEventDateFilter(isoDate) {
  if (selectedEventIsoDate === isoDate) {
    clearEventDateFilter();
    return;
  }
  selectedEventIsoDate = isoDate;
  const bar = document.getElementById("activeDateFilterBar");
  const label = document.getElementById("activeDateFilterLabel");
  if (label) {
    label.textContent = `📌 Highlighting gatherings scheduled on ${formatEventDisplayDate(isoDate)}`;
  }
  if (bar) bar.classList.add("visible");

  renderEventCalendarCard();
  renderEventsBoard();
}

function clearEventDateFilter() {
  selectedEventIsoDate = null;
  const bar = document.getElementById("activeDateFilterBar");
  if (bar) bar.classList.remove("visible");
  renderEventCalendarCard();
  renderEventsBoard();
}

function changeEventCalendarMonth(delta) {
  eventCalendarMonth += delta;
  if (eventCalendarMonth > 11) {
    eventCalendarMonth = 0;
    eventCalendarYear++;
  } else if (eventCalendarMonth < 0) {
    eventCalendarMonth = 11;
    eventCalendarYear--;
  }
  renderEventCalendarCard();
  requestAnimationFrame(drawRedYarnConnections);
}

function renderEventCalendarCard() {
  const titleEl = document.getElementById("calendarMonthTitle");
  const grid = document.getElementById("calendarDaysGrid");
  if (!titleEl || !grid) return;

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  titleEl.textContent = `${monthNames[eventCalendarMonth]} ${eventCalendarYear}`;

  const firstDayWeekday = new Date(eventCalendarYear, eventCalendarMonth, 1).getDay();
  const daysInMonth = new Date(eventCalendarYear, eventCalendarMonth + 1, 0).getDate();
  const eventDatesSet = new Set();

  eventsList.forEach((ev) => {
    eventDatesSet.add(ev.isoDate);
    if (ev.endIsoDate && ev.endIsoDate > ev.isoDate) {
      const spanDays = Math.min(60, getEventDurationDays(ev.isoDate, ev.endIsoDate));
      for (let i = 1; i < spanDays; i++) {
        eventDatesSet.add(addDaysToIsoDate(ev.isoDate, i));
      }
    }
  });

  grid.innerHTML = "";
  for (let i = 0; i < firstDayWeekday; i++) {
    const emptyCell = document.createElement("div");
    emptyCell.className = "cal-day-cell empty";
    grid.appendChild(emptyCell);
  }

  let monthEventsCount = 0;
  for (let day = 1; day <= daysInMonth; day++) {
    const mm = String(eventCalendarMonth + 1).padStart(2, "0");
    const dd = String(day).padStart(2, "0");
    const isoStr = `${eventCalendarYear}-${mm}-${dd}`;

    const cell = document.createElement("div");
    cell.className = "cal-day-cell";
    cell.textContent = day;

    if (eventDatesSet.has(isoStr)) {
      monthEventsCount++;
      cell.classList.add("has-event");
      if (selectedEventIsoDate === isoStr) {
        cell.classList.add("selected-date");
      }
      cell.title = `Filter gatherings on ${formatEventDisplayDate(isoStr)}`;
      cell.onclick = () => toggleEventDateFilter(isoStr);
    }

    grid.appendChild(cell);
  }

  const footnote = document.getElementById("calendarFootnote");
  if (footnote) {
    footnote.textContent =
      monthEventsCount > 0
        ? `${monthEventsCount} literary gathering${monthEventsCount > 1 ? "s" : ""} circled this month — click a date!`
        : "No gatherings pinned this month yet — click + Pin Community Event!";
  }

  const chipsWrap = document.getElementById("quickJumpChips");
  if (chipsWrap) {
    const sorted = [...eventsList].sort((a, b) => a.isoDate.localeCompare(b.isoDate));
    chipsWrap.innerHTML = sorted
      .map((ev) => {
        const rangeLabel = formatEventDateRange(ev.isoDate, ev.endIsoDate)
          .replace(", 2026", "")
          .replace(", 2027", "");
        return `
          <button type="button" class="date-jump-chip" onclick="jumpToEventDate('${ev.isoDate}')">
            ${escapeEventHtml(rangeLabel)}
          </button>`;
      })
      .join("");
  }
}

function jumpToEventDate(isoDate) {
  const [y, m] = isoDate.split("-").map(Number);
  eventCalendarYear = y;
  eventCalendarMonth = m - 1;
  toggleEventDateFilter(isoDate);
}

function isUserAddedEvent(ev) {
  if (!ev) return false;
  if (ev.isUserAdded) return true;
  if (typeof ev.id === "string" && ev.id.startsWith("evt-custom-")) return true;
  return !DEFAULT_EVENTS.some((defEv) => defEv.id === ev.id);
}

function openBookConfirmModal({
  eyebrow = "Chapter Withdrawal Slip",
  title = "Unpin this entry?",
  message = "Are you sure you want to remove this from the corkboard?",
  confirmLabel = "📌 Unpin Gathering",
  onConfirm
}) {
  const backdrop = document.getElementById("bookConfirmModalBackdrop");
  if (!backdrop) {
    if (typeof onConfirm === "function") onConfirm();
    return;
  }

  document.getElementById("bookConfirmEyebrow").textContent = eyebrow;
  document.getElementById("bookConfirmTitle").textContent = title;
  document.getElementById("bookConfirmMessage").innerHTML = message;

  const confirmBtn = document.getElementById("bookConfirmActionBtn");
  confirmBtn.textContent = confirmLabel;
  pendingBookConfirmAction = typeof onConfirm === "function" ? onConfirm : null;

  confirmBtn.onclick = () => {
    const action = pendingBookConfirmAction;
    closeBookConfirmModal();
    if (action) action();
  };

  backdrop.style.zIndex = "10050";
  backdrop.classList.add("open");
  syncBodyScrollLock();
}


function closeBookConfirmModal() {
  pendingBookConfirmAction = null;
  closeEventModal("bookConfirmModalBackdrop");
}

function removeUserEvent(e, eventId) {
  if (e) e.stopPropagation();
  const ev = eventsList.find((item) => item.id === eventId);
  if (!ev || !isUserAddedEvent(ev)) return;

  openBookConfirmModal({
    eyebrow: "Chapter Withdrawal Slip",
    title: "Close this gathering page?",
    message: `Unpin <strong>“${escapeEventHtml(ev.title)}”</strong> from the Kabanata corkboard? Its meetup notes and RSVPs will be cleared.`,
    confirmLabel: "📌 Unpin Gathering",
    onConfirm: () => {
      eventsList = eventsList.filter((item) => item.id !== eventId);
      delete rsvpMap[eventId];

      if (currentCorkboardEventId === eventId) {
        currentCorkboardEventId = null;
        currentCorkboardPage = 0;
      }

      closeEventModal("meetupModalBackdrop");
      closeEventModal("liveFloorModalBackdrop");
      closeEventModal("polaroidGalleryModalBackdrop");

      saveEventsBoardState();

      if (
        selectedEventIsoDate &&
        !eventsList.some((item) => isIsoDateInEventRange(selectedEventIsoDate, item))
      ) {
        clearEventDateFilter();
      } else {
        renderEventCalendarCard();
        renderEventsBoard();
      }

      showToast(`🗑️ Unpinned "${ev.title}" from the corkboard.`);
    }
  });
}

function syncModalRemoveEventButton(titleElementId, ev) {
  const titleEl = document.getElementById(titleElementId);
  if (!titleEl) return;

  const existingRow = titleEl.parentElement?.querySelector(".modal-owner-actions-row");
  if (existingRow) existingRow.remove();
  const legacyBtn = titleEl.parentElement?.querySelector(".modal-remove-event-btn");
  if (legacyBtn) legacyBtn.remove();

  if (!isUserAddedEvent(ev)) return;

  const actionsRow = document.createElement("div");
  actionsRow.className = "modal-owner-actions-row";

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "modal-edit-event-btn";
  editBtn.innerHTML = "✏️ Edit Your Posted Event";
  editBtn.onclick = (e) => {
    e.stopPropagation();
    openEditEventModal(ev.id);
  };

  const removeBtn = document.createElement("button");
  removeBtn.type = "button";
  removeBtn.className = "modal-remove-event-btn";
  removeBtn.innerHTML = "🗑️ Remove Your Posted Event";
  removeBtn.onclick = (e) => removeUserEvent(e, ev.id);

  actionsRow.appendChild(editBtn);
  actionsRow.appendChild(removeBtn);
  titleEl.insertAdjacentElement("afterend", actionsRow);
}

function renderEventsBoard() {
  updateEventFilterCounts();
  const grid = document.getElementById("eventsCardsGrid");
  if (!grid) return;

  const visibleEvents = getFilteredEvents();

  if (visibleEvents.length === 0) {
    grid.innerHTML = `
      <div class="empty-board-state">
        <h3>No gatherings pinned for this view</h3>
        <p>Switch back to "All Gatherings" or pin a new reader meetup onto the corkboard.</p>
        <button type="button" class="primary-wine-btn" style="max-width: 240px; margin: 0 auto;" onclick="resetAllBoardFilters()">
          Show All Gatherings
        </button>
      </div>
    `;
    renderCorkboardEphemera(); 
    requestAnimationFrame(drawRedYarnConnections);
    return;
  }

  grid.innerHTML = visibleEvents
    .map((ev) => {
      const isLive = ev.status === "live";
      const isArchive = ev.status === "archive";
      const isGoing = Boolean(rsvpMap[ev.id]);
      const totalAttendees = ev.baseAttendees + (isGoing ? 1 : 0);
      const isHighlighted = isIsoDateInEventRange(selectedEventIsoDate, ev);

            const isUserEvent = isUserAddedEvent(ev);
      const removeCardBtnHtml = isUserEvent
        ? `<div class="event-card-owner-btns">
            <button
              type="button"
              class="event-card-edit-btn"
              onclick="event.stopPropagation(); openEditEventModal('${ev.id}')"
              title="Edit your posted gathering"
              aria-label="Edit your posted gathering"
            >✎</button>
            <button
              type="button"
              class="event-card-remove-btn"
              onclick="removeUserEvent(event, '${ev.id}')"
              title="Remove your posted gathering"
              aria-label="Remove your posted gathering"
            >✕</button>
          </div>`
        : "";


      const styleClassMap = {
        live: "card-style-live",
        archive: "card-style-archive",
        ticket: "card-style-ticket",
        zine: "card-style-zine",
        polaroid: "card-style-polaroid",
        notebook: "card-style-notebook"
      };
      const styleClass = isLive
        ? "card-style-live"
        : isArchive
        ? "card-style-archive"
        : styleClassMap[ev.style] || "card-style-ticket";

      const customVisuals = buildCustomPostitStyleData(ev);

      const cardPolaroids = ev.polaroids || [];
      const miniPolaroidsHtml = cardPolaroids.length
        ? `<div class="mini-polaroid-stack" aria-label="Event Pictures">
            ${cardPolaroids
              .slice(0, 3)
              .map(
                (pol) => `
                <div class="mini-polaroid-thumb" title="${escapeEventHtml(pol.caption)}">
                  <div class="mini-polaroid-art">${renderPolaroidMediaMarkup(pol)}</div>
                </div>
              `
              )
              .join("")}
          </div>`
        : "";

      if (isLive) {
        const updates = ev.floorUpdates || [];
        const activeUpdate = updates.length ? updates[liveTickerIndex % updates.length] : null;
        return `
          <article
            class="event-scrap-card ${styleClass} ${customVisuals.classes} ${isHighlighted ? "highlighted-card" : ""}"
            data-event-id="${ev.id}"
            data-tilt="${ev.tilt || "slight-neg"}"
            ${customVisuals.styleAttr}
            onclick="openLiveFloorModal('${ev.id}')"
          >
            <div class="pushpin red live-pulse" data-pin-anchor="true"></div>

            <div class="card-meta-top">
              <span class="live-now-badge"><span class="live-beacon-dot"></span> Happening Now • Live</span>
              <div class="card-meta-right">
                <span class="event-date-stamp">${escapeEventHtml(ev.displayDate)}</span>
                ${removeCardBtnHtml}
              </div>
            </div>

            <div class="going-ink-stamp ${isGoing ? "visible" : ""}">
              ✓ Checked In / Going
            </div>

            <h3 class="event-card-title">${escapeEventHtml(ev.title)}</h3>

            <div class="event-venue-row">
              <span aria-hidden="true">📍</span>
              <span>${escapeEventHtml(ev.venue)}</span>
            </div>

            <div class="live-ticker-strip" data-live-ticker-event="${ev.id}">
              <div class="live-ticker-header">
                <span>📡 Live Floor Ticker • ${activeUpdate ? escapeEventHtml(activeUpdate.tag) : "Floor Update"}</span>
                <span>${activeUpdate ? escapeEventHtml(activeUpdate.time) : "Just now"}</span>
              </div>
              <div class="live-ticker-text">
                ${
                  activeUpdate
                    ? `“${escapeEventHtml(activeUpdate.text)}” — <strong>${escapeEventHtml(activeUpdate.handle)}</strong>`
                    : "No floor dispatches yet — tap to broadcast!"
                }
              </div>
            </div>

            ${miniPolaroidsHtml}

            <div class="card-footer-actions" onclick="event.stopPropagation()">
              <div class="attendee-count-row">
                <span class="attendee-avatars">👥 ${totalAttendees} readers on floor</span>
                <span>🔴 Crowd: ${escapeEventHtml((ev.telemetry && ev.telemetry.crowdLevel) || "Moderate")}</span>
              </div>

              <div class="card-buttons-row">
                <button
                  type="button"
                  class="rsvp-toggle-btn ${isGoing ? "is-going" : ""}"
                  onclick="toggleEventRsvp('${ev.id}')"
                >
                  ${isGoing ? "✓ You're Going" : "Mark Attendance"}
                </button>
                <button
                  type="button"
                  class="live-feed-btn"
                  onclick="openLiveFloorModal('${ev.id}')"
                >
                  <span aria-hidden="true"></span> Live Floor Feed (${updates.length})
                </button>
              </div>
            </div>
          </article>
        `;
      }

      if (isArchive) {
        const polaroids = ev.polaroids || [];
        const previewThumbs = polaroids.slice(0, 3);
        const cardBgStyle = customVisuals.styleAttr
          ? customVisuals.styleAttr
          : ev.themePoster
          ? `style="--event-poster-bg: url('${escapeEventHtml(ev.themePoster)}');"`
          : "";
        return `
          <article
            class="event-scrap-card ${styleClass} ${customVisuals.classes} ${isHighlighted ? "highlighted-card" : ""}"
            data-event-id="${ev.id}"
            data-tilt="${ev.tilt || "neg"}"
            ${cardBgStyle}
            onclick="openPolaroidGalleryModal('${ev.id}')"
          >
            <div class="pushpin ${ev.pinColor || "brass"}" data-pin-anchor="true"></div>

            <div class="card-meta-top">
              <span class="memory-archive-stamp"><span aria-hidden="true"></span> Memory Archive</span>
              <div class="card-meta-right">
                <span class="event-date-stamp">${escapeEventHtml(ev.displayDate)}</span>
                ${removeCardBtnHtml}
              </div>
            </div>

            <h3 class="event-card-title">${escapeEventHtml(ev.title)}</h3>

            <div class="event-venue-row">
              <span aria-hidden="true">📍</span>
              <span>${escapeEventHtml(ev.venue)}</span>
            </div>

            <div class="mini-polaroid-stack" aria-label="Pinned Memory Previews">
              ${previewThumbs
                .map(
                  (pol) => `
                  <div class="mini-polaroid-thumb" title="${escapeEventHtml(pol.caption)}">
                    <div class="mini-polaroid-art">${renderPolaroidMediaMarkup(pol)}</div>
                  </div>
                `
                )
                .join("")}
            </div>

            <div class="card-footer-actions" onclick="event.stopPropagation()">
              <div class="attendee-count-row">
                <span class="attendee-avatars">👥 ${ev.baseAttendees} readers attended</span>
                <span>🖼️ ${polaroids.length} Polaroid${polaroids.length === 1 ? "" : "s"}</span>
              </div>

              <button
                type="button"
                class="archive-gallery-btn"
                onclick="openPolaroidGalleryModal('${ev.id}')"
              >
                <span aria-hidden="true"></span> Open Polaroid Gallery (${polaroids.length})
              </button>
            </div>
          </article>
        `;
      }

      const latestNote = ev.notes && ev.notes.length ? ev.notes[ev.notes.length - 1] : null;
      const titleBlock =
        ev.style === "polaroid"
          ? `<div class="polaroid-banner-frame"><h3 class="event-card-title">${escapeEventHtml(ev.title)}</h3></div>`
          : `<h3 class="event-card-title">${escapeEventHtml(ev.title)}</h3>`;

      return `
        <article
          class="event-scrap-card ${styleClass} ${customVisuals.classes} ${isHighlighted ? "highlighted-card" : ""}"
          data-event-id="${ev.id}"
          data-tilt="${ev.tilt || "neg"}"
          ${customVisuals.styleAttr}
          onclick="openMeetupModal('${ev.id}')"
        >
          <div class="pushpin ${ev.pinColor || "red"}" data-pin-anchor="true"></div>
          ${ev.style === "zine" || ev.pinStyle === "washi" ? '<div class="washi-tape-strip" aria-hidden="true"></div>' : ""}

          <div class="card-meta-top">
            <span class="event-cat-badge">${escapeEventHtml(ev.category)}</span>
            <div class="card-meta-right">
              <span class="event-date-stamp">${escapeEventHtml(ev.displayDate)}</span>
              ${removeCardBtnHtml}
            </div>
          </div>

          <div class="going-ink-stamp ${isGoing ? "visible" : ""}">
            ✓ You're Going
          </div>

          ${titleBlock}

          <div class="event-venue-row">
            <span aria-hidden="true">📍</span>
            <span>${escapeEventHtml(ev.venue)}</span>
          </div>

          <div class="meetup-spot-badge">
            <strong><span aria-hidden="true">🚩</span> Kabanata Meetup Point</strong>
            ${escapeEventHtml(ev.meetupPoint)}
          </div>

          ${
            latestNote
              ? `<div class="latest-note-preview">
                  “${escapeEventHtml(latestNote.text)}” — <strong>${escapeEventHtml(latestNote.handle)}</strong>
                </div>`
              : ""
          }

          ${miniPolaroidsHtml}

          <div class="card-footer-actions" onclick="event.stopPropagation()">
            <div class="attendee-count-row">
              <span class="attendee-avatars">👥 ${totalAttendees} readers going</span>
              <span>💬 ${ev.notes.length} note${ev.notes.length === 1 ? "" : "s"}</span>
            </div>

            <div class="card-buttons-row">
              <button
                type="button"
                class="rsvp-toggle-btn ${isGoing ? "is-going" : ""}"
                onclick="toggleEventRsvp('${ev.id}')"
              >
                ${isGoing ? "✓ You're Going" : "Mark Attendance"}
              </button>
              <button
                type="button"
                class="coordinate-btn"
                onclick="openMeetupModal('${ev.id}')"
              >
                Coordinate Meetup
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");

  renderCorkboardEphemera();
  requestAnimationFrame(drawRedYarnConnections);
}

function toggleRedYarn() {
  showRedYarn = !showRedYarn;
  const btn = document.getElementById("yarnToggleBtn");
  if (btn) {
    btn.classList.toggle("active", showRedYarn);
    btn.setAttribute("aria-pressed", String(showRedYarn));
    btn.innerHTML = `<span class="legend-yarn-swatch"></span> Red String: ${showRedYarn ? "ON" : "OFF"}`;
  }
  drawRedYarnConnections();
}

function drawRedYarnConnections() {
  const board = document.getElementById("corkboardSurface");
  const svg = document.getElementById("yarnOverlaySvg");
  if (!board || !svg) return;

  if (!showRedYarn || board.offsetParent === null) {
    svg.innerHTML = "";
    return;
  }

  const boardRect = board.getBoundingClientRect();
  const pinElements = [
    document.getElementById("calendarPushpin"),
    ...board.querySelectorAll('[data-pin-anchor="true"]')
  ].filter(Boolean);

  if (pinElements.length < 2) {
    svg.innerHTML = "";
    return;
  }

  const points = pinElements.map((pin) => {
    const r = pin.getBoundingClientRect();
    return {
      x: r.left - boardRect.left + r.width / 2,
      y: r.top - boardRect.top + r.height / 2
    };
  });

  let pathsMarkup = "";
  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];
    const midX = (p1.x + p2.x) / 2;
    const sag = Math.min(48, Math.max(20, Math.hypot(p2.x - p1.x, p2.y - p1.y) * 0.12));
    const midY = Math.max(p1.y, p2.y) + sag;

    const d = `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    pathsMarkup += `
      <path class="yarn-shadow-path" d="${d}" transform="translate(0, 4)"></path>
      <path class="yarn-main-path" d="${d}"></path>
    `;
  }

  svg.innerHTML = pathsMarkup;
}

/* RSVP & Meetup Modal */
function toggleEventRsvp(eventId) {
  const ev = eventsList.find((item) => item.id === eventId);
  if (!ev) return;

  if (rsvpMap[eventId]) {
    delete rsvpMap[eventId];
    showToast(`Removed RSVP for "${ev.title}".`);
  } else {
    rsvpMap[eventId] = true;
    showToast(`✓ Marked as Going to "${ev.title}"!`);
  }

  saveEventsBoardState();
  renderEventsBoard();

  if (
    activeEventModalId === eventId &&
    document.getElementById("meetupModalBackdrop").classList.contains("open")
  ) {
    populateMeetupModal(eventId);
  }
}

function applyEventBackdropToModalSurface(modalSurface, ev) {
  if (!modalSurface) return;

  modalSurface.classList.remove("has-custom-modal-bg", "modal-light-ink", "modal-dark-ink");
  modalSurface.style.removeProperty("--custom-modal-bg");

  if (!ev || !ev.customBackdrop) return;

  const custom = ev.customBackdrop;
  const posterUrl = custom.imageUrl || null;

  if (custom.mode === "none" && !posterUrl) {
    return;
  }

  const mode = (custom && custom.mode) || (posterUrl ? "image" : "none");
  const useGrad = mode === "gradient" || mode === "both";
  const useImg = (mode === "image" || mode === "both") && Boolean(posterUrl);

  if (!useGrad && !useImg) return;

  const isLightOverlay = Boolean(custom && (custom.overlayTheme === "light" || custom.inkMode === "dark"));
  const startHex = (custom && custom.gradStart) || "#F7E58B";
  const endHex = (custom && custom.gradEnd) || "#F3C677";
  const angle = (custom && custom.gradAngle) || "135deg";

  let bgCss = "";
  if (useImg && useGrad) {
    bgCss = `linear-gradient(${angle}, ${hexToRgba(startHex, 0.80)}, ${hexToRgba(endHex, 0.88)}), url('${posterUrl}') center / cover no-repeat`;
  } else if (useImg) {
    bgCss = isLightOverlay
      ? `linear-gradient(180deg, rgba(255, 250, 242, 0.78), rgba(246, 234, 216, 0.90)), url('${posterUrl}') center / cover no-repeat`
      : `linear-gradient(180deg, rgba(24, 12, 8, 0.58), rgba(24, 12, 8, 0.82)), url('${posterUrl}') center / cover no-repeat`;
  } else {
    bgCss = `linear-gradient(${angle}, ${startHex}, ${endHex})`;
  }

  const inkPref = (custom && custom.inkMode) || "auto";
  const useLightInk =
    !isLightOverlay &&
    (inkPref === "light" ||
      (inkPref === "auto" && (useImg || (useGrad && (isHexColorDark(startHex) || isHexColorDark(endHex))))));

  modalSurface.classList.add("has-custom-modal-bg", useLightInk ? "modal-light-ink" : "modal-dark-ink");
  modalSurface.style.setProperty("--custom-modal-bg", bgCss);
}

function renderInlineModalPolaroids(ev, containerId, headingText) {
  const wrap = document.getElementById(containerId);
  if (!wrap) return;

  const pics = ev.polaroids || [];
  if (!pics.length) {
    wrap.style.display = "none";
    wrap.innerHTML = "";
    return;
  }

  if (inlineCorkboardEventId !== ev.id) {
    inlineCorkboardEventId = ev.id;
    inlineCorkboardPage = 0;
  }

  const totalPages = Math.max(1, Math.ceil(pics.length / INLINE_MODAL_POLAROIDS_PER_PAGE));
  inlineCorkboardPage = Math.min(Math.max(0, inlineCorkboardPage), totalPages - 1);

  const startIdx = inlineCorkboardPage * INLINE_MODAL_POLAROIDS_PER_PAGE;
  const visiblePics = pics.slice(startIdx, startIdx + INLINE_MODAL_POLAROIDS_PER_PAGE);

  const navHtml =
    totalPages > 1
      ? `
        <div class="inline-corkboard-nav">
          <button
            type="button"
            class="inline-corkboard-arrow-btn"
            onclick="changeInlineCorkboardPage(-1)"
            ${inlineCorkboardPage === 0 ? "disabled" : ""}
            aria-label="Previous pictures"
          >
            &#8592; Prev
          </button>
          <span class="inline-corkboard-indicator">
            Corkboard <strong>${inlineCorkboardPage + 1}</strong> of <strong>${totalPages}</strong>
          </span>
          <button
            type="button"
            class="inline-corkboard-arrow-btn"
            onclick="changeInlineCorkboardPage(1)"
            ${inlineCorkboardPage >= totalPages - 1 ? "disabled" : ""}
            aria-label="Next pictures"
          >
            Next &#8594;
          </button>
        </div>
      `
      : "";

  wrap.style.display = "block";
  wrap.innerHTML = `
    <h4>
      <span>${escapeEventHtml(headingText)}</span>
      <span class="notes-count-label">${pics.length} photo${pics.length === 1 ? "" : "s"}</span>
    </h4>
    <div class="polaroid-cork-board meetup-polaroid-board">
      <div class="polaroid-gallery-grid inline-two-col-grid">
            ${visiblePics.map((pol) => buildPolaroidCardHtml(ev, pol, { showReactions: false, allowRemove: true })).join("")}
      </div>
      ${navHtml}
    </div>
  `;
}

function changeInlineCorkboardPage(delta) {
  if (!activeEventModalId) return;
  const ev = eventsList.find((item) => item.id === activeEventModalId);
  if (!ev) return;

  const totalPages = Math.max(
    1,
    Math.ceil((ev.polaroids || []).length / INLINE_MODAL_POLAROIDS_PER_PAGE)
  );
  const nextPage = inlineCorkboardPage + delta;
  if (nextPage < 0 || nextPage >= totalPages) return;

  inlineCorkboardPage = nextPage;

  if (document.getElementById("meetupModalBackdrop")?.classList.contains("open")) {
    renderInlineModalPolaroids(ev, "meetupModalPolaroidsSection", "Pinned Event Pictures");
  }
  if (document.getElementById("liveFloorModalBackdrop")?.classList.contains("open")) {
    renderInlineModalPolaroids(ev, "liveFloorModalPolaroidsSection", "📸 Pinned Floor Pictures");
  }
}

function openMeetupModal(eventId) {
  activeEventModalId = eventId;
  inlineCorkboardEventId = eventId;
  inlineCorkboardPage = 0;
  populateMeetupModal(eventId);
  document.getElementById("meetupModalBackdrop").classList.add("open");
  syncBodyScrollLock();
}

function populateMeetupModal(eventId) {
  const ev = eventsList.find((item) => item.id === eventId);
  if (!ev) return;

  const modalSurface = document.getElementById("meetupModalBackdrop")?.firstElementChild;
  applyEventBackdropToModalSurface(modalSurface, ev);

  const isGoing = Boolean(rsvpMap[ev.id]);
  const totalAttendees = ev.baseAttendees + (isGoing ? 1 : 0);

  document.getElementById("meetupModalCategory").textContent = ev.category;
  document.getElementById("meetupModalTitle").textContent = ev.title;
  syncModalRemoveEventButton("meetupModalTitle", ev);
  document.getElementById("meetupModalDate").textContent = ev.displayDate;
  document.getElementById("meetupModalVenue").textContent = ev.venue;
  document.getElementById("meetupModalSpot").textContent = ev.meetupPoint;

  document.getElementById("modalAttendeeHeadline").textContent =
    `${totalAttendees} Kabanata reader${totalAttendees === 1 ? "" : "s"} attending`;
  document.getElementById("modalRsvpSubtext").textContent = isGoing
    ? "You're on the roll call! Coordinate arrival details below."
    : "Mark your attendance so fellow readers can spot you at the meetup point.";

  const rsvpBtn = document.getElementById("modalRsvpToggleBtn");
  rsvpBtn.classList.toggle("is-going", isGoing);
  rsvpBtn.textContent = isGoing ? "✓ You're Going (Cancel)" : "Mark Attendance";

  renderInlineModalPolaroids(ev, "meetupModalPolaroidsSection", "Pinned Event Pictures");

  const notes = ev.notes || [];
  document.getElementById("modalNotesCount").textContent =
    `${notes.length} note${notes.length === 1 ? "" : "s"}`;

  const feedEl = document.getElementById("modalNotesFeed");
  feedEl.innerHTML = notes.length
    ? notes
        .map(
          (note) => `
          <div class="reader-note-item">
            <div class="reader-note-header">
              <span class="reader-handle">${escapeEventHtml(note.handle)}</span>
              ${note.tag ? `<span class="reader-badge">${escapeEventHtml(note.tag)}</span>` : ""}
            </div>
            <div>${escapeEventHtml(note.text)}</div>
          </div>
        `
        )
        .join("")
    : `<p style="font-size: 0.82rem; color: var(--text-muted);">No meetup notes posted yet—be the first to coordinate!</p>`;
}

function toggleModalRsvp() {
  if (activeEventModalId) toggleEventRsvp(activeEventModalId);
}

function submitMeetupNote(e) {
  e.preventDefault();
  if (!activeEventModalId) return;

  const ev = eventsList.find((item) => item.id === activeEventModalId);
  if (!ev) return;

  let handle = document.getElementById("readerHandleInput").value.trim();
  if (!handle.startsWith("@")) handle = `@${handle}`;
  const tag = document.getElementById("readerArrivalInput").value.trim() || "Meetup Roll Call";
  const text = document.getElementById("meetupNoteInput").value.trim();
  const autoRsvp = document.getElementById("autoRsvpCheckbox").checked;

  if (!text) return;
  if (!ev.notes) ev.notes = [];
  ev.notes.push({ handle, tag, text });
  if (autoRsvp) rsvpMap[ev.id] = true;

  saveEventsBoardState();
  populateMeetupModal(ev.id);
  renderEventsBoard();

  document.getElementById("readerArrivalInput").value = "";
  document.getElementById("meetupNoteInput").value = "";
  showToast(`📌 Meetup note pinned for "${ev.title}"!`);
}

function resetAllBoardFilters() {
  activeEventCategory = "All";
  selectedEventIsoDate = null;
  const bar = document.getElementById("activeDateFilterBar");
  if (bar) bar.classList.remove("visible");
  document.querySelectorAll(".paper-tab-btn").forEach((b) => {
    const isAll = b.dataset.category === "All";
    b.classList.toggle("active", isAll);
    b.setAttribute("aria-pressed", String(isAll));
  });
  renderEventCalendarCard();
  renderEventsBoard();
}

/* Live Floor Feed Modal & Ticker */
function startLiveTickerRotation() {
  if (liveTickerTimer) clearInterval(liveTickerTimer);
  liveTickerTimer = setInterval(() => {
    liveTickerIndex++;
    document.querySelectorAll("[data-live-ticker-event]").forEach((tickerEl) => {
      const evId = tickerEl.getAttribute("data-live-ticker-event");
      const ev = eventsList.find((item) => item.id === evId);
      if (!ev || !ev.floorUpdates || !ev.floorUpdates.length) return;
      const item = ev.floorUpdates[liveTickerIndex % ev.floorUpdates.length];
      const headerEl = tickerEl.querySelector(".live-ticker-header");
      const textEl = tickerEl.querySelector(".live-ticker-text");
      if (headerEl && textEl) {
        headerEl.innerHTML = `<span>📡 Live Floor Ticker • ${escapeEventHtml(item.tag)}</span><span>${escapeEventHtml(item.time)}</span>`;
        textEl.innerHTML = `“${escapeEventHtml(item.text)}” — <strong>${escapeEventHtml(item.handle)}</strong>`;
      }
    });
  }, 4200);
}
function getSelectedLiveFloorPinStyle() {
  return document.getElementById("liveFloorPinStyleSelect")?.value || "red";
}

function ensureLiveFloorPhotoUploader() {
  if (document.getElementById("liveFloorPhotoUploaderBox")) return;

  const msgInput = document.getElementById("liveUpdateMessageInput");
  if (!msgInput) return;

  // Allow broadcasting photos even without a separate text dispatch
  msgInput.removeAttribute("required");

  const fieldWrap =
    msgInput.closest(".paper-form-group, .form-group") || msgInput.parentElement;
  if (!fieldWrap) return;

  const box = document.createElement("div");
  box.id = "liveFloorPhotoUploaderBox";
  box.className = "live-floor-photo-uploader";
  box.innerHTML = `
    <div class="live-floor-photo-header">
      <label for="liveFloorPhotosInput">📸 Pin Live Floor Photos (Optional)</label>
      <select
        id="liveFloorPinStyleSelect"
        class="paper-select live-floor-pin-select"
        aria-label="Choose pin style for floor photos"
      >
        <option value="red">🔴 Red Pushpin</option>
        <option value="brass">🟡 Brass Pin</option>
        <option value="washi">🩹 Washi Tape</option>
      </select>
    </div>

    <div class="live-floor-photo-picker-row">
      <input
        type="file"
        id="liveFloorPhotosInput"
        accept="image/*"
        multiple
        style="display: none;"
      />
      <button
        type="button"
        id="liveFloorAddPhotosBtn"
        class="live-floor-add-photos-btn"
      >
        + Add Floor Snapshots
      </button>
      <span class="live-floor-photo-hint">
        Add Polaroid captions—photos pin straight to this event's corkboard.
      </span>
    </div>

    <div
      id="liveFloorPhotosPreviewList"
      class="staged-polaroids-grid"
      style="display: none;"
    ></div>
  `;

  fieldWrap.insertAdjacentElement("afterend", box);

  document
    .getElementById("liveFloorAddPhotosBtn")
    ?.addEventListener("click", () => {
      document.getElementById("liveFloorPhotosInput")?.click();
    });

  document
    .getElementById("liveFloorPhotosInput")
    ?.addEventListener("change", handleLiveFloorPhotosSelected);

  document
    .getElementById("liveFloorPinStyleSelect")
    ?.addEventListener("change", (e) => {
      const chosen = e.target.value || "red";
      pendingLiveFloorPhotos.forEach((item) => {
        item.pinStyle = chosen;
      });
      renderLiveFloorPhotosPreview();
    });
}

async function handleLiveFloorPhotosSelected(e) {
  const files = Array.from(e.target.files || []);
  if (!files.length) return;

  const chosenPin = getSelectedLiveFloorPinStyle();

  for (let idx = 0; idx < files.length; idx++) {
    const file = files[idx];
    const compressedUrl = await compressImageFileToDataUrl(file, 900, 0.82);
    if (!compressedUrl) continue;

    const cleanName = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]+/g, " ");
    pendingLiveFloorPhotos.push({
      id: `live-pol-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      uploadedImageUrl: compressedUrl,
      caption: cleanName || "Live floor snapshot",
      pinStyle: chosenPin
    });
  }

  renderLiveFloorPhotosPreview();
  e.target.value = "";
}

function updatePendingLiveFloorPhotoCaption(photoId, newCaption) {
  const item = pendingLiveFloorPhotos.find((p) => p.id === photoId);
  if (item) item.caption = newCaption;
}

function removePendingLiveFloorPhoto(photoId) {
  pendingLiveFloorPhotos = pendingLiveFloorPhotos.filter((p) => p.id !== photoId);
  renderLiveFloorPhotosPreview();
}

function renderLiveFloorPhotosPreview() {
  const container = document.getElementById("liveFloorPhotosPreviewList");
  if (!container) return;

  if (!pendingLiveFloorPhotos.length) {
    container.style.display = "none";
    container.innerHTML = "";
    return;
  }

  const chosenPin = getSelectedLiveFloorPinStyle();

  container.style.display = "grid";
  container.innerHTML = pendingLiveFloorPhotos
    .map(
      (item) => `
      <div class="staged-polaroid-item">
        <div class="staged-polaroid-pin-badge ${escapeEventHtml(chosenPin)}" aria-hidden="true"></div>
        <button
          type="button"
          class="staged-polaroid-remove"
          onclick="removePendingLiveFloorPhoto('${item.id}')"
          aria-label="Remove picture"
          title="Remove picture"
        >✕</button>
        <div class="staged-polaroid-thumb">
          <img
            src="${escapeEventHtml(item.uploadedImageUrl)}"
            alt="Live floor Polaroid preview"
          />
        </div>
        <textarea
          class="staged-polaroid-caption"
          rows="2"
          placeholder="Write Polaroid caption..."
          maxlength="90"
          oninput="updatePendingLiveFloorPhotoCaption('${item.id}', this.value); autoResizePolaroidCaption(this);"
        >${escapeEventHtml(item.caption)}</textarea>
      </div>
    `
    )
    .join("");

  container
    .querySelectorAll(".staged-polaroid-caption")
    .forEach(autoResizePolaroidCaption);
}

function openLiveFloorModal(eventId) {
  activeEventModalId = eventId;
  inlineCorkboardEventId = eventId;
  inlineCorkboardPage = 0;
  activeLiveTagFilter = "All";
  pendingLiveFloorPhotos = [];

  ensureLiveFloorPhotoUploader();
  renderLiveFloorPhotosPreview();

  document.querySelectorAll(".live-tag-pill").forEach((btn) => {
    const isAll = btn.dataset.tag === "All";
    btn.classList.toggle("active", isAll);
    btn.setAttribute("aria-pressed", String(isAll));
  });
  populateLiveFloorModal(eventId);
  document.getElementById("liveFloorModalBackdrop").classList.add("open");
  syncBodyScrollLock();
}

function setLiveTagFilter(tag, btnEl) {
  activeLiveTagFilter = tag;
  document.querySelectorAll(".live-tag-pill").forEach((b) => {
    const isMatch = b === btnEl;
    b.classList.toggle("active", isMatch);
    b.setAttribute("aria-pressed", String(isMatch));
  });
  if (activeEventModalId) populateLiveFloorModal(activeEventModalId);
}

function populateLiveFloorModal(eventId) {
  const ev = eventsList.find((item) => item.id === eventId);
  if (!ev) return;

  const modalSurface = document.getElementById("liveFloorModalBackdrop")?.firstElementChild;
  applyEventBackdropToModalSurface(modalSurface, ev);

  const isGoing = Boolean(rsvpMap[ev.id]);
  const readersOnFloor = ev.baseAttendees + (isGoing ? 1 : 0);
  const telemetry = ev.telemetry || { crowdLevel: "Moderate", lastUpdated: "Just now" };

  document.getElementById("liveFloorModalTitle").textContent = ev.title;
  syncModalRemoveEventButton("liveFloorModalTitle", ev);

  document.getElementById("liveFloorModalTitle").textContent = ev.title;
  syncModalRemoveEventButton("liveFloorModalTitle", ev);
  renderLiveFloorTagPills(ev);


  document.getElementById("liveTelemetryChips").innerHTML = `
    <span class="telemetry-chip live-alert">👥 Crowd Level: ${escapeEventHtml(telemetry.crowdLevel)}</span>
    <span class="telemetry-chip">📖 ${readersOnFloor} Active Readers on Floor</span>
    <span class="telemetry-chip">🕒 Updated ${escapeEventHtml(telemetry.lastUpdated)}</span>
  `;

  renderInlineModalPolaroids(ev, "liveFloorModalPolaroidsSection", "📸 Pinned Floor Pictures");


  const allUpdates = ev.floorUpdates || [];
  const filteredUpdates =
    activeLiveTagFilter === "All"
      ? allUpdates
      : allUpdates.filter((u) => u.tag === activeLiveTagFilter);

  const listEl = document.getElementById("liveDispatchesList");
  if (!filteredUpdates.length) {
    listEl.innerHTML = `<p style="font-size: 0.84rem; color: var(--text-muted); padding: 0.75rem;">No floor dispatches in this category yet—post the first update below!</p>`;
    return;
  }

  listEl.innerHTML = filteredUpdates
    .map((upd) => {
      const isUpvoted = Boolean(upvotedUpdatesMap[upd.id]);
      return `
        <div class="live-dispatch-card">
          <div>
            <div class="dispatch-meta-line">
              <span class="reader-handle">${escapeEventHtml(upd.handle)}</span>
              <span class="dispatch-cat-tag">${escapeEventHtml(upd.tag)}</span>
              <span class="dispatch-time">• ${escapeEventHtml(upd.time)}</span>
            </div>
            <p class="dispatch-message">${escapeEventHtml(upd.text)}</p>
          </div>
          <button
            type="button"
            class="upvote-pill-btn ${isUpvoted ? "upvoted" : ""}"
            onclick="toggleFloorUpdateUpvote('${ev.id}', '${upd.id}')"
            title="Confirm helpful floor update"
          >
            <span>▲</span>
            <span>${upd.upvotes}</span>
          </button>
        </div>
      `;
    })
    .join("");
}

function toggleFloorUpdateUpvote(eventId, updateId) {
  const ev = eventsList.find((item) => item.id === eventId);
  if (!ev || !ev.floorUpdates) return;
  const upd = ev.floorUpdates.find((u) => u.id === updateId);
  if (!upd) return;

  if (upvotedUpdatesMap[updateId]) {
    delete upvotedUpdatesMap[updateId];
    upd.upvotes = Math.max(0, upd.upvotes - 1);
  } else {
    upvotedUpdatesMap[updateId] = true;
    upd.upvotes += 1;
  }

  saveEventsBoardState();
  populateLiveFloorModal(eventId);
}

function submitLiveFloorUpdate(e) {
  e.preventDefault();
  if (!activeEventModalId) return;

  const ev = eventsList.find((item) => item.id === activeEventModalId);
  if (!ev) return;

  const selectEl = document.getElementById("liveUpdateTagSelect");
  let tag = selectEl.value;

  if (tag === "__custom__") {
    const customInput = document.getElementById("customLiveCategoryInput");
    const rawCustom = (customInput?.value || "").trim().replace(/\s+/g, " ");
    if (!rawCustom) {
      showToast("✨ Enter a name for your custom category first!");
      customInput?.focus();
      return;
    }

    const existingMatch = getAllLiveCategories(ev).find(
      (c) => c.toLowerCase() === rawCustom.toLowerCase()
    );
    if (existingMatch) {
      tag = existingMatch;
    } else {
      customLiveCategories.push(rawCustom);
      saveStoredData(CUSTOM_LIVE_CATEGORIES_STORAGE_KEY, customLiveCategories);
      tag = rawCustom;
    }

    if (customInput) customInput.value = "";
    renderLiveUpdateCategoryOptions(tag);
  }

  let handle = document.getElementById("liveUpdateHandleInput").value.trim();
  if (!handle) handle = "@kabanata_reader";
  if (!handle.startsWith("@")) handle = `@${handle}`;

  const text = document.getElementById("liveUpdateMessageInput").value.trim();
  const hasPhotos = pendingLiveFloorPhotos.length > 0;

  if (!text && !hasPhotos) {
    showToast("✍️ Write a floor dispatch or add at least one photo!");
    return;
  }

  if (text) {
    if (!ev.floorUpdates) ev.floorUpdates = [];
    ev.floorUpdates.unshift({
      id: `fu-${Date.now()}`,
      tag,
      handle,
      time: "Just now",
      text,
      upvotes: 1
    });
  }

  const uploadedCount = pendingLiveFloorPhotos.length;
  if (hasPhotos) {
    const chosenPin = getSelectedLiveFloorPinStyle();
    const newPolaroids = pendingLiveFloorPhotos.map((item, idx) => ({
      id: `pol-${Date.now()}-${idx}`,
      isUserAdded: true,
      theme: "kapihan-meetup",
      uploadedImageUrl: item.uploadedImageUrl,
      caption: item.caption.trim() || `${ev.title} live snapshot`,
      handle,
      dateStamp: ev.displayDate,
      pinStyle: chosenPin,
      hideReactions: true,
      reactions: { heart: 0, sparkle: 0, book: 0 }
    }));

    if (!ev.polaroids) ev.polaroids = [];
    ev.polaroids.unshift(...newPolaroids);
    inlineCorkboardEventId = ev.id;
    inlineCorkboardPage = 0;
  }

  if (!ev.telemetry) {
    ev.telemetry = { crowdLevel: "Moderate", activeReaders: ev.baseAttendees };
  }
  ev.telemetry.lastUpdated = "Just now";
  liveTickerIndex = 0;

  pendingLiveFloorPhotos = [];
  renderLiveFloorPhotosPreview();
  const fileInput = document.getElementById("liveFloorPhotosInput");
  if (fileInput) fileInput.value = "";

  saveEventsBoardState();
  populateLiveFloorModal(ev.id);
  renderEventsBoard();

  document.getElementById("liveUpdateMessageInput").value = "";

  if (text && hasPhotos) {
    showToast(
      `📡 Broadcasted update & pinned ${uploadedCount} floor photo${uploadedCount === 1 ? "" : "s"}!`
    );
  } else if (hasPhotos) {
    showToast(
      `📸 Pinned ${uploadedCount} floor photo${uploadedCount === 1 ? "" : "s"} by ${handle}!`
    );
  } else {
    showToast(`📡 Live floor update broadcasted under "${tag}" by ${handle}!`);
  }
}


function handleCustomThemeEmojiInput(inputEl) {
  const raw = inputEl.value;
  if (!raw.trim()) {
    inputEl.value = "";
    return;
  }

  const segmenter =
    typeof Intl !== "undefined" && Intl.Segmenter
      ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
      : null;
  const graphemes = segmenter
    ? Array.from(segmenter.segment(raw), (s) => s.segment)
    : Array.from(raw);

  const emojisOnly = graphemes.filter((g) => /\p{Extended_Pictographic}/u.test(g));
  const previous = inputEl.dataset.prevEmoji || "📖";

  if (!emojisOnly.length) {
    inputEl.value = previous;
    return;
  }

  const newlyPicked = emojisOnly.find((g) => g !== previous);
  const chosen = newlyPicked || emojisOnly[emojisOnly.length - 1];
  inputEl.value = chosen;
  inputEl.dataset.prevEmoji = chosen;
}

function finalizeCustomThemeEmojiInput(inputEl) {
  if (!inputEl.value.trim()) {
    const fallback = inputEl.dataset.prevEmoji || "📖";
    inputEl.value = fallback;
    inputEl.dataset.prevEmoji = fallback;
  }
}

function isUserAddedPolaroid(eventId, pol) {
  if (pol.isUserAdded) return true;
  const defEvent = DEFAULT_EVENTS.find((d) => d.id === eventId);
  if (!defEvent) return true;
  return !(defEvent.polaroids || []).some((dPol) => dPol.id === pol.id);
}

function removeUserPolaroid(eventId, polaroidId) {
  const ev = eventsList.find((item) => item.id === eventId);
  if (!ev || !ev.polaroids) return;

  ev.polaroids = ev.polaroids.filter((p) => p.id !== polaroidId);
  saveEventsBoardState();

  if (document.getElementById("polaroidGalleryModalBackdrop")?.classList.contains("open")) {
    populatePolaroidGalleryModal(eventId);
  }
  if (document.getElementById("liveFloorModalBackdrop")?.classList.contains("open")) {
    renderInlineModalPolaroids(ev, "liveFloorModalPolaroidsSection", "📸 Pinned Floor Pictures");
  }
  if (document.getElementById("meetupModalBackdrop")?.classList.contains("open")) {
    renderInlineModalPolaroids(ev, "meetupModalPolaroidsSection", "Pinned Event Pictures");
  }

  renderEventsBoard();
  showToast(`🗑️ Removed Polaroid from "${ev.title}".`);
}


function buildPolaroidCardHtml(ev, pol, { showReactions = true, allowRemove = false } = {}) {
  const pinHtml =
    pol.pinStyle === "washi"
      ? `<div class="washi-tape-strip" style="right: auto; left: 50%; transform: translateX(-50%) rotate(-3deg);" aria-hidden="true"></div>`
      : `<div class="pushpin ${pol.pinStyle === "brass" ? "brass" : "red"}"></div>`;

  const removeBtnHtml =
    allowRemove && isUserAddedPolaroid(ev.id, pol)
      ? `<button
          type="button"
          class="polaroid-remove-btn"
          onclick="removeUserPolaroid('${ev.id}', '${pol.id}')"
          title="Remove your pinned Polaroid"
          aria-label="Remove your pinned Polaroid"
        >✕</button>`
      : "";

  const rx = pol.reactions || { heart: 0, sparkle: 0, book: 0 };
  const heartActive = Boolean(polaroidReactionsMap[`${pol.id}:heart`]);
  const sparkleActive = Boolean(polaroidReactionsMap[`${pol.id}:sparkle`]);
  const bookActive = Boolean(polaroidReactionsMap[`${pol.id}:book`]);

  const reactionsHtml =
    showReactions && !pol.hideReactions
      ? `<div class="polaroid-reactions-bar">
          <button
            type="button"
            class="reaction-chip-btn ${heartActive ? "reacted" : ""}"
            onclick="togglePolaroidReaction('${ev.id}', '${pol.id}', 'heart')"
          >❤️ ${rx.heart}</button>
          <button
            type="button"
            class="reaction-chip-btn ${sparkleActive ? "reacted" : ""}"
            onclick="togglePolaroidReaction('${ev.id}', '${pol.id}', 'sparkle')"
          >✨ ${rx.sparkle}</button>
          <button
            type="button"
            class="reaction-chip-btn ${bookActive ? "reacted" : ""}"
            onclick="togglePolaroidReaction('${ev.id}', '${pol.id}', 'book')"
          >📚 ${rx.book}</button>
        </div>`
      : "";

  return `
    <div class="gallery-polaroid-card">
      ${pinHtml}
      ${removeBtnHtml}
      <div class="polaroid-photo-frame">
        ${renderPolaroidMediaMarkup(pol)}
      </div>
      <p class="polaroid-caption-handwriting">“${escapeEventHtml(pol.caption)}”</p>
      <div class="polaroid-credit-row">
        <span>${escapeEventHtml(pol.handle)}</span>
        <span>${escapeEventHtml(pol.dateStamp || ev.displayDate)}</span>
      </div>
      ${reactionsHtml}
    </div>
  `;
}

function populatePolaroidGalleryModal(eventId) {
  const ev = eventsList.find((item) => item.id === eventId);
  if (!ev) return;

  if (currentCorkboardEventId !== eventId) {
    currentCorkboardEventId = eventId;
    currentCorkboardPage = 0;
  }

  const backdrop = document.getElementById("polaroidGalleryModalBackdrop");
  const modalSurface = backdrop?.firstElementChild;
  if (modalSurface) {
    applyEventBackdropToModalSurface(modalSurface, ev);
    modalSurface.classList.add("nostalgia-archive-modal");
    modalSurface.classList.toggle("pbf-theme", ev.id === "evt-pbf-archive-2026");
    modalSurface.classList.toggle("mibf-theme", ev.id === "evt-mibf-archive-2026");
    if (ev.themePoster) {
      modalSurface.style.setProperty("--event-poster-bg", `url('${ev.themePoster}')`);
    } else {
      modalSurface.style.removeProperty("--event-poster-bg");
    }
  }

  document.getElementById("polaroidGalleryMeta").textContent =
    `📸 EXCLUSIVE MEMORY ARCHIVE • ${ev.displayDate.toUpperCase()} • ${ev.venue.toUpperCase()}`;
  document.getElementById("polaroidGalleryTitle").textContent = ev.title;
  syncModalRemoveEventButton("polaroidGalleryTitle", ev);

  const polaroids = ev.polaroids || [];
  const totalPages = Math.max(1, Math.ceil(polaroids.length / POLAROIDS_PER_CORKBOARD));
  currentCorkboardPage = Math.min(Math.max(0, currentCorkboardPage), totalPages - 1);

  const startIndex = currentCorkboardPage * POLAROIDS_PER_CORKBOARD;
  const visiblePolaroids = polaroids.slice(startIndex, startIndex + POLAROIDS_PER_CORKBOARD);

  const grid = document.getElementById("polaroidGalleryGrid");
  grid.innerHTML = visiblePolaroids
    .map((pol) => buildPolaroidCardHtml(ev, pol, { showReactions: true, allowRemove: true }))
    .join("");

  renderCorkboardPagination(grid, totalPages);
}

function renderCorkboardPagination(gridElement, totalPages) {
  let navBar = document.getElementById("corkboardPaginationBar");
  if (!navBar) {
    navBar = document.createElement("div");
    navBar.id = "corkboardPaginationBar";
    navBar.className = "corkboard-pagination-bar";
    gridElement.insertAdjacentElement("afterend", navBar);
  }

  if (totalPages <= 1) {
    navBar.style.display = "none";
    navBar.innerHTML = "";
    return;
  }

  const dotsHtml = Array.from({ length: totalPages }, (_, idx) => `
    <button
      type="button"
      class="corkboard-dot ${idx === currentCorkboardPage ? "active" : ""}"
      onclick="goToCorkboardPage(${idx})"
      aria-label="Go to corkboard ${idx + 1}"
    ></button>
  `).join("");

  navBar.style.display = "flex";
  navBar.innerHTML = `
    <button
      type="button"
      class="corkboard-nav-btn"
      onclick="changeCorkboardPage(-1)"
      ${currentCorkboardPage === 0 ? "disabled" : ""}
      aria-label="Previous corkboard"
    >
      &#8592; Previous Corkboard
    </button>

    <div class="corkboard-page-status">
      <span>Corkboard <strong>${currentCorkboardPage + 1}</strong> of <strong>${totalPages}</strong></span>
      <div class="corkboard-dots">${dotsHtml}</div>
    </div>

    <button
      type="button"
      class="corkboard-nav-btn"
      onclick="changeCorkboardPage(1)"
      ${currentCorkboardPage >= totalPages - 1 ? "disabled" : ""}
      aria-label="Next corkboard"
    >
      Next Corkboard &#8594;
    </button>
  `;
}

function changeCorkboardPage(delta) {
  if (!currentCorkboardEventId) return;
  const ev = eventsList.find((item) => item.id === currentCorkboardEventId);
  if (!ev) return;

  const totalPages = Math.max(1, Math.ceil((ev.polaroids || []).length / POLAROIDS_PER_CORKBOARD));
  const targetPage = currentCorkboardPage + delta;
  if (targetPage < 0 || targetPage >= totalPages) return;

  currentCorkboardPage = targetPage;
  populatePolaroidGalleryModal(currentCorkboardEventId);
}

function goToCorkboardPage(pageIndex) {
  if (!currentCorkboardEventId) return;
  currentCorkboardPage = pageIndex;
  populatePolaroidGalleryModal(currentCorkboardEventId);
}

document.addEventListener("keydown", (e) => {
  const backdrop = document.getElementById("polaroidGalleryModalBackdrop");
  if (!backdrop || !backdrop.classList.contains("open")) return;
  if (["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement?.tagName)) return;

  if (e.key === "ArrowLeft") changeCorkboardPage(-1);
  if (e.key === "ArrowRight") changeCorkboardPage(1);
});

function togglePolaroidReaction(eventId, polaroidId, reactionType) {
  const ev = eventsList.find((item) => item.id === eventId);
  if (!ev || !ev.polaroids) return;
  const pol = ev.polaroids.find((p) => p.id === polaroidId);
  if (!pol) return;
  if (!pol.reactions) pol.reactions = { heart: 0, sparkle: 0, book: 0 };

  const key = `${polaroidId}:${reactionType}`;
  if (polaroidReactionsMap[key]) {
    delete polaroidReactionsMap[key];
    pol.reactions[reactionType] = Math.max(0, (pol.reactions[reactionType] || 0) - 1);
  } else {
    polaroidReactionsMap[key] = true;
    pol.reactions[reactionType] = (pol.reactions[reactionType] || 0) + 1;
  }

  saveEventsBoardState();
  populatePolaroidGalleryModal(eventId);
}

function loadCustomPolaroidThemes() {
  const saved = loadStoredData(CUSTOM_THEMES_STORAGE_KEY, []);
  customPolaroidThemes = Array.isArray(saved) ? saved : [];
  renderPolaroidThemeOptions();
}

function renderPolaroidThemeOptions(selectedValue = null) {
  const select = document.getElementById("polaroidThemeSelect");
  if (!select) return;

  const currentVal = selectedValue || select.value || "mibf-haul";
  const builtInOptions = `
    <option value="mibf-haul">📖 Book Haul</option>
    <option value="author-signing">✒️ Author Book Signing &amp; Dedication</option>
    <option value="book-sale">🤩 Book Sales &amp; Price Dropdown</option>
    <option value="group-meetup">📸 Group Meetup &amp; Picture with Friends</option>
  `;

  const customOptions = customPolaroidThemes
    .map(
      (t) =>
        `<option value="${escapeEventHtml(t.id)}">${escapeEventHtml(t.icon)} ${escapeEventHtml(t.label)}</option>`
    )
    .join("");

  select.innerHTML = `${builtInOptions}${customOptions}<option value="__custom__">✨ + Add Your Own Theme...</option>`;
  select.value = currentVal;
  handlePolaroidThemeSelectChange(select.value);
}

function handlePolaroidThemeSelectChange(value) {
  const box = document.getElementById("customPolaroidThemeBox");
  const nameInput = document.getElementById("customThemeNameInput");
  if (!box) return;

  const isCustom = value === "__custom__";
  box.style.display = isCustom ? "flex" : "none";
  if (isCustom && nameInput) {
    nameInput.focus();
  }
}

async function submitNewPolaroid(e) {
  e.preventDefault();
  if (!activeEventModalId) return;

  const ev = eventsList.find((item) => item.id === activeEventModalId);
  if (!ev) return;

  let theme = document.getElementById("polaroidThemeSelect").value;
  const caption = document.getElementById("polaroidCaptionInput").value.trim();
  let handle = document.getElementById("polaroidHandleInput").value.trim();
  if (!handle.startsWith("@")) handle = `@${handle}`;
  const pinStyle = document.getElementById("polaroidPinStyleSelect").value;
  const fileInput = document.getElementById("polaroidFileInput");

  if (!caption) return;

  if (theme === "__custom__") {
    const customLabel = document.getElementById("customThemeNameInput").value.trim();
    if (!customLabel) {
      showToast("✨ Enter a name for your custom theme first!");
      document.getElementById("customThemeNameInput").focus();
      return;
    }
    const customIcon = document.getElementById("customThemeIconInput").value.trim() || "📖";
    const customColor =
      document.querySelector('input[name="customThemeColor"]:checked')?.value || "parchment";

    const newCustomTheme = {
      id: `custom-${Date.now()}`,
      label: customLabel,
      icon: customIcon,
      color: customColor
    };

    customPolaroidThemes.push(newCustomTheme);
    saveStoredData(CUSTOM_THEMES_STORAGE_KEY, customPolaroidThemes);
    renderPolaroidThemeOptions(newCustomTheme.id);
    theme = newCustomTheme.id;
  }

  let uploadedDataUrl = null;
  if (fileInput.files && fileInput.files[0]) {
    uploadedDataUrl = await compressImageFileToDataUrl(fileInput.files[0], 900, 0.82);
  }

  if (!ev.polaroids) ev.polaroids = [];
  ev.polaroids.unshift({
    id: `pol-${Date.now()}`,
    theme,
    isUserAdded: true,
    uploadedImageUrl: uploadedDataUrl || null,
    caption,
    handle,
    dateStamp: ev.displayDate,
    pinStyle,
    reactions: { heart: 1, sparkle: 1, book: 1 }
  });

  saveEventsBoardState();

  currentCorkboardEventId = ev.id;
  currentCorkboardPage = 0;

  populatePolaroidGalleryModal(ev.id);
  renderEventsBoard();

  document.getElementById("pinPolaroidForm").reset();
  const iconInput = document.getElementById("customThemeIconInput");
  if (iconInput) {
    iconInput.value = "📖";
    iconInput.dataset.prevEmoji = "📖";
  }
  renderPolaroidThemeOptions(theme);
  showToast(`📸 Pinned memory Polaroid by ${handle} to "${ev.title}"!`);
}

function setPinEventModalMode(isEditing) {
  const backdrop = document.getElementById("pinEventModalBackdrop");
  const headingEl = backdrop?.querySelector("h2, h3");
  const submitBtn = document.querySelector('#pinEventForm button[type="submit"]');

  if (headingEl) {
    if (!headingEl.dataset.defaultText) {
      headingEl.dataset.defaultText = headingEl.textContent.trim();
    }
    headingEl.textContent = isEditing
      ? "Edit Your Pinned Gathering"
      : headingEl.dataset.defaultText;
  }

  if (submitBtn) {
    if (!submitBtn.dataset.defaultText) {
      submitBtn.dataset.defaultText = submitBtn.textContent.trim();
    }
    submitBtn.textContent = isEditing
      ? "Save Gathering Changes"
      : submitBtn.dataset.defaultText;
  }
}

function openPinEventModal() {
  editingEventId = null;
  setPinEventModalMode(false);

  const form = document.getElementById("pinEventForm");
  if (form) form.reset();

  pendingNewEventPhotos = [];
  clearNewEventBgImage();
  toggleNewEventMultiDay(false);

  const dateInput = document.getElementById("newEventDate");
  const timeInput = document.getElementById("newEventTime");
  const endTimeInput = document.getElementById("newEventEndTime");
  const pinSelect = document.getElementById("newEventPinStyle");
  if (dateInput) dateInput.value = "2026-12-27";
  if (timeInput) timeInput.value = "14:00";
  if (endTimeInput) endTimeInput.value = "";
  if (pinSelect) pinSelect.value = "red";

  handleNewEventTimeChange();
  renderNewEventPhotosPreview();
  document.getElementById("pinEventModalBackdrop").classList.add("open");
  syncBodyScrollLock();
}

function openEditEventModal(eventId) {
  const ev = eventsList.find((item) => item.id === eventId);
  if (!ev || !isUserAddedEvent(ev)) return;

  closeEventModal("meetupModalBackdrop");
  closeEventModal("liveFloorModalBackdrop");
  closeEventModal("polaroidGalleryModalBackdrop");

  editingEventId = ev.id;
  setPinEventModalMode(true);

  const form = document.getElementById("pinEventForm");
  if (form) form.reset();

  document.getElementById("newEventTitle").value = ev.title || "";
  document.getElementById("newEventCategory").value = ev.category || "Book Fairs";
  document.getElementById("newEventStatus").value = ev.status || "upcoming";
  document.getElementById("newEventDate").value = ev.isoDate || "2026-12-27";

  const resolvedPin = ev.pinStyle || (ev.pinColor === "brass" ? "brass" : "red");
  const pinSelect = document.getElementById("newEventPinStyle");
  if (pinSelect) pinSelect.value = resolvedPin;

  const isMulti = Boolean(ev.endIsoDate && ev.endIsoDate > ev.isoDate);
  const multiCheckbox = document.getElementById("newEventIsMultiDay");
  if (multiCheckbox) multiCheckbox.checked = isMulti;
  toggleNewEventMultiDay(isMulti);
  if (isMulti) {
    const endDateInput = document.getElementById("newEventEndDate");
    if (endDateInput) {
      endDateInput.value = ev.endIsoDate;
      updateNewEventDurationBadge();
    }
  }

  const timeInput = document.getElementById("newEventTime");
  const endTimeInput = document.getElementById("newEventEndTime");
  if (timeInput) timeInput.value = ev.eventTime || "";
  if (endTimeInput) endTimeInput.value = ev.eventEndTime || "";
  handleNewEventTimeChange();

  document.getElementById("newEventVenue").value = ev.venue || "";
  document.getElementById("newEventSpot").value = ev.meetupPoint || "";

  const resolvedCardStyle =
    ev.cardStyle ||
    (ev.style && ev.style !== "live" && ev.style !== "archive" ? ev.style : "ticket");
  document.getElementById("newEventStyle").value = resolvedCardStyle;

  const firstNote = ev.notes && ev.notes.length ? ev.notes[0] : null;
  document.getElementById("newEventHost").value =
    (firstNote && firstNote.handle) || "@kabanata_reader";
  document.getElementById("newEventNote").value = (firstNote && firstNote.text) || "";

  const existingBgUrl = (ev.customBackdrop && ev.customBackdrop.imageUrl) || ev.themePoster || null;
  if (existingBgUrl) {
    pendingNewEventBgImageUrl = existingBgUrl;
    const savedTheme =
      ev.customBackdrop &&
      (ev.customBackdrop.overlayTheme === "light" || ev.customBackdrop.inkMode === "dark")
        ? "light"
        : "dark";
    const thumbRow = document.getElementById("newEventBgImagePreviewRow");
    if (thumbRow) thumbRow.style.display = "flex";
    setNewEventBgTheme(savedTheme);
  } else {
    clearNewEventBgImage();
  }

  pendingNewEventPhotos = (ev.polaroids || []).map((pol, idx) => ({
    id: pol.id || `edit-pol-${Date.now()}-${idx}`,
    uploadedImageUrl: pol.uploadedImageUrl || pol.image || "",
    caption: pol.caption || "",
    pinStyle: resolvedPin,
    originalPolaroid: structuredClone(pol)
  }));
  renderNewEventPhotosPreview();

  document.getElementById("pinEventModalBackdrop").classList.add("open");
  syncBodyScrollLock();
}


function getSelectedNewEventPinStyle() {
  return document.getElementById("newEventPinStyle")?.value || "red";
}

function handleNewEventPinStyleChange(newPinStyle) {
  pendingNewEventPhotos.forEach((item) => {
    item.pinStyle = newPinStyle;
  });
  renderNewEventPhotosPreview();
}

async function handleNewEventPhotosSelected(e) {
  const files = Array.from(e.target.files || []);
  if (!files.length) return;

  const chosenPin = getSelectedNewEventPinStyle();

  for (let idx = 0; idx < files.length; idx++) {
    const file = files[idx];
    const compressedUrl = await compressImageFileToDataUrl(file, 900, 0.82);
    if (!compressedUrl) continue;

    const cleanName = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]+/g, " ");
    pendingNewEventPhotos.push({
      id: `pending-pol-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      uploadedImageUrl: compressedUrl,
      caption: cleanName || "Event snapshot",
      pinStyle: chosenPin
    });
  }

  renderNewEventPhotosPreview();
  e.target.value = "";
}

function updatePendingEventPhotoCaption(photoId, newCaption) {
  const item = pendingNewEventPhotos.find((p) => p.id === photoId);
  if (item) item.caption = newCaption;
}

function removePendingEventPhoto(photoId) {
  pendingNewEventPhotos = pendingNewEventPhotos.filter((p) => p.id !== photoId);
  renderNewEventPhotosPreview();
}

function autoResizePolaroidCaption(el) {
  if (!el) return;
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight}px`;
}

function renderNewEventPhotosPreview() {
  const container = document.getElementById("newEventPhotosPreviewList");
  if (!container) return;

  if (!pendingNewEventPhotos.length) {
    container.style.display = "none";
    container.innerHTML = "";
    return;
  }

  const chosenPin = getSelectedNewEventPinStyle();

  container.style.display = "grid";
  container.innerHTML = pendingNewEventPhotos
    .map(
      (item) => `
      <div class="staged-polaroid-item">
        <div class="staged-polaroid-pin-badge ${escapeEventHtml(chosenPin)}" aria-hidden="true"></div>
        <button
          type="button"
          class="staged-polaroid-remove"
          onclick="removePendingEventPhoto('${item.id}')"
          aria-label="Remove picture"
          title="Remove picture"
        >✕</button>
        <div class="staged-polaroid-thumb">
          <img
            src="${escapeEventHtml(item.uploadedImageUrl)}"
            alt="Polaroid preview"
            onerror="this.outerHTML = getPolaroidArtworkSvg('${escapeEventHtml(item.originalPolaroid?.theme || "kapihan-meetup")}')"
          />
        </div>
        <textarea
          class="staged-polaroid-caption"
          rows="2"
          placeholder="Write Polaroid caption..."
          maxlength="90"
          oninput="updatePendingEventPhotoCaption('${item.id}', this.value); autoResizePolaroidCaption(this);"
        >${escapeEventHtml(item.caption)}</textarea>
      </div>
    `
    )
    .join("");

  container.querySelectorAll(".staged-polaroid-caption").forEach(autoResizePolaroidCaption);
}


function setNewEventBgTheme(theme) {
  pendingNewEventBgTheme = theme === "light" ? "light" : "dark";

  document.querySelectorAll(".bg-theme-pill").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.bgTheme === pendingNewEventBgTheme);
  });

  const hintEl = document.getElementById("newEventBgThemeHint");
  if (hintEl) {
    hintEl.textContent =
      pendingNewEventBgTheme === "light"
        ? "Warm parchment wash with dark ink."
        : "Deep espresso tint with crisp cream text.";
  }

  updateNewEventBgPreview();
}

function updateNewEventBgPreview() {
  const previewBox = document.getElementById("newEventBgLivePreview");
  if (!previewBox || !pendingNewEventBgImageUrl) return;

  const isLight = pendingNewEventBgTheme === "light";
  previewBox.classList.toggle("is-light-theme", isLight);
  previewBox.classList.toggle("is-dark-theme", !isLight);

  const titleInput = document.getElementById("newEventTitle")?.value.trim();
  const previewTitle = document.getElementById("newEventBgPreviewTitle");
  if (previewTitle) {
    previewTitle.textContent = titleInput || "Literary Gathering";
  }

  previewBox.style.background = isLight
    ? `linear-gradient(180deg, rgba(255, 250, 242, 0.72), rgba(246, 234, 216, 0.86)), url('${pendingNewEventBgImageUrl}') center / cover no-repeat`
    : `linear-gradient(180deg, rgba(24, 12, 8, 0.48), rgba(24, 12, 8, 0.74)), url('${pendingNewEventBgImageUrl}') center / cover no-repeat`;
}

async function handleNewEventBgImageSelected(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;

  const compressedUrl = await compressImageFileToDataUrl(file, 1000, 0.82);
  if (!compressedUrl) return;

  pendingNewEventBgImageUrl = compressedUrl;
  const thumbRow = document.getElementById("newEventBgImagePreviewRow");
  if (thumbRow) thumbRow.style.display = "flex";

  setNewEventBgTheme(pendingNewEventBgTheme);
}

function clearNewEventBgImage() {
  pendingNewEventBgImageUrl = null;
  pendingNewEventBgTheme = "dark";

  const input = document.getElementById("newEventBgImageInput");
  const thumbRow = document.getElementById("newEventBgImagePreviewRow");
  const previewBox = document.getElementById("newEventBgLivePreview");
  if (input) input.value = "";
  if (previewBox) previewBox.style.background = "";
  if (thumbRow) thumbRow.style.display = "none";

  document.querySelectorAll(".bg-theme-pill").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.bgTheme === "dark");
  });
}

function toggleNewEventMultiDay(isMultiDay) {
  const endRow = document.getElementById("newEventEndDateRow");
  const dateLabel = document.getElementById("newEventDateLabel");
  const startInput = document.getElementById("newEventDate");
  const endInput = document.getElementById("newEventEndDate");

  if (dateLabel) {
    dateLabel.textContent = isMultiDay ? "Start Date" : "Event Date";
  }

  if (endRow) {
    endRow.style.display = isMultiDay ? "grid" : "none";
  }

  if (isMultiDay && startInput && endInput) {
    const startIso = startInput.value || "2026-12-27";
    endInput.min = startIso;
    if (!endInput.value || endInput.value <= startIso) {
      endInput.value = addDaysToIsoDate(startIso, 1);
    }
    updateNewEventDurationBadge();
  }

  handleNewEventTimeChange();
}

function handleNewEventDateChange() {
  const startInput = document.getElementById("newEventDate");
  const endInput = document.getElementById("newEventEndDate");
  const isMultiDay = document.getElementById("newEventIsMultiDay")?.checked;

  if (startInput && endInput) {
    const startIso = startInput.value;
    endInput.min = startIso;
    if (isMultiDay && (!endInput.value || endInput.value < startIso)) {
      endInput.value = addDaysToIsoDate(startIso, 1);
    }
    updateNewEventDurationBadge();
  }
}

function handleNewEventEndDateChange() {
  const startInput = document.getElementById("newEventDate");
  const endInput = document.getElementById("newEventEndDate");
  if (startInput && endInput && endInput.value && endInput.value < startInput.value) {
    showToast("📅 End date cannot be earlier than the start date.");
    endInput.value = startInput.value;
  }
  updateNewEventDurationBadge();
}

function updateNewEventDurationBadge() {
  const badge = document.getElementById("newEventDurationBadge");
  const startIso = document.getElementById("newEventDate")?.value;
  const endIso = document.getElementById("newEventEndDate")?.value;
  if (!badge || !startIso) return;

  const days = getEventDurationDays(startIso, endIso);
  badge.textContent = days > 1 ? `📅 ${days}-day gathering` : "📅 Single-day gathering";
}

function handleNewEventTimeChange() {
  const badge = document.getElementById("newEventTimeDurationBadge");
  if (!badge) return;

  const startTime = document.getElementById("newEventTime")?.value || "";
  const endTime = document.getElementById("newEventEndTime")?.value || "";
  const isMultiDay = Boolean(document.getElementById("newEventIsMultiDay")?.checked);

  if (!startTime) {
    badge.textContent = "⏱️ No start time selected";
    return;
  }

  const startFormatted = formatEventTime(startTime);
  if (!endTime) {
    badge.textContent = `⏱️ Starts at ${startFormatted} (add an End Time to show duration)`;
    return;
  }

  const startMins = parseTimeMinutes(startTime);
  const endMins = parseTimeMinutes(endTime);
  const endFormatted = formatEventTime(endTime);

  if (startMins !== null && endMins !== null && endMins > startMins) {
    const durLabel = formatDurationMinutes(endMins - startMins);
    badge.textContent = `⏱️ ${startFormatted} – ${endFormatted} (${durLabel}${isMultiDay ? " daily" : ""})`;
  } else if (!isMultiDay) {
    badge.textContent = "⚠️ End time must be later than the start time";
  } else {
    badge.textContent = `⏱️ ${startFormatted} – ${endFormatted}`;
  }
}

function submitNewPinnedEvent(e) {
  e.preventDefault();

  const title = document.getElementById("newEventTitle").value.trim();
  const category = document.getElementById("newEventCategory").value;
  const status = document.getElementById("newEventStatus").value;
  const isoDate = document.getElementById("newEventDate").value;
  const rawTime = document.getElementById("newEventTime")?.value || "";
  const rawEndTime = document.getElementById("newEventEndTime")?.value || "";
  const venue = document.getElementById("newEventVenue").value.trim();
  const meetupPoint = document.getElementById("newEventSpot").value.trim();
  const style = document.getElementById("newEventStyle").value;
  const chosenPinStyle = getSelectedNewEventPinStyle();
  let hostHandle = document.getElementById("newEventHost").value.trim();
  if (!hostHandle.startsWith("@")) hostHandle = `@${hostHandle}`;
  const noteText = document.getElementById("newEventNote").value.trim();

  if (!title || !isoDate || !venue || !meetupPoint) return;

  const isMultiDay = Boolean(document.getElementById("newEventIsMultiDay")?.checked);
  const rawEndIso = isMultiDay ? document.getElementById("newEventEndDate")?.value || "" : "";

  if (isMultiDay && rawEndIso && rawEndIso < isoDate) {
    showToast("📅 End date cannot be earlier than the start date.");
    return;
  }

  if (!isMultiDay && rawTime && rawEndTime) {
    const sMins = parseTimeMinutes(rawTime);
    const eMins = parseTimeMinutes(rawEndTime);
    if (sMins !== null && eMins !== null && eMins <= sMins) {
      showToast("⏰ End time must be later than the start time.");
      return;
    }
  }

  const endIsoDate = isMultiDay && rawEndIso > isoDate ? rawEndIso : null;
  const formattedDate = formatEventDateRange(isoDate, endIsoDate);
  const formattedTimeRange = formatEventTimeRange(rawTime, rawEndTime);
  const displayDate = formattedTimeRange ? `${formattedDate} • ${formattedTimeRange}` : formattedDate;

  const customBackdrop = pendingNewEventBgImageUrl
    ? {
        mode: "image",
        imageUrl: pendingNewEventBgImageUrl,
        overlayTheme: pendingNewEventBgTheme,
        inkMode: pendingNewEventBgTheme === "light" ? "dark" : "light"
      }
    : null;

  const attachedPolaroids = pendingNewEventPhotos.map((item, idx) => {
    const prev = item.originalPolaroid || {};
    return {
      ...prev,
      id: prev.id || `pol-${Date.now()}-${idx}`,
      isUserAdded: true,
      theme: prev.theme || "kapihan-meetup",
      ...(item.uploadedImageUrl ? { uploadedImageUrl: item.uploadedImageUrl } : {}),
      caption: item.caption.trim() || `${title} snapshot`,
      handle: hostHandle,
      dateStamp: displayDate,
      pinStyle: chosenPinStyle,
      hideReactions: status !== "archive",
      reactions: prev.reactions || { heart: 0, sparkle: 0, book: 0 }
    };
  });

  const existingIndex = editingEventId
    ? eventsList.findIndex((item) => item.id === editingEventId)
    : -1;
  const isEditing = existingIndex !== -1;
  const existingEv = isEditing ? eventsList[existingIndex] : null;

  const tilts = ["neg", "pos", "slight-neg", "slight-pos"];
  const resolvedTilt = existingEv ? existingEv.tilt : tilts[eventsList.length % tilts.length];
  const resolvedId = existingEv ? existingEv.id : `evt-custom-${Date.now()}`;

  const extraCommunityNotes =
    existingEv && Array.isArray(existingEv.notes) ? existingEv.notes.slice(1) : [];
  const mergedNotes = [
    { handle: hostHandle, tag: "Event Organizer", text: noteText },
    ...extraCommunityNotes
  ];

  const finalPolaroids = attachedPolaroids.length
    ? attachedPolaroids
    : status === "archive"
    ? [
        {
          id: `pol-${Date.now()}`,
          isUserAdded: true,
          theme: "kapihan-meetup",
          caption: noteText,
          handle: hostHandle,
          dateStamp: displayDate,
          pinStyle: chosenPinStyle,
          reactions: { heart: 1, sparkle: 0, book: 1 }
        }
      ]
    : [];

  const updatedEvent = {
    ...(existingEv || {}),
    id: resolvedId,
    isUserAdded: true,
    title,
    category,
    status,
    isoDate,
    eventTime: rawTime,
    displayDate,
    venue,
    meetupPoint,
    baseAttendees: existingEv ? existingEv.baseAttendees : 1,
    cardStyle: style,
    style: status === "live" ? "live" : status === "archive" ? "archive" : style,
    tilt: resolvedTilt,
    pinStyle: chosenPinStyle,
    pinColor: chosenPinStyle === "brass" ? "brass" : "red",
    notes: mergedNotes,
    polaroids: finalPolaroids
  };

  if (endIsoDate) {
    updatedEvent.endIsoDate = endIsoDate;
  } else {
    delete updatedEvent.endIsoDate;
  }

  if (rawEndTime) {
    updatedEvent.eventEndTime = rawEndTime;
  } else {
    delete updatedEvent.eventEndTime;
  }

  if (pendingNewEventBgImageUrl && customBackdrop) {
    updatedEvent.themePoster = pendingNewEventBgImageUrl;
    updatedEvent.customBackdrop = customBackdrop;
  } else {
    delete updatedEvent.themePoster;
    delete updatedEvent.customBackdrop;
  }

  if (status === "live") {
    updatedEvent.telemetry = existingEv?.telemetry || {
      crowdLevel: "Light",
      activeReaders: updatedEvent.baseAttendees,
      lastUpdated: "Just now"
    };
    updatedEvent.floorUpdates =
      existingEv?.floorUpdates && existingEv.floorUpdates.length
        ? existingEv.floorUpdates
        : [
            {
              id: `fu-${Date.now()}`,
              tag: "Meetup Spot",
              handle: hostHandle,
              time: "Just now",
              text: noteText,
              upvotes: 1
            }
          ];
  } else {
    delete updatedEvent.telemetry;
    delete updatedEvent.floorUpdates;
  }

  if (isEditing) {
    eventsList[existingIndex] = updatedEvent;
  } else {
    eventsList.push(updatedEvent);
    if (status !== "archive") {
      rsvpMap[resolvedId] = true;
    }
  }

  saveEventsBoardState();

  const [y, m] = isoDate.split("-").map(Number);
  eventCalendarYear = y;
  eventCalendarMonth = m - 1;

  editingEventId = null;
  setPinEventModalMode(false);
  pendingNewEventPhotos = [];
  renderNewEventPhotosPreview();
  clearNewEventBgImage();

  closeEventModal("pinEventModalBackdrop");
  document.getElementById("pinEventForm").reset();
  toggleNewEventMultiDay(false);

  document.getElementById("newEventDate").value = "2026-12-27";
  const timeInput = document.getElementById("newEventTime");
  const endTimeInput = document.getElementById("newEventEndTime");
  const pinSelect = document.getElementById("newEventPinStyle");
  if (timeInput) timeInput.value = "14:00";
  if (endTimeInput) endTimeInput.value = "";
  if (pinSelect) pinSelect.value = "red";
  handleNewEventTimeChange();

  resetAllBoardFilters();
  showToast(
    isEditing
      ? `✏️ Updated "${title}" on the Kabanata corkboard!`
      : `📌 Pinned "${title}" onto the Kabanata corkboard!`
  );
}

function closeEventModal(backdropId) {
  const el = document.getElementById(backdropId);
  if (el) el.classList.remove("open");
  if (backdropId === "pinEventModalBackdrop") {
    editingEventId = null;
    setPinEventModalMode(false);
  }
    if (backdropId === "liveFloorModalBackdrop") {
    pendingLiveFloorPhotos = [];
    renderLiveFloorPhotosPreview();
  }
  if (
    backdropId === "meetupModalBackdrop" ||
    backdropId === "liveFloorModalBackdrop" ||
    backdropId === "polaroidGalleryModalBackdrop"
  ) {
    activeEventModalId = null;
  }
  syncBodyScrollLock();
}

function buildCustomPostitStyleData(ev) {
  if (!ev || !ev.customBackdrop) return { classes: "", styleAttr: "" };

  const custom = ev.customBackdrop;
  const posterUrl = custom.imageUrl || null;

  if (custom.mode === "none" && !posterUrl) {
    return { classes: "", styleAttr: "" };
  }

  const mode = custom.mode || (posterUrl ? "image" : "none");
  const useGrad = mode === "gradient" || mode === "both";
  const useImg = (mode === "image" || mode === "both") && Boolean(posterUrl);

  if (!useGrad && !useImg) {
    return { classes: "", styleAttr: "" };
  }

  const isLightOverlay = Boolean(
    custom.overlayTheme === "light" || custom.inkMode === "dark"
  );
  const startHex = custom.gradStart || "#F7E58B";
  const endHex = custom.gradEnd || "#F3C677";
  const angle = custom.gradAngle || "135deg";

  let bgCss = "";
  if (useImg && useGrad) {
    bgCss = `linear-gradient(${angle}, ${hexToRgba(startHex, 0.78)}, ${hexToRgba(endHex, 0.86)}), url('${posterUrl}') center / cover no-repeat`;
  } else if (useImg) {
    bgCss = isLightOverlay
      ? `linear-gradient(180deg, rgba(255, 250, 242, 0.74), rgba(246, 234, 216, 0.88)), url('${posterUrl}') center / cover no-repeat`
      : `linear-gradient(180deg, rgba(24, 12, 8, 0.52), rgba(24, 12, 8, 0.80)), url('${posterUrl}') center / cover no-repeat`;
  } else {
    bgCss = `linear-gradient(${angle}, ${startHex}, ${endHex})`;
  }

  const inkPref = custom.inkMode || "auto";
  const useLightInk =
    !isLightOverlay &&
    (inkPref === "light" ||
      (inkPref === "auto" &&
        (useImg || (useGrad && (isHexColorDark(startHex) || isHexColorDark(endHex))))));

  const inkClasses = useLightInk
    ? "postit-light-ink custom-bg-light-ink"
    : "postit-dark-ink custom-bg-dark-ink";

  return {
    classes: `has-custom-postit-bg has-custom-bg ${inkClasses}`,
    styleAttr: `style="--custom-postit-bg: ${escapeEventHtml(bgCss)}; --event-poster-bg: url('${escapeEventHtml(posterUrl || "")}');"`
  };
}

function bindNativeTimePickerDropdowns() {
  ["newEventTime", "newEventEndTime"].forEach((id) => {
    const input = document.getElementById(id);
    if (!input || input.dataset.pickerBound) return;
    input.dataset.pickerBound = "true";

    input.addEventListener("click", () => {
      if (typeof input.showPicker === "function") {
        try {
          input.showPicker();
        } catch (_) {}
      }
    });
  });
}

function openPolaroidGalleryModal(eventId) {
  activeEventModalId = eventId;
  currentCorkboardEventId = eventId;
  currentCorkboardPage = 0;

  const backdrop = document.getElementById("polaroidGalleryModalBackdrop");
  if (!backdrop) return;

  populatePolaroidGalleryModal(eventId);
  backdrop.classList.add("open");
  backdrop.setAttribute("aria-hidden", "false");
  syncBodyScrollLock();
}

function isUserAddedPolaroid(eventId, pol) {
  if (!pol) return false;
  if (pol.isUserAdded) return true;
  const defEvent = DEFAULT_EVENTS.find((d) => d.id === eventId);
  if (!defEvent) return true;
  return !(defEvent.polaroids || []).some((dPol) => dPol.id === pol.id);
}

function buildPolaroidCardHtml(ev, pol, { showReactions = true, allowRemove = false } = {}) {
  const pinHtml =
    pol.pinStyle === "washi"
      ? `<div class="washi-tape-strip" style="right: auto; left: 50%; transform: translateX(-50%) rotate(-3deg);" aria-hidden="true"></div>`
      : `<div class="pushpin ${pol.pinStyle === "brass" ? "brass" : "red"}"></div>`;

  const removeBtnHtml =
    allowRemove && isUserAddedPolaroid(ev.id, pol)
      ? `<button
          type="button"
          class="polaroid-remove-btn"
          onclick="removeUserPolaroid('${ev.id}', '${pol.id}')"
          title="Remove your pinned Polaroid"
          aria-label="Remove your pinned Polaroid"
        >✕</button>`
      : "";

  const rx = pol.reactions || { heart: 0, sparkle: 0, book: 0 };
  const heartActive = Boolean(polaroidReactionsMap[`${pol.id}:heart`]);
  const sparkleActive = Boolean(polaroidReactionsMap[`${pol.id}:sparkle`]);
  const bookActive = Boolean(polaroidReactionsMap[`${pol.id}:book`]);

  const reactionsHtml =
    showReactions && !pol.hideReactions
      ? `<div class="polaroid-reactions-bar">
          <button
            type="button"
            class="reaction-chip-btn ${heartActive ? "reacted" : ""}"
            onclick="togglePolaroidReaction('${ev.id}', '${pol.id}', 'heart')"
          >❤️ ${rx.heart}</button>
          <button
            type="button"
            class="reaction-chip-btn ${sparkleActive ? "reacted" : ""}"
            onclick="togglePolaroidReaction('${ev.id}', '${pol.id}', 'sparkle')"
          >✨ ${rx.sparkle}</button>
          <button
            type="button"
            class="reaction-chip-btn ${bookActive ? "reacted" : ""}"
            onclick="togglePolaroidReaction('${ev.id}', '${pol.id}', 'book')"
          >📚 ${rx.book}</button>
        </div>`
      : "";

  return `
    <div class="gallery-polaroid-card">
      ${pinHtml}
      ${removeBtnHtml}
      <div class="polaroid-photo-frame">
        ${renderPolaroidMediaMarkup(pol)}
      </div>
      <p class="polaroid-caption-handwriting">“${escapeEventHtml(pol.caption)}”</p>
      <div class="polaroid-credit-row">
        <span>${escapeEventHtml(pol.handle)}</span>
        <span>${escapeEventHtml(pol.dateStamp || ev.displayDate)}</span>
      </div>
      ${reactionsHtml}
    </div>
  `;
}

function populatePolaroidGalleryModal(eventId) {
  const ev = eventsList.find((item) => item.id === eventId);
  if (!ev) return;

  if (currentCorkboardEventId !== eventId) {
    currentCorkboardEventId = eventId;
    currentCorkboardPage = 0;
  }

  const backdrop = document.getElementById("polaroidGalleryModalBackdrop");
  const modalSurface = backdrop?.firstElementChild;
  if (modalSurface) {
    if (typeof applyEventBackdropToModalSurface === "function") {
      applyEventBackdropToModalSurface(modalSurface, ev);
    }
    modalSurface.classList.add("nostalgia-archive-modal");
    modalSurface.classList.toggle("pbf-theme", ev.id === "evt-pbf-archive-2026");
    modalSurface.classList.toggle("mibf-theme", ev.id === "evt-mibf-archive-2026");
    if (ev.themePoster) {
      modalSurface.style.setProperty("--event-poster-bg", `url('${ev.themePoster}')`);
    } else {
      modalSurface.style.removeProperty("--event-poster-bg");
    }
  }

  const metaEl = document.getElementById("polaroidGalleryMeta");
  if (metaEl) {
    metaEl.textContent = `📸 EXCLUSIVE MEMORY ARCHIVE • ${ev.displayDate.toUpperCase()} • ${ev.venue.toUpperCase()}`;
  }

  const titleEl = document.getElementById("polaroidGalleryTitle");
  if (titleEl) {
    titleEl.textContent = ev.title;
    syncModalRemoveEventButton("polaroidGalleryTitle", ev);
  }

  const polaroids = ev.polaroids || [];
  const totalPages = Math.max(1, Math.ceil(polaroids.length / POLAROIDS_PER_CORKBOARD));
  currentCorkboardPage = Math.min(Math.max(0, currentCorkboardPage), totalPages - 1);

  const startIndex = currentCorkboardPage * POLAROIDS_PER_CORKBOARD;
  const visiblePolaroids = polaroids.slice(startIndex, startIndex + POLAROIDS_PER_CORKBOARD);

  const grid = document.getElementById("polaroidGalleryGrid");
  if (!grid) return;

  grid.innerHTML = visiblePolaroids
    .map((pol) => buildPolaroidCardHtml(ev, pol, { showReactions: true, allowRemove: true }))
    .join("");

  renderCorkboardPagination(grid, totalPages);
}

function renderCorkboardPagination(gridElement, totalPages) {
  let navBar = document.getElementById("corkboardPaginationBar");
  if (!navBar) {
    navBar = document.createElement("div");
    navBar.id = "corkboardPaginationBar";
    navBar.className = "corkboard-pagination-bar";
    gridElement.insertAdjacentElement("afterend", navBar);
  }

  if (totalPages <= 1) {
    navBar.style.display = "none";
    navBar.innerHTML = "";
    return;
  }

  const dotsHtml = Array.from({ length: totalPages }, (_, idx) => `
    <button
      type="button"
      class="corkboard-dot ${idx === currentCorkboardPage ? "active" : ""}"
      onclick="goToCorkboardPage(${idx})"
      aria-label="Go to corkboard ${idx + 1}"
    ></button>
  `).join("");

  navBar.style.display = "flex";
  navBar.innerHTML = `
    <button
      type="button"
      class="corkboard-nav-btn"
      onclick="changeCorkboardPage(-1)"
      ${currentCorkboardPage === 0 ? "disabled" : ""}
      aria-label="Previous corkboard"
    >
      &#8592; Previous Corkboard
    </button>

    <div class="corkboard-page-status">
      <span>Corkboard <strong>${currentCorkboardPage + 1}</strong> of <strong>${totalPages}</strong></span>
      <div class="corkboard-dots">${dotsHtml}</div>
    </div>

    <button
      type="button"
      class="corkboard-nav-btn"
      onclick="changeCorkboardPage(1)"
      ${currentCorkboardPage >= totalPages - 1 ? "disabled" : ""}
      aria-label="Next corkboard"
    >
      Next Corkboard &#8594;
    </button>
  `;
}

function changeCorkboardPage(delta) {
  if (!currentCorkboardEventId) return;
  const ev = eventsList.find((item) => item.id === currentCorkboardEventId);
  if (!ev) return;

  const totalPages = Math.max(1, Math.ceil((ev.polaroids || []).length / POLAROIDS_PER_CORKBOARD));
  const targetPage = currentCorkboardPage + delta;
  if (targetPage < 0 || targetPage >= totalPages) return;

  currentCorkboardPage = targetPage;
  populatePolaroidGalleryModal(currentCorkboardEventId);
}

function goToCorkboardPage(pageIndex) {
  if (!currentCorkboardEventId) return;
  currentCorkboardPage = pageIndex;
  populatePolaroidGalleryModal(currentCorkboardEventId);
}

function togglePolaroidReaction(eventId, polaroidId, reactionType) {
  const ev = eventsList.find((item) => item.id === eventId);
  if (!ev || !ev.polaroids) return;
  const pol = ev.polaroids.find((p) => p.id === polaroidId);
  if (!pol) return;
  if (!pol.reactions) pol.reactions = { heart: 0, sparkle: 0, book: 0 };

  const key = `${polaroidId}:${reactionType}`;
  if (polaroidReactionsMap[key]) {
    delete polaroidReactionsMap[key];
    pol.reactions[reactionType] = Math.max(0, (pol.reactions[reactionType] || 0) - 1);
  } else {
    polaroidReactionsMap[key] = true;
    pol.reactions[reactionType] = (pol.reactions[reactionType] || 0) + 1;
  }

  saveEventsBoardState();
  populatePolaroidGalleryModal(eventId);
}

/* ==========================================================================
   SCRAPBOOK EPHEMERA & CUSTOM PNG STICKERS
   ========================================================================== */
const CUSTOM_BOARD_PNG_STICKERS = [
  // Example PNG slots — automatically appear once you save matching PNGs in Frontend/assets/stickers/
  {
    src: "assets/stickers/star.png",
    alt: "Glossy star sticker",
    layer: "front",
    top: "14px",
    left: "30.5%",
    width: "54px",
    rotate: "-12deg"
  },
  {
    src: "assets/stickers/girl.png",
    alt: "girl",
    layer: "front",
    bottom: "24px",
    right: "28%",
    width: "120px",
    rotate: "9deg"
  },
  {
  src: "assets/stickers/snoopy.png",
  alt: "Snoopy sticker",
  layer: "front",
  top: "44%",
  left: "63%",
  width: "52px",
  rotate: "14deg"
}, 
{
  src: "assets/stickers/girl_reading.png",
  alt: "Girl reading sticker",
  layer: "front",
  top: "63%",
  right: "2%",
  width: "80px",
  rotate: "14deg"
},  
{
  src: "assets/stickers/left_corner.png",
  alt: "corner sticker",
  layer: "back",
  bottom: "0%",
  left: "0%", 
  width: "400px"
}, 
{
  src: "assets/stickers/right_corner.png",
  alt: "corner sticker",
  layer: "back",
  bottom: "0%",
  right: "0%", 
  width: "400px"
}, 
{
  src: "assets/stickers/branch.png",
  alt: "corner sticker",
  layer: "back",
  top: "40%", 
  left: "0%", 
  width: "300px"
},  
{
  src: "assets/stickers/top_right.png",
  alt: "corner sticker",
  layer: "back",
  top: "0%", 
  right: "0%", 
  width: "300px"
}, 
{
  src: "assets/stickers/top_left.png",
  alt: "corner sticker",
  layer: "back",
  top: "0%", 
  left: "0%", 
  width: "400px"
}, 
{
  src: "assets/stickers/fairy.png",
  alt: "fairy",
  layer: "back",
  hideOnCompact: true, 
  bottom: "10%", 
  left: "5%", 
  width: "300px"
}, 
{
  src: "assets/stickers/stars.png",
  alt: "stars",
  layer: "back",
  bottom: "15%", 
  left: "3%", 
  width: "100px"
}, 
{
  src: "assets/stickers/stars.png",
  alt: "stars",
  layer: "back",
  bottom: "24%", 
  left: "3%", 
  width: "100px",
  rotate: "14deg"
}, 
{
  src: "assets/stickers/stars.png",
  alt: "stars",
  layer: "back",
  bottom: "34%", 
  left: "5%", 
  width: "100px",
  rotate: "19deg"
}, 
{
  src: "assets/stickers/fae.png",
  alt: "fae",
  layer: "back",
  bottom: "50%", 
  left: "15%", 
  width: "100px"
}
];

function getBuiltInScrapbookEphemeraMarkup() {
  return {
    back: `
      <!-- Kabanata Bookshop Receipt Slip (tucked behind bottom-left gap) -->
      <div
        class="scrapbook-ephemera-item ephemera-receipt-slip ephemera-hide-mobile"
        style="bottom: 18px; left: 18px; --ephemera-rot: -4deg;"
        aria-hidden="true"
      >
      </div>

      <!-- Vintage Admit-One Literary Ticket (bottom right) -->
      <div
        class="scrapbook-ephemera-item ephemera-hide-mobile"
        style="bottom: 16px; right: 20px; width: 146px; --ephemera-rot: 5deg;"
        aria-hidden="true"
      >
        <svg viewBox="0 0 180 76" xmlns="http://www.w3.org/2000/svg">
          <path d="M8,4 H172 V24 A10,10 0 0,0 172,52 V72 H8 V52 A10,10 0 0,0 8,24 Z" fill="#F4C2C2" stroke="#5E2724" stroke-width="2"/>
          <line x1="132" y1="6" x2="132" y2="70" stroke="#5E2724" stroke-width="1.5" stroke-dasharray="4 3"/>
          <rect x="14" y="11" width="110" height="54" fill="none" stroke="#5E2724" stroke-width="1"/>
          <text x="69" y="28" font-family="Georgia, serif" font-size="10" font-weight="bold" fill="#5E2724" text-anchor="middle">KABANATA FAIR</text>
          <text x="69" y="43" font-family="monospace" font-size="12" font-weight="bold" fill="#23120B" text-anchor="middle">ADMIT ONE</text>
          <text x="69" y="57" font-family="monospace" font-size="8" fill="#5E2724" text-anchor="middle">MANILA • EST. 2026</text>
          <text x="152" y="43" font-family="monospace" font-size="13" font-weight="bold" fill="#5E2724" text-anchor="middle" transform="rotate(-90 152 38)">NO. 027</text>
        </svg>
      </div>
    `,
    front: `
      <!-- Glossy Puffy Star Button Charm (top-left edge) -->
      <div
        class="scrapbook-ephemera-item ephemera-glossy-charm"
        style="top: 10px; left: 12px; width: 52px; --ephemera-rot: -14deg;"
        aria-hidden="true"
      >
        <svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="starResin" cx="35%" cy="30%" r="65%">
              <stop offset="0%" stop-color="#FFF6B3"/>
              <stop offset="55%" stop-color="#F4C430"/>
              <stop offset="100%" stop-color="#C88A14"/>
            </radialGradient>
          </defs>
          <path d="M40 6 L49 27 L72 29 L54 44 L60 67 L40 55 L20 67 L26 44 L8 29 L31 27 Z" fill="url(#starResin)" stroke="#FFFDF9" stroke-width="2.5" stroke-linejoin="round"/>
          <ellipse cx="32" cy="24" rx="7" ry="3.5" transform="rotate(-25 32 24)" fill="#FFFFFF" opacity="0.7"/>
          <circle cx="36" cy="40" r="2.2" fill="#8C5808"/>
          <circle cx="44" cy="40" r="2.2" fill="#8C5808"/>
        </svg>
      </div>

      <!-- Cherry Wax Seal (below star) -->
      <div
        class="scrapbook-ephemera-item ephemera-glossy-charm ephemera-hide-mobile"
        style="top: 66px; left: 8px; width: 42px; --ephemera-rot: 8deg;"
        aria-hidden="true"
      >
        <svg viewBox="0 0 70 70" xmlns="http://www.w3.org/2000/svg">
          <path d="M35 5 C44 4, 52 9, 59 15 C65 22, 67 31, 64 40 C62 49, 56 58, 47 62 C38 66, 27 65, 19 60 C11 54, 6 45, 6 35 C6 25, 11 16, 19 10 C24 7, 29 5, 35 5 Z" fill="#8E2421"/>
          <circle cx="35" cy="35" r="20" fill="none" stroke="#B84A46" stroke-width="2.5"/>
          <text x="35" y="42" font-family="Georgia, serif" font-size="22" font-weight="bold" fill="#F7D794" text-anchor="middle">K</text>
        </svg>
      </div>


      <!-- Glossy Puffy Heart Button Charm (bottom-left edge) -->
      <div
        class="scrapbook-ephemera-item ephemera-glossy-charm"
        style="bottom: 14px; left: 10px; width: 46px; --ephemera-rot: -10deg;"
        aria-hidden="true"
      >
        <svg viewBox="0 0 80 76" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="heartResin" cx="35%" cy="28%" r="68%">
              <stop offset="0%" stop-color="#FFD1DC"/>
              <stop offset="55%" stop-color="#D94E67"/>
              <stop offset="100%" stop-color="#8A1F36"/>
            </radialGradient>
          </defs>
          <path d="M40 68 C40 68 8 47 8 24 C8 12 18 5 28 5 C34 5 38 8 40 13 C42 8 46 5 52 5 C62 5 72 12 72 24 C72 47 40 68 40 68 Z" fill="url(#heartResin)" stroke="#FFFDF9" stroke-width="2.5"/>
          <ellipse cx="24" cy="18" rx="6" ry="3" transform="rotate(-30 24 18)" fill="#FFFFFF" opacity="0.72"/>
          <circle cx="36" cy="33" r="2.2" fill="#FFFDF9"/>
          <circle cx="44" cy="33" r="2.2" fill="#FFFDF9"/>
        </svg>
      </div>
    `
  };
}

function buildCustomPngStickersMarkup(targetLayer) {
  return CUSTOM_BOARD_PNG_STICKERS.filter((s) => (s.layer || "front") === targetLayer)
    .map((s) => {
      const posStyles = [
        s.top ? `top: ${s.top};` : "",
        s.bottom ? `bottom: ${s.bottom};` : "",
        s.left ? `left: ${s.left};` : "",
        s.right ? `right: ${s.right};` : "",
        s.width ? `width: ${s.width};` : "width: 60px;",
        `--ephemera-rot: ${s.rotate || "0deg"};`
      ]
        .filter(Boolean)
        .join(" ");

      const compactClass = s.hideOnCompact ? "ephemera-hide-compact" : "";

      return `
        <div class="scrapbook-ephemera-item ${compactClass}" style="${posStyles}" aria-hidden="true">
          <img
            src="${escapeEventHtml(s.src)}"
            alt="${escapeEventHtml(s.alt || "Scrapbook sticker")}"
            class="scrapbook-png-sticker"
            onerror="this.parentElement.remove()"
          />
        </div>
      `;
    })
    .join("");
}

function renderCorkboardEphemera() {
  const board = document.getElementById("corkboardSurface");
  if (!board) return;

  const visibleCount = getFilteredEvents().length;
  const isCompact = visibleCount <= 2 || board.offsetHeight < 780;
  board.classList.toggle("is-compact-corkboard", isCompact);

  board.querySelectorAll(".corkboard-ephemera-layer").forEach((el) => el.remove());

  const builtIn = getBuiltInScrapbookEphemeraMarkup();

  const backLayer = document.createElement("div");
  backLayer.className = "corkboard-ephemera-layer ephemera-back";
  backLayer.innerHTML = builtIn.back + buildCustomPngStickersMarkup("back");

  const frontLayer = document.createElement("div");
  frontLayer.className = "corkboard-ephemera-layer ephemera-front";
  frontLayer.innerHTML = builtIn.front + buildCustomPngStickersMarkup("front");

  board.prepend(backLayer);
  board.appendChild(frontLayer);
}


function initEventsCorkboardPage() {
  if (!document.getElementById("eventsCardsGrid")) return;
  loadEventsBoardState();
  loadCustomPolaroidThemes();
  loadCustomLiveCategories();
  renderEventCalendarCard();
  renderEventsBoard();
  renderCorkboardEphemera();
  startLiveTickerRotation();
  bindNativeTimePickerDropdowns();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initEventsCorkboardPage);
} else {
  initEventsCorkboardPage();
}

window.addEventListener("resize", () => {
  requestAnimationFrame(drawRedYarnConnections);
});





