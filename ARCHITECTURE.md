# uChar Architecture Specification

Technical specification for the `uChar` self-hosted AI character and interactive storytelling platform.

---

## 1. System Components

The `uChar` platform consists of three decoupled components:

```text
[ Clients (Web / Android) ] 
            │ HTTP / SSE / WebSocket (over Tailscale)
            ▼
[ uChar Headless Daemon (FastAPI) ]
     ├── [ Local Database (SQLite + WAL) ]
     ├── [ Memory Consolidation Worker ]
     └── [ Local LLM Inference Engine (CUDA) ]
```

---

## 2. Narrative Modes: Persona vs. Freeroam World

`uChar` distinguishes between two fundamental modes of interactive storytelling:

```
┌───────────────────────────────────────┐   ┌───────────────────────────────────────┐
│        MODE A: 1-ON-1 PERSONA         │   │       MODE B: FREEROAM WORLD          │
├───────────────────────────────────────┤   ├───────────────────────────────────────┤
│ • Focus: Intimate direct interaction  │   │ • Focus: Ambient environment & sandbox│
│ • Speaker: 1st person ("Judy Alvarez")│   │ • Speaker: 3rd person (Narrator / GM) │
│ • Dialogue: Pure character voice      │   │ • Cast: Multiple characters co-exist  │
│ • State: Personal relationship & bond │   │ • State: World physics, lore, factions│
└───────────────────────────────────────┘   └───────────────────────────────────────┘
```

### Mode A: 1-on-1 Persona Mode (e.g., *Judy Alvarez*)
* **Perspective:** Direct first-person interaction (`"Hey V, grab a seat..."`).
* **Generation Engine:** Prompt composed of Character Card + Tier 1 personal anchors + Tier 2 working dialogue.
* **Goal:** Maximum emotional fidelity, nuance, and character preservation without corporate moralizing.

### Mode B: Freeroam World Mode (e.g., *Night City*)
* **Perspective:** Atmospheric third-person **Narrator / Game Master** describing sensory environments, soundscapes, dynamic weather, and world events.
* **Inhabitant Population:** Defined characters (e.g., Judy Alvarez, Jackie Welles, Rogue) exist as residents within the world.
* **Scene Orchestration:**
  * **The Narrator** sets the scene and describes surrounding NPC actions and sensory details.
  * When speaking to or encountering a resident character, the character's **specific voice rules, persona card, and personal Tier 1 memory** are dynamically composed into the prompt:
    > *Rain drums against the neon glass. Judy looks up from her braindance rig, wiping grease from her cheek.*  
    > **Judy:** *"You're late, V. Grab that Mox jacket and sit down before someone spots you."*
* **World Lore Activation:** World rules and faction dynamics (e.g., Arasaka, Trauma Team) activate conditionally when mentioned in conversation via the World Lorebook.

---

## 3. The 3-Tier Brain Memory Model

```
┌────────────────────────────────────────────────────────────────────────┐
│  TIER 1: Core Semantic Anchors (The Hippocampus Core)                  │
│  • Pinned truths, unbreakable traits, relationship states, secrets.    │
│  • ALWAYS injected into the prompt. NEVER forgotten or evicted.        │
├────────────────────────────────────────────────────────────────────────┤
│  TIER 2: Active Working Memory (Prefrontal Cortex)                     │
│  • High-resolution sliding window of the active scene (15–25 turns).   │
│  • Captures the immediate emotional nuance, tone, and pacing.          │
├────────────────────────────────────────────────────────────────────────┤
│  TIER 3: Consolidated Episodic Archive (The Neocortex)                 │
│  • Background "Sleep Phase" summarizer compiles past narrative arcs.   │
│  • Associative Recall: Mentioning a past event from 200 turns ago      │
│    dynamically pulls that chapter's summary back into active context.  │
└────────────────────────────────────────────────────────────────────────┘
```

### Tier 1: Core Semantic Anchors (Permanent)
* Stored in the `memory_anchors` table.
* Injected into the initial system prompt block for every generation.
* Characteristics:
  * Manually pinnable by the user through the Mind Drawer.
  * Extracted automatically if a breakthrough event occurs (marked with high priority).
  * In World Mode, includes both core World Truths and character-specific anchors.
  * Never purged during sliding-window eviction.

### Tier 2: Active Working Memory (Rolling Window)
* Stored in the `messages` table.
* Consists of the last $N$ turns (typically 15 to 25 messages, ~2,000–4,000 tokens).
* Retains exact phrasing, immediate emotional subtext, and pacing.

### Tier 3: Consolidated Episodic Archive (Long-Term)
* Stored in the `memory_episodes` table.
* Trigger: Every $M$ messages (e.g., 20 messages), the background consolidation worker triggers.
* The worker passes the oldest chunk of messages through a concise summarization prompt:
  > *"Summarize the critical events, relationship changes, decisions, and reveals in this dialogue segment into 2-3 objective factual statements."*
* Stored with chronological chapter tags and keyword/vector embeddings.
* Dynamic Retrieval: User prompts are matched against episode keywords. If a match exceeds the relevance threshold, the relevant episode summary is injected into context under `<Past Memories>`.

---

## 4. Database Schema (SQLite)

```sql
-- 1. Character Personas
CREATE TABLE characters (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    avatar_path TEXT,
    system_prompt TEXT NOT NULL,
    personality_traits TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Freeroam Worlds & Sandboxes
CREATE TABLE worlds (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    banner_path TEXT,
    description TEXT NOT NULL,
    narrator_prompt TEXT NOT NULL,     -- Directives for the 3rd-person storyteller/GM
    world_rules TEXT,                 -- Environmental constraints, technology level, physics
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. World Residents (Characters associated with specific Worlds)
CREATE TABLE world_characters (
    world_id TEXT NOT NULL,
    character_id TEXT NOT NULL,
    role_in_world TEXT,               -- e.g., 'Braindance Editor at Lizzie\'s Bar'
    location_in_world TEXT,           -- e.g., 'Kabuki, Watson'
    PRIMARY KEY (world_id, character_id),
    FOREIGN KEY(world_id) REFERENCES worlds(id) ON DELETE CASCADE,
    FOREIGN KEY(character_id) REFERENCES characters(id) ON DELETE CASCADE
);

-- 4. World Lorebook Entries (Keyword-activated knowledge fragments)
CREATE TABLE world_lore_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    world_id TEXT NOT NULL,
    keyword TEXT NOT NULL,            -- e.g., 'Arasaka', 'Trauma Team', 'Cyberpsychosis'
    content TEXT NOT NULL,
    is_constant BOOLEAN DEFAULT 0,    -- 1 = always injected into context, 0 = keyword-activated
    FOREIGN KEY(world_id) REFERENCES worlds(id) ON DELETE CASCADE
);

-- 5. Active Conversations (Sessions)
CREATE TABLE conversations (
    id TEXT PRIMARY KEY,
    mode TEXT NOT NULL DEFAULT 'character', -- 'character' | 'world'
    character_id TEXT,                      -- Used when mode = 'character'
    world_id TEXT,                          -- Used when mode = 'world'
    title TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(character_id) REFERENCES characters(id) ON DELETE CASCADE,
    FOREIGN KEY(world_id) REFERENCES worlds(id) ON DELETE CASCADE
);

-- 6. Tier 2: Verbatim Message Log
CREATE TABLE messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    conversation_id TEXT NOT NULL,
    sender TEXT NOT NULL,                   -- 'user' | 'character' | 'narrator'
    speaker_name TEXT,                      -- Specific character name (e.g., 'Judy Alvarez') if in World Mode
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
);

-- 7. Tier 1: Permanent Core Anchors
CREATE TABLE memory_anchors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    conversation_id TEXT NOT NULL,
    fact TEXT NOT NULL,
    is_pinned BOOLEAN DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
);

-- 8. Tier 3: Consolidated Episodic Archive
CREATE TABLE memory_episodes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    conversation_id TEXT NOT NULL,
    chapter_index INTEGER NOT NULL,
    summary TEXT NOT NULL,
    keywords TEXT,                          -- Comma-separated or vector embedding JSON
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
);
```

---

## 5. Storage Layout (`U:\`)

Dedicated storage layout on the 350 GB `U:\` partition:

```text
U:\
├── models\          # GGUF model weights (Stheno 8B, Llama 3.1, Mistral NeMo)
├── data\            # SQLite database (uchar.db) with WAL journal mode
├── avatars\         # Character profile avatars and character cards (.png)
├── worlds\          # World banner art, maps, and external lorebook files
└── cache\           # Temporary prompt cache files and KV context buffers
```

---

## 6. API Endpoints (Draft)

All endpoints stream over standard JSON or Server-Sent Events (SSE) for real-time token streaming.

### Characters & Worlds
* `GET /api/v1/characters` — List all character personas.
* `POST /api/v1/characters` — Create/import a new character card.
* `GET /api/v1/worlds` — List all freeroam worlds.
* `POST /api/v1/worlds` — Create a new world sandbox.
* `POST /api/v1/worlds/{id}/characters` — Assign resident characters to a world.
* `POST /api/v1/worlds/{id}/lore` — Add a lorebook keyword entry.

### Conversations & Streaming
* `GET /api/v1/conversations` — List active sessions (filtered by character or world).
* `POST /api/v1/conversations` — Start a new 1-on-1 or freeroam conversation.
* `GET /api/v1/conversations/{id}` — Get active history and memory drawer state.
* `POST /api/v1/chat/stream` — Send a message and stream the token response (Narrator or Character).

### Memory & Mind Drawer
* `POST /api/v1/memory/anchor` — Manually pin/unpin or edit an anchor fact in Tier 1.
* `GET /api/v1/memory/mind-drawer/{conv_id}` — Inspect current Tier 1 anchors, world state, and Tier 3 past chapter summaries.

---

## 7. Security & Network Topology (Tailscale)

* The `uChar` daemon binds locally to `0.0.0.0` or strictly to the Tailscale interface IP (`100.x.y.z`).
* **Zero Public Exposure:** No ports are forwarded on your router.
* All traffic between mobile clients and the PC engine is encrypted with WireGuard via Tailscale.
