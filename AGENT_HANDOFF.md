# uChar Backend Integration Handoff (`AGENT_HANDOFF.md`)

> **Context for Home AI Agent:**  
> The Web UI in `src/uchar/web/` (`index.html`, `static/css/style.css`, `static/js/app.js`) has been overhauled into a full **PlayStation 3-Tier Console OS** (`Tab`/`↑` Top Function Area, Middle Frosted-Glass Poster Ribbon, `Shift`/`↓` Dive-Down Details & Story Saves, **Creator Studio**, **Settings → Storage**, and **Settings → System Update**).
>
> All existing endpoints continue to work out of the box. Your task is to wire up the **new backend endpoints & schema fields** below in `src/uchar/server.py`, `src/uchar/db/database.py`, `src/uchar/db/schema.sql`, and (if needed) `scripts/start_app.py` / `scripts/start_server.py`.

---

## 1. SQLite Schema & Auto-Migration (`src/uchar/db/schema.sql` & `src/uchar/db/database.py`)

Add two optional columns to `characters` (and auto-migrate existing `U:\data\uchar.db` databases safely in `database.py` via `PRAGMA table_info(characters)` + `ALTER TABLE` just like `user_persona_id` was migrated):

- `scenario TEXT` — Starting scenario shown in the PS4 Dive-Down Details sheet and injected into context assembly.
- `first_mes TEXT` — Opening greeting automatically inserted as the first character message (with `{{user}}` and `{{char}}` substituted) when creating a new conversation (`POST /api/v1/conversations`).

Also ensure `GET /api/v1/characters` selects and returns `scenario` and `first_mes` alongside `id, name, avatar_path, system_prompt, personality_traits, created_at`.

---

## 2. Creator Studio & World Management (`src/uchar/server.py`)

The new **Creator Studio** (`Create` card beside `Discover`) creates both **Character Personas** and **Situations / Freeroam Worlds** with optional custom cover art.

### 2.1 `POST /api/v1/characters`
- **Request JSON:**
  ```json
  {
    "name": "Judy Alvarez",
    "personality_traits": "Passionate, fiercely loyal, sharp-tongued",
    "system_prompt": "You are Judy Alvarez...",
    "scenario": "Optional starting scenario...",
    "first_mes": "Optional opening message supporting {{user}} and {{char}}...",
    "cover_data_url": "data:image/png;base64,..." // optional or null
  }
  ```
- **Behavior:**
  - Validate `name` is non-empty (HTTP 400 otherwise).
  - Generate `char_id = f"char_{safe_slug}_{uuid.uuid4().hex[:6]}"`.
  - If `cover_data_url` starts with `data:image/`, decode base64, detect extension (`.png` / `.jpg` / `.webp`), write file into `AVATARS_DIR` (`U:\avatars`), and store `avatar_path = f"/avatars/{filename}"`. Otherwise store `avatar_path = ""`.
  - Insert into `characters` table.
  - Return HTTP `201` (or `200`) with the created character object `{ id, name, avatar_path, system_prompt, personality_traits, scenario, first_mes, created_at }`.

### 2.2 `POST /api/v1/worlds`
- **Request JSON:**
  ```json
  {
    "name": "Night City — Watson",
    "description": "Neon-soaked megabuildings...",
    "narrator_prompt": "Third-person atmospheric cyberpunk narrator...",
    "world_rules": "High tech, low life...",
    "cover_data_url": "data:image/png;base64,..." // optional or null
  }
  ```
- **Behavior:**
  - Validate `name` is non-empty (HTTP 400 otherwise).
  - Generate `world_id = f"world_{safe_slug}_{uuid.uuid4().hex[:6]}"`.
  - Save optional `cover_data_url` to `AVATARS_DIR` and set `banner_path = f"/avatars/{filename}"` (or `""`).
  - Insert into `worlds` table.
  - Return HTTP `201` (or `200`) with `{ id, name, banner_path, description, narrator_prompt, world_rules, residents: [], created_at }`.

### 2.3 `DELETE /api/v1/worlds/{world_id}`
- Delete the world row from `worlds` (cascade cleans up conversations/residents).
- If `banner_path` starts with `/avatars/`, safely unlink the image file inside `AVATARS_DIR` (mirroring `DELETE /api/v1/characters/{char_id}`).
- Return `{ "status": "deleted", "id": world_id }`.

### 2.4 First Message Seeding on `POST /api/v1/conversations`
- When creating a new `character` conversation, if that character has a non-empty `first_mes`, substitute `{{user}}` -> active persona name and `{{char}}` -> character name, and insert it into `messages` (with `sender = 'character'`, `swipes = json.dumps([opener])`, `swipe_index = 0`) so newly launched chats open immediately in-character.

---

## 3. Enriched `GET /api/v1/conversations` for PS4 Dive-Down Details

The PS4 Dive-Down Details sheet (`Shift` or `↓` on any Character/World) calls:
`GET /api/v1/conversations?character_id=...` or `?world_id=...`

In addition to the existing fields (`id, mode, character_id, world_id, user_persona_id, title, updated_at, player_name, message_count, last_message`), attach for each conversation:
```json
{
  "anchors": [
    { "id": 1, "fact": "...", "is_pinned": 1, "created_at": "..." }
  ],
  "episodes": [
    { "id": 1, "chapter_index": 1, "summary": "...", "keywords": "...", "created_at": "..." }
  ]
}
```
This powers the **Pinned Memory Anchors & Chronicles** card directly inside each Character/World's Details view.

---

## 4. Enriched `GET /api/v1/system/status`

Record `SERVER_START_TIME = time.time()` on FastAPI module load and expand `GET /api/v1/system/status` to return:
```json
{
  "status": "online",
  "gpu": "RTX 4070",
  "vram_total_mb": 12282,
  "vram_used_mb": 5640,
  "model": "Llama-3.1-8B-Stheno-v3.4.Q4_K_M.gguf",
  "context_window": 8192,
  "uptime_seconds": 1420,
  "version": "v0.3.0",
  "commit": "e27430c",
  "branch": "main",
  "repo_url": "https://github.com/Ghost3379/uChar"
}
```
- Compute `commit` and `branch` via `git rev-parse --short HEAD` and `git rev-parse --abbrev-ref HEAD` (with safe fallbacks if git isn't in `PATH`).
- Optionally query real `vram_used_mb` / `vram_total_mb` via `nvidia-smi --query-gpu=memory.used,memory.total --format=csv,noheader,nounits` (cached for ~10s so it stays fast).

---

## 5. AI & Server Power Controls (Top Function Area)

> **CRITICAL SAFETY CONSTRAINT:**  
> These endpoints MUST ONLY control the **uChar web server (`uvicorn` / `server.py`)** and the **local AI inference server (`llama-server` on port 8080)**.  
> **NEVER** call Windows OS shutdown/reboot (`shutdown /s`, `shutdown /r`, `ExitWindowsEx`, etc.). The host PC must always stay powered on.

### 5.1 `POST /api/v1/system/restart`
- Return HTTP `200` JSON first: `{ "status": "restarting", "scope": "ai_and_server" }`.
- Schedule a short background delay (`~0.5s`) so the HTTP response flushes cleanly to the browser, then:
  - Restart the local inference server process if managed, and re-exec / restart the `uvicorn` process (e.g. via a supervisor loop in `scripts/start_app.py` handling a specific exit code like `42` for restart, or `os.execv(sys.executable, [sys.executable] + sys.argv)`).
- The UI automatically polls `GET /api/v1/system/status` and closes the "Restarting..." overlay once the server is back online.

### 5.2 `POST /api/v1/system/shutdown`
- Return HTTP `200` JSON first: `{ "status": "shutdown", "scope": "ai_and_server" }`.
- After `~0.5s` flush delay, cleanly terminate the local `llama-server` process (if running on port 8080 / managed child) and exit the FastAPI/uvicorn process cleanly (`os._exit(0)` or `SIGINT` to self).
- The UI displays the "uChar Server Shut Down (host PC is still running)" screen with a `Reconnect` button.

---

## 6. Settings → Storage Manager

Use the existing paths from `src/uchar/config.py`: `BASE_STORAGE`, `MODELS_DIR`, `AVATARS_DIR`, `WORLDS_DIR`, `DATA_DIR`, `CACHE_DIR`, `DB_PATH`.

### 6.1 `GET /api/v1/system/storage`
- Walk directory sizes cleanly with `Path.rglob("*")`, and read drive totals via `shutil.disk_usage(BASE_STORAGE)`.
- Return:
  ```json
  {
    "mount": "U:\\",
    "drive_total_gb": 500.0,
    "used_by_uchar_gb": 5.12,
    "free_gb": 413.48,
    "breakdown": [
      {
        "id": "models",
        "label": "AI Models (GGUF)",
        "detail": "Llama-3.1-8B-Stheno-v3.4.Q4_K_M.gguf (1 model)",
        "size_mb": 4920.4,
        "color": "#38bdf8"
      },
      {
        "id": "avatars",
        "label": "Character Cards & Avatars",
        "detail": "12 characters · 2 worlds · 2 personas",
        "size_mb": 42.1,
        "color": "#a855f7"
      },
      {
        "id": "database",
        "label": "SQLite Chats & 3-Tier Memory",
        "detail": "8 story saves · 142 messages · 19 anchors",
        "size_mb": 6.4,
        "color": "#10b981"
      },
      {
        "id": "cache",
        "label": "KV Prompt & Temporary Cache",
        "detail": "Safe to clear anytime without losing chats",
        "size_mb": 124.0,
        "color": "#f59e0b"
      }
    ]
  }
  ```

### 6.2 `POST /api/v1/system/storage/clear-cache`
- Safely delete contents inside `CACHE_DIR` only (never touch `MODELS_DIR`, `AVATARS_DIR`, or `DATA_DIR`/`DB_PATH`).
- Return `{ "status": "cleared", "freed_mb": <rounded_mb> }`.

---

## 7. Settings → System Update Manager

### 7.1 `GET /api/v1/system/update/check`
- Run `git fetch origin` in the repo root (timeout ~10s).
- Compare `HEAD` vs `origin/main` (`git rev-parse --short HEAD`, `git rev-parse --short origin/main`).
- Collect incoming commit subjects via `git log HEAD..origin/main --pretty=format:%s`.
- Return:
  ```json
  {
    "current_version": "v0.2.0",
    "latest_version": "v0.3.0",
    "current_commit": "e27430c",
    "latest_commit": "a91f4d2",
    "branch": "main",
    "repo_url": "https://github.com/Ghost3379/uChar",
    "update_available": true,
    "checked_at": "2026-12-01 16:00:00",
    "changelog": ["commit message 1", "commit message 2"]
  }
  ```

### 7.2 `POST /api/v1/system/update/apply`
- Ensure working tree has no conflicting local edits (or abort cleanly with HTTP 409 & clear message).
- Run `git pull --ff-only origin main` (and `uv sync` if `pyproject.toml`/`uv.lock` changed).
- Return `{ "status": "updated", "version": "<new_version>", "commit": "<new_short_hash>", "message": "..." }`.
- Optionally schedule a clean server restart if Python backend files changed.

---

## 8. Quick Verification Checklist for Home Agent

After implementing the above:
1. Launch `scripts/start_app.py` and open `http://localhost:7777`.
2. Unlock with passkey (`uchar`) and verify pressing `Enter` on unlock does **not** auto-launch a card.
3. Press `Tab` (or `↑`) to open the Top Function Area — test `GitHub`, `Log Out`, `Restart AI` (verify host PC stays untouched!), and `Shutdown AI`.
4. Open `Create` → create a test Character with cover art and a test World → verify both persist to SQLite + `U:\avatars` and appear in the ribbon.
5. Focus a Character or World and press `Shift` (or `↓`) → verify Story Saves, Lore, and Pinned Memory Anchors render cleanly, and clicking a save opens the live RTX 4070 SSE chat.
6. Open `Settings → Storage` (verify real `U:\` sizes + `Clear Cache`) and `Settings → System Update` (verify `Check for Updates`).
7. Once verified, you can delete `AGENT_HANDOFF.md` or move it into `docs/` as completed.
