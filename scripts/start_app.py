"""Launcher for the uChar PlayStation Cyberpunk Web Platform."""

import sys
import subprocess
import uvicorn
from pathlib import Path

# Add src to sys.path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))

from uchar.config import DB_PATH, MODELS_DIR


def main() -> None:
    print("=" * 65)
    print("  uChar • Sovereign AI Platform (PlayStation Console OS)")
    print("=" * 65)
    print("Starting uChar Dashboard Daemon...")
    print("  • Web Dashboard : http://localhost:7777")
    print("  • Remote/Mobile : Accessible via Tailscale IP on port 7777")
    print("  • Inference API : Connected to http://127.0.0.1:8080 (RTX 4070)")
    print("  • Database      : U:\\data\\uchar.db")
    print("=" * 65)
    print("Press Ctrl+C to stop the dashboard.\n")

    uvicorn.run(
        "uchar.server:app",
        host="0.0.0.0",
        port=7777,
        log_level="info",
        reload=False,
    )


if __name__ == "__main__":
    main()
