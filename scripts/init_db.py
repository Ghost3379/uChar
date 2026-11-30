"""CLI script to initialize the uChar SQLite database on U:\\data\\uchar.db."""

import sys
from pathlib import Path

# Add src to sys.path so it works without pre-installing the package
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))

from uchar.config import DB_PATH, DATA_DIR, MODELS_DIR, AVATARS_DIR, WORLDS_DIR, CACHE_DIR
from uchar.db.database import init_db, seed_demo_data, get_db_connection


def main() -> None:
    print("=" * 60)
    print("  uChar Database & Storage Initializer")
    print("=" * 60)
    print(f"Target Database : {DB_PATH}")
    print(f"Data Directory  : {DATA_DIR}")
    print(f"Models Store    : {MODELS_DIR}")
    print(f"Worlds Assets   : {WORLDS_DIR}")
    print("-" * 60)

    try:
        print("[1/3] Applying SQLite schema (WAL mode, Foreign Keys)...")
        target_path = init_db()
        print(f"      -> Schema successfully applied to {target_path}")

        print("[2/3] Seeding demo content (Night City + Judy Alvarez)...")
        seed_demo_data()
        print("      -> Demo data seeded successfully.")

        print("[3/3] Verifying database integrity & tables...")
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;")
        tables = [row[0] for row in cursor.fetchall() if not row[0].startswith("sqlite_")]
        print(f"      -> Found {len(tables)} active tables: {', '.join(tables)}")

        cursor.execute("SELECT COUNT(*) FROM worlds;")
        world_count = cursor.fetchone()[0]

        cursor.execute("SELECT COUNT(*) FROM characters;")
        char_count = cursor.fetchone()[0]

        cursor.execute("SELECT COUNT(*) FROM world_lore_entries;")
        lore_count = cursor.fetchone()[0]

        print(f"      -> Worlds: {world_count} | Characters: {char_count} | Lorebook Entries: {lore_count}")
        conn.close()

        print("=" * 60)
        print("  SUCCESS: uChar storage and database are fully operational!")
        print("=" * 60)
    except Exception as e:
        print(f"ERROR: Failed to initialize database: {e}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
