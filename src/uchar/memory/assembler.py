"""Memory Context Assembler for uChar.

Compiles Tier 1 Anchors, Tier 2 Working Memory, and Tier 3 Episodic Archives
into optimized Llama-3.1 formatted prompts for both Persona and Freeroam World modes.
"""

from dataclasses import dataclass, field
import sqlite3
from typing import Any
from pathlib import Path

from uchar.db.database import get_db_connection


@dataclass
class AssembledContext:
    conversation_id: str
    mode: str
    system_prompt: str
    messages: list[dict[str, str]]
    prompt_text: str
    tier1_anchors: list[str] = field(default_factory=list)
    tier3_episodes: list[str] = field(default_factory=list)
    triggered_lore: list[str] = field(default_factory=list)
    resident_characters: list[dict[str, str]] = field(default_factory=list)


class ContextAssembler:
    """Assembles the 3-Tier memory context and renders Llama-3.1 prompts."""

    def __init__(self, db_path: Path | str | None = None) -> None:
        self.db_path = db_path

    def _get_connection(self) -> sqlite3.Connection:
        return get_db_connection(self.db_path)

    def assemble(
        self,
        conversation_id: str,
        new_user_message: str | None = None,
        working_window_turns: int = 36,
        search_hint: str | None = None,
    ) -> AssembledContext:
        """Assemble the complete 3-Tier memory context for a conversation."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()

            # 1. Fetch conversation details
            cursor.execute(
                "SELECT id, mode, character_id, world_id, title FROM conversations WHERE id = ?;",
                (conversation_id,),
            )
            conv_row = cursor.fetchone()
            if not conv_row:
                raise ValueError(f"Conversation '{conversation_id}' not found.")

            conv_mode = conv_row["mode"]
            char_id = conv_row["character_id"]
            world_id = conv_row["world_id"]

            tier1_anchors: list[str] = []
            tier3_episodes: list[str] = []
            triggered_lore: list[str] = []
            resident_chars: list[dict[str, str]] = []

            # 2. Fetch Tier 1: Core Semantic Anchors (Hippocampus)
            cursor.execute(
                "SELECT fact FROM memory_anchors WHERE conversation_id = ? AND is_pinned = 1 ORDER BY id ASC;",
                (conversation_id,),
            )
            tier1_anchors = [row["fact"] for row in cursor.fetchall()]

            # 3. Retrieve Tier 3: Episodic Memories (Neocortex)
            # Always include the latest 6 chapters chronologically + any earlier keyword-matched chapter!
            search_query = (search_hint or new_user_message or "").lower()
            cursor.execute(
                "SELECT chapter_index, summary, keywords FROM memory_episodes WHERE conversation_id = ? ORDER BY chapter_index ASC;",
                (conversation_id,),
            )
            all_eps = cursor.fetchall()
            recent_cutoff = max(0, len(all_eps) - 6)
            for idx, ep_row in enumerate(all_eps):
                summary = ep_row["summary"]
                keywords = (ep_row["keywords"] or "").lower()
                is_recent = idx >= recent_cutoff
                kw_match = bool(
                    search_query and any(k.strip() and k.strip() in search_query for k in keywords.split(","))
                )
                if is_recent or kw_match or not keywords:
                    tier3_episodes.append(f"Chapter {ep_row['chapter_index']}: {summary}")

            # 4. Assemble System Prompt based on Mode
            if conv_mode == "character":
                system_prompt = self._assemble_character_system_prompt(
                    cursor, char_id, tier1_anchors, tier3_episodes
                )
            else:
                system_prompt, triggered_lore, resident_chars = self._assemble_world_system_prompt(
                    cursor, world_id, search_query, tier1_anchors, tier3_episodes
                )

            # 5. Fetch Tier 2: Active Working Memory (Prefrontal Cortex)
            cursor.execute(
                """
                SELECT sender, speaker_name, content 
                FROM messages 
                WHERE conversation_id = ? 
                ORDER BY id DESC 
                LIMIT ?;
                """,
                (conversation_id, working_window_turns),
            )
            recent_rows = cursor.fetchall()
            # Reverse back to chronological order
            recent_rows = list(reversed(recent_rows))

            formatted_messages: list[dict[str, str]] = []
            for r in recent_rows:
                sender = r["sender"]
                content = r["content"]
                speaker = r["speaker_name"]

                if sender == "user":
                    role = "user"
                else:
                    role = "assistant"
                    if speaker and conv_mode == "world" and not content.startswith(f"**{speaker}:**"):
                        content = f"**{speaker}:** {content}"

                formatted_messages.append({"role": role, "content": content})

            # Append the new user message if provided and not yet in DB
            if new_user_message:
                formatted_messages.append({"role": "user", "content": new_user_message})

            # 6. Render full Llama-3.1 prompt text
            prompt_text = self._render_llama3_prompt(system_prompt, formatted_messages)

            return AssembledContext(
                conversation_id=conversation_id,
                mode=conv_mode,
                system_prompt=system_prompt,
                messages=formatted_messages,
                prompt_text=prompt_text,
                tier1_anchors=tier1_anchors,
                tier3_episodes=tier3_episodes,
                triggered_lore=triggered_lore,
                resident_characters=resident_chars,
            )
        finally:
            conn.close()

    def _assemble_character_system_prompt(
        self,
        cursor: sqlite3.Cursor,
        character_id: str | None,
        anchors: list[str],
        episodes: list[str],
    ) -> str:
        """Build System Prompt for 1-on-1 Persona Mode."""
        if not character_id:
            raise ValueError("Character ID missing for character mode conversation.")

        cursor.execute(
            "SELECT name, system_prompt, personality_traits, scenario FROM characters WHERE id = ?;",
            (character_id,),
        )
        char = cursor.fetchone()
        if not char:
            raise ValueError(f"Character '{character_id}' not found.")

        sections = [
            f"You are {char['name']}.",
            char["system_prompt"].strip(),
        ]

        if char["personality_traits"]:
            sections.append(f"Personality Traits: {char['personality_traits'].strip()}")

        if char["scenario"] and char["scenario"].strip():
            sections.append(f"[Scenario]\n{char['scenario'].strip()}")

        if anchors:
            sections.append(
                "[Tier 1: Core Semantic Anchors - Permanent Truths & Relationships]\n"
                + "\n".join(f"• {a}" for a in anchors)
            )

        if episodes:
            sections.append(
                "[Tier 3: Consolidated Past Memories & Narrative History]\n"
                + "\n".join(f"• {e}" for e in episodes)
            )

        sections.append(
            "[Directives]\n"
            "Stay strictly in character at all times. Respond with authentic voice, emotion, and tone. "
            "Never offer corporate disclaimers, moralizing warnings, or break the fourth wall. "
            "Drive the interaction forward naturally."
        )

        return "\n\n".join(sections)

    def _assemble_world_system_prompt(
        self,
        cursor: sqlite3.Cursor,
        world_id: str | None,
        query: str,
        anchors: list[str],
        episodes: list[str],
    ) -> tuple[str, list[str], list[dict[str, str]]]:
        """Build System Prompt for Freeroam World Sandbox Mode."""
        if not world_id:
            raise ValueError("World ID missing for world mode conversation.")

        cursor.execute(
            "SELECT name, description, narrator_prompt, world_rules FROM worlds WHERE id = ?;",
            (world_id,),
        )
        world = cursor.fetchone()
        if not world:
            raise ValueError(f"World '{world_id}' not found.")

        # Resident characters in this world
        cursor.execute(
            """
            SELECT c.name, c.system_prompt, c.personality_traits, wc.role_in_world, wc.location_in_world
            FROM world_characters wc
            JOIN characters c ON wc.character_id = c.id
            WHERE wc.world_id = ?;
            """,
            (world_id,),
        )
        resident_chars = [dict(row) for row in cursor.fetchall()]

        # Lorebook keyword search
        cursor.execute(
            "SELECT keyword, content, is_constant FROM world_lore_entries WHERE world_id = ?;",
            (world_id,),
        )
        triggered_lore: list[str] = []
        for lore in cursor.fetchall():
            kw = lore["keyword"].lower()
            if lore["is_constant"] or (kw in query):
                triggered_lore.append(f"{lore['keyword']}: {lore['content']}")

        sections = [
            f"=== WORLD SANDBOX: {world['name'].upper()} ===",
            world["narrator_prompt"].strip(),
            f"[Setting Overview]\n{world['description'].strip()}",
        ]

        if world["world_rules"]:
            sections.append(f"[World Laws, Physics & Factions]\n{world['world_rules'].strip()}")

        if resident_chars:
            char_summaries = []
            for c in resident_chars:
                char_summaries.append(
                    f"• {c['name']} (Role: {c['role_in_world']}, Location: {c['location_in_world']})\n"
                    f"  Persona: {c['personality_traits']}\n"
                    f"  Voice: {c['system_prompt']}"
                )
            sections.append(
                "[Resident Characters In This World]\n"
                "When these characters speak or act, maintain their distinct voice, personality, and motivations:\n"
                + "\n".join(char_summaries)
            )

        if triggered_lore:
            sections.append(
                "[Active World Lore & Knowledge Fragments]\n"
                + "\n".join(f"• {lore}" for lore in triggered_lore)
            )

        if anchors:
            sections.append(
                "[Tier 1: World State & Current Scene Anchors]\n"
                + "\n".join(f"• {a}" for a in anchors)
            )

        if episodes:
            sections.append(
                "[Tier 3: Past Chronicles & Story Arcs]\n"
                + "\n".join(f"• {e}" for e in episodes)
            )

        sections.append(
            "[Narration Directives]\n"
            "Deliver rich sensory descriptions of surroundings, weather, sounds, and ambient activity. "
            "When a character speaks, format their speech clearly (e.g. **Judy:** \"...\"). "
            "Give the user complete agency to explore, investigate, fight, or converse. "
            "Never censor, lecture, or break immersion."
        )

        return "\n\n".join(sections), triggered_lore, resident_chars

    def _render_llama3_prompt(self, system_prompt: str, messages: list[dict[str, str]]) -> str:
        """Render standard Llama-3 / Llama-3.1 token format string."""
        prompt_parts = [
            "<|begin_of_text|>",
            f"<|start_header_id|>system<|end_header_id|>\n\n{system_prompt}<|eot_id|>",
        ]

        for msg in messages:
            role = msg["role"]
            content = msg["content"].strip()
            prompt_parts.append(f"<|start_header_id|>{role}<|end_header_id|>\n\n{content}<|eot_id|>")

        # Ready for assistant output
        prompt_parts.append("<|start_header_id|>assistant<|end_header_id|>\n\n")

        return "".join(prompt_parts)
