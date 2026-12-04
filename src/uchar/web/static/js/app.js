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
  const creatorScreen = document.getElementById("creator-screen");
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

  // Lock screen & top system bar elements
  const passkeyInput = document.getElementById("passkey-input");
  const btnUnlock = document.getElementById("btn-unlock");
  const loginError = document.getElementById("login-error");
  const sysBar = document.getElementById("sys-bar");
  const consoleMain = document.getElementById("console-main");
  const btnLockSystem = document.getElementById("btn-lock-system");
  const sysDate = document.getElementById("sys-date");
  const sysClock = document.getElementById("sys-clock");
  const sysEngineDot = document.getElementById("sys-engine-dot");
  const sysVramText = document.getElementById("sys-vram-text");
  const psTopMenu = document.getElementById("ps-top-menu");
  const psTopActions = document.getElementById("ps-top-actions");
  const psTopFnItems = Array.from(document.querySelectorAll(".ps-fn-item"));
  const sysMenuConfirm = document.getElementById("sys-menu-confirm");
  const sysConfirmTitle = document.getElementById("sys-confirm-title");
  const sysConfirmText = document.getElementById("sys-confirm-text");
  const btnSysConfirmYes = document.getElementById("btn-sys-confirm-yes");
  const btnSysConfirmNo = document.getElementById("btn-sys-confirm-no");
  const btnTopMenuClose = document.getElementById("btn-top-menu-close");
  const sysMenuTime = document.getElementById("sys-menu-time");
  const sysMenuFullDate = document.getElementById("sys-menu-full-date");
  const sysMenuDot = document.getElementById("sys-menu-dot");
  const sysMenuHwMeta = document.getElementById("sys-menu-hw-meta");
  const powerOverlay = document.getElementById("power-state-overlay");
  const powerOverlaySpinner = document.getElementById("power-overlay-spinner");
  const powerOverlayBadge = document.getElementById("power-overlay-badge");
  const powerOverlayTitle = document.getElementById("power-overlay-title");
  const powerOverlayDesc = document.getElementById("power-overlay-desc");
  const powerOverlayActions = document.getElementById("power-overlay-actions");
  const btnPowerReconnect = document.getElementById("btn-power-reconnect");

  // Settings: Storage & System Update elements
  const storageMountLabel = document.getElementById("storage-mount-label");
  const storageSummaryLabel = document.getElementById("storage-summary-label");
  const storageFreeLabel = document.getElementById("storage-free-label");
  const storageBar = document.getElementById("storage-bar");
  const storageBreakdownList = document.getElementById("storage-breakdown-list");
  const btnClearCache = document.getElementById("btn-clear-cache");
  const btnRefreshStorage = document.getElementById("btn-refresh-storage");
  const storageStatusMsg = document.getElementById("storage-status-msg");
  const updateCurrentVersion = document.getElementById("update-current-version");
  const updateCurrentMeta = document.getElementById("update-current-meta");
  const updateStatusBadge = document.getElementById("update-status-badge");
  const btnCheckUpdates = document.getElementById("btn-check-updates");
  const updateResultBox = document.getElementById("update-result-box");
  const updateResultTitle = document.getElementById("update-result-title");
  const updateChangelogList = document.getElementById("update-changelog-list");
  const updateProgressWrap = document.getElementById("update-progress-wrap");
  const updateProgressBar = document.getElementById("update-progress-bar");
  const btnApplyUpdate = document.getElementById("btn-apply-update");
  const updateApplyMsg = document.getElementById("update-apply-msg");

  // Dashboard carousel & detail hub
  const carouselTrack = document.getElementById("card-carousel");
  const detailType = document.getElementById("detail-type");
  const detailTitle = document.getElementById("detail-title");
  const detailDesc = document.getElementById("detail-desc");
  const btnPrimaryAction = document.getElementById("btn-primary-action");
  const btnSecondaryAction = document.getElementById("btn-secondary-action");
  const btnDiveDetails = document.getElementById("btn-dive-details");

  // PS4 Dive-Down Details sheet elements
  const psDetailsSheet = document.getElementById("ps-details-sheet");
  const psDetailsScroll = document.getElementById("ps-details-scroll");
  const btnDiveUp = document.getElementById("btn-dive-up");
  const detailsHeroPoster = document.getElementById("details-hero-poster");
  const detailsHeroType = document.getElementById("details-hero-type");
  const detailsHeroTitle = document.getElementById("details-hero-title");
  const detailsHeroStats = document.getElementById("details-hero-stats");
  const btnDetailsLaunch = document.getElementById("btn-details-launch");
  const btnDetailsNewSave = document.getElementById("btn-details-new-save");
  const btnDetailsRemove = document.getElementById("btn-details-remove");
  const detailsSavesCount = document.getElementById("details-saves-count");
  const detailsSavesGrid = document.getElementById("details-saves-grid");
  const detailsOverviewHeading = document.getElementById("details-overview-heading");
  const detailsPromptLabel = document.getElementById("details-prompt-label");
  const detailsPromptText = document.getElementById("details-prompt-text");
  const detailsTraitsCard = document.getElementById("details-traits-card");
  const detailsTraitsLabel = document.getElementById("details-traits-label");
  const detailsTraitsWrap = document.getElementById("details-traits-wrap");
  const detailsExtraCard = document.getElementById("details-extra-card");
  const detailsExtraLabel = document.getElementById("details-extra-label");
  const detailsExtraText = document.getElementById("details-extra-text");
  const detailsMemoryCard = document.getElementById("details-memory-card");
  const detailsMemoryList = document.getElementById("details-memory-list");
  const diveDownLabel = btnDiveDetails ? btnDiveDetails.querySelector(".dive-down-label") : null;

  // Creator Studio elements
  const btnCreatorBack = document.getElementById("btn-creator-back");
  const creatorForm = document.getElementById("creator-form");
  const creatorKindButtons = document.querySelectorAll("#creator-kind-toggle .seg-btn");
  const creatorNameLabel = document.getElementById("creator-name-label");
  const creatorName = document.getElementById("creator-name");
  const creatorCharFields = document.getElementById("creator-char-fields");
  const creatorWorldFields = document.getElementById("creator-world-fields");
  const creatorTraits = document.getElementById("creator-traits");
  const creatorPrompt = document.getElementById("creator-prompt");
  const creatorScenario = document.getElementById("creator-scenario");
  const creatorFirstMes = document.getElementById("creator-first-mes");
  const creatorWorldDesc = document.getElementById("creator-world-desc");
  const creatorNarratorPrompt = document.getElementById("creator-narrator-prompt");
  const creatorWorldRules = document.getElementById("creator-world-rules");
  const creatorCoverInput = document.getElementById("creator-cover-input");
  const creatorCoverLabel = document.getElementById("creator-cover-label");
  const btnCreatorClearCover = document.getElementById("btn-creator-clear-cover");
  const creatorPreviewCard = document.getElementById("creator-preview-card");
  const creatorPreviewImg = document.getElementById("creator-preview-img");
  const creatorPreviewScrim = document.getElementById("creator-preview-scrim");
  const creatorPreviewPlaceholder = document.getElementById("creator-preview-placeholder");
  const creatorPreviewInitials = document.getElementById("creator-preview-initials");
  const creatorPreviewTitle = document.getElementById("creator-preview-title");
  const btnCreatorSubmit = document.getElementById("btn-creator-submit");
  const btnCreatorReset = document.getElementById("btn-creator-reset");
  const creatorStatusMsg = document.getElementById("creator-status-msg");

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

  let activeDetailsItem = null;

  let creatorState = {
    kind: "character",
    coverDataUrl: null,
  };

  let pendingPowerAction = null;
  let topMenuFocusIndex = 0;
  let lastSystemInfo = {
    gpu: "RTX 4070",
    version: "v0.2.0",
    commit: "e27430c",
    branch: "main",
    repo_url: "https://github.com/Ghost3379/uChar",
  };

  // Initialize subsystems
  initClock();
  initSystemMenu();
  initAppearance();
  initPs3Wave();
  initSettingsControls();
  initLockScreen();
  initKeyboardControls();
  initStoreControls();
  initCreatorControls();
  initDetailsDrawerControls();
  initChatAndLaunchFlow();

  // =========================================================================
  // 1. Detailed Clock & Date + PS4 Top Function Area (↑)
  // =========================================================================
  function initClock() {
    function update() {
      const now = new Date();
      sysClock.textContent = now.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });

      if (sysDate) {
        sysDate.textContent = now.toLocaleDateString([], {
          weekday: "short",
          month: "short",
          day: "numeric",
        });
      }

      if (sysMenuTime) {
        sysMenuTime.textContent = now.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        });
      }

      if (sysMenuFullDate) {
        sysMenuFullDate.textContent = now.toLocaleDateString([], {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        });
      }
    }

    update();
    setInterval(update, 1000);
  }

  function showTopConfirm(action) {
    pendingPowerAction = action;
    const isShutdown = action === "shutdown";
    if (sysConfirmTitle) {
      sysConfirmTitle.textContent = isShutdown ? "Shutdown AI & Server?" : "Restart AI & Server?";
    }
    if (sysConfirmText) {
      sysConfirmText.textContent = isShutdown
        ? "Stops uChar AI & web server only — your host PC stays running."
        : "Cycles the AI engine & uChar backend — your host PC stays running.";
    }
    if (btnSysConfirmYes) {
      btnSysConfirmYes.textContent = isShutdown ? "Shutdown Server" : "Restart Server";
      btnSysConfirmYes.className = isShutdown ? "btn-danger-solid" : "btn-console-primary btn-compact";
    }
    if (psTopActions) psTopActions.classList.add("hidden");
    if (sysMenuConfirm) sysMenuConfirm.classList.remove("hidden");
  }

  function hideTopConfirm() {
    pendingPowerAction = null;
    if (sysMenuConfirm) sysMenuConfirm.classList.add("hidden");
    if (psTopActions) psTopActions.classList.remove("hidden");
  }

  function triggerTopFn(fnKey) {
    if (fnKey === "github") {
      window.open(lastSystemInfo.repo_url || "https://github.com/Ghost3379/uChar", "_blank", "noopener,noreferrer");
    } else if (fnKey === "logout") {
      sessionStorage.removeItem("uchar_unlocked");
      showLockScreen();
    } else if (fnKey === "restart") {
      showTopConfirm("restart");
    } else if (fnKey === "shutdown") {
      showTopConfirm("shutdown");
    }
  }

  function setTopMenuFocus(idx) {
    if (!psTopFnItems.length) return;
    topMenuFocusIndex = Math.max(0, Math.min(idx, psTopFnItems.length - 1));
    psTopFnItems.forEach((el, i) => {
      el.classList.toggle("focused", i === topMenuFocusIndex);
    });
  }

  function openSystemMenu() {
    if (!psTopMenu || dashboardScreen.classList.contains("top-menu-open")) return;
    closeDetailsDrawer(true);
    triggerWaveSurge(0.65, -1);
    dashboardScreen.classList.add("top-menu-open");
    psTopMenu.setAttribute("aria-hidden", "false");
    hideTopConfirm();
    setTopMenuFocus(topMenuFocusIndex);
    refreshSystemStatus();
  }

  function closeSystemMenu(silent = false) {
    if (!psTopMenu || !dashboardScreen.classList.contains("top-menu-open")) return;
    if (!silent) triggerWaveSurge(0.55, 1);
    dashboardScreen.classList.remove("top-menu-open");
    psTopMenu.setAttribute("aria-hidden", "true");
    hideTopConfirm();
  }

  function formatUptime(sec) {
    if (typeof sec !== "number" || sec < 0) return "";
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    if (h > 0) return `${h}h ${m}m uptime`;
    return `${Math.max(1, m)}m uptime`;
  }

  async function refreshSystemStatus() {
    try {
      const res = await fetch("/api/v1/system/status");
      if (!res.ok) throw new Error("offline");
      const info = await res.json();
      lastSystemInfo = { ...lastSystemInfo, ...info };
      const online = info.status === "online";

      if (sysVramText) sysVramText.textContent = info.gpu || "RTX 4070";
      [sysEngineDot, sysMenuDot].forEach((dot) => {
        if (!dot) return;
        dot.classList.remove("warn", "offline");
        if (!online) dot.classList.add("warn");
      });
      if (sysMenuHwMeta) {
        const up = formatUptime(info.uptime_seconds);
        sysMenuHwMeta.textContent = [info.gpu || "RTX 4070", online ? "Online" : "Standby", up].filter(Boolean).join(" · ");
      }
      if (updateCurrentVersion && info.version) {
        updateCurrentVersion.textContent = `uChar ${info.version}`;
      }
      if (updateCurrentMeta && info.commit) {
        updateCurrentMeta.textContent = `Branch ${info.branch || "main"} · Commit ${info.commit} · Ghost3379/uChar`;
      }
      return true;
    } catch {
      [sysEngineDot, sysMenuDot].forEach((dot) => {
        if (!dot) return;
        dot.classList.remove("warn");
        dot.classList.add("offline");
      });
      if (sysMenuHwMeta) sysMenuHwMeta.textContent = "Server Offline";
      return false;
    }
  }

  function initSystemMenu() {
    if (!sysBar || !psTopMenu) return;

    sysBar.addEventListener("click", () => {
      if (dashboardScreen.classList.contains("details-open")) {
        closeDetailsDrawer();
      } else {
        openSystemMenu();
      }
    });

    if (btnTopMenuClose) {
      btnTopMenuClose.addEventListener("click", () => closeSystemMenu());
    }

    if (consoleMain) {
      consoleMain.addEventListener("click", (e) => {
        if (dashboardScreen.classList.contains("top-menu-open")) {
          e.stopPropagation();
          closeSystemMenu();
        }
      }, true);
    }

    psTopFnItems.forEach((el, idx) => {
      el.addEventListener("mouseenter", () => setTopMenuFocus(idx));
      el.addEventListener("click", () => {
        setTopMenuFocus(idx);
        triggerTopFn(el.dataset.fn);
      });
    });

    if (btnSysConfirmNo) {
      btnSysConfirmNo.addEventListener("click", hideTopConfirm);
    }

    if (btnSysConfirmYes) {
      btnSysConfirmYes.addEventListener("click", async () => {
        const action = pendingPowerAction;
        closeSystemMenu(true);
        if (!action) return;
        await executePowerAction(action);
      });
    }

    if (btnPowerReconnect) {
      btnPowerReconnect.addEventListener("click", async () => {
        powerOverlaySpinner.classList.remove("stopped");
        powerOverlayTitle.textContent = "Reconnecting to uChar...";
        powerOverlayDesc.textContent = "Checking AI engine and web server availability.";
        powerOverlayActions.classList.add("hidden");

        setTimeout(async () => {
          const ok = await refreshSystemStatus();
          if (ok) {
            powerOverlay.classList.remove("open");
            powerOverlay.setAttribute("aria-hidden", "true");
            triggerWaveSurge(1.0, 1);
          } else {
            powerOverlaySpinner.classList.add("stopped");
            powerOverlayTitle.textContent = "Server Still Offline";
            powerOverlayDesc.textContent = "Start the uChar server on your host machine, then click Reconnect.";
            powerOverlayActions.classList.remove("hidden");
          }
        }, 700);
      });
    }

    refreshSystemStatus();
  }

  async function executePowerAction(action) {
    const isShutdown = action === "shutdown";
    triggerWaveSurge(1.1, -1);

    [sysEngineDot, sysMenuDot].forEach((dot) => {
      if (!dot) return;
      dot.classList.remove("warn", "offline");
      dot.classList.add(isShutdown ? "offline" : "warn");
    });

    powerOverlayBadge.textContent = "UCHAR AI & SERVER";
    powerOverlaySpinner.classList.toggle("stopped", isShutdown);
    powerOverlayTitle.textContent = isShutdown
      ? "uChar Server Shut Down"
      : "Restarting AI & Server...";
    powerOverlayDesc.textContent = isShutdown
      ? "The AI inference engine and uChar web server have been stopped. Your host PC is still running."
      : "Cycling the AI inference engine and uChar backend. Your host PC remains untouched.";
    powerOverlayActions.classList.toggle("hidden", !isShutdown);
    powerOverlay.classList.add("open");
    powerOverlay.setAttribute("aria-hidden", "false");

    try {
      const endpoint = isShutdown ? "/api/v1/system/shutdown" : "/api/v1/system/restart";
      await fetch(endpoint, { method: "POST" });
    } catch {
      // Expected if real server closes the connection mid-request
    }

    if (!isShutdown) {
      // Poll until server comes back online
      setTimeout(async () => {
        const ok = await refreshSystemStatus();
        if (ok) {
          powerOverlay.classList.remove("open");
          powerOverlay.setAttribute("aria-hidden", "true");
          triggerWaveSurge(1.0, 1);
        } else {
          powerOverlayActions.classList.remove("hidden");
        }
      }, 1800);
    }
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
      if (e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        handleUnlock();
      }
    });
  }

  async function handleUnlock() {
    const inputVal = passkeyInput.value.trim();
    if (!inputVal) return;

    let isValid = false;
    try {
      const res = await fetch("/api/v1/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passkey: inputVal }),
      });
      if (res.ok) {
        const data = await res.json();
        isValid = Boolean(data.valid);
      } else {
        isValid = inputVal === (localStorage.getItem("uchar_passkey") || DEFAULT_PASSKEY);
      }
    } catch (_) {
      isValid = inputVal === (localStorage.getItem("uchar_passkey") || DEFAULT_PASSKEY);
    }

    if (isValid) {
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
    [lockScreen, dashboardScreen, settingsScreen, storeScreen, creatorScreen, chatScreen].forEach((s) => s.classList.remove("active"));
    target.classList.add("active");
  }

  async function showDashboard(isClosingApp = false, focusId = null) {
    closeSystemMenu(true);
    closeDetailsDrawer(true);
    if (isClosingApp) triggerWaveSurge(1.15, -1);
    showScreen(dashboardScreen);
    await loadLibraryRibbon(focusId);
  }

  function showLockScreen() {
    closeSystemMenu(true);
    closeDetailsDrawer(true);
    closeStoreModal();
    triggerWaveSurge(0.9, -1);
    showScreen(lockScreen);
    loginError.textContent = "";
    passkeyInput.value = "";
    passkeyInput.focus();
  }

  function showSettings(panelId = null) {
    closeSystemMenu(true);
    closeDetailsDrawer(true);
    triggerWaveSurge(1.2, 1);
    showScreen(settingsScreen);
    if (panelId) {
      activateSettingsPanel(panelId);
    }
    loadSettingsPersonas();
    loadStorageTelemetry();
    refreshSystemStatus();
  }

  function openSettingsPanel(panelId) {
    showSettings(panelId);
  }

  function activateSettingsPanel(targetId) {
    settingsNavItems.forEach((b) => b.classList.toggle("active", b.dataset.panel === targetId));
    settingsPanels.forEach((p) => p.classList.toggle("active", p.id === targetId));
    if (targetId === "panel-storage") loadStorageTelemetry();
    if (targetId === "panel-updates") refreshSystemStatus();
  }

  function showStore() {
    closeSystemMenu(true);
    closeDetailsDrawer(true);
    triggerWaveSurge(1.2, 1);
    showScreen(storeScreen);
    syncStoreNsfwButton();
    if (!storeState.loadedOnce) {
      storeState.loadedOnce = true;
      fetchStoreCards();
    }
  }

  function showCreator() {
    closeSystemMenu(true);
    closeDetailsDrawer(true);
    triggerWaveSurge(1.2, 1);
    showScreen(creatorScreen);
    creatorStatusMsg.textContent = "";
    creatorName.focus();
  }

  // =========================================================================
  // 5. Main Horizontal Ribbon
  // =========================================================================
  async function loadLibraryRibbon(focusId = null) {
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
      {
        kind: "create",
        id: "card-create",
        badge: "Studio",
        typeLabel: "CREATOR STUDIO",
        title: "Create",
        desc: "Build your own Character Persona or open Situation / World from scratch with custom cover art, rules, and opening scenes.",
        actionLabel: "Open Studio",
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
        raw: w,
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
        raw: c,
      })),
    ];

    renderRibbon();
    if (focusId) {
      const foundIdx = libraryItems.findIndex((it) => it.id === focusId);
      if (foundIdx !== -1) selectedIndex = foundIdx;
    }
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
      } else if (item.kind === "create") {
        card.innerHTML = `
          <div class="card-art">
            <svg viewBox="0 0 24 24" class="card-icon" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="4"></rect>
              <line x1="12" y1="8" x2="12" y2="16"></line>
              <line x1="8" y1="12" x2="16" y2="12"></line>
            </svg>
          </div>
          <div class="card-footer-label">${escapeHtml(item.title)}</div>
        `;
      } else if (item.cover) {
        card.innerHTML = `
          <img src="${escapeHtml(item.cover)}" alt="${escapeHtml(item.title)}" class="card-cover-img">
          <div class="card-cover-scrim"></div>
          <div class="card-footer-label">${escapeHtml(item.title)}</div>
        `;
      } else {
        const initials = item.title.slice(0, 2).toUpperCase();
        card.innerHTML = `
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

    if (item.kind === "character" || item.kind === "world") {
      btnSecondaryAction.classList.remove("hidden");
      btnDiveDetails.classList.remove("hidden");
      if (diveDownLabel) diveDownLabel.textContent = "Details & Story Saves";
      updateDiveCueCount(item);
    } else {
      btnSecondaryAction.classList.add("hidden");
      btnDiveDetails.classList.add("hidden");
    }
  }

  async function updateDiveCueCount(item) {
    if (!diveDownLabel) return;
    try {
      const param =
        item.kind === "world"
          ? `world_id=${encodeURIComponent(item.id)}`
          : `character_id=${encodeURIComponent(item.id)}`;
      const res = await fetch(`/api/v1/conversations?${param}`);
      if (!res.ok) return;
      const saves = await res.json();
      if (libraryItems[selectedIndex]?.id !== item.id) return;
      if (saves.length > 0) {
        diveDownLabel.textContent = `${saves.length} Story ${saves.length === 1 ? "Save" : "Saves"} · Details`;
      } else {
        diveDownLabel.textContent = "Details & Story Saves";
      }
    } catch {}
  }

  function activateSelectedItem() {
    const item = libraryItems[selectedIndex];
    if (!item) return;

    if (item.kind === "settings") {
      showSettings();
    } else if (item.kind === "discover") {
      showStore();
    } else if (item.kind === "create") {
      showCreator();
    } else {
      startLaunchFlow(item);
    }
  }

  btnPrimaryAction.addEventListener("click", activateSelectedItem);

  async function removeLibraryItem(item) {
    if (!item || (item.kind !== "character" && item.kind !== "world")) return;
    const endpoint =
      item.kind === "world"
        ? `/api/v1/worlds/${encodeURIComponent(item.id)}`
        : `/api/v1/characters/${encodeURIComponent(item.id)}`;
    const res = await fetch(endpoint, { method: "DELETE" });
    if (res.ok) {
      closeDetailsDrawer(true);
      await loadLibraryRibbon();
    }
  }

  btnSecondaryAction.addEventListener("click", async () => {
    await removeLibraryItem(libraryItems[selectedIndex]);
  });

  // =========================================================================
  // 6. Settings Screen Logic
  // =========================================================================
  function initSettingsControls() {
    btnSettingsBack.addEventListener("click", () => showDashboard(true));

    // Left category tabs
    settingsNavItems.forEach((btn) => {
      btn.addEventListener("click", () => {
        activateSettingsPanel(btn.dataset.panel);
      });
    });

    // Storage Manager controls
    if (btnRefreshStorage) {
      btnRefreshStorage.addEventListener("click", () => loadStorageTelemetry());
    }
    if (btnClearCache) {
      btnClearCache.addEventListener("click", async () => {
        btnClearCache.disabled = true;
        storageStatusMsg.textContent = "Clearing cache...";
        try {
          const res = await fetch("/api/v1/system/storage/clear-cache", { method: "POST" });
          const data = await res.json();
          storageStatusMsg.textContent = res.ok
            ? `Cleared ${data.freed_mb || 0} MB cache.`
            : "Could not clear cache.";
          await loadStorageTelemetry();
        } catch {
          storageStatusMsg.textContent = "Server unreachable.";
        } finally {
          btnClearCache.disabled = false;
        }
      });
    }

    // System Update Manager controls
    if (btnCheckUpdates) {
      btnCheckUpdates.addEventListener("click", async () => {
        btnCheckUpdates.disabled = true;
        updateStatusBadge.className = "ps-update-badge";
        updateStatusBadge.textContent = "Checking...";
        updateApplyMsg.textContent = "";
        try {
          const res = await fetch("/api/v1/system/update/check");
          const data = await res.json();
          if (updateCurrentVersion) updateCurrentVersion.textContent = `uChar ${data.current_version}`;
          if (updateCurrentMeta) {
            updateCurrentMeta.textContent = `Branch ${data.branch} · Commit ${data.current_commit} · Ghost3379/uChar`;
          }

          updateResultBox.classList.remove("hidden");
          updateChangelogList.innerHTML = "";
          if (data.update_available) {
            updateStatusBadge.className = "ps-update-badge available";
            updateStatusBadge.textContent = `${data.latest_version} Available`;
            updateResultTitle.textContent = `New Build Ready: ${data.latest_version} (${data.latest_commit})`;
            (data.changelog || []).forEach((line) => {
              const li = document.createElement("li");
              li.textContent = line;
              updateChangelogList.appendChild(li);
            });
            btnApplyUpdate.classList.remove("hidden");
            btnApplyUpdate.disabled = false;
          } else {
            updateStatusBadge.className = "ps-update-badge latest";
            updateStatusBadge.textContent = "Up to Date";
            updateResultTitle.textContent = `You are running the latest version (${data.current_version}).`;
            btnApplyUpdate.classList.add("hidden");
          }
        } catch {
          updateStatusBadge.textContent = "Offline";
        } finally {
          btnCheckUpdates.disabled = false;
        }
      });
    }

    if (btnApplyUpdate) {
      btnApplyUpdate.addEventListener("click", async () => {
        btnApplyUpdate.disabled = true;
        updateProgressWrap.classList.remove("hidden");
        updateProgressBar.style.width = "18%";
        updateApplyMsg.textContent = "Fetching origin/main...";

        setTimeout(() => {
          updateProgressBar.style.width = "64%";
          updateApplyMsg.textContent = "Applying update...";
        }, 450);

        setTimeout(async () => {
          try {
            const res = await fetch("/api/v1/system/update/apply", { method: "POST" });
            const data = await res.json();
            updateProgressBar.style.width = "100%";
            if (res.ok) {
              updateStatusBadge.className = "ps-update-badge latest";
              updateStatusBadge.textContent = "Up to Date";
              updateCurrentVersion.textContent = `uChar ${data.version}`;
              updateCurrentMeta.textContent = `Branch main · Commit ${data.commit} · Ghost3379/uChar`;
              updateResultTitle.textContent = `Updated to ${data.version} (${data.commit})!`;
              updateApplyMsg.textContent = "Update installed cleanly.";
              btnApplyUpdate.classList.add("hidden");
              refreshSystemStatus();
            } else {
              updateApplyMsg.textContent = data.detail || "Update failed.";
              btnApplyUpdate.disabled = false;
            }
          } catch {
            updateApplyMsg.textContent = "Connection lost during update.";
            btnApplyUpdate.disabled = false;
          }
        }, 1050);
      });
    }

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

    // Sync global settings (NSFW, Answer Length, Temperature) via backend
    const initialNsfw = localStorage.getItem("uchar_nsfw") === "true";
    setNsfwToggleUi(initialNsfw);
    fetch("/api/v1/system/settings")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        if (typeof data.nsfw_enabled === "boolean") {
          localStorage.setItem("uchar_nsfw", String(data.nsfw_enabled));
          storeState.nsfw = data.nsfw_enabled;
          setNsfwToggleUi(data.nsfw_enabled);
          syncStoreNsfwButton();
        }
        if (typeof data.max_tokens === "number") {
          localStorage.setItem("uchar_max_tokens", String(data.max_tokens));
          rangeMaxTokens.value = String(data.max_tokens);
          updateLengthPreview(data.max_tokens);
        }
        if (typeof data.temperature === "number") {
          localStorage.setItem("uchar_temperature", String(data.temperature));
          rangeTemperature.value = String(data.temperature);
          updateTemperatureLabel(data.temperature);
        }
      })
      .catch(() => {});

    btnSettingNsfw.addEventListener("click", async () => {
      const next = !storeState.nsfw;
      localStorage.setItem("uchar_nsfw", String(next));
      storeState.nsfw = next;
      setNsfwToggleUi(next);
      syncStoreNsfwButton();
      try {
        await fetch("/api/v1/system/settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nsfw_enabled: next }),
        });
      } catch (_) {}
    });

    // Chat Settings sliders (Max Response Length + Creativity/Temperature)
    const savedTokens = parseInt(localStorage.getItem("uchar_max_tokens") || "180", 10);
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
    rangeMaxTokens.addEventListener("change", () => {
      const val = parseInt(rangeMaxTokens.value, 10);
      fetch("/api/v1/system/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ max_tokens: val }),
      }).catch(() => {});
    });
    rangeTemperature.addEventListener("input", () => {
      const val = parseFloat(rangeTemperature.value);
      updateTemperatureLabel(val);
      localStorage.setItem("uchar_temperature", String(val));
    });
    rangeTemperature.addEventListener("change", () => {
      const val = parseFloat(rangeTemperature.value);
      fetch("/api/v1/system/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ temperature: val }),
      }).catch(() => {});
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

    // Passkey change form (synced to server DB for both PC & uCp mobile)
    formChangePasskey.addEventListener("submit", async () => {
      const current = inputCurrentPass.value.trim();
      const next = inputNewPass.value.trim();

      if (next.length < 2) {
        passkeyStatusMsg.textContent = "New passkey must be at least 2 characters.";
        return;
      }

      try {
        const res = await fetch("/api/v1/auth/passkey", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ current_passkey: current, new_passkey: next }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          passkeyStatusMsg.textContent = data.detail || "Current passkey is incorrect.";
          return;
        }
        localStorage.setItem("uchar_passkey", next);
        inputCurrentPass.value = "";
        inputNewPass.value = "";
        passkeyStatusMsg.textContent = "Passkey updated across PC and mobile devices.";
      } catch (_) {
        passkeyStatusMsg.textContent = "Failed to reach server.";
      }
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

  function formatSizeMb(mb) {
    if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
    return `${mb.toFixed(1)} MB`;
  }

  async function loadStorageTelemetry() {
    if (!storageBar || !storageBreakdownList) return;
    try {
      const res = await fetch("/api/v1/system/storage");
      if (!res.ok) return;
      const data = await res.json();
      if (storageMountLabel) storageMountLabel.textContent = data.mount || "U:\\uChar";
      if (storageSummaryLabel) {
        storageSummaryLabel.textContent = `${data.used_by_uchar_gb} GB used by uChar · ${data.drive_total_gb} GB drive`;
      }
      if (storageFreeLabel) storageFreeLabel.textContent = `${data.free_gb} GB Free`;

      const breakdown = data.breakdown || [];
      const totalUcharMb = Math.max(
        1,
        breakdown.reduce((acc, item) => acc + (item.size_mb || 0), 0)
      );

      storageBar.innerHTML = "";
      storageBreakdownList.innerHTML = "";

      breakdown.forEach((item) => {
        if ((item.size_mb || 0) > 0) {
          const seg = document.createElement("div");
          seg.className = "ps-storage-seg";
          const pct = Math.max(2, (item.size_mb / totalUcharMb) * 100);
          seg.style.width = `${pct}%`;
          seg.style.background = item.color || "var(--accent-highlight)";
          seg.title = `${item.label}: ${formatSizeMb(item.size_mb)}`;
          storageBar.appendChild(seg);
        }

        const row = document.createElement("div");
        row.className = "ps-storage-row";
        row.innerHTML = `
          <div class="ps-storage-row-left">
            <span class="ps-storage-dot" style="background: ${escapeHtml(item.color || "#38bdf8")};"></span>
            <div>
              <div class="ps-storage-row-label">${escapeHtml(item.label)}</div>
              <div class="ps-storage-row-detail">${escapeHtml(item.detail || "")}</div>
            </div>
          </div>
          <div class="ps-storage-row-size">${formatSizeMb(item.size_mb || 0)}</div>
        `;
        storageBreakdownList.appendChild(row);
      });
    } catch {
      if (storageSummaryLabel) storageSummaryLabel.textContent = "Unable to read storage telemetry.";
    }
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
      if (e.target && lockScreen.contains(e.target)) return;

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
        if (e.key === "Escape") {
          e.preventDefault();
          if (document.activeElement && typeof document.activeElement.blur === "function") {
            document.activeElement.blur();
          }
          showDashboard(true);
        }
        return;
      }

      if (storeScreen.classList.contains("active")) {
        if (e.key === "Escape") {
          e.preventDefault();
          if (document.activeElement && typeof document.activeElement.blur === "function") {
            document.activeElement.blur();
          }
          showDashboard(true);
        }
        return;
      }

      if (creatorScreen.classList.contains("active")) {
        if (e.key === "Escape") {
          e.preventDefault();
          if (document.activeElement && typeof document.activeElement.blur === "function") {
            document.activeElement.blur();
          }
          showDashboard(true);
        }
        return;
      }

      if (!dashboardScreen.classList.contains("active")) return;

      // Tab toggles the PS4 Top Function Area from anywhere on the main menu
      if (e.key === "Tab") {
        e.preventDefault();
        if (dashboardScreen.classList.contains("top-menu-open")) {
          closeSystemMenu();
        } else {
          openSystemMenu();
        }
        return;
      }

      // Shift toggles the Bottom Details & Story Saves sheet for Characters & Worlds
      if (e.key === "Shift" && !e.repeat && !dashboardScreen.classList.contains("top-menu-open")) {
        if (dashboardScreen.classList.contains("details-open")) {
          e.preventDefault();
          closeDetailsDrawer();
        } else {
          const cur = libraryItems[selectedIndex];
          if (cur && (cur.kind === "character" || cur.kind === "world")) {
            e.preventDefault();
            openDetailsDrawer(cur);
          }
        }
        return;
      }

      if (dashboardScreen.classList.contains("top-menu-open")) {
        if (e.key === "Escape" || e.key === "ArrowDown") {
          e.preventDefault();
          if (pendingPowerAction) {
            hideTopConfirm();
          } else {
            closeSystemMenu();
          }
        } else if (pendingPowerAction) {
          if (e.key === "Enter") {
            e.preventDefault();
            btnSysConfirmYes.click();
          }
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          setTopMenuFocus(topMenuFocusIndex + 1);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          setTopMenuFocus(topMenuFocusIndex - 1);
        } else if (e.key === "Enter") {
          e.preventDefault();
          const fnKey = psTopFnItems[topMenuFocusIndex]?.dataset.fn;
          if (fnKey) triggerTopFn(fnKey);
        }
        return;
      }

      const isDetailsOpen = dashboardScreen.classList.contains("details-open");
      if (isDetailsOpen) {
        if (e.key === "Escape") {
          e.preventDefault();
          closeDetailsDrawer();
        } else if (e.key === "ArrowUp" && psDetailsScroll.scrollTop <= 16) {
          e.preventDefault();
          closeDetailsDrawer();
        }
        return;
      }

      if (e.key === "ArrowUp") {
        e.preventDefault();
        openSystemMenu();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        selectCardByIndex(Math.min(selectedIndex + 1, cardElements.length - 1));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        selectCardByIndex(Math.max(selectedIndex - 1, 0));
      } else if (e.key === "ArrowDown") {
        const cur = libraryItems[selectedIndex];
        if (cur && (cur.kind === "character" || cur.kind === "world")) {
          e.preventDefault();
          openDetailsDrawer(cur);
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        activateSelectedItem();
      }
    });
  }

  // =========================================================================
  // 7B. PS4 Vertical Dive-Down Details Drawer
  // =========================================================================
  function initDetailsDrawerControls() {
    if (btnDiveDetails) {
      btnDiveDetails.addEventListener("click", () => {
        const item = libraryItems[selectedIndex];
        if (item && (item.kind === "character" || item.kind === "world")) {
          openDetailsDrawer(item);
        }
      });
    }

    if (btnDiveUp) {
      btnDiveUp.addEventListener("click", () => closeDetailsDrawer());
    }

    if (btnDetailsLaunch) {
      btnDetailsLaunch.addEventListener("click", () => {
        if (activeDetailsItem) startLaunchFlow(activeDetailsItem);
      });
    }

    if (btnDetailsNewSave) {
      btnDetailsNewSave.addEventListener("click", async () => {
        if (!activeDetailsItem) return;
        let personas = [];
        try {
          const res = await fetch("/api/v1/user-personas");
          if (res.ok) personas = await res.json();
        } catch {}
        const persona = personas.find((p) => p.is_default) || personas[0] || { id: null, name: "Player" };
        const res = await fetch("/api/v1/conversations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: activeDetailsItem.kind === "world" ? "world" : "character",
            character_id: activeDetailsItem.kind === "character" ? activeDetailsItem.id : null,
            world_id: activeDetailsItem.kind === "world" ? activeDetailsItem.id : null,
            user_persona_id: persona.id || null,
            title: `${activeDetailsItem.title} — New Story`,
          }),
        });
        if (res.ok) {
          const created = await res.json();
          closeDetailsDrawer(true);
          openChatSession(created.id, activeDetailsItem, persona);
        }
      });
    }

    if (btnDetailsRemove) {
      btnDetailsRemove.addEventListener("click", async () => {
        if (activeDetailsItem) {
          await removeLibraryItem(activeDetailsItem);
        }
      });
    }
  }

  async function openDetailsDrawer(item) {
    activeDetailsItem = item;
    triggerWaveSurge(0.7, 1);

    // Populate Hero
    if (item.cover) {
      detailsHeroPoster.src = item.cover;
      detailsHeroPoster.classList.remove("hidden");
    } else {
      detailsHeroPoster.classList.add("hidden");
    }
    detailsHeroType.textContent = item.typeLabel;
    detailsHeroTitle.textContent = item.title;
    btnDetailsLaunch.textContent = item.actionLabel;

    const raw = item.raw || {};
    const isWorld = item.kind === "world";

    // Populate Overview & Lore Cards
    detailsOverviewHeading.textContent = isWorld ? "World Lore & Rules" : "Overview & Persona";
    detailsPromptLabel.textContent = isWorld ? "World Description" : "Core Backstory & System Prompt";
    detailsPromptText.textContent = isWorld
      ? (raw.description || item.desc || "No description provided.")
      : (raw.system_prompt || item.desc || "No backstory provided.");

    // Traits / Residents chips
    detailsTraitsWrap.innerHTML = "";
    if (isWorld) {
      const residents = raw.residents || [];
      detailsTraitsLabel.textContent = residents.length > 0 ? "Notable Residents" : "World Rules";
      if (residents.length > 0) {
        detailsTraitsCard.classList.remove("hidden");
        residents.forEach((r) => {
          const chip = document.createElement("span");
          chip.className = "ps-trait-chip";
          chip.textContent = `${r.name}${r.role_in_world ? ` · ${r.role_in_world}` : ""}`;
          detailsTraitsWrap.appendChild(chip);
        });
      } else if (raw.world_rules) {
        detailsTraitsCard.classList.remove("hidden");
        const p = document.createElement("p");
        p.className = "ps-info-text";
        p.textContent = raw.world_rules;
        detailsTraitsWrap.appendChild(p);
      } else {
        detailsTraitsCard.classList.add("hidden");
      }

      if (raw.narrator_prompt || (residents.length > 0 && raw.world_rules)) {
        detailsExtraCard.classList.remove("hidden");
        detailsExtraLabel.textContent = "Narrator Style & Rules";
        detailsExtraText.textContent = [raw.world_rules, raw.narrator_prompt].filter(Boolean).join("\n\n");
      } else {
        detailsExtraCard.classList.add("hidden");
      }
    } else {
      const traitsStr = (raw.personality_traits || "").trim();
      const traits = traitsStr
        ? traitsStr.split(",").map((t) => t.trim()).filter(Boolean)
        : [];
      detailsTraitsLabel.textContent = "Personality Traits";
      if (traits.length > 0) {
        detailsTraitsCard.classList.remove("hidden");
        traits.forEach((t) => {
          const chip = document.createElement("span");
          chip.className = "ps-trait-chip";
          chip.textContent = t;
          detailsTraitsWrap.appendChild(chip);
        });
      } else {
        detailsTraitsCard.classList.add("hidden");
      }

      if (raw.scenario || raw.first_mes) {
        detailsExtraCard.classList.remove("hidden");
        detailsExtraLabel.textContent = raw.scenario ? "Starting Scenario" : "Opening Message";
        detailsExtraText.textContent = [raw.scenario, raw.first_mes].filter(Boolean).join("\n\n");
      } else {
        detailsExtraCard.classList.add("hidden");
      }
    }

    // Show drawer smoothly
    psDetailsScroll.scrollTop = 0;
    psDetailsSheet.setAttribute("aria-hidden", "false");
    dashboardScreen.classList.add("details-open");

    // Fetch live Story Saves for this Character / World
    detailsSavesGrid.innerHTML = `<div class="ps-save-empty">Loading saves...</div>`;
    detailsHeroStats.innerHTML = "";
    try {
      const param = isWorld
        ? `world_id=${encodeURIComponent(item.id)}`
        : `character_id=${encodeURIComponent(item.id)}`;
      const res = await fetch(`/api/v1/conversations?${param}`);
      const saves = res.ok ? await res.json() : [];
      detailsSavesCount.textContent = String(saves.length);

      const totalMsgs = saves.reduce((acc, s) => acc + (s.message_count || 0), 0);
      detailsHeroStats.innerHTML = `
        <span class="ps-stat-pill">${saves.length} ${saves.length === 1 ? "Save" : "Saves"}</span>
        <span class="ps-stat-pill">${totalMsgs} ${totalMsgs === 1 ? "Message" : "Messages"}</span>
        ${raw.created_at ? `<span class="ps-stat-pill">Added ${escapeHtml(String(raw.created_at).slice(0, 10))}</span>` : ""}
      `;

      detailsSavesGrid.innerHTML = "";
      if (saves.length === 0) {
        detailsSavesGrid.innerHTML = `
          <div class="ps-save-empty">
            No story saves yet. Click <strong>New Storyline</strong> or <strong>Launch</strong> to start your first chapter.
          </div>
        `;
      } else {
        saves.forEach((s) => {
          const tile = document.createElement("div");
          tile.className = "ps-save-tile";
          const updatedLabel = s.updated_at ? String(s.updated_at).slice(0, 16) : "";
          tile.innerHTML = `
            <div class="ps-save-tile-top">
              <div class="ps-save-tile-title">${escapeHtml(s.title)}</div>
              <div class="ps-save-tile-meta">${s.message_count || 0} msgs · Playing as ${escapeHtml(s.player_name || "Player")}</div>
            </div>
            <div class="ps-save-tile-preview">${escapeHtml(s.last_message || "Empty storyline — click to enter.")}</div>
            <div class="ps-save-tile-footer">
              <span class="ps-save-tile-date">${escapeHtml(updatedLabel)}</span>
              <div class="ps-save-tile-actions">
                <button type="button" class="ps-save-mini-btn resume">Resume</button>
                <button type="button" class="ps-save-mini-btn btn-tile-rename">Rename</button>
                <button type="button" class="ps-save-mini-btn danger btn-tile-delete">Delete</button>
              </div>
            </div>
          `;
          tile.addEventListener("click", () => {
            closeDetailsDrawer(true);
            openChatSession(s.id, item, { id: s.user_persona_id || null, name: s.player_name || "Player" });
          });
          tile.querySelector(".btn-tile-rename").addEventListener("click", async (ev) => {
            ev.stopPropagation();
            const nextTitle = prompt("Rename story save:", s.title);
            if (!nextTitle || !nextTitle.trim()) return;
            await fetch(`/api/v1/conversations/${encodeURIComponent(s.id)}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ title: nextTitle.trim() }),
            });
            openDetailsDrawer(item);
          });
          tile.querySelector(".btn-tile-delete").addEventListener("click", async (ev) => {
            ev.stopPropagation();
            await fetch(`/api/v1/conversations/${encodeURIComponent(s.id)}`, { method: "DELETE" });
            openDetailsDrawer(item);
          });
          detailsSavesGrid.appendChild(tile);
        });
      }

      // Render Mind Drawer Snapshot (Pinned Anchors & Chronicles across saves)
      const allAnchors = [];
      const allEpisodes = [];
      saves.forEach((s) => {
        (s.anchors || []).forEach((a) => allAnchors.push({ ...a, saveTitle: s.title }));
        (s.episodes || []).forEach((ep) => allEpisodes.push({ ...ep, saveTitle: s.title }));
      });
      if (detailsMemoryCard && detailsMemoryList) {
        detailsMemoryList.innerHTML = "";
        if (allAnchors.length === 0 && allEpisodes.length === 0) {
          detailsMemoryCard.classList.add("hidden");
        } else {
          detailsMemoryCard.classList.remove("hidden");
          allAnchors.slice(0, 4).forEach((a) => {
            const row = document.createElement("div");
            row.className = "ps-memory-row";
            row.innerHTML = `<span class="ps-memory-tag">Anchor</span>${escapeHtml(a.fact)}`;
            detailsMemoryList.appendChild(row);
          });
          allEpisodes.slice(0, 2).forEach((ep) => {
            const row = document.createElement("div");
            row.className = "ps-memory-row";
            row.innerHTML = `<span class="ps-memory-tag">Ch.${ep.chapter_index}</span>${escapeHtml(ep.summary)}`;
            detailsMemoryList.appendChild(row);
          });
        }
      }
    } catch (err) {
      detailsSavesGrid.innerHTML = `<div class="ps-save-empty">Could not load saves.</div>`;
    }
  }

  function closeDetailsDrawer(silent = false) {
    if (!dashboardScreen.classList.contains("details-open")) return;
    if (!silent) triggerWaveSurge(0.65, -1);
    dashboardScreen.classList.remove("details-open");
    psDetailsSheet.setAttribute("aria-hidden", "true");
    activeDetailsItem = null;
  }

  // =========================================================================
  // 7C. Character & World Creator Studio
  // =========================================================================
  function initCreatorControls() {
    if (!creatorForm) return;

    btnCreatorBack.addEventListener("click", () => showDashboard(true));

    function updateCreatorPreview() {
      const nameVal = creatorName.value.trim();
      const defaultTitle = creatorState.kind === "world" ? "Untitled World" : "Untitled Character";
      creatorPreviewTitle.textContent = nameVal || defaultTitle;
      const initials = (nameVal || (creatorState.kind === "world" ? "WD" : "UC")).slice(0, 2).toUpperCase();
      creatorPreviewInitials.textContent = initials;

      if (creatorState.coverDataUrl) {
        creatorPreviewCard.classList.add("has-cover");
        creatorPreviewImg.src = creatorState.coverDataUrl;
        creatorPreviewImg.classList.remove("hidden");
        creatorPreviewScrim.classList.remove("hidden");
        creatorPreviewPlaceholder.classList.add("hidden");
        btnCreatorClearCover.classList.remove("hidden");
      } else {
        creatorPreviewCard.classList.remove("has-cover");
        creatorPreviewImg.src = "";
        creatorPreviewImg.classList.add("hidden");
        creatorPreviewScrim.classList.add("hidden");
        creatorPreviewPlaceholder.classList.remove("hidden");
        btnCreatorClearCover.classList.add("hidden");
      }
    }

    function setCreatorKind(kind) {
      creatorState.kind = kind;
      creatorKindButtons.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.kind === kind);
      });
      const isWorld = kind === "world";
      creatorCharFields.classList.toggle("hidden", isWorld);
      creatorWorldFields.classList.toggle("hidden", !isWorld);
      creatorNameLabel.textContent = isWorld ? "World / Situation Name" : "Character Name";
      creatorName.placeholder = isWorld ? "e.g. Night City — Watson" : "e.g. Judy Alvarez";
      btnCreatorSubmit.textContent = isWorld ? "Create World" : "Create Character";
      updateCreatorPreview();
    }

    creatorKindButtons.forEach((btn) => {
      btn.addEventListener("click", () => setCreatorKind(btn.dataset.kind));
    });

    creatorName.addEventListener("input", updateCreatorPreview);

    creatorCoverInput.addEventListener("change", () => {
      const file = creatorCoverInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        creatorState.coverDataUrl = String(reader.result || "");
        creatorCoverLabel.textContent = file.name.slice(0, 22);
        updateCreatorPreview();
      };
      reader.readAsDataURL(file);
    });

    btnCreatorClearCover.addEventListener("click", () => {
      creatorState.coverDataUrl = null;
      creatorCoverInput.value = "";
      creatorCoverLabel.textContent = "Upload Cover Art";
      updateCreatorPreview();
    });

    function resetCreatorForm() {
      creatorForm.reset();
      creatorState.coverDataUrl = null;
      creatorCoverInput.value = "";
      creatorCoverLabel.textContent = "Upload Cover Art";
      creatorStatusMsg.textContent = "";
      updateCreatorPreview();
    }

    btnCreatorReset.addEventListener("click", resetCreatorForm);

    creatorForm.addEventListener("submit", async () => {
      const name = creatorName.value.trim();
      if (!name) {
        creatorStatusMsg.textContent = "Please enter a name first.";
        creatorName.focus();
        return;
      }

      btnCreatorSubmit.disabled = true;
      creatorStatusMsg.textContent = "Creating...";

      try {
        const isWorld = creatorState.kind === "world";
        const endpoint = isWorld ? "/api/v1/worlds" : "/api/v1/characters";
        const payload = isWorld
          ? {
              name,
              description: creatorWorldDesc.value.trim(),
              narrator_prompt: creatorNarratorPrompt.value.trim(),
              world_rules: creatorWorldRules.value.trim(),
              cover_data_url: creatorState.coverDataUrl,
            }
          : {
              name,
              personality_traits: creatorTraits.value.trim(),
              system_prompt: creatorPrompt.value.trim(),
              scenario: creatorScenario.value.trim(),
              first_mes: creatorFirstMes.value.trim(),
              cover_data_url: creatorState.coverDataUrl,
            };

        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          creatorStatusMsg.textContent = data.detail || "Failed to create.";
          btnCreatorSubmit.disabled = false;
          return;
        }

        resetCreatorForm();
        btnCreatorSubmit.disabled = false;
        await showDashboard(true, data.id);
      } catch (err) {
        creatorStatusMsg.textContent = "Network error while saving.";
        btnCreatorSubmit.disabled = false;
      }
    });

    setCreatorKind("character");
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

    // Regenerate button (on AI messages, or on a trailing user message when the AI reply was deleted)
    const regenBtn = document.createElement("button");
    regenBtn.className = "chat-msg-action-btn";
    regenBtn.textContent = "Regenerate";
    regenBtn.addEventListener("click", () => {
      if (sender === "user") {
        if (el === chatMessagesList.lastElementChild && !chatState.isStreaming && chatState.conversationId) {
          streamAssistantReply("", true, null, null, null);
        }
      } else {
        regenerateLastResponse(el, body);
      }
    });
    if (sender === "user") {
      regenBtn.classList.add("chat-user-regen-btn");
    }
    actions.appendChild(regenBtn);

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

  // =========================================================================
  // 10. uCp Mobile Companion Pairing (Settings -> Devices)
  // =========================================================================
  (function initDevicePairing() {
    const btnGen = document.getElementById("btn-generate-pair-qr");
    const qrBox = document.getElementById("pair-qr-box");
    const qrImg = document.getElementById("pair-qr-img");
    const codeDisp = document.getElementById("pair-code-display");
    const hostDisp = document.getElementById("pair-host-display");
    const listEl = document.getElementById("paired-devices-list");
    if (!btnGen || !listEl) return;

    async function refreshPairedDevices() {
      try {
        const res = await fetch("/api/v1/devices");
        if (!res.ok) return;
        const devices = await res.json();
        listEl.innerHTML = "";
        if (devices.length === 0) {
          listEl.innerHTML = `<div class="setting-sub">No paired mobile devices yet.</div>`;
          return;
        }
        devices.forEach((d) => {
          const row = document.createElement("div");
          row.className = "persona-row";
          row.innerHTML = `
            <div>
              <div class="persona-row-name">${escapeHtml(d.device_name)}</div>
              <div class="persona-row-bio">${escapeHtml(d.device_model || "Android")} · Paired ${escapeHtml(d.paired_at || "")}</div>
            </div>
            <div class="persona-row-actions">
              <button class="sys-action-btn btn-unpair-dev">Unpair</button>
            </div>
          `;
          row.querySelector(".btn-unpair-dev").addEventListener("click", async () => {
            await fetch(`/api/v1/devices/${encodeURIComponent(d.id)}`, { method: "DELETE" });
            refreshPairedDevices();
          });
          listEl.appendChild(row);
        });
      } catch (err) {
        console.error("Failed to load paired devices:", err);
      }
    }

    btnGen.addEventListener("click", async () => {
      btnGen.disabled = true;
      btnGen.textContent = "Generating...";
      try {
        const res = await fetch("/api/v1/devices/pair-code", { method: "POST" });
        if (res.ok) {
          const data = await res.json();
          codeDisp.textContent = data.code;
          hostDisp.textContent = `Host: ${data.host_url}`;
          qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=4&data=${encodeURIComponent(data.qr_payload)}`;
          qrBox.classList.remove("hidden");
        }
      } finally {
        btnGen.disabled = false;
        btnGen.textContent = "New Code";
      }
    });

    const devicesNavBtn = document.querySelector('[data-panel="panel-devices"]');
    if (devicesNavBtn) {
      devicesNavBtn.addEventListener("click", refreshPairedDevices);
    }
  })();
});
