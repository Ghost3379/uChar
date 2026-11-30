"""Launcher script for uChar local GPU inference daemon."""

import os
import sys
import subprocess
from pathlib import Path

# Add src to sys.path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))
from uchar.config import MODELS_DIR

BIN_DIR = Path("U:/bin")
SERVER_EXE = BIN_DIR / "llama-server.exe"


def main() -> None:
    model_name = sys.argv[1] if len(sys.argv) > 1 else "Llama-3.1-8B-Stheno-v3.4.Q4_K_M.gguf"
    model_path = MODELS_DIR / model_name
    port = int(sys.argv[2]) if len(sys.argv) > 2 else 8080

    if not SERVER_EXE.exists():
        print(f"ERROR: llama-server executable not found at {SERVER_EXE}!", file=sys.stderr)
        sys.exit(1)

    if not model_path.exists():
        print(f"ERROR: Model file not found at {model_path}!", file=sys.stderr)
        sys.exit(1)

    print("=" * 65)
    print("  Starting uChar High-Throughput GPU Inference Server")
    print("=" * 65)
    print(f"Executable : {SERVER_EXE}")
    print(f"Model      : {model_path.name}")
    print(f"Port       : {port}")
    print(f"Context    : 8192 tokens")
    print(f"GPU Offload: 100% layers offloaded to NVIDIA RTX 4070")
    print("-" * 65)
    print(f"API Endpoint: http://127.0.0.1:{port}/v1")
    print("Press Ctrl+C to stop the server.\n")

    cmd = [
        str(SERVER_EXE),
        "-m", str(model_path),
        "-c", "8192",
        "-ngl", "99",
        "--port", str(port),
        "--host", "127.0.0.1",
        "--flash-attn",
    ]

    try:
        subprocess.run(cmd)
    except KeyboardInterrupt:
        print("\nStopping uChar inference server...")


if __name__ == "__main__":
    main()
