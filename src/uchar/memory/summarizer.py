"""Automatic Background Tier 3 Episodic Brain Summarizer for uChar.

Compresses older conversation turns (beyond the active Tier 2 working window)
into permanent `memory_episodes` chapters using the local llama-server RTX engine,
without ever blocking live chat responses.
"""

from __future__ import annotations

import json
import re
import threading
import urllib.request
from pathlib import Path

from uchar.db.database import get_db_connection

WORKING_WINDOW_TURNS = 36
CHAPTER_CHUNK_SIZE = 20


class MemorySummarizer:
    """Consolidates older chat history into Tier 3 episodic chapters."""

    def __init__(
        self,
        backend_url: str = "http://127.0.0.1:8080/v1",
        db_path: Path | str | None = None,
    ) -> None:
        self.backend_url = backend_url.rstrip("/")
        self.db_path = db_path
        self._lock = threading.Lock()
        self._active_convs: set[str] = set()

    def _local_opener(self):
        return urllib.request.build_opener(urllib.request.ProxyHandler({}))

    def _call_local_llm(self, prompt_text: str, max_tokens: int = 240) -> str:
        payload = {
            "prompt": prompt_text,
            "max_tokens": max_tokens,
            "temperature": 0.25,
            "top_p": 0.9,
            "stop": ["<|eot_id|>", "<|end_of_text|>"],
            "stream": False,
        }
        req = urllib.request.Request(
            f"{self.backend_url}/completions",
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with self._local_opener().open(req, timeout=60.0) as res:
            data = json.loads(res.read().decode("utf-8"))
            choices = data.get("choices") or []
            if choices:
                return (choices[0].get("text") or "").strip()
        return ""

    def _build_summary_prompt(self, chapter_num: int, title: str, messages: list[dict]) -> str:
        transcript_lines = []
        for m in messages:
            speaker = m.get("speaker_name") or ("Player" if m.get("sender") == "user" else title)
            content = (m.get("content") or "").strip()
            if len(content) > 450:
                content = content[:450] + "..."
            transcript_lines.append(f"{speaker}: {content}")

        transcript = "\n".join(transcript_lines)
        system = (
            "You are the long-term episodic memory module for an interactive story engine. "
            "Write a concise, objective, factual summary of the conversation excerpt below in 3 to 5 short bullet points. "
            "Preserve exact character names, locations, plot decisions, promises, relationship shifts, and current scene state. "
            "Do not moralize, refuse, or add commentary. "
            "On the final line, write: KEYWORDS: 5 to 8 comma-separated lowercase keywords."
        )
        user = (
            f"Story: {title} (Chapter {chapter_num})\n\n"
            f"Excerpt:\n{transcript}\n\n"
            "Write the factual chapter memory bullets and final KEYWORDS line:"
        )
        return (
            "<|begin_of_text|>"
            f"<|start_header_id|>system<|end_header_id|>\n\n{system}<|eot_id|>"
            f"<|start_header_id|>user<|end_header_id|>\n\n{user}<|eot_id|>"
            "<|start_header_id|>assistant<|end_header_id|>\n\n"
        )

    def _parse_summary_output(self, raw: str) -> tuple[str, str]:
        lines = [ln.strip() for ln in raw.splitlines() if ln.strip()]
        keywords = ""
        body_lines = []
        for ln in lines:
            m = re.match(r"^keywords\s*:\s*(.+)$", ln, flags=re.IGNORECASE)
            if m:
                keywords = m.group(1).strip().lower()
            else:
                body_lines.append(ln)
        summary = "\n".join(body_lines).strip() or raw.strip()
        return summary, keywords

    def consolidate_conversation(self, conversation_id: str, max_chapters_per_run: int = 3) -> int:
        """Summarize up to `max_chapters_per_run` pending older chunks for a conversation."""
        with self._lock:
            if conversation_id in self._active_convs:
                return 0
            self._active_convs.add(conversation_id)

        created = 0
        try:
            for _ in range(max_chapters_per_run):
                conn = get_db_connection(self.db_path)
                try:
                    conv = conn.execute(
                        "SELECT title FROM conversations WHERE id = ?;",
                        (conversation_id,),
                    ).fetchone()
                    if not conv:
                        break
                    title = conv["title"] or "Story"

                    total_msgs = conn.execute(
                        "SELECT COUNT(*) FROM messages WHERE conversation_id = ?;",
                        (conversation_id,),
                    ).fetchone()[0]

                    ep_row = conn.execute(
                        "SELECT COALESCE(MAX(chapter_index), 0) FROM memory_episodes WHERE conversation_id = ?;",
                        (conversation_id,),
                    ).fetchone()
                    existing_chapters = int(ep_row[0] or 0)

                    # Only archive chunks that have completely rolled past the active Tier 2 window
                    archivable_msgs = total_msgs - WORKING_WINDOW_TURNS
                    already_archived = existing_chapters * CHAPTER_CHUNK_SIZE
                    if archivable_msgs - already_archived < CHAPTER_CHUNK_SIZE:
                        break

                    chunk_rows = conn.execute(
                        """
                        SELECT sender, speaker_name, content
                        FROM messages
                        WHERE conversation_id = ?
                        ORDER BY id ASC
                        LIMIT ? OFFSET ?;
                        """,
                        (conversation_id, CHAPTER_CHUNK_SIZE, already_archived),
                    ).fetchall()
                    chunk_msgs = [dict(r) for r in chunk_rows]
                finally:
                    conn.close()

                if len(chunk_msgs) < CHAPTER_CHUNK_SIZE:
                    break

                next_chapter = existing_chapters + 1
                prompt = self._build_summary_prompt(next_chapter, title, chunk_msgs)
                try:
                    raw_out = self._call_local_llm(prompt)
                except Exception:
                    break

                if not raw_out:
                    break

                summary, keywords = self._parse_summary_output(raw_out)
                conn = get_db_connection(self.db_path)
                try:
                    conn.execute(
                        """
                        INSERT INTO memory_episodes (conversation_id, chapter_index, summary, keywords)
                        VALUES (?, ?, ?, ?);
                        """,
                        (conversation_id, next_chapter, summary, keywords),
                    )
                    conn.commit()
                    created += 1
                finally:
                    conn.close()
        finally:
            with self._lock:
                self._active_convs.discard(conversation_id)

        return created

    def schedule_consolidation(self, conversation_id: str, max_chapters_per_run: int = 2) -> None:
        """Fire-and-forget background consolidation after a chat turn."""
        threading.Thread(
            target=self.consolidate_conversation,
            args=(conversation_id, max_chapters_per_run),
            daemon=True,
            name=f"uchar-brain-{conversation_id[:8]}",
        ).start()
