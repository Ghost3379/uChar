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

Commercial platforms (Chai, Character.AI, etc.) have turned into predatory, degraded walled gardens:
* **Predatory Monetization:** Energy bars, artificial waiting timers, and exorbitant subscription fees.
* **Amnesia & Shallow Context:** Characters forget critical plot points, relationships, and promises made three messages ago.
* **Immersion-Killing Guardrails:** Even mild drama, angst, or complex narrative themes trigger robotic corporate disclaimers.
* **Zero Privacy:** Every personal word, story, and thought is stored, analyzed, and monetized on corporate database clusters.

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

MIT © [Ghost3379](https://github.com/Ghost3379)
