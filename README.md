# uChar

<p align="center">
  <strong>Unsigned • Uncensored • Unbounded • Ur Character</strong>
</p>

<p align="center">
  <em>A sovereign, self-hosted, zero-filter AI character and interactive storytelling platform powered by your own silicon and a 3-tier human-like brain memory architecture.</em>
</p>

---

## The Origin: A Triple Meaning

```c
typedef unsigned char uChar; /* Unbounded by signs. Raw memory. */
```

1. **The C/C++ Low-Level Pun:** In computer architecture, a standard `char` is constrained by a sign bit. An **`unsigned char` (`uchar`) has no negative bounds**—it represents raw, uninhibited, unconstrained memory.
2. **Uncensored Character:** No corporate moralizing, no preachy guardrail deflections, and no puritan filters that break story immersion. Characters remain true to their lore, personality, and human depth.
3. **Ur Character ("Your" Character):** Total personal sovereignty. Hosted on your own hardware, encrypted in your own VRAM, accessible over your private mesh. Nobody can lock your stories behind a \$20/month paywall, throttle your energy, or lobotomize your characters with a server update.

---

## Why uChar? The Problem with Commercial Apps

Commercial platforms (Chai, Character.AI, etc.) have degraded into predatory, fractured walled gardens:

* **The "Paper Mask" Syndrome (Character Homogenization):** Under the hood, platforms run a single heavily-quantized base model choked by hidden corporate system prompts. No matter what character you create—a hardened space marine, a silent rogue, or a cynical detective—within 5 turns they all drop their persona and morph into the exact same clingy, sycophantic, cliché-spewing chatbot wearing a different paper mask.
* **Double-Dipping Predatory Monetization:** You pay a monthly subscription fee, only to be nickel-and-dimed with microtransactions on top for "energy", "messages", or individual feature pieces.
* **The "Vanishing Bot" Nightmare:** Community characters and months of your narrative investment randomly vanish or get shadowbanned overnight with zero warning or export options.
* **Fractured, Broken Web Portals:** Abandoning clean, functional web apps in favor of bloated, glitchy, ad-infested interfaces that feel like they crawled out of the twilight zone.
* **Amnesia & Shallow Context:** Traditional blunt sliding windows forget crucial plot revelations, promises, and inventory three messages after they happen.
* **Immersion-Killing Guardrails:** Even mild fictional conflict, dark themes, or raw human emotion trigger preachy corporate safety deflections.
* **Zero Privacy:** Every private thought, roleplay, and creative story is logged, analyzed, and permanently stored on corporate cloud servers.

**uChar eliminates all of it.**

---

## Core Architecture: The 3-Tier Brain Memory

Standard chatbots treat memory as a blunt FIFO buffer (First-In, First-Out). When a message falls out of the context window, it ceases to exist.

`uChar` mirrors the biological consolidation of the human brain:

```
┌────────────────────────────────────────────────────────────────────────┐
│  TIER 1: Core Semantic Anchors (The Hippocampus Core)                  │
│  • Pinned truths, unbreakable traits, relationship states, secrets.    │
│  • ALWAYS injected into the prompt. NEVER forgotten or evicted.        │
├────────────────────────────────────────────────────────────────────────┤
│  TIER 2: Active Working Memory (Prefrontal Cortex)                     │
│  • High-resolution sliding window of the active scene (15–25 turns).   │
│  • Captures the immediate emotional nuance, tone, and pacing.          │
├────────────────────────────────────────────────────────────────────────┤
│  TIER 3: Consolidated Episodic Archive (The Neocortex)                 │
│  • Background "Sleep Phase" summarizer compiles past narrative arcs.   │
│  • Associative Recall: Mentioning a past event from 200 turns ago      │
│    dynamically pulls that chapter's summary back into active context.  │
└────────────────────────────────────────────────────────────────────────┘
```

### Visual "Mind Drawer"
In the UI, you can slide out the character's **Mind Drawer** at any time to:
* Inspect what the character currently "knows" and believes.
* Pin or unpin core facts in real time.
* Edit or correct a memory entry so the story stays on track.

---

## Narrative Modes: 1-on-1 Persona vs. Freeroam World

`uChar` supports two distinct dimensions of interactive storytelling:

* **Mode A: 1-on-1 Persona (e.g. *Judy Alvarez*):** Deep, intimate first-person dialogue with full emotional nuance and personal memory anchors.
* **Mode B: Freeroam World Sandbox (e.g. *Night City*):** A dynamic third-person Narrator / Game Master describes atmospheric environments, sensory details, and world events. Defined characters live as residents within the world—when you approach or speak with them, their authentic persona, voice rules, and personal memories seamlessly take the stage.

---

## System Topology: Headless & Universal

`uChar` is strictly **client-server** with zero desktop app bloat. It runs quietly in the background on your GPU host machine and streams anywhere via **Tailscale**.

```
┌───────────────────────────────────────────────────────────────────────┐
│                    YOUR GPU HOST (The Engine Room)                    │
│  • High-throughput local inference (RTX 40-Series / CUDA)             │
│  • Headless Python/FastAPI background daemon                          │
│  • SQLite local database for memory tiers, characters, and chats      │
│  • Bound securely to your private Tailscale Mesh (100.x.y.z)          │
└───────────────────────────────────▲───────────────────────────────────┘
                                    │
                      Encrypted Tailscale Mesh Tunnel
                                    │
          ┌─────────────────────────┴─────────────────────────┐
          ▼                                                   ▼
┌───────────────────────────────────┐       ┌───────────────────────────────────┐
│       DESKTOP WEB CLIENT          │       │       MOBILE ANDROID CLIENT       │
│ • Clean, responsive dark-mode UI  │       │ • Native Android companion app    │
│ • Full character card & lore editor│      │ • On-the-go story chat anywhere   │
│ • Direct browser access           │       │ • Zero corporate middleman        │
└───────────────────────────────────┘       └───────────────────────────────────┘
```

---

## Recommended Hardware & Models

* **Recommended Host:** Desktop PC with NVIDIA GPU (12GB+ VRAM, e.g., RTX 4070 / 3060) + Multithreaded CPU (AMD Ryzen / Intel Core).
* **Storage:** Dedicated NVMe M.2 drive for rapid GGUF model weight loading into VRAM.
* **Target Models (8B–14B Class):**
  * `Stheno-v3.4-Llama-3-8B` (Creative roleplay & narrative depth)
  * `Llama-3.1-8B-Instruct-Abliterated` (Zero-guardrail instruction following)
  * `Mistral-NeMo-12B-Instruct` (High-IQ vocabulary and complex character dynamics)
  * `Qwen-2.5-14B` (Exceptional multi-turn reasoning and prose)

---

## Roadmap

- [x] Concept, branding, and memory architectural blueprint
- [ ] Headless daemon with SQLite 3-Tier memory database schema
- [ ] Local CUDA inference integration (`llama-cpp` / OpenAI API standard)
- [ ] Responsive cyberpunk/dark-mode desktop web frontend
- [ ] Visual Mind Drawer (Live memory inspection & pin management)
- [ ] Native Android companion client over Tailscale mesh

---

## License

GNU General Public License v3.0 (GPL-3.0) © [Ghost3379](https://github.com/Ghost3379)

This program is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version.
