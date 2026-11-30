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

## 2. The 3-Tier Brain Memory Model

### Tier 1: Core Semantic Anchors (Permanent)
* Stored in the `memory_anchors` table.
* Injected into the initial system prompt block for every generation.
* Characteristics:
  * Manually pinnable by the user through the Mind Drawer.
  * Extracted automatically if a breakthrough event occurs (marked with high priority).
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

## 3. Database Schema (SQLite)

```sql
-- Characters Profile & Persona
CREATE TABLE characters (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    avatar_path TEXT,
    system_prompt TEXT NOT NULL,
    personality_traits TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Active Conversations
CREATE TABLE conversations (
    id TEXT PRIMARY KEY,
    character_id TEXT NOT NULL,
    title TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(character_id) REFERENCES characters(id) ON DELETE CASCADE
);

-- Tier 2: Verbatim Message Log
CREATE TABLE messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    conversation_id TEXT NOT NULL,
    sender TEXT NOT NULL, -- 'user' | 'character'
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
);

-- Tier 1: Permanent Core Anchors
CREATE TABLE memory_anchors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    conversation_id TEXT NOT NULL,
    fact TEXT NOT NULL,
    is_pinned BOOLEAN DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
);

-- Tier 3: Consolidated Episodic Archive
CREATE TABLE memory_episodes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    conversation_id TEXT NOT NULL,
    chapter_index INTEGER NOT NULL,
    summary TEXT NOT NULL,
    keywords TEXT, -- Comma-separated or vector embedding JSON
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
);
```

---

## 4. API Endpoints (Draft)

All endpoints stream over standard JSON or Server-Sent Events (SSE) for real-time token streaming.

* `GET /api/v1/characters` — List all character personas.
* `POST /api/v1/characters` — Create a new character (supports importing `.png` Character Cards).
* `GET /api/v1/conversations/{id}` — Get active conversation history and memory drawer state.
* `POST /api/v1/chat/stream` — Send a message and stream the character's token response.
* `POST /api/v1/memory/anchor` — Manually pin/unpin or edit an anchor fact in Tier 1.
* `GET /api/v1/memory/mind-drawer/{conv_id}` — Inspect current Tier 1 anchors and Tier 3 past chapter summaries.

---

## 5. Security & Network Topology (Tailscale)

* The `uChar` daemon binds locally to `0.0.0.0` or strictly to the Tailscale interface IP (`100.x.y.z`).
* **Zero Public Exposure:** No ports are forwarded on your router.
* All traffic between mobile clients and the PC engine is encrypted with WireGuard via Tailscale.
