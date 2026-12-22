/* ==========================================================================
   KABANATA SHARED CORE (Frontend/js/shared.js)
   Covers: Databases, Backend Sync, TBR/Cart Drawer, Popover, Modal,
           Fractional Star Rating, & Synopsis/Review Engine
   ========================================================================== */

const API_BASE_URL = "http://localhost:5109/api";
const ACTIVE_USER_HANDLE = "@kabanata_reader";

/* ==================== 1. BOOK DATABASES ==================== */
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
    image: "assets/sotr.jpg",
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
    image: "assets/project_hail_mary.jpg",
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
    synopsis: "An alien scientist uncovers a creeping existential truth: their air-powered civilization is slowly running out of usable pressure as their closed world moves toward thermodynamic equilibrium.",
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
  }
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

let searchedBooks = [];

/* ==================== 2. SHARED STORAGE, STATE & BACKEND SYNC ==================== */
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

async function syncWithBackend() {
  try {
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

    const shelfRes = await fetch(`${API_BASE_URL}/shelf?handle=${encodeURIComponent(ACTIVE_USER_HANDLE)}`);
    if (shelfRes.ok) {
      const shelfItems = await shelfRes.json();
      tbrSet = new Set(shelfItems.map(item => item.book?.slug).filter(Boolean));
    }

    if (typeof renderTrendingMarquee === "function") renderTrendingMarquee();
    if (typeof filterBooks === "function") filterBooks();
    updateShelfCounter();
  } catch {
    console.warn("Backend offline — running with local starter data.");
  }
}

/* ==================== 3. PAGE NAVIGATION ==================== */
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

/* ==================== 4. SYNOPSIS SANITIZER, READER REVIEWS & STAR METER ==================== */
function cleanBookSynopsis(rawText, title, author) {
  if (!rawText || typeof rawText !== "string") {
    return `A compelling read by ${author}, "${title}" invites readers into richly drawn characters, memorable stakes, and themes that spark lively discussion across Kabanata's reading circles.`;
  }

  let cleaned = rawText
    .replace(/<[^>]+>/g, " ")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/Contains:\s*/gi, "Includes: ")
    .replace(/\s{2,}/g, " ")
    .trim();

  const isEditionBoilerplate = /^(The first edition of|Introductory materials|Biographical portraits|This edition includes|Includes bibliographical)/i.test(cleaned);
  if (isEditionBoilerplate || cleaned.length < 45) {
    return `Discover "${title}" by ${author}: a widely discussed work praised by readers for its vivid storytelling, emotional depth, and lasting cultural impact.`;
  }

  return cleaned;
}

const curatedReaderReviews = {
  "pride and prejudice": [
    '"Elizabeth Bennet and Mr. Darcy remain the gold standard of slow-burn banter. Every reread catches a new layer of Jane Austen\'s wit." — @regency_mnl',
    '"Started it for class, stayed up until 2 AM finishing the Pemberley chapters. Sharp, funny, and timeless." — @taft_bookclub'
  ],
  "sense and sensibility": [
    '"Elinor and Marianne\'s contrast between quiet endurance and unguarded passion hits so close to home." — @austen_ph',
    '"The emotional payoff in the final third is worth every page." — @kape_at_libro'
  ],
  "noli me tangere": [
    '"Reading Rizal with fresh eyes makes the satire feel sharp and urgent even today." — @kasaysayan_reads',
    '"Crisostomo Ibarra, Elias, and Sisa stay with you long after closing the book." — @iskolar_lit'
  ],
  "el filibusterismo": [
    '"Simoun\'s return hits like thunder. Darker, sharper, and unforgettable." — @pup_kasaysayan',
    '"The discussion chapters still feel relevant to Philippine society today." — @manila_lit'
  ]
};

function generateLivelyReviews(title, author, rating, trope) {
  const key = (title || "").toLowerCase().trim();
  for (const [matchKey, reviews] of Object.entries(curatedReaderReviews)) {
    if (key.includes(matchKey)) return [...reviews];
  }

  const score = Number(rating) || 4.3;
  const tag = trope && trope !== "All" ? trope.toLowerCase() : "fiction";

  if (score >= 4.5) {
    return [
      `"Could not put '${title}' down! ${author} nails the pacing and atmosphere from the very first chapter." — @manila_bibliophile`,
      `"Easily one of my favorite ${tag} picks on Kabanata this semester. Annotating my copy right now." — @sinta_reads`
    ];
  }
  if (score >= 3.8) {
    return [
      `"Solid ${tag} read with memorable characters and plenty to unpack in our weekend book club." — @katipunan_pages`,
      `"${author}'s voice really shines in the second half. Worth picking up if you enjoy thoughtful storytelling." — @pup_readers`
    ];
  }
  return [
    `"An interesting ${tag} title with a unique premise. Great pick if you want something off the beaten path." — @indie_shelf_ph`,
    `"Sparked a lively debate in our reading circle about the ending!" — @midnight_marginalia`
  ];
}

async function fetchCleanDescription(title, author, openLibraryDesc) {
  try {
    const q = encodeURIComponent(`intitle:${title} inauthor:${author}`);
    const res = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${q}&maxResults=1`);
    if (res.ok) {
      const data = await res.json();
      const gbDesc = data.items?.[0]?.volumeInfo?.description;
      if (gbDesc && gbDesc.length > 60) {
        return cleanBookSynopsis(gbDesc, title, author);
      }
    }
  } catch {
    // Fall back silently to sanitized Open Library text
  }
  return cleanBookSynopsis(openLibraryDesc, title, author);
}

async function ensureCleanBookSynopsis(book) {
  if (!book || !book.workKey || book.synopsis !== "Loading full synopsis..." || book._loadingSynopsis) {
    return;
  }
  book._loadingSynopsis = true;

  try {
    const res = await fetch(`https://openlibrary.org${book.workKey}.json`);
    const workData = await res.json();
    const rawDesc = typeof workData.description === "string"
      ? workData.description
      : workData.description?.value || "";

    const trimmedDesc = rawDesc ? rawDesc.split("([source]")[0].trim() : "";
    book.synopsis = await fetchCleanDescription(book.title, book.author, trimmedDesc);
  } catch {
    book.synopsis = await fetchCleanDescription(book.title, book.author, "");
  } finally {
    book._loadingSynopsis = false;
  }

  if (currentPopoverBookId === book.id) {
    const popEl = document.getElementById("popSynopsis");
    if (popEl) renderSynopsisText(popEl, book.synopsis);
  }
  if (currentModalBookId === book.id) {
    const modalEl = document.getElementById("modalBookSynopsis");
    if (modalEl) renderSynopsisText(modalEl, book.synopsis);
  }
}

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

/* ==================== 5. GLIDE-IN BOOK POPOVER ==================== */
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

  ensureCleanBookSynopsis(book);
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

/* ==================== 6. TBR SHELF, CART & DRAWER ==================== */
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
  if (typeof filterBooks === "function") filterBooks();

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

/* ==================== 7. BOOK DETAIL MODAL & CAROUSEL ==================== */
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

  ensureCleanBookSynopsis(book);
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

/* ==================== 8. SHARED KEYBOARD & STARTUP ==================== */
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    forceCloseBookModal();
    if (typeof closeEventModal === "function") {
      closeEventModal("meetupModalBackdrop");
      closeEventModal("pinEventModalBackdrop");
      closeEventModal("liveFloorModalBackdrop");
      closeEventModal("polaroidGalleryModalBackdrop");
    }
  }
});

document.addEventListener("DOMContentLoaded", () => {
  updateShelfCounter();
  syncWithBackend();
});

/* ==========================================================================
   SHARED KABANATA READER PROFILE STATE (Syncs Navbar + Blogs + Future Login)
   ========================================================================== */
const KABANATA_USER_STORAGE_KEY = "kabanata_active_reader_profile_v1";

const DEFAULT_KABANATA_USER = {
  displayName: "Kabanata Reader",
  handle: "@kabanata_reader",
  title: "Bibliophile",
  bio: "Panitikan Chronicler",
  followers: 128,
  avatarUrl: null,
  avatarBg: "#5E2724"
};

function getKabanataUserInitials(displayName) {
  const words = String(displayName || "KR")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return "KR";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

function getKabanataUser() {
  try {
    const raw = localStorage.getItem(KABANATA_USER_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_KABANATA_USER };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_KABANATA_USER,
      ...(parsed && typeof parsed === "object" ? parsed : {})
    };
  } catch (_) {
    return { ...DEFAULT_KABANATA_USER };
  }
}

function saveKabanataUser(updates) {
  const prevUser = getKabanataUser();
  const nextUser = {
    ...prevUser,
    ...(updates && typeof updates === "object" ? updates : {})
  };

  if (nextUser.handle && !String(nextUser.handle).startsWith("@")) {
    nextUser.handle = `@${String(nextUser.handle).trim()}`;
  }

  try {
    localStorage.setItem(KABANATA_USER_STORAGE_KEY, JSON.stringify(nextUser));
  } catch (err) {
    console.warn("Could not persist Kabanata reader profile:", err);
  }

  syncNavbarUserAvatar(nextUser);
  window.dispatchEvent(
    new CustomEvent("kabanata:user-updated", {
      detail: { user: nextUser, previousHandle: prevUser.handle }
    })
  );
  return nextUser;
}

function syncNavbarUserAvatar(userObj = null) {
  const user = userObj || getKabanataUser();
  const initials = getKabanataUserInitials(user.displayName);

  // Targets the circular user badge next to Shelf & Cart across all pages
  const navBadges = document.querySelectorAll(
    ".nav-profile-btn, .user-avatar-btn, .nav-user-avatar, header .avatar-circle, nav .avatar-circle, [data-nav-user-avatar]"
  );

  const fallbackBadge =
    !navBadges.length
      ? Array.from(document.querySelectorAll("header button, header a, nav button, nav a")).find(
          (el) => /^[A-Z]{1,2}$/.test(el.textContent.trim()) && el.offsetWidth <= 52
        )
      : null;

  const targets = navBadges.length ? Array.from(navBadges) : fallbackBadge ? [fallbackBadge] : [];

  targets.forEach((el) => {
    el.title = `${user.displayName} (${user.handle})`;
    el.setAttribute("aria-label", `${user.displayName} profile`);
    if (user.avatarUrl) {
      el.innerHTML = `<img src="${user.avatarUrl}" alt="${user.displayName}" class="nav-avatar-photo" />`;
      el.style.padding = "0";
      el.style.overflow = "hidden";
    } else {
      el.textContent = initials;
      el.style.background = user.avatarBg || "#5E2724";
      el.style.color = "#FFFDF9";
    }
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => syncNavbarUserAvatar());
} else {
  syncNavbarUserAvatar();
}
