"""FastAPI daemon for uChar.

Serves the PlayStation Console UI, live Chub.ai Discover Store integration,
Character Card V2 PNG parsing, REST APIs, and SSE token streaming.
"""

from pathlib import Path
from typing import Any
import base64
import json
import re
import struct
import urllib.parse
import urllib.request
import uuid

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import HTMLResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from uchar.config import AVATARS_DIR, DB_PATH, ensure_directories
from uchar.db.database import get_db
from uchar.memory.assembler import ContextAssembler
from uchar.memory.mind_drawer import MindDrawerManager
from uchar.inference.engine import InferenceEngine

ensure_directories()

app = FastAPI(title="uChar Sovereign AI Platform", version="0.2.0")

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
app.mount("/avatars", StaticFiles(directory=str(AVATARS_DIR)), name="avatars")

assembler = ContextAssembler()
drawer = MindDrawerManager()
engine = InferenceEngine()

BROWSER_UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/122.0.0.0 Safari/537.36"
)


# --- PNG Character Card V2 Parser ---
def parse_png_character_card(png_bytes: bytes) -> dict[str, Any]:
    """Extract Character Card V2/V1 JSON metadata from a PNG tEXt 'chara' chunk."""
    if len(png_bytes) < 8 or png_bytes[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError("Invalid PNG file signature.")

    pos = 8
    while pos + 8 <= len(png_bytes):
        length = struct.unpack(">I", png_bytes[pos : pos + 4])[0]
        chunk_type = png_bytes[pos + 4 : pos + 8]
        chunk_data = png_bytes[pos + 8 : pos + 8 + length]
        pos += 12 + length

        if chunk_type == b"tEXt" and b"\x00" in chunk_data:
            keyword, text_data = chunk_data.split(b"\x00", 1)
            if keyword.lower() == b"chara":
                decoded = base64.b64decode(text_data).decode("utf-8", errors="replace")
                raw_json = json.loads(decoded)
                return raw_json.get("data", raw_json)

    raise ValueError("No embedded 'chara' metadata chunk found in this PNG.")


def build_system_prompt_from_card(card: dict[str, Any], fallback_name: str, fallback_desc: str = "") -> tuple[str, str, str]:
    """Convert V2 character card fields into (name, system_prompt, personality_traits)."""
    name = (card.get("name") or fallback_name or "Unnamed Character").strip()
    desc = (card.get("description") or fallback_desc or "").strip()
    personality = (card.get("personality") or "").strip()
    scenario = (card.get("scenario") or "").strip()
    sys_prompt = (card.get("system_prompt") or "").strip()

    parts = []
    if sys_prompt:
        parts.append(sys_prompt)
    if desc:
        parts.append(desc)
    if scenario:
        parts.append(f"Scenario: {scenario}")

    combined_prompt = "\n\n".join(parts) if parts else f"You are {name}."
    traits = personality if personality else ", ".join(card.get("tags", [])[:6])
    return name, combined_prompt, traits


# --- Pydantic Models ---
class ChatStreamRequest(BaseModel):
    conversation_id: str
    message: str = ""
    temperature: float = 0.85
    max_tokens: int = 320
    regenerate: bool = False


class CreateConversationRequest(BaseModel):
    mode: str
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


class RenameConversationRequest(BaseModel):
    title: str


class EditMessageRequest(BaseModel):
    content: str


class SwipeMessageRequest(BaseModel):
    swipe_index: int


class StoreImportRequest(BaseModel):
    full_path: str
    max_res_url: str
    avatar_url: str | None = None
    name: str
    tagline: str = ""
    topics: list[str] = []


# --- UI Route ---
@app.get("/", response_class=HTMLResponse)
async def serve_dashboard():
    index_file = WEB_DIR / "index.html"
    if not index_file.exists():
        return HTMLResponse("<h1>uChar Web UI Initializing...</h1>", status_code=200)
    with open(index_file, "r", encoding="utf-8") as f:
        return HTMLResponse(f.read())


# --- System Telemetry ---
@app.get("/api/v1/system/status")
def get_system_status():
    server_online = engine._is_server_available()
    return {
        "status": "online" if server_online else "standby",
        "gpu": "RTX 4070",
        "vram_total_mb": 12282,
        "model": engine.model_path.name,
        "context_window": engine.n_ctx,
    }


# --- Characters & Worlds ---
@app.get("/api/v1/characters")
def list_characters():
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT id, name, avatar_path, system_prompt, personality_traits, created_at "
            "FROM characters ORDER BY created_at DESC;"
        )
        return [dict(r) for r in cursor.fetchall()]


@app.delete("/api/v1/characters/{char_id}")
def delete_character(char_id: str):
    avatar_path = None
    with get_db() as conn:
        row = conn.execute("SELECT avatar_path FROM characters WHERE id = ?;", (char_id,)).fetchone()
        if row:
            avatar_path = row["avatar_path"]
        conn.execute("DELETE FROM characters WHERE id = ?;", (char_id,))

    # Actually delete the PNG avatar file from U:\avatars
    deleted_file = False
    if avatar_path and avatar_path.startswith("/avatars/"):
        filename = Path(avatar_path).name
        target_file = (AVATARS_DIR / filename).resolve()
        if target_file.parent == AVATARS_DIR.resolve() and target_file.exists():
            target_file.unlink(missing_ok=True)
            deleted_file = True

    return {"status": "deleted", "id": char_id, "avatar_file_deleted": deleted_file}


@app.get("/api/v1/worlds")
def list_worlds():
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT id, name, banner_path, description, narrator_prompt, world_rules, created_at "
            "FROM worlds ORDER BY created_at DESC;"
        )
        worlds = [dict(r) for r in cursor.fetchall()]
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


# --- User Personas ---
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
        if req.is_default:
            conn.execute("UPDATE user_personas SET is_default = 0;")
        conn.execute(
            "INSERT INTO user_personas (id, name, bio, is_default) VALUES (?, ?, ?, ?);",
            (persona_id, req.name, req.bio, 1 if req.is_default else 0),
        )
    return {"id": persona_id, "name": req.name}


@app.post("/api/v1/user-personas/{persona_id}/default")
def set_default_user_persona(persona_id: str):
    with get_db() as conn:
        conn.execute("UPDATE user_personas SET is_default = 0;")
        conn.execute("UPDATE user_personas SET is_default = 1 WHERE id = ?;", (persona_id,))
    return {"status": "ok", "default_id": persona_id}


@app.delete("/api/v1/user-personas/{persona_id}")
def delete_user_persona(persona_id: str):
    avatar_path = None
    with get_db() as conn:
        row = conn.execute("SELECT avatar_path FROM user_personas WHERE id = ?;", (persona_id,)).fetchone()
        if row:
            avatar_path = row["avatar_path"]
        conn.execute("DELETE FROM user_personas WHERE id = ?;", (persona_id,))

    if avatar_path and avatar_path.startswith("/avatars/"):
        target_file = (AVATARS_DIR / Path(avatar_path).name).resolve()
        if target_file.parent == AVATARS_DIR.resolve() and target_file.exists():
            target_file.unlink(missing_ok=True)

    return {"status": "deleted", "id": persona_id}


@app.post("/api/v1/user-personas/{persona_id}/avatar")
async def upload_persona_avatar(persona_id: str, request: Request):
    """Upload a profile picture (PNG/JPG/WebP) for a user persona."""
    img_bytes = await request.body()
    if not img_bytes:
        raise HTTPException(status_code=400, detail="Empty image upload.")

    content_type = (request.headers.get("content-type") or "").lower()
    ext = ".png"
    if "jpeg" in content_type or "jpg" in content_type:
        ext = ".jpg"
    elif "webp" in content_type:
        ext = ".webp"

    safe_id = re.sub(r"[^a-zA-Z0-9_-]", "_", persona_id)
    filename = f"persona_{safe_id}_{uuid.uuid4().hex[:6]}{ext}"
    avatar_file = AVATARS_DIR / filename
    avatar_file.write_bytes(img_bytes)
    new_path = f"/avatars/{filename}"

    old_path = None
    with get_db() as conn:
        row = conn.execute("SELECT avatar_path FROM user_personas WHERE id = ?;", (persona_id,)).fetchone()
        if row:
            old_path = row["avatar_path"]
        conn.execute("UPDATE user_personas SET avatar_path = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?;", (new_path, persona_id))

    if old_path and old_path.startswith("/avatars/"):
        old_file = (AVATARS_DIR / Path(old_path).name).resolve()
        if old_file.parent == AVATARS_DIR.resolve() and old_file.exists():
            old_file.unlink(missing_ok=True)

    return {"status": "ok", "avatar_path": new_path}


# --- Conversations ---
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
            "SELECT id, sender, speaker_name, content, swipes, swipe_index, created_at FROM messages WHERE conversation_id = ? ORDER BY id ASC;",
            (conv_id,),
        )
        messages = []
        for r in cursor.fetchall():
            d = dict(r)
            try:
                d["swipes"] = json.loads(d["swipes"]) if d.get("swipes") else [d["content"]]
            except Exception:
                d["swipes"] = [d["content"]]
            d["swipe_index"] = d.get("swipe_index") or 0
            messages.append(d)

    drawer_state = drawer.get_drawer_state(conv_id)
    return {
        "conversation": dict(conv),
        "messages": messages,
        "drawer": {
            "tier1_anchors": drawer_state.tier1_anchors,
            "tier3_episodes": drawer_state.tier3_episodes,
        },
    }


@app.patch("/api/v1/conversations/{conv_id}")
def rename_conversation(conv_id: str, req: RenameConversationRequest):
    new_title = req.title.strip()
    if not new_title:
        raise HTTPException(status_code=400, detail="Title cannot be empty.")
    with get_db() as conn:
        conn.execute(
            "UPDATE conversations SET title = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?;",
            (new_title, conv_id),
        )
    return {"status": "renamed", "id": conv_id, "title": new_title}


@app.delete("/api/v1/conversations/{conv_id}")
def delete_conversation(conv_id: str):
    with get_db() as conn:
        conn.execute("DELETE FROM conversations WHERE id = ?;", (conv_id,))
    return {"status": "deleted", "id": conv_id}


@app.delete("/api/v1/messages/{msg_id}")
def delete_message(msg_id: int):
    with get_db() as conn:
        conn.execute("DELETE FROM messages WHERE id = ?;", (msg_id,))
    return {"status": "deleted", "id": msg_id}


@app.patch("/api/v1/messages/{msg_id}")
def edit_message(msg_id: int, req: EditMessageRequest):
    new_text = req.content.strip()
    if not new_text:
        raise HTTPException(status_code=400, detail="Message content cannot be empty.")

    with get_db() as conn:
        row = conn.execute("SELECT content, swipes, swipe_index FROM messages WHERE id = ?;", (msg_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Message not found.")

        try:
            swipes = json.loads(row["swipes"]) if row["swipes"] else [row["content"]]
        except Exception:
            swipes = [row["content"]]

        idx = row["swipe_index"] or 0
        if 0 <= idx < len(swipes):
            swipes[idx] = new_text
        else:
            swipes = [new_text]
            idx = 0

        conn.execute(
            "UPDATE messages SET content = ?, swipes = ?, swipe_index = ? WHERE id = ?;",
            (new_text, json.dumps(swipes), idx, msg_id),
        )
    return {"status": "updated", "id": msg_id, "content": new_text, "swipes": swipes, "swipe_index": idx}


@app.patch("/api/v1/messages/{msg_id}/swipe")
def swipe_message(msg_id: int, req: SwipeMessageRequest):
    with get_db() as conn:
        row = conn.execute("SELECT content, swipes FROM messages WHERE id = ?;", (msg_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Message not found.")

        try:
            swipes = json.loads(row["swipes"]) if row["swipes"] else [row["content"]]
        except Exception:
            swipes = [row["content"]]

        if not swipes:
            raise HTTPException(status_code=400, detail="No swipes available.")

        idx = max(0, min(req.swipe_index, len(swipes) - 1))
        chosen_text = swipes[idx]
        conn.execute(
            "UPDATE messages SET content = ?, swipe_index = ? WHERE id = ?;",
            (chosen_text, idx, msg_id),
        )
    return {"status": "ok", "id": msg_id, "content": chosen_text, "swipes": swipes, "swipe_index": idx}


@app.post("/api/v1/chat/stream")
def chat_stream(req: ChatStreamRequest):
    player_name = "User"
    player_bio = ""
    char_name = "Character"
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT u.name as player_name, u.bio as player_bio, ch.name as char_name, c.mode
            FROM conversations c
            LEFT JOIN user_personas u ON c.user_persona_id = u.id
            LEFT JOIN characters ch ON c.character_id = ch.id
            WHERE c.id = ?;
            """,
            (req.conversation_id,),
        )
        row = cursor.fetchone()
        if row:
            if row["player_name"]:
                player_name = row["player_name"]
            if row["player_bio"]:
                player_bio = row["player_bio"]
            if row["char_name"]:
                char_name = row["char_name"]
            elif row["mode"] == "world":
                char_name = "Narrator"

        user_msg_id = None
        regen_target_id = None
        existing_swipes: list[str] = []

        if req.regenerate:
            last_bot = cursor.execute(
                "SELECT id, content, swipes FROM messages WHERE conversation_id = ? AND sender != 'user' ORDER BY id DESC LIMIT 1;",
                (req.conversation_id,),
            ).fetchone()
            if last_bot:
                regen_target_id = last_bot["id"]
                try:
                    existing_swipes = json.loads(last_bot["swipes"]) if last_bot["swipes"] else [last_bot["content"]]
                except Exception:
                    existing_swipes = [last_bot["content"]]
        else:
            cur_u = conn.execute(
                "INSERT INTO messages (conversation_id, sender, speaker_name, content) VALUES (?, 'user', ?, ?);",
                (req.conversation_id, player_name, req.message),
            )
            user_msg_id = cur_u.lastrowid
            conn.execute("UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?;", (req.conversation_id,))

    # Assemble context; if regenerating, omit the last assistant turn so we re-roll cleanly
    ctx = assembler.assemble(req.conversation_id, new_user_message=None)
    if req.regenerate and regen_target_id is not None and ctx.messages and ctx.messages[-1]["role"] == "assistant":
        trimmed_messages = ctx.messages[:-1]
        prompt_text = assembler._render_llama3_prompt(ctx.system_prompt, trimmed_messages)
    else:
        prompt_text = ctx.prompt_text

    # Substitute Character Card V2 placeholders ({{user}}, {{char}})
    prompt_text = re.sub(r"\{\{\s*user\s*\}\}", player_name, prompt_text, flags=re.IGNORECASE)
    prompt_text = re.sub(r"\{\{\s*char\s*\}\}", char_name, prompt_text, flags=re.IGNORECASE)

    # Inject active player persona, ironclad anti-godmodding, pacing, and formatting rules
    first_name = player_name.split()[0] if player_name else "User"
    extra_directives = (
        f"\n\n[Active Player Identity]\n"
        f"The player's name is {player_name} (never call them 'V' or any other name unless explicitly stated). "
        + (f"Background: {player_bio}" if player_bio else "")
        + f"\n\n[STRICT ROLEPLAY RULES — NEVER BREAK THESE]\n"
        f"1. NEVER write dialogue, actions, thoughts, facial expressions, or decisions for {player_name} (never write 'You say...', 'You nod...', '{first_name} asks...').\n"
        f"2. ONLY control NPCs and describe the environment reacting to {player_name}. Stop your response immediately when it is {player_name}'s turn to speak or act.\n"
        f"3. Keep responses concise and well-paced (1 to 3 short paragraphs) so every turn ends cleanly on a complete sentence.\n"
        f"4. Use *asterisks* for physical actions and scene narration. Use normal plain text for spoken dialogue. Treat [square brackets] from {player_name} as direct out-of-character or in-universe canon instructions to obey immediately."
    )

    prompt_text = prompt_text.replace(
        "<|eot_id|><|start_header_id|>user<|end_header_id|>",
        f"{extra_directives}<|eot_id|><|start_header_id|>user<|end_header_id|>",
        1,
    )

    def event_stream():
        full_response = []
        finish_reason = None
        try:
            if user_msg_id is not None:
                yield f"data: {json.dumps({'user_message_id': user_msg_id})}\n\n"

            for chunk in engine.stream_generate(
                prompt_text,
                temperature=req.temperature,
                max_tokens=req.max_tokens,
            ):
                if chunk.token:
                    full_response.append(chunk.token)
                    yield f"data: {json.dumps({'token': chunk.token})}\n\n"
                if chunk.finish_reason:
                    finish_reason = chunk.finish_reason

            bot_text = "".join(full_response).strip()
            # If cut off mid-sentence by max_tokens, trim cleanly to last sentence ending
            if finish_reason == "length" and bot_text and bot_text[-1] not in ".!?\"*":
                last_end = max(bot_text.rfind("."), bot_text.rfind("!"), bot_text.rfind("?"))
                if last_end > len(bot_text) * 0.4:
                    bot_text = bot_text[: last_end + 1].strip()
                    yield f"data: {json.dumps({'replace': bot_text})}\n\n"

            with get_db() as conn:
                if req.regenerate and regen_target_id is not None:
                    updated_swipes = existing_swipes + [bot_text]
                    new_idx = len(updated_swipes) - 1
                    conn.execute(
                        "UPDATE messages SET content = ?, swipes = ?, swipe_index = ? WHERE id = ?;",
                        (bot_text, json.dumps(updated_swipes), new_idx, regen_target_id),
                    )
                    msg_id = regen_target_id
                else:
                    updated_swipes = [bot_text]
                    new_idx = 0
                    cur = conn.execute(
                        "INSERT INTO messages (conversation_id, sender, speaker_name, content, swipes, swipe_index) VALUES (?, 'character', ?, ?, ?, ?);",
                        (req.conversation_id, char_name, bot_text, json.dumps(updated_swipes), new_idx),
                    )
                    msg_id = cur.lastrowid
                conn.execute("UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?;", (req.conversation_id,))

            yield f"data: {json.dumps({'done': True, 'speaker': char_name, 'message_id': msg_id, 'swipes': updated_swipes, 'swipe_index': new_idx})}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'error': str(e)})}\n\n"

    return StreamingResponse(event_stream(), media_type="text/event-stream")


# --- Memory Drawer ---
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


# --- Discover Store (Live Chub.ai Character PNG Browser & Importer) ---
@app.get("/api/v1/store/search")
def store_search(
    q: str = "",
    sort: str = "download_count",
    nsfw: bool = False,
    page: int = 1,
    limit: int = 24,
):
    """Search live community Character Card V2 PNGs on Chub.ai."""
    valid_sorts = {"download_count", "star_count", "created_at", "rating", "n_favorites"}
    sort_param = sort if sort in valid_sorts else "download_count"

    params: dict[str, Any] = {
        "first": min(max(limit, 6), 40),
        "page": max(page, 1),
        "namespace": "characters",
        "nsfw": "true" if nsfw else "false",
        "nsfl": "false",
        "sort": sort_param,
        "min_tokens": 50,
    }
    if q.strip():
        params["search"] = q.strip()

    url = f"https://api.chub.ai/search?{urllib.parse.urlencode(params)}"
    req = urllib.request.Request(url, headers={"User-Agent": BROWSER_UA})

    try:
        with urllib.request.urlopen(req, timeout=12) as res:
            raw = json.loads(res.read().decode("utf-8"))
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Chub.ai store unreachable: {e}")

    nodes = raw.get("data", {}).get("nodes", [])
    items = []
    for n in nodes:
        full_path = n.get("fullPath", "")
        author = full_path.split("/")[0] if "/" in full_path else "Anonymous"
        items.append(
            {
                "id": str(n.get("id", "")),
                "name": n.get("name", "Untitled"),
                "author": author,
                "full_path": full_path,
                "tagline": (n.get("tagline") or "").strip(),
                "avatar_url": n.get("avatar_url") or "",
                "max_res_url": n.get("max_res_url") or "",
                "topics": [t for t in (n.get("topics") or []) if t][:5],
                "stars": n.get("starCount", 0),
                "tokens": n.get("nTokens", 0),
                "nsfw": bool(n.get("nsfw_image", False)),
            }
        )

    return {"items": items, "page": page}


@app.post("/api/v1/store/import")
def store_import_card(req: StoreImportRequest):
    """Download the official Chub.ai Character Card V2 PNG, parse metadata, and save to library."""
    png_url = req.max_res_url or req.avatar_url
    if not png_url:
        raise HTTPException(status_code=400, detail="No PNG URL available for this card.")

    http_req = urllib.request.Request(png_url, headers={"User-Agent": BROWSER_UA})
    try:
        with urllib.request.urlopen(http_req, timeout=15) as res:
            png_bytes = res.read()
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Failed to download character PNG: {e}")

    safe_slug = re.sub(r"[^a-zA-Z0-9_-]", "_", req.full_path)[:48]
    char_id = f"char_{safe_slug}_{uuid.uuid4().hex[:6]}"
    avatar_filename = f"{char_id}.png"
    avatar_file = AVATARS_DIR / avatar_filename
    avatar_file.write_bytes(png_bytes)

    # Parse embedded V2 PNG metadata if present
    try:
        card_data = parse_png_character_card(png_bytes)
        name, sys_prompt, traits = build_system_prompt_from_card(card_data, req.name, req.tagline)
    except Exception:
        name = req.name
        sys_prompt = req.tagline or f"You are {req.name}."
        traits = ", ".join(req.topics[:6])

    avatar_url_local = f"/avatars/{avatar_filename}"

    with get_db() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO characters (id, name, avatar_path, system_prompt, personality_traits)
            VALUES (?, ?, ?, ?, ?);
            """,
            (char_id, name, avatar_url_local, sys_prompt, traits),
        )

    return {
        "status": "imported",
        "id": char_id,
        "name": name,
        "avatar_path": avatar_url_local,
    }


@app.post("/api/v1/store/upload-png")
async def store_upload_png(request: Request):
    """Import a local Character Card V2 PNG uploaded directly from disk."""
    png_bytes = await request.body()
    if not png_bytes:
        raise HTTPException(status_code=400, detail="Empty file upload.")

    try:
        card_data = parse_png_character_card(png_bytes)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    name, sys_prompt, traits = build_system_prompt_from_card(card_data, "Imported Character")
    safe_slug = re.sub(r"[^a-zA-Z0-9_-]", "_", name.lower())[:32]
    char_id = f"char_{safe_slug}_{uuid.uuid4().hex[:6]}"
    avatar_filename = f"{char_id}.png"
    (AVATARS_DIR / avatar_filename).write_bytes(png_bytes)
    avatar_url_local = f"/avatars/{avatar_filename}"

    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO characters (id, name, avatar_path, system_prompt, personality_traits)
            VALUES (?, ?, ?, ?, ?);
            """,
            (char_id, name, avatar_url_local, sys_prompt, traits),
        )

    return {
        "status": "imported",
        "id": char_id,
        "name": name,
        "avatar_path": avatar_url_local,
    }
