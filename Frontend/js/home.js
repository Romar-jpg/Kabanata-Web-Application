/* ==========================================================================
   KABANATA HOME TAB SCRIPT (Frontend/js/home.js)
   Covers: Trending Marquee, Pinoy Lit Showcase, Trivia, Release Countdowns,
           & Interactive Live Reading Community Full-Post Reader
   ========================================================================== */

const KABANATA_BLOGS_ENDPOINT =
  typeof API_BASE_URL !== "undefined"
    ? `${API_BASE_URL}/blogs`
    : "http://localhost:5109/api/blogs";

/* ==================== 1. TRENDING MARQUEE ==================== */
function renderTrendingMarquee() {
  const track = document.getElementById("trendingTrack");
  if (!track || typeof trendingBooksData === "undefined") return;

  const buildGroupHTML = (isDuplicate) => {
    return `<ul class="group" ${isDuplicate ? 'aria-hidden="true"' : ""}>` +
      trendingBooksData.map(b => `
        <li class="card-item">
          <a href="#book-${b.id}" class="card-link" ${isDuplicate ? 'tabindex="-1"' : ""}
             onmouseenter="showBookPopover(event, '${b.id}')"
             onmouseleave="scheduleHidePopover()"
             onclick="openBookModal('${b.id}'); return false;">
            <div class="cover-frame" style="background: ${b.fallbackBg};">
              ${b.image ? `<img src="${b.image}" alt="${b.title} book cover" class="card-image" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">` : ""}
              <div class="cover-fallback" style="display: ${b.image ? "none" : "flex"};">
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

/* ==================== 2. PINOY LIT SHOWCASE ==================== */
function filterShowcase(category, btnEl) {
  const row = document.getElementById("showcaseRow");
  if (!row || typeof pinoyLitShowcaseData === "undefined") return;

  if (btnEl) {
    document.querySelectorAll(".pub-pill").forEach(p => p.classList.remove("active"));
    btnEl.classList.add("active");
  }

  const filtered = category === "All"
    ? pinoyLitShowcaseData
    : pinoyLitShowcaseData.filter(b => (b.themeCategory || b.trope) === category);

  row.innerHTML = filtered.map(book => `
    <div class="showcase-card"
         onmouseenter="showBookPopover(event, '${book.id}')"
         onmouseleave="scheduleHidePopover()"
         onclick="openBookModal('${book.id}')">
      <div class="showcase-cover-wrap">
        <span class="showcase-badge">${book.badge || "FEATURED"}</span>
        <img src="${book.image}" alt="${book.title}"
             onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
        <div class="showcase-fallback" style="display:none; background:${book.fallbackBg};">
          <span>${book.title}</span>
        </div>
      </div>
      <div class="showcase-meta">
        <span class="showcase-theme-tag">${book.themeCategory || book.trope}</span>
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

/* ==================== 3. LIT TRIVIA & RELEASE COUNTDOWNS ==================== */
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

/* ==========================================================================
   4. LIVE READING COMMUNITY & INTERACTIVE FULL-POST READER ON HOME PAGE
   ========================================================================== */
const LIVE_BLOGS_SNAPSHOT_KEY = "kabanata_live_blogs_snapshot_v1";
const HOME_POST_INTERACTIONS_KEY = "kabanata_home_post_interactions_v1";
const revealedHomeSpoilers = new Set();

function escapeHomeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatHomeInlineRichText(rawText) {
  return escapeHomeHtml(rawText)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/__(.+?)__/g, "<u>$1</u>")
    .replace(/(^|[^*])\*([^*]+?)\*(?!\*)/g, "$1<em>$2</em>");
}

function formatHomeFullBodyHtml(rawBody) {
  return String(rawBody || "")
    .split(/\n{2,}/)
    .map((block) => {
      const trimmed = block.trim();
      if (!trimmed) return "";
      if (trimmed.startsWith("### ")) {
        const nl = trimmed.indexOf("\n");
        if (nl !== -1) {
          return `
            <h3 style="margin:1.1rem 0 0.35rem;font-size:1.02rem;font-weight:700;color:#5E2724;font-family:'Plus Jakarta Sans','Inter',sans-serif;">
              ${formatHomeInlineRichText(trimmed.slice(4, nl))}
            </h3>
            <p style="margin:0 0 0.9rem;line-height:1.68;">${formatHomeInlineRichText(trimmed.slice(nl + 1))}</p>
          `;
        }
        return `<h3 style="margin:1.1rem 0 0.35rem;font-size:1.02rem;font-weight:700;color:#5E2724;">${formatHomeInlineRichText(trimmed.slice(4))}</h3>`;
      }
      return `<p style="margin:0 0 0.9rem;line-height:1.68;">${formatHomeInlineRichText(trimmed).replace(/\n/g, "<br>")}</p>`;
    })
    .join("");
}

function loadHomePostInteractions() {
  try {
    return JSON.parse(localStorage.getItem(HOME_POST_INTERACTIONS_KEY) || "{}");
  } catch (_) {
    return {};
  }
}

function saveHomePostInteractions(data) {
  try {
    localStorage.setItem(HOME_POST_INTERACTIONS_KEY, JSON.stringify(data));
  } catch (_) {}
}

function getActualBlogPostsSnapshot() {
  try {
    const raw = localStorage.getItem(LIVE_BLOGS_SNAPSHOT_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch (_) {}
  return [];
}

async function hydrateSnapshotFromBlogsPageIfNeeded() {
  try {
    const res = await fetch(KABANATA_BLOGS_ENDPOINT, {
      credentials: "include"
    });
    if (res.ok) {
      const serverPosts = await res.json();
      if (Array.isArray(serverPosts) && serverPosts.length > 0) {
        const mapped = serverPosts.map((p) => ({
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
        localStorage.setItem(LIVE_BLOGS_SNAPSHOT_KEY, JSON.stringify(mapped));
        return mapped;
      }
    }
  } catch (err) {
    console.warn("Could not reach /api/blogs yet, using local fallback:", err);
  }

  const existing = getActualBlogPostsSnapshot();
  if (existing.length > 0) return existing;

  return [
    {
      id: "seed-ella-janus",
      circle: "r/PinoyMythology",
      author: "@juan_reads",
      timeAgo: "2h ago",
      title: "[SPOILER] Ella Arcangel & Janus Sílang Lore Connections",
      preview:
        "Anyone else notice how modern Pinoy urban fantasy blends Visayan and Tagalog folklore creatures in Metro Manila settings?",
      fullBody:
        "Anyone else notice how modern Pinoy urban fantasy blends Visayan and Tagalog folklore creatures in Metro Manila settings?\n\nBetween Ella Arcangel's mambabarang roots in Barangay Masikap and Janus Sílang's encounters with the Tiyanak ng Tábon and Bagobo lore, both series treat Philippine mythology not as museum relics, but as living forces woven into modern jeepney routes, online gaming cafes, and city barangays.",
      upvotes: 34,
      replies: 1,
      replyItems: [
        {
          author: "@sinta_bookworm",
          timeAgo: "1h ago",
          text: "Yes! Both Julius Villanueva and Edgar Calabia Samar make Metro Manila feel genuinely enchanted and eerie."
        }
      ],
      taggedBook: "Ella Arcangel: Lupa at Dugo",
      isSpoiler: true
    },
    {
      id: "seed-sept-wrapup",
      circle: "r/MIBFBookClub",
      author: "@sinta_bookworm",
      timeAgo: "5h ago",
      title: "September Reading Wrap-Up: Top Indie Komiks & Non-Fiction Hauls!",
      preview:
        "Just finished Atom Araullo's A View from the Ground and Bob Ong's Mama Susan. Drop your TBR lists below!",
      fullBody:
        "Just finished Atom Araullo's A View from the Ground and Bob Ong's Mama Susan. Drop your TBR lists below!\n\nGoing from hard-hitting field journalism straight into Galo's eerie provincial diary entries was quite a tonal shift, so next on my shelf is something lighter from Komiket.",
      upvotes: 29,
      replies: 0,
      replyItems: [],
      taggedBook: "A View from the Ground",
      isSpoiler: false
    }
  ];
}

async function toggleHomePostUpvote(event, postId) {
  event.stopPropagation();

  if (typeof requireLogin === "function" && !requireLogin()) {
    closeHomeFullPostModal();
    return;
  }

  const interactions = loadHomePostInteractions();
  interactions[postId] = interactions[postId] || {};
  const nextUpvoted = !interactions[postId].upvoted;
  interactions[postId].upvoted = nextUpvoted;

  const delta = nextUpvoted ? 1 : -1;
  let syncedWithServer = false;

  try {
    const res = await fetch(`${KABANATA_BLOGS_ENDPOINT}/${encodeURIComponent(postId)}/upvote`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ delta })
    });
    syncedWithServer = res.ok;
  } catch (_) {}

  interactions[postId].localUpvoteOffset = syncedWithServer
    ? 0
    : (interactions[postId].localUpvoteOffset || 0) + delta;

  saveHomePostInteractions(interactions);
  await renderHomeCommunityPreview();
  if (typeof showToast === "function") {
    showToast(nextUpvoted ? "▲ Upvoted post!" : "Removed upvote");
  }
}

function toggleHomeSpoilerPreview(event, postId) {
  event.stopPropagation();
  if (revealedHomeSpoilers.has(postId)) {
    revealedHomeSpoilers.delete(postId);
  } else {
    revealedHomeSpoilers.add(postId);
  }
  renderHomeCommunityPreview();
}

function ensureHomeFullPostModal() {
  if (document.getElementById("homeFullPostModalBackdrop")) return;

  const backdrop = document.createElement("div");
  backdrop.id = "homeFullPostModalBackdrop";
  backdrop.setAttribute("aria-hidden", "true");
  backdrop.style.cssText =
    "position:fixed;inset:0;z-index:99999;background:rgba(26,14,9,0.62);backdrop-filter:blur(3px);display:none;align-items:center;justify-content:center;padding:1rem;";

  backdrop.innerHTML = `
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="homeModalPostTitle"
      style="background:#FFFDF9;color:#2D1A12;border:1px solid #E5D4BE;border-radius:20px;padding:1.65rem;width:100%;max-width:650px;max-height:86vh;overflow-y:auto;box-shadow:0 24px 60px rgba(26,14,9,0.38);position:relative;font-family:'Plus Jakarta Sans','Inter',system-ui,sans-serif;"
    >
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:1rem;">
        <div>
          <div id="homeModalPostMeta" style="font-size:0.78rem;font-weight:700;color:#7A3B2E;letter-spacing:0.02em;"></div>
          <h2 id="homeModalPostTitle" style="margin:6px 0 0;font-size:1.35rem;line-height:1.3;font-family:'Playfair Display',Georgia,serif;color:#2D1A12;"></h2>
        </div>
        <button
          type="button"
          onclick="closeHomeFullPostModal()"
          aria-label="Close post modal"
          style="width:34px;height:34px;border-radius:50%;border:1px solid #DECBB4;background:#F5ECE0;color:#4A2C1D;font-size:1rem;cursor:pointer;flex-shrink:0;"
        >✕</button>
      </div>

      <div id="homeModalTaggedBook" style="display:none;margin-top:0.65rem;padding:5px 11px;border-radius:999px;background:#F5E8D6;border:1px solid #E2CCA9;font-size:0.8rem;color:#5E2724;width:fit-content;"></div>

      <div
        id="homeModalPostBody"
        style="margin:1rem 0 1.15rem;padding:0.95rem 1.05rem;background:#F9F2E8;border:1px solid #EADBC8;border-radius:14px;color:#331E14;font-size:0.95rem;font-family:'Plus Jakarta Sans','Inter',system-ui,sans-serif;"
      ></div>

      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.65rem;margin-bottom:1.1rem;">
        <button
          type="button"
          id="homeModalUpvoteBtn"
          style="padding:6px 14px;border-radius:999px;border:1px solid #D9C3A8;background:#F5ECE0;color:#4A2C1D;font-weight:700;font-size:0.82rem;cursor:pointer;"
        >▲ 1 Upvote</button>

        <a
          id="homeModalOpenCircleLink"
          href="blogs.html"
          style="font-size:0.82rem;font-weight:700;color:#8C3B19;text-decoration:none;"
        >Open in Reading Circle →</a>
      </div>

      <div style="border-top:1px solid #E5D4BE;padding-top:1rem;">
        <strong id="homeModalRepliesHeading" style="display:block;margin-bottom:0.7rem;color:#5E2724;font-size:0.92rem;">
          💬 Nested Community Replies (0)
        </strong>
        <div id="homeModalRepliesList" style="display:flex;flex-direction:column;gap:0.55rem;margin-bottom:0.9rem;"></div>

        <form id="homeModalReplyForm" style="display:flex;gap:0.5rem;">
          <input
            type="text"
            id="homeModalReplyInput"
            placeholder="Share your thoughts..."
            required
            maxlength="260"
            style="flex:1;padding:0.6rem 0.85rem;border-radius:12px;border:1px solid #D8C4AC;background:#FFFDF9;color:#2D1A12;font-size:0.88rem;"
          />
          <button
            type="submit"
            style="padding:0.6rem 1.05rem;border-radius:12px;border:none;background:#5E2724;color:#FFFDF9;font-weight:700;font-size:0.85rem;cursor:pointer;white-space:nowrap;"
          >Post Reply</button>
        </form>
      </div>
    </div>
  `;

  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeHomeFullPostModal();
  });

  document.body.appendChild(backdrop);
}

function closeHomeFullPostModal() {
  const backdrop = document.getElementById("homeFullPostModalBackdrop");
  if (!backdrop) return;
  backdrop.style.display = "none";
  backdrop.setAttribute("aria-hidden", "true");
  if (typeof syncBodyScrollLock === "function") {
    syncBodyScrollLock();
  } else {
    document.body.classList.remove("modal-open");
  }
}

async function openHomeFullPostModal(postId) {
  ensureHomeFullPostModal();
  const backdrop = document.getElementById("homeFullPostModalBackdrop");
  if (!backdrop) return;

  const allPosts = await hydrateSnapshotFromBlogsPageIfNeeded();
  const post = allPosts.find((p) => p.id === postId);
  if (!post) return;

  const interactions = loadHomePostInteractions();
  const saved = interactions[post.id] || {};
  const isUpvoted = Boolean(saved.upvoted);
  const totalUpvotes = Math.max(0, post.upvotes + (saved.localUpvoteOffset || 0));

  const baseReplies = Array.isArray(post.replyItems) ? post.replyItems : [];
  const extraReplies = Array.isArray(saved.extraReplies) ? saved.extraReplies : [];
  const allReplies = [...baseReplies, ...extraReplies];
  const replyCount = Math.max(post.replies + extraReplies.length, allReplies.length);

  document.getElementById("homeModalPostMeta").textContent =
    `${post.circle} • Posted by ${post.author} • ${post.timeAgo}`;
  document.getElementById("homeModalPostTitle").textContent = post.title;
  document.getElementById("homeModalPostBody").innerHTML = formatHomeFullBodyHtml(
    post.fullBody || post.preview
  );

  const bookEl = document.getElementById("homeModalTaggedBook");
  if (post.taggedBook) {
    bookEl.style.display = "inline-flex";
    bookEl.innerHTML = `📖 Shelved Book: <strong style="margin-left:4px;">${escapeHomeHtml(post.taggedBook)}</strong>`;
  } else {
    bookEl.style.display = "none";
  }

  const upvoteBtn = document.getElementById("homeModalUpvoteBtn");
  upvoteBtn.textContent = `${isUpvoted ? "▲ Upvoted" : "▲"} ${totalUpvotes} Upvote${totalUpvotes === 1 ? "" : "s"}`;
  upvoteBtn.style.background = isUpvoted ? "#5E2724" : "#F5ECE0";
  upvoteBtn.style.color = isUpvoted ? "#FFFDF9" : "#4A2C1D";
  upvoteBtn.onclick = async (e) => {
    await toggleHomePostUpvote(e, post.id);
    if (backdrop.style.display !== "none") {
      await openHomeFullPostModal(post.id);
    }
  };

  document.getElementById("homeModalOpenCircleLink").href =
    `blogs.html?circle=${encodeURIComponent(post.circle)}`;

  document.getElementById("homeModalRepliesHeading").textContent =
    `💬 Nested Community Replies (${replyCount})`;

  const repliesList = document.getElementById("homeModalRepliesList");
  repliesList.innerHTML = allReplies.length
    ? allReplies
        .map((r) => {
          const rAuthor = typeof r === "string" ? "@kabanata_reader" : r.author || "@kabanata_reader";
          const rTime = typeof r === "string" ? "Recently" : r.timeAgo || "Just now";
          const rText = typeof r === "string" ? r : r.text || r.body || "";
          return `
            <div style="background:#F7EFE4;border:1px solid #E5D4BE;border-radius:12px;padding:0.65rem 0.85rem;font-size:0.86rem;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong style="color:#5E2724;">${escapeHomeHtml(rAuthor)}</strong>
                <span style="font-size:0.74rem;color:#7A6252;">${escapeHomeHtml(rTime)}</span>
              </div>
              <p style="margin:4px 0 0;color:#2D1A12;line-height:1.45;">${formatHomeInlineRichText(rText)}</p>
            </div>
          `;
        })
        .join("")
    : `<p style="font-size:0.84rem;color:#7A6252;margin:0;">No replies yet — be the first to respond!</p>`;

  const form = document.getElementById("homeModalReplyForm");
  form.onsubmit = async (e) => {
    e.preventDefault();

    if (typeof requireLogin === "function" && !requireLogin()) {
      closeHomeFullPostModal();
      return;
    }

    const inp = document.getElementById("homeModalReplyInput");
    const text = inp?.value.trim();
    if (!text) return;

    const handle =
      typeof getActiveReaderHandle === "function"
        ? getActiveReaderHandle()
        : "@kabanata_reader";
    inp.value = "";

    let savedToServer = false;
    try {
      const res = await fetch(`${KABANATA_BLOGS_ENDPOINT}/${encodeURIComponent(post.id)}/replies`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, author: handle })
      });
      savedToServer = res.ok;
    } catch (_) {}

    if (!savedToServer) {
      const latest = loadHomePostInteractions();
      latest[post.id] = latest[post.id] || {};
      latest[post.id].extraReplies = latest[post.id].extraReplies || [];
      latest[post.id].extraReplies.push({ author: handle, timeAgo: "Just now", text });
      saveHomePostInteractions(latest);
    }

    await openHomeFullPostModal(post.id);
    await renderHomeCommunityPreview();
    if (typeof showToast === "function") {
      showToast("💬 Reply posted to discussion!");
    }
  };

  backdrop.style.display = "flex";
  backdrop.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
}

async function renderHomeCommunityPreview() {
  const container = document.getElementById("homeCommunityPreviewFeed");
  if (!container) return;

  const actualPosts = await hydrateSnapshotFromBlogsPageIfNeeded();
  const featuredPosts = actualPosts.slice(0, 3);
  const interactions = loadHomePostInteractions();

  if (!featuredPosts.length) {
    container.innerHTML = `
      <div class="thread-card" style="cursor:pointer;" onclick="window.location.href='blogs.html'">
        <div class="thread-title">Visit Kabanata Blogs &amp; Reading Circles</div>
        <p class="thread-preview">Share your book reviews, spoiler-tagged discussions, and monthly wrap-ups with fellow Filipino readers.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = featuredPosts
    .map((post) => {
      const saved = interactions[post.id] || {};
      const isUpvoted = Boolean(saved.upvoted);
      const totalUpvotes = Math.max(0, post.upvotes + (saved.localUpvoteOffset || 0));
      const extraCount = Array.isArray(saved.extraReplies) ? saved.extraReplies.length : 0;
      const totalReplies = post.replies + extraCount;

      const isRevealed = revealedHomeSpoilers.has(post.id);
      const blurStyle =
        post.isSpoiler && !isRevealed
          ? "filter: blur(4px); opacity: 0.65; user-select: none; transition: filter 0.2s ease;"
          : "transition: filter 0.2s ease;";

      const safePostId = escapeHomeHtml(post.id);

      return `
        <div
          class="thread-card"
          style="cursor:pointer; position:relative;"
          onclick="openHomeFullPostModal('${safePostId}')"
        >
          <div class="thread-meta" style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; flex-wrap:wrap;">
            <span>
              <strong
                onclick="event.stopPropagation(); window.location.href='blogs.html?circle=${encodeURIComponent(post.circle)}'"
                style="text-decoration:underline dotted; cursor:pointer;"
                title="Filter ${escapeHomeHtml(post.circle)} in Blogs"
              >${escapeHomeHtml(post.circle)}</strong>
              • Posted by ${escapeHomeHtml(post.author)} • ${escapeHomeHtml(post.timeAgo)}
            </span>
          </div>

          <div class="thread-title" style="margin-top:0.25rem;">
            ${escapeHomeHtml(post.title)}
          </div>

          ${
            post.taggedBook
              ? `<div style="font-size:0.76rem; color:#F2C97D; margin:0.2rem 0 0.35rem;">📖 Shelved Book: <strong>${escapeHomeHtml(post.taggedBook)}</strong></div>`
              : ""
          }

          <p class="thread-preview" style="${blurStyle}">
            ${formatHomeInlineRichText(post.preview)}
          </p>

          ${
            post.isSpoiler
              ? `<button
                  type="button"
                  onclick="toggleHomeSpoilerPreview(event, '${safePostId}')"
                  style="margin-top:0.45rem; padding:3px 10px; font-size:0.73rem; font-weight:600; border-radius:999px; border:1px solid rgba(242,201,125,0.45); background:rgba(255,253,249,0.12); color:#F7D488; cursor:pointer;"
                >
                  ${isRevealed ? "🙈 Hide spoiler" : "🙈 Spoiler Alert — Click to reveal"}
                </button>`
              : ""
          }

          <div style="display:flex; align-items:center; gap:0.55rem; margin-top:0.65rem; flex-wrap:wrap;">
            <button
              type="button"
              onclick="toggleHomePostUpvote(event, '${safePostId}')"
              style="padding:4px 11px; border-radius:999px; border:1px solid rgba(255,253,249,0.22); background:${isUpvoted ? "#A34808" : "rgba(255,253,249,0.1)"}; color:#FFFDF9; font-size:0.75rem; font-weight:700; cursor:pointer;"
            >
              ▲ ${totalUpvotes} Upvote${totalUpvotes === 1 ? "" : "s"}
            </button>

            <button
              type="button"
              onclick="event.stopPropagation(); openHomeFullPostModal('${safePostId}')"
              style="padding:4px 11px; border-radius:999px; border:1px solid rgba(255,253,249,0.22); background:rgba(255,253,249,0.1); color:#FFFDF9; font-size:0.75rem; font-weight:600; cursor:pointer;"
            >
              💬 ${totalReplies} ${totalReplies === 1 ? "Reply" : "Replies"} &amp; Full Post
            </button>
          </div>
        </div>
      `;
    })
    .join("");
}

/* ==================== 5. INITIALIZATION & LISTENERS ==================== */
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeHomeFullPostModal();
});

document.addEventListener("DOMContentLoaded", () => {
  renderTrendingMarquee();

  const firstPubPill = document.querySelector(".pub-pill");
  if (firstPubPill) filterShowcase("All", firstPubPill);

  const showcaseRow = document.getElementById("showcaseRow");
  if (showcaseRow) {
    showcaseRow.addEventListener("scroll", updateShowcaseArrows);
  }

  updateReleaseCountdowns();
  renderHomeCommunityPreview();
});

window.addEventListener("storage", renderHomeCommunityPreview);
window.addEventListener("kabanata:user-updated", renderHomeCommunityPreview);
