/**
 * uChar • PlayStation Console Interface, Settings, Discover Store & PS3 Wave Engine
 */

document.addEventListener("DOMContentLoaded", () => {
  const DEFAULT_PASSKEY = "uchar";
  const DEFAULT_ACCENT = "#38bdf8";

  // Screens
  const lockScreen = document.getElementById("lock-screen");
  const dashboardScreen = document.getElementById("dashboard-screen");
  const settingsScreen = document.getElementById("settings-screen");
  const storeScreen = document.getElementById("store-screen");
  const chatScreen = document.getElementById("chat-screen");

  // Chat & Launch Modal elements
  const personaModal = document.getElementById("persona-modal");
  const personaModalList = document.getElementById("persona-modal-list");
  const btnPersonaModalCancel = document.getElementById("btn-persona-modal-cancel");

  const savesModal = document.getElementById("saves-modal");
  const savesModalTitle = document.getElementById("saves-modal-title");
  const savesModalSub = document.getElementById("saves-modal-sub");
  const savesModalList = document.getElementById("saves-modal-list");
  const btnNewStorySave = document.getElementById("btn-new-story-save");
  const btnSavesModalBack = document.getElementById("btn-saves-modal-back");

  const btnChatBack = document.getElementById("btn-chat-back");
  const chatHeaderAvatar = document.getElementById("chat-header-avatar");
  const chatHeaderTitle = document.getElementById("chat-header-title");
  const chatHeaderSub = document.getElementById("chat-header-sub");
  const chatSpeedStat = document.getElementById("chat-speed-stat");
  const btnOpenDrawer = document.getElementById("btn-open-drawer");
  const chatMessagesScroll = document.getElementById("chat-messages-scroll");
  const chatMessagesList = document.getElementById("chat-messages-list");
  const chatTextarea = document.getElementById("chat-textarea");
  const btnChatSend = document.getElementById("btn-chat-send");

  const mindDrawer = document.getElementById("mind-drawer");
  const btnCloseDrawer = document.getElementById("btn-close-drawer");
  const drawerTabs = document.querySelectorAll(".drawer-tab");
  const drawerPanels = document.querySelectorAll(".drawer-panel");
  const formAddAnchor = document.getElementById("form-add-anchor");
  const inputNewAnchor = document.getElementById("input-new-anchor");
  const drawerAnchorsList = document.getElementById("drawer-anchors-list");
  const drawerEpisodesList = document.getElementById("drawer-episodes-list");

  // Lock screen elements
  const passkeyInput = document.getElementById("passkey-input");
  const btnUnlock = document.getElementById("btn-unlock");
  const loginError = document.getElementById("login-error");
  const btnLockSystem = document.getElementById("btn-lock-system");
  const sysClock = document.getElementById("sys-clock");

  // Dashboard carousel & detail hub
  const carouselTrack = document.getElementById("card-carousel");
  const detailType = document.getElementById("detail-type");
  const detailTitle = document.getElementById("detail-title");
  const detailDesc = document.getElementById("detail-desc");
  const btnPrimaryAction = document.getElementById("btn-primary-action");
  const btnSecondaryAction = document.getElementById("btn-secondary-action");

  // Settings elements
  const btnSettingsBack = document.getElementById("btn-settings-back");
  const settingsNavItems = document.querySelectorAll(".settings-nav-item");
  const settingsPanels = document.querySelectorAll(".settings-panel");
  const themeButtons = document.querySelectorAll("#theme-segmented .seg-btn");
  const accentSwatches = document.querySelectorAll(".accent-swatch");
  const inputCustomAccent = document.getElementById("input-custom-accent");
  const btnToggleWave = document.getElementById("btn-toggle-wave");
  const rangeWaveSpeed = document.getElementById("range-wave-speed");
  const valWaveSpeed = document.getElementById("val-wave-speed");
  const btnSettingNsfw = document.getElementById("btn-setting-nsfw");
  const rangeMaxTokens = document.getElementById("range-max-tokens");
  const valMaxTokens = document.getElementById("val-max-tokens");
  const lengthExampleText = document.getElementById("length-example-text");
  const rangeTemperature = document.getElementById("range-temperature");
  const valTemperature = document.getElementById("val-temperature");
  const formNewPersona = document.getElementById("form-new-persona");
  const inputPersonaName = document.getElementById("input-persona-name");
  const inputPersonaBio = document.getElementById("input-persona-bio");
  const settingsPersonasList = document.getElementById("settings-personas-list");
  const formChangePasskey = document.getElementById("form-change-passkey");
  const inputCurrentPass = document.getElementById("input-current-pass");
  const inputNewPass = document.getElementById("input-new-pass");
  const passkeyStatusMsg = document.getElementById("passkey-status-msg");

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
  let libraryItems = [];
  let cardElements = [];
  let selectedIndex = 0;

  // Wave Engine state
  const waveState = {
    enabled: true,
    speed: 0.45,
    rgb: { r: 56, g: 189, b: 248 },
    flowBoost: 0,    // Extra right-to-left speed surge
    ampBoost: 0,     // Extra wave height/turbulence surge on app open/close
    verticalShift: 0 // Subtle vertical heave on screen transition
  };

  function triggerWaveSurge(intensity = 1.0, direction = 1) {
    waveState.flowBoost = Math.min(waveState.flowBoost + 6.5 * intensity, 12);
    waveState.ampBoost = Math.min(waveState.ampBoost + 0.85 * intensity, 1.4);
    waveState.verticalShift = direction * 28 * intensity;
  }

  let storeState = {
    query: "",
    sort: "download_count",
    nsfw: localStorage.getItem("uchar_nsfw") === "true",
    page: 1,
    activeCard: null,
    loadedOnce: false,
  };

  let chatState = {
    launchingItem: null,
    selectedPersona: null,
    conversationId: null,
    characterName: "",
    playerName: "Player",
    isStreaming: false,
  };

  // Initialize subsystems
  initClock();
  initAppearance();
  initPs3Wave();
  initSettingsControls();
  initLockScreen();
  initKeyboardControls();
  initStoreControls();
  initChatAndLaunchFlow();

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
  // 2. Appearance (Theme, Accent Color, Ambient Wave)
  // =========================================================================
  function hexToRgb(hex) {
    const clean = hex.replace("#", "").trim();
    const full = clean.length === 3
      ? clean.split("").map((c) => c + c).join("")
      : clean;
    const num = parseInt(full, 16);
    if (Number.isNaN(num)) return { r: 56, g: 189, b: 248 };
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255,
    };
  }

  function initAppearance() {
    const savedTheme = localStorage.getItem("uchar_theme") || "dark";
    const savedAccent = localStorage.getItem("uchar_accent") || DEFAULT_ACCENT;
    const savedWave = localStorage.getItem("uchar_wave") !== "false";
    const savedSpeed = parseFloat(localStorage.getItem("uchar_wave_speed") || "0.45");

    applyTheme(savedTheme);
    applyAccentColor(savedAccent);
    applyWaveEnabled(savedWave);
    applyWaveSpeed(Number.isNaN(savedSpeed) ? 0.45 : savedSpeed);
  }

  function applyTheme(theme) {
    if (theme === "light") {
      document.body.classList.remove("theme-dark");
      document.body.classList.add("theme-light");
    } else {
      document.body.classList.remove("theme-light");
      document.body.classList.add("theme-dark");
    }

    themeButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.theme === theme);
    });
    localStorage.setItem("uchar_theme", theme);
  }

  function applyAccentColor(hex) {
    const { r, g, b } = hexToRgb(hex);
    const root = document.documentElement;
    root.style.setProperty("--accent-highlight", hex);
    root.style.setProperty("--accent-glow", `rgba(${r}, ${g}, ${b}, 0.34)`);
    root.style.setProperty("--accent-soft", `rgba(${r}, ${g}, ${b}, 0.12)`);

    waveState.rgb = { r, g, b };
    inputCustomAccent.value = hex;

    accentSwatches.forEach((s) => {
      s.classList.toggle("active", s.dataset.color.toLowerCase() === hex.toLowerCase());
    });

    localStorage.setItem("uchar_accent", hex);
  }

  function applyWaveEnabled(enabled) {
    waveState.enabled = enabled;
    const canvas = document.getElementById("ps3-wave-canvas");
    canvas.classList.toggle("wave-off", !enabled);
    btnToggleWave.classList.toggle("on", enabled);
    btnToggleWave.setAttribute("aria-pressed", String(enabled));
    localStorage.setItem("uchar_wave", String(enabled));
  }

  function applyWaveSpeed(speed) {
    waveState.speed = speed;
    rangeWaveSpeed.value = String(speed);
    valWaveSpeed.textContent = `${speed.toFixed(2)}x`;
    localStorage.setItem("uchar_wave_speed", String(speed));
  }

  // =========================================================================
  // 3. PS3 XMB Ribbon Wave Engine (Right-to-Left Flow + App Transition Surge)
  // =========================================================================
  function initPs3Wave() {
    const canvas = document.getElementById("ps3-wave-canvas");
    const ctx = canvas.getContext("2d");

    // Randomized organic wave ribbons, all flowing smoothly from right to left
    const ribbons = Array.from({ length: 4 }, (_, i) => ({
      baseY: 0.48 + (i - 1.5) * 0.08 + (Math.random() - 0.5) * 0.04,
      amp1: 38 + Math.random() * 42,
      amp2: 18 + Math.random() * 24,
      freq1: 0.0014 + Math.random() * 0.0011,
      freq2: 0.0029 + Math.random() * 0.0016,
      speed1: 0.008 + Math.random() * 0.006,  // Positive = flows right to left
      speed2: 0.013 + Math.random() * 0.009,
      phase: Math.random() * Math.PI * 2,
      thickness: 95 + Math.random() * 75,
      opacity: 0.08 + i * 0.026,
    }));

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    window.addEventListener("resize", resize);

    let time = 0;

    function renderFrame() {
      requestAnimationFrame(renderFrame);
      if (!waveState.enabled) return;

      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      // Smoothly decay heavy app-transition surge back to calm right-to-left drift
      waveState.flowBoost *= 0.945;
      waveState.ampBoost *= 0.95;
      waveState.verticalShift *= 0.93;

      time += (0.55 + waveState.flowBoost) * waveState.speed;

      const { r, g, b } = waveState.rgb;
      const isLight = document.body.classList.contains("theme-light");
      const alphaScale = isLight ? 1.15 : 1.0;
      const ampMult = 1 + waveState.ampBoost;

      ribbons.forEach((rb, idx) => {
        const yCenter = h * rb.baseY + waveState.verticalShift * (0.65 + idx * 0.25);
        const step = 16;

        ctx.beginPath();
        const topPoints = [];
        for (let x = -step; x <= w + step; x += step) {
          const y =
            yCenter +
            Math.sin(x * rb.freq1 + time * rb.speed1 + rb.phase) * (rb.amp1 * ampMult) +
            Math.cos(x * rb.freq2 + time * rb.speed2 + rb.phase * 1.4) * (rb.amp2 * ampMult);
          topPoints.push({ x, y });
          if (x === -step) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        // Complete silky ribbon body
        for (let i = topPoints.length - 1; i >= 0; i--) {
          const pt = topPoints[i];
          const ribbonWidth =
            rb.thickness +
            Math.sin(pt.x * 0.002 + time * 0.012 + rb.phase) * (28 * ampMult);
          ctx.lineTo(pt.x, pt.y + ribbonWidth);
        }
        ctx.closePath();

        const maxAmp = rb.amp1 * ampMult;
        const grad = ctx.createLinearGradient(0, yCenter - maxAmp, 0, yCenter + rb.thickness + maxAmp);
        grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${(rb.opacity * 1.15 * alphaScale).toFixed(3)})`);
        grad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, ${(rb.opacity * 0.45 * alphaScale).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

        ctx.fillStyle = grad;
        ctx.fill();

        // Crisp luminous crest edge along the top of the ribbon
        ctx.beginPath();
        topPoints.forEach((pt, i) => {
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(rb.opacity * 2.15 * alphaScale).toFixed(3)})`;
        ctx.lineWidth = 1.25;
        ctx.stroke();
      });
    }

    requestAnimationFrame(renderFrame);
  }

  // =========================================================================
  // 4. Lock / Login Screen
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
      triggerWaveSurge(1.1, 1);
      showDashboard(false);
    } else {
      loginError.textContent = "Incorrect passkey.";
      passkeyInput.select();
    }
  }

  function showScreen(target) {
    [lockScreen, dashboardScreen, settingsScreen, storeScreen, chatScreen].forEach((s) => s.classList.remove("active"));
    target.classList.add("active");
  }

  async function showDashboard(isClosingApp = false) {
    if (isClosingApp) triggerWaveSurge(1.15, -1);
    showScreen(dashboardScreen);
    await loadLibraryRibbon();
  }

  function showLockScreen() {
    closeStoreModal();
    triggerWaveSurge(0.9, -1);
    showScreen(lockScreen);
    loginError.textContent = "";
    passkeyInput.value = "";
    passkeyInput.focus();
  }

  function showSettings() {
    triggerWaveSurge(1.2, 1);
    showScreen(settingsScreen);
    loadSettingsPersonas();
  }

  function showStore() {
    triggerWaveSurge(1.2, 1);
    showScreen(storeScreen);
    syncStoreNsfwButton();
    if (!storeState.loadedOnce) {
      storeState.loadedOnce = true;
      fetchStoreCards();
    }
  }

  // =========================================================================
  // 5. Main Horizontal Ribbon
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
        desc: "Appearance, accent color, NSFW controls, personas, passkey, token limits, and devices.",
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
    if (index !== selectedIndex) {
      waveState.flowBoost = Math.min(waveState.flowBoost + 1.4, 5);
    }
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

    if (item.kind === "settings") {
      showSettings();
    } else if (item.kind === "discover") {
      showStore();
    } else {
      startLaunchFlow(item);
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
  // 6. Settings Screen Logic
  // =========================================================================
  function initSettingsControls() {
    btnSettingsBack.addEventListener("click", () => showDashboard(true));

    // Left category tabs
    settingsNavItems.forEach((btn) => {
      btn.addEventListener("click", () => {
        settingsNavItems.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");

        const targetId = btn.dataset.panel;
        settingsPanels.forEach((p) => p.classList.toggle("active", p.id === targetId));
      });
    });

    // Theme segmented switcher
    themeButtons.forEach((btn) => {
      btn.addEventListener("click", () => applyTheme(btn.dataset.theme));
    });

    // Accent swatches + custom picker
    accentSwatches.forEach((swatch) => {
      swatch.addEventListener("click", () => applyAccentColor(swatch.dataset.color));
    });
    inputCustomAccent.addEventListener("input", (e) => applyAccentColor(e.target.value));

    // Wave toggle & speed slider
    btnToggleWave.addEventListener("click", () => {
      applyWaveEnabled(!waveState.enabled);
    });
    rangeWaveSpeed.addEventListener("input", () => {
      applyWaveSpeed(parseFloat(rangeWaveSpeed.value));
    });

    // Global NSFW toggle
    const initialNsfw = localStorage.getItem("uchar_nsfw") === "true";
    setNsfwToggleUi(initialNsfw);
    btnSettingNsfw.addEventListener("click", () => {
      const next = !(localStorage.getItem("uchar_nsfw") === "true");
      localStorage.setItem("uchar_nsfw", String(next));
      storeState.nsfw = next;
      setNsfwToggleUi(next);
      syncStoreNsfwButton();
    });

    // Chat Settings sliders (Max Response Length + Creativity/Temperature)
    const savedTokens = parseInt(localStorage.getItem("uchar_max_tokens") || "320", 10);
    const savedTemp = parseFloat(localStorage.getItem("uchar_temperature") || "0.85");
    rangeMaxTokens.value = String(savedTokens);
    updateLengthPreview(savedTokens);
    rangeTemperature.value = String(savedTemp);
    updateTemperatureLabel(savedTemp);

    rangeMaxTokens.addEventListener("input", () => {
      const val = parseInt(rangeMaxTokens.value, 10);
      updateLengthPreview(val);
      localStorage.setItem("uchar_max_tokens", String(val));
    });
    rangeTemperature.addEventListener("input", () => {
      const val = parseFloat(rangeTemperature.value);
      updateTemperatureLabel(val);
      localStorage.setItem("uchar_temperature", String(val));
    });

    // Personas form
    formNewPersona.addEventListener("submit", async () => {
      const name = inputPersonaName.value.trim();
      const bio = inputPersonaBio.value.trim();
      if (!name) return;

      const res = await fetch("/api/v1/user-personas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, bio, is_default: false }),
      });
      if (res.ok) {
        inputPersonaName.value = "";
        inputPersonaBio.value = "";
        loadSettingsPersonas();
      }
    });

    // Passkey change form
    formChangePasskey.addEventListener("submit", () => {
      const current = inputCurrentPass.value.trim();
      const next = inputNewPass.value.trim();
      const configuredKey = localStorage.getItem("uchar_passkey") || DEFAULT_PASSKEY;

      if (current !== configuredKey) {
        passkeyStatusMsg.textContent = "Current passkey is incorrect.";
        return;
      }
      if (next.length < 2) {
        passkeyStatusMsg.textContent = "New passkey must be at least 2 characters.";
        return;
      }

      localStorage.setItem("uchar_passkey", next);
      inputCurrentPass.value = "";
      inputNewPass.value = "";
      passkeyStatusMsg.textContent = "Passkey updated.";
    });
  }

  function setNsfwToggleUi(enabled) {
    btnSettingNsfw.classList.toggle("on", enabled);
    btnSettingNsfw.setAttribute("aria-pressed", String(enabled));
  }

  function updateTemperatureLabel(temp) {
    let mood = "Balanced";
    if (temp <= 0.45) mood = "Focused";
    else if (temp >= 1.25) mood = "Wild";
    else if (temp >= 1.0) mood = "Creative";
    valTemperature.textContent = `${temp.toFixed(2)} — ${mood}`;
  }

  function updateLengthPreview(tokens) {
    let tier = "Standard";
    if (tokens <= 160) tier = "Short";
    else if (tokens <= 384) tier = "Standard";
    else if (tokens <= 640) tier = "Detailed";
    else tier = "Long / Novel";
    valMaxTokens.textContent = `${tier} (${tokens} tok)`;

    const sampleSegments = [
      `*She leans back against the rain-streaked glass, eyes narrowing as she glances down at the street below.* "You sure about this? Once we cross that line, there's no walking it back."`,
      `\n\n*A distant siren cuts through the hum of neon signs while she checks the charge on her sidearm, sliding the magazine home with a quiet metallic click.* "I've seen crews try this exact play before. Half of them didn't make it past the first checkpoint."`,
      `\n\n*She turns back toward you, expression softening just enough to betray the tension in her shoulders.* "Still... if anyone can pull a clean run out of this mess, it's you. Give me two minutes to clear the local security cameras and spoof our transit tags. Keep your head down until I give the signal."`,
      `\n\n*Outside, the heavy downpour drums against the corrugated awning, washing streaks of cyan and crimson light across the flooded asphalt. Across the intersection, the armored transport idles with its headlights dimmed, two guards shifting impatiently under the overhang as the countdown on your HUD ticks closer to zero.*`,
    ];

    let text = sampleSegments[0];
    if (tokens >= 192) text += sampleSegments[1];
    if (tokens >= 384) text += sampleSegments[2];
    if (tokens >= 640) text += sampleSegments[3];
    lengthExampleText.innerHTML = formatRoleplayText(text);
  }

  async function loadSettingsPersonas() {
    settingsPersonasList.innerHTML = "";
    try {
      const res = await fetch("/api/v1/user-personas");
      if (!res.ok) return;
      const personas = await res.json();

      if (personas.length === 0) {
        settingsPersonasList.innerHTML = `<div class="setting-sub">No personas created yet.</div>`;
        return;
      }

      personas.forEach((p) => {
        const row = document.createElement("div");
        row.className = `persona-row ${p.is_default ? "is-default" : ""}`;
        const avatarHtml = p.avatar_path
          ? `<img src="${escapeHtml(p.avatar_path)}" alt="${escapeHtml(p.name)}">`
          : escapeHtml(p.name.slice(0, 2).toUpperCase());

        row.innerHTML = `
          <div class="persona-row-left">
            <div class="persona-avatar clickable" title="Change Photo">${avatarHtml}</div>
            <div style="min-width: 0; flex: 1;">
              <div class="persona-row-name">${escapeHtml(p.name)}${p.is_default ? " — Default" : ""}</div>
              <div class="persona-row-bio">${escapeHtml(p.bio || "")}</div>
            </div>
          </div>
          <div class="persona-row-actions">
            <input type="file" accept="image/png,image/jpeg,image/webp" class="hidden persona-photo-input">
            <button class="sys-action-btn btn-persona-photo">Photo</button>
            ${!p.is_default ? `<button class="sys-action-btn btn-set-def">Set Default</button>` : ""}
            <button class="sys-action-btn btn-del-persona">Delete</button>
          </div>
        `;

        const fileInput = row.querySelector(".persona-photo-input");
        const triggerUpload = () => fileInput.click();
        row.querySelector(".persona-avatar").addEventListener("click", triggerUpload);
        row.querySelector(".btn-persona-photo").addEventListener("click", triggerUpload);

        fileInput.addEventListener("change", async () => {
          const file = fileInput.files[0];
          if (!file) return;
          const upRes = await fetch(`/api/v1/user-personas/${encodeURIComponent(p.id)}/avatar`, {
            method: "POST",
            headers: { "Content-Type": file.type || "image/png" },
            body: file,
          });
          if (upRes.ok) {
            loadSettingsPersonas();
          }
        });

        const defBtn = row.querySelector(".btn-set-def");
        if (defBtn) {
          defBtn.addEventListener("click", async () => {
            await fetch(`/api/v1/user-personas/${encodeURIComponent(p.id)}/default`, { method: "POST" });
            loadSettingsPersonas();
          });
        }

        row.querySelector(".btn-del-persona").addEventListener("click", async () => {
          await fetch(`/api/v1/user-personas/${encodeURIComponent(p.id)}`, { method: "DELETE" });
          loadSettingsPersonas();
        });

        settingsPersonasList.appendChild(row);
      });
    } catch (err) {
      console.error("Failed to load personas:", err);
    }
  }

  // =========================================================================
  // 7. Keyboard Navigation
  // =========================================================================
  function initKeyboardControls() {
    document.addEventListener("keydown", (e) => {
      if (storeModal.classList.contains("open")) {
        if (e.key === "Escape") closeStoreModal();
        return;
      }

      if (personaModal.classList.contains("open")) {
        if (e.key === "Escape") personaModal.classList.remove("open");
        return;
      }

      if (savesModal.classList.contains("open")) {
        if (e.key === "Escape") savesModal.classList.remove("open");
        return;
      }

      if (mindDrawer.classList.contains("open")) {
        if (e.key === "Escape") mindDrawer.classList.remove("open");
        return;
      }

      if (chatScreen.classList.contains("active")) {
        if (e.key === "Escape" && !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) {
          showDashboard(true);
        }
        return;
      }

      if (settingsScreen.classList.contains("active")) {
        if (e.key === "Escape" && !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) {
          showDashboard(true);
        }
        return;
      }

      if (storeScreen.classList.contains("active")) {
        if (e.key === "Escape" && document.activeElement !== storeSearchInput) {
          showDashboard(true);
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
  // 8. Discover Store (Live Chub.ai + Local PNG Import)
  // =========================================================================
  function syncStoreNsfwButton() {
    btnStoreNsfw.dataset.nsfw = String(storeState.nsfw);
    btnStoreNsfw.textContent = storeState.nsfw ? "NSFW On" : "SFW Only";
    btnStoreNsfw.classList.toggle("active-toggle", storeState.nsfw);
  }

  function initStoreControls() {
    btnStoreBack.addEventListener("click", () => showDashboard(true));
    syncStoreNsfwButton();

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
      localStorage.setItem("uchar_nsfw", String(storeState.nsfw));
      setNsfwToggleUi(storeState.nsfw);
      syncStoreNsfwButton();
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

  // =========================================================================
  // 9. Launch Flow (Persona Select -> Saves -> In-Game AI Chat & Mind Drawer)
  // =========================================================================
  function initChatAndLaunchFlow() {
    btnPersonaModalCancel.addEventListener("click", () => personaModal.classList.remove("open"));
    personaModal.addEventListener("click", (e) => {
      if (e.target === personaModal) personaModal.classList.remove("open");
    });

    btnSavesModalBack.addEventListener("click", () => {
      savesModal.classList.remove("open");
      personaModal.classList.add("open");
    });
    savesModal.addEventListener("click", (e) => {
      if (e.target === savesModal) savesModal.classList.remove("open");
    });

    btnNewStorySave.addEventListener("click", createAndOpenConversation);

    btnChatBack.addEventListener("click", () => {
      mindDrawer.classList.remove("open");
      showDashboard(true);
    });

    btnOpenDrawer.addEventListener("click", () => mindDrawer.classList.add("open"));
    btnCloseDrawer.addEventListener("click", () => mindDrawer.classList.remove("open"));

    drawerTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        drawerTabs.forEach((t) => t.classList.remove("active"));
        tab.classList.add("active");
        const target = tab.dataset.dtab;
        drawerPanels.forEach((p) => p.classList.toggle("active", p.id === target));
      });
    });

    formAddAnchor.addEventListener("submit", async () => {
      const fact = inputNewAnchor.value.trim();
      if (!fact || !chatState.conversationId) return;

      const res = await fetch("/api/v1/memory/anchor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversation_id: chatState.conversationId,
          fact,
          is_pinned: true,
        }),
      });
      if (res.ok) {
        inputNewAnchor.value = "";
        refreshMindDrawer();
      }
    });

    btnChatSend.addEventListener("click", sendChatMessage);
    chatTextarea.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendChatMessage();
      }
    });
    chatTextarea.addEventListener("input", () => {
      chatTextarea.style.height = "auto";
      chatTextarea.style.height = `${Math.min(chatTextarea.scrollHeight, 160)}px`;
    });
  }

  async function startLaunchFlow(item) {
    chatState.launchingItem = item;
    personaModalList.innerHTML = `<div class="setting-sub">Loading personas...</div>`;
    personaModal.classList.add("open");

    try {
      const res = await fetch("/api/v1/user-personas");
      let personas = res.ok ? await res.json() : [];
      if (personas.length === 0) {
        personas = [{ id: null, name: "Player", bio: "Default profile" }];
      }

      personaModalList.innerHTML = "";
      personas.forEach((p) => {
        const row = document.createElement("div");
        row.className = "modal-select-row";
        const avatarHtml = p.avatar_path
          ? `<img src="${escapeHtml(p.avatar_path)}" alt="${escapeHtml(p.name)}">`
          : escapeHtml(p.name.slice(0, 2).toUpperCase());

        row.innerHTML = `
          <div class="persona-row-left">
            <div class="persona-avatar">${avatarHtml}</div>
            <div class="modal-select-title">${escapeHtml(p.name)}</div>
          </div>
          <span class="setting-sub">${p.is_default ? "Default" : "Select"}</span>
        `;
        row.addEventListener("click", () => {
          chatState.selectedPersona = p;
          personaModal.classList.remove("open");
          openSavesModal(item, p);
        });
        personaModalList.appendChild(row);
      });
    } catch (err) {
      personaModalList.innerHTML = `<div class="setting-sub">Failed to load personas.</div>`;
    }
  }

  async function openSavesModal(item, persona) {
    savesModalTitle.textContent = item.title;
    savesModalSub.textContent = `Playing as ${persona.name} — resume a chat or start fresh.`;
    savesModalList.innerHTML = `<div class="setting-sub">Loading saves...</div>`;
    savesModal.classList.add("open");

    const param = item.kind === "world"
      ? `world_id=${encodeURIComponent(item.id)}`
      : `character_id=${encodeURIComponent(item.id)}`;

    try {
      const res = await fetch(`/api/v1/conversations?${param}`);
      const saves = res.ok ? await res.json() : [];
      savesModalList.innerHTML = "";

      if (saves.length === 0) {
        savesModalList.innerHTML = `<div class="setting-sub">No existing chats yet. Click "New Chat" to begin.</div>`;
        return;
      }

      saves.forEach((s) => {
        const row = document.createElement("div");
        row.className = "modal-select-row";
        row.innerHTML = `
          <div class="save-row-info">
            <div class="modal-select-title save-title-text">${escapeHtml(s.title)}</div>
            <div class="modal-select-sub">${s.message_count || 0} messages${s.last_message ? " • " + escapeHtml(s.last_message) : ""}</div>
          </div>
          <div class="save-row-actions">
            <button class="sys-action-btn btn-rename-save" title="Rename Chat">Rename</button>
            <button class="sys-action-btn btn-del-save" title="Delete Save">Delete</button>
          </div>
        `;

        row.addEventListener("click", (e) => {
          if (e.target.closest(".save-row-actions") || e.target.closest(".save-rename-input")) return;
          savesModal.classList.remove("open");
          openChatSession(s.id, item, persona);
        });

        row.querySelector(".btn-rename-save").addEventListener("click", (e) => {
          e.stopPropagation();
          const titleEl = row.querySelector(".save-title-text");
          if (row.querySelector(".save-rename-input")) return;

          const input = document.createElement("input");
          input.type = "text";
          input.className = "save-rename-input";
          input.value = s.title;
          titleEl.replaceWith(input);
          input.focus();
          input.select();

          const commitRename = async () => {
            const nextTitle = input.value.trim();
            if (nextTitle && nextTitle !== s.title) {
              await fetch(`/api/v1/conversations/${encodeURIComponent(s.id)}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ title: nextTitle }),
              });
            }
            openSavesModal(item, persona);
          };

          input.addEventListener("keydown", (ev) => {
            if (ev.key === "Enter") {
              ev.preventDefault();
              commitRename();
            } else if (ev.key === "Escape") {
              ev.stopPropagation();
              openSavesModal(item, persona);
            }
          });
          input.addEventListener("blur", commitRename);
        });

        row.querySelector(".btn-del-save").addEventListener("click", async (e) => {
          e.stopPropagation();
          await fetch(`/api/v1/conversations/${encodeURIComponent(s.id)}`, { method: "DELETE" });
          openSavesModal(item, persona);
        });

        savesModalList.appendChild(row);
      });
    } catch (err) {
      savesModalList.innerHTML = `<div class="setting-sub">Failed to load saves.</div>`;
    }
  }

  async function createAndOpenConversation() {
    const item = chatState.launchingItem;
    const persona = chatState.selectedPersona;
    if (!item || !persona) return;

    const existingCount = savesModalList.querySelectorAll(".modal-select-row").length;
    const isWorld = item.kind === "world";
    const res = await fetch("/api/v1/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: item.kind,
        character_id: isWorld ? null : item.id,
        world_id: isWorld ? item.id : null,
        user_persona_id: persona.id,
        title: `Session ${existingCount + 1}`,
      }),
    });

    if (res.ok) {
      const created = await res.json();
      savesModal.classList.remove("open");
      openChatSession(created.id, item, persona);
    }
  }

  async function openChatSession(conversationId, item, persona) {
    triggerWaveSurge(1.25, 1);
    chatState.conversationId = conversationId;
    chatState.characterName = item.title;
    chatState.playerName = persona.name || "Player";
    chatState.isStreaming = false;

    chatHeaderTitle.textContent = item.title;
    chatHeaderSub.textContent = `Playing as ${chatState.playerName}`;
    chatSpeedStat.textContent = "";

    if (item.cover) {
      chatHeaderAvatar.src = item.cover;
      chatHeaderAvatar.classList.remove("hidden");
    } else {
      chatHeaderAvatar.classList.add("hidden");
    }

    showScreen(chatScreen);
    chatMessagesList.innerHTML = `<div class="chat-empty-state">Loading conversation...</div>`;

    const res = await fetch(`/api/v1/conversations/${encodeURIComponent(conversationId)}`);
    if (!res.ok) {
      chatMessagesList.innerHTML = `<div class="chat-empty-state">Failed to load conversation.</div>`;
      return;
    }

    const data = await res.json();
    renderChatMessages(data.messages || []);
    renderMindDrawerData(data.drawer || {});
    chatTextarea.focus();
  }

  function renderChatMessages(messages) {
    chatMessagesList.innerHTML = "";
    if (messages.length === 0) {
      chatMessagesList.innerHTML = `<div class="chat-empty-state">Session ready. Send a message below to begin.</div>`;
      return;
    }
    messages.forEach((m) =>
      appendChatBubble(m.sender, m.speaker_name, m.content, m.id, m.swipes || [m.content], m.swipe_index || 0)
    );
    scrollChatBottom();
  }

  function appendChatBubble(sender, speaker, text, messageId = null, swipes = null, swipeIndex = 0) {
    const empty = chatMessagesList.querySelector(".chat-empty-state");
    if (empty) empty.remove();

    const el = document.createElement("div");
    el.className = `chat-msg ${sender === "user" ? "user" : "character"}`;
    if (messageId) el.dataset.msgId = String(messageId);
    el._rawText = text;
    el._swipes = Array.isArray(swipes) && swipes.length > 0 ? swipes : [text];
    el._swipeIndex = swipeIndex || 0;

    const header = document.createElement("div");
    header.className = "chat-msg-header";

    const label = document.createElement("div");
    label.className = "chat-msg-speaker";
    label.textContent = speaker || (sender === "user" ? chatState.playerName : chatState.characterName);

    const actions = document.createElement("div");
    actions.className = "chat-msg-actions";

    // Edit button (available on BOTH user and AI messages)
    const editBtn = document.createElement("button");
    editBtn.className = "chat-msg-action-btn";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => startInlineMessageEdit(el, body));
    actions.appendChild(editBtn);

    // Regenerate button (on AI messages)
    if (sender !== "user") {
      const regenBtn = document.createElement("button");
      regenBtn.className = "chat-msg-action-btn";
      regenBtn.textContent = "Regenerate";
      regenBtn.addEventListener("click", () => regenerateLastResponse(el, body));
      actions.appendChild(regenBtn);
    }

    // Delete button (on BOTH user and AI messages)
    const delBtn = document.createElement("button");
    delBtn.className = "chat-msg-action-btn";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", async () => {
      const id = el.dataset.msgId;
      if (id) {
        await fetch(`/api/v1/messages/${encodeURIComponent(id)}`, { method: "DELETE" });
      }
      el.remove();
    });
    actions.appendChild(delBtn);

    header.appendChild(label);
    header.appendChild(actions);

    const body = document.createElement("div");
    body.className = "chat-msg-body";
    body.innerHTML = formatRoleplayText(text);

    el.appendChild(header);
    el.appendChild(body);

    if (sender !== "user") {
      renderSwipeBar(el, body);
    }

    chatMessagesList.appendChild(el);
    return { el, body };
  }

  function renderSwipeBar(el, body) {
    const existing = el.querySelector(".chat-swipe-bar");
    if (existing) existing.remove();

    const swipes = el._swipes || [];
    if (swipes.length <= 1) return;

    const bar = document.createElement("div");
    bar.className = "chat-swipe-bar";

    const prevBtn = document.createElement("button");
    prevBtn.className = "swipe-arrow-btn";
    prevBtn.textContent = "‹";
    prevBtn.disabled = el._swipeIndex <= 0;

    const counter = document.createElement("span");
    counter.className = "swipe-counter";
    counter.textContent = `${el._swipeIndex + 1} / ${swipes.length}`;

    const nextBtn = document.createElement("button");
    nextBtn.className = "swipe-arrow-btn";
    nextBtn.textContent = "›";
    nextBtn.disabled = el._swipeIndex >= swipes.length - 1;

    const doSwipe = async (targetIdx) => {
      const id = el.dataset.msgId;
      if (!id || targetIdx < 0 || targetIdx >= swipes.length) return;
      const res = await fetch(`/api/v1/messages/${encodeURIComponent(id)}/swipe`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ swipe_index: targetIdx }),
      });
      if (res.ok) {
        const data = await res.json();
        el._swipes = data.swipes;
        el._swipeIndex = data.swipe_index;
        el._rawText = data.content;
        body.innerHTML = formatRoleplayText(data.content);
        renderSwipeBar(el, body);
      }
    };

    prevBtn.addEventListener("click", () => doSwipe(el._swipeIndex - 1));
    nextBtn.addEventListener("click", () => doSwipe(el._swipeIndex + 1));

    bar.appendChild(prevBtn);
    bar.appendChild(counter);
    bar.appendChild(nextBtn);
    el.appendChild(bar);
  }

  function startInlineMessageEdit(el, body) {
    if (el.querySelector(".chat-edit-area")) return;

    const currentText = el._rawText || body.textContent || "";
    const area = document.createElement("textarea");
    area.className = "chat-edit-area";
    area.rows = Math.min(Math.max(currentText.split("\n").length + 1, 3), 12);
    area.value = currentText;

    const bar = document.createElement("div");
    bar.className = "chat-edit-bar";

    const cancelBtn = document.createElement("button");
    cancelBtn.className = "sys-action-btn";
    cancelBtn.textContent = "Cancel";

    const saveBtn = document.createElement("button");
    saveBtn.className = "btn-console-primary btn-compact";
    saveBtn.textContent = "Save";

    bar.appendChild(cancelBtn);
    bar.appendChild(saveBtn);

    body.innerHTML = "";
    body.appendChild(area);
    body.appendChild(bar);
    area.focus();

    const finishCancel = () => {
      body.innerHTML = formatRoleplayText(el._rawText || currentText);
    };

    const finishSave = async () => {
      const updated = area.value.trim();
      if (!updated) return;
      const id = el.dataset.msgId;
      if (id) {
        const res = await fetch(`/api/v1/messages/${encodeURIComponent(id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: updated }),
        });
        if (res.ok) {
          const data = await res.json();
          el._swipes = data.swipes;
          el._swipeIndex = data.swipe_index;
        }
      }
      el._rawText = updated;
      body.innerHTML = formatRoleplayText(updated);
    };

    cancelBtn.addEventListener("click", finishCancel);
    saveBtn.addEventListener("click", finishSave);
    area.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        finishCancel();
      } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        finishSave();
      }
    });
  }

  function scrollChatBottom() {
    chatMessagesScroll.scrollTop = chatMessagesScroll.scrollHeight;
  }

  async function regenerateLastResponse(targetEl, targetBody) {
    if (chatState.isStreaming || !chatState.conversationId) return;
    if (targetEl && targetEl === chatMessagesList.lastElementChild) {
      await streamAssistantReply("", true, targetEl, targetBody, null);
    }
  }

  async function sendChatMessage() {
    if (chatState.isStreaming || !chatState.conversationId) return;
    const text = chatTextarea.value.trim();
    if (!text) return;

    chatTextarea.value = "";
    chatTextarea.style.height = "auto";
    const { el: userEl } = appendChatBubble("user", chatState.playerName, text);
    scrollChatBottom();

    await streamAssistantReply(text, false, null, null, userEl);
  }

  async function streamAssistantReply(userText, isRegenerate, existingEl = null, existingBody = null, userEl = null) {
    chatState.isStreaming = true;
    btnChatSend.disabled = true;

    let el, body;
    if (isRegenerate && existingEl && existingBody) {
      el = existingEl;
      body = existingBody;
      body.innerHTML = "";
    } else {
      const created = appendChatBubble("character", chatState.characterName, "");
      el = created.el;
      body = created.body;
    }

    const cursor = document.createElement("span");
    cursor.className = "chat-cursor";
    body.appendChild(cursor);
    scrollChatBottom();

    const temperature = parseFloat(localStorage.getItem("uchar_temperature") || "0.85");
    const maxTokens = parseInt(localStorage.getItem("uchar_max_tokens") || "320", 10);

    const startTime = performance.now();
    let tokenCount = 0;
    let rawText = "";

    try {
      const response = await fetch("/api/v1/chat/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversation_id: chatState.conversationId,
          message: userText,
          temperature,
          max_tokens: maxTokens,
          regenerate: isRegenerate,
        }),
      });

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split("\n\n");
        buffer = parts.pop();

        for (const part of parts) {
          if (!part.startsWith("data: ")) continue;
          const payloadStr = part.slice(6).trim();
          if (!payloadStr) continue;

          const data = JSON.parse(payloadStr);
          if (data.user_message_id && userEl) {
            userEl.dataset.msgId = String(data.user_message_id);
          } else if (data.error) {
            rawText += `\n[Error: ${data.error}]`;
            body.innerHTML = formatRoleplayText(rawText);
          } else if (data.replace) {
            rawText = data.replace;
            body.innerHTML = formatRoleplayText(rawText);
          } else if (data.token) {
            rawText += data.token;
            tokenCount += 1;
            body.innerHTML = formatRoleplayText(rawText);
            body.appendChild(cursor);
            scrollChatBottom();
          } else if (data.done) {
            if (data.message_id) el.dataset.msgId = String(data.message_id);
            el._rawText = rawText;
            if (Array.isArray(data.swipes)) {
              el._swipes = data.swipes;
              el._swipeIndex = data.swipe_index || 0;
              renderSwipeBar(el, body);
            }
          }
        }
      }

      const elapsedSec = (performance.now() - startTime) / 1000;
      if (tokenCount > 0 && elapsedSec > 0) {
        chatSpeedStat.textContent = `${(tokenCount / elapsedSec).toFixed(1)} tok/s`;
      }
    } catch (err) {
      body.textContent = `${rawText}\n[Connection error — ensure RTX 4070 inference server is running on port 8080]`;
    } finally {
      cursor.remove();
      chatState.isStreaming = false;
      btnChatSend.disabled = false;
      chatTextarea.focus();
    }
  }

  async function refreshMindDrawer() {
    if (!chatState.conversationId) return;
    const res = await fetch(`/api/v1/conversations/${encodeURIComponent(chatState.conversationId)}`);
    if (res.ok) {
      const data = await res.json();
      renderMindDrawerData(data.drawer || {});
    }
  }

  function renderMindDrawerData(drawer) {
    drawerAnchorsList.innerHTML = "";
    const anchors = drawer.tier1_anchors || [];
    if (anchors.length === 0) {
      drawerAnchorsList.innerHTML = `<div class="setting-sub">No pinned anchors yet.</div>`;
    } else {
      anchors.forEach((a) => {
        const item = document.createElement("div");
        item.className = "drawer-item";
        item.innerHTML = `
          <div class="drawer-item-text">${escapeHtml(a.fact)}</div>
          <button class="sys-action-btn btn-del-anchor" style="padding: 4px 10px; font-size: 11px;">Delete</button>
        `;
        item.querySelector(".btn-del-anchor").addEventListener("click", async () => {
          await fetch(`/api/v1/memory/anchor/${a.id}`, { method: "DELETE" });
          refreshMindDrawer();
        });
        drawerAnchorsList.appendChild(item);
      });
    }

    drawerEpisodesList.innerHTML = "";
    const episodes = drawer.tier3_episodes || [];
    if (episodes.length === 0) {
      drawerEpisodesList.innerHTML = `<div class="setting-sub">No consolidated chapters yet.</div>`;
    } else {
      episodes.forEach((ep) => {
        const item = document.createElement("div");
        item.className = "drawer-item";
        item.innerHTML = `<div class="drawer-item-text"><strong>Chapter ${ep.chapter_index}:</strong> ${escapeHtml(ep.summary)}</div>`;
        drawerEpisodesList.appendChild(item);
      });
    }
  }

  // Utility: Format *actions* and [lore brackets] safely after HTML escaping
  function formatRoleplayText(str) {
    if (!str) return "";
    let safe = escapeHtml(str);
    safe = safe.replace(/\[([^\[\]\n]+)\]/g, '<span class="msg-lore">[$1]</span>');
    safe = safe.replace(/\*([^\*\n]+)\*/g, '<span class="msg-action">$1</span>');
    return safe;
  }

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
