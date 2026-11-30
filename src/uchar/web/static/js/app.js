/**
 * uChar • PlayStation Console Interface & Live Discover Store
 */

document.addEventListener("DOMContentLoaded", () => {
  const DEFAULT_PASSKEY = "uchar";

  // Screens
  const lockScreen = document.getElementById("lock-screen");
  const dashboardScreen = document.getElementById("dashboard-screen");
  const storeScreen = document.getElementById("store-screen");

  // Lock screen elements
  const passkeyInput = document.getElementById("passkey-input");
  const btnUnlock = document.getElementById("btn-unlock");
  const loginError = document.getElementById("login-error");
  const btnLockSystem = document.getElementById("btn-lock-system");
  const btnThemeToggle = document.getElementById("btn-theme-toggle");
  const sysClock = document.getElementById("sys-clock");

  // Dashboard carousel & detail hub
  const carouselTrack = document.getElementById("card-carousel");
  const detailType = document.getElementById("detail-type");
  const detailTitle = document.getElementById("detail-title");
  const detailDesc = document.getElementById("detail-desc");
  const btnPrimaryAction = document.getElementById("btn-primary-action");
  const btnSecondaryAction = document.getElementById("btn-secondary-action");

  // Store elements
  const btnStoreBack = document.getElementById("btn-store-back");
  const storeSearchForm = document.getElementById("store-search-form");
  const storeSearchInput = document.getElementById("store-search-input");
  const storeSortSelect = document.getElementById("store-sort-select");
  const btnStoreNsfw = document.getElementById("btn-store-nsfw");
  const btnUploadPng = document.getElementById("btn-upload-png");
  const pngUploadInput = document.getElementById("png-upload-input");
  const storeStatusLine = document.getElementById("store-status-line");
  const storeGrid = document.getElementById("store-grid");
  const btnStorePrev = document.getElementById("btn-store-prev");
  const btnStoreNext = document.getElementById("btn-store-next");
  const storePageLabel = document.getElementById("store-page-label");

  // Store modal elements
  const storeModal = document.getElementById("store-modal");
  const modalCardImg = document.getElementById("modal-card-img");
  const modalCardAuthor = document.getElementById("modal-card-author");
  const modalCardTokens = document.getElementById("modal-card-tokens");
  const modalCardTitle = document.getElementById("modal-card-title");
  const modalCardTagline = document.getElementById("modal-card-tagline");
  const modalCardTags = document.getElementById("modal-card-tags");
  const btnModalImport = document.getElementById("btn-modal-import");
  const btnModalClose = document.getElementById("btn-modal-close");
  const modalImportStatus = document.getElementById("modal-import-status");

  // App state
  let libraryItems = []; // Full ordered list of tiles on the home ribbon
  let cardElements = [];
  let selectedIndex = 0;

  let storeState = {
    query: "",
    sort: "download_count",
    nsfw: false,
    page: 1,
    activeCard: null,
    loadedOnce: false,
  };

  // Init
  initClock();
  initTheme();
  initLockScreen();
  initKeyboardControls();
  initStoreControls();

  // =========================================================================
  // 1. Clock
  // =========================================================================
  function initClock() {
    function update() {
      const now = new Date();
      sysClock.textContent = now.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });
    }
    update();
    setInterval(update, 10000);
  }

  // =========================================================================
  // 2. Theme (Dark Slate vs Off-White)
  // =========================================================================
  function initTheme() {
    const savedTheme = localStorage.getItem("uchar_theme") || "dark";
    applyTheme(savedTheme);

    btnThemeToggle.addEventListener("click", () => {
      const current = document.body.classList.contains("theme-light") ? "light" : "dark";
      const next = current === "dark" ? "light" : "dark";
      applyTheme(next);
      localStorage.setItem("uchar_theme", next);
    });
  }

  function applyTheme(theme) {
    if (theme === "light") {
      document.body.classList.remove("theme-dark");
      document.body.classList.add("theme-light");
      btnThemeToggle.textContent = "Dark Slate";
    } else {
      document.body.classList.remove("theme-light");
      document.body.classList.add("theme-dark");
      btnThemeToggle.textContent = "Off-White";
    }
  }

  // =========================================================================
  // 3. Lock / Login Screen
  // =========================================================================
  function initLockScreen() {
    const isUnlocked = sessionStorage.getItem("uchar_unlocked") === "true";
    if (isUnlocked) {
      showDashboard();
    } else {
      showLockScreen();
    }

    btnUnlock.addEventListener("click", handleUnlock);
    passkeyInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") handleUnlock();
    });

    btnLockSystem.addEventListener("click", () => {
      sessionStorage.removeItem("uchar_unlocked");
      showLockScreen();
    });
  }

  function handleUnlock() {
    const inputVal = passkeyInput.value.trim();
    const configuredKey = localStorage.getItem("uchar_passkey") || DEFAULT_PASSKEY;

    if (inputVal === configuredKey) {
      loginError.textContent = "";
      passkeyInput.value = "";
      sessionStorage.setItem("uchar_unlocked", "true");
      showDashboard();
    } else {
      loginError.textContent = "Incorrect passkey.";
      passkeyInput.select();
    }
  }

  function showScreen(target) {
    [lockScreen, dashboardScreen, storeScreen].forEach((s) => s.classList.remove("active"));
    target.classList.add("active");
  }

  async function showDashboard() {
    showScreen(dashboardScreen);
    await loadLibraryRibbon();
  }

  function showLockScreen() {
    closeStoreModal();
    showScreen(lockScreen);
    loginError.textContent = "";
    passkeyInput.value = "";
    passkeyInput.focus();
  }

  function showStore() {
    showScreen(storeScreen);
    if (!storeState.loadedOnce) {
      storeState.loadedOnce = true;
      fetchStoreCards();
    }
  }

  // =========================================================================
  // 4. Main Horizontal Ribbon (Settings -> Discover -> User Library)
  // =========================================================================
  async function loadLibraryRibbon() {
    let chars = [];
    let worlds = [];

    try {
      const [charsRes, worldsRes] = await Promise.all([
        fetch("/api/v1/characters"),
        fetch("/api/v1/worlds"),
      ]);
      if (charsRes.ok) chars = await charsRes.json();
      if (worldsRes.ok) worlds = await worldsRes.json();
    } catch (err) {
      console.error("Failed to fetch library:", err);
    }

    libraryItems = [
      {
        kind: "settings",
        id: "card-settings",
        badge: "System",
        typeLabel: "SYSTEM",
        title: "Settings",
        desc: "Appearance, NSFW controls, personas, passkey, token limits, and devices.",
        actionLabel: "Open Settings",
      },
      {
        kind: "discover",
        id: "card-discover",
        badge: "Store",
        typeLabel: "STORE",
        title: "Discover",
        desc: "Browse and download character PNG cards from chub.ai or import local PNG files.",
        actionLabel: "Open Discover",
      },
      ...worlds.map((w) => ({
        kind: "world",
        id: w.id,
        badge: "World",
        typeLabel: "FREEROAM WORLD",
        title: w.name,
        desc: w.description || "Open sandbox world.",
        cover: w.banner_path || "",
        actionLabel: `Launch ${w.name}`,
      })),
      ...chars.map((c) => ({
        kind: "character",
        id: c.id,
        badge: "Character",
        typeLabel: "CHARACTER PERSONA",
        title: c.name,
        desc: c.personality_traits || c.system_prompt || "Character card.",
        cover: c.avatar_path || "",
        actionLabel: `Launch ${c.name}`,
      })),
    ];

    renderRibbon();
    if (selectedIndex >= libraryItems.length) {
      selectedIndex = libraryItems.length - 1;
    }
    selectCardByIndex(selectedIndex);
  }

  function renderRibbon() {
    carouselTrack.innerHTML = "";
    cardElements = [];

    libraryItems.forEach((item, idx) => {
      const card = document.createElement("div");
      card.className = "console-card";
      if (item.cover) card.classList.add("has-cover");

      if (item.kind === "settings") {
        card.innerHTML = `
          <span class="card-badge">${item.badge}</span>
          <div class="card-art">
            <svg viewBox="0 0 24 24" class="card-icon" fill="none" stroke="currentColor" stroke-width="1.6">
              <circle cx="12" cy="12" r="3"></circle>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
            </svg>
          </div>
          <div class="card-footer-label">${escapeHtml(item.title)}</div>
        `;
      } else if (item.kind === "discover") {
        card.innerHTML = `
          <span class="card-badge">${item.badge}</span>
          <div class="card-art">
            <svg viewBox="0 0 24 24" class="card-icon" fill="none" stroke="currentColor" stroke-width="1.6">
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <path d="M16 10a4 4 0 0 1-8 0"></path>
            </svg>
          </div>
          <div class="card-footer-label">${escapeHtml(item.title)}</div>
        `;
      } else if (item.cover) {
        card.innerHTML = `
          <img src="${escapeHtml(item.cover)}" alt="${escapeHtml(item.title)}" class="card-cover-img">
          <div class="card-cover-scrim"></div>
          <span class="card-badge">${item.badge}</span>
          <div class="card-footer-label">${escapeHtml(item.title)}</div>
        `;
      } else {
        const initials = item.title.slice(0, 2).toUpperCase();
        card.innerHTML = `
          <span class="card-badge">${item.badge}</span>
          <div class="card-art">
            <div style="font-size: 46px; font-weight: 700; color: var(--text-secondary);">${escapeHtml(initials)}</div>
          </div>
          <div class="card-footer-label">${escapeHtml(item.title)}</div>
        `;
      }

      card.addEventListener("click", () => {
        if (selectedIndex === idx) {
          activateSelectedItem();
        } else {
          selectCardByIndex(idx);
        }
      });

      carouselTrack.appendChild(card);
      cardElements.push(card);
    });
  }

  function selectCardByIndex(index) {
    if (!cardElements[index]) return;
    selectedIndex = index;

    cardElements.forEach((el, i) => {
      if (i === index) {
        el.classList.add("selected");
        el.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      } else {
        el.classList.remove("selected");
      }
    });

    const item = libraryItems[index];
    detailType.textContent = item.typeLabel;
    detailTitle.textContent = item.title;
    detailDesc.textContent = item.desc;
    btnPrimaryAction.textContent = item.actionLabel;

    if (item.kind === "character") {
      btnSecondaryAction.classList.remove("hidden");
    } else {
      btnSecondaryAction.classList.add("hidden");
    }
  }

  function activateSelectedItem() {
    const item = libraryItems[selectedIndex];
    if (!item) return;

    if (item.kind === "discover") {
      showStore();
    } else if (item.kind === "settings") {
      // Settings screen coming in next step
      detailDesc.textContent = "Settings module is queued next (NSFW controls, personas, passkey, token limits, and mobile devices).";
    } else {
      detailDesc.textContent = `Ready to launch ${item.title}. Persona selector & save slots coming next.`;
    }
  }

  btnPrimaryAction.addEventListener("click", activateSelectedItem);

  btnSecondaryAction.addEventListener("click", async () => {
    const item = libraryItems[selectedIndex];
    if (!item || item.kind !== "character") return;

    const res = await fetch(`/api/v1/characters/${encodeURIComponent(item.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await loadLibraryRibbon();
    }
  });

  // =========================================================================
  // 5. Keyboard Navigation
  // =========================================================================
  function initKeyboardControls() {
    document.addEventListener("keydown", (e) => {
      if (storeModal.classList.contains("open")) {
        if (e.key === "Escape") closeStoreModal();
        return;
      }

      if (storeScreen.classList.contains("active")) {
        if (e.key === "Escape" && document.activeElement !== storeSearchInput) {
          showDashboard();
        }
        return;
      }

      if (!dashboardScreen.classList.contains("active")) return;

      if (e.key === "ArrowRight") {
        e.preventDefault();
        selectCardByIndex(Math.min(selectedIndex + 1, cardElements.length - 1));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        selectCardByIndex(Math.max(selectedIndex - 1, 0));
      } else if (e.key === "Enter") {
        e.preventDefault();
        activateSelectedItem();
      }
    });
  }

  // =========================================================================
  // 6. Discover Store (Live Chub.ai + Local PNG Import)
  // =========================================================================
  function initStoreControls() {
    btnStoreBack.addEventListener("click", showDashboard);

    storeSearchForm.addEventListener("submit", () => {
      storeState.query = storeSearchInput.value.trim();
      storeState.page = 1;
      fetchStoreCards();
    });

    storeSortSelect.addEventListener("change", () => {
      storeState.sort = storeSortSelect.value;
      storeState.page = 1;
      fetchStoreCards();
    });

    btnStoreNsfw.addEventListener("click", () => {
      storeState.nsfw = !storeState.nsfw;
      btnStoreNsfw.dataset.nsfw = String(storeState.nsfw);
      btnStoreNsfw.textContent = storeState.nsfw ? "NSFW On" : "SFW Only";
      btnStoreNsfw.classList.toggle("active-toggle", storeState.nsfw);
      storeState.page = 1;
      fetchStoreCards();
    });

    btnStorePrev.addEventListener("click", () => {
      if (storeState.page > 1) {
        storeState.page -= 1;
        fetchStoreCards();
      }
    });

    btnStoreNext.addEventListener("click", () => {
      storeState.page += 1;
      fetchStoreCards();
    });

    // Local PNG Upload
    btnUploadPng.addEventListener("click", () => pngUploadInput.click());
    pngUploadInput.addEventListener("change", async () => {
      const file = pngUploadInput.files[0];
      if (!file) return;

      storeStatusLine.textContent = `Importing ${file.name}...`;
      try {
        const res = await fetch("/api/v1/store/upload-png", {
          method: "POST",
          headers: { "Content-Type": "image/png" },
          body: file,
        });
        const data = await res.json();
        if (!res.ok) {
          storeStatusLine.textContent = data.detail || "Failed to parse PNG card.";
        } else {
          storeStatusLine.textContent = `Imported "${data.name}" into your library.`;
        }
      } catch (err) {
        storeStatusLine.textContent = "Upload failed.";
      } finally {
        pngUploadInput.value = "";
      }
    });

    // Modal controls
    btnModalClose.addEventListener("click", closeStoreModal);
    storeModal.addEventListener("click", (e) => {
      if (e.target === storeModal) closeStoreModal();
    });
    btnModalImport.addEventListener("click", importActiveStoreCard);
  }

  async function fetchStoreCards() {
    storeStatusLine.textContent = "Loading characters from chub.ai...";
    storeGrid.innerHTML = "";
    storePageLabel.textContent = `Page ${storeState.page}`;
    btnStorePrev.disabled = storeState.page <= 1;

    const params = new URLSearchParams({
      q: storeState.query,
      sort: storeState.sort,
      nsfw: String(storeState.nsfw),
      page: String(storeState.page),
      limit: "24",
    });

    try {
      const res = await fetch(`/api/v1/store/search?${params.toString()}`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        storeStatusLine.textContent = err.detail || "Failed to fetch store items.";
        return;
      }

      const data = await res.json();
      const items = data.items || [];

      if (items.length === 0) {
        storeStatusLine.textContent = "No characters found for this query.";
        return;
      }

      storeStatusLine.textContent = `Showing ${items.length} results from chub.ai`;
      renderStoreGrid(items);
    } catch (err) {
      storeStatusLine.textContent = "Network error reaching chub.ai.";
    }
  }

  function renderStoreGrid(items) {
    storeGrid.innerHTML = "";
    items.forEach((item) => {
      const el = document.createElement("div");
      el.className = "store-item";
      el.innerHTML = `
        <div class="store-item-poster">
          <img src="${escapeHtml(item.avatar_url)}" alt="${escapeHtml(item.name)}" loading="lazy">
        </div>
        <div class="store-item-body">
          <div class="store-item-title">${escapeHtml(item.name)}</div>
          <div class="store-item-meta">
            <span class="store-item-author">${escapeHtml(item.author)}</span>
            <span>${item.tokens} tok</span>
          </div>
        </div>
      `;
      el.addEventListener("click", () => openStoreModal(item));
      storeGrid.appendChild(el);
    });
  }

  function openStoreModal(item) {
    storeState.activeCard = item;
    modalCardImg.src = item.max_res_url || item.avatar_url;
    modalCardAuthor.textContent = item.author;
    modalCardTokens.textContent = `${item.tokens} tokens`;
    modalCardTitle.textContent = item.name;
    modalCardTagline.textContent = item.tagline || "No description provided.";

    modalCardTags.innerHTML = "";
    (item.topics || []).forEach((t) => {
      const tag = document.createElement("span");
      tag.className = "modal-tag";
      tag.textContent = t;
      modalCardTags.appendChild(tag);
    });

    btnModalImport.disabled = false;
    btnModalImport.textContent = "Add to Library";
    modalImportStatus.textContent = "";
    storeModal.classList.add("open");
  }

  function closeStoreModal() {
    storeModal.classList.remove("open");
    storeState.activeCard = null;
  }

  async function importActiveStoreCard() {
    const item = storeState.activeCard;
    if (!item) return;

    btnModalImport.disabled = true;
    btnModalImport.textContent = "Downloading PNG...";
    modalImportStatus.textContent = "";

    try {
      const res = await fetch("/api/v1/store/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_path: item.full_path,
          max_res_url: item.max_res_url,
          avatar_url: item.avatar_url,
          name: item.name,
          tagline: item.tagline,
          topics: item.topics,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        modalImportStatus.textContent = data.detail || "Import failed.";
        btnModalImport.disabled = false;
        btnModalImport.textContent = "Retry";
        return;
      }

      btnModalImport.textContent = "Added to Library";
      modalImportStatus.textContent = `Saved "${data.name}" and its PNG card to U:\\avatars.`;
    } catch (err) {
      modalImportStatus.textContent = "Network error during download.";
      btnModalImport.disabled = false;
      btnModalImport.textContent = "Retry";
    }
  }

  // Utility
  function escapeHtml(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }
});
