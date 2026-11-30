"""Configuration and directory path management for uChar."""

from pathlib import Path
import os
import sys

# Default to U:\ partition if it exists, otherwise fall back to local project data
DEFAULT_U_DRIVE = Path("U:/")

if DEFAULT_U_DRIVE.exists() and os.name == "nt":
    BASE_STORAGE = DEFAULT_U_DRIVE
else:
    BASE_STORAGE = Path(__file__).resolve().parent.parent.parent / "storage"

# Storage Directories
MODELS_DIR = Path(os.getenv("UCHAR_MODELS_DIR", BASE_STORAGE / "models"))
DATA_DIR = Path(os.getenv("UCHAR_DATA_DIR", BASE_STORAGE / "data"))
AVATARS_DIR = Path(os.getenv("UCHAR_AVATARS_DIR", BASE_STORAGE / "avatars"))
WORLDS_DIR = Path(os.getenv("UCHAR_WORLDS_DIR", BASE_STORAGE / "worlds"))
CACHE_DIR = Path(os.getenv("UCHAR_CACHE_DIR", BASE_STORAGE / "cache"))

# Database Path
DB_PATH = Path(os.getenv("UCHAR_DB_PATH", DATA_DIR / "uchar.db"))


def ensure_directories() -> None:
    """Ensure all required storage directories exist."""
    for directory in [MODELS_DIR, DATA_DIR, AVATARS_DIR, WORLDS_DIR, CACHE_DIR]:
        directory.mkdir(parents=True, exist_ok=True)
