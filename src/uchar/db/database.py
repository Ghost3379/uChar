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
        # Safe migrations for existing DBs
        char_cols = [r[1] for r in conn.execute("PRAGMA table_info(characters);").fetchall()]
        if "scenario" not in char_cols:
            conn.execute("ALTER TABLE characters ADD COLUMN scenario TEXT;")
        if "first_mes" not in char_cols:
            conn.execute("ALTER TABLE characters ADD COLUMN first_mes TEXT;")

        conv_cols = [r[1] for r in conn.execute("PRAGMA table_info(conversations);").fetchall()]
        if "user_persona_id" not in conv_cols:
            conn.execute(
                "ALTER TABLE conversations ADD COLUMN user_persona_id TEXT REFERENCES user_personas(id) ON DELETE SET NULL;"
            )
        msg_cols = [r[1] for r in conn.execute("PRAGMA table_info(messages);").fetchall()]
        if "swipes" not in msg_cols:
            conn.execute("ALTER TABLE messages ADD COLUMN swipes TEXT;")
        if "swipe_index" not in msg_cols:
            conn.execute("ALTER TABLE messages ADD COLUMN swipe_index INTEGER DEFAULT 0;")

    return target_path


def seed_demo_data(db_path: Path | str | None = None) -> None:
    """Seed default user persona if none exist. Leaves characters and worlds clean."""
    target_path = Path(db_path) if db_path else DB_PATH
    with get_db(target_path) as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) FROM user_personas;")
        if cursor.fetchone()[0] > 0:
            return

        conn.execute(
            """
            INSERT OR IGNORE INTO user_personas (id, name, bio, is_default)
            VALUES (?, ?, ?, ?);
            """,
            (
                "user_default",
                "Player",
                "Default user persona.",
                1,
            ),
        )
