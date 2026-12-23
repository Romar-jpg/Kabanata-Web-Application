/* ==========================================================================
   KABANATA BLOGS & COMMUNITIES SCRIPT (Frontend/js/blogs.js)
   Page-specific interactions for blogs.html (inherits shared.js helpers)
   ========================================================================== */

function checkBlogsLogin() {
  if (typeof requireLogin === "function" && !requireLogin()) {
    return false;
  }
  return true;
}

function escapeShelfHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/* ==========================================================================
   1. READER PROFILE CARD RENDERING & EDITOR MODAL
   ========================================================================== */
let pendingProfileAvatarUrl = null;
let pendingProfileAvatarBg = "#5E2724";

function compressAvatarImageToDataUrl(file, maxDim = 320, quality = 0.85) {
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
        canvas.getContext("2d").drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = () => resolve(reader.result);
      img.src = reader.result;
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

function findReaderProfileCardOnly() {
  const customizeBtn = Array.from(document.querySelectorAll("button")).find((btn) =>
    btn.textContent.includes("Customize Blog Theme")
  );
  if (!customizeBtn) return document.querySelector(".reader-profile-card, .blogs-profile-card");

  let curr = customizeBtn.parentElement;
  while (curr && curr !== document.body) {
    const txt = curr.textContent || "";
    if (txt.includes("Sulat-Kaibigan") || txt.includes("Digital Bookshelves")) {
      break;
    }
    if (
      txt.includes("Customize Blog Theme") &&
      (curr.querySelector(".profile-avatar, .sidebar-avatar-photo") ||
        Array.from(curr.querySelectorAll("div")).some(
          (el) => el.children.length === 0 && /^[A-Z]{1,2}$/.test(el.textContent.trim())
        ))
    ) {
      return curr;
    }
    curr = curr.parentElement;
  }
  return customizeBtn.parentElement;
}

function renderSidebarReaderProfile() {
  const user = typeof getKabanataUser === "function" ? getKabanataUser() : null;
  if (!user) return;

  const initials =
    typeof getKabanataUserInitials === "function"
      ? getKabanataUserInitials(user.displayName)
      : "KR";

  const customizeBtn = Array.from(document.querySelectorAll("button")).find((btn) =>
    btn.textContent.includes("Customize Blog Theme")
  );
  const profileCard = findReaderProfileCardOnly();
  if (!profileCard) return;

  const existingPhoto = profileCard.querySelector(".sidebar-avatar-photo");
  const avatarEl =
    profileCard.querySelector(".profile-avatar, .reader-avatar, .avatar-circle") ||
    existingPhoto?.parentElement ||
    Array.from(profileCard.querySelectorAll("div")).find(
      (el) =>
        el.children.length === 0 &&
        /^[A-Z]{1,2}$/.test(el.textContent.trim()) &&
        el.offsetWidth >= 48
    );

  if (avatarEl) {
    avatarEl.classList.add("profile-avatar");
    avatarEl.style.width = "116px";
    avatarEl.style.height = "116px";

    const avatarContainer = avatarEl.parentElement;
    const isHeaderBand =
      avatarContainer &&
      avatarContainer !== profileCard &&
      avatarContainer.children.length <= 2;

    if (isHeaderBand) {
      avatarContainer.style.width = "100%";
      avatarContainer.style.height = "auto";
      avatarContainer.style.minHeight = "132px";
      avatarContainer.style.padding = "8px 0 10px";
      avatarContainer.style.background = "transparent";
      avatarContainer.style.border = "none";
      avatarContainer.style.boxShadow = "none";
      avatarContainer.style.borderRadius = "0";
      avatarContainer.style.display = "flex";
      avatarContainer.style.alignItems = "center";
      avatarContainer.style.justifyContent = "center";
      avatarEl.style.margin = "0 auto";
    } else {
      avatarEl.style.margin = "0.35rem auto 0.85rem";
    }

    if (user.avatarUrl) {
      const currentImg = avatarEl.querySelector("img.sidebar-avatar-photo");
      if (!currentImg || currentImg.getAttribute("src") !== user.avatarUrl) {
        avatarEl.innerHTML = `<img src="${escapeShelfHtml(user.avatarUrl)}" alt="${escapeShelfHtml(user.displayName)}" class="sidebar-avatar-photo" />`;
      }
      avatarEl.style.padding = "0";
      avatarEl.style.overflow = "hidden";
    } else {
      avatarEl.textContent = initials;
      avatarEl.style.background = user.avatarBg || "#5E2724";
      avatarEl.style.color = "#FFFDF9";
    }
  }

  const nameEl =
    profileCard.querySelector(".profile-display-name, .reader-name") ||
    Array.from(profileCard.querySelectorAll("div, span, p, h2, h3")).find((el) => {
      const txt = el.textContent.trim();
      return (
        el.children.length === 0 &&
        (txt === "Kabanata Reader" || txt === user.displayName)
      );
    });
  if (nameEl) {
    nameEl.classList.add("profile-display-name");
    nameEl.textContent = user.displayName;
  }

  const handleLineEl =
    profileCard.querySelector(".profile-handle-line") ||
    Array.from(profileCard.querySelectorAll("p, div, span")).find(
      (el) => el.children.length === 0 && el.textContent.trim().startsWith("@")
    );
  if (handleLineEl) {
    handleLineEl.classList.add("profile-handle-line");
    handleLineEl.textContent = `${user.handle} • ${user.title}`;
  }

  const bioEl =
    profileCard.querySelector(".profile-bio-line") ||
    Array.from(profileCard.querySelectorAll("p, div, span")).find(
      (el) =>
        el.children.length === 0 &&
        !el.textContent.includes("Posts") &&
        !el.textContent.includes("Shelved") &&
        !el.textContent.trim().startsWith("@") &&
        el.textContent.trim() === "Panitikan Chronicler"
    );
  if (bioEl) {
    bioEl.classList.add("profile-bio-line");
    bioEl.textContent = user.bio || "";
  }

  if (customizeBtn && !document.getElementById("openEditProfileModalBtn")) {
    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.id = "openEditProfileModalBtn";
    editBtn.className = "profile-edit-btn";
    editBtn.innerHTML = "✏️ Edit Reader Profile";
    editBtn.onclick = openEditReaderProfileModal;
    customizeBtn.insertAdjacentElement("beforebegin", editBtn);
  }

  document
    .querySelectorAll('input[placeholder*="@"], #postAuthorHandle, #blogAuthorHandle')
    .forEach((inp) => {
      if (inp.closest("#editReaderProfileModalBackdrop")) return;
      if (inp.closest(".kabanata-at-input-group")) return;
      if (!inp.value || inp.value === "@kabanata_reader") {
        inp.value = user.handle;
      }
    });
}

function openEditReaderProfileModal() {
  if (!checkBlogsLogin()) return;

  const user = getKabanataUser();
  const backdrop = document.getElementById("editReaderProfileModalBackdrop");
  if (!backdrop) return;

  pendingProfileAvatarUrl = user.avatarUrl || null;
  pendingProfileAvatarBg = user.avatarBg || "#5E2724";

  document.getElementById("editProfileDisplayName").value = user.displayName || "";
  document.getElementById("editProfileHandle").value = user.handle || "@kabanata_reader";
  document.getElementById("editProfileBioInput").value = user.bio || "";

  const titleSelect = document.getElementById("editProfileTitleSelect");
  const customTitleInput = document.getElementById("editProfileCustomTitleInput");
  const hasPreset = Array.from(titleSelect.options).some(
    (opt) => opt.value === user.title && opt.value !== "__custom__"
  );

  if (hasPreset) {
    titleSelect.value = user.title;
    customTitleInput.style.display = "none";
    customTitleInput.value = "";
  } else {
    titleSelect.value = "__custom__";
    customTitleInput.style.display = "block";
    customTitleInput.value = user.title || "";
  }

  const removePhotoBtn = document.getElementById("removeReaderAvatarPhotoBtn");
  if (removePhotoBtn) {
    removePhotoBtn.style.display = pendingProfileAvatarUrl ? "inline-flex" : "none";
  }

  selectReaderAvatarColor(pendingProfileAvatarBg);
  refreshReaderProfilePreview();

  backdrop.classList.add("open");
  backdrop.setAttribute("aria-hidden", "false");
}

function closeEditReaderProfileModal() {
  const backdrop = document.getElementById("editReaderProfileModalBackdrop");
  if (!backdrop) return;
  backdrop.classList.remove("open");
  backdrop.setAttribute("aria-hidden", "true");
}

function handleReaderTitlePresetChange(val) {
  const customInput = document.getElementById("editProfileCustomTitleInput");
  if (!customInput) return;
  const isCustom = val === "__custom__";
  customInput.style.display = isCustom ? "block" : "none";
  if (isCustom) customInput.focus();
  refreshReaderProfilePreview();
}

function selectReaderAvatarColor(hexColor) {
  pendingProfileAvatarBg = hexColor;
  document.querySelectorAll("#editProfileColorSwatches .profile-swatch-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.color === hexColor);
  });
  refreshReaderProfilePreview();
}

async function handleReaderAvatarFileSelected(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;

  const compressed = await compressAvatarImageToDataUrl(file, 320, 0.85);
  if (!compressed) return;

  pendingProfileAvatarUrl = compressed;
  const removeBtn = document.getElementById("removeReaderAvatarPhotoBtn");
  if (removeBtn) removeBtn.style.display = "inline-flex";
  refreshReaderProfilePreview();
  e.target.value = "";
}

function clearReaderAvatarPhoto() {
  pendingProfileAvatarUrl = null;
  const removeBtn = document.getElementById("removeReaderAvatarPhotoBtn");
  if (removeBtn) removeBtn.style.display = "none";
  refreshReaderProfilePreview();
}

function refreshReaderProfilePreview() {
  const rawName =
    document.getElementById("editProfileDisplayName")?.value.trim() || "Kabanata Reader";
  let rawHandle =
    document.getElementById("editProfileHandle")?.value.trim() || "@kabanata_reader";
  if (!rawHandle.startsWith("@")) rawHandle = `@${rawHandle}`;

  const titleSelectVal = document.getElementById("editProfileTitleSelect")?.value || "Bibliophile";
  const resolvedTitle =
    titleSelectVal === "__custom__"
      ? document.getElementById("editProfileCustomTitleInput")?.value.trim() || "Reader"
      : titleSelectVal;
  const rawBio = document.getElementById("editProfileBioInput")?.value.trim() || "";

  const previewAvatar = document.getElementById("editProfilePreviewAvatar");
  if (previewAvatar) {
    if (pendingProfileAvatarUrl) {
      previewAvatar.innerHTML = `<img src="${escapeShelfHtml(pendingProfileAvatarUrl)}" alt="${escapeShelfHtml(rawName)}" class="sidebar-avatar-photo" />`;
      previewAvatar.style.padding = "0";
      previewAvatar.style.overflow = "hidden";
    } else {
      previewAvatar.textContent = getKabanataUserInitials(rawName);
      previewAvatar.style.background = pendingProfileAvatarBg;
      previewAvatar.style.color = "#FFFDF9";
    }
  }

  document.getElementById("editProfilePreviewName").textContent = rawName;
  document.getElementById("editProfilePreviewHandle").textContent =
    `${rawHandle} • ${resolvedTitle}`;
  document.getElementById("editProfilePreviewBio").textContent = rawBio;
}

function submitReaderProfileChanges(e) {
  e.preventDefault();
  if (!checkBlogsLogin()) return;

  const prevUser = getKabanataUser();
  const displayName =
    document.getElementById("editProfileDisplayName").value.trim() || "Kabanata Reader";
  let handle =
    document.getElementById("editProfileHandle").value.trim() || "@kabanata_reader";
  handle = handle.replace(/["'\\\s]+/g, "_");
  if (!handle.startsWith("@")) handle = `@${handle}`;

  const titleSelectVal = document.getElementById("editProfileTitleSelect").value;
  const title =
    titleSelectVal === "__custom__"
      ? document.getElementById("editProfileCustomTitleInput").value.trim() || "Bibliophile"
      : titleSelectVal;
  const bio = document.getElementById("editProfileBioInput").value.trim();

  const updatedUser = saveKabanataUser({
    displayName,
    handle,
    title,
    bio,
    avatarUrl: pendingProfileAvatarUrl,
    avatarBg: pendingProfileAvatarBg
  });

  if (prevUser.handle && prevUser.handle !== updatedUser.handle) {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key || !key.toLowerCase().includes("blog")) continue;
        const rawVal = localStorage.getItem(key);
        if (rawVal && rawVal.includes(prevUser.handle)) {
          localStorage.setItem(key, rawVal.split(prevUser.handle).join(updatedUser.handle));
        }
      }
    } catch (_) {}
  }

  closeEditReaderProfileModal();
  runAllBlogEnhancements();

  if (typeof showToast === "function") {
    showToast(`🪪 Updated reader profile to ${updatedUser.displayName} (${updatedUser.handle})!`);
  }
}

/* ==========================================================================
   2. SHARED STORAGE KEYS & DOM HELPERS
   ========================================================================== */
const BLOG_POST_ENHANCEMENTS_KEY = "kabanata_blog_post_enhancements_v1";
const CUSTOM_CIRCLES_META_KEY = "kabanata_custom_circles_meta_v1";
const DIGITAL_BOOKSHELVES_KEY = "kabanata_digital_bookshelves_v2";

let activeCircleFilter = null;
let activeBookshelfTab = "Reading";
let selectedFeedTabOverride = null;
const revealedSpoilerKeys = new Set();
let isEnhancingBlogsDom = false;
let readingCirclesNewBtnRef = null;

function normalizeBlogKey(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function loadBlogPostEnhancements() {
  try {
    const raw = localStorage.getItem(BLOG_POST_ENHANCEMENTS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (_) {
    return {};
  }
}

function saveBlogPostEnhancement(postTitle, data) {
  const key = normalizeBlogKey(postTitle);
  if (!key) return;
  const all = loadBlogPostEnhancements();
  all[key] = { ...(all[key] || {}), ...data };
  try {
    localStorage.setItem(BLOG_POST_ENHANCEMENTS_KEY, JSON.stringify(all));
  } catch (_) {}
}

function findSectionCardByHeading(headingText) {
  const target = headingText.toLowerCase().replace(/\s+/g, " ").trim();
  const headingEl = Array.from(document.querySelectorAll("h1, h2, h3, h4, strong, span, div")).find(
    (el) =>
      el.children.length <= 2 &&
      el.textContent.replace(/\s+/g, " ").trim().toLowerCase() === target
  );
  if (!headingEl) return null;

  let curr = headingEl.parentElement;
  while (curr && curr !== document.body) {
    const rect = curr.getBoundingClientRect();
    if (rect.height >= 100 && curr.querySelectorAll("button, li, a, input, div").length >= 2) {
      return curr;
    }
    curr = curr.parentElement;
  }
  return headingEl.parentElement;
}

/* ==========================================================================
   3. DIGITAL BOOKSHELVES STATE & INTERACTIVE CONTROLS
   ========================================================================== */
const DEFAULT_BOOK_PAGE_COUNTS = {
  "si janus silang at ang tiyanak ng tábon": 180,
  "si janus silang at ang tiyanak ng tabon": 180,
  "dekada '70": 228,
  "smaller and smaller circles": 336,
  "para kay b": 212,
  "ella arcangel": 128,
  "patron saints of nothing": 336
};

const BOOK_SPINE_PALETTES = [
  { bg: "linear-gradient(145deg, #5E2724, #3B1614)", accent: "#E7B868" },
  { bg: "linear-gradient(145deg, #354F3E, #1F3226)", accent: "#D9C39E" },
  { bg: "linear-gradient(145deg, #6E3B23, #462313)", accent: "#F2C97D" },
  { bg: "linear-gradient(145deg, #2C3954, #1A2234)", accent: "#E5B96F" },
  { bg: "linear-gradient(145deg, #6B2D3E, #431925)", accent: "#F0CFA0" }
];

function loadDigitalBookshelvesState() {
  try {
    const raw = localStorage.getItem(DIGITAL_BOOKSHELVES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        return {
          Reading: Array.isArray(parsed.Reading) ? parsed.Reading : [],
          TBR: Array.isArray(parsed.TBR) ? parsed.TBR : [],
          Finished: Array.isArray(parsed.Finished) ? parsed.Finished : [],
          DNF: Array.isArray(parsed.DNF) ? parsed.DNF : []
        };
      }
    }
  } catch (_) {}

  const initial = {
    Reading: [
      {
        id: "book_janus_1",
        title: "Si Janus Sílang at ang Tiyanak ng Tábon",
        author: "Edgar Calabia Samar",
        totalPages: 180,
        pagesRead: 0
      }
    ],
    TBR: [],
    Finished: [],
    DNF: []
  };
  saveDigitalBookshelvesState(initial);
  return initial;
}

function saveDigitalBookshelvesState(state) {
  try {
    localStorage.setItem(DIGITAL_BOOKSHELVES_KEY, JSON.stringify(state));
  } catch (_) {
    if (typeof showToast === "function") {
      showToast("⚠️ Browser storage is full—some shelf updates could not be saved.");
    }
  }
}

function getDigitalBookshelfItems() {
  const books = [];
  const seenTitles = new Set();

  const state = loadDigitalBookshelvesState();
  Object.entries(state).forEach(([shelfName, list]) => {
    (list || []).forEach((b) => {
      const cleanTitle = String(b?.title || "").trim();
      if (!cleanTitle) return;
      const norm = cleanTitle.toLowerCase();
      if (seenTitles.has(norm)) return;
      seenTitles.add(norm);
      books.push({
        title: cleanTitle,
        author: String(b?.author || "").trim(),
        shelf: shelfName
      });
    });
  });

  return books;
}

function getBookSpinePalette(title) {
  const str = String(title || "Kabanata");
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return BOOK_SPINE_PALETTES[hash % BOOK_SPINE_PALETTES.length];
}

function getBookMonogram(title) {
  const words = String(title || "BK")
    .replace(/[^A-Za-z0-9\s]/g, "")
    .trim()
    .split(/\s+/)
    .filter((w) => !["si", "ang", "ng", "sa", "the", "a", "an"].includes(w.toLowerCase()));
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return (words[0] || "BK").slice(0, 2).toUpperCase();
}

function ensureAddBookshelfModal() {
  if (document.getElementById("addBookshelfModalBackdrop")) return;

  const backdrop = document.createElement("div");
  backdrop.id = "addBookshelfModalBackdrop";
  backdrop.className = "kabanata-modal-backdrop";
  backdrop.setAttribute("aria-hidden", "true");
  backdrop.style.cssText =
    "position:fixed;inset:0;z-index:99999;background:rgba(26,14,9,0.58);backdrop-filter:blur(3px);display:none;align-items:center;justify-content:center;padding:1rem;";
  backdrop.innerHTML = `
    <div
      class="kabanata-modal-card add-bookshelf-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="addBookshelfModalTitle"
      style="background:#FFFDF9;color:#2D1A12;border:1px solid #E5D4BE;border-radius:20px;padding:1.5rem;width:100%;max-width:480px;box-shadow:0 24px 60px rgba(26,14,9,0.35);position:relative;"
    >
      <div class="profile-modal-header">
        <div>
          <span class="profile-modal-eyebrow">📚 DIGITAL BOOKSHELVES</span>
          <h2 id="addBookshelfModalTitle">Shelve a Book</h2>
        </div>
        <button
          type="button"
          class="profile-modal-close-btn"
          data-close-bookshelf-modal="true"
          aria-label="Close Add Book modal"
        >✕</button>
      </div>

      <div class="shelf-quick-picks-box">
        <span class="circle-chips-label">Quick Filipino Lit Picks:</span>
        <div class="circle-quick-chips">
          <button type="button" class="circle-idea-chip" data-shelf-preset-title="Dekada '70" data-shelf-preset-author="Lualhati Bautista" data-shelf-preset-pages="228">Dekada '70</button>
          <button type="button" class="circle-idea-chip" data-shelf-preset-title="Smaller and Smaller Circles" data-shelf-preset-author="F.H. Batacan" data-shelf-preset-pages="336">Smaller &amp; Smaller Circles</button>
          <button type="button" class="circle-idea-chip" data-shelf-preset-title="Ella Arcangel" data-shelf-preset-author="Julius Villanueva" data-shelf-preset-pages="128">Ella Arcangel</button>
          <button type="button" class="circle-idea-chip" data-shelf-preset-title="Para Kay B" data-shelf-preset-author="Ricky Lee" data-shelf-preset-pages="212">Para Kay B</button>
        </div>
      </div>

      <form id="addBookshelfModalForm">
        <div class="profile-form-group" style="margin-bottom: 0.78rem;">
          <label class="profile-field-label" for="shelfBookTitleInput">Book Title</label>
          <input
            type="text"
            id="shelfBookTitleInput"
            class="profile-paper-input"
            required
            maxlength="90"
            placeholder="e.g., Si Janus Silang at ang Tiyanak ng Tábon"
          />
        </div>

        <div class="profile-form-group" style="margin-bottom: 0.78rem;">
          <label class="profile-field-label" for="shelfBookAuthorInput">Author</label>
          <input
            type="text"
            id="shelfBookAuthorInput"
            class="profile-paper-input"
            required
            maxlength="65"
            placeholder="e.g., Edgar Calabia Samar"
          />
        </div>

        <div class="shelf-modal-two-col">
          <div class="profile-form-group">
            <label class="profile-field-label" for="shelfTargetSelect">Shelf</label>
            <select id="shelfTargetSelect" class="profile-paper-input">
              <option value="Reading">📖 Reading</option>
              <option value="TBR">🔖 TBR (To Be Read)</option>
              <option value="Finished">✅ Finished</option>
              <option value="DNF">⏸️ DNF</option>
            </select>
          </div>

          <div class="profile-form-group">
            <label class="profile-field-label" for="shelfTotalPagesInput">
              Total Pages <span class="optional-field-tag">(Optional)</span>
            </label>
            <input
              type="number"
              id="shelfTotalPagesInput"
              class="profile-paper-input"
              min="1"
              max="5000"
              placeholder="e.g., 180"
            />
          </div>
        </div>

        <div class="profile-modal-footer">
          <button
            type="button"
            class="profile-secondary-pill-btn"
            data-close-bookshelf-modal="true"
          >
            Cancel
          </button>
          <button type="submit" class="circle-create-submit-btn">
            📚 Add to Bookshelf
          </button>
        </div>
      </form>
    </div>
  `;

  document.body.appendChild(backdrop);
}

function openAddBookshelfModal(defaultShelf) {
  if (!checkBlogsLogin()) return;

  ensureAddBookshelfModal();
  const backdrop = document.getElementById("addBookshelfModalBackdrop");
  const form = document.getElementById("addBookshelfModalForm");
  if (!backdrop) return;

  if (form) form.reset();
  const shelfSelect = document.getElementById("shelfTargetSelect");
  if (shelfSelect) {
    shelfSelect.value = defaultShelf || activeBookshelfTab || "Reading";
  }

  backdrop.classList.add("open");
  backdrop.style.display = "flex";
  backdrop.setAttribute("aria-hidden", "false");
  setTimeout(() => {
    document.getElementById("shelfBookTitleInput")?.focus();
  }, 30);
}

function closeAddBookshelfModal() {
  const backdrop = document.getElementById("addBookshelfModalBackdrop");
  if (!backdrop) return;
  backdrop.classList.remove("open");
  backdrop.style.display = "none";
  backdrop.setAttribute("aria-hidden", "true");
}

function handleBookshelfAction(action, bookId) {
  if (!checkBlogsLogin()) return;

  const state = loadDigitalBookshelvesState();
  const list = state[activeBookshelfTab] || [];
  const idx = list.findIndex((b) => b.id === bookId);
  if (idx === -1) return;

  const book = list[idx];

  if (action === "discuss") {
    openWritePostWithTaggedBook(book.title);
    return;
  }

  if (action === "remove") {
    list.splice(idx, 1);
    saveDigitalBookshelvesState(state);
    renderDigitalBookshelvesWidget(true);
    syncLiveReaderStats();
    if (typeof showToast === "function") {
      showToast(`🗑️ Removed "${book.title}" from ${activeBookshelfTab}.`);
    }
    return;
  }

  if (action === "plus10") {
    const total = Math.max(1, Number(book.totalPages) || 200);
    book.pagesRead = Math.min(total, (Number(book.pagesRead) || 0) + 10);
    saveDigitalBookshelvesState(state);
    renderDigitalBookshelvesWidget(true);
    if (book.pagesRead >= total && typeof showToast === "function") {
      showToast(`🎉 Finished all ${total} pages of "${book.title}"!`);
    }
    return;
  }

  if (action === "edit-pages") {
    const total = Math.max(1, Number(book.totalPages) || 200);
    const entered = window.prompt(
      `Pages read for "${book.title}" (0 – ${total}):`,
      String(book.pagesRead || 0)
    );
    if (entered === null) return;
    book.pagesRead = Math.max(0, Math.min(total, parseInt(entered, 10) || 0));
    saveDigitalBookshelvesState(state);
    renderDigitalBookshelvesWidget(true);
  }
}

function handleMoveBookShelf(bookId, targetShelf) {
  if (!checkBlogsLogin()) return;
  if (!targetShelf || targetShelf === activeBookshelfTab) return;

  const state = loadDigitalBookshelvesState();
  const sourceList = state[activeBookshelfTab] || [];
  const idx = sourceList.findIndex((b) => b.id === bookId);
  if (idx === -1) return;

  const [movedBook] = sourceList.splice(idx, 1);
  if (targetShelf === "Finished") {
    movedBook.pagesRead = Math.max(1, Number(movedBook.totalPages) || 200);
  }
  state[targetShelf] = state[targetShelf] || [];
  state[targetShelf].unshift(movedBook);

  saveDigitalBookshelvesState(state);
  renderDigitalBookshelvesWidget(true);
  syncLiveReaderStats();

  if (typeof showToast === "function") {
    showToast(`📚 Moved "${movedBook.title}" to ${targetShelf}!`);
  }
}

function openWritePostWithTaggedBook(bookTitle) {
  if (!checkBlogsLogin()) return;

  const writeBtn =
    document.querySelector(
      '#openWritePostModalBtn, #writePostBtn, #createPostBtn, [data-modal="writePost"], [data-target*="writePost" i]'
    ) ||
    Array.from(document.querySelectorAll("button, a, [role='button']")).find((btn) => {
      if (btn.closest("#kabanataBookshelfListHost")) return false;
      const txt = btn.textContent.replace(/\s+/g, " ").trim();
      return /write\s*post|new\s*post|create\s*post|start\s*a?\s*post|share\s*thoughts/i.test(txt);
    });

  if (writeBtn) {
    writeBtn.click();
  } else {
    const postModal = Array.from(
      document.querySelectorAll("[id*='post' i][id*='modal' i], [id*='write' i][id*='modal' i], [class*='modal']")
    ).find((el) => /post/i.test(el.textContent) && el.querySelector("form"));
    if (postModal) {
      postModal.classList.add("open");
      postModal.style.display = "flex";
      postModal.setAttribute("aria-hidden", "false");
    }
  }

  const applyBookSelection = () => {
    setupWritePostEnhancements();
    const sel = document.getElementById("enhancePostBookTagSelect");
    if (!sel) return false;

    const hasOption = Array.from(sel.options).some((opt) => opt.value === bookTitle);
    if (!hasOption && bookTitle) {
      const opt = document.createElement("option");
      opt.value = bookTitle;
      opt.textContent = `[${activeBookshelfTab}] ${bookTitle}`;
      sel.appendChild(opt);
    }
    sel.value = bookTitle;

    const titleInp = sel
      .closest("form")
      ?.querySelector('input[type="text"], textarea');
    if (titleInp && !titleInp.value.trim()) {
      titleInp.focus();
    }
    return true;
  };

  setTimeout(() => {
    if (!applyBookSelection()) {
      setTimeout(applyBookSelection, 120);
    }
    if (typeof showToast === "function") {
      showToast(`✍️ Ready to write a post about "${bookTitle}"!`);
    }
  }, 60);
}

function bindBookshelfCardDirectControls(listHost) {
  listHost.querySelectorAll("[data-shelf-action]").forEach((btn) => {
    btn.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      handleBookshelfAction(
        btn.getAttribute("data-shelf-action"),
        btn.getAttribute("data-book-id")
      );
    };
  });

  listHost.querySelectorAll("[data-shelf-move-id]").forEach((sel) => {
    sel.onclick = (e) => e.stopPropagation();
    sel.onchange = (e) => {
      e.stopPropagation();
      handleMoveBookShelf(sel.getAttribute("data-shelf-move-id"), sel.value);
    };
  });

  listHost.querySelectorAll("[data-bookshelf-add-btn]").forEach((btn) => {
    btn.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      openAddBookshelfModal(activeBookshelfTab);
    };
  });
}

function renderDigitalBookshelvesWidget(forceRender = false) {
  const shelfCard = findSectionCardByHeading("Digital Bookshelves");
  if (!shelfCard) return;

  ensureAddBookshelfModal();

  const addBtn = Array.from(shelfCard.querySelectorAll("button, a, span")).find((btn) =>
    /^\+?\s*Add$/i.test(btn.textContent.trim())
  );
  if (addBtn) {
    addBtn.setAttribute("data-bookshelf-add-btn", "true");
    addBtn.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      openAddBookshelfModal(activeBookshelfTab);
    };
  }

  const tabNames = ["Reading", "TBR", "Finished", "DNF"];
  const tabButtons = tabNames
    .map((name) =>
      Array.from(shelfCard.querySelectorAll("button")).find((btn) =>
        new RegExp(`^${name}\\b`, "i").test(btn.textContent.trim())
      )
    )
    .filter(Boolean);

  const tabRowEl = tabButtons[0]?.parentElement;
  if (tabRowEl) {
    tabRowEl.classList.add("bookshelf-tabs-grid-enhanced");
  }

  tabButtons.forEach((btn) => {
    const matchedTab = tabNames.find((n) =>
      new RegExp(`^${n}\\b`, "i").test(btn.textContent.trim())
    );
    if (!matchedTab) return;
    btn.setAttribute("data-bookshelf-tab", matchedTab);

    const isSelected = matchedTab === activeBookshelfTab;
    btn.classList.toggle("active", isSelected);
    btn.setAttribute("aria-pressed", String(isSelected));
    btn.style.background = isSelected ? "#A34808" : "#F3E7D7";
    btn.style.color = isSelected ? "#FFFDF9" : "#4A2C1D";
    btn.style.borderColor = isSelected ? "#A34808" : "#DECBB4";

    btn.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (matchedTab !== activeBookshelfTab) {
        activeBookshelfTab = matchedTab;
        renderDigitalBookshelvesWidget(true);
      }
    };
  });

  let listHost = shelfCard.querySelector("#kabanataBookshelfListHost");
  if (!listHost && tabRowEl && tabRowEl.parentElement) {
    let sib = tabRowEl.nextElementSibling;
    while (sib) {
      if (sib.id !== "kabanataBookshelfListHost") {
        sib.style.display = "none";
      }
      sib = sib.nextElementSibling;
    }

    listHost = document.createElement("div");
    listHost.id = "kabanataBookshelfListHost";
    tabRowEl.insertAdjacentElement("afterend", listHost);
  }
  if (!listHost) return;

  if (
    !forceRender &&
    listHost.contains(document.activeElement) &&
    document.activeElement?.tagName === "SELECT"
  ) {
    return;
  }

  const state = loadDigitalBookshelvesState();
  const books = state[activeBookshelfTab] || [];
  const renderSig = JSON.stringify({ tab: activeBookshelfTab, books });

  if (!forceRender && listHost.dataset.renderSignature === renderSig) {
    return;
  }
  listHost.dataset.renderSignature = renderSig;

  if (!books.length) {
    listHost.innerHTML = `
      <div class="empty-bookshelf-state">
        <p>No books on your <strong>${escapeShelfHtml(activeBookshelfTab)}</strong> shelf yet.</p>
        <button type="button" class="empty-shelf-add-btn" data-bookshelf-add-btn="true">
          + Add a Book to ${escapeShelfHtml(activeBookshelfTab)}
        </button>
      </div>
    `;
    bindBookshelfCardDirectControls(listHost);
    return;
  }

  listHost.innerHTML = books
    .map((book) => {
      const totalPages = Math.max(1, Number(book.totalPages) || 200);
      const pagesRead =
        activeBookshelfTab === "Finished"
          ? totalPages
          : Math.min(totalPages, Math.max(0, Number(book.pagesRead) || 0));
      const pct = Math.round((pagesRead / totalPages) * 100);
      const palette = getBookSpinePalette(book.title);
      const monogram = getBookMonogram(book.title);
      const showProgress = activeBookshelfTab === "Reading" || activeBookshelfTab === "Finished";

      const progressLabel =
        activeBookshelfTab === "Finished"
          ? `✅ Finished • ${totalPages} pp`
          : `${pagesRead} / ${totalPages} pp (${pct}%)`;

      return `
        <div class="enhanced-shelf-book-card" data-book-id="${escapeShelfHtml(book.id)}">
          <div class="shelf-book-top-row">
            <div class="shelf-mini-cover" style="background:${palette.bg}; color:${palette.accent};">
              <span class="shelf-mini-spine"></span>
              <span class="shelf-mini-initials">${escapeShelfHtml(monogram)}</span>
            </div>

            <div class="shelf-book-info">
              <div class="shelf-book-title-text" title="${escapeShelfHtml(book.title)}">
                ${escapeShelfHtml(book.title)}
              </div>
              ${
                book.author
                  ? `<div class="shelf-book-author-text">${escapeShelfHtml(book.author)}</div>`
                  : ""
              }
            </div>

            <div class="shelf-book-icon-actions">
              <button
                type="button"
                class="shelf-mini-action-btn"
                data-shelf-action="discuss"
                data-book-id="${escapeShelfHtml(book.id)}"
                title="Write a post about ${escapeShelfHtml(book.title)}"
              >✍️</button>
              <button
                type="button"
                class="shelf-mini-action-btn is-danger"
                data-shelf-action="remove"
                data-book-id="${escapeShelfHtml(book.id)}"
                title="Remove from ${escapeShelfHtml(activeBookshelfTab)}"
              >✕</button>
            </div>
          </div>

          ${
            showProgress
              ? `
            <div class="shelf-progress-row">
              <div class="shelf-progress-track">
                <div class="shelf-progress-fill" style="width:${pct}%;"></div>
              </div>
              <span
                class="shelf-progress-label"
                data-shelf-action="edit-pages"
                data-book-id="${escapeShelfHtml(book.id)}"
                title="Click to enter pages read"
              >${progressLabel}</span>
              ${
                activeBookshelfTab === "Reading"
                  ? `<button
                      type="button"
                      class="shelf-plus-pages-btn"
                      data-shelf-action="plus10"
                      data-book-id="${escapeShelfHtml(book.id)}"
                      title="Log +10 pages read"
                    >+10p</button>`
                  : ""
              }
            </div>
          `
              : ""
          }

          <div class="shelf-book-footer-row">
            <label class="shelf-move-label">
              <span>Shelf:</span>
              <select
                class="shelf-move-select"
                data-shelf-move-id="${escapeShelfHtml(book.id)}"
                aria-label="Move book to another shelf"
              >
                <option value="Reading" ${activeBookshelfTab === "Reading" ? "selected" : ""}>Reading</option>
                <option value="TBR" ${activeBookshelfTab === "TBR" ? "selected" : ""}>TBR</option>
                <option value="Finished" ${activeBookshelfTab === "Finished" ? "selected" : ""}>Finished</option>
                <option value="DNF" ${activeBookshelfTab === "DNF" ? "selected" : ""}>DNF</option>
              </select>
            </label>
          </div>
        </div>
      `;
    })
    .join("");

  bindBookshelfCardDirectControls(listHost);
}

if (!window.__kabanataBookshelfDelegationBound) {
  window.__kabanataBookshelfDelegationBound = true;

  window.addEventListener(
    "click",
    (e) => {
      const target = e.target instanceof Element ? e.target : e.target?.parentElement;
      if (!target) return;

      const backdrop = document.getElementById("addBookshelfModalBackdrop");
      if (backdrop && (target === backdrop || target.closest("[data-close-bookshelf-modal]"))) {
        e.preventDefault();
        closeAddBookshelfModal();
        return;
      }

      const presetBtn = target.closest("[data-shelf-preset-title]");
      if (presetBtn) {
        e.preventDefault();
        const titleInp = document.getElementById("shelfBookTitleInput");
        const authorInp = document.getElementById("shelfBookAuthorInput");
        const pagesInp = document.getElementById("shelfTotalPagesInput");
        if (titleInp) titleInp.value = presetBtn.getAttribute("data-shelf-preset-title") || "";
        if (authorInp) authorInp.value = presetBtn.getAttribute("data-shelf-preset-author") || "";
        if (pagesInp) pagesInp.value = presetBtn.getAttribute("data-shelf-preset-pages") || "";
        return;
      }

      const addTrigger = target.closest("[data-bookshelf-add-btn]");
      if (addTrigger) {
        e.preventDefault();
        e.stopImmediatePropagation();
        openAddBookshelfModal(activeBookshelfTab);
        return;
      }

      const tabTrigger = target.closest("[data-bookshelf-tab]");
      if (tabTrigger) {
        e.preventDefault();
        e.stopImmediatePropagation();
        const nextTab = tabTrigger.getAttribute("data-bookshelf-tab");
        if (nextTab && nextTab !== activeBookshelfTab) {
          activeBookshelfTab = nextTab;
          renderDigitalBookshelvesWidget(true);
        }
        return;
      }

      const actionEl = target.closest("[data-shelf-action]");
      if (actionEl) {
        e.preventDefault();
        e.stopImmediatePropagation();
        handleBookshelfAction(
          actionEl.getAttribute("data-shelf-action"),
          actionEl.getAttribute("data-book-id")
        );
      }
    },
    true
  );

  window.addEventListener(
    "change",
    (e) => {
      const target = e.target instanceof Element ? e.target : null;
      const moveSelect = target?.closest("[data-shelf-move-id]");
      if (!moveSelect) return;

      e.stopImmediatePropagation();
      handleMoveBookShelf(moveSelect.getAttribute("data-shelf-move-id"), moveSelect.value);
    },
    true
  );

  window.addEventListener(
    "submit",
    (e) => {
      if (e.target?.id !== "addBookshelfModalForm") return;
      e.preventDefault();
      e.stopImmediatePropagation();

      if (!checkBlogsLogin()) return;

      const title = document.getElementById("shelfBookTitleInput")?.value.trim() || "";
      const author = document.getElementById("shelfBookAuthorInput")?.value.trim() || "Unknown Author";
      const targetShelf = document.getElementById("shelfTargetSelect")?.value || "Reading";
      const rawPages = parseInt(document.getElementById("shelfTotalPagesInput")?.value || "", 10);

      if (!title) return;

      const normKey = normalizeBlogKey(title);
      const totalPages =
        Number.isFinite(rawPages) && rawPages > 0
          ? rawPages
          : DEFAULT_BOOK_PAGE_COUNTS[normKey] || 200;

      const state = loadDigitalBookshelvesState();
      state[targetShelf] = state[targetShelf] || [];
      state[targetShelf].unshift({
        id: `book_${Date.now()}`,
        title,
        author,
        totalPages,
        pagesRead: targetShelf === "Finished" ? totalPages : 0
      });

      saveDigitalBookshelvesState(state);
      activeBookshelfTab = targetShelf;
      closeAddBookshelfModal();
      renderDigitalBookshelvesWidget(true);
      syncLiveReaderStats();

      if (typeof showToast === "function") {
        showToast(`📚 Added "${title}" to your ${targetShelf} shelf!`);
      }
    },
    true
  );
}

function setupDigitalBookshelvesEnhancements() {
  renderDigitalBookshelvesWidget(false);
}

/* ==========================================================================
   4. READING CIRCLES FILTERING & START A READING CIRCLE MODAL
   ========================================================================== */
function findReadingCirclesCard() {
  const byKnownSelector = document.querySelector(
    ".reading-circles-card, #readingCirclesCard, [data-reading-circles]"
  );
  if (byKnownSelector) return byKnownSelector;

  const knownCircleLeaf = Array.from(document.querySelectorAll("*")).find(
    (el) => el.children.length === 0 && /^r\/PinoyMythology$/i.test(el.textContent.trim())
  );
  if (knownCircleLeaf) {
    let curr = knownCircleLeaf.parentElement;
    while (curr && curr !== document.body) {
      if (
        /Reading Circles/i.test(curr.textContent) &&
        curr.textContent.length < 2500
      ) {
        return curr;
      }
      curr = curr.parentElement;
    }
  }
  return findSectionCardByHeading("Reading Circles");
}

function syncCustomCirclesIntoPostSelects(customMeta) {
  const entries = Object.values(customMeta || {});
  if (!entries.length) return;

  document.querySelectorAll("form select").forEach((sel) => {
    if (
      sel.id === "editProfileTitleSelect" ||
      sel.id === "shelfTargetSelect" ||
      sel.id === "enhancePostBookTagSelect" ||
      sel.id === "newCircleGenreSelect"
    ) {
      return;
    }
    const hasCircleOpts = Array.from(sel.options).some(
      (o) => /^r\//i.test(o.value) || /^r\//i.test(o.textContent)
    );
    if (!hasCircleOpts) return;

    entries.forEach((meta) => {
      const handle = meta?.handle || formatReadingCircleHandle(meta?.name || "");
      if (!handle) return;
      const alreadyInSelect = Array.from(sel.options).some(
        (o) =>
          o.value.toLowerCase() === handle.toLowerCase() ||
          o.textContent.trim().toLowerCase() === handle.toLowerCase()
      );
      if (!alreadyInSelect) {
        const opt = document.createElement("option");
        opt.value = handle;
        opt.textContent = handle;
        sel.appendChild(opt);
      }
    });
  });
}

function renderSavedCustomReadingCircles() {
  const circlesCard = findReadingCirclesCard();
  if (!circlesCard) return;

  const customMeta = loadCustomCirclesMeta();
  syncCustomCirclesIntoPostSelects(customMeta);

  const entries = Object.entries(customMeta);
  if (!entries.length) return;

  const templateLabel = Array.from(circlesCard.querySelectorAll("*")).find(
    (el) => el.children.length === 0 && /^r\/[A-Za-z0-9_]+$/.test(el.textContent.trim())
  );
  const templateRow =
    templateLabel?.closest("li, .circle-item, .community-item, .reading-circle-row") ||
    templateLabel?.parentElement?.parentElement ||
    templateLabel?.parentElement;

  if (!templateRow || !templateRow.parentElement) return;
  const listParent = templateRow.parentElement;

  entries.forEach(([storedKey, meta]) => {
    const handle = meta?.handle || formatReadingCircleHandle(storedKey);
    if (!handle) return;

    const alreadyExists = Array.from(listParent.querySelectorAll("*")).some(
      (el) =>
        el.children.length === 0 &&
        el.textContent.trim().toLowerCase() === handle.toLowerCase()
    );
    if (alreadyExists) return;

    const newRow = templateRow.cloneNode(true);
    delete newRow.dataset.circleFilterBound;
    newRow.dataset.customCircleRow = handle;

    const labelLeaf = Array.from(newRow.querySelectorAll("*")).find(
      (el) => el.children.length === 0 && /^r\/[A-Za-z0-9_]+$/.test(el.textContent.trim())
    );
    if (labelLeaf) labelLeaf.textContent = handle;

    const subLeaf = Array.from(newRow.querySelectorAll("*")).find(
      (el) => el.children.length === 0 && /\breaders?\b/i.test(el.textContent)
    );
    const isJoined = meta.joined !== false;
    if (subLeaf) subLeaf.textContent = isJoined ? "1 reader" : "0 readers";

    const joinBtn = newRow.querySelector("button");
    if (joinBtn) {
      joinBtn.textContent = isJoined ? "✓ Joined" : "+ Join";
      joinBtn.classList.toggle("joined", isJoined);
      joinBtn.classList.toggle("active", isJoined);
      joinBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const latest = loadCustomCirclesMeta();
        const key = handle.toLowerCase();
        const nextJoined = !(latest[key]?.joined !== false);
        saveCustomCircleMeta(handle, { ...latest[key], handle, joined: nextJoined });
        joinBtn.textContent = nextJoined ? "✓ Joined" : "+ Join";
        joinBtn.classList.toggle("joined", nextJoined);
        joinBtn.classList.toggle("active", nextJoined);
        if (subLeaf) subLeaf.textContent = nextJoined ? "1 reader" : "0 readers";
        syncLiveReaderStats();
        updatePinnedSidebarsGeometry();
      };
    }

    listParent.appendChild(newRow);
  });
}

function bindReadingCircleFilters() {
  renderSavedCustomReadingCircles();

  const circlesCard = findReadingCirclesCard();
  if (!circlesCard) return;

  const circleLabels = Array.from(circlesCard.querySelectorAll("*")).filter(
    (el) => el.children.length === 0 && /^r\/[A-Za-z0-9_]+$/.test(el.textContent.trim())
  );

  circleLabels.forEach((labelEl) => {
    const circleName = labelEl.textContent.trim();
    const rowEl =
      labelEl.closest("li, .circle-item, .community-item, .reading-circle-row") ||
      labelEl.parentElement?.parentElement ||
      labelEl.parentElement;

    if (!rowEl || rowEl === circlesCard) return;

    rowEl.classList.add("kabanata-clickable-circle-row");
    rowEl.classList.toggle(
      "is-active-circle-filter",
      activeCircleFilter && activeCircleFilter.toLowerCase() === circleName.toLowerCase()
    );
    rowEl.title =
      activeCircleFilter === circleName
        ? "Click to show all Reading Circles"
        : `Filter feed by ${circleName}`;

    if (!rowEl.dataset.circleFilterBound) {
      rowEl.dataset.circleFilterBound = "true";
      rowEl.addEventListener("click", (e) => {
        if (e.target.closest("button")) {
          setTimeout(runAllBlogEnhancements, 60);
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        toggleReadingCircleFilter(circleName);
      });
    }
  });
}

function toggleReadingCircleFilter(circleName) {
  if (activeCircleFilter && activeCircleFilter.toLowerCase() === circleName.toLowerCase()) {
    activeCircleFilter = null;
  } else {
    activeCircleFilter = circleName;
  }
  runAllBlogEnhancements();
}

function clearReadingCircleFilter() {
  activeCircleFilter = null;
  runAllBlogEnhancements();
}

function loadCustomCirclesMeta() {
  try {
    const raw = localStorage.getItem(CUSTOM_CIRCLES_META_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (_) {
    return {};
  }
}

function saveCustomCircleMeta(circleName, meta) {
  const key = String(circleName || "").toLowerCase().trim();
  if (!key) return;
  const all = loadCustomCirclesMeta();
  all[key] = { ...(all[key] || {}), ...meta };
  try {
    localStorage.setItem(CUSTOM_CIRCLES_META_KEY, JSON.stringify(all));
  } catch (_) {}
}

function formatReadingCircleHandle(rawInput) {
  const stripped = String(rawInput || "")
    .trim()
    .replace(/^r\//i, "")
    .replace(/\s+/g, "")
    .replace(/[^A-Za-z0-9_]/g, "");
  return stripped ? `r/${stripped}` : "";
}

function ensureCreateReadingCircleModal() {
  if (document.getElementById("createReadingCircleModalBackdrop")) return;

  const backdrop = document.createElement("div");
  backdrop.id = "createReadingCircleModalBackdrop";
  backdrop.className = "kabanata-modal-backdrop";
  backdrop.setAttribute("aria-hidden", "true");
  backdrop.style.cssText =
    "position:fixed;inset:0;z-index:99999;background:rgba(26,14,9,0.58);backdrop-filter:blur(3px);display:none;align-items:center;justify-content:center;padding:1rem;";
  backdrop.innerHTML = `
    <div
      class="kabanata-modal-card create-circle-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="createCircleModalTitle"
      style="background:#FFFDF9;color:#2D1A12;border:1px solid #E5D4BE;border-radius:20px;padding:1.5rem;width:100%;max-width:480px;box-shadow:0 24px 60px rgba(26,14,9,0.35);position:relative;"
    >
      <div class="profile-modal-header">
        <div>
          <span class="profile-modal-eyebrow">🌿 KABANATA READING CIRCLES</span>
          <h2 id="createCircleModalTitle">Start a Reading Circle</h2>
        </div>
        <button
          type="button"
          class="profile-modal-close-btn"
          onclick="closeCreateReadingCircleModal()"
          aria-label="Close Reading Circle modal"
        >✕</button>
      </div>

      <div class="circle-live-preview-card">
        <div class="circle-preview-top">
          <strong id="previewCircleHandle">r/KomiksAlley</strong>
          <span id="previewCircleGenreBadge" class="circle-genre-pill">🎨 Indie Komiks &amp; Zines</span>
        </div>
        <p id="previewCircleDesc" class="circle-preview-desc">
          A cozy corner for local komiks, zines, and Filipino book discussions.
        </p>
      </div>

      <form id="createReadingCircleForm" onsubmit="submitCreateReadingCircleModal(event)">
        <div class="profile-form-group" style="margin-bottom: 0.8rem;">
          <label class="profile-field-label" for="newCircleNameInput">
            Circle Name <span style="font-weight: 400; color: #6E584B;">(auto-formatted with r/)</span>
          </label>
          <input
            type="text"
            id="newCircleNameInput"
            class="profile-paper-input"
            maxlength="28"
            required
            placeholder="e.g., KomiksAlley or PinoySciFi"
            oninput="refreshCreateCirclePreview()"
          />
          <div class="circle-quick-chips">
            <span class="circle-chips-label">Ideas:</span>
            <button type="button" class="circle-idea-chip" onclick="applyCircleIdeaChip('KomiksAlley')">r/KomiksAlley</button>
            <button type="button" class="circle-idea-chip" onclick="applyCircleIdeaChip('IndiePressPH')">r/IndiePressPH</button>
            <button type="button" class="circle-idea-chip" onclick="applyCircleIdeaChip('TBRAnonymous')">r/TBRAnonymous</button>
            <button type="button" class="circle-idea-chip" onclick="applyCircleIdeaChip('FilipinoPoetry')">r/FilipinoPoetry</button>
          </div>
        </div>

        <div class="profile-form-group" style="margin-bottom: 0.8rem;">
          <label class="profile-field-label" for="newCircleGenreSelect">Circle Focus / Genre</label>
          <select
            id="newCircleGenreSelect"
            class="profile-paper-input"
            onchange="refreshCreateCirclePreview()"
          >
            <option value="🎨 Indie Komiks & Zines">🎨 Indie Komiks &amp; Zines</option>
            <option value="📚 Filipiniana & Classics">📚 Filipiniana &amp; Classics</option>
            <option value="🐉 Pinoy Mythology & Fantasy">🐉 Pinoy Mythology &amp; Fantasy</option>
            <option value="🛍️ Book Fair Hauls & TBR">🛍️ Book Fair Hauls &amp; TBR</option>
            <option value="🔍 Mystery & Thrillers">🔍 Mystery &amp; Thrillers</option>
            <option value="✍️ Poetry & Essays">✍️ Poetry &amp; Essays</option>
          </select>
        </div>

        <div class="profile-form-group" style="margin-bottom: 0.5rem;">
          <label class="profile-field-label" for="newCircleDescInput">
            Short Circle Tagline <span style="font-weight: 400; color: #6E584B;">(Optional)</span>
          </label>
          <input
            type="text"
            id="newCircleDescInput"
            class="profile-paper-input"
            maxlength="72"
            placeholder="What will readers discuss or recommend here?"
            oninput="refreshCreateCirclePreview()"
          />
        </div>

        <div class="profile-modal-footer">
          <button
            type="button"
            class="profile-secondary-pill-btn"
            onclick="closeCreateReadingCircleModal()"
          >
            Cancel
          </button>
          <button type="submit" class="circle-create-submit-btn">
            🌿 Create Reading Circle
          </button>
        </div>
      </form>
    </div>
  `;

  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeCreateReadingCircleModal();
  });

  document.body.appendChild(backdrop);
}

function bindReadingCircleNewButton() {
  const circlesCard = findReadingCirclesCard();
  if (!circlesCard) return;

  const newBtn = Array.from(circlesCard.querySelectorAll("button, a, span")).find((btn) =>
    /^\+?\s*New$/i.test(btn.textContent.trim())
  );
  if (!newBtn) return;

  readingCirclesNewBtnRef = newBtn;
  newBtn.setAttribute("data-open-circle-modal", "true");
  if (newBtn.dataset.circleModalBound === "true") return;
  newBtn.dataset.circleModalBound = "true";

  newBtn.addEventListener(
    "click",
    (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      openCreateReadingCircleModal();
    },
    true
  );
}

function openCreateReadingCircleModal() {
  if (!checkBlogsLogin()) return;

  ensureCreateReadingCircleModal();
  const backdrop = document.getElementById("createReadingCircleModalBackdrop");
  const form = document.getElementById("createReadingCircleForm");
  if (!backdrop) return;

  if (form) form.reset();
  refreshCreateCirclePreview();

  backdrop.classList.add("open");
  backdrop.style.display = "flex";
  backdrop.setAttribute("aria-hidden", "false");
  setTimeout(() => {
    document.getElementById("newCircleNameInput")?.focus();
  }, 30);
}

function closeCreateReadingCircleModal() {
  const backdrop = document.getElementById("createReadingCircleModalBackdrop");
  if (!backdrop) return;
  backdrop.classList.remove("open");
  backdrop.style.display = "none";
  backdrop.setAttribute("aria-hidden", "true");
}

function applyCircleIdeaChip(slug) {
  const input = document.getElementById("newCircleNameInput");
  if (!input) return;
  input.value = slug;
  refreshCreateCirclePreview();
  input.focus();
}

function refreshCreateCirclePreview() {
  const rawName = document.getElementById("newCircleNameInput")?.value || "";
  const formatted = formatReadingCircleHandle(rawName) || "r/KomiksAlley";
  const genre =
    document.getElementById("newCircleGenreSelect")?.value || "🎨 Indie Komiks & Zines";
  const desc =
    document.getElementById("newCircleDescInput")?.value.trim() ||
    "A cozy corner for local komiks, zines, and Filipino book discussions.";

  const handleEl = document.getElementById("previewCircleHandle");
  const genreEl = document.getElementById("previewCircleGenreBadge");
  const descEl = document.getElementById("previewCircleDesc");

  if (handleEl) handleEl.textContent = formatted;
  if (genreEl) genreEl.textContent = genre;
  if (descEl) descEl.textContent = desc;
}

function submitCreateReadingCircleModal(e) {
  e.preventDefault();
  if (!checkBlogsLogin()) return;

  const rawName = document.getElementById("newCircleNameInput")?.value || "";
  const circleHandle = formatReadingCircleHandle(rawName);
  if (!circleHandle || circleHandle.length < 4) {
    if (typeof showToast === "function") {
      showToast("🌿 Enter at least 2 letters for your Reading Circle name!");
    }
    document.getElementById("newCircleNameInput")?.focus();
    return;
  }

  const genre =
    document.getElementById("newCircleGenreSelect")?.value || "🎨 Indie Komiks & Zines";
  const description = document.getElementById("newCircleDescInput")?.value.trim() || "";

  const circlesCard = findReadingCirclesCard();
  const existingLabel = circlesCard
    ? Array.from(circlesCard.querySelectorAll("*")).find(
        (el) =>
          el.children.length === 0 &&
          el.textContent.trim().toLowerCase() === circleHandle.toLowerCase()
      )
    : null;

  if (existingLabel) {
    closeCreateReadingCircleModal();
    activeCircleFilter = existingLabel.textContent.trim();
    runAllBlogEnhancements();
    if (typeof showToast === "function") {
      showToast(`📌 ${existingLabel.textContent.trim()} already exists — showing its feed!`);
    }
    return;
  }

  saveCustomCircleMeta(circleHandle, {
    handle: circleHandle,
    genre,
    description,
    joined: true
  });

  closeCreateReadingCircleModal();
  runAllBlogEnhancements();

  if (typeof showToast === "function") {
    showToast(`🌿 Created ${circleHandle} and added it to Reading Circles!`);
  }
}

function setupCreateReadingCircleModal() {
  ensureCreateReadingCircleModal();
  bindReadingCircleNewButton();
}

/* ==========================================================================
   RICH TEXT TOOLBAR (**bold**, *italic*, __underline__) & POP-UP PARSER
   ========================================================================== */
function formatInlineRichTextHtml(rawText) {
  const escaped = escapeShelfHtml(rawText);
  return escaped
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/__(.+?)__/g, "<u>$1</u>")
    .replace(/(^|[^*])\*([^*]+?)\*(?!\*)/g, "$1<em>$2</em>");
}

function wrapTextareaSelection(textarea, prefix, suffix, placeholderText) {
  if (!textarea) return;
  const start = textarea.selectionStart ?? 0;
  const end = textarea.selectionEnd ?? 0;
  const selected = textarea.value.slice(start, end) || placeholderText;
  const replacement = `${prefix}${selected}${suffix}`;

  textarea.setRangeText(replacement, start, end, "select");
  textarea.focus();
  textarea.dispatchEvent(new Event("input", { bubbles: true }));
}

function attachRichTextToolbarToComposer(postForm) {
  const textarea = postForm.querySelector("textarea");
  if (!textarea || postForm.querySelector(".kabanata-rich-toolbar")) return;

  const toolbar = document.createElement("div");
  toolbar.className = "kabanata-rich-toolbar";
  toolbar.style.cssText =
    "display:flex;align-items:center;gap:6px;margin-bottom:6px;padding:5px 8px;border-radius:10px;background:rgba(255,253,249,0.08);border:1px solid rgba(255,253,249,0.18);";

  const buttons = [
    { label: "B", title: "Bold (Ctrl+B)", style: "font-weight:800;", pre: "**", suf: "**", ph: "bold text" },
    { label: "I", title: "Italic (Ctrl+I)", style: "font-style:italic;", pre: "*", suf: "*", ph: "italic text" },
    { label: "U", title: "Underline (Ctrl+U)", style: "text-decoration:underline;", pre: "__", suf: "__", ph: "underlined text" }
  ];

  buttons.forEach((b) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.title = b.title;
    btn.textContent = b.label;
    btn.style.cssText = `${b.style}min-width:28px;height:26px;border-radius:6px;border:1px solid rgba(255,253,249,0.25);background:rgba(255,253,249,0.12);color:inherit;cursor:pointer;font-size:0.82rem;`;
    btn.onclick = (e) => {
      e.preventDefault();
      wrapTextareaSelection(textarea, b.pre, b.suf, b.ph);
    };
    toolbar.appendChild(btn);
  });

  const hint = document.createElement("span");
  hint.style.cssText = "margin-left:auto;font-size:0.74rem;opacity:0.75;";
  hint.textContent = "**bold**  •  *italic*  •  __underline__";
  toolbar.appendChild(hint);

  textarea.parentNode.insertBefore(toolbar, textarea);

  textarea.addEventListener("keydown", (e) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    const key = e.key.toLowerCase();
    if (key === "b") {
      e.preventDefault();
      wrapTextareaSelection(textarea, "**", "**", "bold text");
    } else if (key === "i") {
      e.preventDefault();
      wrapTextareaSelection(textarea, "*", "*", "italic text");
    } else if (key === "u") {
      e.preventDefault();
      wrapTextareaSelection(textarea, "__", "__", "underlined text");
    }
  });
}

function formatNativePostReaderModal() {
  const modalCandidates = Array.from(
    document.querySelectorAll(
      '[role="dialog"], [aria-modal="true"], [id*="Modal" i], [id*="modal" i], [class*="modal" i]'
    )
  ).filter((el) => {
    if (el.id === "seededPostReaderModalBackdrop") return false;
    const style = window.getComputedStyle(el);
    return style.display !== "none" && style.visibility !== "hidden" && el.offsetHeight > 0;
  });

  const repliesNode = Array.from(document.querySelectorAll("h1, h2, h3, h4, strong, div, p")).find(
    (el) => /Nested Community Replies/i.test(el.textContent) && el.textContent.length < 60
  );
  if (repliesNode) {
    let scope = repliesNode.parentElement;
    while (scope && scope !== document.body) {
      if (scope.querySelector("textarea, input") && scope.querySelector("h1, h2, h3")) {
        modalCandidates.push(scope);
        break;
      }
      scope = scope.parentElement;
    }
  }

  modalCandidates.forEach((modalScope) => {
    Array.from(modalScope.querySelectorAll("p, div, span, blockquote, li")).forEach((el) => {
      if (el.closest("button, input, textarea, form, select, .kabanata-rich-toolbar")) return;
      if (el.querySelector("p, div, h1, h2, h3, h4, form, button, input, textarea")) return;

      const rawText = el.textContent;
      if (!rawText || !rawText.trim()) return;
      if (!/(\*\*.+?\*\*|__.+?__|(^|[^*])\*[^*]+?\*(?!\*))/.test(rawText)) return;
      if (el.dataset.lastFormattedRaw === rawText) return;

      el.dataset.lastFormattedRaw = rawText;
      el.style.fontFamily = "'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif";
      el.innerHTML = formatInlineRichTextHtml(rawText).replace(/\n/g, "<br>");
    });
  });
}

if (!window.__kabanataNativeModalFormatBound) {
  window.__kabanataNativeModalFormatBound = true;
  document.addEventListener("click", () => {
    formatNativePostReaderModal();
    requestAnimationFrame(formatNativePostReaderModal);
    setTimeout(formatNativePostReaderModal, 50);
  });
}

/* ==========================================================================
   5. WRITE POST ENHANCEMENTS, FEED SPOILERS & LIVE SIDEBAR STATS
   ========================================================================== */
function setupWritePostEnhancements() {
  const candidateForms = Array.from(document.querySelectorAll("form")).filter((form) => {
    if (
      form.id === "editReaderProfileForm" ||
      form.id === "createReadingCircleForm" ||
      form.id === "addBookshelfModalForm" ||
      form.id === "seededPostReplyForm"
    ) {
      return false;
    }
    const modal = form.closest("[id*='Modal'], [class*='modal']");
    const text = (modal?.textContent || form.textContent || "").toLowerCase();
    return text.includes("post") && (text.includes("publish") || text.includes("write") || text.includes("circle"));
  });

  const postForm = candidateForms[0];
  if (!postForm) return;

  attachRichTextToolbarToComposer(postForm);
  syncCustomCirclesIntoPostSelects(loadCustomCirclesMeta());

  let controlsWrap = document.getElementById("kabanataWritePostExtras");
  if (!controlsWrap) {
    controlsWrap = document.createElement("div");
    controlsWrap.id = "kabanataWritePostExtras";
    controlsWrap.className = "write-post-extras-box";
    controlsWrap.innerHTML = `
      <div class="write-post-extra-field">
        <label for="enhancePostBookTagSelect" class="profile-field-label">
          📖 Tag a Book from Digital Bookshelves (Optional)
        </label>
        <select id="enhancePostBookTagSelect" class="profile-paper-input">
          <option value="">— No book tagged —</option>
        </select>
      </div>

      <label class="spoiler-checkbox-pill" for="enhancePostSpoilerCheckbox">
        <input type="checkbox" id="enhancePostSpoilerCheckbox" />
        <span>🙈 <strong>Contains Spoilers</strong> — blur post preview until clicked</span>
      </label>
    `;

    const submitBtn = postForm.querySelector('button[type="submit"]');
    const footerRow = submitBtn?.parentElement;
    if (footerRow && footerRow !== postForm) {
      footerRow.insertAdjacentElement("beforebegin", controlsWrap);
    } else if (submitBtn) {
      submitBtn.insertAdjacentElement("beforebegin", controlsWrap);
    } else {
      postForm.appendChild(controlsWrap);
    }
  }

  const bookSelect = document.getElementById("enhancePostBookTagSelect");
  if (bookSelect) {
    const shelvedBooks = getDigitalBookshelfItems();
    const optionsHtml =
      `<option value="">— No book tagged —</option>` +
      shelvedBooks
        .map(
          (b) =>
            `<option value="${escapeShelfHtml(b.title)}">[${escapeShelfHtml(b.shelf)}] ${escapeShelfHtml(b.title)}${b.author ? ` — ${escapeShelfHtml(b.author)}` : ""}</option>`
        )
        .join("");

    if (bookSelect.dataset.renderedOptions !== optionsHtml) {
      const currentVal = bookSelect.value;
      bookSelect.innerHTML = optionsHtml;
      bookSelect.dataset.renderedOptions = optionsHtml;
      if (currentVal) bookSelect.value = currentVal;
    }
  }

  if (!postForm.dataset.enhancementsBound) {
    postForm.dataset.enhancementsBound = "true";
    postForm.addEventListener(
      "submit",
      () => {
        const titleInput =
          postForm.querySelector(
            'input[name*="title" i], input[id*="title" i], input[placeholder*="title" i], input[placeholder*="headline" i]'
          ) || postForm.querySelector('input[type="text"]');
        const postTitle = titleInput?.value.trim() || "";
        const taggedBook = document.getElementById("enhancePostBookTagSelect")?.value.trim() || "";
        const isSpoiler = Boolean(document.getElementById("enhancePostSpoilerCheckbox")?.checked);

        if (postTitle && (taggedBook || isSpoiler)) {
          saveBlogPostEnhancement(postTitle, { taggedBook, isSpoiler });
        }

        setTimeout(() => {
          const spCheck = document.getElementById("enhancePostSpoilerCheckbox");
          const bkSel = document.getElementById("enhancePostBookTagSelect");
          if (spCheck) spCheck.checked = false;
          if (bkSel) bkSel.value = "";
          runAllBlogEnhancements();
          formatNativePostReaderModal();
        }, 80);
      },
      true
    );
  }
}

function getFeedPostCards() {
  const upvoteNodes = Array.from(document.querySelectorAll("button, span, div")).filter(
    (el) => el.children.length === 0 && /\bUpvotes\b/i.test(el.textContent)
  );

  const postCards = [];
  const seenCards = new Set();

  upvoteNodes.forEach((node) => {
    let curr = node.parentElement;
    while (curr && curr !== document.body) {
      const text = curr.textContent || "";
      const upvoteMatches = text.match(/\bUpvotes\b/gi) || [];
      if (upvoteMatches.length > 1) break;

      if (/Posted by/i.test(text) && curr.offsetHeight >= 80) {
        if (!seenCards.has(curr)) {
          seenCards.add(curr);
          postCards.push(curr);
        }
        break;
      }
      curr = curr.parentElement;
    }
  });

  return postCards;
}

function enhanceBlogFeedCards() {
  const enhancements = loadBlogPostEnhancements();
  const postCards = getFeedPostCards();

  if (!postCards.length) return;
  const feedContainer = postCards[0].parentElement;

  let filterBanner = document.getElementById("activeCircleFilterBanner");
  if (activeCircleFilter && feedContainer) {
    if (!filterBanner) {
      filterBanner = document.createElement("div");
      filterBanner.id = "activeCircleFilterBanner";
      filterBanner.className = "active-circle-filter-banner";
      feedContainer.insertAdjacentElement("beforebegin", filterBanner);
    }
    if (filterBanner.style.display !== "flex") filterBanner.style.display = "flex";
    if (filterBanner.dataset.activeCircle !== activeCircleFilter) {
      filterBanner.dataset.activeCircle = activeCircleFilter;
      filterBanner.innerHTML = `
        <span>📌 Filtering feed by <strong>${escapeShelfHtml(activeCircleFilter)}</strong></span>
        <button type="button" class="clear-circle-filter-btn" onclick="clearReadingCircleFilter()">
          Show All Circles ✕
        </button>
      `;
    }
  } else if (filterBanner && filterBanner.style.display !== "none") {
    filterBanner.style.display = "none";
    filterBanner.dataset.activeCircle = "";
  }

  let visibleMatches = 0;

  postCards.forEach((card) => {
    const isSeededCard = Boolean(card.dataset.kabanataSeededPost);
    const matchesTabOrSearch = card.dataset.hiddenByTabOrSearch !== "true";
    const matchesCircle =
      !activeCircleFilter ||
      card.textContent.toLowerCase().includes(activeCircleFilter.toLowerCase());

    const shouldShow = matchesTabOrSearch && matchesCircle;
    const nextDisplay = shouldShow ? "" : "none";
    if (card.style.display !== nextDisplay) card.style.display = nextDisplay;
    if (shouldShow) visibleMatches++;

    const titleEl =
      card.querySelector("h1, h2, h3, h4, .post-title, .blog-title") ||
      Array.from(card.querySelectorAll("div, p, span, strong")).find((el) => {
        const txt = el.textContent.trim();
        return (
          el.children.length === 0 &&
          txt.length >= 12 &&
          txt.length <= 140 &&
          !/^r\//i.test(txt) &&
          !/Posted/i.test(txt) &&
          !/Upvotes/i.test(txt) &&
          !/Replies/i.test(txt)
        );
      });

    const rawTitle = titleEl?.textContent.trim() || "";
    const postKey = normalizeBlogKey(rawTitle);
    const savedMeta = enhancements[postKey] || {};

    let bookBadge = card.querySelector(".post-tagged-book-badge");
    if (savedMeta.taggedBook) {
      if (!bookBadge && titleEl) {
        bookBadge = document.createElement("div");
        bookBadge.className = "post-tagged-book-badge";
        titleEl.insertAdjacentElement("afterend", bookBadge);
      }
      if (bookBadge && bookBadge.dataset.book !== savedMeta.taggedBook) {
        bookBadge.dataset.book = savedMeta.taggedBook;
        bookBadge.innerHTML = `📖 <span>Shelved Book:</span> <strong>${escapeShelfHtml(savedMeta.taggedBook)}</strong>`;
      }
    }

    if (isSeededCard) return;

    const hasSpoilerTag = Boolean(savedMeta.isSpoiler) || /\[spoiler\]/i.test(rawTitle);

    const allCardEls = Array.from(card.querySelectorAll("p, div, span, .post-excerpt, .post-snippet, .blog-excerpt"));
    const titleIndex = titleEl ? allCardEls.indexOf(titleEl) : -1;

    const excerptEl = allCardEls.find((el, idx) => {
      if (titleIndex !== -1 && idx <= titleIndex) return false;
      if (el === titleEl || el.contains(titleEl) || titleEl?.contains(el)) return false;
      if (el.closest("button, .kabanata-spoiler-box, .post-tagged-book-badge")) return false;
      if (el.querySelector("button, h1, h2, h3, h4")) return false;

      const txt = el.textContent.trim();
      return (
        txt.length >= 10 &&
        !/^r\//i.test(txt) &&
        !/Posted/i.test(txt) &&
        !/Upvotes/i.test(txt) &&
        !/Replies/i.test(txt) &&
        !/Shelved Book:/i.test(txt) &&
        !/^★\s*\d/.test(txt)
      );
    });

    if (excerptEl) {
      const rawExcerpt = excerptEl.textContent;
      if (
        /(\*\*.+?\*\*|__.+?__|(^|[^*])\*[^*]+?\*(?!\*))/.test(rawExcerpt) &&
        excerptEl.dataset.lastFormattedRaw !== rawExcerpt
      ) {
        excerptEl.dataset.lastFormattedRaw = rawExcerpt;
        excerptEl.innerHTML = formatInlineRichTextHtml(rawExcerpt).replace(/\n/g, "<br>");
      }
    }

    if (hasSpoilerTag && excerptEl) {
      let spoilerWrap = excerptEl.closest(".kabanata-spoiler-box");
      if (!spoilerWrap) {
        spoilerWrap = document.createElement("div");
        spoilerWrap.className = "kabanata-spoiler-box";
        spoilerWrap.style.cssText =
          "position:relative;display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;margin:0.45rem 0;border-radius:10px;";
        excerptEl.parentNode.insertBefore(spoilerWrap, excerptEl);
        spoilerWrap.appendChild(excerptEl);
      }

      const isRevealed = revealedSpoilerKeys.has(postKey);
      excerptEl.style.width = "100%";
      excerptEl.classList.toggle("spoiler-blurred-excerpt", !isRevealed);
      if (isRevealed) {
        excerptEl.style.filter = "none";
        excerptEl.style.opacity = "1";
        spoilerWrap.style.flexDirection = "column";
        spoilerWrap.style.alignItems = "flex-start";
      } else {
        excerptEl.style.filter = "blur(5px)";
        excerptEl.style.opacity = "0.65";
        spoilerWrap.style.flexDirection = "row";
        spoilerWrap.style.alignItems = "center";
      }

      let pillBtn = spoilerWrap.querySelector(".spoiler-toggle-pill");
      if (!pillBtn) {
        pillBtn = document.createElement("button");
        pillBtn.type = "button";
        pillBtn.className = "spoiler-toggle-pill";
        spoilerWrap.appendChild(pillBtn);
      }

      if (isRevealed) {
        pillBtn.style.cssText =
          "position:static;transform:none;margin-top:6px;z-index:2;";
      } else {
        pillBtn.style.cssText =
          "position:absolute;top:50%;left:50%;transform:translate(-50%, -50%);margin:0;z-index:2;white-space:nowrap;";
      }

      const targetLabel = isRevealed ? "🙈 Hide spoiler" : "🙈 Spoiler Alert — Click to reveal";
      pillBtn.classList.toggle("is-revealed", isRevealed);
      if (pillBtn.textContent !== targetLabel) {
        pillBtn.textContent = targetLabel;
      }

      pillBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (revealedSpoilerKeys.has(postKey)) {
          revealedSpoilerKeys.delete(postKey);
        } else {
          revealedSpoilerKeys.add(postKey);
        }
        runAllBlogEnhancements();
      };
    }
  });

  let emptyCircleEl = document.getElementById("emptyCircleFeedNotice");
  if (activeCircleFilter && visibleMatches === 0 && feedContainer) {
    if (!emptyCircleEl) {
      emptyCircleEl = document.createElement("div");
      emptyCircleEl.id = "emptyCircleFeedNotice";
      emptyCircleEl.className = "empty-circle-feed-notice";
      feedContainer.appendChild(emptyCircleEl);
    }
    if (emptyCircleEl.style.display !== "block") emptyCircleEl.style.display = "block";
    if (emptyCircleEl.dataset.circle !== activeCircleFilter) {
      emptyCircleEl.dataset.circle = activeCircleFilter;
      emptyCircleEl.innerHTML = `
        <p>No posts found in <strong>${escapeShelfHtml(activeCircleFilter)}</strong> under this tab yet.</p>
        <button type="button" class="clear-circle-filter-btn" onclick="clearReadingCircleFilter()">
          View All Reading Circles
        </button>
      `;
    }
  } else if (emptyCircleEl && emptyCircleEl.style.display !== "none") {
    emptyCircleEl.style.display = "none";
  }
}

function syncLiveReaderStats() {
  const user = typeof getKabanataUser === "function" ? getKabanataUser() : null;
  const activeHandle = (user?.handle || "@kabanata_reader").toLowerCase();

  const myPostsCount = getFeedPostCards().filter((card) => {
    const txt = card.textContent.toLowerCase();
    return txt.includes(activeHandle) || txt.includes("@kabanata_reader") || txt.includes("@romskii");
  }).length;

  const shelvedCount = getDigitalBookshelfItems().length;
  const joinedCirclesCount = Array.from(document.querySelectorAll("button")).filter((btn) =>
    /joined/i.test(btn.textContent.trim())
  ).length;

  const profileCard = findReaderProfileCardOnly();
  if (!profileCard) return;

  const statsNode =
    profileCard.querySelector(".profile-live-stats-line") ||
    Array.from(profileCard.querySelectorAll("p, div")).find((el) => {
      const txt = el.textContent.replace(/\s+/g, " ").trim();
      return (
        txt.length > 0 &&
        txt.length < 75 &&
        !el.querySelector("button") &&
        (/\d+\s*Posts?\s*•\s*\d+\s*Followers/i.test(txt) ||
          /\d+\s*Posts?\s*•\s*\d+\s*Shelved/i.test(txt))
      );
    });

  if (statsNode) {
    statsNode.classList.add("profile-live-stats-line");
    const nextStatsText = `${myPostsCount} Post${myPostsCount === 1 ? "" : "s"} • ${shelvedCount} Shelved • ${joinedCirclesCount} Circle${joinedCirclesCount === 1 ? "" : "s"}`;
    if (statsNode.textContent !== nextStatsText) {
      statsNode.textContent = nextStatsText;
    }
  }
}

/* ==========================================================================
   6. SULAT-KAIBIGAN LETTERBOX MODAL
      (Built-in @, Optional Book Rec, Delete Sent Letters & Etiquette Disclaimer)
   ========================================================================== */
const LETTERBOX_PROFANITY_REGEX =
  /\b(fuck|fucking|fucked|shit|shitty|bitch|asshole|bastard|dick|pussy|cunt|whore|slut|motherfucker|bullshit|putangina|putang\s*ina|tangina|tang\s*ina|gago|gaga|tarantado|tarantada|ulol|bobo|tanga|inutil|kupal|punyeta|lintik|pakyu|pak\s*yu|hinayupak|kantot|iyot|pekpek|tite|burat)\b/i;

const DELETED_LETTERS_STORAGE_KEY = "kabanata_deleted_sent_letters_v1";

function findLetterboxModalRoot() {
  const sendBtn = Array.from(document.querySelectorAll("button")).find((b) =>
    /Seal\s*&\s*Send/i.test(b.textContent)
  );
  if (!sendBtn) return null;

  let curr = sendBtn.parentElement;
  while (curr && curr !== document.body) {
    if (curr.textContent.includes("Your Literary Letterbox")) {
      return curr;
    }
    curr = curr.parentElement;
  }
  return sendBtn.closest("form")?.parentElement || sendBtn.parentElement;
}

function getDeletedLetterSignatures() {
  try {
    const raw = localStorage.getItem(DELETED_LETTERS_STORAGE_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch (_) {
    return new Set();
  }
}

function markLetterSignatureDeleted(sig) {
  if (!sig) return;
  const set = getDeletedLetterSignatures();
  set.add(sig);
  try {
    localStorage.setItem(DELETED_LETTERS_STORAGE_KEY, JSON.stringify(Array.from(set)));
  } catch (_) {}
}

function findSingleLetterCard(headerEl, modalRoot) {
  const headerLen = headerEl.textContent.trim().length;
  let curr = headerEl.parentElement;

  while (curr && curr !== modalRoot && curr !== document.body) {
    const txt = curr.textContent.trim();
    const fromCount = (txt.match(/\bFrom\s+@/gi) || []).length;
    if (fromCount > 1) break;

    if (fromCount === 1 && (txt.length > headerLen || curr.children.length >= 2)) {
      return curr;
    }
    curr = curr.parentElement;
  }

  return headerEl.parentElement;
}

function removeSentLetterFromStorage(letterBody, recipientHandle) {
  const normBody = String(letterBody || "").trim().toLowerCase();
  const normRecipient = String(recipientHandle || "").trim().toLowerCase();
  if (!normBody) return;

  markLetterSignatureDeleted(`${normRecipient}|${normBody}`);

  const filterList = (arr) =>
    arr.filter((item) => {
      if (!item || typeof item !== "object") return true;
      const itemBody = String(
        item.message || item.letter || item.body || item.text || item.content || ""
      )
        .trim()
        .toLowerCase();
      if (!itemBody || itemBody !== normBody) return true;

      const itemTo = String(item.to || item.recipient || item.recipientHandle || "")
        .trim()
        .toLowerCase();
      if (normRecipient && itemTo && !itemTo.includes(normRecipient.replace(/^@/, ""))) {
        return true;
      }
      return false;
    });

  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || key === DELETED_LETTERS_STORAGE_KEY) continue;
      const raw = localStorage.getItem(key);
      if (!raw || (raw[0] !== "[" && raw[0] !== "{")) continue;

      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const next = filterList(parsed);
        if (next.length !== parsed.length) {
          localStorage.setItem(key, JSON.stringify(next));
        }
      } else if (parsed && typeof parsed === "object") {
        let changed = false;
        Object.keys(parsed).forEach((subKey) => {
          if (Array.isArray(parsed[subKey])) {
            const next = filterList(parsed[subKey]);
            if (next.length !== parsed[subKey].length) {
              parsed[subKey] = next;
              changed = true;
            }
          }
        });
        if (changed) {
          localStorage.setItem(key, JSON.stringify(parsed));
        }
      }
    }
  } catch (_) {}
}

function attachRemoveButtonsToSentLetters(modalRoot) {
  const user = typeof getKabanataUser === "function" ? getKabanataUser() : null;
  const activeHandle = (user?.handle || "@kabanata_reader").toLowerCase();
  const deletedSigs = getDeletedLetterSignatures();

  const headerNodes = Array.from(modalRoot.querySelectorAll("*")).filter((el) => {
    if (el.children.length > 0) return false;
    const txt = el.textContent.trim();
    if (!/^From\s+@/i.test(txt)) return false;
    return (
      txt.includes("→") ||
      txt.toLowerCase().includes(activeHandle) ||
      txt.toLowerCase().includes("@romskii") ||
      txt.toLowerCase().includes("@kabanata_reader")
    );
  });

  headerNodes.forEach((headerEl) => {
    const letterCard = findSingleLetterCard(headerEl, modalRoot);
    if (!letterCard || letterCard === modalRoot) return;

    const headerText = headerEl.textContent.trim();
    const recipientMatch = headerText.match(/→\s*(@[A-Za-z0-9_]+)/);
    const recipientHandle = recipientMatch ? recipientMatch[1] : "";

    const bodyEl = Array.from(letterCard.querySelectorAll("p, div, span")).find(
      (el) =>
        el !== headerEl &&
        !el.contains(headerEl) &&
        el.children.length === 0 &&
        el.textContent.trim().length > 0 &&
        !el.classList.contains("remove-sent-letter-btn")
    );
    const letterBody = bodyEl ? bodyEl.textContent.trim() : "";
    const sig = `${recipientHandle.toLowerCase()}|${letterBody.toLowerCase()}`;

    if (letterBody && deletedSigs.has(sig)) {
      letterCard.remove();
      return;
    }

    if (letterCard.querySelector(".remove-sent-letter-btn")) return;

    letterCard.classList.add("sent-letter-card-enhanced");

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "remove-sent-letter-btn";
    removeBtn.title = "Delete this sent letter";
    removeBtn.innerHTML = "🗑️ Remove";
    removeBtn.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      removeSentLetterFromStorage(letterBody, recipientHandle);
      letterCard.remove();
      if (typeof showToast === "function") {
        showToast("🗑️ Sent letter removed from your Letterbox.");
      }
    };

    letterCard.appendChild(removeBtn);
  });
}

function setupLetterboxModalEnhancements() {
  const modalRoot = findLetterboxModalRoot();
  if (!modalRoot) return;

  attachRemoveButtonsToSentLetters(modalRoot);

  const bookLabel = Array.from(modalRoot.querySelectorAll("label, span, p, div")).find(
    (el) => el.children.length === 0 && /^Book Recommendation$/i.test(el.textContent.trim())
  );
  if (bookLabel) {
    bookLabel.innerHTML = `Book Recommendation <span class="optional-field-tag">(Optional)</span>`;
    const bookInput =
      (bookLabel.htmlFor && document.getElementById(bookLabel.htmlFor)) ||
      bookLabel.parentElement?.querySelector("input, textarea") ||
      bookLabel.nextElementSibling;
    if (bookInput && (bookInput.tagName === "INPUT" || bookInput.tagName === "TEXTAREA")) {
      bookInput.removeAttribute("required");
      bookInput.placeholder = "e.g. Ella Arcangel";
    }
  }

  const recipientLabel = Array.from(modalRoot.querySelectorAll("label, span, p, div")).find(
    (el) => el.children.length === 0 && /^Recipient Handle$/i.test(el.textContent.trim())
  );
  const recipientInput =
    (recipientLabel?.htmlFor && document.getElementById(recipientLabel.htmlFor)) ||
    recipientLabel?.parentElement?.querySelector("input[type='text'], input:not([type])") ||
    (recipientLabel?.nextElementSibling?.tagName === "INPUT" ? recipientLabel.nextElementSibling : null);

  if (recipientInput && !recipientInput.closest(".kabanata-at-input-group")) {
    const user = typeof getKabanataUser === "function" ? getKabanataUser() : null;
    const strippedVal = recipientInput.value.replace(/^@+/, "");
    if (user && `@${strippedVal}`.toLowerCase() === String(user.handle || "").toLowerCase()) {
      recipientInput.value = "";
    } else {
      recipientInput.value = strippedVal;
    }

    const group = document.createElement("div");
    group.className = "kabanata-at-input-group";

    const prefix = document.createElement("span");
    prefix.className = "kabanata-at-prefix";
    prefix.setAttribute("aria-hidden", "true");
    prefix.textContent = "@";

    recipientInput.parentNode.insertBefore(group, recipientInput);
    group.appendChild(prefix);
    group.appendChild(recipientInput);

    recipientInput.classList.add("kabanata-at-inner-input");
    recipientInput.placeholder = "sinta_bookworm";

    recipientInput.addEventListener("input", () => {
      if (recipientInput.value.startsWith("@")) {
        recipientInput.value = recipientInput.value.replace(/^@+/, "");
      }
    });
  }

  const sendBtn = Array.from(modalRoot.querySelectorAll("button")).find((b) =>
    /Seal\s*&\s*Send/i.test(b.textContent)
  );
  if (sendBtn && !document.getElementById("letterboxEtiquetteDisclaimer")) {
    const disclaimer = document.createElement("div");
    disclaimer.id = "letterboxEtiquetteDisclaimer";
    disclaimer.className = "letterbox-etiquette-disclaimer";
    disclaimer.innerHTML = `
      <span>
        <strong>Literary Etiquette:</strong> Keep <em>Sulat-Kaibigan</em> warm and respectful. Messages containing profanity, slurs, and bad words are strictly prohibited.
      </span>
    `;
    sendBtn.insertAdjacentElement("beforebegin", disclaimer);
  }

  const letterForm = modalRoot.querySelector("form") || modalRoot;
  if (letterForm && !letterForm.dataset.letterboxEnhancedBound) {
    letterForm.dataset.letterboxEnhancedBound = "true";

    const validateAndFormatLetter = (e) => {
      if (!checkBlogsLogin()) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }

      const textFields = Array.from(modalRoot.querySelectorAll("input[type='text'], textarea"));
      const combinedText = textFields.map((f) => f.value || "").join(" ");

      if (LETTERBOX_PROFANITY_REGEX.test(combinedText)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        const disclaimerEl = document.getElementById("letterboxEtiquetteDisclaimer");
        if (disclaimerEl) {
          disclaimerEl.classList.add("is-warning");
          setTimeout(() => disclaimerEl.classList.remove("is-warning"), 2200);
        }
        if (typeof showToast === "function") {
          showToast("⚠️ Please remove bad words or profanity before sending your letter.");
        }
        return;
      }

      const inp = modalRoot.querySelector(".kabanata-at-inner-input");
      if (!inp) return;
      const raw = inp.value.trim().replace(/^@+/, "");
      if (raw) {
        inp.value = `@${raw}`;
        setTimeout(() => {
          if (inp.value.startsWith("@")) {
            inp.value = inp.value.replace(/^@+/, "");
          }
          attachRemoveButtonsToSentLetters(modalRoot);
        }, 60);
      }
    };

    if (letterForm.tagName === "FORM") {
      letterForm.addEventListener("submit", validateAndFormatLetter, true);
    } else if (sendBtn) {
      sendBtn.addEventListener("click", validateAndFormatLetter, true);
    }
  }
}

/* ==========================================================================
   7. CUSTOMIZE BLOG & CIRCLES SPACE MODAL POLISH
   ========================================================================== */
const AESTHETIC_THEME_SWATCHES = {
  "kabanata classic": ["#FFFDF9", "#5E2724", "#C99A45"],
  "kapihan & rainy manila": ["#E9E4DC", "#4A3525", "#6F7357"],
  "noli & kundiman": ["#FBF1E1", "#7A2822", "#D98A2B"],
  "komiket midnight": ["#1F2438", "#F4C95D", "#D95D48"]
};

function setupAestheticStudioEnhancements() {
  const studioHeading = Array.from(document.querySelectorAll("h1, h2, h3, h4, strong, div")).find(
    (el) => el.children.length === 0 && el.textContent.trim() === "Customize Your Blog & Circles Space"
  );
  if (!studioHeading) return;

  const modalCard =
    studioHeading.closest(
      ".kabanata-modal-card, [class*='modal-card'], [class*='modal-content'], [role='dialog']"
    ) || studioHeading.parentElement?.parentElement;
  if (!modalCard) return;

  modalCard.classList.add("aesthetic-studio-modal-enhanced");

  const presetButtons = Array.from(modalCard.querySelectorAll("button")).filter((btn) => {
    const txt = btn.textContent.toLowerCase();
    return Object.keys(AESTHETIC_THEME_SWATCHES).some((name) => txt.includes(name));
  });

  if (presetButtons.length && presetButtons[0].parentElement) {
    presetButtons[0].parentElement.classList.add("studio-presets-grid-enhanced");
  }

  presetButtons.forEach((btn) => {
    btn.classList.add("studio-preset-card-enhanced");
    if (btn.querySelector(".studio-theme-swatches")) return;

    const txt = btn.textContent.toLowerCase();
    const matchedKey = Object.keys(AESTHETIC_THEME_SWATCHES).find((name) => txt.includes(name));
    const colors = matchedKey ? AESTHETIC_THEME_SWATCHES[matchedKey] : ["#FFFDF9", "#5E2724", "#6F7357"];

    const swatchWrap = document.createElement("span");
    swatchWrap.className = "studio-theme-swatches";
    swatchWrap.setAttribute("aria-hidden", "true");
    swatchWrap.innerHTML = colors
      .map((hex) => `<span class="studio-swatch-dot" style="background:${hex};"></span>`)
      .join("");

    btn.appendChild(swatchWrap);
  });

  const fileInput = modalCard.querySelector('input[type="file"]');
  if (fileInput) {
    fileInput.classList.add("studio-file-input-enhanced");
  }

  modalCard.querySelectorAll('input[type="range"]').forEach((slider) => {
    slider.classList.add("studio-range-slider-enhanced");
  });

  const resetBtn = Array.from(modalCard.querySelectorAll("button")).find((b) =>
    /Reset Default/i.test(b.textContent.trim())
  );
  const animCheckbox = modalCard.querySelector('input[type="checkbox"]');

  if (resetBtn) {
    resetBtn.classList.add("studio-reset-outline-btn");

    const footerWrap =
      (animCheckbox && resetBtn.parentElement?.contains(animCheckbox)
        ? resetBtn.parentElement
        : resetBtn.parentElement?.parentElement) || resetBtn.parentElement;

    if (footerWrap && footerWrap !== modalCard) {
      footerWrap.classList.add("studio-footer-layout-enhanced");
    }

    if (!modalCard.querySelector(".studio-done-primary-btn")) {
      const doneBtn = document.createElement("button");
      doneBtn.type = "button";
      doneBtn.className = "studio-done-primary-btn";
      doneBtn.innerHTML = "✓ Done";
      doneBtn.onclick = () => {
        const closeBtn = Array.from(modalCard.querySelectorAll("button")).find((b) =>
          /^[✕×x]$/i.test(b.textContent.trim())
        );
        if (closeBtn) closeBtn.click();
        if (typeof showToast === "function") {
          showToast("🎨 Blog & Circles theme updated!");
        }
      };
      resetBtn.insertAdjacentElement("afterend", doneBtn);
    }
  }
}

/* ==========================================================================
   8. LIVE BOOK LAUNCH & REVIEW CHATTER ENHANCEMENTS
   ========================================================================== */
function ensureLiveChatterStyles() {
  if (document.getElementById("kabanataLiveChatterStyles")) return;
  const style = document.createElement("style");
  style.id = "kabanataLiveChatterStyles";
  style.textContent = `
    @keyframes kabanataLivePulse {
      0%, 100% { transform: scale(1); opacity: 1; box-shadow: 0 0 0 0 rgba(134, 239, 172, 0.75); }
      50% { transform: scale(1.2); opacity: 0.9; box-shadow: 0 0 0 6px rgba(134, 239, 172, 0); }
    }
    @keyframes kabanataPostSpotlight {
      0% { box-shadow: 0 0 0 4px rgba(217, 138, 43, 0.8); }
      100% { box-shadow: 0 0 0 0 rgba(217, 138, 43, 0); }
    }
    .kabanata-live-beacon {
      display: inline-block;
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #86EFAC;
      margin-right: 6px;
      vertical-align: middle;
      animation: kabanataLivePulse 2s infinite;
    }
    .live-chatter-card-interactive {
      cursor: pointer;
      transition: transform 0.16s ease, box-shadow 0.16s ease, border-color 0.16s ease;
      border: 1px solid transparent;
      position: relative;
    }
    .live-chatter-card-interactive:hover {
      transform: translateY(-2px);
      border-color: #C99A45;
      box-shadow: 0 6px 16px rgba(45, 26, 18, 0.16);
    }
    .live-chatter-circle-link {
      font-weight: 700;
      color: #6B2D28;
      border-radius: 4px;
      padding: 1px 4px;
      margin-left: -4px;
      transition: background 0.15s ease;
    }
    .live-chatter-circle-link:hover {
      background: rgba(163, 72, 8, 0.14);
      text-decoration: underline;
    }
    .live-chatter-spoiler-blur {
      filter: blur(4px);
      user-select: none;
      transition: filter 0.2s ease;
    }
    .live-chatter-spoiler-btn {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      margin-top: 5px;
      padding: 2px 9px;
      font-size: 0.72rem;
      font-weight: 600;
      color: #5E2724;
      background: #F3E4CF;
      border: 1px solid #DEC4A1;
      border-radius: 999px;
      cursor: pointer;
    }
    .live-chatter-meta-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-top: 7px;
      padding-top: 5px;
      border-top: 1px dashed #E2D3BE;
      font-size: 0.73rem;
      color: #7A6252;
    }
    .kabanata-post-spotlight-flash {
      animation: kabanataPostSpotlight 1.8s ease-out;
    }
  `;
  document.head.appendChild(style);
}

function jumpToFeedPostByTitle(targetTitle) {
  const normTarget = normalizeBlogKey(targetTitle);
  if (!normTarget) return;

  if (activeCircleFilter) {
    activeCircleFilter = null;
    enhanceBlogFeedCards();
  }

  const matchedCard = getFeedPostCards().find((card) =>
    normalizeBlogKey(card.textContent).includes(normTarget)
  );
  if (!matchedCard) return;

  matchedCard.scrollIntoView({ behavior: "smooth", block: "center" });
  matchedCard.classList.remove("kabanata-post-spotlight-flash");
  void matchedCard.offsetWidth;
  matchedCard.classList.add("kabanata-post-spotlight-flash");
}

function findLiveChatterContainer() {
  const headingEl = Array.from(document.querySelectorAll("h1, h2, h3, h4, strong, span, div")).find(
    (el) =>
      el.children.length <= 2 &&
      /live book launch/i.test(el.textContent) &&
      /review chatter/i.test(el.textContent)
  );
  if (!headingEl) return null;

  let curr = headingEl.parentElement;
  while (curr && curr !== document.body) {
    const circleMatches = curr.textContent.match(/\br\/[A-Za-z0-9_]+/g) || [];
    if (circleMatches.length >= 2 && curr.textContent.length < 1800) {
      return curr;
    }
    curr = curr.parentElement;
  }
  return headingEl.parentElement;
}

function setupLiveChatterEnhancements() {
  const chatterCard = findLiveChatterContainer();
  if (!chatterCard) return;

  ensureLiveChatterStyles();

  const eyebrowEl = Array.from(chatterCard.querySelectorAll("p, span, div")).find(
    (el) =>
      el.children.length === 0 &&
      /people talk about these communities/i.test(el.textContent)
  );
  if (eyebrowEl && !eyebrowEl.querySelector(".kabanata-live-beacon")) {
    const cleanText = eyebrowEl.textContent.replace(/^[•\u2022\s]+/, "").trim();
    eyebrowEl.innerHTML = `<span class="kabanata-live-beacon" aria-hidden="true"></span>${escapeShelfHtml(cleanText)}`;
  }

  let innerCards = Array.from(chatterCard.querySelectorAll("[data-kabanata-chatter-box='true']"));

  if (!innerCards.length) {
    const rLeaves = Array.from(chatterCard.querySelectorAll("*")).filter(
      (el) =>
        el.children.length === 0 &&
        /^\s*r\/[A-Za-z0-9_]+/.test(el.textContent)
    );

    const seenBoxes = new Set();
    rLeaves.forEach((leaf) => {
      let curr = leaf.parentElement;
      while (curr && curr !== chatterCard && curr !== document.body) {
        const rCount = (curr.textContent.match(/\br\/[A-Za-z0-9_]+/g) || []).length;
        if (rCount > 1) break;
        if (
          rCount === 1 &&
          curr.textContent.trim().length > leaf.textContent.trim().length + 6
        ) {
          if (!seenBoxes.has(curr)) {
            seenBoxes.add(curr);
            curr.dataset.kabanataChatterBox = "true";
            innerCards.push(curr);
          }
          break;
        }
        curr = curr.parentElement;
      }
    });
  }

  if (!innerCards.length) return;

  innerCards.forEach((box) => {
    if (!box.dataset.origChatterSaved) {
      const childTexts = Array.from(box.children)
        .map((c) => c.textContent.replace(/\s+/g, " ").trim())
        .filter(Boolean);
      const headerLine = childTexts[0] || box.textContent;
      const cMatch = headerLine.match(/r\/[A-Za-z0-9_]+/);
      const aMatch = headerLine.match(/@[A-Za-z0-9_]+/);
      const titleText =
        childTexts[1] ||
        box.textContent
          .replace(/\s+/g, " ")
          .replace(/r\/[A-Za-z0-9_]+\s*[•\u2022-]?\s*@[A-Za-z0-9_]+/, "")
          .trim();

      box.dataset.origChatterSaved = "true";
      box.dataset.origCircle = cMatch ? cMatch[0] : "r/PinoyMythology";
      box.dataset.origAuthor = aMatch ? aMatch[0] : "@juan_reads";
      box.dataset.origTitle = titleText;
    }
  });

  const enhancements = loadBlogPostEnhancements();
  const feedCards = getFeedPostCards();
  const feedLookup = new Map();

  const liveFeedItems = feedCards
    .map((card) => {
      const text = card.textContent || "";
      const circleMatch = text.match(/r\/[A-Za-z0-9_]+/);
      const authorMatch = text.match(/@[A-Za-z0-9_]+/);
      const upvotesMatch = text.match(/(\d+)\s*Upvotes?/i);
      const repliesMatch = text.match(/(\d+)\s*(?:Repl(?:y|ies)|Comments)/i);

      const titleEl =
        card.querySelector("h1, h2, h3, h4, .post-title, .blog-title") ||
        Array.from(card.querySelectorAll("div, p, span, strong")).find((el) => {
          const t = el.textContent.trim();
          return (
            el.children.length === 0 &&
            t.length >= 12 &&
            t.length <= 140 &&
            !/Posted by/i.test(t) &&
            !/Upvotes/i.test(t) &&
            !/Replies/i.test(t)
          );
        });

      const title = titleEl?.textContent.trim() || "";
      const item = {
        circle: circleMatch ? circleMatch[0] : "r/PinoyMythology",
        author: authorMatch ? authorMatch[0] : "@kabanata_reader",
        title,
        upvotes: upvotesMatch ? upvotesMatch[1] : "12",
        replies: repliesMatch ? repliesMatch[1] : "4"
      };
      if (title) feedLookup.set(normalizeBlogKey(title), item);
      return item;
    })
    .filter((item) => item.title);

  const resolvedItems = innerCards.map((box, idx) => {
    const liveItem = liveFeedItems[idx];
    const fallbackTitle = box.dataset.origTitle || "";
    const matchedLive =
      liveItem || feedLookup.get(normalizeBlogKey(fallbackTitle)) || null;

    const title = matchedLive?.title || fallbackTitle;
    const key = normalizeBlogKey(title);
    const isSpoiler =
      Boolean(enhancements[key]?.isSpoiler) || /\[spoiler\]/i.test(title);

    return {
      circle: matchedLive?.circle || box.dataset.origCircle || "r/PinoyMythology",
      author: matchedLive?.author || box.dataset.origAuthor || "@juan_reads",
      title,
      upvotes: matchedLive?.upvotes || "14",
      replies: matchedLive?.replies || "5",
      isSpoiler
    };
  });

  const renderSig = JSON.stringify({
    resolvedItems,
    revealed: Array.from(revealedSpoilerKeys)
  });
  if (chatterCard.dataset.chatterSignature === renderSig) return;
  chatterCard.dataset.chatterSignature = renderSig;

  innerCards.forEach((box, idx) => {
    const item = resolvedItems[idx];
    if (!item || !item.title) return;

    const postKey = normalizeBlogKey(item.title);
    const isRevealed = revealedSpoilerKeys.has(postKey);
    const blurTitle = item.isSpoiler && !isRevealed;

    box.classList.add("live-chatter-card-interactive");
    box.innerHTML = `
      <div style="font-size:0.84rem;margin-bottom:4px;color:#5E2724;">
        <span class="live-chatter-circle-link" data-chatter-circle="${escapeShelfHtml(item.circle)}">${escapeShelfHtml(item.circle)}</span>
        <span> • <strong>${escapeShelfHtml(item.author)}</strong></span>
      </div>
      <div class="${blurTitle ? "live-chatter-spoiler-blur" : ""}" style="font-size:0.9rem;line-height:1.35;color:#2D1A12;">
        ${escapeShelfHtml(item.title)}
      </div>
      ${
        item.isSpoiler
          ? `<button type="button" class="live-chatter-spoiler-btn" data-chatter-spoiler-key="${escapeShelfHtml(postKey)}">
              ${isRevealed ? "🙈 Hide spoiler" : "🙈 Spoiler — Click to reveal"}
            </button>`
          : ""
      }
      <div class="live-chatter-meta-footer">
        <span>▲ ${escapeShelfHtml(item.upvotes)} • 💬 ${escapeShelfHtml(item.replies)} replies</span>
        <span>Jump to post →</span>
      </div>
    `;

    box.onclick = (e) => {
      const circleTrigger = e.target.closest("[data-chatter-circle]");
      if (circleTrigger) {
        e.stopPropagation();
        toggleReadingCircleFilter(circleTrigger.getAttribute("data-chatter-circle"));
        return;
      }
      const spoilerBtn = e.target.closest("[data-chatter-spoiler-key]");
      if (spoilerBtn) {
        e.stopPropagation();
        const k = spoilerBtn.getAttribute("data-chatter-spoiler-key");
        if (revealedSpoilerKeys.has(k)) revealedSpoilerKeys.delete(k);
        else revealedSpoilerKeys.add(k);
        runAllBlogEnhancements();
        return;
      }
      jumpToFeedPostByTitle(item.title);
    };
  });
}

/* ==========================================================================
   9. LONG-FORM BLOG ESSAYS & MULTI-COMMENT COMMUNITY THREADS
   ========================================================================== */
const SEEDED_FEED_INTERACTIONS_KEY = "kabanata_seeded_feed_interactions_v2";

const ADDITIONAL_KABANATA_POSTS = [
  {
    id: "seed_smaller_circles",
    circle: "r/CrimeCrazies",
    author: "@gus_saenz_ph",
    timeAgo: "7h ago",
    tabCategory: "Long-Form Blogs",
    badgeLabel: "Long-Form Essay",
    readTime: "4 min read",
    rating: "4.9",
    upvotes: 63,
    title: "Re-reading Smaller and Smaller Circles in 2026: Why Payatas Still Haunts",
    excerpt:
      "F.H. Batacan's forensic mystery hits even harder when you pay attention to how Father Gus Saenz and Father Jerome Lucero navigate institutional apathy in Manila. More than two decades after its initial Palanca win, the novel's indictment of selective justice reads less like period crime fiction and more like an enduring mirror of Metro Manila's class divide...",
    fullBody:
      "F.H. Batacan's forensic mystery hits even harder when you pay attention to how Father Gus Saenz and Father Jerome Lucero navigate institutional apathy in Manila. More than two decades after its initial Palanca win, the novel's indictment of selective justice reads less like period crime fiction and more like an enduring mirror of Metro Manila's class divide.\n\n### 1. Forensics Without Institutional Backing\nUnlike Western police procedurals where detectives command endless lab budgets and state authority, Saenz and Lucero operate out of makeshift university workspaces, relying on personal favors, quiet persistence, and moral stubbornness. Every piece of evidence they recover in Payatas has to fight against bureaucratic inertia before it ever reaches a courtroom.\n\n### 2. The Quiet Exhaustion of Bearing Witness\nWhat lingers longest after closing the book is not the identity of the killer, but the emotional toll on Joanna Bonifacio and the two Jesuit priests. Batacan resists tidy catharsis; instead, she shows how exhausting it is to care about forgotten victims when powerful offices prefer silence.\n\n### 3. Why It Remains Essential Filipiniana\nWhether you read the lean 1999 novella or the expanded 2015 Soho Press edition, Smaller and Smaller Circles proves that Philippine noir works best when the city itself—its monsoon floods, traffic bottlenecks, and unequal precincts—is treated as an active character.",
    taggedBook: "Smaller and Smaller Circles",
    replies: [
      {
        author: "@sinta_bookworm",
        timeAgo: "6h ago",
        text: "The 1999 Palanca novella version vs. the expanded Soho Press edition is such a fascinating comparison too—Joanna's journalism chapters add so much texture."
      },
      {
        author: "@juan_reads",
        timeAgo: "5h ago",
        text: "Still the gold standard for Manila noir. That opening scene in the dumpsite stays etched in your head."
      }
    ]
  },
  {
    id: "seed_para_kay_b",
    circle: "r/FilipinianaEssays",
    author: "@irene_and_lucas",
    timeAgo: "9h ago",
    tabCategory: "Community Threads",
    badgeLabel: "Community Thread",
    rating: "4.8",
    upvotes: 48,
    title: "Which of the Five Love Stories in Ricky Lee's Para Kay B Broke You Most?",
    excerpt:
      "Irene, Sandra, Erica, Ester, and Bessie—everyone enters Para Kay B expecting a quirky romance and leaves questioning whether love follows a quota. Drop your ranking and defend your favorite arc in the replies!",
    fullBody:
      "Irene, Sandra, Erica, Ester, and Bessie—everyone enters Para Kay B expecting a quirky romance and leaves questioning whether love follows a quota.\n\nFor me, Bessie's arc in the second half completely reframes Lucas's entire manuscript. Drop your ranking of the five stories below and let's settle this!",
    taggedBook: "Para Kay B",
    replies: [
      {
        author: "@romskii",
        timeAgo: "8h ago",
        text: "Bessie and Ester's chapters stay with you for weeks after closing the book. That meta-twist near the end caught me completely off guard."
      },
      {
        author: "@sinta_bookworm",
        timeAgo: "7h ago",
        isNested: true,
        text: "↳ Seconding Bessie! When you realize how her story ties back to Lucas's writer's block, everything clicks."
      },
      {
        author: "@manila_transit_reads",
        timeAgo: "6h ago",
        text: "Team Irene here—reading her chapters on a rainy bus ride along España was an emotional hazard."
      },
      {
        author: "@tala_archives",
        timeAgo: "4h ago",
        text: "Sandra's story deserves way more love in these rankings! The quiet ache of memory and longing in hers is unmatched."
      },
      {
        author: "@juan_reads",
        timeAgo: "2h ago",
        text: "1. Bessie, 2. Irene, 3. Ester, 4. Sandra, 5. Erica—though honestly all five hit differently depending on what stage of life you're in."
      }
    ]
  },
  {
    id: "seed_trese_komiks",
    circle: "r/PinoyMythology",
    author: "@balete_drive_13",
    timeAgo: "12h ago",
    tabCategory: "Community Threads",
    badgeLabel: "Komiks Thread",
    rating: "4.9",
    upvotes: 79,
    title: "Best Trese Case Files to Recommend to Someone New to Philippine Urban Fantasy?",
    excerpt:
      "A classmate asked where to start with Budjette Tan & Kajo Baldisimo's Trese—do we hand them Book 1: Murder on Balete Drive first, or jump straight to Unreported Murders? Drop your starter picks!",
    fullBody:
      "A classmate asked where to start with Budjette Tan & Kajo Baldisimo's Trese—do we hand them Book 1: Murder on Balete Drive first, or jump straight to Unreported Murders?\n\nI always lend out Book 1 first because the Nuno sa Punso underground network immediately shows how modern Metro Manila and folkloric politics collide. What's your go-to starter case?",
    taggedBook: "",
    replies: [
      {
        author: "@juan_reads",
        timeAgo: "11h ago",
        text: "100% 'Rules of the Race' from Book 1—the street-racing tikbalang sequence on C5 is iconic."
      },
      {
        author: "@tabon_chronicler",
        timeAgo: "10h ago",
        isNested: true,
        text: "↳ That exact issue is what hooked my younger brother! Seeing folkloric creatures reimagined as Manila power brokers is genius."
      },
      {
        author: "@ella_ink_ph",
        timeAgo: "8h ago",
        text: "'A Little Known Fact About the Katipunan' in Book 2 is peak historical urban fantasy—Anton Trese's backstory gives me chills every time."
      },
      {
        author: "@kapre_coffee",
        timeAgo: "5h ago",
        text: "Make sure they read the printed black-and-white komiks before watching the animated series so they get Kajo Baldisimo's ink shadows in full detail!"
      }
    ]
  },
  {
    id: "seed_pinoy_mysteries",
    circle: "r/PinoyMysteries",
    author: "@tala_archives",
    timeAgo: "15h ago",
    tabCategory: "Long-Form Blogs",
    badgeLabel: "Long-Form Essay",
    readTime: "5 min read",
    rating: "4.7",
    upvotes: 39,
    title: "Lost Komiks & Zines of Recto and Cubao Expo: Preserving Indie Print Runs",
    excerpt:
      "Small-press anthologies printed in runs of 100 copies at Komiket and BLTX are some of the sharpest Filipino storytelling of the decade. Without community cataloging and reader-led archiving, entire micro-movements in Manila zine culture risk vanishing once a convention weekend ends...",
    fullBody:
      "Small-press anthologies printed in runs of 100 copies at Komiket and BLTX are some of the sharpest Filipino storytelling of the decade. Without community cataloging and reader-led archiving, entire micro-movements in Manila zine culture risk vanishing once a convention weekend ends.\n\n### 1. The Ephemeral Magic of 100-Copy Print Runs\nWalk past the photocopy shops along Claro M. Recto or the weekend art tables in Cubao Expo and you'll find hand-stapled poetry chapbooks, risograph folklore zines, and experimental horror komiks that never receive an ISBN. Their small print runs make them intimate—you are literally holding paper folded by the writer the night before.\n\n### 2. Why Digital Discovery Matters for Local Zines\nOnce a creator sells out their table stock, new readers rarely have a way to discover who collaborated on an anthology or which recurring characters appeared across issues. Recording creators, release years, and anthology tables turns scattered personal collections into shared literary memory.\n\n### 3. Building a Reader-First Archive\nYou don't need an institutional library to preserve indie Filipiniana: photographing cover colophons, logging creator credits on your digital shelves, and writing long-form reviews ensures these stories outlive a single print run.",
    taggedBook: "Ella Arcangel",
    replies: [
      {
        author: "@ella_ink_ph",
        timeAgo: "12h ago",
        text: "As someone who still treasures stapled BLTX zines from 2018, this essay hit close to home. Colophon logging is so underrated!"
      }
    ]
  },
  {
    id: "seed_mibf_budget",
    circle: "r/MIBFBookClub",
    author: "@juan_reads",
    timeAgo: "1d ago",
    tabCategory: "Monthly Wrap-Ups",
    badgeLabel: "Shelf Haul",
    rating: "4.9",
    upvotes: 57,
    title: "My ₱1,500 University Press Haul: Ateneo, UP Press & Avenida Picks",
    excerpt:
      "Managed to snag four Filipiniana paperbacks under budget by prioritizing university press booths first before hitting the main aisles.",
    fullBody:
      "Managed to snag four Filipiniana paperbacks under budget by prioritizing university press booths first before hitting the main aisles.\n\nTip for fellow student readers: check the backlist tables at UP Press and Ateneo Press early—you can often find poetry collections and translated regional classics for ₱180 to ₱250 each.",
    taggedBook: "Si Janus Sílang at ang Tiyanak ng Tábon",
    replies: [
      {
        author: "@sinta_bookworm",
        timeAgo: "20h ago",
        text: "UP Press backlist tables are undefeated for student budgets!"
      },
      {
        author: "@romskii",
        timeAgo: "18h ago",
        text: "Bringing a sturdy tote bag and hitting the university press wing first is honestly the best book fair strategy."
      }
    ]
  },
  {
    id: "seed_patron_saints",
    circle: "r/FilipinianaEssays",
    author: "@manila_transit_reads",
    timeAgo: "2d ago",
    tabCategory: "Long-Form Blogs",
    badgeLabel: "Long-Form Essay",
    readTime: "4 min read",
    rating: "4.8",
    upvotes: 44,
    title: "Grief, Memory, and Diaspora in Randy Ribay's Patron Saints of Nothing",
    excerpt:
      "Jay Reguero's return to Manila forces him to confront the distance between headlines abroad and the lived realities of cousins back home. Across letters, unsent messages, and humid afternoon jeepney rides, Ribay constructs a deeply honest portrait of diaspora guilt and selective memory...",
    fullBody:
      "Jay Reguero's return to Manila forces him to confront the distance between headlines abroad and the lived realities of cousins back home. Across letters, unsent messages, and humid afternoon jeepney rides, Ribay constructs a deeply honest portrait of diaspora guilt and selective memory.\n\n### 1. The Fragility of Long-Distance Kinship\nBefore his flight to the Philippines, Jay knows his cousin Jun primarily through childhood snapshots and increasingly sparse social media updates. Ribay uses that silence to ask an uncomfortable question: how much of our solidarity with people back home is genuine presence, and how much is convenient nostalgia?\n\n### 2. Refusing Easy Moral Binaries\nEvery relative Jay interviews—from Tito Maning to Tita Ami and Grace—holds a fractured piece of Jun's final years. Rather than offering a single heroic explanation, the novel forces Jay to sit with contradiction, fear, and love existing inside the same household.\n\n### 3. Letters as an Act of Reckoning\nBy structuring the emotional core around Jun's preserved letters, Patron Saints of Nothing reminds us why written testimony matters when official narratives try to erase a life.",
    taggedBook: "Patron Saints of Nothing",
    replies: [
      {
        author: "@tabon_chronicler",
        timeAgo: "1d ago",
        text: "Section 3 about Jun's letters is spot-on—that epistolary thread ties the entire second half together."
      }
    ]
  },
  {
    id: "seed_folklore_debate",
    circle: "r/PinoyMythology",
    author: "@tabon_chronicler",
    timeAgo: "2d ago",
    tabCategory: "Community Threads",
    badgeLabel: "Community Thread",
    rating: "4.9",
    upvotes: 68,
    title: "Unpopular Opinion: Regional Visayan & Mindanaoan Folklore Needs More YA Adaptations",
    excerpt:
      "Luzon engkanto, tikbalang, and manananggal tropes get 90% of the spotlight—what regional epics, diwata, or creatures from Visayas and Mindanao deserve a full novel series next?",
    fullBody:
      "Luzon engkanto, tikbalang, and manananggal tropes get 90% of the spotlight—what regional epics, diwata, or creatures from Visayas and Mindanao deserve a full novel series next?\n\nI would love a full-length fantasy trilogy built around the Hinilawod epic or Maguindanaoan lake spirits. Drop your wishlist below!",
    taggedBook: "Si Janus Sílang at ang Tiyanak ng Tábon",
    replies: [
      {
        author: "@mindanao_ink",
        timeAgo: "1d ago",
        text: "A high-fantasy retelling of the Darangen or Ulahingan epics with proper Maranao and Manobo cultural consultants would be phenomenal."
      },
      {
        author: "@balete_drive_13",
        timeAgo: "1d ago",
        isNested: true,
        text: "↳ Huge yes! Imagine the worldbuilding around Lake Lanao and ancient sea-faring polities."
      },
      {
        author: "@sinta_bookworm",
        timeAgo: "22h ago",
        text: "Also more Bakunawa and Sulad underworld mythology from Panay! There is so much richness beyond standard urban-legend monsters."
      },
      {
        author: "@juan_reads",
        timeAgo: "19h ago",
        text: "Agreed—Janus Silang touched on the Tiyanak of Tabon and Bagobo lore, and it made me hungry for full regional-led series."
      }
    ]
  }
];

function loadSeededFeedInteractions() {
  try {
    const raw = localStorage.getItem(SEEDED_FEED_INTERACTIONS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (_) {
    return {};
  }
}

function saveSeededFeedInteractions(data) {
  try {
    localStorage.setItem(SEEDED_FEED_INTERACTIONS_KEY, JSON.stringify(data));
  } catch (_) {}
}

function isOwnedByCurrentUser(authorHandle) {
  const clean = String(authorHandle || "").trim().toLowerCase();
  if (!clean) return false;
  const user = typeof getKabanataUser === "function" ? getKabanataUser() : null;
  const activeHandle = (user?.handle || "@kabanata_reader").toLowerCase();
  return (
    clean === activeHandle ||
    clean === "@kabanata_reader" ||
    clean === "@romskii"
  );
}

function ensureRichFeedStyles() {
  if (document.getElementById("kabanataRichFeedStyles")) return;
  const style = document.createElement("style");
  style.id = "kabanataRichFeedStyles";
  style.textContent = `
    .kabanata-longform-readtime-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      margin-left: 8px;
      padding: 2px 9px;
      border-radius: 999px;
      font-size: 0.74rem;
      font-weight: 700;
      background: rgba(231, 184, 104, 0.22);
      color: #F7D488;
      border: 1px solid rgba(231, 184, 104, 0.35);
      vertical-align: middle;
    }
    .kabanata-thread-preview-box {
      margin-top: 0.85rem;
      padding: 0.72rem 0.9rem;
      border-radius: 12px;
      background: rgba(255, 253, 249, 0.1);
      border-left: 3px solid #E7B868;
      display: flex;
      flex-direction: column;
      gap: 0.48rem;
    }
    .kabanata-thread-preview-header {
      font-size: 0.74rem;
      font-weight: 700;
      letter-spacing: 0.03em;
      text-transform: uppercase;
      color: #F2C97D;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .kabanata-thread-comment-item {
      font-size: 0.83rem;
      line-height: 1.42;
      color: inherit;
      opacity: 0.95;
      padding: 4px 0;
      border-bottom: 1px dashed rgba(255, 253, 249, 0.14);
    }
    .kabanata-thread-comment-item:last-of-type {
      border-bottom: none;
    }
    .kabanata-thread-comment-item.is-nested {
      margin-left: 1.1rem;
      padding-left: 0.65rem;
      border-left: 2px solid rgba(231, 184, 104, 0.45);
    }
    .kabanata-thread-more-link {
      align-self: flex-start;
      background: none;
      border: none;
      padding: 2px 0 0;
      font-size: 0.78rem;
      font-weight: 700;
      color: #F7D488;
      cursor: pointer;
      text-decoration: underline;
    }
    .kabanata-essay-modal-h3 {
      margin: 1.2rem 0 0.35rem;
      font-family: 'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif !important;
      font-size: 1.02rem;
      font-weight: 700;
      color: #5E2724;
    }
  `;
  document.head.appendChild(style);
}

function bindFeedTabListeners() {
  const tabLabels = [
    "All Feed",
    "Long-Form Blogs",
    "Community Threads",
    "Monthly Wrap-Ups",
    "My Blog Posts"
  ];

  Array.from(document.querySelectorAll("button, a, [role='tab']")).forEach((el) => {
    const txt = el.textContent.replace(/\s+/g, " ").trim();
    const matchedTab = tabLabels.find((lbl) => txt === lbl || txt.endsWith(lbl));
    if (!matchedTab || el.dataset.kabanataTabListenerBound) return;

    el.dataset.kabanataTabListenerBound = "true";
    el.addEventListener("click", () => {
      selectedFeedTabOverride = matchedTab;
      setTimeout(runAllBlogEnhancements, 20);
    });
  });

  Array.from(document.querySelectorAll("button, a")).forEach((el) => {
    const txt = el.textContent.replace(/\s+/g, " ").trim();
    if (el.dataset.kabanataSideNavBound) return;
    if (/^Community Feed$/i.test(txt)) {
      el.dataset.kabanataSideNavBound = "true";
      el.addEventListener("click", () => {
        selectedFeedTabOverride = "All Feed";
        setTimeout(runAllBlogEnhancements, 20);
      });
    } else if (/^My Blog\s*&\s*Shelves$/i.test(txt)) {
      el.dataset.kabanataSideNavBound = "true";
      el.addEventListener("click", () => {
        selectedFeedTabOverride = "My Blog Posts";
        setTimeout(runAllBlogEnhancements, 20);
      });
    }
  });
}

function getActiveFeedTabName() {
  if (selectedFeedTabOverride) return selectedFeedTabOverride;

  const tabLabels = [
    "All Feed",
    "Long-Form Blogs",
    "Community Threads",
    "Monthly Wrap-Ups",
    "My Blog Posts"
  ];
  const buttons = Array.from(document.querySelectorAll("button, a, [role='tab']")).filter((btn) =>
    tabLabels.some((lbl) => {
      const t = btn.textContent.replace(/\s+/g, " ").trim();
      return t === lbl || t.endsWith(lbl);
    })
  );

  for (const btn of buttons) {
    const isActiveClass =
      btn.classList.contains("active") ||
      btn.classList.contains("is-active") ||
      btn.getAttribute("aria-selected") === "true" ||
      btn.getAttribute("aria-pressed") === "true";

    const styleAttr = (btn.getAttribute("style") || "").toLowerCase();
    const bg = window.getComputedStyle(btn).backgroundColor;
    const isHighlightedBg =
      /background\s*:/.test(styleAttr) &&
      !styleAttr.includes("transparent") &&
      !styleAttr.includes("#fffdf9") &&
      !styleAttr.includes("#f3e7d7");

    const rgbMatch = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    const isDarkOrRustAccent =
      rgbMatch &&
      Number(rgbMatch[1]) < 210 &&
      Number(rgbMatch[2]) < 150;

    if (isActiveClass || isHighlightedBg || isDarkOrRustAccent) {
      const matched = tabLabels.find((lbl) => {
        const t = btn.textContent.replace(/\s+/g, " ").trim();
        return t === lbl || t.endsWith(lbl);
      });
      if (matched) return matched;
    }
  }

  const nativeCards = getFeedPostCards().filter((c) => !c.dataset.kabanataSeededPost);
  const visibleNative = nativeCards.filter((c) => c.style.display !== "none");
  if (
    nativeCards.length > 1 &&
    visibleNative.length > 0 &&
    visibleNative.length < nativeCards.length &&
    visibleNative.every((c) => {
      const m = c.textContent.match(/@[A-Za-z0-9_]+/);
      return m && isOwnedByCurrentUser(m[0]);
    })
  ) {
    return "My Blog Posts";
  }

  return "All Feed";
}

function getActiveFeedSearchQuery() {
  const searchInput = document.querySelector(
    'input[placeholder*="Discover your Community" i], input[placeholder*="Book Reviews" i]'
  );
  return (searchInput?.value || "").trim().toLowerCase();
}

function formatRichEssayBodyHtml(rawBody) {
  return String(rawBody || "")
    .split(/\n{2,}/)
    .map((block) => {
      const trimmed = block.trim();
      if (!trimmed) return "";

      if (trimmed.startsWith("### ")) {
        const newlineIdx = trimmed.indexOf("\n");
        if (newlineIdx !== -1) {
          const headingText = trimmed.slice(4, newlineIdx).trim();
          const bodyText = trimmed.slice(newlineIdx + 1).trim();
          return `
            <h3 class="kabanata-essay-modal-h3">${formatInlineRichTextHtml(headingText)}</h3>
            <p style="margin:0 0 0.95rem;font-family:inherit;font-weight:400;">${formatInlineRichTextHtml(bodyText)}</p>
          `;
        }
        return `<h3 class="kabanata-essay-modal-h3">${formatInlineRichTextHtml(trimmed.slice(4))}</h3>`;
      }

      return `<p style="margin:0 0 0.95rem;font-family:inherit;font-weight:400;">${formatInlineRichTextHtml(trimmed)}</p>`;
    })
    .join("");
}

function ensureSeededPostReaderModal() {
  if (document.getElementById("seededPostReaderModalBackdrop")) return;

  const backdrop = document.createElement("div");
  backdrop.id = "seededPostReaderModalBackdrop";
  backdrop.className = "kabanata-modal-backdrop";
  backdrop.setAttribute("aria-hidden", "true");
  backdrop.style.cssText =
    "position:fixed;inset:0;z-index:99999;background:rgba(26,14,9,0.58);backdrop-filter:blur(3px);display:none;align-items:center;justify-content:center;padding:1rem;";
  backdrop.innerHTML = `
    <div
      class="kabanata-modal-card"
      role="dialog"
      aria-modal="true"
      aria-labelledby="seededPostModalTitle"
      style="background:#FFFDF9;color:#2D1A12;border:1px solid #E5D4BE;border-radius:20px;padding:1.6rem;width:100%;max-width:660px;max-height:86vh;overflow-y:auto;box-shadow:0 24px 60px rgba(26,14,9,0.35);position:relative;"
    >
      <div class="profile-modal-header">
        <div>
          <span id="seededPostModalMeta" class="profile-modal-eyebrow">r/PinoyMythology</span>
          <h2 id="seededPostModalTitle" style="margin-top:4px;font-size:1.3rem;line-height:1.3;">Post Title</h2>
        </div>
        <button
          type="button"
          class="profile-modal-close-btn"
          onclick="closeSeededPostReaderModal()"
          aria-label="Close post modal"
        >✕</button>
      </div>

      <div id="seededPostModalBody" style="margin:0.95rem 0 1.2rem;line-height:1.7;color:#3A2318;font-size:0.96rem;font-family:'Plus Jakarta Sans','Inter',system-ui,-apple-system,sans-serif;"></div>

      <div style="border-top:1px solid #E5D4BE;padding-top:0.95rem;">
        <strong id="seededPostThreadHeading" style="display:block;margin-bottom:0.65rem;color:#5E2724;font-size:0.92rem;">💬 Community Replies</strong>
        <div id="seededPostRepliesList" style="display:flex;flex-direction:column;gap:0.55rem;margin-bottom:0.9rem;"></div>

        <form id="seededPostReplyForm" style="display:flex;gap:0.5rem;">
          <input
            type="text"
            id="seededPostReplyInput"
            class="profile-paper-input"
            placeholder="Add to the thread..."
            required
            maxlength="260"
            style="flex:1;"
          />
          <button type="submit" class="circle-create-submit-btn" style="white-space:nowrap;">
            Post Reply
          </button>
        </form>
      </div>
    </div>
  `;

  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeSeededPostReaderModal();
  });

  document.body.appendChild(backdrop);
}

function closeSeededPostReaderModal() {
  const backdrop = document.getElementById("seededPostReaderModalBackdrop");
  if (!backdrop) return;
  backdrop.classList.remove("open");
  backdrop.style.display = "none";
  backdrop.setAttribute("aria-hidden", "true");
}

function openSeededPostReaderModal(post) {
  ensureSeededPostReaderModal();
  const backdrop = document.getElementById("seededPostReaderModalBackdrop");
  if (!backdrop) return;

  const interactions = loadSeededFeedInteractions();
  const saved = interactions[post.id] || {};
  const allReplies = [...post.replies, ...(saved.extraReplies || [])];
  const isThread = post.tabCategory === "Community Threads";

  const readTimeSuffix = post.readTime ? ` • 📖 ${post.readTime}` : "";
  document.getElementById("seededPostModalMeta").textContent =
    `${post.circle} • Posted by ${post.author} • ${post.timeAgo}${readTimeSuffix}`;
  document.getElementById("seededPostModalTitle").textContent = post.title;
  document.getElementById("seededPostModalBody").innerHTML = formatRichEssayBodyHtml(post.fullBody);

  document.getElementById("seededPostThreadHeading").textContent = isThread
    ? `🧵 Thread Discussion (${allReplies.length} comments)`
    : `💬 Reader Responses (${allReplies.length})`;

  const repliesList = document.getElementById("seededPostRepliesList");
  repliesList.innerHTML = allReplies.length
    ? allReplies
        .map(
          (r) => `
          <div style="background:#F7EFE4;border:1px solid #E5D4BE;border-radius:12px;padding:0.65rem 0.85rem;font-size:0.87rem;${
            r.isNested ? "margin-left:1.35rem;border-left:3px solid #A34808;" : ""
          }">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong style="color:#5E2724;">${escapeShelfHtml(r.author)}</strong>
              <span style="font-size:0.75rem;color:#7A6252;">${escapeShelfHtml(r.timeAgo || "Just now")}</span>
            </div>
            <p style="margin:4px 0 0;color:#2D1A12;line-height:1.45;">${escapeShelfHtml(r.text)}</p>
          </div>
        `
        )
        .join("")
    : `<p style="font-size:0.84rem;color:#7A6252;">No replies yet — start the conversation!</p>`;

  const replyForm = document.getElementById("seededPostReplyForm");
  replyForm.onsubmit = (e) => {
    e.preventDefault();
    if (!checkBlogsLogin()) return;

    const inp = document.getElementById("seededPostReplyInput");
    const text = inp?.value.trim();
    if (!text) return;

    const user = typeof getKabanataUser === "function" ? getKabanataUser() : null;
    const handle = user?.handle || "@kabanata_reader";

    const latest = loadSeededFeedInteractions();
    latest[post.id] = latest[post.id] || {};
    latest[post.id].extraReplies = latest[post.id].extraReplies || [];
    latest[post.id].extraReplies.push({ author: handle, timeAgo: "Just now", text });
    saveSeededFeedInteractions(latest);

    inp.value = "";
    openSeededPostReaderModal(post);
    runAllBlogEnhancements();
    sendBlogReplyToBackend(post.id, text, handle);
  };

  backdrop.classList.add("open");
  backdrop.style.display = "flex";
  backdrop.setAttribute("aria-hidden", "false");
}

function applySeededPostMetadataToCard(card, post) {
  const leafNodes = Array.from(card.querySelectorAll("*")).filter(
    (el) => el.children.length === 0
  );

  leafNodes.forEach((el) => {
    const txt = el.textContent.trim();
    if (/^r\/[A-Za-z0-9_]+$/.test(txt)) {
      el.textContent = post.circle;
    } else if (/^@[A-Za-z0-9_]+$/.test(txt)) {
      el.textContent = post.author;
    } else if (/^\d+[hmdw]\s*ago$/i.test(txt)) {
      el.textContent = post.timeAgo;
    } else if (/^(Discussion|Book Review|Essay|Review|Thread|Monthly Wrap-Up)$/i.test(txt)) {
      el.textContent = post.badgeLabel;
    } else if (/^★\s*\d+(\.\d+)?$/.test(txt)) {
      el.textContent = `★ ${post.rating}`;
    } else if (/Posted by/i.test(txt) && txt.includes("•")) {
      el.textContent = `${post.circle} • Posted by ${post.author} • ${post.timeAgo} • ${post.badgeLabel} ★ ${post.rating}`;
    }
  });
}

function renderInlineThreadRepliesPreview(card, post, allReplies) {
  let previewBox = card.querySelector(".kabanata-thread-preview-box");
  if (post.tabCategory !== "Community Threads" || !allReplies.length) {
    if (previewBox) previewBox.remove();
    return;
  }

  const sig = JSON.stringify(allReplies);
  if (previewBox && previewBox.dataset.threadSig === sig) return;

  if (!previewBox) {
    previewBox = document.createElement("div");
    previewBox.className = "kabanata-thread-preview-box";
    const upvoteBtn = Array.from(card.querySelectorAll("button, span, div")).find(
      (el) => el.children.length === 0 && /\bUpvotes\b/i.test(el.textContent)
    );
    const footerRow = upvoteBtn?.parentElement;
    if (footerRow && footerRow !== card) {
      footerRow.insertAdjacentElement("beforebegin", previewBox);
    } else {
      card.appendChild(previewBox);
    }
  }

  previewBox.dataset.threadSig = sig;
  const shownReplies = allReplies.slice(0, 3);
  const remaining = Math.max(0, allReplies.length - shownReplies.length);

  previewBox.innerHTML = `
    <div class="kabanata-thread-preview-header">
      <span>🧵 Active Thread (${allReplies.length} comments)</span>
      <span>Join discussion</span>
    </div>
    ${shownReplies
      .map(
        (r) => `
        <div class="kabanata-thread-comment-item ${r.isNested ? "is-nested" : ""}">
          <strong>${escapeShelfHtml(r.author)}</strong>
          <span style="opacity:0.75;font-size:0.75rem;"> • ${escapeShelfHtml(r.timeAgo || "recently")}</span>:
          <span>${escapeShelfHtml(r.text)}</span>
        </div>
      `
      )
      .join("")}
    <button type="button" class="kabanata-thread-more-link">
      ${
        remaining > 0
          ? `View all ${allReplies.length} comments & reply →`
          : `Reply to this thread →`
      }
    </button>
  `;

  previewBox.querySelector(".kabanata-thread-more-link").onclick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    openSeededPostReaderModal(post);
  };
}

function populateRichCommunityFeed() {
  ensureRichFeedStyles();
  bindFeedTabListeners();

  const existingCards = getFeedPostCards();
  if (!existingCards.length) return;

  const feedContainer = existingCards[0].parentElement;
  if (!feedContainer) return;

  const templateCard =
    existingCards.find(
      (c) =>
        !c.dataset.kabanataSeededPost &&
        !c.querySelector(".kabanata-spoiler-box")
    ) || existingCards.find((c) => !c.dataset.kabanataSeededPost);

  if (!templateCard) return;

  const activeTab = getActiveFeedTabName();
  const searchQuery = getActiveFeedSearchQuery();
  const interactions = loadSeededFeedInteractions();

  ADDITIONAL_KABANATA_POSTS.forEach((post) => {
    let card = feedContainer.querySelector(`[data-kabanata-seeded-post="${post.id}"]`);

    if (!card) {
      card = templateCard.cloneNode(true);
      card.dataset.kabanataSeededPost = post.id;
      card.querySelectorAll(".post-tagged-book-badge").forEach((el) => el.remove());

      card.querySelectorAll("*").forEach((el) => {
        el.classList.remove("spoiler-blurred-excerpt", "is-blurred", "blurred");
        if (el.style && el.style.filter) {
          el.style.filter = "none";
        }
        if (el.style && el.style.opacity) {
          el.style.opacity = "1";
        }
      });

      applySeededPostMetadataToCard(card, post);

      const titleEl =
        card.querySelector("h1, h2, h3, h4, .post-title, .blog-title") ||
        Array.from(card.querySelectorAll("div, p, span, strong")).find((el) => {
          const txt = el.textContent.trim();
          return (
            el.children.length === 0 &&
            txt.length >= 12 &&
            txt.length <= 140 &&
            !/Posted by/i.test(txt) &&
            !/Upvotes/i.test(txt) &&
            !/Replies/i.test(txt)
          );
        });
      if (titleEl) {
        titleEl.textContent = post.title;
        if (post.readTime) {
          const pill = document.createElement("span");
          pill.className = "kabanata-longform-readtime-pill";
          pill.textContent = `📖 ${post.readTime}`;
          titleEl.appendChild(pill);
        }
      }

      const excerptEl = Array.from(card.querySelectorAll("p, div, span")).find((el) => {
        const txt = el.textContent.trim();
        return (
          el !== titleEl &&
          !titleEl?.contains(el) &&
          el.children.length === 0 &&
          txt.length >= 25 &&
          !/Posted by/i.test(txt) &&
          !/Upvotes/i.test(txt) &&
          !/Replies/i.test(txt) &&
          !/^r\//.test(txt)
        );
      });
      if (excerptEl) {
        excerptEl.textContent = post.excerpt;
        excerptEl.style.filter = "none";
        excerptEl.style.opacity = "1";
        excerptEl.style.userSelect = "auto";
        excerptEl.style.lineHeight = "1.58";
      }

      if (post.taggedBook) {
        saveBlogPostEnhancement(post.title, {
          taggedBook: post.taggedBook,
          isSpoiler: false
        });
      }

      feedContainer.appendChild(card);
    }

    const saved = interactions[post.id] || {};
    const isUpvoted = Boolean(saved.upvoted);
    const totalUpvotes = post.upvotes + (isUpvoted ? 1 : 0);
    const allReplies = [...post.replies, ...(saved.extraReplies || [])];
    const totalReplies = allReplies.length;

    renderInlineThreadRepliesPreview(card, post, allReplies);

    const upvoteBtn = Array.from(card.querySelectorAll("button, span, div")).find(
      (el) => el.children.length === 0 && /\bUpvotes\b/i.test(el.textContent)
    );
    if (upvoteBtn) {
      upvoteBtn.textContent = `▲ ${totalUpvotes} Upvotes`;
      upvoteBtn.style.cursor = "pointer";
      upvoteBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!checkBlogsLogin()) return;

        const latest = loadSeededFeedInteractions();
        latest[post.id] = latest[post.id] || {};
        latest[post.id].upvoted = !latest[post.id].upvoted;
        saveSeededFeedInteractions(latest);
        populateRichCommunityFeed();
        setupLiveChatterEnhancements();
        syncActualBlogsSnapshotForHome();
      };
    }

    const replyBtn = Array.from(card.querySelectorAll("button, span, div")).find(
      (el) =>
        el.children.length === 0 &&
        (/\bRepl(?:y|ies)\b/i.test(el.textContent) || /\bRead Full Essay\b/i.test(el.textContent))
    );
    if (replyBtn) {
      replyBtn.textContent =
        post.tabCategory === "Long-Form Blogs"
          ? `📖 Read Full Essay & ${totalReplies} Replies`
          : `💬 ${totalReplies} Comments in Thread`;
      replyBtn.style.cursor = "pointer";
      replyBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        openSeededPostReaderModal(post);
      };
    }

    const matchesTab =
      activeTab === "All Feed"
        ? true
        : activeTab === "My Blog Posts"
        ? isOwnedByCurrentUser(post.author)
        : post.tabCategory.toLowerCase() === activeTab.toLowerCase();

    const matchesSearch =
      !searchQuery ||
      `${post.circle} ${post.author} ${post.title} ${post.excerpt} ${post.taggedBook}`
        .toLowerCase()
        .includes(searchQuery);

    card.dataset.hiddenByTabOrSearch = matchesTab && matchesSearch ? "false" : "true";
    if (!matchesTab || !matchesSearch) {
      card.style.display = "none";
    } else if (!activeCircleFilter) {
      card.style.display = "";
    }
  });
}

/* ==========================================================================
   10. BULLETPROOF PERSISTENT SIDEBARS + NATURAL SCROLLABLE FEED
   ========================================================================== */
function ensurePersistentSidebarStyles() {
  if (document.getElementById("kabanataPersistentSidebarStyles")) return;
  const style = document.createElement("style");
  style.id = "kabanataPersistentSidebarStyles";
  style.textContent = `
    html, body {
      height: auto !important;
      overflow-y: auto !important;
      overflow-x: clip !important;
    }

    [data-kabanata-sticky-inner]::-webkit-scrollbar {
      width: 4px;
    }
    [data-kabanata-sticky-inner]::-webkit-scrollbar-thumb {
      background: rgba(163, 72, 8, 0.28);
      border-radius: 999px;
    }

    @media (max-width: 1024px) {
      [data-kabanata-sticky-inner] {
        position: static !important;
        top: auto !important;
        left: auto !important;
        width: auto !important;
        max-height: none !important;
        overflow: visible !important;
      }
      [data-kabanata-col="left"],
      [data-kabanata-col="right"] {
        min-height: 0 !important;
      }
    }
  `;
  document.head.appendChild(style);
}

function wrapSidebarInnerCards(colEl, sideKey) {
  let inner = colEl.querySelector(`[data-kabanata-sticky-inner="${sideKey}"]`);
  if (inner) return inner;

  inner = document.createElement("div");
  inner.setAttribute("data-kabanata-sticky-inner", sideKey);

  const computed = window.getComputedStyle(colEl);
  inner.style.display = "flex";
  inner.style.flexDirection = "column";
  inner.style.gap =
    computed.rowGap && computed.rowGap !== "normal" ? computed.rowGap : "1.15rem";

  while (colEl.firstChild) {
    inner.appendChild(colEl.firstChild);
  }
  colEl.appendChild(inner);
  return inner;
}

function updatePinnedSidebarsGeometry() {
  const leftCol = document.querySelector('[data-kabanata-col="left"]');
  const rightCol = document.querySelector('[data-kabanata-col="right"]');
  if (!leftCol || !rightCol) return;

  const leftInner = wrapSidebarInnerCards(leftCol, "left");
  const rightInner = wrapSidebarInnerCards(rightCol, "right");

  if (window.innerWidth <= 1024) {
    [leftInner, rightInner].forEach((inner) => {
      inner.style.position = "static";
      inner.style.top = "";
      inner.style.left = "";
      inner.style.width = "";
      inner.style.maxHeight = "";
      inner.style.overflowY = "";
    });
    leftCol.style.minHeight = "";
    rightCol.style.minHeight = "";
    return;
  }

  const navbar = document.querySelector("header, nav");
  const navHeight = navbar ? Math.round(navbar.getBoundingClientRect().height) : 68;
  const baseTop = Math.max(64, navHeight + 16);

  const footer = document.querySelector("footer");
  const footerTop = footer
    ? footer.getBoundingClientRect().top
    : document.documentElement.scrollHeight - window.scrollY;

  [
    { col: leftCol, inner: leftInner },
    { col: rightCol, inner: rightInner }
  ].forEach(({ col, inner }) => {
    const colRect = col.getBoundingClientRect();
    if (colRect.width <= 0) return;

    const maxAllowedHeight = Math.max(260, window.innerHeight - baseTop - 16);
    inner.style.maxHeight = `${maxAllowedHeight}px`;
    inner.style.overflowY = "auto";
    inner.style.overflowX = "visible";

    const innerHeight = Math.min(inner.scrollHeight, maxAllowedHeight);
    col.style.minHeight = `${innerHeight}px`;

    const stopTop = footerTop - innerHeight - 20;
    const resolvedTop = Math.min(baseTop, stopTop);

    inner.style.position = "fixed";
    inner.style.top = `${resolvedTop}px`;
    inner.style.left = `${colRect.left}px`;
    inner.style.width = `${colRect.width}px`;
    inner.style.zIndex = "20";
  });
}

function setupStickySidebarsAndNaturalScroll() {
  const leftAnchor = findReaderProfileCardOnly();
  const centerAnchor =
    getFeedPostCards()[0] ||
    Array.from(document.querySelectorAll("button")).find((b) =>
      /Write Post/i.test(b.textContent)
    );
  const rightAnchor = findReadingCirclesCard();

  if (!leftAnchor || !centerAnchor || !rightAnchor) return;

  let shellEl = leftAnchor.parentElement;
  while (shellEl && shellEl !== document.body) {
    if (shellEl.contains(centerAnchor) && shellEl.contains(rightAnchor)) {
      break;
    }
    shellEl = shellEl.parentElement;
  }
  if (!shellEl || shellEl === document.body) return;

  const findDirectChildColumn = (anchor) => {
    let curr = anchor;
    while (curr && curr.parentElement !== shellEl && curr !== document.body) {
      curr = curr.parentElement;
    }
    return curr && curr.parentElement === shellEl ? curr : null;
  };

  const leftCol = findDirectChildColumn(leftAnchor);
  const centerCol = findDirectChildColumn(centerAnchor);
  const rightCol = findDirectChildColumn(rightAnchor);

  if (!leftCol || !centerCol || !rightCol) return;
  if (leftCol === centerCol || centerCol === rightCol || leftCol === rightCol) return;

  ensurePersistentSidebarStyles();

  document.documentElement.classList.remove("kabanata-persistent-blogs-body");
  document.body.classList.remove("kabanata-persistent-blogs-body");

  shellEl.setAttribute("data-kabanata-blogs-shell", "true");
  leftCol.setAttribute("data-kabanata-col", "left");
  centerCol.setAttribute("data-kabanata-col", "center");
  rightCol.setAttribute("data-kabanata-col", "right");

  centerCol.style.paddingBottom = "3.5rem";

  updatePinnedSidebarsGeometry();
}

/* ==========================================================================
   11. MASTER INITIALIZATION & SAFE OBSERVER
   ========================================================================== */
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeCreateReadingCircleModal();
    closeAddBookshelfModal();
    closeEditReaderProfileModal();
    closeSeededPostReaderModal();
  }
});

function runAllBlogEnhancements() {
  if (isEnhancingBlogsDom) return;
  isEnhancingBlogsDom = true;
  try {
    renderSidebarReaderProfile();
    setupAestheticStudioEnhancements();
    setupLetterboxModalEnhancements();
    setupCreateReadingCircleModal();
    setupDigitalBookshelvesEnhancements();
    setupWritePostEnhancements();
    bindReadingCircleFilters();
    populateRichCommunityFeed();
    enhanceBlogFeedCards();
    formatNativePostReaderModal();
    setupLiveChatterEnhancements();
    syncLiveReaderStats();
    setupStickySidebarsAndNaturalScroll();
    syncActualBlogsSnapshotForHome();
  } finally {
    isEnhancingBlogsDom = false;
  }
}

function initBlogsCohesionFeatures() {
  if (!document.body) return;
  runAllBlogEnhancements();

  let scheduledFrame = null;
  const observer = new MutationObserver(() => {
    if (isEnhancingBlogsDom || scheduledFrame !== null) return;
    scheduledFrame = requestAnimationFrame(() => {
      scheduledFrame = null;
      runAllBlogEnhancements();
    });
  });

  observer.observe(document.body, { childList: true, subtree: true });
}

window.addEventListener("kabanata:user-updated", runAllBlogEnhancements);
window.addEventListener("scroll", updatePinnedSidebarsGeometry, { passive: true });
window.addEventListener("resize", updatePinnedSidebarsGeometry);

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initBlogsCohesionFeatures);
} else {
  initBlogsCohesionFeatures();
}

/* ==========================================================================
   SYNC ACTUAL BLOGS FEED SNAPSHOT FOR HOME PAGE INTERACTIVE READER
   ========================================================================== */
function syncActualBlogsSnapshotForHome() {
  const enhancements = loadBlogPostEnhancements();
  const seededInteractions = loadSeededFeedInteractions();
  const cards = getFeedPostCards();
  if (!cards.length) return;

  const nativePostsByTitle = new Map();
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.toLowerCase().includes("blog")) continue;
      if (k.includes("enhancements") || k.includes("seeded") || k.includes("snapshot") || k.includes("theme")) continue;
      const raw = localStorage.getItem(k);
      if (!raw || (raw[0] !== "[" && raw[0] !== "{")) continue;
      const parsed = JSON.parse(raw);
      const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.posts) ? parsed.posts : [];
      list.forEach((p) => {
        if (p && typeof p === "object" && p.title) {
          nativePostsByTitle.set(normalizeBlogKey(p.title), p);
        }
      });
    }
  } catch (_) {}

  const actualPosts = [];
  const seenTitles = new Set();

  cards.forEach((card, idx) => {
    const titleEl =
      card.querySelector("h1, h2, h3, h4, .post-title, .blog-title") ||
      Array.from(card.querySelectorAll("div, p, span, strong")).find((el) => {
        const txt = el.textContent.trim();
        return (
          el.children.length === 0 &&
          txt.length >= 10 &&
          txt.length <= 140 &&
          !/^r\//i.test(txt) &&
          !/Posted/i.test(txt) &&
          !/Upvotes/i.test(txt) &&
          !/Replies/i.test(txt)
        );
      });

    let title = "";
    if (titleEl) {
      const cloneTitle = titleEl.cloneNode(true);
      cloneTitle.querySelectorAll(".kabanata-longform-readtime-pill").forEach((n) => n.remove());
      title = cloneTitle.textContent.trim();
    }
    if (!title) return;

    const norm = normalizeBlogKey(title);
    if (seenTitles.has(norm)) return;
    seenTitles.add(norm);

    const cardText = card.textContent || "";
    const circleMatch = cardText.match(/r\/[A-Za-z0-9_]+/);
    const authorMatch = cardText.match(/@[A-Za-z0-9_]+/);
    const timeMatch = cardText.match(/\b(\d+[hmdw]\s*ago|Just now)\b/i);
    const upvotesMatch = cardText.match(/(\d+)\s*Upvotes?/i);
    const repliesMatch = cardText.match(/(\d+)\s*(?:Repl(?:y|ies)|Comments)/i);

    const allEls = Array.from(card.querySelectorAll("p, div, span"));
    const titleIdx = titleEl ? allEls.indexOf(titleEl) : -1;
    const excerptEl = allEls.find((el, i) => {
      if (titleIdx !== -1 && i <= titleIdx) return false;
      if (el === titleEl || el.contains(titleEl) || titleEl?.contains(el)) return false;
      if (el.closest("button, .post-tagged-book-badge, .kabanata-thread-preview-box")) return false;
      if (el.querySelector("button, h1, h2, h3, h4")) return false;
      const t = el.textContent.trim();
      return (
        t.length >= 10 &&
        !/^r\//i.test(t) &&
        !/Posted/i.test(t) &&
        !/Upvotes/i.test(t) &&
        !/Replies/i.test(t) &&
        !/Shelved Book:/i.test(t) &&
        !/Spoiler Alert/i.test(t)
      );
    });

    const preview = excerptEl ? excerptEl.textContent.trim() : "";
    const savedMeta = enhancements[norm] || {};
    const seededId = card.dataset.kabanataSeededPost || "";
    const seededObj = ADDITIONAL_KABANATA_POSTS.find((p) => p.id === seededId);
    const nativeObj = nativePostsByTitle.get(norm);

    const fullBody =
      seededObj?.fullBody ||
      nativeObj?.content ||
      nativeObj?.body ||
      nativeObj?.text ||
      preview;

    const baseReplies = seededObj
      ? [...seededObj.replies, ...(seededInteractions[seededId]?.extraReplies || [])]
      : Array.isArray(nativeObj?.replies)
      ? nativeObj.replies
      : [];

    actualPosts.push({
      id: seededId || nativeObj?.id || `actual-blog-${idx}`,
      circle: circleMatch ? circleMatch[0] : "r/PinoyMythology",
      author: authorMatch ? authorMatch[0] : "@kabanata_reader",
      timeAgo: timeMatch ? timeMatch[0] : "Recently",
      title,
      preview: preview.length > 160 ? `${preview.slice(0, 160).trim()}...` : preview,
      fullBody,
      upvotes: upvotesMatch ? Number(upvotesMatch[1]) : 1,
      replies: repliesMatch ? Number(repliesMatch[1]) : baseReplies.length,
      replyItems: baseReplies,
      taggedBook: savedMeta.taggedBook || "",
      isSpoiler: Boolean(savedMeta.isSpoiler) || /\[spoiler\]/i.test(title)
    });
  });

  if (actualPosts.length) {
    try {
      localStorage.setItem("kabanata_live_blogs_snapshot_v1", JSON.stringify(actualPosts));
    } catch (_) {}
  }
}

/* ==========================================================================
   FULL-STACK C# BACKEND SYNC FOR BLOGS & READING CIRCLES (/api/blogs)
   ========================================================================== */
const BLOGS_API_URL =
  typeof API_BASE_URL !== "undefined" ? `${API_BASE_URL}/blogs` : "http://localhost:5109/api/blogs";

async function syncBlogsFromBackend() {
  try {
    const res = await fetch(BLOGS_API_URL);
    if (!res.ok) return;
    const serverPosts = await res.json();
    if (!Array.isArray(serverPosts) || !serverPosts.length) return;

    const enhancements = loadBlogPostEnhancements();
    serverPosts.forEach((p) => {
      const norm = normalizeBlogKey(p.title);
      if (norm && (p.taggedBook || p.isSpoiler)) {
        enhancements[norm] = {
          ...(enhancements[norm] || {}),
          ...(p.taggedBook ? { taggedBook: p.taggedBook } : {}),
          ...(p.isSpoiler ? { isSpoiler: true } : {})
        };
      }
    });
    localStorage.setItem("kabanata_blog_post_enhancements_v1", JSON.stringify(enhancements));

    const formattedSnapshot = serverPosts.map((p) => ({
      id: p.id,
      circle: p.circle || "r/PinoyMythology",
      author: p.author || "@kabanata_reader",
      timeAgo: p.timeAgo || "Recently",
      title: p.title,
      preview: p.body && p.body.length > 160 ? `${p.body.slice(0, 160).trim()}...` : p.body || "",
      fullBody: p.body || "",
      upvotes: Number(p.upvotes) || 1,
      replies: Array.isArray(p.replies) ? p.replies.length : 0,
      replyItems: Array.isArray(p.replies) ? p.replies : [],
      taggedBook: p.taggedBook || "",
      isSpoiler: Boolean(p.isSpoiler)
    }));

    localStorage.setItem("kabanata_live_blogs_snapshot_v1", JSON.stringify(formattedSnapshot));
    if (typeof runAllBlogEnhancements === "function") runAllBlogEnhancements();
  } catch (_) {
    // Backend offline — seamlessly falls back to localStorage
  }
}

async function sendNewBlogPostToBackend(payload) {
  try {
    const res = await fetch(BLOGS_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (res.ok) await syncBlogsFromBackend();
  } catch (_) {}
}

async function sendBlogReplyToBackend(postId, text, author) {
  if (!postId || !text) return;
  try {
    const res = await fetch(`${BLOGS_API_URL}/${encodeURIComponent(postId)}/replies`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, author })
    });
    if (res.ok) await syncBlogsFromBackend();
  } catch (_) {}
}

if (!window.__kabanataBackendBlogHooksBound) {
  window.__kabanataBackendBlogHooksBound = true;

  const IGNORED_BACKEND_FORM_IDS = new Set([
    "editReaderProfileForm",
    "createReadingCircleForm",
    "addBookshelfModalForm",
    "seededPostReplyForm"
  ]);

  document.addEventListener("submit", (e) => {
    const form = e.target;
    if (!(form instanceof HTMLFormElement)) return;
    if (IGNORED_BACKEND_FORM_IDS.has(form.id)) return;

    const letterboxRoot = findLetterboxModalRoot();
    if (letterboxRoot && letterboxRoot.contains(form)) return;

    const titleInput = form.querySelector('input[type="text"]');
    const bodyInput = form.querySelector("textarea");
    const circleSelect = form.querySelector("select");
    const user = typeof getKabanataUser === "function" ? getKabanataUser() : null;

    // 1. New Blog Post Form (has both title input and body textarea)
    if (titleInput && bodyInput && titleInput.value.trim() && bodyInput.value.trim()) {
      const title = titleInput.value.trim();
      const body = bodyInput.value.trim();
      const norm = normalizeBlogKey(title);
      const enhancements = loadBlogPostEnhancements();
      const meta = enhancements[norm] || {};

      sendNewBlogPostToBackend({
        title,
        body,
        circle: circleSelect ? circleSelect.value : "r/PinoyMythology",
        author: user?.handle || "@kabanata_reader",
        category: "Community Post",
        taggedBook: meta.taggedBook || "",
        isSpoiler: Boolean(meta.isSpoiler) || /\[spoiler\]/i.test(title)
      });
      return;
    }

    // 2. Reply Form inside a Post Reader Modal
    const modal = form.closest('[role="dialog"], [class*="modal" i], [id*="modal" i]');
    if (modal && modal.id !== "seededPostReaderModalBackdrop") {
      const replyField = form.querySelector("input[type='text'], textarea");
      const replyText = replyField?.value.trim();
      if (!replyText) return;

      const modalTitleEl = modal.querySelector("h1, h2, h3");
      const modalTitle = modalTitleEl?.textContent.trim() || "";
      let snapshot = [];
      try {
        snapshot = JSON.parse(localStorage.getItem("kabanata_live_blogs_snapshot_v1") || "[]");
      } catch (_) {}
      const matched = snapshot.find((p) => normalizeBlogKey(p.title) === normalizeBlogKey(modalTitle));

      if (matched?.id) {
        sendBlogReplyToBackend(matched.id, replyText, user?.handle || "@kabanata_reader");
      }
    }
  });

  document.addEventListener("DOMContentLoaded", syncBlogsFromBackend);
}
