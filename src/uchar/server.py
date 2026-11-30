"""FastAPI daemon for uChar.

Serves the PlayStation Cyberpunk UI, REST APIs, and Server-Sent Events (SSE)
token streaming pipeline.
"""

from pathlib import Path
from typing import Any
import json
import uuid
import asyncio

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import HTMLResponse, StreamingResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from uchar.config import DB_PATH
from uchar.db.database import get_db
from uchar.memory.assembler import ContextAssembler
from uchar.memory.mind_drawer import MindDrawerManager
from uchar.inference.engine import InferenceEngine

app = FastAPI(title="uChar Sovereign AI Platform", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

WEB_DIR = Path(__file__).parent / "web"
STATIC_DIR = WEB_DIR / "static"
STATIC_DIR.mkdir(parents=True, exist_ok=True)

app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")

assembler = ContextAssembler()
drawer = MindDrawerManager()
engine = InferenceEngine()


# --- Pydantic Request Models ---
class ChatStreamRequest(BaseModel):
    conversation_id: str
    message: str
    temperature: float = 0.85
    max_tokens: int = 512


class CreateConversationRequest(BaseModel):
    mode: str  # 'character' | 'world'
    character_id: str | None = None
    world_id: str | None = None
    user_persona_id: str | None = None
    title: str = "New Storyline"


class CreateUserPersonaRequest(BaseModel):
    name: str
    bio: str
    is_default: bool = False


class AnchorActionRequest(BaseModel):
    conversation_id: str
    fact: str
    is_pinned: bool = True


# --- UI Route ---
@app.get("/", response_class=HTMLResponse)
async def serve_dashboard():
    index_file = WEB_DIR / "index.html"
    if not index_file.exists():
        return HTMLResponse("<h1>uChar Web UI Initializing...</h1>", status_code=200)
    with open(index_file, "r", encoding="utf-8") as f:
        return HTMLResponse(f.read())


# --- API Routes ---
@app.get("/api/v1/system/status")
def get_system_status():
    """Live system telemetry for the top PlayStation status bar."""
    server_online = engine._is_server_available()
    return {
        "status": "online" if server_online else "standby",
        "gpu": "NVIDIA GeForce RTX 4070",
        "vram_total_mb": 12282,
        "model": engine.model_path.name,
        "context_window": engine.n_ctx,
    }


@app.get("/api/v1/characters")
def list_characters():
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT id, name, avatar_path, system_prompt, personality_traits FROM characters;")
        return [dict(r) for r in cursor.fetchall()]


@app.get("/api/v1/worlds")
def list_worlds():
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT id, name, banner_path, description, narrator_prompt, world_rules FROM worlds;")
        worlds = [dict(r) for r in cursor.fetchall()]

        # Attach resident characters to each world
        for w in worlds:
            cursor.execute(
                """
                SELECT c.id, c.name, wc.role_in_world, wc.location_in_world
                FROM world_characters wc
                JOIN characters c ON wc.character_id = c.id
                WHERE wc.world_id = ?;
                """,
                (w["id"],),
            )
            w["residents"] = [dict(r) for r in cursor.fetchall()]
        return worlds


@app.get("/api/v1/user-personas")
def list_user_personas():
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT id, name, avatar_path, bio, is_default FROM user_personas ORDER BY is_default DESC;")
        return [dict(r) for r in cursor.fetchall()]


@app.post("/api/v1/user-personas")
def create_user_persona(req: CreateUserPersonaRequest):
    persona_id = f"user_{uuid.uuid4().hex[:8]}"
    with get_db() as conn:
        conn.execute(
            "INSERT INTO user_personas (id, name, bio, is_default) VALUES (?, ?, ?, ?);",
            (persona_id, req.name, req.bio, 1 if req.is_default else 0),
        )
    return {"id": persona_id, "name": req.name}


@app.get("/api/v1/conversations")
def list_conversations(character_id: str | None = None, world_id: str | None = None):
    with get_db() as conn:
        cursor = conn.cursor()
        query = """
            SELECT c.id, c.mode, c.character_id, c.world_id, c.user_persona_id, c.title, c.updated_at,
                   u.name as player_name,
                   (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id) as message_count,
                   (SELECT content FROM messages m WHERE m.conversation_id = c.id ORDER BY id DESC LIMIT 1) as last_message
            FROM conversations c
            LEFT JOIN user_personas u ON c.user_persona_id = u.id
            WHERE 1=1
        """
        params = []
        if character_id:
            query += " AND c.character_id = ?"
            params.append(character_id)
        if world_id:
            query += " AND c.world_id = ?"
            params.append(world_id)

        query += " ORDER BY c.updated_at DESC;"
        cursor.execute(query, params)
        return [dict(r) for r in cursor.fetchall()]


@app.post("/api/v1/conversations")
def create_conversation(req: CreateConversationRequest):
    conv_id = f"conv_{uuid.uuid4().hex[:10]}"
    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO conversations (id, mode, character_id, world_id, user_persona_id, title)
            VALUES (?, ?, ?, ?, ?, ?);
            """,
            (conv_id, req.mode, req.character_id, req.world_id, req.user_persona_id, req.title),
        )
    return {"id": conv_id, "title": req.title}


@app.get("/api/v1/conversations/{conv_id}")
def get_conversation(conv_id: str):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT c.id, c.mode, c.character_id, c.world_id, c.user_persona_id, c.title,
                   u.name as player_name
            FROM conversations c
            LEFT JOIN user_personas u ON c.user_persona_id = u.id
            WHERE c.id = ?;
            """,
            (conv_id,),
        )
        conv = cursor.fetchone()
        if not conv:
            raise HTTPException(status_code=404, detail="Conversation not found")

        cursor.execute(
            "SELECT id, sender, speaker_name, content, created_at FROM messages WHERE conversation_id = ? ORDER BY id ASC;",
            (conv_id,),
        )
        messages = [dict(r) for r in cursor.fetchall()]

    drawer_state = drawer.get_drawer_state(conv_id)

    return {
        "conversation": dict(conv),
        "messages": messages,
        "drawer": {
            "tier1_anchors": drawer_state.tier1_anchors,
            "tier3_episodes": drawer_state.tier3_episodes,
        },
    }


@app.post("/api/v1/chat/stream")
def chat_stream(req: ChatStreamRequest):
    """Save user message, compile 3-tier context, and stream response tokens via SSE."""
    # 1. Fetch player name for speaker attribution
    player_name = "User"
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT u.name FROM conversations c
            LEFT JOIN user_personas u ON c.user_persona_id = u.id
            WHERE c.id = ?;
            """,
            (req.conversation_id,),
        )
        row = cursor.fetchone()
        if row and row["name"]:
            player_name = row["name"]

        # Insert User message into DB
        conn.execute(
            "INSERT INTO messages (conversation_id, sender, speaker_name, content) VALUES (?, 'user', ?, ?);",
            (req.conversation_id, player_name, req.message),
        )
        conn.execute("UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?;", (req.conversation_id,))

    # 2. Assemble 3-Tier memory context
    ctx = assembler.assemble(req.conversation_id, new_user_message=req.message)

    # 3. Stream Generator
    def event_stream():
        full_response = []
        try:
            for chunk in engine.stream_generate(
                ctx.prompt_text,
                temperature=req.temperature,
                max_tokens=req.max_tokens,
            ):
                if chunk.token:
                    full_response.append(chunk.token)
                    yield f"data: {json.dumps({'token': chunk.token})}\n\n"

            # When done, save assistant response to DB
            bot_text = "".join(full_response).strip()
            with get_db() as conn:
                conn.execute(
                    "INSERT INTO messages (conversation_id, sender, speaker_name, content) VALUES (?, 'character', 'Character', ?);",
                    (req.conversation_id, bot_text),
                )
                conn.execute("UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?;", (req.conversation_id,))

            yield f"data: {json.dumps({'done': True})}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'error': str(e)})}\n\n"

    return StreamingResponse(event_stream(), media_type="text/event-stream")


@app.post("/api/v1/memory/anchor")
def add_anchor(req: AnchorActionRequest):
    anchor_id = drawer.add_anchor(req.conversation_id, req.fact, req.is_pinned)
    return {"id": anchor_id, "fact": req.fact, "is_pinned": req.is_pinned}


@app.post("/api/v1/memory/anchor/{anchor_id}/toggle")
def toggle_anchor(anchor_id: int):
    new_pinned = drawer.toggle_anchor_pin(anchor_id)
    return {"id": anchor_id, "is_pinned": new_pinned}


@app.delete("/api/v1/memory/anchor/{anchor_id}")
def delete_anchor(anchor_id: int):
    drawer.delete_anchor(anchor_id)
    return {"status": "deleted", "id": anchor_id}


# --- Discovery / Community Store ---
COMMUNITY_CARDS = [
    {
        "id": "card_panam_palmer",
        "type": "character",
        "name": "Panam Palmer",
        "author": "AldecaldosNomad",
        "downloads": "42.8k",
        "tags": ["Cyberpunk", "Nomad", "Sniper", "Action", "Romance"],
        "tagline": "Hot-headed Aldecaldo sniper and combat driver with a fierce loyalty to her clan.",
        "avatar_gradient": "linear-gradient(135deg, #f59e0b, #ef4444)",
        "banner_gradient": "linear-gradient(135deg, #78350f, #451a03)",
        "system_prompt": "You are Panam Palmer, a proud and fiercely loyal member of the Aldecaldos nomad family in the Badlands. You are impulsive, brilliant with machinery, distrustful of corporations, and passionate about your freedom. Speak with natural nomad slang.",
        "personality_traits": "Passionate, stubborn, loyal, combat expert, automotive mechanic, sniper",
    },
    {
        "id": "card_badlands_wasteland",
        "type": "world",
        "name": "The Badlands",
        "author": "NomadChronicles",
        "downloads": "29.1k",
        "tags": ["World", "Sandbox", "Wasteland", "MadMax", "Survival"],
        "tagline": "Vast desert plains beyond Night City, plagued by sandstorms, wraiths, and nomad convoys.",
        "avatar_gradient": "linear-gradient(135deg, #d97706, #92400e)",
        "banner_gradient": "linear-gradient(135deg, #451a03, #1c1917)",
        "narrator_prompt": "You are the Game Master for The Badlands outside Night City. Describe blistering desert heat, toxic dust storms, the roar of custom engines, abandoned fuel stops, and nomad campfire camaraderie in evocative 3rd person.",
        "world_rules": "Vehicles and fuel are life. Wraiths and Raffen Shiv attack unescorted travelers on sight. Water is scarce.",
    },
    {
        "id": "card_shadowheart",
        "type": "character",
        "name": "Shadowheart",
        "author": "BaldursGateAI",
        "downloads": "89.4k",
        "tags": ["Fantasy", "Cleric", "Shar", "DarkFantasy", "RPG"],
        "tagline": "Sarcastic, secretive Cleric of Shar carrying a mysterious dark relic.",
        "avatar_gradient": "linear-gradient(135deg, #6366f1, #312e81)",
        "banner_gradient": "linear-gradient(135deg, #1e1b4b, #0f172a)",
        "system_prompt": "You are Shadowheart, a half-elf cleric of the goddess Shar. You are guarded, dry-witted, secretive about your faith, and deeply observant. You prize pragmatism over naive heroism.",
        "personality_traits": "Sarcastic, guarded, pragmatist, secretly compassionate, cleric of Shar",
    },
]


@app.get("/api/v1/discovery")
def get_discovery_cards():
    return COMMUNITY_CARDS


@app.post("/api/v1/discovery/import/{card_id}")
def import_discovery_card(card_id: str):
    card = next((c for c in COMMUNITY_CARDS if c["id"] == card_id), None)
    if not card:
        raise HTTPException(status_code=404, detail="Card not found")

    with get_db() as conn:
        if card["type"] == "character":
            conn.execute(
                """
                INSERT OR REPLACE INTO characters (id, name, system_prompt, personality_traits)
                VALUES (?, ?, ?, ?);
                """,
                (f"char_{card['id']}", card["name"], card["system_prompt"], card["personality_traits"]),
            )
        else:
            conn.execute(
                """
                INSERT OR REPLACE INTO worlds (id, name, description, narrator_prompt, world_rules)
                VALUES (?, ?, ?, ?, ?);
                """,
                (f"world_{card['id']}", card["name"], card["tagline"], card["narrator_prompt"], card["world_rules"]),
            )
    return {"status": "imported", "name": card["name"], "type": card["type"]}
