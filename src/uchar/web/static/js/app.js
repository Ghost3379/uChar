/**
 * uChar • PlayStation Cyberpunk Console Application Logic
 */

document.addEventListener("DOMContentLoaded", () => {
  // Global State
  const state = {
    characters: [],
    worlds: [],
    userPersonas: [],
    activePlayer: null,
    selectedApp: null, // Currently focused tile in carousel { type, id, data }
    activeConversation: null, // Currently loaded story session
    isStreaming: false,
  };

  // DOM Elements
  const heroBackdrop = document.getElementById("hero-backdrop");
  const appsCarousel = document.getElementById("apps-carousel");
  const hubTitle = document.getElementById("hub-title");
  const hubTypeBadge = document.getElementById("hub-type-badge");
  const hubTagline = document.getElementById("hub-tagline");
  const hubTags = document.getElementById("hub-tags");
  const hubSavesList = document.getElementById("hub-saves-list");
  const hubSaveCount = document.getElementById("hub-save-count");
  const btnPlayGame = document.getElementById("btn-play-game");
  const clockEl = document.getElementById("console-clock");
  const gpuStatusText = document.getElementById("gpu-status-text");
  const headerPlayerName = document.getElementById("header-player-name");

  // Story Elements
  const storyView = document.getElementById("story-view");
  const storyAppName = document.getElementById("story-app-name");
  const storyModePill = document.getElementById("story-mode-pill");
  const storySessionTitle = document.getElementById("story-session-title");
  const storyMessagesContainer = document.getElementById("story-messages-container");
  const storyInput = document.getElementById("story-input");
  const btnSendMessage = document.getElementById("btn-send-message");
  const btnExitStory = document.getElementById("btn-exit-story");
  const quickActionPills = document.getElementById("quick-action-pills");

  // Mind Drawer Elements
  const mindDrawer = document.getElementById("mind-drawer");
  const btnToggleDrawer = document.getElementById("btn-toggle-drawer");
  const btnCloseDrawer = document.getElementById("btn-close-drawer");
  const anchorsList = document.getElementById("anchors-list");
  const inputNewAnchor = document.getElementById("input-new-anchor");
  const btnAddAnchor = document.getElementById("btn-add-anchor");

  // Modals
  const modalPlayerSelect = document.getElementById("modal-player-select");
  const modalPlayerGrid = document.getElementById("modal-player-grid");
  const btnCancelPlayerSelect = document.getElementById("btn-cancel-player-select");

  const modalSavesSelect = document.getElementById("modal-saves-select");
  const modalSaveAppTitle = document.getElementById("modal-save-app-title");
  const modalSavesGrid = document.getElementById("modal-saves-grid");
  const btnCancelSavesSelect = document.getElementById("btn-cancel-saves-select");
  const btnModalNewSave = document.getElementById("btn-modal-new-save");

  // Initialize
  initClock();
  initNav();
  initMindDrawer();
  loadInitialData();

  // =========================================================================
  // 1. Navigation & Views
  // =========================================================================
  function initNav() {
    document.querySelectorAll(".nav-tab").forEach(tab => {
      tab.addEventListener("click", () => {
        document.querySelectorAll(".nav-tab").forEach(t => t.classList.remove("active"));
        tab.classList.add("active");

        const targetViewId = tab.dataset.view;
        document.querySelectorAll(".view-panel").forEach(p => p.classList.remove("active"));
        const targetView = document.getElementById(targetViewId);
        if (targetView) targetView.classList.add("active");

        if (targetViewId === "discovery-view") loadDiscoveryCards();
        if (targetViewId === "personas-view") renderPersonasView();
      });
    });

    btnExitStory.addEventListener("click", () => {
      document.querySelectorAll(".view-panel").forEach(p => p.classList.remove("active"));
      document.getElementById("library-view").classList.add("active");
      document.getElementById("nav-library").classList.add("active");
    });
  }

  function initClock() {
    function update() {
      const now = new Date();
      clockEl.textContent = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    }
    update();
    setInterval(update, 10000);
  }

  // =========================================================================
  // 2. Data Fetching
  // =========================================================================
  async function loadInitialData() {
    try {
      // 1. System status
      const statusRes = await fetch("/api/v1/system/status");
      if (statusRes.ok) {
        const statusData = await statusRes.json();
        gpuStatusText.textContent = `${statusData.gpu} • ${statusData.status === "online" ? "Active" : "Standby"}`;
      }

      // 2. Player personas
      const personasRes = await fetch("/api/v1/user-personas");
      if (personasRes.ok) {
        state.userPersonas = await personasRes.json();
        state.activePlayer = state.userPersonas.find(p => p.is_default) || state.userPersonas[0];
        if (state.activePlayer) {
          headerPlayerName.textContent = state.activePlayer.name;
        }
      }

      // 3. Characters & Worlds
      const [charsRes, worldsRes] = await Promise.all([
        fetch("/api/v1/characters"),
        fetch("/api/v1/worlds"),
      ]);

      if (charsRes.ok) state.characters = await charsRes.json();
      if (worldsRes.ok) state.worlds = await worldsRes.json();

      renderCarousel();
    } catch (err) {
      console.error("Failed to load initial data:", err);
    }
  }

  // =========================================================================
  // 3. PlayStation Carousel & Game Hub
  // =========================================================================
  function renderCarousel() {
    appsCarousel.innerHTML = "";

    const allApps = [
      ...state.worlds.map(w => ({ type: "world", data: w })),
      ...state.characters.map(c => ({ type: "character", data: c })),
    ];

    allApps.forEach((app, idx) => {
      const tile = document.createElement("div");
      tile.className = `app-tile ${idx === 0 ? "selected" : ""}`;
      tile.dataset.type = app.type;
      tile.dataset.id = app.data.id;

      const isWorld = app.type === "world";
      const gradient = isWorld
        ? "linear-gradient(135deg, #1e1b4b, #312e81)"
        : "linear-gradient(135deg, #0f766e, #134e4a)";

      tile.innerHTML = `
        <div class="app-tile-bg" style="background: ${gradient};"></div>
        <span class="tile-badge ${isWorld ? "mode-world" : "mode-character"}">
          ${isWorld ? "Freeroam World" : "Persona"}
        </span>
        <div class="tile-info">
          <div class="tile-title">${escapeHtml(app.data.name)}</div>
          <div class="tile-subtitle">${escapeHtml(isWorld ? "Night City Sandbox" : app.data.personality_traits || "1-on-1 Persona")}</div>
        </div>
      `;

      tile.addEventListener("click", () => selectAppTile(app, tile));
      appsCarousel.appendChild(tile);
    });

    if (allApps.length > 0) {
      selectAppTile(allApps[0], appsCarousel.children[0]);
    }
  }

  async function selectAppTile(app, tileEl) {
    document.querySelectorAll(".app-tile").forEach(t => t.classList.remove("selected"));
    if (tileEl) tileEl.classList.add("selected");

    state.selectedApp = app;
    const isWorld = app.type === "world";

    // Dynamic Backdrop Shift
    if (isWorld) {
      heroBackdrop.style.background = "radial-gradient(circle at 70% 30%, #451a03 0%, #060709 70%)";
    } else {
      heroBackdrop.style.background = "radial-gradient(circle at 70% 30%, #1e1b4b 0%, #060709 70%)";
    }

    // Update Hub Info
    hubTitle.textContent = app.data.name;
    hubTypeBadge.textContent = isWorld ? "FREEROAM WORLD SANDBOX" : "1-ON-1 CHARACTER PERSONA";
    hubTypeBadge.style.color = isWorld ? "var(--accent-amber)" : "var(--accent-cyan)";
    hubTagline.textContent = isWorld
      ? app.data.description
      : app.data.system_prompt.substring(0, 160) + "...";

    // Tags
    hubTags.innerHTML = "";
    const tags = isWorld
      ? ["#Freeroam", "#AtmosphericNarrator", "#MultiCharacter", "#Lorebook"]
      : ["#1-on-1Persona", "#EmotionalDepth", "#ZeroCensorship", "#PermanentAnchors"];

    tags.forEach(t => {
      const sp = document.createElement("span");
      sp.className = "tag";
      sp.textContent = t;
      hubTags.appendChild(sp);
    });

    // Fetch and render saves
    loadAppSaves(app);
  }

  async function loadAppSaves(app) {
    hubSavesList.innerHTML = "<p class='text-muted'>Loading save slots...</p>";
    try {
      const param = app.type === "world" ? `world_id=${app.data.id}` : `character_id=${app.data.id}`;
      const res = await fetch(`/api/v1/conversations?${param}`);
      if (res.ok) {
        const saves = await res.json();
        hubSaveCount.textContent = saves.length;

        if (saves.length === 0) {
          hubSavesList.innerHTML = "<p class='text-muted'>No save files yet. Click 'PLAY / LAUNCH' to start your first story!</p>";
          return;
        }

        hubSavesList.innerHTML = "";
        saves.slice(0, 3).forEach(save => {
          const card = document.createElement("div");
          card.className = "save-card";
          card.innerHTML = `
            <div class="save-card-title">💾 ${escapeHtml(save.title)}</div>
            <div class="save-card-meta">
              <span>Player: ${escapeHtml(save.player_name || "V")}</span>
              <span>${save.message_count || 0} turns</span>
            </div>
          `;
          card.addEventListener("click", () => launchStory(save.id));
          hubSavesList.appendChild(card);
        });
      }
    } catch (err) {
      hubSavesList.innerHTML = "<p class='text-muted'>Failed to load save files.</p>";
    }
  }

  // =========================================================================
  // 4. Launch & Save Selection Flow
  // =========================================================================
  btnPlayGame.addEventListener("click", () => {
    if (!state.selectedApp) return;
    openSaveSelectModal();
  });

  document.getElementById("btn-hub-saves").addEventListener("click", () => {
    if (!state.selectedApp) return;
    openSaveSelectModal();
  });

  async function openSaveSelectModal() {
    const app = state.selectedApp;
    modalSaveAppTitle.textContent = app.data.name;
    modalSavesGrid.innerHTML = "<p class='text-muted'>Loading saves...</p>";
    modalSavesSelect.classList.add("open");

    const param = app.type === "world" ? `world_id=${app.data.id}` : `character_id=${app.data.id}`;
    const res = await fetch(`/api/v1/conversations?${param}`);
    if (res.ok) {
      const saves = await res.json();
      modalSavesGrid.innerHTML = "";

      if (saves.length === 0) {
        modalSavesGrid.innerHTML = "<p class='text-muted'>No existing saves. Start fresh below!</p>";
        return;
      }

      saves.forEach(s => {
        const card = document.createElement("div");
        card.className = "save-card";
        card.innerHTML = `
          <div class="save-card-title">💾 ${escapeHtml(s.title)}</div>
          <div class="save-card-meta">
            <span>Player: ${escapeHtml(s.player_name || "V")}</span>
            <span>${s.message_count || 0} turns</span>
          </div>
          ${s.last_message ? `<div style="font-size: 11px; color: var(--text-dim); margin-top: 6px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">"${escapeHtml(s.last_message)}"</div>` : ""}
        `;
        card.addEventListener("click", () => {
          modalSavesSelect.classList.remove("open");
          launchStory(s.id);
        });
        modalSavesGrid.appendChild(card);
      });
    }
  }

  btnCancelSavesSelect.addEventListener("click", () => {
    modalSavesSelect.classList.remove("open");
  });

  // Prompt: Who is playing when starting fresh
  btnModalNewSave.addEventListener("click", () => {
    modalSavesSelect.classList.remove("open");
    openPlayerSelectModal();
  });

  function openPlayerSelectModal() {
    modalPlayerGrid.innerHTML = "";
    modalPlayerSelect.classList.add("open");

    state.userPersonas.forEach(p => {
      const card = document.createElement("div");
      card.className = "player-select-card";
      card.innerHTML = `
        <div class="player-avatar-large">${p.name.charAt(0)}</div>
        <div>
          <div class="player-select-name">${escapeHtml(p.name)}</div>
          <div class="player-select-bio">${escapeHtml(p.bio || "No background lore.")}</div>
        </div>
      `;
      card.addEventListener("click", async () => {
        state.activePlayer = p;
        headerPlayerName.textContent = p.name;
        modalPlayerSelect.classList.remove("open");
        createNewStoryline();
      });
      modalPlayerGrid.appendChild(card);
    });
  }

  btnCancelPlayerSelect.addEventListener("click", () => {
    modalPlayerSelect.classList.remove("open");
  });

  async function createNewStoryline() {
    const app = state.selectedApp;
    const isWorld = app.type === "world";

    const payload = {
      mode: app.type,
      character_id: isWorld ? null : app.data.id,
      world_id: isWorld ? app.data.id : null,
      user_persona_id: state.activePlayer ? state.activePlayer.id : null,
      title: isWorld ? `Expedition in ${app.data.name}` : `Story with ${app.data.name}`,
    };

    const res = await fetch("/api/v1/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      const newConv = await res.json();
      launchStory(newConv.id);
    }
  }

  // =========================================================================
  // 5. In-Game Cinematic Story Stage
  // =========================================================================
  async function launchStory(conversationId) {
    document.querySelectorAll(".view-panel").forEach(p => p.classList.remove("active"));
    storyView.classList.add("active");

    storyMessagesContainer.innerHTML = "<p class='text-muted'>Loading story history...</p>";

    const res = await fetch(`/api/v1/conversations/${conversationId}`);
    if (res.ok) {
      const data = await res.json();
      state.activeConversation = data;

      storyAppName.textContent = data.conversation.title;
      storyModePill.textContent = data.conversation.mode === "world" ? "Freeroam World" : "1-on-1 Persona";
      storySessionTitle.textContent = `Player: ${data.conversation.player_name || "V"}`;

      // Render Messages
      renderMessages(data.messages);

      // Render Mind Drawer
      renderMindDrawer(data.drawer);

      // Update Quick Actions for mode
      updateQuickPills(data.conversation.mode);
    }
  }

  function updateQuickPills(mode) {
    if (mode === "world") {
      quickActionPills.innerHTML = `
        <button class="action-pill" data-prompt="I look around carefully and inspect my immediate surroundings.">🔍 Look Around</button>
        <button class="action-pill" data-prompt="I check the weather and listen closely for sounds in the distance.">🌧️ Listen & Check Weather</button>
        <button class="action-pill" data-prompt="I wait a few minutes to observe who passes by or what happens next.">⏳ Wait & Observe</button>
      `;
    } else {
      quickActionPills.innerHTML = `
        <button class="action-pill" data-prompt="Hey, how are you really holding up?">💭 How are you holding up?</button>
        <button class="action-pill" data-prompt="Tell me about what you've been working on lately.">🛠️ What are you working on?</button>
        <button class="action-pill" data-prompt="I want to ask you something personal.">🔒 Ask something personal</button>
      `;
    }

    quickActionPills.querySelectorAll(".action-pill").forEach(p => {
      p.addEventListener("click", () => {
        storyInput.value = p.dataset.prompt;
        storyInput.focus();
      });
    });
  }

  function renderMessages(messages) {
    storyMessagesContainer.innerHTML = "";
    if (messages.length === 0) {
      storyMessagesContainer.innerHTML = `
        <div style="text-align: center; color: var(--text-muted); padding: 40px;">
          <p style="font-size: 16px; margin-bottom: 8px;">Story initialized.</p>
          <p style="font-size: 13px;">Type an action or dialogue below to start the interaction!</p>
        </div>
      `;
      return;
    }

    messages.forEach(m => appendMessageElement(m.sender, m.speaker_name, m.content));
    scrollStoryToBottom();
  }

  function appendMessageElement(sender, speaker, text) {
    const item = document.createElement("div");
    item.className = `message-item ${sender === "user" ? "user" : "character"}`;

    const speakerLabel = document.createElement("div");
    speakerLabel.className = "speaker-label";
    speakerLabel.textContent = speaker || (sender === "user" ? "You" : "Character");

    const messageText = document.createElement("div");
    messageText.className = "message-text";
    messageText.textContent = text;

    item.appendChild(speakerLabel);
    item.appendChild(messageText);
    storyMessagesContainer.appendChild(item);
  }

  function scrollStoryToBottom() {
    const scrollEl = document.getElementById("story-messages-scroll");
    scrollEl.scrollTop = scrollEl.scrollHeight;
  }

  // =========================================================================
  // 6. Real-Time Token Streaming (SSE)
  // =========================================================================
  btnSendMessage.addEventListener("click", sendMessage);
  storyInput.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });

  async function sendMessage() {
    if (state.isStreaming || !state.activeConversation) return;
    const text = storyInput.value.trim();
    if (!text) return;

    storyInput.value = "";
    state.isStreaming = true;

    // Append user message immediately
    const playerName = state.activeConversation.conversation.player_name || "V";
    appendMessageElement("user", playerName, text);
    scrollStoryToBottom();

    // Prepare assistant streaming bubble
    const assistantItem = document.createElement("div");
    assistantItem.className = "message-item character";

    const speakerLabel = document.createElement("div");
    speakerLabel.className = "speaker-label";
    speakerLabel.textContent = state.activeConversation.conversation.mode === "world" ? "Narrator" : "Character";

    const messageText = document.createElement("div");
    messageText.className = "message-text";

    const cursor = document.createElement("span");
    cursor.className = "streaming-cursor";

    assistantItem.appendChild(speakerLabel);
    assistantItem.appendChild(messageText);
    assistantItem.appendChild(cursor);
    storyMessagesContainer.appendChild(assistantItem);
    scrollStoryToBottom();

    try {
      const response = await fetch("/api/v1/chat/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversation_id: state.activeConversation.conversation.id,
          message: text,
        }),
      });

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop();

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const jsonStr = line.substring(6).trim();
            if (!jsonStr) continue;
            const data = JSON.parse(jsonStr);

            if (data.token) {
              messageText.textContent += data.token;
              scrollStoryToBottom();
            }
          }
        }
      }
    } catch (err) {
      messageText.textContent += "\n[Stream connection interrupted]";
    } finally {
      cursor.remove();
      state.isStreaming = false;
      // Refresh drawer state
      refreshDrawerData();
    }
  }

  // =========================================================================
  // 7. Mind Drawer (The Console Quick Menu)
  // =========================================================================
  function initMindDrawer() {
    btnToggleDrawer.addEventListener("click", () => mindDrawer.classList.toggle("open"));
    btnCloseDrawer.addEventListener("click", () => mindDrawer.classList.remove("open"));

    // Close on Escape
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && mindDrawer.classList.contains("open")) {
        mindDrawer.classList.remove("open");
      }
    });

    // Drawer tabs
    document.querySelectorAll(".drawer-tab").forEach(tab => {
      tab.addEventListener("click", () => {
        document.querySelectorAll(".drawer-tab").forEach(t => t.classList.remove("active"));
        tab.classList.add("active");

        const targetPanelId = tab.dataset.drawerTab;
        document.querySelectorAll(".drawer-panel").forEach(p => p.classList.remove("active"));
        document.getElementById(targetPanelId).classList.add("active");
      });
    });

    btnAddAnchor.addEventListener("click", async () => {
      const fact = inputNewAnchor.value.trim();
      if (!fact || !state.activeConversation) return;

      const res = await fetch("/api/v1/memory/anchor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversation_id: state.activeConversation.conversation.id,
          fact: fact,
          is_pinned: true,
        }),
      });

      if (res.ok) {
        inputNewAnchor.value = "";
        refreshDrawerData();
      }
    });
  }

  async function refreshDrawerData() {
    if (!state.activeConversation) return;
    const res = await fetch(`/api/v1/conversations/${state.activeConversation.conversation.id}`);
    if (res.ok) {
      const data = await res.json();
      renderMindDrawer(data.drawer);
    }
  }

  function renderMindDrawer(drawerData) {
    anchorsList.innerHTML = "";
    const episodesList = document.getElementById("episodes-list");
    episodesList.innerHTML = "";

    if (!drawerData.tier1_anchors || drawerData.tier1_anchors.length === 0) {
      anchorsList.innerHTML = "<p class='text-muted' style='font-size: 12px;'>No pinned anchors yet. Add a permanent fact above!</p>";
    } else {
      drawerData.tier1_anchors.forEach(a => {
        const item = document.createElement("div");
        item.className = "anchor-item";
        item.innerHTML = `
          <div class="anchor-fact-text">📌 ${escapeHtml(a.fact)}</div>
          <div class="anchor-actions">
            <button class="btn-icon-subtle btn-delete-anchor" data-id="${a.id}" title="Delete fact">🗑️</button>
          </div>
        `;
        item.querySelector(".btn-delete-anchor").addEventListener("click", async () => {
          await fetch(`/api/v1/memory/anchor/${a.id}`, { method: "DELETE" });
          refreshDrawerData();
        });
        anchorsList.appendChild(item);
      });
    }

    if (!drawerData.tier3_episodes || drawerData.tier3_episodes.length === 0) {
      episodesList.innerHTML = "<p class='text-muted' style='font-size: 12px;'>No consolidated chapter memories recorded yet.</p>";
    } else {
      drawerData.tier3_episodes.forEach(ep => {
        const item = document.createElement("div");
        item.className = "anchor-item";
        item.innerHTML = `
          <div class="anchor-fact-text">
            <strong>Chapter ${ep.chapter_index}:</strong> ${escapeHtml(ep.summary)}
          </div>
        `;
        episodesList.appendChild(item);
      });
    }
  }

  // =========================================================================
  // 8. Discovery Store & Community Cards
  // =========================================================================
  async function loadDiscoveryCards() {
    const grid = document.getElementById("discovery-cards-grid");
    grid.innerHTML = "<p class='text-muted'>Loading community library...</p>";

    try {
      const res = await fetch("/api/v1/discovery");
      if (res.ok) {
        const cards = await res.json();
        grid.innerHTML = "";

        cards.forEach(card => {
          const cardEl = document.createElement("div");
          cardEl.className = "discovery-card";
          cardEl.innerHTML = `
            <div>
              <div class="discovery-card-top">
                <div class="card-avatar" style="background: ${card.avatar_gradient};">${card.name.charAt(0)}</div>
                <div>
                  <div class="card-title">${escapeHtml(card.name)}</div>
                  <div class="card-author">by @${escapeHtml(card.author)} • ⬇️ ${card.downloads}</div>
                </div>
              </div>
              <p class="card-tagline">${escapeHtml(card.tagline)}</p>
              <div class="card-tags">
                ${card.tags.map(t => `<span class="tag">#${t}</span>`).join("")}
              </div>
            </div>
            <button class="btn-import-card" data-id="${card.id}">+ Add to My Console</button>
          `;

          cardEl.querySelector(".btn-import-card").addEventListener("click", async (e) => {
            const btn = e.target;
            btn.textContent = "Importing...";
            const impRes = await fetch(`/api/v1/discovery/import/${card.id}`, { method: "POST" });
            if (impRes.ok) {
              btn.textContent = "✓ Added to Library!";
              btn.style.background = "#10b981";
              btn.disabled = true;
              loadInitialData();
            }
          });

          grid.appendChild(cardEl);
        });
      }
    } catch (err) {
      grid.innerHTML = "<p class='text-muted'>Failed to load discovery cards.</p>";
    }
  }

  // =========================================================================
  // 9. Player Personas View
  // =========================================================================
  function renderPersonasView() {
    const grid = document.getElementById("personas-grid");
    grid.innerHTML = "";

    state.userPersonas.forEach(p => {
      const card = document.createElement("div");
      card.className = "player-select-card";
      card.innerHTML = `
        <div class="player-avatar-large">${p.name.charAt(0)}</div>
        <div style="flex: 1;">
          <div class="player-select-name">${escapeHtml(p.name)} ${p.is_default ? "<span class='tag' style='color: var(--accent-cyan);'>Default</span>" : ""}</div>
          <div class="player-select-bio">${escapeHtml(p.bio || "No background lore.")}</div>
        </div>
      `;
      grid.appendChild(card);
    });
  }

  // Utility
  function escapeHtml(str) {
    if (!str) return "";
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
  }
});
