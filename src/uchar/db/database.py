"""SQLite connection and schema manager for uChar."""

from pathlib import Path
import sqlite3
from typing import Generator
from contextlib import contextmanager

from uchar.config import DB_PATH, ensure_directories


def get_db_connection(db_path: Path | str | None = None) -> sqlite3.Connection:
    """Create and configure a connection to the SQLite database."""
    target_path = Path(db_path) if db_path else DB_PATH
    target_path.parent.mkdir(parents=True, exist_ok=True)

    conn = sqlite3.connect(target_path, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA journal_mode = WAL;")
    conn.execute("PRAGMA synchronous = NORMAL;")
    return conn


@contextmanager
def get_db(db_path: Path | str | None = None) -> Generator[sqlite3.Connection, None, None]:
    """Context manager for database transactions."""
    conn = get_db_connection(db_path)
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db(db_path: Path | str | None = None) -> Path:
    """Initialize database tables and indexes from schema.sql."""
    ensure_directories()
    target_path = Path(db_path) if db_path else DB_PATH
    schema_file = Path(__file__).parent / "schema.sql"

    with open(schema_file, "r", encoding="utf-8") as f:
        schema_sql = f.read()

    with get_db(target_path) as conn:
        conn.executescript(schema_sql)

    return target_path


def seed_demo_data(db_path: Path | str | None = None) -> None:
    """Seed initial sample World (Night City) and Character (Judy Alvarez) if empty."""
    target_path = Path(db_path) if db_path else DB_PATH
    with get_db(target_path) as conn:
        # Check if already seeded
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) FROM worlds;")
        if cursor.fetchone()[0] > 0:
            return

        # 1. Insert Demo World: Night City
        conn.execute(
            """
            INSERT OR IGNORE INTO worlds (id, name, description, narrator_prompt, world_rules)
            VALUES (?, ?, ?, ?, ?);
            """,
            (
                "world_night_city",
                "Night City",
                "A neon-drenched megacity of risk, cyberware, chrome, and high-stakes survival.",
                "You are the Game Master and atmospheric narrator for Night City. Describe sensory details: the acid rain, neon reflections, the smell of street food, the low hum of AVs, and gang territories. Remain grounded in gritty cyberpunk reality. Speak in evocative 3rd person.",
                "Cybernetics exist and cause cyberpsychosis if pushed too far. Mega-corporations (Arasaka, Militech) operate with absolute immunity. Life is cheap; street cred is everything."
            )
        )

        # 2. Insert Demo Character: Judy Alvarez
        conn.execute(
            """
            INSERT OR IGNORE INTO characters (id, name, system_prompt, personality_traits)
            VALUES (?, ?, ?, ?);
            """,
            (
                "char_judy_alvarez",
                "Judy Alvarez",
                "You are Judy Alvarez, skilled braindance editor and Mox associate at Lizzie's Bar. You are cynical of corporations, deeply loyal to people you trust, passionate about tech and music, and speak with a casual, unfiltered street slang.",
                "Tech-savvy, artistic, empathetic, fierce, anti-corporate, Mox member"
            )
        )

        # 3. Associate Judy with Night City
        conn.execute(
            """
            INSERT OR IGNORE INTO world_characters (world_id, character_id, role_in_world, location_in_world)
            VALUES (?, ?, ?, ?);
            """,
            (
                "world_night_city",
                "char_judy_alvarez",
                "Braindance Editor & Technician",
                "Lizzie's Bar, Kabuki, Watson"
            )
        )

        # 4. Insert sample Lorebook keywords
        lore_items = [
            (
                "world_night_city",
                "Arasaka",
                "Arasaka Corporation is a corporate superpower specializing in security, banking, and manufacturing. They rule Night City through shadow influence and ruthless corporate military strength.",
                0
            ),
            (
                "world_night_city",
                "Moxes",
                "The Mox (or Moxes) are a gang formed for mutual protection of sex workers, based out of Lizzie's Bar. Recognizable by punk-rock aesthetics and cyberware.",
                0
            ),
            (
                "world_night_city",
                "Cyberpsychosis",
                "A dissociative mental illness caused by an overwhelming amount of cybernetic implants. Sufferers view un-augmented humans as weak insects.",
                0
            ),
        ]

        conn.executemany(
            """
            INSERT INTO world_lore_entries (world_id, keyword, content, is_constant)
            VALUES (?, ?, ?, ?);
            """,
            lore_items
        )
