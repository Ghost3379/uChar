/**
 * uChar • PlayStation Console Interface Logic
 */

document.addEventListener("DOMContentLoaded", () => {
  // Passkey configuration (default: 'uchar')
  const DEFAULT_PASSKEY = "uchar";

  // Elements
  const lockScreen = document.getElementById("lock-screen");
  const dashboardScreen = document.getElementById("dashboard-screen");
  const passkeyInput = document.getElementById("passkey-input");
  const btnUnlock = document.getElementById("btn-unlock");
  const loginError = document.getElementById("login-error");
  const btnLockSystem = document.getElementById("btn-lock-system");
  const btnThemeToggle = document.getElementById("btn-theme-toggle");
  const sysClock = document.getElementById("sys-clock");

  const carouselTrack = document.getElementById("card-carousel");
  const detailType = document.getElementById("detail-type");
  const detailTitle = document.getElementById("detail-title");
  const detailDesc = document.getElementById("detail-desc");
  const btnPrimaryAction = document.getElementById("btn-primary-action");

  let cards = [];
  let selectedIndex = 0;

  // Initialize
  initClock();
  initTheme();
  initLockScreen();
  initCarousel();

  // =========================================================================
  // 1. Clock
  // =========================================================================
  function initClock() {
    function update() {
      const now = new Date();
      sysClock.textContent = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
    }
    update();
    setInterval(update, 10000);
  }

  // =========================================================================
  // 2. Theme (Dark vs Off-White)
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
    // Check if session is already unlocked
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

  function showDashboard() {
    lockScreen.classList.remove("active");
    dashboardScreen.classList.add("active");
    selectCardByIndex(selectedIndex);
  }

  function showLockScreen() {
    dashboardScreen.classList.remove("active");
    lockScreen.classList.add("active");
    loginError.textContent = "";
    passkeyInput.value = "";
    passkeyInput.focus();
  }

  // =========================================================================
  // 4. Horizontal Carousel & Console Controls
  // =========================================================================
  function initCarousel() {
    cards = Array.from(carouselTrack.querySelectorAll(".console-card"));

    cards.forEach((card, idx) => {
      card.addEventListener("click", () => {
        selectCardByIndex(idx);
      });
    });

    // Keyboard navigation (Arrow keys + Enter)
    document.addEventListener("keydown", (e) => {
      if (!dashboardScreen.classList.contains("active")) return;

      if (e.key === "ArrowRight") {
        e.preventDefault();
        selectCardByIndex(Math.min(selectedIndex + 1, cards.length - 1));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        selectCardByIndex(Math.max(selectedIndex - 1, 0));
      } else if (e.key === "Enter") {
        btnPrimaryAction.click();
      }
    });
  }

  function selectCardByIndex(index) {
    if (!cards[index]) return;
    selectedIndex = index;

    cards.forEach((c, idx) => {
      if (idx === index) {
        c.classList.add("selected");
        c.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      } else {
        c.classList.remove("selected");
      }
    });

    updateDetailHub(cards[index]);
  }

  function updateDetailHub(card) {
    const id = card.dataset.id;
    const title = card.dataset.title || "";
    const type = card.dataset.type || (card.classList.contains("system-card") ? "SYSTEM APP" : "STORE");
    const desc = card.dataset.desc || "";

    detailType.textContent = type.toUpperCase();
    detailTitle.textContent = title;
    detailDesc.textContent = desc;

    if (id === "card-settings") {
      btnPrimaryAction.textContent = "Open Settings";
    } else if (id === "card-discover") {
      btnPrimaryAction.textContent = "Explore Discover Store";
    } else {
      btnPrimaryAction.textContent = `Launch ${title}`;
    }
  }
});
