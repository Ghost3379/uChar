-- uChar SQLite Schema Specification
-- 3-Tier Memory Architecture & Freeroam World Sandbox

PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;

-- 1. Character Personas
CREATE TABLE IF NOT EXISTS characters (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    avatar_path TEXT,
    system_prompt TEXT NOT NULL,
    personality_traits TEXT,
    scenario TEXT,
    first_mes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Freeroam Worlds & Sandboxes
CREATE TABLE IF NOT EXISTS worlds (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    banner_path TEXT,
    description TEXT NOT NULL,
    narrator_prompt TEXT NOT NULL,
    world_rules TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. World Residents (Characters associated with specific Worlds)
CREATE TABLE IF NOT EXISTS world_characters (
    world_id TEXT NOT NULL,
    character_id TEXT NOT NULL,
    role_in_world TEXT,
    location_in_world TEXT,
    PRIMARY KEY (world_id, character_id),
    FOREIGN KEY(world_id) REFERENCES worlds(id) ON DELETE CASCADE,
    FOREIGN KEY(character_id) REFERENCES characters(id) ON DELETE CASCADE
);

-- 4. World Lorebook Entries (Keyword-activated knowledge fragments)
CREATE TABLE IF NOT EXISTS world_lore_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    world_id TEXT NOT NULL,
    keyword TEXT NOT NULL,
    content TEXT NOT NULL,
    is_constant BOOLEAN DEFAULT 0,
    FOREIGN KEY(world_id) REFERENCES worlds(id) ON DELETE CASCADE
);

-- 5. User Personas (Player Profiles)
CREATE TABLE IF NOT EXISTS user_personas (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    avatar_path TEXT,
    bio TEXT,
    is_default BOOLEAN DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. Active Conversations (Story Save Slots)
CREATE TABLE IF NOT EXISTS conversations (
    id TEXT PRIMARY KEY,
    mode TEXT NOT NULL DEFAULT 'character', -- 'character' | 'world'
    character_id TEXT,
    world_id TEXT,
    user_persona_id TEXT,
    title TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(character_id) REFERENCES characters(id) ON DELETE CASCADE,
    FOREIGN KEY(world_id) REFERENCES worlds(id) ON DELETE CASCADE,
    FOREIGN KEY(user_persona_id) REFERENCES user_personas(id) ON DELETE SET NULL
);

-- 6. Tier 2: Verbatim Message Log (Active Working Memory)
CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    conversation_id TEXT NOT NULL,
    sender TEXT NOT NULL, -- 'user' | 'character' | 'narrator'
    speaker_name TEXT,
    content TEXT NOT NULL,
    swipes TEXT,          -- JSON array of generated response variants
    swipe_index INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
);

-- 7. Tier 1: Permanent Core Anchors (Hippocampus)
CREATE TABLE IF NOT EXISTS memory_anchors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    conversation_id TEXT NOT NULL,
    fact TEXT NOT NULL,
    is_pinned BOOLEAN DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
);

-- 8. Tier 3: Consolidated Episodic Archive (Neocortex)
CREATE TABLE IF NOT EXISTS memory_episodes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    conversation_id TEXT NOT NULL,
    chapter_index INTEGER NOT NULL,
    summary TEXT NOT NULL,
    keywords TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
);

-- 9. Paired Mobile Companion Devices (uCp)
CREATE TABLE IF NOT EXISTS paired_devices (
    id TEXT PRIMARY KEY,
    device_name TEXT NOT NULL,
    device_model TEXT,
    token TEXT NOT NULL,
    paired_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_seen TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 10. System Settings (Synced across PC & Mobile uCp)
CREATE TABLE IF NOT EXISTS system_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_conversations_mode ON conversations(mode);
CREATE INDEX IF NOT EXISTS idx_messages_conv ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_anchors_conv ON memory_anchors(conversation_id);
CREATE INDEX IF NOT EXISTS idx_episodes_conv ON memory_episodes(conversation_id);
CREATE INDEX IF NOT EXISTS idx_lore_keyword ON world_lore_entries(world_id, keyword);
