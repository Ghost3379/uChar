"""Mind Drawer management module for uChar.

Allows users to inspect, pin, unpin, edit, and delete Tier 1 Core Anchors
and inspect Tier 3 Consolidated Episodes in real time.
"""

from dataclasses import dataclass
from pathlib import Path
import sqlite3
from typing import Any

from uchar.db.database import get_db_connection


@dataclass
class MindDrawerState:
    conversation_id: str
    title: str
    mode: str
    tier1_anchors: list[dict[str, Any]]
    tier2_message_count: int
    tier3_episodes: list[dict[str, Any]]


class MindDrawerManager:
    """Manages reading and updating memory anchors and episodic history."""

    def __init__(self, db_path: Path | str | None = None) -> None:
        self.db_path = db_path

    def _get_connection(self) -> sqlite3.Connection:
        return get_db_connection(self.db_path)

    def get_drawer_state(self, conversation_id: str) -> MindDrawerState:
        """Fetch the full live Mind Drawer state for a conversation."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()

            # 1. Conversation info
            cursor.execute(
                "SELECT title, mode FROM conversations WHERE id = ?;",
                (conversation_id,),
            )
            conv = cursor.fetchone()
            if not conv:
                raise ValueError(f"Conversation '{conversation_id}' not found.")

            # 2. Tier 1 Anchors
            cursor.execute(
                "SELECT id, fact, is_pinned, created_at FROM memory_anchors WHERE conversation_id = ? ORDER BY id ASC;",
                (conversation_id,),
            )
            anchors = [dict(row) for row in cursor.fetchall()]

            # 3. Tier 2 Message count
            cursor.execute(
                "SELECT COUNT(*) FROM messages WHERE conversation_id = ?;",
                (conversation_id,),
            )
            msg_count = cursor.fetchone()[0]

            # 4. Tier 3 Episodes
            cursor.execute(
                "SELECT id, chapter_index, summary, keywords, created_at FROM memory_episodes WHERE conversation_id = ? ORDER BY chapter_index ASC;",
                (conversation_id,),
            )
            episodes = [dict(row) for row in cursor.fetchall()]

            return MindDrawerState(
                conversation_id=conversation_id,
                title=conv["title"],
                mode=conv["mode"],
                tier1_anchors=anchors,
                tier2_message_count=msg_count,
                tier3_episodes=episodes,
            )
        finally:
            conn.close()

    def add_anchor(self, conversation_id: str, fact: str, is_pinned: bool = True) -> int:
        """Add a new core memory anchor fact to Tier 1."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute(
                "INSERT INTO memory_anchors (conversation_id, fact, is_pinned) VALUES (?, ?, ?);",
                (conversation_id, fact.strip(), 1 if is_pinned else 0),
            )
            conn.commit()
            return cursor.lastrowid or 0
        finally:
            conn.close()

    def toggle_anchor_pin(self, anchor_id: int) -> bool:
        """Toggle the pinned status of a Tier 1 anchor."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("SELECT is_pinned FROM memory_anchors WHERE id = ?;", (anchor_id,))
            row = cursor.fetchone()
            if not row:
                raise ValueError(f"Anchor ID {anchor_id} not found.")

            new_pinned = 0 if row["is_pinned"] else 1
            cursor.execute("UPDATE memory_anchors SET is_pinned = ? WHERE id = ?;", (new_pinned, anchor_id))
            conn.commit()
            return bool(new_pinned)
        finally:
            conn.close()

    def update_anchor(self, anchor_id: int, new_fact: str) -> None:
        """Edit the text of an existing anchor fact."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute(
                "UPDATE memory_anchors SET fact = ? WHERE id = ?;",
                (new_fact.strip(), anchor_id),
            )
            conn.commit()
        finally:
            conn.close()

    def delete_anchor(self, anchor_id: int) -> None:
        """Delete an anchor from Tier 1."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("DELETE FROM memory_anchors WHERE id = ?;", (anchor_id,))
            conn.commit()
        finally:
            conn.close()
