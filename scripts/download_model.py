"""Download GGUF model weights directly into U:\\models with resume support."""

import sys
import os
import urllib.request
from pathlib import Path

# Add src to sys.path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))
from uchar.config import MODELS_DIR

RECOMMENDED_MODELS = {
    "stheno-8b-q4": {
        "name": "Stheno-v3.4-Llama-3.1-8B (Q4_K_M)",
        "filename": "Llama-3.1-8B-Stheno-v3.4.Q4_K_M.gguf",
        "url": "https://huggingface.co/mradermacher/Llama-3.1-8B-Stheno-v3.4-GGUF/resolve/main/Llama-3.1-8B-Stheno-v3.4.Q4_K_M.gguf",
        "size_gb": 4.58,
        "description": "Recommended. Peak creative roleplay, uncensored, zero paper-mask cliché.",
    },
    "stheno-8b-q5": {
        "name": "Stheno-v3.4-Llama-3.1-8B (Q5_K_M)",
        "filename": "Llama-3.1-8B-Stheno-v3.4.Q5_K_M.gguf",
        "url": "https://huggingface.co/mradermacher/Llama-3.1-8B-Stheno-v3.4-GGUF/resolve/main/Llama-3.1-8B-Stheno-v3.4.Q5_K_M.gguf",
        "size_gb": 5.73,
        "description": "Slightly higher precision Q5 quant for Stheno.",
    },
    "qwen-7b-q4": {
        "name": "Qwen-2.5-7B-Instruct (Q4_K_M)",
        "filename": "qwen2.5-7b-instruct-q4_k_m.gguf",
        "url": "https://huggingface.co/Qwen/Qwen2.5-7B-Instruct-GGUF/resolve/main/qwen2.5-7b-instruct-q4_k_m.gguf",
        "size_gb": 4.68,
        "description": "Extremely fast, smart instruction adherence and reasoning.",
    },
}


def download_file(url: str, dest_path: Path, expected_size_bytes: int | None = None) -> None:
    """Download file with chunking and progress reporting."""
    dest_path.parent.mkdir(parents=True, exist_ok=True)
    temp_path = dest_path.with_suffix(".downloading")

    resume_byte_pos = 0
    if temp_path.exists():
        resume_byte_pos = temp_path.stat().st_size
        print(f"Resuming download from {resume_byte_pos / 1024 / 1024:.1f} MB...")

    headers = {"User-Agent": "uChar-Model-Downloader/1.0"}
    if resume_byte_pos > 0:
        headers["Range"] = f"bytes={resume_byte_pos}-"

    req = urllib.request.Request(url, headers=headers)

    try:
        with urllib.request.urlopen(req) as response:
            total_size = response.headers.get("Content-Length")
            if total_size:
                total_bytes = int(total_size) + resume_byte_pos
            elif expected_size_bytes:
                total_bytes = expected_size_bytes
            else:
                total_bytes = 0

            mode = "ab" if resume_byte_pos > 0 else "wb"
            downloaded = resume_byte_pos
            chunk_size = 1024 * 1024 * 4  # 4 MB chunks

            with open(temp_path, mode) as out_file:
                while True:
                    chunk = response.read(chunk_size)
                    if not chunk:
                        break
                    out_file.write(chunk)
                    downloaded += len(chunk)

                    if total_bytes > 0:
                        percent = (downloaded / total_bytes) * 100
                        mb_done = downloaded / (1024 * 1024)
                        mb_total = total_bytes / (1024 * 1024)
                        sys.stdout.write(
                            f"\r[{percent:5.1f}%] {mb_done:7.1f} / {mb_total:7.1f} MB"
                        )
                        sys.stdout.flush()

            print("\nDownload finished. Finalizing file...")
            if dest_path.exists():
                dest_path.unlink()
            temp_path.rename(dest_path)
            print(f"Saved: {dest_path}")
    except Exception as e:
        print(f"\nDownload interrupted: {e}")
        raise


def main() -> None:
    model_key = sys.argv[1] if len(sys.argv) > 1 else "stheno-8b-q4"

    if model_key not in RECOMMENDED_MODELS:
        print(f"Unknown model key '{model_key}'. Available choices:")
        for k, v in RECOMMENDED_MODELS.items():
            print(f"  - {k}: {v['name']} (~{v['size_gb']} GB)")
        sys.exit(1)

    model = RECOMMENDED_MODELS[model_key]
    dest_path = MODELS_DIR / model["filename"]

    print("=" * 65)
    print(f"  Downloading Model: {model['name']}")
    print(f"  Target File     : {dest_path}")
    print(f"  Estimated Size  : {model['size_gb']} GB")
    print("=" * 65)

    if dest_path.exists():
        print(f"Model already exists at {dest_path}!")
        return

    download_file(model["url"], dest_path)
    print("SUCCESS: Model ready in models store!")


if __name__ == "__main__":
    main()
