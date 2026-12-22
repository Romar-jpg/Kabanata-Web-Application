/* ==================== UNIFIED BLOGS, CIRCLES & THEME STUDIO MODULE ==================== */
(function () {
  const BLOGS_KEY = "kabanata_blogs_v1";
  const THEME_KEY = "kabanata_blog_theme_v1";

  const DEFAULT_POSTS = [
    {
      id: "post-1", circle: "r/PinoyMythology", author: "@juan_reads", isMine: false,
      type: "Discussion", title: "[SPOILER] Ella Arcangel & Janus Sílang Lore Connections",
      bookRef: "Ella Arcangel: Lupa at Dugo", rating: 4.9, spoiler: true, timeAgo: "2h ago", upvotes: 34,
      body: "Anyone else notice how modern Pinoy urban fantasy blends Visayan and Tagalog folklore creatures in Metro Manila settings?",
      replies: [{ handle: "@romskii", text: "Yes! Barangay Masikap and Balete Drive both feel like living characters." }]
    },
    {
      id: "post-2", circle: "r/MIBFBookClub", author: "@sinta_bookworm", isMine: false,
      type: "Reading Wrap-Up", title: "September Reading Wrap-Up: Top Indie Komiks & Non-Fiction Hauls!",
      bookRef: "A View from the Ground", rating: 4.8, spoiler: false, timeAgo: "5h ago", upvotes: 41,
      body: "Just finished Atom Araullo's A View from the Ground and Bob Ong's Mama Susan. Drop your TBR lists below!",
      replies: []
    },
    {
      id: "post-3", circle: "r/FilipinianaEssays", author: "@romskii", isMine: true,
      type: "Blog Essay", title: "Why Dekada '70 Still Hits Differently for Gen-Z Student Readers",
      bookRef: "Dekada '70", rating: 5.0, spoiler: false, timeAgo: "1d ago", upvotes: 52,
      body: "Reading Lualhati Bautista's Dekada '70 between commute rides from Bulacan to Manila reminded me how personal political awakening actually is.",
      replies: [{ handle: "@sinta_reads", text: "Beautifully written essay! Sharing this with our campus book club." }]
    }
  ];

  const DEFAULT_CIRCLES = [
    { name: "r/PinoyMythology", members: "1.4k readers", joined: true },
    { name: "r/MIBFBookClub", members: "980 readers", joined: true },
    { name: "r/PinoyMysteries", members: "640 readers", joined: true },
    { name: "r/CrimeCrazies", members: "510 readers", joined: false },
    { name: "r/FilipinianaEssays", members: "730 readers", joined: true }
  ];

  const DEFAULT_LETTERS = [
    { from: "@sinta_bookworm", date: "Dec 6, 2026", bookRec: "The Mythology Class", message: "Saw your Dekada '70 essay—would love to swap my copy of The Mythology Class next meetup!", unread: true },
    { from: "@juan_reads", date: "Dec 4, 2026", bookRec: "Si Janus Sílang", message: "Welcome to r/PinoyMythology! Let me know if you want our spoiler-free reading schedule.", unread: true }
  ];

  const DEFAULT_SHELVES = {
    reading: [{ title: "Si Janus Sílang at ang Tiyanak ng Tábon", author: "Edgar Calabia Samar" }],
    tbr: [{ title: "Ella Arcangel: Lupa at Dugo", author: "Julius Villanueva" }],
    finished: [{ title: "Dekada '70", author: "Lualhati Bautista" }],
    dnf: [{ title: "Untitled Foreign Thriller", author: "Sample Entry" }]
  };

  let state = { posts: DEFAULT_POSTS, circles: DEFAULT_CIRCLES, letters: DEFAULT_LETTERS, shelves: DEFAULT_SHELVES };
  try {
    const saved = JSON.parse(localStorage.getItem(BLOGS_KEY) || "null");
    if (saved && Array.isArray(saved.posts)) state = saved;
  } catch (_) {}

  let theme = { preset: "classic", bgImage: "", tintOpacity: 84, bgBlur: 0, particles: true };
  try {
    const savedTheme = JSON.parse(localStorage.getItem(THEME_KEY) || "null");
    if (savedTheme) theme = { ...theme, ...savedTheme };
  } catch (_) {}

  let activeType = "All";
  let activeCircle = null;
  let activeShelf = "reading";
  let activeReaderPostId = null;
  const revealedSpoilers = new Set();

  function saveState() {
    try { localStorage.setItem(BLOGS_KEY, JSON.stringify(state)); } catch (_) {}
  }

  function saveTheme() {
    try { localStorage.setItem(THEME_KEY, JSON.stringify(theme)); } catch (_) {}
  }

  function esc(str) {
    return String(str ?? "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  window.setBlogFeedFilter = function (type, resetCircle = false) {
    activeType = type;
    if (resetCircle) activeCircle = null;
    document.querySelectorAll(".feed-filter-pill").forEach(b => b.classList.toggle("active", b.dataset.type === activeType));
    document.getElementById("btnModeCommunity")?.classList.toggle("active", activeType !== "My Blog");
    document.getElementById("btnModePersonal")?.classList.toggle("active", activeType === "My Blog");
    renderCircles();
    renderFeed();
  };

  window.openBlogsWithCircle = function (circleName) {
    activeCircle = circleName;
    activeType = "All";
    renderCircles();
    renderFeed();
  };

  window.clearBlogCircleFilter = function () {
    activeCircle = null;
    renderCircles();
    renderFeed();
  };

  window.toggleBlogComposer = function () {
    document.getElementById("blogComposerCard")?.classList.toggle("hidden");
  };

  window.submitBlogPost = function (e) {
    e.preventDefault();
    const type = document.getElementById("postTypeSelect").value;
    const circle = document.getElementById("postCircleSelect").value;
    const rating = Number(document.getElementById("postRatingSelect").value);
    const title = document.getElementById("postTitleInput").value.trim();
    const bookRef = document.getElementById("postBookTagInput").value.trim();
    const spoiler = document.getElementById("postSpoilerCheckbox").checked;
    const body = document.getElementById("postBodyTextarea").value.trim();
    if (!title || !body) return;

    state.posts.unshift({
      id: `post-${Date.now()}`, circle, author: "@romskii", isMine: true, type,
      title: spoiler && !title.startsWith("[SPOILER]") ? `[SPOILER] ${title}` : title,
      bookRef, rating, spoiler, timeAgo: "Just now", upvotes: 1, body, replies: []
    });
    saveState();
    e.target.reset();
    document.getElementById("blogComposerCard").classList.add("hidden");
    renderFeed();
    renderChatter();
    window.showToast(`Published to ${circle} & Your Blog!`);
  };

  window.renderBlogsFeed = function () {
    const container = document.getElementById("blogsFeedList");
    if (!container) return;
    const banner = document.getElementById("activeCircleBanner");
    if (banner) {
      banner.classList.toggle("hidden", !activeCircle);
      if (activeCircle) document.getElementById("activeCircleTitle").textContent = activeCircle;
    }

    const q = (document.getElementById("blogSearchInput")?.value || "").toLowerCase().trim();
    const items = state.posts.filter(p => {
      if (activeCircle && p.circle !== activeCircle) return false;
      if (activeType === "My Blog" && !p.isMine) return false;
      if (activeType !== "All" && activeType !== "My Blog" && p.type !== activeType) return false;
      if (q && !`${p.title} ${p.body} ${p.circle} ${p.author}`.toLowerCase().includes(q)) return false;
      return true;
    });

    container.innerHTML = items.length ? items.map(p => {
      const hidden = p.spoiler && !revealedSpoilers.has(p.id);
      return `
        <article class="unified-post-card">
          <div class="post-card-meta">
            <span class="circle-link-pill" onclick="openBlogsWithCircle('${esc(p.circle)}')">${esc(p.circle)}</span>
            <span>• Posted by <strong>${esc(p.author)}</strong> • ${esc(p.timeAgo)} • ${esc(p.type)}</span>
            ${p.rating > 0 ? `<span style="color:#F7E58B; font-weight:700;">★ ${p.rating.toFixed(1)}</span>` : ""}
          </div>
          <h3 class="post-card-title" onclick="openBlogReaderModal('${p.id}')">${esc(p.title)}</h3>
          <p class="post-card-excerpt ${hidden ? "spoiler-blurred" : ""}" onclick="revealSpoiler('${p.id}')">${esc(p.body)}</p>
          <div class="post-card-actions">
            <button type="button" class="feed-action-btn" onclick="upvotePost('${p.id}')">▲ ${p.upvotes} Upvotes</button>
            <button type="button" class="feed-action-btn" onclick="openBlogReaderModal('${p.id}')">💬 ${(p.replies || []).length} Replies &amp; Full Post</button>
          </div>
        </article>`;
    }).join("") : `<div class="unified-post-card"><p>No posts match this filter yet.</p></div>`;
  };
  const renderFeed = window.renderBlogsFeed;

  window.revealSpoiler = function (id) { revealedSpoilers.add(id); renderFeed(); };
  window.upvotePost = function (id) {
    const p = state.posts.find(x => x.id === id);
    if (p) { p.upvotes += 1; saveState(); renderFeed(); }
  };

  function renderCircles() {
    const el = document.getElementById("readingCirclesList");
    if (!el) return;
    el.innerHTML = state.circles.map((c, i) => `
      <li class="reading-circle-item ${activeCircle === c.name ? "active" : ""}" onclick="openBlogsWithCircle('${esc(c.name)}')">
        <div><strong>${esc(c.name)}</strong><br><small>${esc(c.members)}</small></div>
        <button type="button" class="circle-join-btn ${c.joined ? "joined" : ""}" onclick="event.stopPropagation(); toggleCircle(${i})">${c.joined ? "✓ Joined" : "+ Join"}</button>
      </li>`).join("");
  }

  window.toggleCircle = function (i) {
    state.circles[i].joined = !state.circles[i].joined;
    saveState();
    renderCircles();
  };

  window.promptNewReadingCircle = function () {
    const name = window.prompt("New Reading Circle (e.g., r/KomiksAlley):");
    if (!name || !name.trim()) return;
    const clean = name.trim().startsWith("r/") ? name.trim() : `r/${name.trim().replace(/\s+/g, "")}`;
    state.circles.unshift({ name: clean, members: "1 reader", joined: true });
    saveState();
    renderCircles();
  };

  function renderChatter() {
    const el = document.getElementById("liveChatterFeed");
    if (!el) return;
    el.innerHTML = state.posts.slice(0, 3).map(p => `
      <div class="chatter-snippet" onclick="openBlogReaderModal('${p.id}')">
        <strong style="color:#5E2724;">${esc(p.circle)} • ${esc(p.author)}</strong><br>
        <span>${esc(p.title)}</span>
      </div>`).join("");
  }

  window.switchBlogShelf = function (key, btn) {
    activeShelf = key;
    document.querySelectorAll(".shelf-pill").forEach(b => b.classList.remove("active"));
    if (btn) btn.classList.add("active");
    renderShelf();
  };

  function renderShelf() {
    const el = document.getElementById("blogShelfList");
    if (!el) return;
    const list = state.shelves[activeShelf] || [];
    el.innerHTML = list.length ? list.map(b => `<li class="mini-shelf-item"><div><strong>${esc(b.title)}</strong><br><span>${esc(b.author)}</span></div></li>`).join("") : `<li class="mini-shelf-item"><span>No books here yet.</span></li>`;
  }

  window.openAddShelfBookPrompt = function () {
    const title = window.prompt("Book title:");
    if (!title || !title.trim()) return;
    const author = window.prompt("Author:") || "Filipino Author";
    state.shelves[activeShelf].unshift({ title: title.trim(), author: author.trim() });
    saveState();
    renderShelf();
  };

  window.openPenPalModal = function () {
    state.letters.forEach(l => l.unread = false);
    saveState();
    const badge = document.getElementById("penPalUnreadBadge");
    if (badge) badge.textContent = "All Caught Up";
    document.getElementById("penPalLettersList").innerHTML = state.letters.map(l => `
      <div style="background:#FAF2E6; border-left:4px solid #5E2724; padding:0.75rem; border-radius:10px;">
        <strong>From ${esc(l.from)}</strong> <small>(${esc(l.date)})</small>
        <p style="margin:0.35rem 0 0; font-size:0.84rem;">${esc(l.message)}</p>
      </div>`).join("");
    document.getElementById("penPalModalBackdrop")?.classList.add("open");
  };

  window.sendPenPalLetter = function (e) {
    e.preventDefault();
    const to = document.getElementById("penPalRecipientInput").value.trim();
    const bookRec = document.getElementById("penPalBookRecInput").value.trim();
    const message = document.getElementById("penPalMessageInput").value.trim();
    state.letters.unshift({ from: `@romskii → ${to}`, date: "Just now", bookRec, message, unread: false });
    saveState();
    e.target.reset();
    window.openPenPalModal();
    window.showToast("✉️ Airmail letter sent!");
  };

  window.openBlogReaderModal = function (id) {
    const p = state.posts.find(x => x.id === id);
    if (!p) return;
    activeReaderPostId = id;
    revealedSpoilers.add(id);
    document.getElementById("readerPostMeta").textContent = `${p.circle} • ${p.type} • ${p.author}`;
    document.getElementById("readerPostTitle").textContent = p.title;
    document.getElementById("readerPostBody").textContent = p.body;
    document.getElementById("readerRepliesCount").textContent = (p.replies || []).length;
    document.getElementById("readerRepliesList").innerHTML = (p.replies || []).map(r => `<div class="reader-note-item"><strong>${esc(r.handle)}</strong>: ${esc(r.text)}</div>`).join("");
    document.getElementById("blogReaderModalBackdrop")?.classList.add("open");
    renderFeed();
  };

  window.submitNestedReply = function (e) {
    e.preventDefault();
    const p = state.posts.find(x => x.id === activeReaderPostId);
    const txt = document.getElementById("nestedReplyInput").value.trim();
    if (!p || !txt) return;
    p.replies.push({ handle: "@romskii", text: txt });
    saveState();
    document.getElementById("nestedReplyInput").value = "";
    window.openBlogReaderModal(p.id);
  };

  /* Theme Studio */
  function applyTheme() {
    const root = document.getElementById("view-blogs");
    if (!root) return;
    root.setAttribute("data-blog-theme", theme.preset);
    const wp = document.getElementById("blogsBgWallpaper");
    const tint = document.getElementById("blogsBgTint");
    const layer = document.getElementById("blogsAmbientLayer");
    if (wp) {
      wp.style.backgroundImage = theme.bgImage ? `url("${theme.bgImage}")` : "none";
      wp.style.filter = `blur(${theme.bgBlur}px)`;
    }
    if (tint) {
      const rgb = theme.preset === "komiket" ? "20, 20, 22" : "250, 242, 230";
      tint.style.background = theme.bgImage ? `rgba(${rgb}, ${theme.tintOpacity / 100})` : "transparent";
    }
    document.querySelectorAll(".preset-choice-card").forEach(c => c.classList.toggle("active", c.dataset.preset === theme.preset));
    if (layer) {
      layer.innerHTML = "";
      if (theme.particles) {
        for (let i = 0; i < 18; i++) {
          const el = document.createElement("span");
          el.className = theme.preset === "kapihan" ? "ambient-rain" : "ambient-mote";
          el.style.left = `${Math.random() * 100}%`;
          el.style.width = theme.preset === "kapihan" ? "2px" : `${6 + Math.random() * 8}px`;
          el.style.height = theme.preset === "kapihan" ? "22px" : el.style.width;
          el.style.animationDuration = `${(theme.preset === "kapihan" ? 1.2 : 8) + Math.random() * 6}s`;
          el.style.animationDelay = `${-Math.random() * 8}s`;
          layer.appendChild(el);
        }
      }
    }
  }

  window.openThemeStudioModal = function () { document.getElementById("themeStudioModalBackdrop")?.classList.add("open"); };
  window.selectBlogPreset = function (preset) { theme.preset = preset; saveTheme(); applyTheme(); };
  window.applyWallpaperFromUrl = function () {
    const url = document.getElementById("wallpaperUrlInput")?.value.trim();
    if (!url) return;
    theme.bgImage = url;
    saveTheme();
    applyTheme();
  };
  window.handleWallpaperUpload = function (e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 1280 / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        theme.bgImage = canvas.toDataURL("image/jpeg", 0.78);
        saveTheme();
        applyTheme();
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };
  window.updateBackdropSliders = function () {
    theme.tintOpacity = Number(document.getElementById("tintOpacityRange").value);
    theme.bgBlur = Number(document.getElementById("bgBlurRange").value);
    document.getElementById("tintOpacityLabel").textContent = `${theme.tintOpacity}%`;
    document.getElementById("bgBlurLabel").textContent = `${theme.bgBlur}px`;
    saveTheme();
    applyTheme();
  };
  window.toggleAmbientParticles = function (enabled) { theme.particles = enabled; saveTheme(); applyTheme(); };
  window.resetBlogThemeToDefault = function () {
    theme = { preset: "classic", bgImage: "", tintOpacity: 84, bgBlur: 0, particles: true };
    saveTheme();
    applyTheme();
  };
  window.closeEventModal = function (id) { document.getElementById(id)?.classList.remove("open"); };
  window.handleEventBackdropClick = function (e, id) { if (e.target && e.target.id === id) window.closeEventModal(id); };

  // Boot on load + parse ?view=my-blog or ?circle=...
  const params = new URLSearchParams(window.location.search);
  if (params.get("view") === "my-blog") activeType = "My Blog";
  if (params.get("circle")) activeCircle = params.get("circle");

  applyTheme();
  renderShelf();
  renderCircles();
  renderChatter();
  window.setBlogFeedFilter(activeType, false);
})();
