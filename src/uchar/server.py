"""FastAPI daemon for uChar.

Serves the PlayStation 3-Tier Console UI, Creator Studio, live Chub.ai Discover Store,
Character Card V2 PNG parsing, Storage & Update Managers, AI/Server Power Controls,
and SSE token streaming.
"""

from pathlib import Path
from typing import Any
import base64
import datetime
import json
import os
import re
import shutil
import struct
import subprocess
import threading
import time
import urllib.parse
import urllib.request
import uuid

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.responses import HTMLResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from uchar.config import (
    AVATARS_DIR,
    BASE_STORAGE,
    CACHE_DIR,
    DATA_DIR,
    DB_PATH,
    MODELS_DIR,
    WORLDS_DIR,
    ensure_directories,
)
from uchar.db.database import get_db, init_db
from uchar.memory.assembler import ContextAssembler
from uchar.memory.mind_drawer import MindDrawerManager
from uchar.memory.summarizer import MemorySummarizer
from uchar.inference.engine import InferenceEngine

ensure_directories()
init_db()

APP_VERSION = "v0.3.0"
REPO_URL = "https://github.com/Ghost3379/uChar"
REPO_ROOT = Path(__file__).resolve().parent.parent.parent
SERVER_START_TIME = time.time()
RESTART_EXIT_CODE = 42

app = FastAPI(title="uChar Sovereign AI Platform", version=APP_VERSION)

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
summarizer = MemorySummarizer()
engine = InferenceEngine()

BROWSER_UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/122.0.0.0 Safari/537.36"
)

_vram_cache: dict[str, Any] = {"ts": 0.0, "used_mb": 0, "total_mb": 12282}


# --- Helpers ---
def _run_git(args: list[str], timeout: int = 10) -> tuple[int, str, str]:
    try:
        res = subprocess.run(
            ["git", *args],
            cwd=str(REPO_ROOT),
            capture_output=True,
            text=True,
            timeout=timeout,
        )
        return res.returncode, res.stdout.strip(), res.stderr.strip()
    except Exception as e:
        return 1, "", str(e)


def _get_git_info() -> tuple[str, str]:
    rc_c, commit, _ = _run_git(["rev-parse", "--short", "HEAD"], timeout=4)
    rc_b, branch, _ = _run_git(["rev-parse", "--abbrev-ref", "HEAD"], timeout=4)
    return (commit if rc_c == 0 and commit else "unknown"), (branch if rc_b == 0 and branch else "main")


def _get_vram_info() -> tuple[int, int]:
    now = time.time()
    if now - _vram_cache["ts"] < 10.0:
        return int(_vram_cache["used_mb"]), int(_vram_cache["total_mb"])
    try:
        res = subprocess.run(
            ["nvidia-smi", "--query-gpu=memory.used,memory.total", "--format=csv,noheader,nounits"],
            capture_output=True,
            text=True,
            timeout=3,
        )
        if res.returncode == 0 and res.stdout.strip():
            first_line = res.stdout.strip().splitlines()[0]
            used_s, total_s = [p.strip() for p in first_line.split(",")[:2]]
            _vram_cache["used_mb"] = int(float(used_s))
            _vram_cache["total_mb"] = int(float(total_s))
            _vram_cache["ts"] = now
    except Exception:
        pass
    return int(_vram_cache["used_mb"]), int(_vram_cache["total_mb"])


def _dir_size_bytes(path: Path) -> int:
    if not path.exists():
        return 0
    total = 0
    for p in path.rglob("*"):
        if p.is_file():
            try:
                total += p.stat().st_size
            except OSError:
                pass
    return total


def _save_data_url_to_avatars(data_url: str | None, slug_prefix: str) -> str:
    """Decode a base64 data:image/* URL and save it into AVATARS_DIR."""
    if not data_url or not data_url.startswith("data:image/"):
        return ""
    try:
        header, b64_payload = data_url.split(",", 1)
        mime_match = re.match(r"data:image/([a-zA-Z0-9.+-]+);base64", header)
        subtype = (mime_match.group(1).lower() if mime_match else "png")
        ext = ".png"
        if "jpeg" in subtype or "jpg" in subtype:
            ext = ".jpg"
        elif "webp" in subtype:
            ext = ".webp"

        img_bytes = base64.b64decode(b64_payload)
        filename = f"{slug_prefix}{ext}"
        (AVATARS_DIR / filename).write_bytes(img_bytes)
        return f"/avatars/{filename}"
    except Exception:
        return ""


def _safe_unlink_avatar(avatar_path: str | None) -> bool:
    if not avatar_path or not avatar_path.startswith("/avatars/"):
        return False
    target = (AVATARS_DIR / Path(avatar_path).name).resolve()
    if target.parent == AVATARS_DIR.resolve() and target.exists():
        target.unlink(missing_ok=True)
        return True
    return False


def _stop_llama_server_only() -> None:
    """Terminate ONLY the local llama-server.exe AI process. Never touch the host OS."""
    if os.name == "nt":
        try:
            subprocess.run(
                ["taskkill", "/IM", "llama-server.exe", "/F"],
                capture_output=True,
                timeout=5,
            )
        except Exception:
            pass
    else:
        try:
            subprocess.run(["pkill", "-f", "llama-server"], capture_output=True, timeout=5)
        except Exception:
            pass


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


def build_card_fields(card: dict[str, Any], fallback_name: str, fallback_desc: str = "") -> tuple[str, str, str, str, str]:
    """Convert V2 character card fields into (name, system_prompt, personality_traits, scenario, first_mes)."""
    name = (card.get("name") or fallback_name or "Unnamed Character").strip()
    desc = (card.get("description") or fallback_desc or "").strip()
    personality = (card.get("personality") or "").strip()
    scenario = (card.get("scenario") or "").strip()
    first_mes = (card.get("first_mes") or "").strip()
    sys_prompt = (card.get("system_prompt") or "").strip()

    parts = []
    if sys_prompt:
        parts.append(sys_prompt)
    if desc:
        parts.append(desc)

    combined_prompt = "\n\n".join(parts) if parts else f"You are {name}."
    traits = personality if personality else ", ".join(card.get("tags", [])[:6])
    return name, combined_prompt, traits, scenario, first_mes


# --- Pydantic Models ---
class ChatStreamRequest(BaseModel):
    conversation_id: str
    message: str = ""
    temperature: float | None = None
    max_tokens: int | None = None
    regenerate: bool = False


class CreateCharacterRequest(BaseModel):
    name: str
    personality_traits: str = ""
    system_prompt: str = ""
    scenario: str = ""
    first_mes: str = ""
    cover_data_url: str | None = None


class CreateWorldRequest(BaseModel):
    name: str
    description: str = ""
    narrator_prompt: str = ""
    world_rules: str = ""
    cover_data_url: str | None = None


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


class UpdateUserPersonaRequest(BaseModel):
    name: str
    bio: str = ""


class UpdateConversationPersonaRequest(BaseModel):
    user_persona_id: str


class UpdateConversationMemoryRequest(BaseModel):
    text: str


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
    source: str = "chub"
    source_id: str = ""
    full_path: str = ""
    max_res_url: str = ""
    avatar_url: str | None = None
    name: str
    tagline: str = ""
    topics: list[str] = []
    card_data: dict[str, Any] | None = None


class DevicePairRequest(BaseModel):
    code: str
    device_name: str = "Android Phone"
    device_model: str = "Unknown"


class AuthVerifyRequest(BaseModel):
    passkey: str


class AuthChangePasskeyRequest(BaseModel):
    current_passkey: str
    new_passkey: str


class SystemSettingsUpdateRequest(BaseModel):
    nsfw_enabled: bool | None = None
    search_sources: list[str] | None = None
    search_mode: str | None = None
    max_tokens: int | None = None
    temperature: float | None = None


_pending_pair_codes: dict[str, float] = {}  # code -> expiry_timestamp


def _detect_host_ip() -> str:
    """Prefer Tailscale 100.x.y.z IP, then real LAN (skipping NordVPN 10.5.x.x & loopback)."""
    import socket
    try:
        hostname = socket.gethostname()
        ips = socket.gethostbyname_ex(hostname)[2]
        # 1. Tailscale CGNAT range (100.64.0.0/10)
        for ip in ips:
            if ip.startswith("100."):
                return ip
        # 2. Standard home/office LAN ranges (skip NordLynx 10.5.x.x & link-local 169.254.x.x)
        for ip in ips:
            if ip.startswith("192.168.") or ip.startswith("172."):
                return ip
        for ip in ips:
            if not ip.startswith("127.") and not ip.startswith("10.5.") and not ip.startswith("169.254."):
                return ip
    except Exception:
        pass
    return "127.0.0.1"


def _start_udp_discovery_responder() -> None:
    """Respond to UDP LAN broadcast 'UCHAR_DISCOVER' on port 7778 so uCp auto-reconnects if IP changes."""
    import socket

    def _listen():
        sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        try:
            sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            sock.bind(("0.0.0.0", 7778))
            while True:
                data, addr = sock.recvfrom(1024)
                if b"UCHAR_DISCOVER" in data:
                    # Pick the exact local interface IP that routes back to the phone!
                    ip = _detect_host_ip()
                    try:
                        probe = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
                        probe.connect((addr[0], 9))
                        routed_ip = probe.getsockname()[0]
                        probe.close()
                        if routed_ip and not routed_ip.startswith("127."):
                            ip = routed_ip
                    except Exception:
                        pass
                    reply = json.dumps({
                        "app": "uChar",
                        "host": f"http://{ip}:7777",
                        "hostname": socket.gethostname(),
                    }).encode("utf-8")
                    sock.sendto(reply, addr)
        except Exception:
            pass
        finally:
            try:
                sock.close()
            except Exception:
                pass

    threading.Thread(target=_listen, daemon=True, name="uchar-udp-discovery").start()


_start_udp_discovery_responder()


# --- UI Route ---
@app.get("/", response_class=HTMLResponse)
async def serve_dashboard():
    index_file = WEB_DIR / "index.html"
    if not index_file.exists():
        return HTMLResponse("<h1>uChar Web UI Initializing...</h1>", status_code=200)
    with open(index_file, "r", encoding="utf-8") as f:
        return HTMLResponse(f.read())


# --- System Telemetry, Power, Storage & Updates ---
@app.get("/api/v1/system/status")
def get_system_status():
    server_online = engine._is_server_available()
    used_mb, total_mb = _get_vram_info()
    commit, branch = _get_git_info()
    return {
        "status": "online" if server_online else "standby",
        "gpu": "RTX 4070",
        "vram_total_mb": total_mb,
        "vram_used_mb": used_mb,
        "model": engine.model_path.name,
        "context_window": engine.n_ctx,
        "uptime_seconds": int(time.time() - SERVER_START_TIME),
        "version": APP_VERSION,
        "commit": commit,
        "branch": branch,
        "repo_url": REPO_URL,
    }


@app.post("/api/v1/system/restart")
def system_restart():
    """Restart ONLY the local AI inference engine and uChar web server (never the host PC)."""
    def _do_restart():
        time.sleep(0.5)
        _stop_llama_server_only()
        os._exit(RESTART_EXIT_CODE)

    threading.Thread(target=_do_restart, daemon=True).start()
    return {"status": "restarting", "scope": "ai_and_server"}


@app.post("/api/v1/system/shutdown")
def system_shutdown():
    """Shut down ONLY the local AI inference engine and uChar web server (never the host PC)."""
    def _do_shutdown():
        time.sleep(0.5)
        _stop_llama_server_only()
        os._exit(0)

    threading.Thread(target=_do_shutdown, daemon=True).start()
    return {"status": "shutdown", "scope": "ai_and_server"}


@app.get("/api/v1/system/storage")
def get_system_storage():
    """Inspect real U:\\ disk usage and uChar directory breakdown."""
    usage = shutil.disk_usage(BASE_STORAGE)
    drive_total_gb = round(usage.total / (1024 ** 3), 2)
    free_gb = round(usage.free / (1024 ** 3), 2)

    models_bytes = _dir_size_bytes(MODELS_DIR)
    avatars_bytes = _dir_size_bytes(AVATARS_DIR) + _dir_size_bytes(WORLDS_DIR)
    db_bytes = _dir_size_bytes(DATA_DIR)
    cache_bytes = _dir_size_bytes(CACHE_DIR)

    used_by_uchar_gb = round((models_bytes + avatars_bytes + db_bytes + cache_bytes) / (1024 ** 3), 2)

    gguf_files = list(MODELS_DIR.glob("*.gguf")) if MODELS_DIR.exists() else []
    if gguf_files:
        primary_name = gguf_files[0].name
        model_detail = f"{primary_name} ({len(gguf_files)} model{'s' if len(gguf_files) != 1 else ''})"
    else:
        model_detail = "No GGUF models found"

    with get_db() as conn:
        c_count = conn.execute("SELECT COUNT(*) FROM characters;").fetchone()[0]
        w_count = conn.execute("SELECT COUNT(*) FROM worlds;").fetchone()[0]
        p_count = conn.execute("SELECT COUNT(*) FROM user_personas;").fetchone()[0]
        conv_count = conn.execute("SELECT COUNT(*) FROM conversations;").fetchone()[0]
        msg_count = conn.execute("SELECT COUNT(*) FROM messages;").fetchone()[0]
        anc_count = conn.execute("SELECT COUNT(*) FROM memory_anchors;").fetchone()[0]

    return {
        "mount": str(BASE_STORAGE),
        "drive_total_gb": drive_total_gb,
        "used_by_uchar_gb": used_by_uchar_gb,
        "free_gb": free_gb,
        "breakdown": [
            {
                "id": "models",
                "label": "AI Models (GGUF)",
                "detail": model_detail,
                "size_mb": round(models_bytes / (1024 ** 2), 1),
                "color": "#38bdf8",
            },
            {
                "id": "avatars",
                "label": "Character Cards & Avatars",
                "detail": f"{c_count} characters · {w_count} worlds · {p_count} personas",
                "size_mb": round(avatars_bytes / (1024 ** 2), 1),
                "color": "#a855f7",
            },
            {
                "id": "database",
                "label": "SQLite Chats & 3-Tier Memory",
                "detail": f"{conv_count} story saves · {msg_count} messages · {anc_count} anchors",
                "size_mb": round(db_bytes / (1024 ** 2), 1),
                "color": "#10b981",
            },
            {
                "id": "cache",
                "label": "KV Prompt & Temporary Cache",
                "detail": "Safe to clear anytime without losing chats",
                "size_mb": round(cache_bytes / (1024 ** 2), 1),
                "color": "#f59e0b",
            },
        ],
    }


@app.post("/api/v1/system/storage/clear-cache")
def clear_system_cache():
    """Safely delete temporary files inside CACHE_DIR only."""
    freed_bytes = 0
    if CACHE_DIR.exists():
        for item in list(CACHE_DIR.iterdir()):
            try:
                if item.is_file() or item.is_symlink():
                    freed_bytes += item.stat().st_size
                    item.unlink(missing_ok=True)
                elif item.is_dir():
                    freed_bytes += _dir_size_bytes(item)
                    shutil.rmtree(item, ignore_errors=True)
            except OSError:
                pass
    return {"status": "cleared", "freed_mb": round(freed_bytes / (1024 ** 2), 2)}


@app.get("/api/v1/system/update/check")
def check_system_update():
    """Fetch origin and compare HEAD against origin/main."""
    current_commit, branch = _get_git_info()
    rc_fetch, _, err_fetch = _run_git(["fetch", "origin"], timeout=10)
    if rc_fetch != 0:
        raise HTTPException(status_code=502, detail=f"Git fetch failed: {err_fetch}")

    rc_lat, latest_commit, _ = _run_git(["rev-parse", "--short", f"origin/{branch}"], timeout=5)
    if rc_lat != 0 or not latest_commit:
        latest_commit = current_commit

    _, log_out, _ = _run_git(["log", f"HEAD..origin/{branch}", "--pretty=format:%s"], timeout=5)
    changelog = [line.strip() for line in log_out.splitlines() if line.strip()]
    update_available = (latest_commit != current_commit) and len(changelog) > 0

    return {
        "current_version": APP_VERSION,
        "latest_version": APP_VERSION if not update_available else f"{APP_VERSION}+",
        "current_commit": current_commit,
        "latest_commit": latest_commit,
        "branch": branch,
        "repo_url": REPO_URL,
        "update_available": update_available,
        "checked_at": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "changelog": changelog,
    }


@app.post("/api/v1/system/update/apply")
def apply_system_update():
    """Fast-forward pull from origin/main if working tree is clean."""
    _, dirty, _ = _run_git(["status", "--porcelain"], timeout=5)
    if dirty:
        raise HTTPException(
            status_code=409,
            detail="Working tree has local uncommitted changes. Commit or stash them before updating.",
        )

    old_commit, branch = _get_git_info()
    rc_pull, out_pull, err_pull = _run_git(["pull", "--ff-only", "origin", branch], timeout=25)
    if rc_pull != 0:
        raise HTTPException(status_code=409, detail=f"Git pull failed: {err_pull or out_pull}")

    new_commit, _ = _get_git_info()

    # Check if pyproject.toml or uv.lock changed; if so run uv sync
    if new_commit != old_commit:
        _, diff_files, _ = _run_git(["diff", "--name-only", old_commit, new_commit], timeout=5)
        changed = set(diff_files.splitlines())
        if "pyproject.toml" in changed or "uv.lock" in changed:
            try:
                subprocess.run(["uv", "sync"], cwd=str(REPO_ROOT), capture_output=True, timeout=60)
            except Exception:
                pass

    return {
        "status": "updated",
        "version": APP_VERSION,
        "commit": new_commit,
        "message": "Already up to date." if new_commit == old_commit else f"Updated to {new_commit}.",
    }


# --- Unified Passkey Auth & Synced System Settings (PC & Mobile uCp) ---
def _get_stored_passkey() -> str:
    with get_db() as conn:
        row = conn.execute("SELECT value FROM system_settings WHERE key = 'passkey';").fetchone()
        return row["value"] if row and row["value"] else "uchar"


VALID_SEARCH_SOURCES = ["chub", "wyvern", "pygmalion"]


def _get_nsfw_enabled() -> bool:
    with get_db() as conn:
        row = conn.execute("SELECT value FROM system_settings WHERE key = 'nsfw_enabled';").fetchone()
        return bool(row and str(row["value"]).lower() == "true")


def _get_search_sources() -> list[str]:
    with get_db() as conn:
        row = conn.execute("SELECT value FROM system_settings WHERE key = 'search_sources';").fetchone()
        if row and row["value"]:
            try:
                parsed = json.loads(row["value"])
                clean = [s for s in parsed if s in VALID_SEARCH_SOURCES]
                if clean:
                    return clean
            except Exception:
                pass
    return list(VALID_SEARCH_SOURCES)


def _get_search_mode() -> str:
    with get_db() as conn:
        row = conn.execute("SELECT value FROM system_settings WHERE key = 'search_mode';").fetchone()
        if row and row["value"] in ("precise", "broad"):
            return row["value"]
    return "precise"


def _get_max_tokens() -> int:
    with get_db() as conn:
        row = conn.execute("SELECT value FROM system_settings WHERE key = 'max_tokens';").fetchone()
        if row and row["value"]:
            try:
                return min(max(int(row["value"]), 64), 1024)
            except Exception:
                pass
    return 180


def _get_temperature() -> float:
    with get_db() as conn:
        row = conn.execute("SELECT value FROM system_settings WHERE key = 'temperature';").fetchone()
        if row and row["value"]:
            try:
                return min(max(float(row["value"]), 0.1), 1.5)
            except Exception:
                pass
    return 0.85


@app.get("/api/v1/system/settings")
def get_system_settings():
    return {
        "nsfw_enabled": _get_nsfw_enabled(),
        "search_sources": _get_search_sources(),
        "search_mode": _get_search_mode(),
        "max_tokens": _get_max_tokens(),
        "temperature": _get_temperature(),
    }


@app.patch("/api/v1/system/settings")
def update_system_settings(req: SystemSettingsUpdateRequest):
    with get_db() as conn:
        if req.nsfw_enabled is not None:
            conn.execute(
                "INSERT OR REPLACE INTO system_settings (key, value, updated_at) VALUES ('nsfw_enabled', ?, CURRENT_TIMESTAMP);",
                ("true" if req.nsfw_enabled else "false",),
            )
        if req.search_sources is not None:
            clean = [s for s in req.search_sources if s in VALID_SEARCH_SOURCES]
            if not clean:
                clean = ["chub"]
            conn.execute(
                "INSERT OR REPLACE INTO system_settings (key, value, updated_at) VALUES ('search_sources', ?, CURRENT_TIMESTAMP);",
                (json.dumps(clean),),
            )
        if req.search_mode in ("precise", "broad"):
            conn.execute(
                "INSERT OR REPLACE INTO system_settings (key, value, updated_at) VALUES ('search_mode', ?, CURRENT_TIMESTAMP);",
                (req.search_mode,),
            )
        if req.max_tokens is not None:
            clamped = min(max(int(req.max_tokens), 64), 1024)
            conn.execute(
                "INSERT OR REPLACE INTO system_settings (key, value, updated_at) VALUES ('max_tokens', ?, CURRENT_TIMESTAMP);",
                (str(clamped),),
            )
        if req.temperature is not None:
            clamped_t = round(min(max(float(req.temperature), 0.1), 1.5), 2)
            conn.execute(
                "INSERT OR REPLACE INTO system_settings (key, value, updated_at) VALUES ('temperature', ?, CURRENT_TIMESTAMP);",
                (str(clamped_t),),
            )
    return {
        "status": "updated",
        "nsfw_enabled": _get_nsfw_enabled(),
        "search_sources": _get_search_sources(),
        "search_mode": _get_search_mode(),
        "max_tokens": _get_max_tokens(),
        "temperature": _get_temperature(),
    }


@app.post("/api/v1/auth/verify")
def verify_passkey(req: AuthVerifyRequest):
    return {"valid": req.passkey.strip() == _get_stored_passkey()}


@app.post("/api/v1/auth/passkey")
def change_passkey(req: AuthChangePasskeyRequest):
    current = req.current_passkey.strip()
    new_key = req.new_passkey.strip()
    if current != _get_stored_passkey():
        raise HTTPException(status_code=403, detail="Current passkey is incorrect.")
    if len(new_key) < 2:
        raise HTTPException(status_code=400, detail="New passkey must be at least 2 characters.")
    with get_db() as conn:
        conn.execute(
            "INSERT OR REPLACE INTO system_settings (key, value, updated_at) VALUES ('passkey', ?, CURRENT_TIMESTAMP);",
            (new_key,),
        )
    return {"status": "updated"}


# --- Paired Mobile Devices (uCp Companion App) ---
@app.get("/api/v1/devices")
def list_paired_devices():
    with get_db() as conn:
        rows = conn.execute(
            "SELECT id, device_name, device_model, paired_at, last_seen FROM paired_devices ORDER BY paired_at DESC;"
        ).fetchall()
        return [dict(r) for r in rows]


@app.post("/api/v1/devices/pair-code")
def generate_pair_code():
    """Generate a 5-minute 6-digit pairing code and QR payload for uCp."""
    import random
    import socket

    # Purge expired codes
    now = time.time()
    for c in [k for k, exp in _pending_pair_codes.items() if exp < now]:
        _pending_pair_codes.pop(c, None)

    code = f"{random.randint(100000, 999999)}"
    expires_in = 300
    _pending_pair_codes[code] = now + expires_in

    host_ip = _detect_host_ip()
    host_url = f"http://{host_ip}:7777"
    qr_payload = json.dumps(
        {
            "app": "uChar",
            "host": host_url,
            "code": code,
            "hostname": socket.gethostname(),
        },
        separators=(",", ":"),
    )
    return {
        "code": code,
        "host_url": host_url,
        "expires_in_seconds": expires_in,
        "qr_payload": qr_payload,
    }


@app.post("/api/v1/devices/pair")
def pair_mobile_device(req: DevicePairRequest):
    """Verify 6-digit pairing code scanned by uCp and register device."""
    import secrets
    import socket

    code = req.code.strip()
    expiry = _pending_pair_codes.get(code)
    if not expiry or expiry < time.time():
        raise HTTPException(status_code=400, detail="Invalid or expired pairing code.")

    _pending_pair_codes.pop(code, None)

    device_id = f"ucp_{uuid.uuid4().hex[:8]}"
    token = secrets.token_urlsafe(32)

    with get_db() as conn:
        conn.execute(
            "INSERT INTO paired_devices (id, device_name, device_model, token) VALUES (?, ?, ?, ?);",
            (device_id, req.device_name.strip() or "Android Phone", req.device_model.strip(), token),
        )

    return {
        "status": "paired",
        "device_id": device_id,
        "token": token,
        "host_name": socket.gethostname(),
    }


@app.delete("/api/v1/devices/{device_id}")
def unpair_device(device_id: str):
    with get_db() as conn:
        conn.execute("DELETE FROM paired_devices WHERE id = ?;", (device_id,))
    return {"status": "unpaired", "id": device_id}


# --- Characters & Worlds (Creator Studio) ---
@app.get("/api/v1/characters")
def list_characters():
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT id, name, avatar_path, system_prompt, personality_traits, scenario, first_mes, created_at "
            "FROM characters ORDER BY created_at DESC;"
        )
        return [dict(r) for r in cursor.fetchall()]


@app.post("/api/v1/characters", status_code=status.HTTP_201_CREATED)
def create_character(req: CreateCharacterRequest):
    name = req.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="Character name cannot be empty.")

    safe_slug = re.sub(r"[^a-zA-Z0-9_-]", "_", name.lower())[:32] or "character"
    char_id = f"char_{safe_slug}_{uuid.uuid4().hex[:6]}"
    avatar_path = _save_data_url_to_avatars(req.cover_data_url, char_id)
    sys_prompt = req.system_prompt.strip() or f"You are {name}."

    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO characters (id, name, avatar_path, system_prompt, personality_traits, scenario, first_mes)
            VALUES (?, ?, ?, ?, ?, ?, ?);
            """,
            (
                char_id,
                name,
                avatar_path,
                sys_prompt,
                req.personality_traits.strip(),
                req.scenario.strip(),
                req.first_mes.strip(),
            ),
        )
        row = conn.execute(
            "SELECT id, name, avatar_path, system_prompt, personality_traits, scenario, first_mes, created_at "
            "FROM characters WHERE id = ?;",
            (char_id,),
        ).fetchone()
    return dict(row)


@app.delete("/api/v1/characters/{char_id}")
def delete_character(char_id: str):
    avatar_path = None
    with get_db() as conn:
        row = conn.execute("SELECT avatar_path FROM characters WHERE id = ?;", (char_id,)).fetchone()
        if row:
            avatar_path = row["avatar_path"]
        conn.execute("DELETE FROM characters WHERE id = ?;", (char_id,))

    deleted_file = _safe_unlink_avatar(avatar_path)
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


@app.post("/api/v1/worlds", status_code=status.HTTP_201_CREATED)
def create_world(req: CreateWorldRequest):
    name = req.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="World name cannot be empty.")

    safe_slug = re.sub(r"[^a-zA-Z0-9_-]", "_", name.lower())[:32] or "world"
    world_id = f"world_{safe_slug}_{uuid.uuid4().hex[:6]}"
    banner_path = _save_data_url_to_avatars(req.cover_data_url, world_id)
    description = req.description.strip() or f"Open sandbox world: {name}."
    narrator_prompt = req.narrator_prompt.strip() or f"You are the atmospheric third-person Game Master and narrator for {name}."

    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO worlds (id, name, banner_path, description, narrator_prompt, world_rules)
            VALUES (?, ?, ?, ?, ?, ?);
            """,
            (world_id, name, banner_path, description, narrator_prompt, req.world_rules.strip()),
        )
        row = conn.execute(
            "SELECT id, name, banner_path, description, narrator_prompt, world_rules, created_at "
            "FROM worlds WHERE id = ?;",
            (world_id,),
        ).fetchone()
    result = dict(row)
    result["residents"] = []
    return result


@app.delete("/api/v1/worlds/{world_id}")
def delete_world(world_id: str):
    banner_path = None
    with get_db() as conn:
        row = conn.execute("SELECT banner_path FROM worlds WHERE id = ?;", (world_id,)).fetchone()
        if row:
            banner_path = row["banner_path"]
        conn.execute("DELETE FROM worlds WHERE id = ?;", (world_id,))

    _safe_unlink_avatar(banner_path)
    return {"status": "deleted", "id": world_id}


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


@app.patch("/api/v1/user-personas/{persona_id}")
def update_user_persona(persona_id: str, req: UpdateUserPersonaRequest):
    name = req.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="Persona name cannot be empty.")
    with get_db() as conn:
        conn.execute(
            "UPDATE user_personas SET name = ?, bio = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?;",
            (name, req.bio.strip(), persona_id),
        )
    return {"status": "updated", "id": persona_id, "name": name, "bio": req.bio.strip()}


@app.delete("/api/v1/user-personas/{persona_id}")
def delete_user_persona(persona_id: str):
    avatar_path = None
    with get_db() as conn:
        row = conn.execute("SELECT avatar_path FROM user_personas WHERE id = ?;", (persona_id,)).fetchone()
        if row:
            avatar_path = row["avatar_path"]
        conn.execute("DELETE FROM user_personas WHERE id = ?;", (persona_id,))

    _safe_unlink_avatar(avatar_path)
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
    (AVATARS_DIR / filename).write_bytes(img_bytes)
    new_path = f"/avatars/{filename}"

    old_path = None
    with get_db() as conn:
        row = conn.execute("SELECT avatar_path FROM user_personas WHERE id = ?;", (persona_id,)).fetchone()
        if row:
            old_path = row["avatar_path"]
        conn.execute(
            "UPDATE user_personas SET avatar_path = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?;",
            (new_path, persona_id),
        )

    _safe_unlink_avatar(old_path)
    return {"status": "ok", "avatar_path": new_path}


# --- Conversations (Enriched with Anchors & Episodes for Dive-Down Details) ---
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
        convs = [dict(r) for r in cursor.fetchall()]

        for conv in convs:
            cid = conv["id"]
            conv["anchors"] = [
                dict(a)
                for a in cursor.execute(
                    "SELECT id, fact, is_pinned, created_at FROM memory_anchors WHERE conversation_id = ? ORDER BY id ASC;",
                    (cid,),
                ).fetchall()
            ]
            conv["episodes"] = [
                dict(e)
                for e in cursor.execute(
                    "SELECT id, chapter_index, summary, keywords, created_at FROM memory_episodes WHERE conversation_id = ? ORDER BY chapter_index ASC;",
                    (cid,),
                ).fetchall()
            ]
        return convs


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

        # Seed first_mes automatically if character has an opening greeting
        if req.mode == "character" and req.character_id:
            char_row = conn.execute(
                "SELECT name, first_mes FROM characters WHERE id = ?;",
                (req.character_id,),
            ).fetchone()
            if char_row and char_row["first_mes"] and char_row["first_mes"].strip():
                player_name = "Player"
                if req.user_persona_id:
                    p_row = conn.execute(
                        "SELECT name FROM user_personas WHERE id = ?;",
                        (req.user_persona_id,),
                    ).fetchone()
                    if p_row and p_row["name"]:
                        player_name = p_row["name"]

                opener = char_row["first_mes"].strip()
                opener = re.sub(r"\{\{\s*user\s*\}\}", player_name, opener, flags=re.IGNORECASE)
                opener = re.sub(r"\{\{\s*char\s*\}\}", char_row["name"], opener, flags=re.IGNORECASE)

                conn.execute(
                    """
                    INSERT INTO messages (conversation_id, sender, speaker_name, content, swipes, swipe_index)
                    VALUES (?, 'character', ?, ?, ?, 0);
                    """,
                    (conv_id, char_row["name"], opener, json.dumps([opener])),
                )

    return {"id": conv_id, "title": req.title}


@app.get("/api/v1/conversations/{conv_id}")
def get_conversation(conv_id: str):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT c.id, c.mode, c.character_id, c.world_id, c.user_persona_id, c.title,
                   u.name as player_name,
                   u.avatar_path as player_avatar_path,
                   ch.first_mes as char_first_mes,
                   ch.scenario as char_scenario,
                   ch.avatar_path as char_avatar_path,
                   w.description as world_description,
                   w.world_rules as world_rules,
                   w.banner_path as world_banner_path
            FROM conversations c
            LEFT JOIN user_personas u ON c.user_persona_id = u.id
            LEFT JOIN characters ch ON c.character_id = ch.id
            LEFT JOIN worlds w ON c.world_id = w.id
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

    conv_dict = dict(conv)
    conv_dict["first_mes"] = conv_dict.get("char_first_mes") or conv_dict.get("world_description") or ""
    conv_dict["scenario"] = conv_dict.get("char_scenario") or conv_dict.get("world_rules") or ""
    conv_dict["entity_avatar_path"] = conv_dict.get("char_avatar_path") or conv_dict.get("world_banner_path") or ""
    conv_dict["message_count"] = len(messages)

    drawer_state = drawer.get_drawer_state(conv_id)
    return {
        "conversation": conv_dict,
        "messages": messages,
        "drawer": {
            "tier1_anchors": drawer_state.tier1_anchors,
            "tier3_episodes": drawer_state.tier3_episodes,
        },
    }


@app.patch("/api/v1/conversations/{conv_id}/persona")
def update_conversation_persona(conv_id: str, req: UpdateConversationPersonaRequest):
    with get_db() as conn:
        p = conn.execute(
            "SELECT id, name, avatar_path FROM user_personas WHERE id = ?;",
            (req.user_persona_id,),
        ).fetchone()
        if not p:
            raise HTTPException(status_code=404, detail="Persona not found.")
        conn.execute(
            "UPDATE conversations SET user_persona_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?;",
            (req.user_persona_id, conv_id),
        )
    return {
        "status": "updated",
        "user_persona_id": p["id"],
        "player_name": p["name"],
        "player_avatar_path": p["avatar_path"] or "",
    }


@app.put("/api/v1/conversations/{conv_id}/memory")
def update_conversation_memory(conv_id: str, req: UpdateConversationMemoryRequest):
    text = req.text.strip()
    with get_db() as conn:
        conn.execute("DELETE FROM memory_anchors WHERE conversation_id = ?;", (conv_id,))
        if text:
            conn.execute(
                "INSERT INTO memory_anchors (conversation_id, fact, is_pinned) VALUES (?, ?, 1);",
                (conv_id, text),
            )
    return {"status": "saved", "length": len(text)}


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
            last_msg = cursor.execute(
                "SELECT id, sender, content, swipes FROM messages WHERE conversation_id = ? ORDER BY id DESC LIMIT 1;",
                (req.conversation_id,),
            ).fetchone()
            if last_msg and last_msg["sender"] != "user":
                regen_target_id = last_msg["id"]
                try:
                    existing_swipes = json.loads(last_msg["swipes"]) if last_msg["swipes"] else [last_msg["content"]]
                except Exception:
                    existing_swipes = [last_msg["content"]]
        else:
            cur_u = conn.execute(
                "INSERT INTO messages (conversation_id, sender, speaker_name, content) VALUES (?, 'user', ?, ?);",
                (req.conversation_id, player_name, req.message),
            )
            user_msg_id = cur_u.lastrowid
            conn.execute("UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?;", (req.conversation_id,))

    ctx = assembler.assemble(req.conversation_id, new_user_message=None, search_hint=req.message)
    if req.regenerate and regen_target_id is not None and ctx.messages and ctx.messages[-1]["role"] == "assistant":
        trimmed_messages = ctx.messages[:-1]
        prompt_text = assembler._render_llama3_prompt(ctx.system_prompt, trimmed_messages)
    else:
        prompt_text = ctx.prompt_text

    prompt_text = re.sub(r"\{\{\s*user\s*\}\}", player_name, prompt_text, flags=re.IGNORECASE)
    prompt_text = re.sub(r"\{\{\s*char\s*\}\}", char_name, prompt_text, flags=re.IGNORECASE)

    effective_max_tokens = req.max_tokens if req.max_tokens is not None else _get_max_tokens()
    effective_temp = req.temperature if req.temperature is not None else _get_temperature()

    if effective_max_tokens <= 140:
        length_rule = "Keep responses short, punchy, and conversational (2 to 4 sentences max) so every turn ends cleanly on a complete sentence."
    elif effective_max_tokens <= 260:
        length_rule = "Keep responses concise and well-paced (1 to 2 short paragraphs) so every turn ends cleanly on a complete sentence."
    else:
        length_rule = "Keep responses immersive and well-paced (2 to 3 paragraphs) so every turn ends cleanly on a complete sentence."

    first_name = player_name.split()[0] if player_name else "User"
    extra_directives = (
        f"\n\n[Active Player Identity]\n"
        f"The player's name is {player_name} (never call them 'V' or any other name unless explicitly stated). "
        + (f"Background: {player_bio}" if player_bio else "")
        + f"\n\n[STRICT ROLEPLAY RULES — NEVER BREAK THESE]\n"
        f"1. NEVER write dialogue, actions, thoughts, facial expressions, or decisions for {player_name} (never write 'You say...', 'You nod...', '{first_name} asks...').\n"
        f"2. ONLY control NPCs and describe the environment reacting to {player_name}. Stop your response immediately when it is {player_name}'s turn to speak or act.\n"
        f"3. {length_rule}\n"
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
                temperature=effective_temp,
                max_tokens=effective_max_tokens,
            ):
                if chunk.token:
                    full_response.append(chunk.token)
                    yield f"data: {json.dumps({'token': chunk.token})}\n\n"
                if chunk.finish_reason:
                    finish_reason = chunk.finish_reason

            bot_text = "".join(full_response).strip()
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

            # Automatically consolidate older turns (>36 msgs) into Tier 3 episodic chapters in the background
            summarizer.schedule_consolidation(req.conversation_id)

            yield f"data: {json.dumps({'done': True, 'speaker': char_name, 'message_id': msg_id, 'swipes': updated_swipes, 'swipe_index': new_idx})}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'error': str(e)})}\n\n"

    return StreamingResponse(event_stream(), media_type="text/event-stream")


@app.post("/api/v1/conversations/{conv_id}/consolidate")
def consolidate_conversation_memory(conv_id: str):
    """Trigger immediate Tier 3 episodic chapter consolidation for a conversation."""
    created = summarizer.consolidate_conversation(conv_id, max_chapters_per_run=10)
    drawer_state = drawer.get_drawer_state(conv_id)
    return {
        "status": "ok",
        "chapters_created": created,
        "total_chapters": len(drawer_state.tier3_episodes),
    }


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


# --- Discover Store (Multi-Source: Chub.ai + WyvernChat + Pygmalion.chat) ---
def _search_chub(q: str, nsfw: bool, sort: str, page: int, per_source: int) -> list[dict[str, Any]]:
    valid_sorts = {"download_count", "star_count", "created_at", "rating", "n_favorites"}
    sort_param = sort if sort in valid_sorts else "download_count"
    params: dict[str, Any] = {
        "first": min(max(per_source, 8), 40),
        "page": max(page, 1),
        "namespace": "characters",
        "nsfw": "true" if nsfw else "false",
        "nsfl": "false",
        "sort": sort_param,
        "min_tokens": 50,
    }
    if q:
        params["search"] = q
    url = f"https://api.chub.ai/search?{urllib.parse.urlencode(params)}"
    req = urllib.request.Request(url, headers={"User-Agent": BROWSER_UA})
    try:
        with urllib.request.urlopen(req, timeout=10) as res:
            raw = json.loads(res.read().decode("utf-8"))
    except Exception:
        return []

    items = []
    for n in raw.get("data", {}).get("nodes", []):
        full_path = n.get("fullPath", "")
        author = full_path.split("/")[0] if "/" in full_path else "Anonymous"
        items.append(
            {
                "id": f"chub:{n.get('id', '')}",
                "source": "chub",
                "source_label": "Chub.ai",
                "source_id": str(n.get("id", "")),
                "name": n.get("name", "Untitled"),
                "author": author,
                "full_path": full_path,
                "tagline": (n.get("tagline") or "").strip(),
                "avatar_url": n.get("avatar_url") or "",
                "max_res_url": n.get("max_res_url") or "",
                "topics": [t for t in (n.get("topics") or []) if t][:6],
                "stars": int(n.get("starCount") or 0),
                "tokens": int(n.get("nTokens") or 0),
                "nsfw": bool(n.get("nsfw_image", False)),
            }
        )
    return items


def _search_wyvern(q: str, nsfw: bool, page: int, per_source: int) -> list[dict[str, Any]]:
    params: dict[str, Any] = {
        "limit": min(max(per_source, 8), 30),
        "page": max(page, 1),
    }
    if q:
        params["q"] = q
    if not nsfw:
        params["rating"] = "none"
    url = f"https://api.wyvern.chat/exploreSearch/characters?{urllib.parse.urlencode(params)}"
    req = urllib.request.Request(url, headers={"User-Agent": BROWSER_UA})
    try:
        with urllib.request.urlopen(req, timeout=10) as res:
            raw = json.loads(res.read().decode("utf-8"))
    except Exception:
        return []

    items = []
    for n in raw.get("results", []):
        rating = str(n.get("rating") or "none").lower()
        is_nsfw = rating not in ("none", "sfw", "")
        if not nsfw and is_nsfw:
            continue
        creator = n.get("creator") or {}
        author = creator.get("displayName") or creator.get("vanityUrl") or "Wyvern Creator"
        avatar = n.get("avatar") or ""
        desc = (n.get("description") or "").strip()
        tagline = (n.get("tagline") or desc[:180]).strip()
        cid = str(n.get("id") or n.get("_id") or "")
        items.append(
            {
                "id": f"wyvern:{cid}",
                "source": "wyvern",
                "source_label": "WyvernChat",
                "source_id": cid,
                "name": n.get("name") or "Untitled",
                "author": author,
                "full_path": f"wyvern/{cid}",
                "tagline": tagline,
                "avatar_url": avatar,
                "max_res_url": avatar,
                "topics": [t for t in (n.get("tags") or []) if t][:6],
                "stars": int(n.get("likes") or 0),
                "tokens": int(n.get("token_count") or 0),
                "nsfw": is_nsfw,
                "card_data": {
                    "name": n.get("name") or "Untitled",
                    "description": desc,
                    "personality": (n.get("personality") or "").strip(),
                    "scenario": (n.get("scenario") or "").strip(),
                    "first_mes": (n.get("first_mes") or "").strip(),
                    "tags": n.get("tags") or [],
                },
            }
        )
    return items


def _search_pygmalion(q: str, nsfw: bool, page: int, per_source: int) -> list[dict[str, Any]]:
    payload: dict[str, Any] = {
        "page": max(page, 1),
        "page_size": min(max(per_source, 8), 30),
        "order_by": "ORDER_BY_POPULAR",
    }
    if q:
        payload["query"] = q
    if not nsfw:
        payload["include_sensitive"] = False
    else:
        payload["include_sensitive"] = True

    req = urllib.request.Request(
        "https://server.pygmalion.chat/galatea.v1.PublicCharacterService/CharacterSearch",
        data=json.dumps(payload).encode("utf-8"),
        headers={"User-Agent": BROWSER_UA, "Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as res:
            raw = json.loads(res.read().decode("utf-8"))
    except Exception:
        return []

    items = []
    for n in raw.get("characters", []):
        tags = [t for t in (n.get("tags") or []) if t]
        is_nsfw = any(t.lower() in ("nsfw", "erotica", "smut", "nsfl") for t in tags)
        if not nsfw and is_nsfw:
            continue
        cid = str(n.get("id") or "")
        owner = n.get("owner") or {}
        author = owner.get("displayName") or owner.get("username") or "Pygmalion"
        avatar = n.get("avatarUrl") or ""
        items.append(
            {
                "id": f"pygmalion:{cid}",
                "source": "pygmalion",
                "source_label": "Pygmalion",
                "source_id": cid,
                "name": n.get("displayName") or "Untitled",
                "author": author,
                "full_path": f"pygmalion/{cid}",
                "tagline": (n.get("description") or "").strip(),
                "avatar_url": avatar,
                "max_res_url": avatar,
                "topics": tags[:6],
                "stars": int(n.get("stars") or 0),
                "tokens": int(n.get("personalityTokenCount") or 0),
                "nsfw": is_nsfw,
            }
        )
    return items


def _score_search_item(item: dict[str, Any], q_lower: str, words: list[str]) -> float:
    name = (item.get("name") or "").lower()
    tagline = (item.get("tagline") or "").lower()
    tags_str = " ".join(item.get("topics") or []).lower()
    combined = f"{name} {tags_str} {tagline}"

    score = 0.0
    if name == q_lower:
        score += 120.0
    elif name.startswith(q_lower):
        score += 80.0
    elif q_lower in name:
        score += 60.0

    if words:
        if all(w in name for w in words):
            score += 45.0
        elif all(w in combined for w in words):
            score += 28.0
        else:
            hits = sum(1 for w in words if w in combined)
            score += hits * 9.0

    # Popularity tie-breaker
    stars = int(item.get("stars") or 0)
    score += min(stars, 500) / 100.0
    return score


@app.get("/api/v1/store/search")
def store_search(
    q: str = "",
    sort: str = "download_count",
    nsfw: bool | None = None,
    sources: str | None = None,
    mode: str | None = None,
    page: int = 1,
    limit: int = 24,
):
    """Multi-source Discover search (Chub.ai, WyvernChat, Pygmalion) with Precise & Broad modes."""
    from concurrent.futures import ThreadPoolExecutor

    use_nsfw = _get_nsfw_enabled() if nsfw is None else nsfw
    use_mode = mode if mode in ("precise", "broad") else _get_search_mode()

    if sources is not None and sources.strip():
        active_sources = [s.strip().lower() for s in sources.split(",") if s.strip().lower() in VALID_SEARCH_SOURCES]
    else:
        active_sources = _get_search_sources()
    if not active_sources:
        active_sources = ["chub"]

    q_clean = q.strip()
    per_source = 24 if use_mode == "broad" else 16

    all_items: list[dict[str, Any]] = []
    with ThreadPoolExecutor(max_workers=len(active_sources)) as pool:
        futures = []
        if "chub" in active_sources:
            futures.append(pool.submit(_search_chub, q_clean, use_nsfw, sort, page, per_source))
        if "wyvern" in active_sources:
            futures.append(pool.submit(_search_wyvern, q_clean, use_nsfw, page, per_source))
        if "pygmalion" in active_sources:
            futures.append(pool.submit(_search_pygmalion, q_clean, use_nsfw, page, per_source))
        for fut in futures:
            try:
                all_items.extend(fut.result(timeout=12))
            except Exception:
                pass

    broad_available = False
    if q_clean:
        q_lower = q_clean.lower()
        words = [w for w in re.split(r"\s+", q_lower) if len(w) >= 2]
        scored = [(item, _score_search_item(item, q_lower, words)) for item in all_items]
        scored.sort(key=lambda pair: pair[1], reverse=True)

        if use_mode == "precise":
            strict = [item for item, sc in scored if sc >= 25.0]
            if len(strict) < len(scored):
                broad_available = True
            final_items = strict[:limit]
        else:
            final_items = [item for item, _ in scored][: max(limit, 36)]
    else:
        # Interleave sources cleanly when browsing trending with empty query
        by_src: dict[str, list[dict[str, Any]]] = {s: [] for s in active_sources}
        for it in all_items:
            by_src.setdefault(it["source"], []).append(it)
        interleaved: list[dict[str, Any]] = []
        idx = 0
        while len(interleaved) < limit:
            added = False
            for s in active_sources:
                bucket = by_src.get(s, [])
                if idx < len(bucket):
                    interleaved.append(bucket[idx])
                    added = True
            if not added:
                break
            idx += 1
        final_items = interleaved[:limit]

    return {
        "items": final_items,
        "page": page,
        "mode": use_mode,
        "sources": active_sources,
        "broad_available": broad_available,
    }


@app.post("/api/v1/store/import")
def store_import_card(req: StoreImportRequest):
    """Import a Character Card V2 from Chub.ai, WyvernChat, or Pygmalion.chat and save to library."""
    source = (req.source or "chub").lower()
    img_url = req.max_res_url or req.avatar_url or ""
    img_bytes = b""

    if img_url:
        http_req = urllib.request.Request(img_url, headers={"User-Agent": BROWSER_UA})
        try:
            with urllib.request.urlopen(http_req, timeout=15) as res:
                img_bytes = res.read()
        except Exception as e:
            if source == "chub":
                raise HTTPException(status_code=502, detail=f"Failed to download character PNG: {e}")

    slug_base = req.full_path or req.name or "character"
    safe_slug = re.sub(r"[^a-zA-Z0-9_-]", "_", slug_base)[:48]
    char_id = f"char_{safe_slug}_{uuid.uuid4().hex[:6]}"

    avatar_url_local = ""
    if img_bytes:
        ext = ".png"
        if img_bytes[:3] == b"\xff\xd8\xff":
            ext = ".jpg"
        elif img_bytes[:4] == b"RIFF" and img_bytes[8:12] == b"WEBP":
            ext = ".webp"
        avatar_filename = f"{char_id}{ext}"
        (AVATARS_DIR / avatar_filename).write_bytes(img_bytes)
        avatar_url_local = f"/avatars/{avatar_filename}"

    card_data: dict[str, Any] | None = None
    if source == "wyvern" and req.card_data:
        card_data = req.card_data
    elif source == "pygmalion" and req.source_id:
        try:
            exp_req = urllib.request.Request(
                f"https://server.pygmalion.chat/api/export/character/{req.source_id}/v2",
                headers={"User-Agent": BROWSER_UA},
            )
            with urllib.request.urlopen(exp_req, timeout=12) as res:
                exported = json.loads(res.read().decode("utf-8"))
                char_obj = exported.get("character", exported)
                card_data = char_obj.get("data", char_obj)
        except Exception:
            card_data = None
    elif img_bytes:
        try:
            card_data = parse_png_character_card(img_bytes)
        except Exception:
            card_data = None

    if card_data:
        name, sys_prompt, traits, scenario, first_mes = build_card_fields(card_data, req.name, req.tagline)
    else:
        name = req.name
        sys_prompt = req.tagline or f"You are {req.name}."
        traits = ", ".join(req.topics[:6])
        scenario = ""
        first_mes = ""

    with get_db() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO characters (id, name, avatar_path, system_prompt, personality_traits, scenario, first_mes)
            VALUES (?, ?, ?, ?, ?, ?, ?);
            """,
            (char_id, name, avatar_url_local, sys_prompt, traits, scenario, first_mes),
        )

    return {
        "status": "imported",
        "id": char_id,
        "name": name,
        "source": source,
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

    name, sys_prompt, traits, scenario, first_mes = build_card_fields(card_data, "Imported Character")
    safe_slug = re.sub(r"[^a-zA-Z0-9_-]", "_", name.lower())[:32]
    char_id = f"char_{safe_slug}_{uuid.uuid4().hex[:6]}"
    avatar_filename = f"{char_id}.png"
    (AVATARS_DIR / avatar_filename).write_bytes(png_bytes)
    avatar_url_local = f"/avatars/{avatar_filename}"

    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO characters (id, name, avatar_path, system_prompt, personality_traits, scenario, first_mes)
            VALUES (?, ?, ?, ?, ?, ?, ?);
            """,
            (char_id, name, avatar_url_local, sys_prompt, traits, scenario, first_mes),
        )

    return {
        "status": "imported",
        "id": char_id,
        "name": name,
        "avatar_path": avatar_url_local,
    }
