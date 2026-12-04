"""Unified Supervisor Launcher for uChar Console OS & RTX 4070 Inference Engine.

Manages both:
  1. llama-server.exe (port 8080, RTX 4070 CUDA offload)
  2. uvicorn uchar.server:app (port 7777, PlayStation 3-Tier Console UI)

Supports clean in-UI Restart (exit code 42) and Shutdown (exit code 0)
without ever touching the host PC's OS power state.
"""

import ctypes
import os
import sys
import time
import urllib.request
import subprocess
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT_DIR / "src"))

from uchar.config import DB_PATH, MODELS_DIR

LLAMA_EXE = Path("U:/bin/llama-server.exe")
DEFAULT_MODEL = "Llama-3.1-8B-Stheno-v3.4.Q4_K_M.gguf"
RESTART_EXIT_CODE = 42

# Windows execution state flags (keeps system awake while allowing monitors to sleep)
ES_CONTINUOUS = 0x80000000
ES_SYSTEM_REQUIRED = 0x00000001


def set_keep_awake(enabled: bool) -> None:
    if os.name != "nt":
        return
    try:
        flags = (ES_CONTINUOUS | ES_SYSTEM_REQUIRED) if enabled else ES_CONTINUOUS
        ctypes.windll.kernel32.SetThreadExecutionState(flags)
    except Exception:
        pass


def is_llama_online(port: int = 8080) -> bool:
    try:
        opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
        with opener.open(f"http://127.0.0.1:{port}/v1/models", timeout=1.5) as res:
            return res.status == 200
    except Exception:
        return False


def ensure_llama_server(model_name: str = DEFAULT_MODEL, port: int = 8080) -> subprocess.Popen | None:
    if is_llama_online(port):
        print(f"  • Inference API : Already online on http://127.0.0.1:{port}")
        return None

    model_path = MODELS_DIR / model_name
    if not LLAMA_EXE.exists() or not model_path.exists():
        print("  • Inference API : Standby (llama-server.exe or model not found)")
        return None

    print(f"  • Inference API : Starting {model_path.name} on RTX 4070 (port {port})...")
    cmd = [
        str(LLAMA_EXE),
        "-m", str(model_path),
        "-c", "8192",
        "-ngl", "99",
        "--port", str(port),
        "--host", "127.0.0.1",
    ]
    return subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def run_uvicorn_worker() -> None:
    import uvicorn

    uvicorn.run(
        "uchar.server:app",
        host="0.0.0.0",
        port=7777,
        log_level="info",
        reload=False,
    )


def main() -> None:
    # Child worker mode
    if "--worker" in sys.argv:
        run_uvicorn_worker()
        return

    print("=" * 65)
    print("  uChar • Sovereign AI Platform (PlayStation Console OS)")
    print("=" * 65)
    print("  • Web Dashboard : http://localhost:7777")
    print("  • Remote/Mobile : Accessible via Tailscale IP on port 7777")
    print(f"  • Database      : {DB_PATH}")
    print("  • Power Guard   : System sleep prevented while uChar runs (screen sleeps normally)")
    print("=" * 65)

    set_keep_awake(True)

    env = os.environ.copy()
    env["PYTHONPATH"] = str(ROOT_DIR / "src") + os.pathsep + env.get("PYTHONPATH", "")

    try:
        while True:
            llama_proc = ensure_llama_server()

            web_proc = subprocess.Popen(
                [sys.executable, str(Path(__file__).resolve()), "--worker"],
                cwd=str(ROOT_DIR),
                env=env,
            )
            exit_code = web_proc.wait()

            if llama_proc is not None and llama_proc.poll() is None:
                llama_proc.terminate()

            if exit_code == RESTART_EXIT_CODE:
                print("\n[uChar Supervisor] Restart requested — relaunching AI & Web Server...\n")
                time.sleep(0.8)
                continue

            print(f"\n[uChar Supervisor] uChar server stopped cleanly (exit code {exit_code}). Host PC untouched.")
            break
    except KeyboardInterrupt:
        print("\n[uChar Supervisor] Stopping uChar...")
    finally:
        set_keep_awake(False)


if __name__ == "__main__":
    main()
