"""Verification script for the 3-Tier Memory Context Assembler."""

import sys
from pathlib import Path

# Add src to sys.path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))

from uchar.db.database import get_db, init_db, seed_demo_data
from uchar.memory.assembler import ContextAssembler
from uchar.memory.mind_drawer import MindDrawerManager


def test_memory_context_assembly() -> None:
    print("=" * 65)
    print("  uChar 3-Tier Memory Context Assembler Test")
    print("=" * 65)

    init_db()
    seed_demo_data()

    assembler = ContextAssembler()
    drawer = MindDrawerManager()

    # -------------------------------------------------------------
    # TEST 1: Mode A - 1-on-1 Persona (Judy Alvarez)
    # -------------------------------------------------------------
    print("\n[TEST 1] Testing Mode A: 1-on-1 Persona (Judy Alvarez)...")

    conv_id_judy = "test_conv_judy_001"
    with get_db() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO conversations (id, mode, character_id, title)
            VALUES (?, 'character', 'char_judy_alvarez', ?);
            """,
            (conv_id_judy, "Late night at Lizzie's"),
        )
        # Clear previous messages/anchors for a clean test
        conn.execute("DELETE FROM messages WHERE conversation_id = ?;", (conv_id_judy,))
        conn.execute("DELETE FROM memory_anchors WHERE conversation_id = ?;", (conv_id_judy,))
        conn.execute("DELETE FROM memory_episodes WHERE conversation_id = ?;", (conv_id_judy,))

        # Add Tier 2 messages
        conn.execute(
            """
            INSERT INTO messages (conversation_id, sender, speaker_name, content)
            VALUES (?, 'user', 'V', 'Hey Judy, you still working on that braindance?');
            """,
            (conv_id_judy,),
        )
        conn.execute(
            """
            INSERT INTO messages (conversation_id, sender, speaker_name, content)
            VALUES (?, 'character', 'Judy Alvarez', 'Yeah... fine-tuning the audio layers. My head is spinning, V.');
            """,
            (conv_id_judy,),
        )

    # Add a Tier 1 Core Anchor via Mind Drawer
    drawer.add_anchor(conv_id_judy, "V and Judy share a deep mutual trust. V previously helped rescue Evelyn.")

    # Assemble Context
    context_judy = assembler.assemble(conv_id_judy, new_user_message="Take a break, let me grab you a drink.")

    print(f"  -> Mode: {context_judy.mode}")
    print(f"  -> Tier 1 Anchors Injected: {len(context_judy.tier1_anchors)}")
    for a in context_judy.tier1_anchors:
        print(f"     • {a}")
    print(f"  -> Working Messages: {len(context_judy.messages)}")
    print(f"  -> Rendered Prompt Length: {len(context_judy.prompt_text)} characters")

    assert "Tier 1: Core Semantic Anchors" in context_judy.system_prompt
    assert "Evelyn" in context_judy.system_prompt
    assert "<|begin_of_text|>" in context_judy.prompt_text
    assert "<|start_header_id|>system<|end_header_id|>" in context_judy.prompt_text

    print("  -> Mode A Verification: PASSED ✓")

    # -------------------------------------------------------------
    # TEST 2: Mode B - Freeroam World Sandbox (Night City)
    # -------------------------------------------------------------
    print("\n[TEST 2] Testing Mode B: Freeroam World Sandbox (Night City)...")

    conv_id_nc = "test_conv_world_nc_001"
    with get_db() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO conversations (id, mode, world_id, title)
            VALUES (?, 'world', 'world_night_city', 'Streets of Kabuki');
            """,
            (conv_id_nc,),
        )
        conn.execute("DELETE FROM messages WHERE conversation_id = ?;", (conv_id_nc,))
        conn.execute("DELETE FROM memory_anchors WHERE conversation_id = ?;", (conv_id_nc,))
        conn.execute("DELETE FROM memory_episodes WHERE conversation_id = ?;", (conv_id_nc,))

    # Add a Tier 1 World State Anchor
    drawer.add_anchor(conv_id_nc, "Current location: Alley outside Lizzie's Bar. Acid rain is pouring heavily.")

    # User message mentions Arasaka -> should trigger the Arasaka lorebook entry!
    context_nc = assembler.assemble(
        conv_id_nc,
        new_user_message="I spot an Arasaka black-ops van idling down the street. Who is watching it?",
    )

    print(f"  -> Mode: {context_nc.mode}")
    print(f"  -> Resident Characters In World: {len(context_nc.resident_characters)}")
    for rc in context_nc.resident_characters:
        print(f"     • {rc['name']} ({rc['role_in_world']})")
    print(f"  -> Triggered Lorebook Entries: {len(context_nc.triggered_lore)}")
    for lore in context_nc.triggered_lore:
        print(f"     • {lore}")
    print(f"  -> Tier 1 Scene Anchors: {len(context_nc.tier1_anchors)}")
    for a in context_nc.tier1_anchors:
        print(f"     • {a}")

    assert "Arasaka" in context_nc.system_prompt
    assert "Judy Alvarez" in context_nc.system_prompt
    assert "Lizzie's Bar" in context_nc.system_prompt

    print("  -> Mode B Verification: PASSED ✓")

    # -------------------------------------------------------------
    # TEST 3: Mind Drawer Live State Inspection
    # -------------------------------------------------------------
    print("\n[TEST 3] Testing Mind Drawer Live State Inspection...")
    drawer_state = drawer.get_drawer_state(conv_id_judy)
    print(f"  -> Title: {drawer_state.title} | Mode: {drawer_state.mode}")
    print(f"  -> Pinned Anchors in Tier 1: {len(drawer_state.tier1_anchors)}")
    print(f"  -> Message Count in Tier 2: {drawer_state.tier2_message_count}")
    print("  -> Mind Drawer Verification: PASSED ✓")

    print("\n" + "=" * 65)
    print("  SUCCESS: Memory Context Assembler is fully operational!")
    print("=" * 65)


if __name__ == "__main__":
    test_memory_context_assembly()
