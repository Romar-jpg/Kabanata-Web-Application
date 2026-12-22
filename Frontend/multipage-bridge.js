/* ==================== MULTI-PAGE NAVIGATION & COMPATIBILITY BRIDGE ==================== */
(function () {
  const PAGE_ROUTES = {
    home: "index.html",
    explore: "explore.html",
    events: "events.html",
    blogs: "blogs.html"
  };

  // Redirect legacy single-page switchTab() calls to separate HTML pages
  window.switchTab = function (tab) {
    const target = PAGE_ROUTES[tab] || "index.html";
    window.location.href = target;
  };

  // Redirect "View in Catalog ->" from Home to explore.html with author pre-filled
  window.exploreAuthorBooks = function (authorName) {
    const url = new URL("explore.html", window.location.href);
    if (authorName) url.searchParams.set("author", authorName);
    window.location.href = url.toString();
  };

  // Fallback toast helper if script.js hasn't defined it yet
  if (typeof window.showToast !== "function") {
    window.showToast = function (msg) {
      const toast = document.getElementById("toast");
      if (!toast) return;
      toast.textContent = msg;
      toast.classList.add("show");
      clearTimeout(window.__toastTimer);
      window.__toastTimer = setTimeout(() => toast.classList.remove("show"), 3200);
    };
  }



  // On explore.html, apply ?author= query param automatically once catalog loads
  document.addEventListener("DOMContentLoaded", () => {
    const params = new URLSearchParams(window.location.search);
    const authorParam = params.get("author");
    const searchInput = document.getElementById("searchInput");
    if (authorParam && searchInput) {
      searchInput.value = authorParam;
      if (typeof window.filterBooks === "function") {
        window.filterBooks();
      }
    }
  });
})();
