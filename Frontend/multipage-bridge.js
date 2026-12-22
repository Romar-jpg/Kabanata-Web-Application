/* ==================== MULTI-PAGE NAVIGATION & COMPATIBILITY BRIDGE ==================== */
(function () {
  const BRIDGE_ROUTES = {
    home: "index.html",
    explore: "explore.html",
    events: "events.html",
    blogs: "blogs.html"
  };

  const ROUTE_ALIASES = {
    index: "home",
    main: "home",
    shop: "explore",
    catalog: "explore",
    books: "explore",
    event: "events",
    blog: "blogs",
    community: "blogs",
    communities: "blogs",
    circles: "blogs"
  };

  function resolveCanonicalTab(rawTab) {
    const cleaned = String(rawTab || "")
      .trim()
      .toLowerCase()
      .replace(/\.html$/, "");
    return ROUTE_ALIASES[cleaned] || cleaned;
  }

  function buildPageUrl(targetFile, params = {}) {
    const url = new URL(targetFile, window.location.href);
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value).trim() !== "") {
        url.searchParams.set(key, String(value).trim());
      }
    });
    return url.toString();
  }

  function getCurrentPageTab() {
    const fileName = window.location.pathname.split("/").pop()?.toLowerCase() || "index.html";
    const matchedEntry = Object.entries(BRIDGE_ROUTES).find(
      ([, routeFile]) => routeFile.toLowerCase() === fileName
    );
    return matchedEntry ? matchedEntry[0] : "home";
  }

  // Wrap or define switchTab so multi-page routes work even if a legacy SPA handler exists
  const existingSwitchTab = typeof window.switchTab === "function" ? window.switchTab : null;
  window.switchTab = function (tab, queryParams) {
    const canonical = resolveCanonicalTab(tab);
    const targetFile = BRIDGE_ROUTES[canonical] || "index.html";
    const currentTab = getCurrentPageTab();

    // If still on the same page and an in-page view container exists, use the legacy handler
    if (existingSwitchTab && canonical === currentTab && document.getElementById(`view-${canonical}`)) {
      return existingSwitchTab(canonical);
    }

    if (canonical === currentTab && !queryParams) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    window.location.href = buildPageUrl(targetFile, queryParams);
  };

  if (typeof window.exploreAuthorBooks !== "function") {
    window.exploreAuthorBooks = function (authorName) {
      window.location.href = buildPageUrl("explore.html", { author: authorName });
    };
  }

  if (typeof window.exploreBookQuery !== "function") {
    window.exploreBookQuery = function (query) {
      window.location.href = buildPageUrl("explore.html", { q: query });
    };
  }

  if (typeof window.openReadingCircle !== "function") {
    window.openReadingCircle = function (circleName) {
      const normalizedCircle = String(circleName || "").trim();
      if (!normalizedCircle) {
        window.location.href = buildPageUrl("blogs.html");
        return;
      }

      if (getCurrentPageTab() === "blogs" && typeof window.toggleReadingCircleFilter === "function") {
        window.toggleReadingCircleFilter(normalizedCircle);
        return;
      }

      window.location.href = buildPageUrl("blogs.html", { circle: normalizedCircle });
    };
  }

  if (typeof window.showToast !== "function") {
    window.showToast = function (msg, duration = 3000) {
      if (!msg) return;

      let toast = document.getElementById("toast");
      if (!toast && document.body) {
        toast = document.createElement("div");
        toast.id = "toast";
        toast.className = "toast";
        toast.setAttribute("role", "status");
        toast.setAttribute("aria-live", "polite");
        toast.style.cssText =
          "position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:100000;background:#2D1A12;color:#FFFDF9;padding:10px 18px;border-radius:999px;font-size:0.9rem;box-shadow:0 10px 28px rgba(26,14,9,0.28);opacity:0;pointer-events:none;transition:opacity 0.2s ease;";
        document.body.appendChild(toast);
      }
      if (!toast) return;

      toast.textContent = msg;
      toast.classList.add("show");
      if (!toast.dataset.hasCustomCss) {
        toast.style.opacity = "1";
      }

      clearTimeout(window.__toastTimer);
      window.__toastTimer = setTimeout(() => {
        toast.classList.remove("show");
        if (!toast.dataset.hasCustomCss) {
          toast.style.opacity = "0";
        }
      }, duration);
    };
  }

  function syncActiveNavIndicators() {
    const currentTab = getCurrentPageTab();
    const targetFile = BRIDGE_ROUTES[currentTab];

    document.querySelectorAll("nav a, header a, [data-tab], [data-route]").forEach((el) => {
      const attrTab = resolveCanonicalTab(
        el.getAttribute("data-tab") || el.getAttribute("data-route") || ""
      );
      const href = (el.getAttribute("href") || "").split("?")[0].split("#")[0].toLowerCase();
      const isMatch = attrTab === currentTab || (href && href.endsWith(targetFile));

      el.classList.toggle("active", Boolean(isMatch));
      if (isMatch) {
        el.setAttribute("aria-current", "page");
      } else {
        el.removeAttribute("aria-current");
      }
    });
  }

  function applyBridgeQueryParams() {
    const params = new URLSearchParams(window.location.search);
    const currentTab = getCurrentPageTab();

    // 1. Explore page search/author prefill (with retry for async catalog fetches)
    if (currentTab === "explore") {
      const searchValue =
        params.get("author") ||
        params.get("q") ||
        params.get("search") ||
        params.get("book") ||
        "";

      const searchInput = document.getElementById("searchInput");
      if (searchValue && searchInput) {
        const triggerFilter = () => {
          if (searchInput.value !== searchValue) {
            searchInput.value = searchValue;
            searchInput.dispatchEvent(new Event("input", { bubbles: true }));
          }
          if (typeof window.filterBooks === "function") {
            window.filterBooks();
          }
        };

        triggerFilter();
        setTimeout(triggerFilter, 250);
        setTimeout(triggerFilter, 800);
      }
    }

    // 2. Blogs page Reading Circle deep-link (?circle=r/PinoyMythology)
    if (currentTab === "blogs") {
      const circleParam = params.get("circle");
      if (circleParam) {
        const applyCircle = () => {
          if (typeof window.toggleReadingCircleFilter === "function") {
            window.toggleReadingCircleFilter(circleParam);
            return true;
          }
          return false;
        };

        if (!applyCircle()) {
          setTimeout(applyCircle, 120);
        }
      }
    }
  }

  window.applyKabanataBridgeParams = applyBridgeQueryParams;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      syncActiveNavIndicators();
      applyBridgeQueryParams();
    });
  } else {
    syncActiveNavIndicators();
    applyBridgeQueryParams();
  }
})();
