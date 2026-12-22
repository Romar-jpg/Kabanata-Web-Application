// The session cookie is SameSite=Lax, so the API host must match the host the
// page was opened from (Live Server often uses 127.0.0.1 instead of localhost).
const API_HOST = window.location.hostname === "127.0.0.1" ? "127.0.0.1" : "localhost";
const API_BASE_URL = `http://${API_HOST}:5228/api`;
const ACTIVE_USER_HANDLE = "@kabanata_reader";

// CURRENT ACCOUNT SESSION
let currentUser = null;

function updateProfileUI() {
  const displayName = document.getElementById("profileDisplayName");
  const username = document.getElementById("profileUsername");
  const avatar = document.getElementById("profileAvatarText");
  const loggedOutOptions = document.getElementById("loggedOutOptions");
  const loggedInOptions = document.getElementById("loggedInOptions");

  if (currentUser) {
    const name = currentUser.displayName || currentUser.username;

    displayName.textContent = name;
    username.textContent = `@${currentUser.username}`;

    const initials = name
      .trim()
      .split(/\s+/)
      .map(word => word[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();

    avatar.textContent = initials || "G";

    loggedOutOptions.classList.add("hidden");
    loggedInOptions.classList.remove("hidden");

  } else {
    displayName.textContent = "Guest";
    username.textContent = "Not signed in";
    avatar.textContent = "G";

    loggedOutOptions.classList.remove("hidden");
    loggedInOptions.classList.add("hidden");
  }
}

async function loadCurrentUser() {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      credentials: "include"
    });

    if (!response.ok) {
      currentUser = null;
      updateProfileUI();
      return;
    }

    currentUser = await response.json();
    updateProfileUI();

  } catch (error) {
    console.error("Could not load current account:", error);
    currentUser = null;
    updateProfileUI();
  }
}

// REQUIRE LOGIN FOR ACCOUNT FEATURES
function requireLogin() {
  if (currentUser) return true;

  showToast("Please log in to use this feature.");
  switchTab("auth");
  showAuthForm("login");

  return false;
}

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
  if (formattedReviews.length > 0) {
    existing.reviews = formattedReviews;
  }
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
    const shelfRes = await fetch(`${API_BASE_URL}/shelf`, {
      credentials: "include"
    });

    if (shelfRes.ok) {
      const shelfItems = await shelfRes.json();
      tbrSet = new Set(
        shelfItems.map(item => item.book?.slug).filter(Boolean)
      );

      saveStoredData("kabanata_tbr", [...tbrSet]);

    } else if (shelfRes.status === 401) {
      // Guest user: clear previously saved TBR data
      tbrSet = new Set();
      saveStoredData("kabanata_tbr", []);
    }

    renderTrendingMarquee();
    filterBooks();
    updateShelfCounter();
  } catch {
    console.warn("Backend offline — running with local starter data.");
  }
}



/* ==================== BOOK DATABASE (WITH YOUR ASSETS + CATALOG) ==================== */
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
    id: "ella",
    title: "Ella Arcangel: Lupa at Dugo",
    author: "Julius Villanueva",
    publisher: "Komiket",
    language: "Tagalog",
    format: "Komiks",
    trope: "Mythology",
    rating: 4.9,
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

/* Extra author spotlight mini-works for hover popover support */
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
    image: "assets/vine-of-hearts.jpg",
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
    image: "assets/fires-of-december.jpg",
    fallbackBg: "linear-gradient(145deg, #5E2724, #23120B)",
    synopsis: "In this standalone Cosmere novel told by Hoid, a young woman named December discovers a devastating plague threatening a forgotten land sustained by colorful rivers of demon blood.",
    reviews: ['"Expected publication: December 8, 2026 — Standalone Cosmere adventure." — @cosmere_mnl']
  }
};

/* ==================== STATE (TBR & CART) ==================== */

// Retrieve previously saved data from localStorage
function loadStoredData(key, fallback) {
  try {
    const savedData = localStorage.getItem(key);
    return savedData !== null ? JSON.parse(savedData) : fallback;
  } catch (error) {
    console.warn(`Could not load ${key}:`, error);
    return fallback;
  }
}

// Save data to localStorage
function saveStoredData(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (error) {
    console.warn(`Could not save ${key}:`, error);
  }
}


// Restore saved TBR shelf and cart
const savedTBR = loadStoredData("kabanata_tbr", []);
const savedCart = loadStoredData("kabanata_cart", []);

let tbrSet = new Set(
  Array.isArray(savedTBR) ? savedTBR : []
);

let cartList = Array.isArray(savedCart) ? savedCart : [];

const storedReviews = loadStoredData("kabanata_reviews", {});

let savedBookReviews =
  storedReviews && typeof storedReviews === "object" && !Array.isArray(storedReviews)
    ? storedReviews
    : {};

// Apply saved reviews to a book when it becomes available
function applySavedReviews(book) {
  if (Array.isArray(savedBookReviews[book.id])) {
    book.reviews = [...savedBookReviews[book.id]];
  }
}

// Restore reviews for existing books
booksData.forEach(applySavedReviews);
Object.values(extraSpotlightBooks).forEach(applySavedReviews);

let currentPopoverBookId = null;
let hidePopoverTimer = null;

function updateShelfCounter() {
  const total = tbrSet.size + cartList.length;
  document.getElementById("shelfCount").textContent = total;
}


// LOGIN FORM HANDLER
document.getElementById("loginForm")?.addEventListener("submit", async function (event) {
  event.preventDefault();

  const username = document.getElementById("loginUsername").value.trim();
  const password = document.getElementById("loginPassword").value;

  try {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ username, password })
    });

    const data = await response.json();

    if (!response.ok) {
      showToast(data.message || "Login failed.");
      return;
    }

    showToast("Welcome back to Kabanata!");

    // Refresh the page after successful login.
    window.location.reload();

  } catch (error) {
    console.error("Login error:", error);
    showToast("Unable to connect to the server.");
  }
});



function showAuthForm(form) {
  const loginPanel = document.getElementById("loginPanel");
  const signupPanel = document.getElementById("signupPanel");

  if (form === "signup") {
    loginPanel.classList.add("hidden");
    signupPanel.classList.remove("hidden");
  } else {
    signupPanel.classList.add("hidden");
    loginPanel.classList.remove("hidden");
  }
}


// SIGNUP FORM HANDLER
document.getElementById("signupForm")?.addEventListener("submit", async function (event) {
  event.preventDefault();

  const username = document.getElementById("signupUsername").value.trim();
  const displayName = document.getElementById("signupDisplayName").value.trim();
  const password = document.getElementById("signupPassword").value;
  const confirmPassword = document.getElementById("confirmPassword").value;

  if (password !== confirmPassword) {
    showToast("Passwords do not match.");
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/auth/signup`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        username,
        displayName,
        password
      })
    });

    const data = await response.json();

    if (!response.ok) {
      showToast(data.message || "Signup failed.");
      return;
    }

    showToast("Account created successfully!");

    document.getElementById("signupForm").reset();
    showAuthForm("login");

  } catch (error) {
    console.error("Signup error:", error);
    showToast("Unable to connect to the server.");
  }
});



/* ==================== PROFILE DROPDOWN ==================== */

function toggleProfileDropdown() {
  const dropdown = document.getElementById("profileDropdown");
  const button = document.getElementById("profileMenuButton");

  dropdown.classList.toggle("hidden");

  button.setAttribute(
    "aria-expanded",
    !dropdown.classList.contains("hidden")
  );
}

function closeProfileDropdown() {
  const dropdown = document.getElementById("profileDropdown");
  const button = document.getElementById("profileMenuButton");

  dropdown.classList.add("hidden");
  button.setAttribute("aria-expanded", "false");
}



async function handleProfileAction(action) {
  closeProfileDropdown();

  if (action === "login") {
    switchTab("auth");

  } else if (action === "signup") {
    switchTab("auth");
    showAuthForm("signup");

  } else if (action === "logout") {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/logout`, {
        method: "POST",
        credentials: "include"
      });

      if (!response.ok) {
        showToast("Unable to sign out. Please try again.");
        return;
      }

      showToast("You have successfully signed out!");
      window.location.reload();

    } catch (error) {
      console.error("Logout error:", error);
      showToast("Unable to connect to the server.");
    }

  } else if (action === "delete") {
    const confirmed = window.confirm(
      "Are you sure you want to delete your Kabanata account? This action cannot be undone."
    );

    if (!confirmed) return;

    try {
      const response = await fetch(`${API_BASE_URL}/auth/delete-account`, {
        method: "DELETE",
        credentials: "include"
      });

      const data = await response.json();

      if (!response.ok) {
        showToast(data.message || "Unable to delete your account.");
        return;
      }

      showToast("Your account has been successfully deleted.");
      window.location.reload();

    } catch (error) {
      console.error("Delete account error:", error);
      showToast("Unable to connect to the server.");
    }
  }
}







/* ==================== TAB SWITCHING ==================== */
function switchTab(tab) {
  const views = {
    home: document.getElementById("view-home"),
    explore: document.getElementById("view-explore"),
    team: document.getElementById("view-team"),
    auth: document.getElementById("view-auth"),
    help: document.getElementById("view-help"),
    privacy: document.getElementById("view-privacy"),
    events: document.getElementById("view-events"),
    communities: document.getElementById("view-communities"),
    blog: document.getElementById("view-blog"),
  };

  const target = views[tab] ? tab : "home";

  if (typeof forceHidePopover === "function") {
    forceHidePopover();
  }

  // Hide all main views first
  Object.values(views).forEach(view => view?.classList.add("hidden"));
  document.querySelectorAll(".nav-links a").forEach(link => link.classList.remove("active"));

  // Show the selected view
  views[target]?.classList.remove("hidden");
  document.getElementById(`nav-${target}`)?.classList.add("active");

  if (target === "explore") {
    if (typeof filterBooks === "function") {
      filterBooks();
    }
  } else if (target === "events") {
    loadEvents();
  } else if (target === "communities") {
    renderCommunities();
    loadCommunityPosts();
  } else if (target === "blog") {
    renderMyBlog();
    loadCommunityPosts();
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function showHelp() {
  history.pushState({ page: "help" }, "", "#view-help");
  switchTab("help");
}
/* ==================== ABOUT US NAVIGATION ==================== */


function showAboutUs() {
  history.pushState({ page: "team" }, "", "#view-team");

  switchTab("team");
  renderTeamBooks();

  const openBook = document.getElementById("teamOpenBook");
  const landing = document.getElementById("teamLanding");

  openBook?.classList.add("hidden");
  landing?.classList.remove("hidden");

  window.scrollTo({ top: 0, behavior: "smooth" });
}





/* ====🔴ADD INFO HERE!!!🔴======= */

/* ==================== BEHIND THE SHELF: TEAM MEMBERS ==================== */

// Temporary member information.
// We will replace these placeholders with your actual team details later.
const teamMembers = [
  {
    role: "Scrum Master",
    firstName: "Romar",
    lastName: "M. Gallaza",
    photo: "assets/gallaza.jpg",
    photoSrcset: "assets/team/gallaza-320.jpg 320w, assets/team/gallaza-480.jpg 480w, assets/team/gallaza-640.jpg 640w, assets/gallaza.jpg 1080w",
    bio: "A third-year BS Computer Science student at the Polytechnic University of the Philippines – Manila who enjoys sharing his weird ideas and bringing them to life, as well as leading group activities toward success. For Kabanata, Romar led the creation of the platform's main tabs and guided the direction the group took in each sprint of the design process.  ",
    favoriteBook: "The Hunger Games Book Series by Suzanne Collins,<br>The Seven Sisters by Lucinda Riley",
    contact: "<b>Email</b>: romargallaza610@gmail.com<br><b>GitHub</b>: Romar-jpg <br><b>LinkedIn</b>: https://www.linkedin.com/in/romar-gallaza-729b5a386/ <br>"
  },
  {
    role: "Product Owner",
    firstName: "Jasmine",
    lastName: "Rose A. Lague",
    photo: "assets/team/lague-1000.jpg",
    photoSrcset: "assets/team/lague-320.jpg 320w, assets/team/lague-480.jpg 480w, assets/team/lague-640.jpg 640w, assets/team/lague-1000.jpg 1000w",
    bio: "A 3rd-year Computer Science student from PUP Manila who is interested in Data Analytics and Web Development, exploring how insights can improve web experiences. For Kabanata, she helped to manage project backlogs and documented meetings, ensuring that the website aligned with its goals.",
    favoriteBook: "Debut or Die by DS.Back",
    contact: "<b>Email</b>: jasmineroselague39@gmail.com<br><b>GitHub</b>: rosymin<br><b>LinkedIn</b>: https://www.linkedin.com/in/jasmine-rose-lague-769b852b9/<br>"
  },
  {
    role: "Developer",
    firstName: "Armie",
    lastName: "Selestine C. Cerrafon",
    photo: "assets/ac.jpg",
    photoSrcset: "assets/team/ac-320.jpg 320w, assets/team/ac-480.jpg 480w, assets/team/ac-640.jpg 640w, assets/ac.jpg 1020w",
    bio: "Armie is a third-year Computer Science student with an interest in data science, where she can find significance in figures. In her free time, she loves learning new skills especially when it involves creating. Outside of tech, she is a music and art enthusiast, appreciating them in all their unique forms. She enjoys finding ways to integrate her love for art and tech, and she demonstrated that in this project, Kabanata, where she took part in the development and UI/UX design of the platform.",
    favoriteBook: "The Kite Runner by Khaled Hosseini",
    contact: "<b>Email</b>: armie.cerrafon@gmail.com<br><b>GitHub</b>: derpis404<br>"
  },
  {
    role: "Developer",
    firstName: "Cyrus",
    lastName: "Jacob C. Magpantay",
    photo: "assets/magpantay.JPG",
    photoSrcset: "assets/team/magpantay-320.jpg 320w, assets/team/magpantay-480.jpg 480w, assets/team/magpantay-640.jpg 640w, assets/magpantay.JPG 704w",
    bio: "A third-year Computer Science student from PUP Sta Mesa who's interested in the field of data science in finding useful insights and data to create efficient solutions. For the development of Kabanata, he took on the role of the developer, focusing on the overall aspect and function of the web application.",
    favoriteBook: "The Perks of Being a Wallflower by Stephen Chbosky",
    contact: "<b>Email</b>: cyrusjacob1001@gmail.com<br><b>GitHub</b>: cyrusinthesun/<br>"
  },
  {
    role: "Developer",
    firstName: "Aaron",
    lastName: "Kerk P. Mendoza",
    photo: "assets/team/mendoza-1000.jpg",
    photoSrcset: "assets/team/mendoza-320.jpg 320w, assets/team/mendoza-480.jpg 480w, assets/team/mendoza-640.jpg 640w, assets/team/mendoza-1000.jpg 1000w",
    bio: "An aspiring creative director and web developer from Quezon City, Philippines, whose priorities are integrating the intricate nature of technological systems in arts, particularly in the field of advertising and communication arts. As his first major project, Aaron was one of those who took charge in developing Kabanata.",
    favoriteBook: "Sharp Objects by Gillian Flynn",
    contact: "<b>Email</b>: aaronkerkm@gmail.com<br><b>GitHub</b>: lhadypirena<br>"
  }
];


let currentTeamMemberIndex = 0;
let teamFlipbookInitialized = false;

// Team photos are offered at several sizes (assets/team/) so the browser can pick the one closest to the
// pixels it actually needs (100%-300% display scaling). Shrinking a 4000px original down to a ~250px slot
// makes the browser alias it, which is what looked pixelated. The slots are at most 250 CSS px wide.
function teamPhotoAttrs(member) {
  return `src="${member.photo}" srcset="${member.photoSrcset}" sizes="250px"`;
}

// Create the individual book pages

function renderTeamFlipbook() {
  const flipbook = document.getElementById("teamFlipbook");

  if (!flipbook) return;

  let pages = `
    <div class="team-flip-page team-front-cover">
    </div>
  `;

  teamMembers.forEach((member, index) => {
    pages += `
      <div class="team-flip-page team-profile-page">
        <div class="team-profile-content">
          <p class="team-page-label">MEET THE TEAM · ${index + 1}</p>
          <p class="team-profile-role">${member.role}</p>
          <img ${teamPhotoAttrs(member)} alt="${member.firstName} ${member.lastName}">
          <h2>${member.firstName}</h2>
          <p class="team-profile-lastname">${member.lastName}</p>
        </div>
      </div>

      <div class="team-flip-page team-bio-page">
        <div class="team-bio-content">
          <h2>Meet ${member.firstName}!</h2>
          <div class="team-bio-divider"></div>
          <p class="team-member-bio">${member.bio}</p>
          <div class="team-member-favorite">
            <strong>Favorite Book</strong>
            <p>${member.favoriteBook || "Not specified"}</p>
          </div>
          <div class="team-member-contact">
            <strong>Get in touch</strong>
            <p>${member.contact}</p>
          </div>
          <span class="team-page-number">${index + 1}</span>
        </div>
      </div>
    `;
  });

  flipbook.innerHTML = pages;
}


// Create the five book covers on the shelf

function renderTeamBooks() {
  const collection = document.getElementById("teamBookCollection");

  collection.innerHTML = teamMembers.map((member, index) => `
    <button type="button" class="team-member-book"
      onclick="openTeamBook(${index})">
      <div class="team-book-cover">
        <p class="team-book-role">${member.role}</p>
        <img ${teamPhotoAttrs(member)} alt="${member.firstName} ${member.lastName}">
        <h2>${member.firstName}</h2>
        <p class="team-book-lastname">${member.lastName}</p>
      </div>
    </button>
  `).join("");

  if (!teamFlipbookInitialized) {
    renderTeamFlipbook();
  }
}


// Update the member indicator
function updateTeamPageIndicator() {
  const currentPage = currentTeamMemberIndex + 1;
  const totalPages = teamMembers.length;

  document.getElementById("teamPageIndicator").textContent =
    `${currentPage} / ${totalPages}`;

  const prevButton = document.getElementById("teamPrevBtn");
  const nextButton = document.getElementById("teamNextBtn");

  // Previous button
  prevButton.textContent =
    currentTeamMemberIndex === 0
      ? `← Jump to Page ${totalPages}`
      : "← Previous";

  // Next button
  nextButton.textContent =
    currentTeamMemberIndex === totalPages - 1
      ? "Jump to Page 1 →"
      : "Next →";
}

// Initialize Turn.js after the book becomes visible
function initializeTeamFlipbook() {
  const flipbook = $("#teamFlipbook");

  if (teamFlipbookInitialized) {
    flipbook.turn("page", currentTeamMemberIndex * 2 + 2);
    return;
  }

  const bookWidth = Math.min(1000, flipbook[0].clientWidth);
  const alignedBookWidth = bookWidth - (bookWidth % 2);

  flipbook.turn({
    width: alignedBookWidth,
    height: 520,
    display: "double",
    autoCenter: true,
    gradients: true,
    acceleration: true,
    elevation: 50,
    duration: 1000,

    when: {
      turned: function(event, page) {
        if (page >= 2 && page <= teamMembers.length * 2 + 1) {
          currentTeamMemberIndex = Math.floor((page - 2) / 2);
          updateTeamPageIndicator();
        }
      }
    }
  });

  teamFlipbookInitialized = true;

  flipbook.turn("page", currentTeamMemberIndex * 2 + 2);
}

// Open a selected member's book
function openTeamBook(index) {
  if (index < 0 || index >= teamMembers.length) return;

  currentTeamMemberIndex = index;

  const landing = document.getElementById("teamLanding");
  const openBook = document.getElementById("teamOpenBook");

  if (!openBook.classList.contains("hidden")) {
    $("#teamFlipbook").turn("page", index * 2 + 2);
    updateTeamPageIndicator();
    return;
  }

  landing.classList.remove("team-shelf-exit");
  openBook.classList.remove("team-book-enter");

  landing.classList.add("team-shelf-exit");

  setTimeout(() => {
    landing.classList.add("hidden");
    landing.classList.remove("team-shelf-exit");

    openBook.classList.remove("hidden");

    void openBook.offsetWidth;

    openBook.classList.add("team-book-enter");

    initializeTeamFlipbook();
    updateTeamPageIndicator();
  }, 300);

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function changeTeamMemberWithFade(index) {
  const flipbook = document.getElementById("teamFlipbook");

  flipbook.classList.add("team-flipbook-resetting");

  setTimeout(() => {
    currentTeamMemberIndex = index;

    $("#teamFlipbook").turn("page", index * 2 + 2);
    updateTeamPageIndicator();

    flipbook.classList.remove("team-flipbook-resetting");
  }, 200);
}

// Turn to the previous member
function previousTeamMember() {
  const previousIndex =
    (currentTeamMemberIndex - 1 + teamMembers.length) % teamMembers.length;

  const isLooping = currentTeamMemberIndex === 0;

  if (isLooping) {
    changeTeamMemberWithFade(previousIndex);
  } else {
    currentTeamMemberIndex = previousIndex;
    $("#teamFlipbook").turn("page", previousIndex * 2 + 2);
  }
}

// Turn to the next member
function nextTeamMember() {
  const nextIndex =
    (currentTeamMemberIndex + 1) % teamMembers.length;

  const isLooping =
    currentTeamMemberIndex === teamMembers.length - 1;

  if (isLooping) {
    changeTeamMemberWithFade(nextIndex);
  } else {
    currentTeamMemberIndex = nextIndex;
    $("#teamFlipbook").turn("page", nextIndex * 2 + 2);
  }
}

// Close the book and return to the shelf
function closeTeamBook() {
  const landing = document.getElementById("teamLanding");
  const openBook = document.getElementById("teamOpenBook");

  openBook.classList.remove("team-book-enter");
  openBook.classList.add("team-book-exit");

  setTimeout(() => {
    openBook.classList.add("hidden");
    openBook.classList.remove("team-book-exit");

    landing.classList.remove("hidden");
    landing.classList.remove("team-shelf-return");

    void landing.offsetWidth;

    landing.classList.add("team-shelf-return");
  }, 380);

  window.scrollTo({ top: 0, behavior: "smooth" });
}



/* ==================== RENDER TRENDING INFINITE MARQUEE ==================== */
function renderTrendingMarquee() {
  const track = document.getElementById("trendingTrack");
  const trendingBooks = booksData.slice(0, 6);

  const buildGroupHTML = (isDuplicate) => {
    return `<ul class="group" ${isDuplicate ? 'aria-hidden="true"' : ''}>` +
      trendingBooks.map(b => `
        <li class="card-item">
          <a href="#" class="card-link" ${isDuplicate ? 'tabindex="-1"' : ''}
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
      `).join('') +
    `</ul>`;
  };

  track.innerHTML = buildGroupHTML(false) + buildGroupHTML(true);
}

/* ==================== GLIDE-IN BOOK POPOVER LOGIC ==================== */
function getBookById(id) {
  return booksData.find(b => b.id === id) ||
         searchedBooks.find(b => b.id === id) ||
         extraSpotlightBooks[id];
}

function formatBookSynopsisHTML(rawText) {
  if (!rawText || rawText === "No available synopsis.") {
    return "No available synopsis.";
  }

  // Decode HTML entities if double-encoded by the API
  const decoder = document.createElement("textarea");
  decoder.innerHTML = rawText;
  let cleaned = decoder.value;

  // Convert block tags and double newlines into paragraph boundaries
  cleaned = cleaned
    .replace(/<\/p>\s*<p[^>]*>/gi, "\n\n")
    .replace(/<br\s*\/?>\s*<br\s*\/?>/gi, "\n\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?p[^>]*>/gi, "\n\n");

  // Strip all HTML tags except safe inline emphasis (<b>, <strong>, <i>, <em>)
  cleaned = cleaned.replace(/<(?!\/?(?:b|strong|i|em)\b)[^>]+>/gi, "");

  // Split into clean paragraphs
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
    // Keep hover popover compact as plain text
    const temp = document.createElement("div");
    temp.innerHTML = formatBookSynopsisHTML(text);
    element.textContent = temp.textContent.replace(/\s+/g, " ").trim();
  }
}

function showBookPopover(event, bookId) {
  cancelHidePopover();
  const book = getBookById(bookId);
  if (!book) return;

  currentPopoverBookId = bookId;
  const popover = document.getElementById("book-hover-popover");

  document.getElementById("popTags").innerHTML = `
    <span class="pop-tag">${book.publisher}</span>
    <span class="pop-tag format">${book.format}</span>
  `;
  document.getElementById("popLang").textContent = book.language;
  document.getElementById("popTitle").textContent = book.title;
  document.getElementById("popAuthor").textContent = `by ${book.author}`;
  document.getElementById("popRating").textContent = `★★★★★ (${book.rating})`;
  renderSynopsisText(document.getElementById("popSynopsis"), book.synopsis);
  document.getElementById("popReviews").innerHTML = book.reviews.map(r => `<div class="pop-review-item">${r}</div>`).join('');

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

  // Smart positioning near hovered element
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
  popover.classList.remove("visible");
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


/* ==================== TBR & CART ACTIONS ==================== */
async function toggleTBR(bookId) {
  if (!requireLogin()) return;
  const book = getBookById(bookId);
  if (!book) return;

  if (tbrSet.has(bookId)) {
    tbrSet.delete(bookId);
    showToast(`Removed "${book.title}" from TBR Shelf`);
  } else {
    tbrSet.add(bookId);
    showToast(`Added "${book.title}" to your TBR Shelf!`);
  }

  // Save the updated TBR shelf
  saveStoredData("kabanata_tbr", [...tbrSet]);

  updateShelfCounter();
  filterBooks();

// Persist to SQLite backend
try {
  await fetch(`${API_BASE_URL}/shelf/toggle`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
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

async function addToCart(bookId) {
  if (!requireLogin()) return;

  const book = getBookById(bookId);
  if (!book) return;

  if (cartList.some(item => item.id === bookId)) {
    showToast(`"${book.title}" is already in your Cart.`);
    return;
  }

const payload = {
  id: book.id,
  title: book.title,
  price: book.price ?? 0,
  image: book.image || ""
};

async function refreshCartImages() {
  for (const item of cartList) {
    const book = getBookById(item.id);

    if (!book) {
      console.warn(`Book not found: ${item.id}`);
      continue;
    }

    const payload = {
      id: book.id,
      title: book.title,
      price: book.price ?? 0,
      image: book.image || ""
    };

    try {
      const response = await fetch(`${API_BASE_URL}/cart`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      Object.assign(item, payload);
      console.log(`Updated cart image for: ${book.title}`);
    } catch (error) {
      console.error(`Failed to update ${book.title}:`, error);
    }
  }

  saveStoredData("kabanata_cart", cartList);
  console.log("Cart image refresh completed.");
}
  try {
    const res = await fetch(`${API_BASE_URL}/cart`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    cartList.push(payload);
    saveStoredData("kabanata_cart", cartList);
    updateShelfCounter();
    showToast(`Added "${book.title}" (₱${payload.price}) to Cart!`);
  } catch (err) {
    console.error("Failed to save cart item:", err);
    showToast("Could not save item to cart.");
  }
}

function openShelfDrawer() {
  if (!requireLogin()) return;
  const body = document.getElementById("shelfDrawerBody");
  const tbrBooks = Array.from(tbrSet).map(id => getBookById(id)).filter(Boolean);
  const cartTotal = cartList.reduce((sum, item) => sum + item.price, 0);

  body.innerHTML = `
    <h3 style="font-size: 1rem; color: var(--spiced-wine); margin-bottom: 0.65rem;"><i class="fa-solid fa-cart-shopping ico-drawer-cart" aria-hidden="true"></i> Shopping Cart (${cartList.length})</h3>
    ${cartList.length === 0 ? '<p style="font-size:0.85rem; color:var(--text-muted); margin-bottom:1.25rem;">No items in cart yet.</p>' : `
      <div style="display:flex; flex-direction:column; gap:0.6rem; margin-bottom:1rem;">
        ${cartList.map(item => `
          <div class="drawer-item">
            <div>
              <div style="font-weight:700; font-size:0.88rem;">${item.title}</div>
              <div style="font-size:0.8rem; color:var(--spiced-wine);">₱${item.price}.00</div>
            </div>
<button type="button" class="mini-remove-btn" onclick="removeFromCart('${item.id}')">Remove</button>          </div>
        `).join('')}
      </div>
      <div style="font-weight:700; font-size:0.95rem; margin-bottom:1.5rem; text-align:right;">Total: ₱${cartTotal}.00</div>
    `}

    <h3 style="font-size: 1rem; color: var(--spiced-wine); margin-bottom: 0.65rem; border-top: 1px solid var(--border-soft); padding-top: 1rem;"><i class="fa-solid fa-bookmark ico-drawer-bookmark" aria-hidden="true"></i> To-Be-Read (TBR) Shelf (${tbrBooks.length})</h3>
    ${tbrBooks.length === 0 ? '<p style="font-size:0.85rem; color:var(--text-muted);">Your TBR shelf is empty.</p>' : `
      <div style="display:flex; flex-direction:column; gap:0.6rem;">
        ${tbrBooks.map(b => `
          <div class="drawer-item">
            <div>
              <div style="font-weight:700; font-size:0.88rem;">${b.title}</div>
              <div style="font-size:0.78rem; color:var(--text-muted);">by ${b.author}</div>
            </div>
            <button type="button" class="mini-remove-btn" onclick="toggleTBR('${b.id}'); openShelfDrawer();">Remove</button>
          </div>
        `).join('')}
      </div>
    `}
  `;

  document.getElementById("shelfOverlay").classList.add("active");
}

async function removeFromCart(id) {
  try {
    const res = await fetch(`${API_BASE_URL}/cart/${encodeURIComponent(id)}`, {
      method: "DELETE"
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    cartList = cartList.filter(i => i.id !== id);
    saveStoredData("kabanata_cart", cartList);
    updateShelfCounter();
    openShelfDrawer();
  } catch (err) {
    console.error("Failed to remove cart item:", err);
    showToast("Could not remove item from cart.");
  }
}

async function loadCartFromDB() {

  // Guests should not load saved cart data
  if (!currentUser) {
    cartList = [];
    saveStoredData("kabanata_cart", []);
    updateShelfCounter();
    return;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/cart`, {
      credentials: "include"
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    cartList = await res.json();
    saveStoredData("kabanata_cart", cartList);
    updateShelfCounter();

  } catch (err) {
    console.warn("Could not load cart from SQLite:", err.message);
  }
}

function closeShelfDrawer(e) {
  if (e.target.id === "shelfOverlay") forceCloseShelfDrawer();
}

function forceCloseShelfDrawer() {
  document.getElementById("shelfOverlay").classList.remove("active");
}

/* ==================== EXPLORE & SHOP FILTERING ==================== */
let activeQuickTag = "All";
let searchedBooks = [];
let exploreSearchTimer;

/* ==================== POPULAR TAGS + LIVE API FETCH ==================== */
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

  // Use a tailored search query if mapped, otherwise search the tag name directly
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
  const query = document.getElementById("searchInput").value.toLowerCase();
  const markets = getCheckedValues(".market-filter");
  const pubs = getCheckedValues(".pub-filter");
  const langs = getCheckedValues(".lang-filter");
  const fmts = getCheckedValues(".fmt-filter");
  const sort = document.getElementById("sortSelect").value;

  let filtered = [...booksData, ...searchedBooks].filter(b => {const matchesQuery =
  String(b.title || "").toLowerCase().includes(query) ||
  String(b.author || "").toLowerCase().includes(query) ||
  String(b.publisher || "").toLowerCase().includes(query) ||
  String(b.trope || "").toLowerCase().includes(query);
    
    const matchesMarket = markets.length === 0 || markets.includes(b.marketType);
    const matchesPub = pubs.length === 0 || pubs.some(pub =>
  String(b.publisher || "").toLowerCase().includes(pub.toLowerCase())
    );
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
  document.getElementById("bookCount").textContent = `Showing ${list.length} book${list.length === 1 ? "" : "s"}`;

  grid.innerHTML = list.map(b => {
    const isAdded = tbrSet.has(b.id);
    let marketBadge = "";
    let priceLine = "";
    let primaryBtn = "";

    
if (b.marketType === "sale") {
  marketBadge = `<span class="market-badge sale">For Sale</span>`;
  priceLine = `<div class="price-tag">₱ ${b.price}.00</div>`;
  primaryBtn = `<button type="button" class="shop-action-btn" onclick="event.preventDefault(); event.stopPropagation(); addToCart('${b.id}')">Add to Cart</button>`;
  } else if (b.marketType === "swap") {
    marketBadge = `<span class="market-badge swap">Open for Swap</span>`;
    priceLine = `<div class="swap-tag"><i class="fa-solid fa-rotate ico-swap" aria-hidden="true"></i>${b.condition}</div>`;
    primaryBtn = `<button type="button" class="shop-action-btn swap" onclick="event.preventDefault(); event.stopPropagation(); showToast('Swap proposal sent to ${b.seller}!')">Propose Swap</button>`;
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
        <div class="stars">★★★★★ <span style="color:var(--text-muted); font-size:0.78rem;">(${b.rating})</span></div>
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
  document.querySelectorAll('input[type="checkbox"]').forEach(cb => cb.checked = false);
  document.getElementById("searchInput").value = "";
  activeQuickTag = "All";
  document.querySelectorAll(".pill").forEach((p, idx) => p.classList.toggle("active", idx === 0));
  filterBooks();
}


/* ==================== SHOWCASE CAROUSEL & TRIVIA ==================== */
function filterShowcase(pub, btn) {
  document.querySelectorAll(".pub-pill").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");

  // Use all 9 starter Pinoy Lit entries instead of just the first 4
  const showcasePool = booksData.slice(0, 9);
  const list = pub === "All"
    ? showcasePool
    : showcasePool.filter(i => i.publisher.toLowerCase().includes(pub.toLowerCase()));

  const row = document.getElementById("showcaseRow");
  row.scrollLeft = 0;

  row.innerHTML = list.map(i => `
    <div class="showcase-card"
         onclick="openBookModal('${i.id}')"
         onmouseenter="showBookPopover(event, '${i.id}')"
         onmouseleave="scheduleHidePopover()">
      <div class="showcase-cover" style="background: ${i.fallbackBg}">
        ${i.image ? `<img src="${i.image}" alt="${i.title}" class="showcase-img" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">` : ''}
        <div class="cover-fallback" style="position:relative; z-index:2; display:${i.image ? 'none' : 'flex'}; flex-direction:column; align-items:center; justify-content:center; height:100%; padding:0.75rem; text-align:center;">
          <span class="fallback-pub">${i.publisher}</span>
          <span class="fallback-title">${i.title}</span>
        </div>
      </div>
      <div style="font-weight:700; font-size:0.85rem; margin-top:0.5rem;">${i.title}</div>
      <div style="font-size:0.75rem; color:var(--text-muted);">${i.publisher}</div>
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
  document.getElementById("homeTriviaText").textContent = triviaFacts[triviaIdx];
}


function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}

/* ==================== LIVE BOOK API FETCHER (ASP.NET CORE PROXY -> OPEN LIBRARY) ==================== */
const fallbackGradients = [
  "linear-gradient(145deg, #2C3E50, #5E2724)",
  "linear-gradient(145deg, #5E2724, #23120B)",
  "linear-gradient(145deg, #4E5438, #23120B)",
  "linear-gradient(145deg, #8C583A, #23120B)"
];



function mapOpenLibraryDocs(docs) {
  return (docs || []).map((doc, index) => {
    const cleanId = (doc.key || `book_${index}`).replace("/works/", "ol_");
    const mappedLang = doc.language?.[0] === "tgl"
      ? "Tagalog"
      : doc.language?.[0] === "eng"
        ? "English"
        : "Other";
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
      price: marketType === "sale" ? 350 + (index * 35) : undefined,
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

function mapGoogleBooksItems(items) {
  return items.map((item, index) => {
    const book = item.volumeInfo || {};
    const coverUrl = book.imageLinks?.thumbnail
      ?.replace("http://", "https://");

    return {
      id: `google-${item.id}`,
      workKey: item.id,
      title: book.title || "Untitled Work",
      author: book.authors?.slice(0, 2).join(", ") || "Unknown Author",
      publisher: book.publisher || "Unknown Publisher",
      language: book.language || "Unknown",
      format: book.printType || "BOOK",
      trope: book.categories?.[0] || "All",
      matchedQuickTag: "",
      rating: book.averageRating || 0,
      trending: booksData.length + index + 1,
      marketType: "Online",
      price: book.saleInfo?.listPrice?.amount || 0,
      condition: "New",
      seller: book.publisher || "Google Books",
      gallery: coverUrl ? [coverUrl] : [],
      image: coverUrl || "",
      fallbackBg: "#F5E6D3",
      synopsis: book.description || "No synopsis available.",
      reviews: []
    };
  });
}

async function fetchBooksFromAPI(searchTerm) {
  try {
    const url = `${API_BASE_URL}/books/search?q=${encodeURIComponent(searchTerm)}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("Backend request failed");
    }

    const data = await response.json();

    const apiBooks = mapGoogleBooksItems(data.items || []);

    apiBooks.forEach(applySavedReviews);

    searchedBooks = apiBooks;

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

    if (!response.ok) {
      throw new Error(`Open Library HTTP ${response.status}`);
    }

    const data = await response.json();

    const apiBooks = mapOpenLibraryDocs(data.docs || []);

    // Restore previously saved reviews for fetched books
    apiBooks.forEach(applySavedReviews);

    searchedBooks = apiBooks;

    appendDynamicTags(data.docs || []);
    filterBooks();

  } catch (fallbackErr) {
    console.error("Open Library fallback failed:", fallbackErr);
    filterBooks();
  }
}


/* ==================== BOOK DETAIL MODAL & INTERACTIVE CAROUSEL ==================== */
let currentModalBookId = null;
let modalSlides = [];
let modalSlideIdx = 0;

function openBookModal(bookId) {
  const book = getBookById(bookId);
  if (!book) return;

  forceHidePopover();
  currentModalBookId = bookId;

  // Build carousel slides: use API gallery if available, plus styled edition card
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

  // Always include a Kabanata typography/edition card as a slide (or primary slide if no image exists)
  modalSlides.push({
    type: "card",
    caption: `${book.publisher} • ${book.format}`
  });

  modalSlideIdx = 0;
  renderModalCarousel(book);

  // Populate metadata, synopsis, and reviews
  document.getElementById("modalBadges").innerHTML = `
    <span class="pop-tag">${book.publisher}</span>
    <span class="pop-tag format">${book.format}</span>
    <span class="meta-chip">${book.language}</span>
  `;
  document.getElementById("modalBookTitle").textContent = book.title;
  document.getElementById("modalBookAuthor").textContent = `by ${book.author}`;
  document.getElementById("modalRatingRow").textContent = `★★★★★ (${book.rating})`;
  renderSynopsisText(document.getElementById("modalBookSynopsis"), book.synopsis);

  syncModalActionButtons(book);
  renderModalReviews(book);

  document.getElementById("bookModalOverlay").classList.add("active");

  // If this book came from Open Library and hasn't loaded its full work description yet, fetch it now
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
          renderSynopsisText(
            document.getElementById("modalBookSynopsis"),
            book.synopsis
          );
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
  // Save this book's updated reviews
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
  document.getElementById("bookModalOverlay").classList.remove("active");
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") forceCloseBookModal();
});

/* ==================== UPCOMING RELEASE COUNTDOWNS ==================== */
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

/* ==================== COMMUNITY: EVENTS, CIRCLES & MY BLOG ==================== */
// Talks to the Kabanata.Api /blogs and /events endpoints. Reading is public;
// posting, replying, voting and pinning need a logged-in account.
// All user-written text is rendered with textContent (never innerHTML).

const COMMUNITY_TABS = ["events", "communities", "blog"];
const DEFAULT_CIRCLE = "r/BookTalk";
const DEFAULT_BLOG_CIRCLE = "r/ReaderBlogs";

let communityPosts = [];          // threads from GET /blogs, newest first
let communityPostsState = "idle"; // idle | loading | ready | error
let communityFilter = null;       // "mine" | "all" | "r/CircleName"
let pinnedEvents = [];
let eventsState = "idle";         // idle | loading | ready | error

const expandedReplyPosts = new Set();
const revealedSpoilerPosts = new Set();
const replyDrafts = new Map();

function byId(id) {
  return document.getElementById(id);
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function elButton(className, text, onClick) {
  const button = el("button", className, text);
  button.type = "button";
  if (onClick) button.addEventListener("click", onClick);
  return button;
}

// Font Awesome icon, e.g. elIcon("fa-comment ico-feed-reply") -> <i class="fa-solid fa-comment ico-feed-reply">
function elIcon(classes) {
  const icon = el("i", `fa-solid ${classes}`);
  icon.setAttribute("aria-hidden", "true");
  return icon;
}

// Navigate to a tab and keep the browser's Back button working.
function goToTab(tab) {
  if (history.state?.page !== tab) {
    history.pushState({ page: tab }, "", `#${tab}`);
  }
  switchTab(tab);
}

// Jump to Explore & Shop with a search already filled in.
function exploreBookSearch(query) {
  goToTab("explore");
  const input = byId("searchInput");
  if (input) {
    input.value = query;
    handleExploreSearch(true);
  }
}

// Used by the Home page's "View in Catalog" link.
function exploreAuthorBooks(name) {
  exploreBookSearch(name);
}

function openCircle(name) {
  communityFilter = name;
  goToTab("communities");
}

async function communityRequest(path, options = {}) {
  try {
    const headers = options.body
      ? { "Content-Type": "application/json", ...(options.headers || {}) }
      : options.headers;

    const response = await fetch(`${API_BASE_URL}${path}`, {
      credentials: "include",
      ...options,
      headers
    });

    let data = null;
    if (response.status !== 204) {
      try {
        data = await response.json();
      } catch {
        data = null;
      }
    }

    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    console.error("Community request failed:", error);
    return { ok: false, status: 0, data: null };
  }
}

function communityErrorMessage(res, fallback) {
  if (res.status === 0) return "Unable to connect to the server.";
  if (res.status === 401) return "Your session expired. Please log in again.";
  return res.data?.error || fallback;
}

/* ---------- per-account local state (joined circles, votes) ---------- */
function userStorageKey(prefix) {
  return `${prefix}_${currentUser ? currentUser.username : "guest"}`;
}

function currentHandle() {
  return currentUser ? `@${currentUser.username}` : "";
}

function isOwnPost(post) {
  const me = currentHandle();
  return !!me && String(post.author).toLowerCase() === me.toLowerCase();
}

function getJoinedCircles() {
  const stored = loadStoredData(userStorageKey("kabanata_circles"), []);
  return Array.isArray(stored) ? stored.filter(name => typeof name === "string") : [];
}

function setJoinedCircles(list) {
  saveStoredData(userStorageKey("kabanata_circles"), [...new Set(list)]);
}

function isJoinedCircle(name) {
  return getJoinedCircles().some(c => c.toLowerCase() === name.toLowerCase());
}

function getVotedPosts() {
  const stored = loadStoredData(userStorageKey("kabanata_votes"), []);
  return new Set(Array.isArray(stored) ? stored : []);
}

function saveVotedPosts(set) {
  saveStoredData(userStorageKey("kabanata_votes"), [...set]);
}

/* ---------- circles ---------- */
function knownCircleNames() {
  const names = new Set(communityPosts.map(p => p.circle));
  getJoinedCircles().forEach(name => names.add(name));
  return [...names];
}

// "pinoy mythology", "r/PinoyMythology" -> "r/PinoyMythology" (re-using the
// existing spelling of a circle if one matches ignoring case).
function normalizeCircle(raw, fallback) {
  const cleaned = String(raw || "").trim().replace(/^r\//i, "").replace(/\s+/g, "");
  if (!cleaned) return fallback;

  const name = `r/${cleaned.slice(0, 90)}`;
  const known = knownCircleNames().find(c => c.toLowerCase() === name.toLowerCase());
  return known || name;
}

function buildCircleIndex() {
  const map = new Map();

  communityPosts.forEach(post => {
    const entry = map.get(post.circle) || { name: post.circle, threads: 0, upvotes: 0 };
    entry.threads += 1;
    entry.upvotes += post.upvotes || 0;
    map.set(post.circle, entry);
  });

  getJoinedCircles().forEach(name => {
    if (!map.has(name)) map.set(name, { name, threads: 0, upvotes: 0 });
  });

  return [...map.values()].sort(
    (a, b) => b.threads - a.threads || a.name.localeCompare(b.name)
  );
}

function toggleCircleMembership(name) {
  if (!requireLogin()) return;

  const joined = getJoinedCircles();

  if (isJoinedCircle(name)) {
    setJoinedCircles(joined.filter(c => c.toLowerCase() !== name.toLowerCase()));
    showToast(`You left ${name}.`);
  } else {
    setJoinedCircles([...joined, name]);
    showToast(`You joined ${name}!`);
  }

  refreshCommunityViews();
}

/* ---------- loading ---------- */
async function loadCommunityPosts() {
  if (communityPostsState !== "ready") communityPostsState = "loading";

  const res = await communityRequest("/blogs");

  if (res.ok && Array.isArray(res.data)) {
    communityPosts = res.data;
    communityPostsState = "ready";
  } else {
    console.warn("Could not load community threads:", res.status);
    if (communityPostsState !== "ready") communityPostsState = "error";
  }

  refreshCommunityViews();
}

async function loadEvents() {
  if (eventsState !== "ready") eventsState = "loading";

  const res = await communityRequest("/events");

  if (res.ok && Array.isArray(res.data)) {
    pinnedEvents = res.data;
    eventsState = "ready";
  } else {
    console.warn("Could not load events:", res.status);
    if (eventsState !== "ready") eventsState = "error";
  }

  renderEvents();
}

function refreshCommunityViews() {
  renderCircleOptions();
  renderHomeThreads();
  renderCommunities();
  renderMyBlog();
}

// Circle names offered by the "start a thread" and "my blog" forms.
function renderCircleOptions() {
  byId("circleOptions")?.replaceChildren(
    ...buildCircleIndex().map(circle => {
      const option = document.createElement("option");
      option.value = circle.name;
      return option;
    })
  );
}

/* ---------- thread cards (shared by My Communities and My Blog) ---------- */
function buildThreadCard(post) {
  const replies = post.replies || [];
  const card = el("article", "cp-thread");
  card.dataset.postId = post.id;

  const meta = el("div", "cp-thread-meta");
  const circleLink = elButton("cp-circle-link", post.circle, () => openCircle(post.circle));
  circleLink.title = `Open ${post.circle}`;
  meta.append(circleLink, ` • Posted by ${post.author} • ${post.timeAgo}`);
  if (post.category) meta.append(el("span", "cp-badge", post.category));
  if (post.isSpoiler) meta.append(el("span", "cp-badge cp-badge-spoiler", "Spoiler Tag"));
  card.append(meta);

  card.append(el("h3", "cp-thread-title", post.title));

  const bodyWrap = el("div", "cp-thread-bodywrap");
  bodyWrap.append(el("p", "cp-thread-body", post.body));
  if (post.isSpoiler && !revealedSpoilerPosts.has(post.id)) {
    bodyWrap.classList.add("is-hidden");
    bodyWrap.append(
      elButton("cp-reveal-btn", "Reveal Spoiler", () => {
        revealedSpoilerPosts.add(post.id);
        refreshCommunityViews();
      })
    );
  }
  card.append(bodyWrap);

  if (post.taggedBook) {
    const chip = elButton("cp-book-chip", "", () => exploreBookSearch(post.taggedBook));
    chip.append(elIcon("fa-book ico-feed-book"), post.taggedBook);
    chip.title = "Find this book in Explore & Shop";
    card.append(chip);
  }

  const actions = el("div", "cp-thread-actions");
  const voted = getVotedPosts().has(post.id);
  const upvote = elButton(
    `cp-action cp-upvote${voted ? " is-voted" : ""}`,
    `▲ ${post.upvotes}`,
    () => togglePostUpvote(post, upvote)
  );
  upvote.title = voted ? "Remove your upvote" : "Upvote this thread";

  const repliesBtn = elButton("cp-action", "", () => {
    if (expandedReplyPosts.has(post.id)) expandedReplyPosts.delete(post.id);
    else expandedReplyPosts.add(post.id);
    refreshCommunityViews();
  });
  repliesBtn.append(
    elIcon("fa-comment ico-feed-reply"),
    `${replies.length} ${replies.length === 1 ? "reply" : "replies"}`
  );
  actions.append(upvote, repliesBtn);

  if (isOwnPost(post)) {
    actions.append(elButton("cp-action cp-danger", "🗑 Delete", () => deleteOwnPost(post)));
  }
  card.append(actions);

  if (expandedReplyPosts.has(post.id)) card.append(buildRepliesPanel(post));

  return card;
}

function buildRepliesPanel(post) {
  const panel = el("div", "cp-replies");
  const replies = post.replies || [];

  if (!replies.length) {
    panel.append(el("p", "cp-empty-inline", "No replies yet — start the conversation."));
  }

  replies.forEach(reply => {
    const item = el("div", "cp-reply");
    item.append(
      el("div", "cp-reply-meta", `${reply.author} • ${reply.timeAgo}`),
      el("p", "cp-reply-text", reply.text)
    );
    panel.append(item);
  });

  const form = el("form", "cp-reply-form");
  const input = el("textarea");
  input.rows = 2;
  input.maxLength = 2000;
  input.required = true;
  input.placeholder = currentUser ? "Write a reply…" : "Log in to reply";
  input.value = replyDrafts.get(post.id) || "";
  input.addEventListener("input", () => replyDrafts.set(post.id, input.value));

  const submit = el("button", "cp-btn-primary cp-btn-small", "Reply");
  submit.type = "submit";

  form.append(input, submit);
  form.addEventListener("submit", event => {
    event.preventDefault();
    submitReply(post, input, submit);
  });

  panel.append(form);
  return panel;
}

async function togglePostUpvote(post, button) {
  if (!requireLogin()) return;

  const votes = getVotedPosts();
  const hadVoted = votes.has(post.id);

  button.disabled = true;
  const res = await communityRequest(`/blogs/${encodeURIComponent(post.id)}/upvote`, {
    method: "POST",
    body: JSON.stringify({ delta: hadVoted ? -1 : 1 })
  });
  button.disabled = false;

  if (!res.ok) {
    showToast(communityErrorMessage(res, "Couldn't register your vote."));
    return;
  }

  post.upvotes = res.data.upvotes;
  if (hadVoted) votes.delete(post.id);
  else votes.add(post.id);
  saveVotedPosts(votes);

  refreshCommunityViews();
}

async function submitReply(post, input, button) {
  if (!requireLogin()) return;

  const text = input.value.trim();
  if (!text) return;

  button.disabled = true;
  const res = await communityRequest(`/blogs/${encodeURIComponent(post.id)}/replies`, {
    method: "POST",
    body: JSON.stringify({ text })
  });
  button.disabled = false;

  if (!res.ok) {
    showToast(communityErrorMessage(res, "Couldn't post your reply."));
    return;
  }

  post.replies = [...(post.replies || []), res.data];
  replyDrafts.delete(post.id);
  expandedReplyPosts.add(post.id);
  refreshCommunityViews();
}

async function deleteOwnPost(post) {
  if (!window.confirm(`Delete "${post.title}"? Its replies will be removed too.`)) return;

  const res = await communityRequest(`/blogs/${encodeURIComponent(post.id)}`, { method: "DELETE" });

  if (!res.ok) {
    showToast(communityErrorMessage(res, "Couldn't delete that post."));
    return;
  }

  communityPosts = communityPosts.filter(p => p.id !== post.id);
  expandedReplyPosts.delete(post.id);
  refreshCommunityViews();
  showToast("Post deleted.");
}

function buildStateMessage(state, emptyText, retryFn) {
  const box = el("div", "cp-empty");

  if (state === "error") {
    box.append(el("p", "", "We couldn't load this right now. Check that the Kabanata server is running, then try again."));
    box.append(elButton("cp-btn-ghost", "Try again", retryFn));
  } else if (state === "loading" || state === "idle") {
    box.append(el("p", "", "Loading…"));
  } else {
    box.append(el("p", "", emptyText));
  }

  return box;
}

/* ---------- HOME: live community column ---------- */
function buildHomeThreadCard(post) {
  const card = el("div", "thread-card thread-card-live");
  card.tabIndex = 0;
  card.setAttribute("role", "link");
  card.setAttribute("aria-label", `Open ${post.circle} thread: ${post.title}`);

  const meta = el("div", "thread-meta", `${post.circle} • Posted by ${post.author} • ${post.timeAgo}`);
  if (post.isSpoiler) meta.append(el("span", "cp-badge cp-badge-spoiler", "Spoiler Tag"));
  card.append(meta, el("div", "thread-title", post.title));

  const preview = el("p", "thread-preview", post.body.length > 180 ? `${post.body.slice(0, 177)}…` : post.body);
  const stats = el("div", "thread-stats");
  const commentCount = (post.replies || []).length;
  stats.append(
    el("span", "", `▲ ${post.upvotes} ${post.upvotes === 1 ? "Upvote" : "Upvotes"}`),
    el("span", "", `💬 ${commentCount} ${commentCount === 1 ? "Comment" : "Comments"}`)
  );

  if (post.isSpoiler) {
    preview.classList.add("spoiler-blur");
    const reveal = elButton("thread-reveal", "Reveal Spoiler", event => {
      event.stopPropagation();
      preview.classList.toggle("spoiler-blur");
      reveal.textContent = preview.classList.contains("spoiler-blur") ? "Reveal Spoiler" : "Hide Spoiler";
    });
    stats.append(reveal);
  }

  card.append(preview, stats);

  const open = () => openCircle(post.circle);
  card.addEventListener("click", open);
  card.addEventListener("keydown", event => {
    if (event.target === card && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      open();
    }
  });

  return card;
}

function renderHomeThreads() {
  const feed = byId("homeThreadFeed");
  if (!feed || communityPostsState !== "ready") return; // keep the static fallback cards

  if (!communityPosts.length) {
    const empty = el("div", "thread-card");
    empty.append(
      el("div", "thread-title", "No threads yet"),
      el("p", "thread-preview", "Be the first to start a reading circle conversation.")
    );
    feed.replaceChildren(empty);
  } else {
    feed.replaceChildren(...communityPosts.slice(0, 2).map(buildHomeThreadCard));
  }

  const circles = new Set(communityPosts.map(p => p.circle.toLowerCase())).size;
  const counter = byId("homeCircleCount");
  if (counter) {
    counter.textContent = `${circles} active reading ${circles === 1 ? "circle" : "circles"} on Kabanata`;
  }
}

/* ---------- MY COMMUNITIES ---------- */
function buildCircleListItem({ label, count, active, onSelect, actionLabel, onAction }) {
  const item = el("li", "circle-item");
  const select = elButton(`circle-select${active ? " is-active" : ""}`, "", onSelect);
  select.append(el("span", "circle-name", label), el("span", "circle-count", String(count)));
  item.append(select);

  if (actionLabel) {
    item.append(elButton("circle-join", actionLabel, onAction));
  }

  return item;
}

function renderCommunities() {
  const feed = byId("threadFeed");
  if (!feed) return;

  const loggedIn = !!currentUser;
  const joined = getJoinedCircles();
  const joinedLower = new Set(joined.map(c => c.toLowerCase()));
  const inMine = post => joinedLower.has(post.circle.toLowerCase());
  const circles = buildCircleIndex();

  if (communityFilter === null) {
    // Choose the starting feed only once this tab is actually on screen, so
    // background refreshes (e.g. from My Blog) don't lock in a default early.
    if (byId("view-communities").classList.contains("hidden")) return;
    communityFilter = loggedIn && joined.length ? "mine" : "all";
  }
  if (communityFilter === "mine" && !loggedIn) communityFilter = "all";

  /* sidebar */
  const select = filter => () => {
    communityFilter = filter;
    renderCommunities();
  };

  const feedItems = [];
  if (loggedIn) {
    feedItems.push(buildCircleListItem({
      label: "My feed",
      count: communityPosts.filter(inMine).length,
      active: communityFilter === "mine",
      onSelect: select("mine")
    }));
  }
  feedItems.push(buildCircleListItem({
    label: "All threads",
    count: communityPosts.length,
    active: communityFilter === "all",
    onSelect: select("all")
  }));
  byId("feedsList")?.replaceChildren(...feedItems);

  const circleItem = (c, isMember) => buildCircleListItem({
    label: c.name,
    count: c.threads,
    active: communityFilter.toLowerCase() === c.name.toLowerCase(),
    onSelect: select(c.name),
    actionLabel: isMember ? "" : "+ Join",
    onAction: () => toggleCircleMembership(c.name)
  });

  const myList = byId("myCirclesList");
  if (myList) {
    const mine = circles.filter(c => joinedLower.has(c.name.toLowerCase()));
    if (!loggedIn) {
      const note = el("li", "circle-note");
      note.append("Log in to join circles. ", elButton("cp-link-btn", "Log in", requireLogin));
      myList.replaceChildren(note);
    } else if (!mine.length) {
      myList.replaceChildren(el("li", "circle-note", "You haven’t joined any circles yet."));
    } else {
      myList.replaceChildren(...mine.map(c => circleItem(c, true)));
    }
  }

  const discoverList = byId("discoverCirclesList");
  if (discoverList) {
    const others = circles.filter(c => !joinedLower.has(c.name.toLowerCase()));
    discoverList.replaceChildren(
      ...(others.length
        ? others.map(c => circleItem(c, false))
        : [el("li", "circle-note", "No other circles yet — start one with a new thread!")])
    );
  }

  /* feed header */
  let posts = communityPosts;
  let title = "All threads";
  let emptyText = "No threads yet. Be the first to start one!";

  if (communityFilter === "mine") {
    posts = posts.filter(inMine);
    title = "My feed";
    emptyText = joined.length
      ? "No threads in your circles yet — start one!"
      : "You haven’t joined any circles yet. Pick one from Discover, or start a thread in a new circle.";
  } else if (communityFilter !== "all") {
    posts = posts.filter(p => p.circle.toLowerCase() === communityFilter.toLowerCase());
    title = communityFilter;
    emptyText = `No threads in ${communityFilter} yet — start one!`;
  }

  if (byId("feedSort")?.value === "top") {
    posts = [...posts].sort((a, b) => b.upvotes - a.upvotes);
  }

  byId("feedTitle").textContent = title;
  byId("feedSubtitle").textContent =
    communityPostsState === "ready" ? `${posts.length} ${posts.length === 1 ? "thread" : "threads"}` : "";

  /* circle details bar */
  const actionsBar = byId("circleActions");
  if (actionsBar) {
    if (communityFilter !== "mine" && communityFilter !== "all") {
      const entry = circles.find(c => c.name.toLowerCase() === communityFilter.toLowerCase());
      const member = isJoinedCircle(communityFilter);

      const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
      actionsBar.replaceChildren(
        el("span", "cp-count", entry ? `${plural(entry.threads, "thread")} · ${plural(entry.upvotes, "upvote")}` : "New circle"),
        elButton(member ? "cp-btn-ghost cp-btn-small" : "cp-btn-primary cp-btn-small",
          member ? "Leave circle" : "Join circle",
          () => toggleCircleMembership(communityFilter)),
        elButton("cp-btn-ghost cp-btn-small", "Start a thread here", () => toggleThreadForm(true))
      );
      actionsBar.classList.remove("hidden");
    } else {
      actionsBar.classList.add("hidden");
    }
  }

  /* feed */
  if (communityPostsState !== "ready") {
    feed.replaceChildren(buildStateMessage(communityPostsState, emptyText, loadCommunityPosts));
  } else if (!posts.length) {
    feed.replaceChildren(buildStateMessage("ready", emptyText));
  } else {
    feed.replaceChildren(...posts.map(buildThreadCard));
  }
}

function toggleThreadForm(force) {
  const form = byId("threadForm");
  if (!form) return;

  const show = force === undefined ? form.classList.contains("hidden") : force;
  if (show && !requireLogin()) return;

  form.classList.toggle("hidden", !show);

  if (show) {
    const circleInput = byId("threadCircle");
    if (!circleInput.value && communityFilter && communityFilter !== "mine" && communityFilter !== "all") {
      circleInput.value = communityFilter;
    }
    byId("threadTitle").focus();
    form.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
}

async function submitThread(event) {
  event.preventDefault();
  if (!requireLogin()) return;

  const circle = normalizeCircle(byId("threadCircle").value, DEFAULT_CIRCLE);
  const submitButton = event.submitter;
  if (submitButton) submitButton.disabled = true;

  const res = await communityRequest("/blogs", {
    method: "POST",
    body: JSON.stringify({
      title: byId("threadTitle").value.trim(),
      body: byId("threadBody").value.trim(),
      circle,
      taggedBook: byId("threadBook").value.trim(),
      isSpoiler: byId("threadSpoiler").checked,
      category: "Community Thread"
    })
  });

  if (submitButton) submitButton.disabled = false;

  if (!res.ok) {
    showToast(communityErrorMessage(res, "Couldn't post your thread."));
    return;
  }

  communityPosts = [res.data, ...communityPosts];
  communityPostsState = "ready";
  setJoinedCircles([...getJoinedCircles(), res.data.circle]);
  communityFilter = res.data.circle;

  event.target.reset();
  toggleThreadForm(false);
  refreshCommunityViews();
  showToast(`Thread posted in ${res.data.circle}!`);
}

/* ---------- MY BLOG ---------- */
function renderMyBlog() {
  const gate = byId("blogGate");
  const content = byId("blogContent");
  const list = byId("blogPosts");
  if (!gate || !content || !list) return;

  if (!currentUser) {
    gate.classList.remove("hidden");
    content.classList.add("hidden");
    return;
  }

  gate.classList.add("hidden");
  content.classList.remove("hidden");

  const mine = communityPosts.filter(isOwnPost);
  const totalUpvotes = mine.reduce((sum, p) => sum + (p.upvotes || 0), 0);
  const totalReplies = mine.reduce((sum, p) => sum + (p.replies || []).length, 0);

  const tile = (value, label) => {
    const box = el("div", "blog-stat");
    box.append(el("strong", "", String(value)), el("span", "", label));
    return box;
  };
  byId("blogStats").replaceChildren(
    tile(mine.length, mine.length === 1 ? "post" : "posts"),
    tile(totalUpvotes, totalUpvotes === 1 ? "upvote" : "upvotes"),
    tile(totalReplies, totalReplies === 1 ? "reply" : "replies")
  );

  byId("blogPostCount").textContent = communityPostsState === "ready" ? `by ${currentHandle()}` : "";

  if (communityPostsState !== "ready") {
    list.replaceChildren(buildStateMessage(communityPostsState, "", loadCommunityPosts));
  } else if (!mine.length) {
    list.replaceChildren(buildStateMessage("ready", "You haven’t written anything yet. Your first post is one form away!"));
  } else {
    list.replaceChildren(...mine.map(buildThreadCard));
  }
}

async function submitBlogPost(event) {
  event.preventDefault();
  if (!requireLogin()) return;

  const circle = normalizeCircle(byId("blogCircle").value, DEFAULT_BLOG_CIRCLE);
  const submitButton = event.submitter;
  if (submitButton) submitButton.disabled = true;

  const res = await communityRequest("/blogs", {
    method: "POST",
    body: JSON.stringify({
      title: byId("blogTitle").value.trim(),
      body: byId("blogBody").value.trim(),
      circle,
      taggedBook: byId("blogBook").value.trim(),
      isSpoiler: byId("blogSpoiler").checked,
      category: "Blog Post"
    })
  });

  if (submitButton) submitButton.disabled = false;

  if (!res.ok) {
    showToast(communityErrorMessage(res, "Couldn't publish your post."));
    return;
  }

  communityPosts = [res.data, ...communityPosts];
  communityPostsState = "ready";
  setJoinedCircles([...getJoinedCircles(), res.data.circle]);

  event.target.reset();
  refreshCommunityViews();
  showToast(`Published to ${res.data.circle}!`);
}

/* ---------- EVENTS CORKBOARD ---------- */
function buildEventCard(ev) {
  const card = el("article", "event-card");
  card.append(
    el("span", "event-pin", "📌"),
    el("span", "event-date", ev.dateLabel),
    el("h3", "event-title", ev.title),
    el("p", "event-line", `📍 ${ev.location}`),
    el("p", "event-line", `Hosted by ${ev.host}`)
  );

  if (ev.notes) card.append(el("p", "event-notes", ev.notes));

  card.append(el("div", "event-footer", `👥 ${ev.rsvpCount} going`));
  return card;
}

function renderEvents() {
  const board = byId("eventsBoard");
  if (!board) return;

  byId("eventsCount").textContent =
    eventsState === "ready" ? `${pinnedEvents.length} ${pinnedEvents.length === 1 ? "event" : "events"}` : "";

  if (eventsState !== "ready") {
    board.replaceChildren(buildStateMessage(eventsState, "", loadEvents));
  } else if (!pinnedEvents.length) {
    board.replaceChildren(buildStateMessage("ready", "The corkboard is empty. Pin the first event!"));
  } else {
    board.replaceChildren(...pinnedEvents.map(buildEventCard));
  }
}

function toggleEventForm(force) {
  const form = byId("eventForm");
  if (!form) return;

  const show = force === undefined ? form.classList.contains("hidden") : force;
  if (show && !requireLogin()) return;

  form.classList.toggle("hidden", !show);

  if (show) {
    byId("eventTitle").focus();
    form.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
}

function buildEventDateLabel(dateValue, timeValue) {
  const parts = [];

  if (dateValue) {
    const date = new Date(`${dateValue}T00:00:00`);
    if (!Number.isNaN(date.getTime())) {
      parts.push(date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" }));
    }
  }

  if (timeValue) {
    const time = new Date(`1970-01-01T${timeValue}:00`);
    if (!Number.isNaN(time.getTime())) {
      parts.push(time.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }));
    }
  }

  return parts.join(" • ");
}

async function submitEvent(event) {
  event.preventDefault();
  if (!requireLogin()) return;

  const submitButton = event.submitter;
  if (submitButton) submitButton.disabled = true;

  const res = await communityRequest("/events", {
    method: "POST",
    body: JSON.stringify({
      title: byId("eventTitle").value.trim(),
      dateLabel: buildEventDateLabel(byId("eventDate").value, byId("eventTime").value),
      location: byId("eventLocation").value.trim(),
      notes: byId("eventNotes").value.trim()
    })
  });

  if (submitButton) submitButton.disabled = false;

  if (!res.ok) {
    showToast(communityErrorMessage(res, "Couldn't pin your event."));
    return;
  }

  pinnedEvents = [res.data, ...pinnedEvents];
  eventsState = "ready";

  event.target.reset();
  toggleEventForm(false);
  renderEvents();
  showToast("Event pinned to the corkboard!");
}

/* Initialize */
document.addEventListener("DOMContentLoaded", async () => {
  await loadCurrentUser();
  const startHash = window.location.hash.slice(1);
  history.replaceState(
    { page: ["explore", ...COMMUNITY_TABS].includes(startHash) ? startHash : "home" },
    "",
    window.location.href
  );
  loadCommunityPosts(); // feeds the Home community column (and the community tabs)
  const showcaseRow = document.getElementById("showcaseRow");
  if (showcaseRow) {
    showcaseRow.addEventListener("scroll", updateShowcaseArrows);
  }

  renderTrendingMarquee();
  const firstPubPill = document.querySelector(".pub-pill");
  if (firstPubPill) filterShowcase("All", firstPubPill);
  filterBooks();
  updateShelfCounter();
  await loadCartFromDB();
  await syncWithBackend();
  updateReleaseCountdowns();
  if (window.location.hash === "#explore") {
  switchTab("explore");
} else if (window.location.hash == "#help") {
  switchTab("help");
} else if (window.location.hash === "#privacy") {
  switchTab("privacy");
} else if (COMMUNITY_TABS.includes(startHash)) {
  switchTab(startHash);
}

});

window.addEventListener("popstate", (event) => {
  // A history entry with no saved state (e.g. the hash was edited by hand)
  // falls back to the tab named in the URL.
  const hashTab = window.location.hash.slice(1);
  const page = event.state?.page || (COMMUNITY_TABS.includes(hashTab) ? hashTab : "home");

  if (page === "team") {
    switchTab("team");
    renderTeamBooks();

    document.getElementById("teamOpenBook")?.classList.add("hidden");
    document.getElementById("teamLanding")?.classList.remove("hidden");
  } else {
    switchTab(page);
  }
});