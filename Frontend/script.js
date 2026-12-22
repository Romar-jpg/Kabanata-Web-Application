/* ==========================================================================
   KABANATA APPLICATION SCRIPT
   Covers: Home, Explore & Shop, Backend Sync, Book Modals, and Events Tab
   ========================================================================== */

const API_BASE_URL = "http://localhost:5109/api";
const ACTIVE_USER_HANDLE = "@kabanata_reader";
const EVENTS_STORAGE_KEY = "kabanata_events_board_v2";

/* ==================== 1. BACKEND SYNC (ASP.NET CORE / SQLITE) ==================== */
async function syncWithBackend() {
  try {
    // 1. Load books & persisted reviews from SQLite
    const booksRes = await fetch(`${API_BASE_URL}/books`);
    if (booksRes.ok) {
      const dbBooks = await booksRes.json();
      dbBooks.forEach(dbBook => {
        const formattedReviews = (dbBook.reviews || []).map(r => {
          const stars = "★".repeat(r.rating) + "☆".repeat(5 - r.rating);
          return `"${r.comment}" — ${r.handle} (${stars})`;
        });

        const existing = booksData.find(b => b.id === dbBook.slug);
        if (existing) {
          if (formattedReviews.length > 0) existing.reviews = formattedReviews;
        } else {
          booksData.push({
            id: dbBook.slug,
            title: dbBook.title,
            author: dbBook.author,
            publisher: dbBook.publisher,
            language: dbBook.language,
            format: dbBook.format,
            trope: dbBook.trope,
            rating: dbBook.rating,
            trending: dbBook.trending,
            marketType: dbBook.marketType,
            price: dbBook.price,
            condition: dbBook.condition,
            seller: dbBook.seller,
            image: dbBook.image,
            fallbackBg: dbBook.fallbackBg,
            synopsis: dbBook.synopsis,
            reviews: formattedReviews
          });
        }
      });
    }

    // 2. Load saved TBR shelf items from SQLite
    const shelfRes = await fetch(`${API_BASE_URL}/shelf?handle=${encodeURIComponent(ACTIVE_USER_HANDLE)}`);
    if (shelfRes.ok) {
      const shelfItems = await shelfRes.json();
      tbrSet = new Set(shelfItems.map(item => item.book?.slug).filter(Boolean));
    }

    renderTrendingMarquee();
    filterBooks();
    updateShelfCounter();
  } catch {
    console.warn("Backend offline — running with local starter data.");
  }
}

/* ==================== 2. BOOK DATABASE & SPOTLIGHT WORKS ==================== */
const trendingBooksData = [
  {
    id: "trend-reaping",
    title: "Sunrise on the Reaping",
    author: "Suzanne Collins",
    publisher: "Scholastic",
    language: "English",
    format: "Novel",
    trope: "Dystopian",
    rating: 4.50,
    trending: 1,
    marketType: "sale",
    price: 705.28,
    seller: "Fully Booked Official",
    image: "https://covers.openlibrary.org/b/isbn/9781546171461-L.jpg?default=false",
    fallbackBg: "linear-gradient(145deg, #5E2724, #23120B)",
    synopsis: "Twenty-four years before Katniss Everdeen's games, sixteen-year-old Haymitch Abernathy is reaped from District 12 for the 50th Hunger Games—the Second Quarter Quell—where twice as many tributes face the Capitol's deadliest arena.",
    reviews: [
      '"Haymitch\'s Quarter Quell story hits harder than any return to Panem yet." — @district12_ph',
      '"Everyone at our campus book club is talking about the movie and rereading this!" — @kabanata_club'
    ]
  },
  {
    id: "trend-hailmary",
    title: "Project Hail Mary",
    author: "Andy Weir",
    publisher: "Ballantine Books",
    language: "English",
    format: "Novel",
    trope: "Sci-Fi",
    rating: 4.51,
    trending: 2,
    marketType: "sale",
    price: 961.98,
    seller: "Fully Booked Official",
    image: "https://covers.openlibrary.org/b/isbn/9780593395561-L.jpg?default=false",
    fallbackBg: "linear-gradient(145deg, #2C3E50, #23120B)",
    synopsis: "Ryland Grace wakes up from a coma aboard an interstellar spacecraft light-years from Earth with amnesia—and slowly realizes he is humanity's lone hope to stop an extinction-level threat to the Sun.",
    reviews: [
      '"The best space friendship in sci-fi. Unputdownable from chapter one." — @scifi_mnl',
      '"Back on everyone\'s TBR after the film adaptation!" — @taft_reader'
    ]
  },
  {
    id: "trend-harmony",
    title: "A Court of Splintered Harmony",
    author: "Sarah J. Maas",
    publisher: "Bloomsbury",
    language: "English",
    format: "Novel",
    trope: "Romantasy",
    rating: 3.75,
    trending: 3,
    marketType: "sale",
    price: 795.23,
    seller: "Fully Booked Official",
    image: "assets/acosh.jpg",
    fallbackBg: "linear-gradient(145deg, #76332F, #23120B)",
    synopsis: "As Koschei the Deathless stirs deep within the continent, fragile alliances across Prythian are tested, forcing old allies and bitter rivals to mend their fractured bond before darkness consumes them all.",
    reviews: [
      '"The ACOTAR return BookTok has been waiting years for!" — @romantasy_ph',
      '"High stakes, Valkyrie sisterhood, and non-stop tension." — @sinta_reads'
    ]
  },
  {
    id: "trend-isleofteeth",
    title: "Isle of Teeth",
    author: "Tessa Barbosa",
    publisher: "Simon & Schuster",
    language: "English",
    format: "Novel",
    trope: "Dark Fantasy",
    rating: 4.04,
    trending: 4,
    marketType: "swap",
    condition: "Pre-Loved (Like New)",
    seller: "@manila_fantasy",
    image: "assets/isle-of-teeth.jpg",
    fallbackBg: "linear-gradient(145deg, #3E1F14, #23120B)",
    synopsis: "Drawing on Philippine colonial history and Mary Shelley's Frankenstein, Matiu infiltrates the Songi resistance to capture Calyx—a revenant stitched together and abandoned by his father—only for their fates to intertwine.",
    reviews: [
      '"A haunting, anti-colonial Filipina dark fantasy." — @pinoy_fantasy',
      '"Calyx and Matiu\'s dynamic stays with you long after the final page." — @bookworm_mnl'
    ]
  },
  {
    id: "trend-calamity",
    title: "The Calamity Club",
    author: "Kathryn Stockett",
    publisher: "Spiegel & Grau",
    language: "English",
    format: "Novel",
    trope: "Historical Fiction",
    rating: 4.59,
    trending: 5,
    marketType: "sale",
    price: 1090.33,
    seller: "@BlackOxford",
    image: "assets/the-calamity-club.jpg",
    fallbackBg: "linear-gradient(145deg, #8C583A, #23120B)",
    synopsis: "A bold, bighearted, and riotously funny novel about a sisterhood of unbreakable women who risk everything to take control of their fates.",
    reviews: [
      '"Enjoyable, but dragged at times for me" — @kape_at_libro',
      '"What a masterpiece." — @manila_lit'
    ]
  },
  {
    id: "trend-exhalation",
    title: "Exhalation",
    author: "Ted Chiang",
    publisher: "Penguin SEA",
    language: "English",
    format: "Novel",
    trope: "Science Fiction",
    rating: 4.26,
    trending: 6,
    marketType: "swap",
    condition: "Pre-Loved (Good)",
    seller: "@chiang_lover",
    image: "assets/exhalation.jpg",
    fallbackBg: "linear-gradient(145deg, #4E5438, #23120B)",
    synopsis: "An alien scientist who uncovers a creeping existential truth: their air-powered civilization is slowly running out of usable pressure as their closed world moves toward thermodynamic equilibrium",
    reviews: [
      '"If you are looking for incredibly original sci-fi short stories, look no further" — @emily_books',
      '"Ted Chiang is the master of the short form" — @iskolar_reads'
    ]
  }
];

const pinoyLitShowcaseData = [
  {
    id: "pinoy-thousand-colours",
    title: "A Sky of a Thousand Colours",
    author: "Angeli E. Dumatol",
    publisher: "Penguin Random House SEA",
    year: "2025",
    badge: "NEW RELEASE",
    themeCategory: "Contemporary & Art",
    language: "English",
    format: "Novel",
    trope: "Contemporary Mystery",
    rating: 4.0,
    marketType: "sale",
    price: 545,
    seller: "Fully Booked Official",
    image: "assets/asotc.jpg",
    fallbackBg: "linear-gradient(145deg, #76332F, #23120B)",
    synopsis: "A year after winning the renowned Gawad Likha competition for young artists, visual arts prodigy Jet vanishes without a trace. Retracing his steps through unfinished artworks, his friends Gwen and Jasper uncover secrets about the competition that forever changed their lives.",
    reviews: [
      '"A heartfelt love letter to young Filipino artists and friendship." — @sining_reads'
    ]
  },
  {
    id: "pinoy-black-salt",
    title: "Black Salt Queen",
    author: "Samantha Bansil",
    publisher: "Bindery Books",
    year: "2025",
    badge: "DEBUT AUTHOR",
    themeCategory: "Folklore & Myth",
    language: "English",
    format: "Novel",
    trope: "Pre-Colonial Fantasy",
    rating: 3.84,
    marketType: "sale",
    price: 680,
    seller: "Avenida Books Official",
    image: "assets/black-salt-queen.jpg",
    fallbackBg: "linear-gradient(145deg, #3E1F14, #23120B)",
    synopsis: "Rooted in pre-colonial Philippine history and worldbuilding, Black Salt Queen follows the Gatdula dynasty of the island nation of Maynara—where powerful women rule, elemental magic shapes politics, and no victory comes without betrayal.",
    reviews: [
      '"Lush pre-colonial Filipino worldbuilding with fierce court intrigue." — @pinoy_fantasy'
    ]
  },
  {
    id: "pinoy-manila-ave",
    title: "Tales from Manila Ave.",
    author: "Patrick Joseph Caoile",
    publisher: "Sundress Publications",
    year: "2025",
    badge: "DEBUT COLLECTION",
    themeCategory: "Contemporary & Art",
    language: "English",
    format: "Short Stories",
    trope: "Urban Slice-of-Life",
    rating: 4.8,
    marketType: "swap",
    condition: "Pre-Loved (Like New)",
    seller: "@taft_reader",
    image: "assets/tfma.png",
    fallbackBg: "linear-gradient(145deg, #8C583A, #23120B)",
    synopsis: "In this debut short fiction collection, neighbors along Manila Avenue gather to swap meals and stories while workers, sons, and daughters navigate faith, migration, and changing family ties.",
    reviews: [
      '"Warm, grounded, and unmistakably Manileño." — @manila_lit'
    ]
  },
  {
    id: "pinoy-versus",
    title: "Versus: Mga Kuwento",
    author: "DJ Ellamil",
    publisher: "Ateneo University Press",
    year: "2026",
    badge: "2026 MIBF PICK",
    themeCategory: "Tagalog & Social Realism",
    language: "Filipino / Tagalog",
    format: "Short Stories",
    trope: "Social Realism",
    rating: 4.7,
    marketType: "sale",
    price: 420,
    seller: "Ateneo Press Official",
    image: "https://img.fablecdn.net/images/cdn.fable.co/covers/9786214484683.jpg?w=3000",
    fallbackBg: "linear-gradient(145deg, #5E2724, #23120B)",
    synopsis: "Isang bagong koleksiyon ng mga maikling kuwento sa wikang Filipino mula sa Ateneo University Press na sumisiyasat sa mga personal at panlipunang tunggalian ng makabagong Pilipino.",
    reviews: [
      '"A fresh and bold perspective in contemporary Filipino literature! A must-read!" — @panitikan_ph'
    ]
  },
  {
    id: "pinoy-sociedad-manananggal",
    title: "Ang Sociedad ng mga Manananggal",
    author: "Alvin Yapan",
    publisher: "UP Press (Writers Series 2026)",
    year: "2026",
    badge: "2026 RELEASE",
    themeCategory: "Speculative & Sci-Fi",
    language: "Filipino / Tagalog",
    format: "Novel",
    trope: "Folklore Satire",
    rating: 5.0,
    marketType: "sale",
    price: 600,
    seller: "UP Press Official",
    image: "https://press.up.edu.ph/wp-content/uploads/2026/09/Ang-Sociedad-ng-mga-Manananggal.webp",
    fallbackBg: "linear-gradient(145deg, #2C3E50, #23120B)",
    synopsis: "Bahagi ng The Philippine Writers Series 2026 ng UP Press, sinusundan ng nobelang ito ang tunggalian ng Sociedad Científica at RF Health Foundation sa pagkakakitaan ng katutubong kababalaghan at imortalidad.",
    reviews: [
      '"A brilliant mix of Filipino mythology and satire commentary" — @diliman_readers'
    ]
  },
  {
    id: "ella",
    title: "Ella Arcangel: Lupa at Dugo",
    author: "Julius Villanueva",
    publisher: "Komiket",
    language: "Tagalog",
    badge: "POPULAR COMICS", 
    format: "Komiks",
    trope: "Komiks & Indie",
    themeCategory: "Komiks & Indie",
    rating: 3.20,
    trending: 2,
    marketType: "sale",
    price: 380,
    seller: "Komiket Store",
    image: "assets/book2.png",
    fallbackBg: "linear-gradient(145deg, #5E2724, #23120B)",
    synopsis: "In the slums of Barangay Masikap, young mambabarang Ella Arcangel protects her community from engkantos, aswang, and corrupt forces lurking in the shadows.",
    reviews: [
      '"Raw, socially grounded, and visually stunning Pinoy komiks." — @komiks_ph',
      '"Ella is an unforgettable heroine!" — @juan_reads'
    ]
  },
  {
    id: "mamasusan",
    title: "Ang mga Kaibigan ni Mama Susan",
    author: "Bob Ong",
    publisher: "Visprint",
    language: "Tagalog",
    format: "Novel",
    trope: "Folklore & Myth",
    badge: "CLASSIC HORROR", 
    themeCategory: "Mystery/Horror",
    rating: 4.0,
    trending: 3,
    marketType: "swap",
    condition: "Pre-Loved (Like New)",
    seller: "@pup_bibliophile",
    image: "assets/book3.jpg",
    fallbackBg: "linear-gradient(145deg, #23120B, #76332F)",
    synopsis: "Told through the diary entries of college student Galo, a routine trip back to his grandmother's provincial home spirals into creeping dread and occult ritual.",
    reviews: [
      '"The ending gave me chills for days. Peak Pinoy folk horror." — @gabi_ng_lagim',
      '"Classic Bob Ong humor slowly turning into pure terror." — @bookworm_mnl'
    ]
  },
];


const booksData = [
  {
    id: "gasp",
    title: "The End Comes Without a Gasp",
    author: "Trish Shishikura",
    publisher: "Penguin SEA",
    language: "English",
    format: "Novel",
    trope: "Campus Life",
    rating: 4.8,
    trending: 1,
    marketType: "sale",
    price: 495,
    seller: "Fully Booked Official",
    image: "assets/book1.jpg",
    fallbackBg: "linear-gradient(145deg, #2C3E50, #5E2724)",
    synopsis: "An atmospheric contemporary novel tracing memory, quiet heartbreak, and the unspoken distance between people navigating life in Manila and beyond.",
    reviews: [
      '"Lyrical, haunting, and impossible to put down." — @sinta_reads',
      '"One of the strongest Filipino debut voices in recent memory." — @manila_lit'
    ]
  },
  
  {
    id: "mamasusan",
    title: "Ang mga Kaibigan ni Mama Susan",
    author: "Bob Ong",
    publisher: "Visprint",
    language: "Tagalog",
    format: "Novel",
    trope: "Horror",
    rating: 4.9,
    trending: 3,
    marketType: "swap",
    condition: "Pre-Loved (Like New)",
    seller: "@pup_bibliophile",
    image: "assets/book3.jpg",
    fallbackBg: "linear-gradient(145deg, #23120B, #76332F)",
    synopsis: "Told through the diary entries of college student Galo, a routine trip back to his grandmother's provincial home spirals into creeping dread and occult ritual.",
    reviews: [
      '"The ending gave me chills for days. Peak Pinoy folk horror." — @gabi_ng_lagim',
      '"Classic Bob Ong humor slowly turning into pure terror." — @bookworm_mnl'
    ]
  },
  {
    id: "ground",
    title: "A View from the Ground",
    author: "Atom Araullo",
    publisher: "Anvil",
    language: "English",
    format: "Non-Fiction",
    trope: "Non-Fiction",
    rating: 4.8,
    trending: 4,
    marketType: "sale",
    price: 425,
    seller: "Anvil Publishing Official",
    image: "assets/book4.jpg",
    fallbackBg: "linear-gradient(145deg, #4E5438, #23120B)",
    synopsis: "A gripping collection of field dispatches, essays, and behind-the-scenes reflections from frontlines, disaster zones, and marginalized Filipino communities.",
    reviews: [
      '"Compassion and journalism woven together seamlessly." — @journ_student',
      '"Essential reading to understand contemporary Philippine realities." — @kabanata_club'
    ]
  },
  {
    id: "trese",
    title: "Trese Vol. 1: Murder on Balete Drive",
    author: "Budjette Tan & Kajo Baldisimo",
    publisher: "Visprint",
    language: "English",
    format: "Komiks",
    trope: "Mythology",
    rating: 4.9,
    trending: 5,
    marketType: "sale",
    price: 350,
    seller: "Avenida Books Official",
    image: "assets/book5.jpg",
    fallbackBg: "linear-gradient(145deg, #23120B, #5E2724)",
    synopsis: "When the police are baffled by supernatural crimes in Manila, they call Alexandra Trese—a detective navigating deals with tikbalang, aswang, and elemental clans.",
    reviews: [
      '"The gold standard of modern Philippine urban fantasy." — @balete_watch',
      '"Every case feels steeped in authentic Manila street lore." — @trese_fan'
    ]
  },
  {
    id: "janus",
    title: "Si Janus Sílang at ang Tiyanak ng Tábon",
    author: "Edgar Calabia Samar",
    publisher: "Adarna",
    language: "Tagalog",
    format: "Novel",
    trope: "Mythology",
    rating: 4.8,
    trending: 6,
    marketType: "swap",
    condition: "Pre-Loved",
    seller: "@sitio_badua",
    image: "assets/book6.jpg",
    fallbackBg: "linear-gradient(145deg, #8C583A, #23120B)",
    synopsis: "After every other player in an online RPG tournament dies mysteriously, teenager Janus discovers that ancient Philippine mythological beings are hunting him in the real world.",
    reviews: [
      '"A masterclass in blending gaming culture with Pinoy folklore!" — @cs_reader',
      '"Couldn\'t stop turning the pages until 3 AM." — @tala_reads'
    ]
  },
  {
    id: "dekada",
    title: "Dekada '70",
    author: "Lualhati Bautista",
    publisher: "Anvil",
    language: "Tagalog",
    format: "Novel",
    trope: "Historical",
    rating: 4.9,
    trending: 7,
    marketType: "library",
    seller: "Community Archive",
    image: "assets/book7.jpg",
    fallbackBg: "linear-gradient(145deg, #76332F, #23120B)",
    synopsis: "Amanda Bartolome navigates motherhood, marriage, and political awakening as her five sons come of age during the turbulent Martial Law years in the Philippines.",
    reviews: [
      '"Timeless, courageous, and deeply moving." — @history_ph',
      '"Every Filipino student should read this at least once." — @lit_major'
    ]
  },
  {
    id: "abnkkbsnplako",
    title: "ABNKKBSNPLAko?!",
    author: "Bob Ong",
    publisher: "Visprint",
    language: "Taglish",
    format: "Novel",
    trope: "Campus Life",
    rating: 4.7,
    trending: 8,
    marketType: "sale",
    price: 295,
    seller: "Visprint Archive Partner",
    image: "assets/book8.jpg",
    fallbackBg: "linear-gradient(145deg, #8C583A, #5E2724)",
    synopsis: "A hilarious and nostalgic look back at Filipino public school life—from terror teachers and cafeteria chaos to college survival.",
    reviews: [
      '"Pure nostalgia from elementary to college days." — @iskolar_reads',
      '"Still makes me laugh out loud on every reread." — @pinoy_humor'
    ]
  },
  {
    id: "mythologyclass",
    title: "The Mythology Class",
    author: "Arnold Arre",
    publisher: "Adarna",
    language: "English",
    format: "Komiks",
    trope: "Mythology",
    rating: 4.9,
    trending: 9,
    marketType: "swap",
    condition: "Collector's Paperback",
    seller: "@upd_komiks",
    image: "assets/book9.jpg",
    fallbackBg: "linear-gradient(145deg, #4E5438, #342113)",
    synopsis: "UP Diliman student Nicole Lacson answers a mysterious summons and teams up with fellow students to capture escaped engkantos roaming Metro Manila.",
    reviews: [
      '"A landmark graphic novel that inspired a generation of creators." — @komiket_fan',
      '"Warm, adventurous, and proudly Filipino." — @diliman_reader'
    ]
  }
];

/* Extra author spotlight & upcoming mini-works for hover popover and modal support */
const extraSpotlightBooks = {
  bata: {
    id: "bata",
    title: "Bata, Bata... Pa'no Ka Ginawa?",
    author: "Lualhati Bautista",
    publisher: "Anvil",
    language: "Tagalog",
    format: "Novel",
    rating: 4.9,
    marketType: "library",
    image: "assets/bbpkg.png",
    fallbackBg: "linear-gradient(145deg, #5E2724, #23120B)",
    synopsis: "Lea Bustamante balances single motherhood, career, and activism while challenging traditional expectations placed on Filipino women.",
    reviews: ['"A feminist classic in Philippine literature." — @lit_ph']
  },
  gapo: {
    id: "gapo",
    title: "GAPÔ",
    author: "Lualhati Bautista",
    publisher: "Anvil",
    language: "Tagalog",
    format: "Novel",
    rating: 4.8,
    marketType: "library",
    image: "assets/gapo.jpg",
    fallbackBg: "linear-gradient(145deg, #8C583A, #23120B)",
    synopsis: "Set in Olongapo near the former US naval base, Michael Taylor Jr. confronts identity, colonial legacy, and dignity.",
    reviews: ['"Sharp, poignant, and unforgettable." — @pinoy_classics']
  },
  desaparesidos: {
    id: "desaparesidos",
    title: "Desaparesidos",
    author: "Lualhati Bautista",
    publisher: "Anvil",
    language: "Tagalog",
    format: "Novel",
    rating: 4.9,
    marketType: "library",
    image: "assets/desaparesidos.jpg",
    fallbackBg: "linear-gradient(145deg, #76332F, #23120B)",
    synopsis: "A gripping story of activists searching for their missing loved ones and reckoning with the personal cost of resistance.",
    reviews: ['"Heart-wrenching and masterfully written." — @manila_reads']
  },
  landscapes: {
    id: "landscapes",
    title: "Landscapes of Feeling",
    author: "Danton Remoto",
    image: "assets/landscapes.jpg",
    publisher: "Penguin SEA",
    language: "English",
    format: "Non-Fiction",
    rating: 4.9,
    marketType: "library",
    fallbackBg: "linear-gradient(145deg, #5E2724, #23120B)",
    synopsis: "Over the last thirty years, Danton Remoto has offered comfort and consistency to his readers through his travel essays in some of the biggest Filipino newspapers. Landscapes of Feeling stitches them together in a patchwork quilt, dyed in the hues of déjà vu.",
    reviews: ['"Journey into the forgotten places of memory and the blazing present." — Penguin Books SEA']
  },
  vineofhearts: {
    id: "vineofhearts",
    title: "Vine of Hearts",
    author: "Julie Soto",
    publisher: "Forever / Grand Central",
    language: "English",
    format: "Novel",
    rating: 4.6,
    marketType: "library",
    image: "assets/vine_of_hearts.jpg",
    fallbackBg: "linear-gradient(145deg, #4E5438, #23120B)",
    synopsis: "Return to a world sparkling with dark magic and desire in The Evermore Trilogy #2—the sequel to Rose in Chains, where Briony Rosewood must navigate the powerful Hearst family's court.",
    reviews: ['"Expected publication: December 1, 2026 — Rated 4.64/5 by early ARC readers." — @romantasy_ph']
  },
  firesofdecember: {
    id: "firesofdecember",
    title: "The Fires of December",
    author: "Brandon Sanderson",
    publisher: "Tor Publishing Group",
    language: "English",
    format: "Novel",
    rating: 4.9,
    marketType: "library",
    image: "assets/fires_of_december.jpg",
    fallbackBg: "linear-gradient(145deg, #5E2724, #23120B)",
    synopsis: "In this standalone Cosmere novel told by Hoid, a young woman named December discovers a devastating plague threatening a forgotten land sustained by colorful rivers of demon blood.",
    reviews: ['"Expected publication: December 8, 2026 — Standalone Cosmere adventure." — @cosmere_mnl']
  }
};

/* ==================== 3. SHARED STORAGE & APP STATE ==================== */
function loadStoredData(key, fallback) {
  try {
    const savedData = localStorage.getItem(key);
    return savedData !== null ? JSON.parse(savedData) : fallback;
  } catch (error) {
    console.warn(`Could not load ${key}:`, error);
    return fallback;
  }
}

function saveStoredData(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (error) {
    console.warn(`Could not save ${key}:`, error);
  }
}

const savedTBR = loadStoredData("kabanata_tbr", ["ella", "mamasusan"]);
const savedCart = loadStoredData("kabanata_cart", [
  { id: "gasp", title: "The End Comes Without a Gasp", price: 495 }
]);

let tbrSet = new Set(Array.isArray(savedTBR) ? savedTBR : ["ella", "mamasusan"]);
let cartList = Array.isArray(savedCart)
  ? savedCart
  : [{ id: "gasp", title: "The End Comes Without a Gasp", price: 495 }];

const storedReviews = loadStoredData("kabanata_reviews", {});
let savedBookReviews =
  storedReviews && typeof storedReviews === "object" && !Array.isArray(storedReviews)
    ? storedReviews
    : {};

function applySavedReviews(book) {
  if (Array.isArray(savedBookReviews[book.id])) {
    book.reviews = [...savedBookReviews[book.id]];
  }
}

trendingBooksData.forEach(applySavedReviews);
pinoyLitShowcaseData.forEach(applySavedReviews);
booksData.forEach(applySavedReviews);
Object.values(extraSpotlightBooks).forEach(applySavedReviews);


booksData.forEach(applySavedReviews);
Object.values(extraSpotlightBooks).forEach(applySavedReviews);

let currentPopoverBookId = null;
let hidePopoverTimer = null;

function updateShelfCounter() {
  const total = tbrSet.size + cartList.length;
  const countEl = document.getElementById("shelfCount");
  if (countEl) countEl.textContent = total;
}

function syncBodyScrollLock() {
  const anyModalOpen = Boolean(
    document.querySelector(".modal-overlay.active, .events-modal-backdrop.open")
  );
  document.body.classList.toggle("modal-open", anyModalOpen);
}

function showToast(msg) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}

/* ==================== 4. PAGE NAVIGATION & AUTHOR EXPLORE ==================== */
const PAGE_ROUTES = {
  home: "index.html",
  explore: "explore.html",
  events: "events.html",
  blogs: "blogs.html"
};

function switchTab(tab) {
  forceHidePopover();
  const targetUrl = PAGE_ROUTES[tab] || "index.html";
  window.location.href = targetUrl;
}

function exploreAuthorBooks(authorName) {
  forceHidePopover();
  window.location.href = `explore.html?author=${encodeURIComponent(authorName)}`;
}

/* ==================== 5. HOME MARQUEE, SHOWCASE CAROUSEL & TRIVIA ==================== */
function renderTrendingMarquee() {
  const track = document.getElementById("trendingTrack");
  if (!track) return;
  const trendingBooks = trendingBooksData;

  const buildGroupHTML = (isDuplicate) => {
    return `<ul class="group" ${isDuplicate ? 'aria-hidden="true"' : ''}>` +
      trendingBooks.map(b => `
        <li class="card-item">
          <a href="#book-${b.id}" class="card-link" ${isDuplicate ? 'tabindex="-1"' : ''}
             onmouseenter="showBookPopover(event, '${b.id}')"
             onmouseleave="scheduleHidePopover()"
             onclick="openBookModal('${b.id}'); return false;">
            <div class="cover-frame" style="background: ${b.fallbackBg};">
              ${b.image ? `<img src="${b.image}" alt="${b.title} book cover" class="card-image" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">` : ''}
              <div class="cover-fallback" style="display: ${b.image ? 'none' : 'flex'};">
                <span class="fallback-pub">${b.publisher}</span>
                <span class="fallback-title">${b.title}</span>
              </div>
            </div>
            <p class="book-title">"${b.title}"</p>
            <p class="book-author">${b.author}</p>
          </a>
        </li>
      `).join("") +
    `</ul>`;
  };

  track.innerHTML = buildGroupHTML(false) + buildGroupHTML(true);
}

function filterShowcase(category, btnEl) {
  const row = document.getElementById("showcaseRow");
  if (!row) return;

  if (btnEl) {
    document.querySelectorAll(".pub-pill").forEach(p => p.classList.remove("active"));
    btnEl.classList.add("active");
  }

  const filtered = category === "All"
    ? pinoyLitShowcaseData
    : pinoyLitShowcaseData.filter(b => b.themeCategory === category);

  row.innerHTML = filtered.map(book => `
    <div class="showcase-card"
         onmouseenter="showBookPopover(event, '${book.id}')"
         onmouseleave="scheduleHidePopover()"
         onclick="openBookModal('${book.id}')">
      <div class="showcase-cover-wrap">
        <span class="showcase-badge">${book.badge}</span>
        <img src="${book.image}" alt="${book.title}"
             onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
        <div class="showcase-fallback" style="display:none; background:${book.fallbackBg};">
          <span>${book.title}</span>
        </div>
      </div>
      <div class="showcase-meta">
        <span class="showcase-theme-tag">${book.themeCategory}</span>
        <h4 class="showcase-book-title">${book.title}</h4>
        <p class="showcase-book-author">by <strong>${book.author}</strong> · ${book.publisher}</p>
      </div>
    </div>
  `).join("");

  updateShowcaseArrows();
}

function scrollShowcase(direction) {
  const row = document.getElementById("showcaseRow");
  if (!row) return;
  const scrollAmount = row.clientWidth * 0.85;
  row.scrollBy({ left: direction * scrollAmount, behavior: "smooth" });
  setTimeout(updateShowcaseArrows, 350);
}

function updateShowcaseArrows() {
  const row = document.getElementById("showcaseRow");
  const prevBtn = document.getElementById("showcasePrevBtn");
  const nextBtn = document.getElementById("showcaseNextBtn");
  if (!row || !prevBtn || !nextBtn) return;

  const canScroll = row.scrollWidth > row.clientWidth + 8;
  prevBtn.classList.toggle("hidden", !canScroll || row.scrollLeft <= 5);
  nextBtn.classList.toggle("hidden", !canScroll || row.scrollLeft + row.clientWidth >= row.scrollWidth - 5);
}

const triviaFacts = [
  "Jose Rizal's original manuscript of Noli Me Tangere was printed in Berlin in 1887 with financial help from Dr. Maximo Viola.",
  "Doctrina Christiana (1593) was the earliest printed book in the Philippines, written in Spanish and Tagalog (both Latin script and Baybayin).",
  "Filipino Komiks pioneer Tony Velasquez created 'Kenkoy' in 1929, earning him the title Father of Tagalog Komiks.",
  "Budjette Tan and Kajo Baldisimo's 'Trese' started as an indie photocopied komik before becoming an international animated series!"
];
let triviaIdx = 0;

function nextHomeTrivia() {
  triviaIdx = (triviaIdx + 1) % triviaFacts.length;
  const triviaEl = document.getElementById("homeTriviaText");
  if (triviaEl) triviaEl.textContent = triviaFacts[triviaIdx];
}

function updateReleaseCountdowns() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  document.querySelectorAll("[data-release-date]").forEach(el => {
    const rawDate = el.getAttribute("data-release-date");
    const target = new Date(`${rawDate}T00:00:00`);
    if (Number.isNaN(target.getTime())) return;

    const diffDays = Math.ceil((target - today) / (1000 * 60 * 60 * 24));
    const formattedDate = target.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    });

    if (diffDays > 1) {
      el.textContent = `⏳ ${diffDays}d left • ${formattedDate}`;
    } else if (diffDays === 1) {
      el.textContent = `🔥 Tomorrow • ${formattedDate}`;
    } else if (diffDays === 0) {
      el.textContent = `🎉 Out Today!`;
    } else {
      el.textContent = `✓ Released • ${formattedDate}`;
    }
  });
}

/* ==================== 6. GLIDE-IN BOOK POPOVER ==================== */
function getBookById(id) {
  return trendingBooksData.find(b => b.id === id) ||
         pinoyLitShowcaseData.find(b => b.id === id) ||
         booksData.find(b => b.id === id) ||
         searchedBooks.find(b => b.id === id) ||
         extraSpotlightBooks[id];
}

function formatBookSynopsisHTML(rawText) {
  if (!rawText || rawText === "No available synopsis.") {
    return "No available synopsis.";
  }

  const decoder = document.createElement("textarea");
  decoder.innerHTML = rawText;
  let cleaned = decoder.value;

  cleaned = cleaned
    .replace(/<\/p>\s*<p[^>]*>/gi, "\n\n")
    .replace(/<br\s*\/?>\s*<br\s*\/?>/gi, "\n\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?p[^>]*>/gi, "\n\n");

  cleaned = cleaned.replace(/<(?!\/?(?:b|strong|i|em)\b)[^>]+>/gi, "");

  const paragraphs = cleaned
    .split(/\n{2,}/)
    .map(p => p.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);

  if (paragraphs.length === 0) return "No available synopsis.";

  return paragraphs.map(p => `<p>${p}</p>`).join("");
}

function renderSynopsisText(element, text) {
  const isMissing = !text || text === "No available synopsis.";
  element.classList.toggle("empty-synopsis", isMissing);

  if (isMissing) {
    element.textContent = "No available synopsis.";
    return;
  }

  if (element.id === "modalBookSynopsis") {
    element.innerHTML = formatBookSynopsisHTML(text);
  } else {
    const temp = document.createElement("div");
    temp.innerHTML = formatBookSynopsisHTML(text);
    element.textContent = temp.textContent.replace(/\s+/g, " ").trim();
  }
}

function renderStarRating(rating) {
  const score = Math.max(0, Math.min(5, Number(rating) || 0));
  const fillPct = ((score / 5) * 100).toFixed(1);
  return `
    <span class="star-meter" aria-label="Rated ${score} out of 5">
      <span class="star-meter-base">★★★★★</span>
      <span class="star-meter-fill" style="width: ${fillPct}%;">★★★★★</span>
    </span>
  `;
}



function showBookPopover(event, bookId) {
  cancelHidePopover();
  const book = getBookById(bookId);
  if (!book) return;

  currentPopoverBookId = bookId;
  const popover = document.getElementById("book-hover-popover");
  if (!popover) return;

  document.getElementById("popTags").innerHTML = `
    <span class="pop-tag">${book.publisher}</span>
    <span class="pop-tag format">${book.format}</span>
  `;
  document.getElementById("popLang").textContent = book.language;
  document.getElementById("popTitle").textContent = book.title;
  document.getElementById("popAuthor").textContent = `by ${book.author}`;
  document.getElementById("popRating").innerHTML = `${renderStarRating(book.rating)} <span>(${book.rating})</span>`;
  renderSynopsisText(document.getElementById("popSynopsis"), book.synopsis);
  document.getElementById("popReviews").innerHTML = book.reviews
    .map(r => `<div class="pop-review-item">${r}</div>`)
    .join("");

  const tbrBtn = document.getElementById("popTbrBtn");
  if (tbrSet.has(book.id)) {
    tbrBtn.textContent = "✓ Saved on TBR Shelf";
    tbrBtn.classList.add("added");
  } else {
    tbrBtn.textContent = "+ Add to TBR Shelf";
    tbrBtn.classList.remove("added");
  }

  const shopBtn = document.getElementById("popShopBtn");
  if (book.marketType === "sale") {
    shopBtn.textContent = `Buy ₱${book.price}`;
    shopBtn.style.display = "inline-block";
  } else if (book.marketType === "swap") {
    shopBtn.textContent = "Propose Swap";
    shopBtn.style.display = "inline-block";
  } else {
    shopBtn.style.display = "none";
  }

  const targetRect = event.currentTarget.getBoundingClientRect();
  popover.classList.add("visible");

  const popWidth = 320;
  const popHeight = popover.offsetHeight || 340;
  const margin = 14;

  let left = targetRect.right + margin;
  if (left + popWidth > window.innerWidth - margin) {
    left = targetRect.left - popWidth - margin;
  }
  if (left < margin) {
    left = Math.max(margin, Math.min(window.innerWidth - popWidth - margin, targetRect.left));
  }

  let top = targetRect.top;
  if (top + popHeight > window.innerHeight - margin) {
    top = window.innerHeight - popHeight - margin;
  }
  if (top < 76) top = 76;

  popover.style.left = `${left}px`;
  popover.style.top = `${top}px`;
}

function scheduleHidePopover() {
  hidePopoverTimer = setTimeout(() => {
    forceHidePopover();
  }, 220);
}

function cancelHidePopover() {
  if (hidePopoverTimer) {
    clearTimeout(hidePopoverTimer);
    hidePopoverTimer = null;
  }
}

function forceHidePopover() {
  const popover = document.getElementById("book-hover-popover");
  if (popover) popover.classList.remove("visible");
}

function toggleCurrentPopoverTBR() {
  if (!currentPopoverBookId) return;
  toggleTBR(currentPopoverBookId);
  const tbrBtn = document.getElementById("popTbrBtn");
  if (tbrSet.has(currentPopoverBookId)) {
    tbrBtn.textContent = "✓ Saved on TBR Shelf";
    tbrBtn.classList.add("added");
  } else {
    tbrBtn.textContent = "+ Add to TBR Shelf";
    tbrBtn.classList.remove("added");
  }
}

function handlePopoverShopAction() {
  if (!currentPopoverBookId) return;
  const book = getBookById(currentPopoverBookId);
  if (!book) return;
  if (book.marketType === "sale") {
    addToCart(book.id);
  } else if (book.marketType === "swap") {
    showToast(`Swap request draft opened for "${book.title}"!`);
  }
}

/* ==================== 7. TBR SHELF, CART & DRAWER ==================== */
async function toggleTBR(bookId) {
  const book = getBookById(bookId);
  if (!book) return;

  if (tbrSet.has(bookId)) {
    tbrSet.delete(bookId);
    showToast(`Removed "${book.title}" from TBR Shelf`);
  } else {
    tbrSet.add(bookId);
    showToast(`Added "${book.title}" to your TBR Shelf!`);
  }

  saveStoredData("kabanata_tbr", [...tbrSet]);
  updateShelfCounter();
  filterBooks();

  try {
    await fetch(`${API_BASE_URL}/shelf/toggle`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userHandle: ACTIVE_USER_HANDLE,
        bookSlug: book.id,
        title: book.title,
        author: book.author,
        publisher: book.publisher,
        image: book.image || ""
      })
    });
  } catch {
    console.warn("TBR saved locally only (backend offline).");
  }
}

function addToCart(bookId) {
  const book = getBookById(bookId);
  if (!book) return;

  if (!cartList.some(item => item.id === bookId)) {
    cartList.push({ id: book.id, title: book.title, price: book.price });
    showToast(`Added "${book.title}" (₱${book.price}) to Cart!`);
  } else {
    showToast(`"${book.title}" is already in your Cart.`);
  }

  saveStoredData("kabanata_cart", cartList);
  updateShelfCounter();
}

function openShelfDrawer() {
  const body = document.getElementById("shelfDrawerBody");
  const tbrBooks = Array.from(tbrSet).map(id => getBookById(id)).filter(Boolean);
  const cartTotal = cartList.reduce((sum, item) => sum + item.price, 0);

  body.innerHTML = `
    <h3 style="font-size: 1rem; color: var(--spiced-wine); margin-bottom: 0.65rem;">🛒 Shopping Cart (${cartList.length})</h3>
    ${cartList.length === 0 ? '<p style="font-size:0.85rem; color:var(--text-muted); margin-bottom:1.25rem;">No items in cart yet.</p>' : `
      <div style="display:flex; flex-direction:column; gap:0.6rem; margin-bottom:1rem;">
        ${cartList.map(item => `
          <div class="drawer-item">
            <div>
              <div style="font-weight:700; font-size:0.88rem;">${item.title}</div>
              <div style="font-size:0.8rem; color:var(--spiced-wine);">₱${item.price}.00</div>
            </div>
            <button class="mini-remove-btn" onclick="removeFromCart('${item.id}')">Remove</button>
          </div>
        `).join("")}
      </div>
      <div style="font-weight:700; font-size:0.95rem; margin-bottom:1.5rem; text-align:right;">Total: ₱${cartTotal}.00</div>
    `}

    <h3 style="font-size: 1rem; color: var(--spiced-wine); margin-bottom: 0.65rem; border-top: 1px solid var(--border-soft); padding-top: 1rem;">🔖 To-Be-Read (TBR) Shelf (${tbrBooks.length})</h3>
    ${tbrBooks.length === 0 ? '<p style="font-size:0.85rem; color:var(--text-muted);">Your TBR shelf is empty.</p>' : `
      <div style="display:flex; flex-direction:column; gap:0.6rem;">
        ${tbrBooks.map(b => `
          <div class="drawer-item">
            <div>
              <div style="font-weight:700; font-size:0.88rem;">${b.title}</div>
              <div style="font-size:0.78rem; color:var(--text-muted);">by ${b.author}</div>
            </div>
            <button class="mini-remove-btn" onclick="toggleTBR('${b.id}'); openShelfDrawer();">Remove</button>
          </div>
        `).join("")}
      </div>
    `}
  `;

  document.getElementById("shelfOverlay").classList.add("active");
}

function removeFromCart(id) {
  cartList = cartList.filter(i => i.id !== id);
  saveStoredData("kabanata_cart", cartList);
  updateShelfCounter();
  openShelfDrawer();
}

function closeShelfDrawer(e) {
  if (e.target.id === "shelfOverlay") forceCloseShelfDrawer();
}

function forceCloseShelfDrawer() {
  document.getElementById("shelfOverlay").classList.remove("active");
}

/* ==================== 8. EXPLORE & SHOP FILTERING + OPEN LIBRARY API ==================== */
let activeQuickTag = "All";
let searchedBooks = [];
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
    document.getElementById("searchInput").value = "";
    filterBooks();
    return;
  }

  const apiQuery = tagSearchQueries[tag] || `${tag} Philippines`;
  await fetchBooksFromAPI(apiQuery);
}

function getCheckedValues(selector) {
  return Array.from(document.querySelectorAll(selector + ":checked")).map(cb => cb.value);
}

function handleExploreSearch(searchNow = false) {
  const input = document.getElementById("searchInput");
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
  const markets = getCheckedValues(".market-filter");
  const pubs = getCheckedValues(".pub-filter");
  const langs = getCheckedValues(".lang-filter");
  const fmts = getCheckedValues(".fmt-filter");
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
    const matchesTag =
      activeQuickTag === "All" ||
      b.trope === activeQuickTag ||
      b.format === activeQuickTag ||
      b.matchedQuickTag === activeQuickTag;
    return matchesQuery && matchesMarket && matchesPub && matchesLang && matchesFmt && matchesTag;
  });

  if (sort === "rating") filtered.sort((a, b) => b.rating - a.rating);
  else if (sort === "title") filtered.sort((a, b) => a.title.localeCompare(b.title));
  else if (sort === "price-low") filtered.sort((a, b) => (a.price || 9999) - (b.price || 9999));
  else filtered.sort((a, b) => a.trending - b.trending);

  renderExploreGrid(filtered);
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
  document.querySelectorAll('.filter-sidebar input[type="checkbox"]').forEach(cb => {
    cb.checked = false;
  });
  const searchEl = document.getElementById("searchInput");
  if (searchEl) searchEl.value = "";
  searchedBooks = [];
  activeQuickTag = "All";
  document.querySelectorAll(".pill").forEach((p, idx) => p.classList.toggle("active", idx === 0));
  filterBooks();
}


const fallbackGradients = [
  "linear-gradient(145deg, #2C3E50, #5E2724)",
  "linear-gradient(145deg, #5E2724, #23120B)",
  "linear-gradient(145deg, #4E5438, #23120B)",
  "linear-gradient(145deg, #8C583A, #23120B)"
];

/* ==================== SYNOPSIS SANITIZER & READER REVIEW ENGINE ==================== */
function cleanBookSynopsis(rawText, title, author) {
  if (!rawText || typeof rawText !== "string") {
    return `A compelling read by ${author}, "${title}" invites readers into richly drawn characters, memorable stakes, and themes that spark lively discussion across Kabanata's reading circles.`;
  }

  // 1. Convert Markdown links [Label](url) -> Label and strip raw URLs
  let cleaned = rawText
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/Contains:\s*/gi, "Includes: ")
    .replace(/\s{2,}/g, " ")
    .trim();

  // 2. Reject dry academic/edition front-matter blurbs (e.g., Norton Critical Edition notes)
  const isEditionBoilerplate = /^(The first edition of|Introductory materials|Biographical portraits|This edition includes|Includes bibliographical)/i.test(cleaned);
  if (isEditionBoilerplate || cleaned.length < 45) {
    return `Discover "${title}" by ${author}: a widely discussed work praised by readers for its vivid storytelling, emotional depth, and lasting cultural impact.`;
  }

  return cleaned;
}

const curatedReaderReviews = {
  "pride and prejudice": [
    '"Elizabeth Bennet and Mr. Darcy remain the gold standard of slow-burn banter. Every reread catches a new layer of Jane Austen\'s wit." - @regency_mnl',
    '"Started it for class, stayed up until 2 AM finishing the Pemberley chapters. Sharp, funny, and timeless." - @taft_bookclub'
  ],
  "sense and sensibility": [
    '"Elinor and Marianne\'s contrast between quiet endurance and unguarded passion hits so close to home." - @austen_ph',
    '"The emotional payoff in the final third is worth every page." - @kape_at_libro'
  ],
  "noli me tangere": [
    '"Reading Rizal with fresh eyes makes the satire feel sharp and urgent even today." - @kasaysayan_reads',
    '"Crisostomo Ibarra, Elias, and Sisa stay with you long after closing the book." - @iskolar_lit'
  ]
};

function generateLivelyReviews(title, author, rating, trope) {
  const key = (title || "").toLowerCase().trim();
  for (const [matchKey, reviews] of Object.entries(curatedReaderReviews)) {
    if (key.includes(matchKey)) return [...reviews];
  }

  const score = Number(rating) || 4.3;
  const tag = (trope || "fiction").toLowerCase();

  if (score >= 4.5) {
    return [
      `"Could not put '${title}' down! ${author} nails the pacing and atmosphere from the very first chapter." - @manila_bibliophile`,
      `"Easily one of my favorite ${tag} picks on Kabanata this semester. Annotating my copy right now." - @sinta_reads`
    ];
  }
  if (score >= 3.8) {
    return [
      `"Solid ${tag} read with memorable characters and plenty to unpack in our weekend book club." - @katipunan_pages`,
      `"${author}'s voice really shines in the second half. Worth picking up if you enjoy thoughtful storytelling." - @pup_readers`
    ];
  }
  return [
    `"An interesting ${tag} title with a unique premise. Great pick if you want something off the beaten path." - @indie_shelf_ph`,
    `"Sparked a lively debate in our reading circle about the ending!" - @midnight_marginalia`
  ];
}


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

    return {
      id: cleanId,
      workKey: doc.key,
      title: doc.title || "Untitled Work",
      author: Array.isArray(doc.author_name) && doc.author_name.length > 0
        ? doc.author_name.slice(0, 2).join(", ")
        : "Unknown Author",
      publisher: Array.isArray(doc.publisher) && doc.publisher.length > 0
        ? doc.publisher[0]
        : "Indie Press",
      language: mappedLang,
      format: "Novel",
      trope: "All",
      matchedQuickTag: activeQuickTag === "All" ? "" : activeQuickTag,
      rating: parsedRating,
      trending: booksData.length + index + 1,
      marketType: marketType,
      price: marketType === "sale" ? 350 + index * 35 : undefined,
      condition: marketType === "swap" ? "Pre-Loved (Good)" : undefined,
      seller: marketType === "sale" ? "Partner Bookstore" : "@kabanata_reader",
      gallery: coverUrl ? [coverUrl] : [],
      image: coverUrl,
      fallbackBg: fallbackGradients[index % fallbackGradients.length],
      synopsis: "Loading full synopsis...",
      reviews: [
        doc.ratings_average
          ? `"Rated ${parsedRating}/5 by readers on Open Library."`
          : '"Verified edition via Kabanata Global Catalog." — @kabanata_reads'
      ]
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

/* ==================== 9. BOOK DETAIL MODAL & CAROUSEL ==================== */
let currentModalBookId = null;
let modalSlides = [];
let modalSlideIdx = 0;

function openBookModal(bookId) {
  const book = getBookById(bookId);
  if (!book) return;

  forceHidePopover();
  currentModalBookId = bookId;

  modalSlides = [];
  const imageSources = (book.gallery && book.gallery.length > 0)
    ? book.gallery
    : (book.image ? [book.image] : []);

  imageSources.forEach((src, i) => {
    modalSlides.push({
      type: "image",
      src,
      caption: i === 0 ? "Primary Cover Edition" : `Alternate Edition / Scan ${i + 1}`
    });
  });

  modalSlides.push({
    type: "card",
    caption: `${book.publisher} • ${book.format}`
  });

  modalSlideIdx = 0;
  renderModalCarousel(book);

  document.getElementById("modalBadges").innerHTML = `
    <span class="pop-tag">${book.publisher}</span>
    <span class="pop-tag format">${book.format}</span>
    <span class="meta-chip">${book.language}</span>
  `;
  document.getElementById("modalBookTitle").textContent = book.title;
  document.getElementById("modalBookAuthor").textContent = `by ${book.author}`;
  document.getElementById("modalRatingRow").innerHTML = `${renderStarRating(book.rating)} <span>(${book.rating})</span>`;
  renderSynopsisText(document.getElementById("modalBookSynopsis"), book.synopsis);

  syncModalActionButtons(book);
  renderModalReviews(book);

  document.getElementById("bookModalOverlay").classList.add("active");
  syncBodyScrollLock();

  if (book.workKey && book.synopsis === "Loading full synopsis...") {
    fetch(`https://openlibrary.org${book.workKey}.json`)
      .then(res => res.json())
      .then(workData => {
        const rawDesc = typeof workData.description === "string"
          ? workData.description
          : workData.description?.value;

        book.synopsis = rawDesc && rawDesc.trim()
          ? rawDesc.split("([source]")[0].trim()
          : "No available synopsis.";

        if (currentModalBookId === book.id) {
          renderSynopsisText(document.getElementById("modalBookSynopsis"), book.synopsis);
        }
      })
      .catch(() => {
        book.synopsis = "No available synopsis.";
        if (currentModalBookId === book.id) {
          renderSynopsisText(document.getElementById("modalBookSynopsis"), book.synopsis);
        }
      });
  }
}

function renderModalCarousel(book) {
  const viewport = document.getElementById("modalSlideViewport");
  const dotsContainer = document.getElementById("modalCarouselDots");
  const captionEl = document.getElementById("modalCarouselCaption");
  const prevBtn = document.getElementById("modalPrevBtn");
  const nextBtn = document.getElementById("modalNextBtn");

  const currentSlide = modalSlides[modalSlideIdx];

  if (currentSlide.type === "image") {
    viewport.innerHTML = `<img src="${currentSlide.src}" alt="${book.title}" onerror="modalSlides.splice(${modalSlideIdx}, 1); modalSlideIdx = 0; renderModalCarousel(getBookById('${book.id}'));">`;
  } else {
    viewport.innerHTML = `
      <div class="modal-slide-fallback" style="background: ${book.fallbackBg || 'linear-gradient(145deg, #5E2724, #23120B)'};">
        <span class="fallback-pub">${book.publisher}</span>
        <div>
          <div class="fallback-title" style="margin-bottom:0.4rem;">${book.title}</div>
          <div style="font-size:0.82rem; opacity:0.85;">by ${book.author}</div>
        </div>
      </div>
    `;
  }

  captionEl.textContent = `${currentSlide.caption} (${modalSlideIdx + 1}/${modalSlides.length})`;

  const hasMultiple = modalSlides.length > 1;
  prevBtn.classList.toggle("hidden", !hasMultiple);
  nextBtn.classList.toggle("hidden", !hasMultiple);

  dotsContainer.innerHTML = hasMultiple
    ? modalSlides.map((_, idx) => `
        <button class="carousel-dot ${idx === modalSlideIdx ? 'active' : ''}"
                onclick="goToModalSlide(${idx})"
                aria-label="Slide ${idx + 1}"></button>
      `).join("")
    : "";
}

function stepModalCarousel(delta) {
  if (!currentModalBookId || modalSlides.length <= 1) return;
  modalSlideIdx = (modalSlideIdx + delta + modalSlides.length) % modalSlides.length;
  renderModalCarousel(getBookById(currentModalBookId));
}

function goToModalSlide(index) {
  if (!currentModalBookId) return;
  modalSlideIdx = index;
  renderModalCarousel(getBookById(currentModalBookId));
}

function syncModalActionButtons(book) {
  const tbrBtn = document.getElementById("modalTbrBtn");
  if (tbrSet.has(book.id)) {
    tbrBtn.textContent = "✓ Saved on TBR Shelf";
    tbrBtn.classList.add("added");
  } else {
    tbrBtn.textContent = "+ Add to TBR Shelf";
    tbrBtn.classList.remove("added");
  }

  const shopBtn = document.getElementById("modalShopBtn");
  if (book.marketType === "sale") {
    shopBtn.textContent = `Buy ₱${book.price}`;
    shopBtn.style.display = "inline-block";
  } else if (book.marketType === "swap") {
    shopBtn.textContent = "Propose Swap";
    shopBtn.style.display = "inline-block";
  } else {
    shopBtn.style.display = "none";
  }
}

function toggleCurrentModalTBR() {
  if (!currentModalBookId) return;
  toggleTBR(currentModalBookId);
  const book = getBookById(currentModalBookId);
  if (book) syncModalActionButtons(book);
}

function handleModalShopAction() {
  if (!currentModalBookId) return;
  const book = getBookById(currentModalBookId);
  if (!book) return;
  if (book.marketType === "sale") {
    addToCart(book.id);
  } else if (book.marketType === "swap") {
    showToast(`Swap request draft opened for "${book.title}"!`);
  }
}

function renderModalReviews(book) {
  const listEl = document.getElementById("modalReviewsList");
  const countEl = document.getElementById("modalReviewCount");
  const reviews = book.reviews || [];
  countEl.textContent = reviews.length;

  listEl.innerHTML = reviews.length === 0
    ? `<p style="font-size:0.82rem; color:var(--text-muted);">No community reviews yet—be the first to share your thoughts!</p>`
    : reviews.map(r => `<div class="modal-review-item">${r}</div>`).join("");
}

async function submitBookReview(event) {
  event.preventDefault();
  if (!currentModalBookId) return;
  const book = getBookById(currentModalBookId);
  if (!book) return;

  const rawHandle = document.getElementById("reviewHandleInput").value.trim();
  const handle = rawHandle ? (rawHandle.startsWith("@") ? rawHandle : `@${rawHandle}`) : "@kabanata_reader";
  const starsCount = Number(document.getElementById("reviewRatingSelect").value);
  const comment = document.getElementById("reviewTextInput").value.trim();
  if (!comment) return;

  const starsStr = "★".repeat(starsCount) + "☆".repeat(5 - starsCount);
  book.reviews.unshift(`"${comment}" — ${handle} (${starsStr})`);

  try {
    await fetch(`${API_BASE_URL}/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bookSlug: book.id,
        title: book.title,
        author: book.author,
        publisher: book.publisher,
        image: book.image || "",
        handle: handle,
        rating: starsCount,
        comment: comment
      })
    });
  } catch {
    console.warn("Review saved locally only (backend offline).");
  }

  savedBookReviews[book.id] = [...book.reviews];
  saveStoredData("kabanata_reviews", savedBookReviews);

  document.getElementById("reviewTextInput").value = "";
  renderModalReviews(book);
  showToast(`Review posted for "${book.title}"!`);
}

function closeBookModal(event) {
  if (event.target.id === "bookModalOverlay") forceCloseBookModal();
}

function forceCloseBookModal() {
  const overlay = document.getElementById("bookModalOverlay");
  if (overlay) overlay.classList.remove("active");
  syncBodyScrollLock();
}

/* ==================== 10. EVENTS CORKBOARD & MEETUP COORDINATOR ==================== */
const DEFAULT_EVENTS = [
  {
    id: "evt-mibf-archive-2026",
    title: "Manila International Book Fair (MIBF) 2026",
    category: "Book Fairs",
    status: "archive",
    isoDate: "2026-09-14",
    displayDate: "Sept 14, 2026",
    venue: "SMX Convention Center, Pasay",
    meetupPoint: "Hall 2 Anvil & Adarna Pavilion",
    baseAttendees: 42,
    style: "archive",
    tilt: "neg",
    pinColor: "brass",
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
        theme: "author-signing",
        caption: "Signed first-edition copies & bookmark swap",
        handle: "@aaron_is_lit",
        dateStamp: "Sept 14, 2026",
        pinStyle: "washi",
        reactions: { heart: 24, sparkle: 12, book: 11 }
      },
      {
        id: "pol-mibf-3",
        theme: "kapihan-meetup",
        caption: "Post-MIBF iced barako & TBR comparison",
        handle: "@cyrus_pages",
        dateStamp: "Sept 14, 2026",
        pinStyle: "brass",
        reactions: { heart: 15, sparkle: 7, book: 8 }
      },
      {
        id: "pol-mibf-4",
        theme: "indie-zines",
        caption: "Independent komiks alley treasures",
        handle: "@armie.ink",
        dateStamp: "Sept 14, 2026",
        pinStyle: "red",
        reactions: { heart: 19, sparkle: 11, book: 10 }
      }
    ]
  },
  {
    id: "evt-baguio-archive-2026",
    title: "Baguio Highland Zine & Chapbook Fest",
    category: "Zine Conventions",
    status: "archive",
    isoDate: "2026-10-18",
    displayDate: "Oct 18, 2026",
    venue: "Ili-Likha Artists Village, Baguio",
    meetupPoint: "Treehouse Courtyard at 11:00 AM",
    baseAttendees: 26,
    style: "archive",
    tilt: "slight-pos",
    pinColor: "brass",
    notes: [
      {
        handle: "@cordillera_verses",
        tag: "Archive Host",
        text: "Rainy pine-scented afternoon trading highland poetry chapbooks."
      }
    ],
    polaroids: [
      {
        id: "pol-baguio-1",
        theme: "indie-zines",
        caption: "Hand-stitched Cordillera poetry chapbooks",
        handle: "@cordillera_verses",
        dateStamp: "Oct 18, 2026",
        pinStyle: "washi",
        reactions: { heart: 21, sparkle: 14, book: 12 }
      },
      {
        id: "pol-baguio-2",
        theme: "kapihan-meetup",
        caption: "Hot tsokolate & open-mic reading circle",
        handle: "@derpis404",
        dateStamp: "Oct 18, 2026",
        pinStyle: "red",
        reactions: { heart: 17, sparkle: 8, book: 9 }
      },
      {
        id: "pol-baguio-3",
        theme: "mibf-haul",
        caption: "Mt. Cloud Bookshop detour before heading home",
        handle: "@romskii",
        dateStamp: "Oct 18, 2026",
        pinStyle: "brass",
        reactions: { heart: 13, sparkle: 6, book: 11 }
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
        handle: "@jielian_lit",
        time: "2 mins ago",
        text: "Signed copies of Janus Sílang still available at the Adarna booth!",
        upvotes: 14
      },
      {
        id: "fu-2",
        tag: "Crowd & Queue",
        handle: "@keisuke.ink",
        time: "8 mins ago",
        text: "Line at Komiket Artist Alley Aisle B moves fast (~10 mins)",
        upvotes: 9
      },
      {
        id: "fu-3",
        tag: "Meetup Spot",
        handle: "@romskii",
        time: "14 mins ago",
        text: "Kabanata readers meeting near the coffee cart at 6:15 PM",
        upvotes: 17
      },
      {
        id: "fu-4",
        tag: "Author Signing",
        handle: "@rachel.reads",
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
        handle: "@jielian_lit",
        tag: "Group buddy walk",
        text: "Meeting at the main lobby fountain at 2:00 PM before touring Filipiniana booths!"
      },
      {
        handle: "@melvin.pages",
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
let eventCalendarMonth = 10; // November 2026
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
    eventsList = parsed.eventsList;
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

function getFilteredEvents() {
  const sorted = [...eventsList].sort((a, b) => a.isoDate.localeCompare(b.isoDate));
  return sorted.filter((ev) => {
    if (selectedEventIsoDate && ev.isoDate !== selectedEventIsoDate) return false;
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
  const eventDatesSet = new Set(eventsList.map((e) => e.isoDate));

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
      .map(
        (ev) => `
        <button type="button" class="date-jump-chip" onclick="jumpToEventDate('${ev.isoDate}')">
          ${escapeEventHtml(ev.displayDate.replace(", 2026", "").replace(", 2027", ""))}
        </button>`
      )
      .join("");
  }
}

function jumpToEventDate(isoDate) {
  const [y, m] = isoDate.split("-").map(Number);
  eventCalendarYear = y;
  eventCalendarMonth = m - 1;
  toggleEventDateFilter(isoDate);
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
    requestAnimationFrame(drawRedYarnConnections);
    return;
  }

  grid.innerHTML = visibleEvents
    .map((ev) => {
      const isLive = ev.status === "live";
      const isArchive = ev.status === "archive";
      const isGoing = Boolean(rsvpMap[ev.id]);
      const totalAttendees = ev.baseAttendees + (isGoing ? 1 : 0);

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

      if (isLive) {
        const updates = ev.floorUpdates || [];
        const activeUpdate = updates.length ? updates[liveTickerIndex % updates.length] : null;
        return `
          <article
            class="event-scrap-card ${styleClass} ${selectedEventIsoDate === ev.isoDate ? "highlighted-card" : ""}"
            data-event-id="${ev.id}"
            data-tilt="${ev.tilt || "slight-neg"}"
            onclick="openLiveFloorModal('${ev.id}')"
          >
            <div class="pushpin red live-pulse" data-pin-anchor="true"></div>

            <div class="card-meta-top">
              <span class="live-now-badge"><span class="live-beacon-dot"></span> Happening Now • Live</span>
              <span class="event-date-stamp">${escapeEventHtml(ev.displayDate)}</span>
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
                  <span aria-hidden="true">📡</span> Live Floor Feed (${updates.length})
                </button>
              </div>
            </div>
          </article>
        `;
      }

      if (isArchive) {
        const polaroids = ev.polaroids || [];
        const previewThumbs = polaroids.slice(0, 3);
        return `
          <article
            class="event-scrap-card ${styleClass} ${selectedEventIsoDate === ev.isoDate ? "highlighted-card" : ""}"
            data-event-id="${ev.id}"
            data-tilt="${ev.tilt || "neg"}"
            onclick="openPolaroidGalleryModal('${ev.id}')"
          >
            <div class="pushpin ${ev.pinColor || "brass"}" data-pin-anchor="true"></div>

            <div class="card-meta-top">
              <span class="memory-archive-stamp"><span aria-hidden="true">📸</span> Memory Archive</span>
              <span class="event-date-stamp">${escapeEventHtml(ev.displayDate)}</span>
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
                <span aria-hidden="true">📸</span> Open Polaroid Gallery (${polaroids.length})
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
          class="event-scrap-card ${styleClass} ${selectedEventIsoDate === ev.isoDate ? "highlighted-card" : ""}"
          data-event-id="${ev.id}"
          data-tilt="${ev.tilt || "neg"}"
          onclick="openMeetupModal('${ev.id}')"
        >
          <div class="pushpin ${ev.pinColor || "red"}" data-pin-anchor="true"></div>
          ${ev.style === "zine" ? '<div class="washi-tape-strip" aria-hidden="true"></div>' : ""}

          <div class="card-meta-top">
            <span class="event-cat-badge">${escapeEventHtml(ev.category)}</span>
            <span class="event-date-stamp">${escapeEventHtml(ev.displayDate)}</span>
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

function openMeetupModal(eventId) {
  activeEventModalId = eventId;
  populateMeetupModal(eventId);
  document.getElementById("meetupModalBackdrop").classList.add("open");
  syncBodyScrollLock();
}

function populateMeetupModal(eventId) {
  const ev = eventsList.find((item) => item.id === eventId);
  if (!ev) return;

  const isGoing = Boolean(rsvpMap[ev.id]);
  const totalAttendees = ev.baseAttendees + (isGoing ? 1 : 0);

  document.getElementById("meetupModalCategory").textContent = ev.category;
  document.getElementById("meetupModalTitle").textContent = ev.title;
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

function openLiveFloorModal(eventId) {
  activeEventModalId = eventId;
  activeLiveTagFilter = "All";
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

  const isGoing = Boolean(rsvpMap[ev.id]);
  const readersOnFloor = ev.baseAttendees + (isGoing ? 1 : 0);
  const telemetry = ev.telemetry || { crowdLevel: "Moderate", lastUpdated: "Just now" };

  document.getElementById("liveFloorModalTitle").textContent = ev.title;
  document.getElementById("liveTelemetryChips").innerHTML = `
    <span class="telemetry-chip live-alert">👥 Crowd Level: ${escapeEventHtml(telemetry.crowdLevel)}</span>
    <span class="telemetry-chip">📖 ${readersOnFloor} Active Readers on Floor</span>
    <span class="telemetry-chip">🕒 Updated ${escapeEventHtml(telemetry.lastUpdated)}</span>
  `;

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

  const tag = document.getElementById("liveUpdateTagSelect").value;
  let handle = document.getElementById("liveUpdateHandleInput").value.trim();
  if (!handle.startsWith("@")) handle = `@${handle}`;
  const text = document.getElementById("liveUpdateMessageInput").value.trim();
  if (!text) return;

  if (!ev.floorUpdates) ev.floorUpdates = [];
  ev.floorUpdates.unshift({
    id: `fu-${Date.now()}`,
    tag,
    handle,
    time: "Just now",
    text,
    upvotes: 1
  });

  if (!ev.telemetry) ev.telemetry = { crowdLevel: "Moderate", activeReaders: ev.baseAttendees };
  ev.telemetry.lastUpdated = "Just now";
  liveTickerIndex = 0;

  saveEventsBoardState();
  populateLiveFloorModal(ev.id);
  renderEventsBoard();

  document.getElementById("liveUpdateMessageInput").value = "";
  showToast(`📡 Live floor update broadcasted by ${handle}!`);
}

/* Post-Event Polaroid Gallery Archive Modal */
function openPolaroidGalleryModal(eventId) {
  activeEventModalId = eventId;
  populatePolaroidGalleryModal(eventId);
  document.getElementById("polaroidGalleryModalBackdrop").classList.add("open");
  syncBodyScrollLock();
}

function populatePolaroidGalleryModal(eventId) {
  const ev = eventsList.find((item) => item.id === eventId);
  if (!ev) return;

  document.getElementById("polaroidGalleryMeta").textContent =
    `📸 Memory Archive • ${ev.displayDate} • ${ev.venue}`;
  document.getElementById("polaroidGalleryTitle").textContent = ev.title;

  const polaroids = ev.polaroids || [];
  const grid = document.getElementById("polaroidGalleryGrid");

  grid.innerHTML = polaroids
    .map((pol) => {
      const pinHtml =
        pol.pinStyle === "washi"
          ? `<div class="washi-tape-strip" style="right: auto; left: 50%; transform: translateX(-50%) rotate(-3deg);" aria-hidden="true"></div>`
          : `<div class="pushpin ${pol.pinStyle === "brass" ? "brass" : "red"}"></div>`;

      const rx = pol.reactions || { heart: 0, sparkle: 0, book: 0 };
      const heartActive = Boolean(polaroidReactionsMap[`${pol.id}:heart`]);
      const sparkleActive = Boolean(polaroidReactionsMap[`${pol.id}:sparkle`]);
      const bookActive = Boolean(polaroidReactionsMap[`${pol.id}:book`]);

      return `
        <div class="gallery-polaroid-card">
          ${pinHtml}
          <div class="polaroid-photo-frame">
            ${renderPolaroidMediaMarkup(pol)}
          </div>
          <p class="polaroid-caption-handwriting">“${escapeEventHtml(pol.caption)}”</p>
          <div class="polaroid-credit-row">
            <span>${escapeEventHtml(pol.handle)}</span>
            <span>${escapeEventHtml(pol.dateStamp || ev.displayDate)}</span>
          </div>
          <div class="polaroid-reactions-bar">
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
          </div>
        </div>
      `;
    })
    .join("");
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

function submitNewPolaroid(e) {
  e.preventDefault();
  if (!activeEventModalId) return;

  const ev = eventsList.find((item) => item.id === activeEventModalId);
  if (!ev) return;

  const theme = document.getElementById("polaroidThemeSelect").value;
  const caption = document.getElementById("polaroidCaptionInput").value.trim();
  let handle = document.getElementById("polaroidHandleInput").value.trim();
  if (!handle.startsWith("@")) handle = `@${handle}`;
  const pinStyle = document.getElementById("polaroidPinStyleSelect").value;
  const fileInput = document.getElementById("polaroidFileInput");

  if (!caption) return;

  const finalizePolaroidPin = (uploadedDataUrl) => {
    if (!ev.polaroids) ev.polaroids = [];
    ev.polaroids.unshift({
      id: `pol-${Date.now()}`,
      theme,
      uploadedImageUrl: uploadedDataUrl || null,
      caption,
      handle,
      dateStamp: ev.displayDate,
      pinStyle,
      reactions: { heart: 1, sparkle: 1, book: 1 }
    });

    saveEventsBoardState();
    populatePolaroidGalleryModal(ev.id);
    renderEventsBoard();

    document.getElementById("pinPolaroidForm").reset();
    showToast(`📸 Pinned memory Polaroid by ${handle} to "${ev.title}"!`);
  };

  if (fileInput.files && fileInput.files[0]) {
    const reader = new FileReader();
    reader.onload = () => finalizePolaroidPin(reader.result);
    reader.onerror = () => finalizePolaroidPin(null);
    reader.readAsDataURL(fileInput.files[0]);
  } else {
    finalizePolaroidPin(null);
  }
}

/* Pin New Community Event Modal */
function openPinEventModal() {
  document.getElementById("pinEventModalBackdrop").classList.add("open");
  syncBodyScrollLock();
}

function submitNewPinnedEvent(e) {
  e.preventDefault();

  const title = document.getElementById("newEventTitle").value.trim();
  const category = document.getElementById("newEventCategory").value;
  const status = document.getElementById("newEventStatus").value;
  const isoDate = document.getElementById("newEventDate").value;
  const venue = document.getElementById("newEventVenue").value.trim();
  const meetupPoint = document.getElementById("newEventSpot").value.trim();
  const style = document.getElementById("newEventStyle").value;
  let hostHandle = document.getElementById("newEventHost").value.trim();
  if (!hostHandle.startsWith("@")) hostHandle = `@${hostHandle}`;
  const noteText = document.getElementById("newEventNote").value.trim();

  if (!title || !isoDate || !venue || !meetupPoint) return;

  const tilts = ["neg", "pos", "slight-neg", "slight-pos"];
  const randomTilt = tilts[eventsList.length % tilts.length];
  const newId = `evt-custom-${Date.now()}`;
  const formattedDate = formatEventDisplayDate(isoDate);

  const newEvent = {
    id: newId,
    title,
    category,
    status,
    isoDate,
    displayDate: formattedDate,
    venue,
    meetupPoint,
    baseAttendees: 1,
    style: status === "live" ? "live" : status === "archive" ? "archive" : style,
    tilt: randomTilt,
    pinColor: status === "live" || eventsList.length % 2 === 0 ? "red" : "brass",
    notes: [{ handle: hostHandle, tag: "Event Organizer", text: noteText }],
    ...(status === "live"
      ? {
          telemetry: { crowdLevel: "Light", activeReaders: 1, lastUpdated: "Just now" },
          floorUpdates: [
            {
              id: `fu-${Date.now()}`,
              tag: "Meetup Spot",
              handle: hostHandle,
              time: "Just now",
              text: noteText,
              upvotes: 1
            }
          ]
        }
      : {}),
    ...(status === "archive"
      ? {
          polaroids: [
            {
              id: `pol-${Date.now()}`,
              theme: "kapihan-meetup",
              caption: noteText,
              handle: hostHandle,
              dateStamp: formattedDate,
              pinStyle: "red",
              reactions: { heart: 1, sparkle: 0, book: 1 }
            }
          ]
        }
      : {})
  };

  eventsList.push(newEvent);
  if (status !== "archive") {
    rsvpMap[newId] = true;
  }
  saveEventsBoardState();

  const [y, m] = isoDate.split("-").map(Number);
  eventCalendarYear = y;
  eventCalendarMonth = m - 1;

  closeEventModal("pinEventModalBackdrop");
  document.getElementById("pinEventForm").reset();
  document.getElementById("newEventDate").value = "2026-12-27";

  resetAllBoardFilters();
  showToast(`📌 Pinned "${title}" onto the Kabanata corkboard!`);
}

function closeEventModal(backdropId) {
  const el = document.getElementById(backdropId);
  if (el) el.classList.remove("open");
  if (
    backdropId === "meetupModalBackdrop" ||
    backdropId === "liveFloorModalBackdrop" ||
    backdropId === "polaroidGalleryModalBackdrop"
  ) {
    activeEventModalId = null;
  }
  syncBodyScrollLock();
}

function handleEventBackdropClick(e, backdropId) {
  if (e.target.id === backdropId) {
    closeEventModal(backdropId);
  }
}

/* ==================== 11. GLOBAL LISTENERS & INITIALIZATION ==================== */
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    forceCloseBookModal();
    closeEventModal("meetupModalBackdrop");
    closeEventModal("pinEventModalBackdrop");
    closeEventModal("liveFloorModalBackdrop");
    closeEventModal("polaroidGalleryModalBackdrop");
  }
});

window.addEventListener("resize", () => {
  requestAnimationFrame(drawRedYarnConnections);
});

document.addEventListener("DOMContentLoaded", () => {
  // Home & Explore initialization
  renderTrendingMarquee();
  const firstPubPill = document.querySelector(".pub-pill");
  if (firstPubPill) filterShowcase("All", firstPubPill);
  const showcaseRow = document.getElementById("showcaseRow");
  if (showcaseRow) {
    showcaseRow.addEventListener("scroll", updateShowcaseArrows);
  }

  // Apply ?author= or ?q= query params when arriving on explore.html
  const params = new URLSearchParams(window.location.search);
  const presetQuery = params.get("author") || params.get("q");
  const searchInput = document.getElementById("searchInput");
  if (presetQuery && searchInput) {
    searchInput.value = presetQuery;
    handleExploreSearch(true);
  } else {
    filterBooks();
  }

  updateShelfCounter();
  updateReleaseCountdowns();

  // Events Corkboard initialization
  loadEventsBoardState();
  renderEventCalendarCard();
  renderEventsBoard();
  startLiveTickerRotation();

  // Sync with ASP.NET Core SQLite backend
  syncWithBackend();
});
