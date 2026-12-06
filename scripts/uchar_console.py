"""uChar Command Console — Sovereign AI Control Terminal.

Interactive CLI for starting, stopping, restarting, and inspecting your
local uChar host (RTX 4070 llama-server + FastAPI Web/uCp API + Tailscale).
"""

from __future__ import annotations

import json
import os
import socket
import sqlite3
import subprocess
import sys
import time
import urllib.request
import webbrowser
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
PYTHON_EXE = ROOT_DIR / ".venv" / "Scripts" / "python.exe"
START_SCRIPT = ROOT_DIR / "scripts" / "start_app.py"
LOG_FILE = Path("U:/cache/uchar_server.log")
DB_PATH = Path("U:/data/uchar.db")

# Enable ANSI escape colors on Windows CMD/PowerShell
if os.name == "nt":
    os.system("")

RESET = "\033[0m"
BOLD = "\033[1m"
DIM = "\033[90m"
CYAN = "\033[96m"
GREEN = "\033[92m"
YELLOW = "\033[93m"
RED = "\033[91m"
WHITE = "\033[97m"


def _local_opener():
    return urllib.request.build_opener(urllib.request.ProxyHandler({}))


def _get_status() -> dict | None:
    try:
        req = urllib.request.Request("http://127.0.0.1:7777/api/v1/system/status", method="GET")
        with _local_opener().open(req, timeout=2.0) as res:
            if res.status == 200:
                return json.loads(res.read().decode("utf-8"))
    except Exception:
        return None
    return None


def _get_tailscale_ip() -> str:
    try:
        ips = socket.gethostbyname_ex(socket.gethostname())[2]
        for ip in ips:
            if ip.startswith("100."):
                return ip
        for ip in ips:
            if ip.startswith("192.168.") or ip.startswith("172."):
                return ip
    except Exception:
        pass
    return "127.0.0.1"


def _get_git_info() -> tuple[str, str]:
    try:
        c = subprocess.run(
            ["git", "rev-parse", "--short", "HEAD"],
            cwd=str(ROOT_DIR),
            capture_output=True,
            text=True,
            timeout=4,
        ).stdout.strip()
        b = subprocess.run(
            ["git", "rev-parse", "--abbrev-ref", "HEAD"],
            cwd=str(ROOT_DIR),
            capture_output=True,
            text=True,
            timeout=4,
        ).stdout.strip()
        return c or "unknown", b or "main"
    except Exception:
        return "unknown", "main"


def _get_db_counts() -> dict[str, int]:
    counts = {"characters": 0, "conversations": 0, "messages": 0, "chapters": 0}
    if not DB_PATH.exists():
        return counts
    try:
        conn = sqlite3.connect(str(DB_PATH))
        counts["characters"] = conn.execute("SELECT COUNT(*) FROM characters;").fetchone()[0]
        counts["conversations"] = conn.execute("SELECT COUNT(*) FROM conversations;").fetchone()[0]
        counts["messages"] = conn.execute("SELECT COUNT(*) FROM messages;").fetchone()[0]
        counts["chapters"] = conn.execute("SELECT COUNT(*) FROM memory_episodes;").fetchone()[0]
        conn.close()
    except Exception:
        pass
    return counts


def _format_uptime(sec: int) -> str:
    h, rem = divmod(max(sec, 0), 3600)
    m, s = divmod(rem, 60)
    if h > 0:
        return f"{h}h {m}m {s}s"
    if m > 0:
        return f"{m}m {s}s"
    return f"{s}s"


def print_dashboard() -> None:
    os.system("cls" if os.name == "nt" else "clear")
    st = _get_status()
    ts_ip = _get_tailscale_ip()
    commit, branch = _get_git_info()
    counts = _get_db_counts()

    print(f"{CYAN}{BOLD}================================================================={RESET}")
    print(f"{WHITE}{BOLD}  uChar COMMAND CONSOLE{RESET}  {DIM}|  Sovereign Local AI Host{RESET}")
    print(f"{CYAN}{BOLD}================================================================={RESET}")

    if st:
        ai_status = st.get("status", "standby").upper()
        ai_col = GREEN if ai_status == "ONLINE" else YELLOW
        vram_u = st.get("vram_used_mb", 0)
        vram_t = st.get("vram_total_mb", 12282)
        gpu = st.get("gpu", "RTX 4070")
        model = st.get("model", "Llama-3.1-8B-Stheno-v3.4.Q4_K_M.gguf")
        up = _format_uptime(int(st.get("uptime_seconds", 0)))
        ver = st.get("version", "v0.3.0")

        print(f"  Server      : {GREEN}{BOLD}ONLINE{RESET}  {DIM}(uptime {up}){RESET}")
        print(f"  AI Engine   : {ai_col}{BOLD}{ai_status}{RESET}  {DIM}| {model}{RESET}")
        print(f"  GPU / VRAM  : {WHITE}{gpu}{RESET}  {DIM}({vram_u} / {vram_t} MB){RESET}")
        print(f"  Web UI      : {CYAN}http://localhost:7777{RESET}")
        print(f"  Tailscale   : {CYAN}http://{ts_ip}:7777{RESET}")
        print(f"  Version     : {WHITE}{ver}{RESET}  {DIM}(commit {commit} on {branch}){RESET}")
    else:
        print(f"  Server      : {RED}{BOLD}OFFLINE{RESET}")
        print(f"  AI Engine   : {DIM}STOPPED{RESET}")
        print(f"  Tailscale   : {DIM}http://{ts_ip}:7777 (offline){RESET}")
        print(f"  Version     : {WHITE}v0.3.0{RESET}  {DIM}(commit {commit} on {branch}){RESET}")

    print(
        f"  Database    : {WHITE}{counts['characters']}{RESET} bots  |  "
        f"{WHITE}{counts['conversations']}{RESET} chats  |  "
        f"{WHITE}{counts['messages']}{RESET} msgs  |  "
        f"{WHITE}{counts['chapters']}{RESET} brain chapters"
    )
    print(f"{DIM}-----------------------------------------------------------------{RESET}")
    print(f"  {WHITE}[1]{RESET} start    {WHITE}[2]{RESET} stop     {WHITE}[3]{RESET} restart  {WHITE}[4]{RESET} status")
    print(f"  {WHITE}[5]{RESET} web      {WHITE}[6]{RESET} update   {WHITE}[7]{RESET} logs     {WHITE}[8]{RESET} exit")
    print(f"{DIM}-----------------------------------------------------------------{RESET}")


def cmd_start() -> None:
    if _get_status():
        print(f"{YELLOW}uChar is already online.{RESET}")
        return

    LOG_FILE.parent.mkdir(parents=True, exist_ok=True)
    print(f"{CYAN}Starting uChar Supervisor (llama-server + FastAPI + Power Guard)...{RESET}")
    log_fh = open(LOG_FILE, "a", encoding="utf-8", errors="replace")
    creation_flags = 0
    if os.name == "nt":
        creation_flags = subprocess.DETACHED_PROCESS | subprocess.CREATE_NEW_PROCESS_GROUP | subprocess.CREATE_NO_WINDOW

    subprocess.Popen(
        [str(PYTHON_EXE), str(START_SCRIPT)],
        cwd=str(ROOT_DIR),
        stdout=log_fh,
        stderr=subprocess.STDOUT,
        creationflags=creation_flags,
    )

    for _ in range(25):
        time.sleep(0.6)
        st = _get_status()
        if st and st.get("status") == "online":
            print(f"{GREEN}uChar + RTX 4070 AI Engine are ONLINE.{RESET}")
            return
    print(f"{YELLOW}Server started (AI model may still be loading — check status in a moment).{RESET}")


def cmd_stop() -> None:
    print(f"{CYAN}Stopping uChar server and llama-server.exe...{RESET}")
    try:
        req = urllib.request.Request("http://127.0.0.1:7777/api/v1/system/shutdown", data=b"{}", method="POST")
        _local_opener().open(req, timeout=3.0)
        time.sleep(1.2)
    except Exception:
        pass

    # Fallback cleanup ONLY for llama-server.exe and port 7777 listener (never touches OS)
    if os.name == "nt":
        subprocess.run(["taskkill", "/IM", "llama-server.exe", "/F"], capture_output=True)
        subprocess.run(
            [
                "powershell",
                "-NoProfile",
                "-Command",
                "$c = Get-NetTCPConnection -LocalPort 7777 -State Listen -ErrorAction SilentlyContinue; "
                "if ($c) { Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue }",
            ],
            capture_output=True,
        )
    time.sleep(0.5)
    if not _get_status():
        print(f"{GREEN}uChar stopped cleanly. Host PC untouched.{RESET}")
    else:
        print(f"{RED}Warning: port 7777 is still responding.{RESET}")


def cmd_restart() -> None:
    cmd_stop()
    time.sleep(0.5)
    cmd_start()


def cmd_update() -> None:
    print(f"{CYAN}Checking GitHub for updates...{RESET}")
    res = subprocess.run(["git", "pull", "--ff-only", "origin", "main"], cwd=str(ROOT_DIR), capture_output=True, text=True)
    if res.returncode == 0:
        print(f"{GREEN}{res.stdout.strip() or 'Already up to date.'}{RESET}")
    else:
        print(f"{RED}{res.stderr.strip() or res.stdout.strip()}{RESET}")


def cmd_logs() -> None:
    if not LOG_FILE.exists():
        print(f"{YELLOW}No log file yet at {LOG_FILE}.{RESET}")
        return
    lines = LOG_FILE.read_text(encoding="utf-8", errors="replace").splitlines()
    print(f"{DIM}--- Last 25 lines of {LOG_FILE} ---{RESET}")
    for ln in lines[-25:]:
        print(ln)
    print(f"{DIM}----------------------------------------{RESET}")


def main() -> None:
    if len(sys.argv) > 1:
        arg = sys.argv[1].lower().lstrip("-")
        if arg == "status":
            print_dashboard()
            return
        if arg == "start":
            cmd_start()
            return
        if arg == "stop":
            cmd_stop()
            return
        if arg == "restart":
            cmd_restart()
            return

    while True:
        print_dashboard()
        try:
            choice = input(f"{CYAN}uChar>{RESET} ").strip().lower()
        except (EOFError, KeyboardInterrupt):
            print()
            break

        if choice in ("1", "start"):
            cmd_start()
            input(f"\n{DIM}Press Enter to continue...{RESET}")
        elif choice in ("2", "stop"):
            cmd_stop()
            input(f"\n{DIM}Press Enter to continue...{RESET}")
        elif choice in ("3", "restart"):
            cmd_restart()
            input(f"\n{DIM}Press Enter to continue...{RESET}")
        elif choice in ("4", "status", ""):
            continue
        elif choice in ("5", "web", "open"):
            webbrowser.open("http://localhost:7777")
        elif choice in ("6", "update", "pull"):
            cmd_update()
            input(f"\n{DIM}Press Enter to continue...{RESET}")
        elif choice in ("7", "logs", "log"):
            cmd_logs()
            input(f"\n{DIM}Press Enter to continue...{RESET}")
        elif choice in ("8", "exit", "quit", "q"):
            break
        else:
            print(f"{YELLOW}Unknown command '{choice}'. Use 1-8 or start/stop/restart/status/web/update/logs/exit.{RESET}")
            time.sleep(1.2)


if __name__ == "__main__":
    main()
