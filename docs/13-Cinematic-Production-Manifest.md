# OG — Google Flow / Gemini Cinematic Production Manifest

Prepared: 29 December 2026 (IST) · Branch: `development/antigravity`  
**Status:** Production brief ONLY. **Zero videos or voice files were generated.** No credits spent, no uploads performed.  
When real `.mp4`/`.webm` clips are absent, the game runs crisp **in-engine animated 2.5D fallback scenes** (letterboxed camera pans, synced EN/HI subtitles, voice slots, skip & replay).

## Global Export Settings (All Clips)
- **Aspect Ratio:** `16:9` (`1280×720` H.264 `.mp4`, optional `.webm` twin)
- **Audio:** **Silent video track** — game loads separate language-specific voice (`assets/audio/voice/{en,hi}/<LineID>.ogg`) and music cues so there is **never** overlapping video/dialogue audio!
- **Style:** Elevated 2.5D pixel-styled 3D diorama matching `D:\Gaming\OG-AssetDesign\01-Art-Direction.md` — dark purple/charcoal stone, warm amber lanterns, cyan optics, rich emerald/blossom gardens. **Zero baked text, subtitles, or logos. Zero graphic violence. Zero multiverse spoilers.**

---

## Opening Cinematic Sequence (10–20 s Targets)

### 1. `C01_aven_garden.mp4` — Vale Estate & Lina's Garden (`16 s`)
- **Runtime trigger:** `promise` outro (after talking to Lina) + replayable
- **Dialogue IDs:** `01.3` – `01.9`
- **Voice files:** `en/01.3.ogg`…`01.9.ogg` | `hi/01.3.ogg`…`01.9.ogg`
- **Character references:** NICRIS (charcoal coat, violet cape tab, pale hair streak, cyan wrist prism), Lina (copper hair clip, violet scarf, slate apron), Jan (mature steward), unopened violet-rose potted seedling.
- **Shot beats:**
  - `00–05 s`: Slow elevated push-in across cliff-top Vale Estate terrace, climbing ivy, amber lamps, distant misty mountain ridge.
  - `05–11 s`: Medium 3/4 view over garden fountain to Lina kneeling beside the unopened seedling; NICRIS kneels opposite; gentle drifting rose petals.
  - `11–16 s`: Pull slightly up toward Observatory dome & shimmering river bridge as Iris wrist prism pings softly (`01.7`–`01.9`).

### 2. `NB_MARKET_tala.mp4` — Market Terrace Neighbor Intro (`12 s`, Optional/First-Visit)
- **Runtime trigger:** First interaction with **Tala** at Market Hall (`nb:tala`), fallback active now (`src/cinematics.ts`)
- **Dialogue IDs:** `NB.T1` – `NB.T3`
- **Voice files:** `en/NB.T1.ogg`…`NB.T3.ogg` | `hi/NB.T1.ogg`…`NB.T3.ogg`
- **Character references:** Tala (plum apron, warm amber trim, dark tied hair), NICRIS.
- **Shot beats:**
  - `00–04 s`: Glide across striped amber/teal/rose market awnings, glowing festoon lanterns, and fountain plaza.
  - `04–08 s`: Tala gestures beside empty cargo space (`NB.T1`–`NB.T2`).
  - `08–12 s`: Subtle glance east toward the dim cliff horizon (`NB.T3`).

### 3. `NB_BAKERY_bram.mp4` — Cliffside Bakery Daily Beat (`11 s`, Optional/First-Visit)
- **Runtime trigger:** First interaction with **Bram** at Cliff Bakery (`nb:bram`)
- **Dialogue IDs:** `NB.B1` – `NB.B3`
- **Voice files:** `en/NB.B1.ogg`…`NB.B3.ogg` | `hi/NB.B1.ogg`…`NB.B3.ogg`
- **Character references:** Bram (warm brown/cream baker tunic), NICRIS.
- **Shot beats:**
  - `00–04 s`: Cozy warm oven window glow spilling onto cobblestone steps overlooking the south cliff.
  - `04–08 s`: Bram hands warm bread toward NICRIS (`NB.B1`–`NB.B2`).
  - `08–11 s`: Wind sweeps petals across the east bridge railings (`NB.B3`).

### 4. `NB_COURIER_nera.mp4` — South Dispatch / First Dock Report (`12 s`, First-Visit)
- **Runtime trigger:** First interaction with **Nera** at Courier House (`nb:nera`)
- **Dialogue IDs:** `NB.N1` – `NB.N3`
- **Voice files:** `en/NB.N1.ogg`…`NB.N3.ogg` | `hi/NB.N1.ogg`…`NB.N3.ogg`
- **Character references:** Nera (cyan-trimmed courier jacket, dark hair), NICRIS.
- **Shot beats:**
  - `00–04 s`: Quick elevated tilt along south cliff road to Courier House lanterns above misty waterfall valley.
  - `04–09 s`: Nera shows an un-stamped glowing datachip manifest (`NB.N1`–`NB.N2`).
  - `09–12 s`: Cut slightly wider showing distant shadow across Aven's northern ridge (`NB.N3`).

### 5. `NB_WATCH_vey.mp4` — Horizon Watch / Early Anomaly (`13 s`, First-Visit)
- **Runtime trigger:** First interaction with **Vey** at Watchtower (`nb:vey`)
- **Dialogue IDs:** `NB.V1` – `NB.V3`
- **Voice files:** `en/NB.V1.ogg`…`NB.V3.ogg` | `hi/NB.V1.ogg`…`NB.V3.ogg`
- **Character references:** Vey (silver-haired watch officer, slate/amber cloak), NICRIS.
- **Shot beats:**
  - `00–05 s`: Dramatic overlook beside the foaming south cliff waterfall plunge into misty abyss.
  - `05–09 s`: Watchtower beacon pulses amber twice unexpectedly (`NB.V1`–`NB.V2`).
  - `09–13 s`: Slow silhouette hold looking south across the four-world sky (`NB.V3`).

### 6. `C02_commander_briefing.mp4` — First Invasion Briefing (`16 s`)
- **Runtime trigger:** `brief` outro (Command Hall), unlocks Star Map interplanetary transit!
- **Dialogue IDs:** `03.1` – `03.7`
- **Voice files:** `en/03.1.ogg`…`03.7.ogg` | `hi/03.1.ogg`…`03.7.ogg`
- **Character references:** Commander Ivara (scar, antique brass boundary badge), NICRIS, Rook (amber tool strap, goggles).
- **Shot beats:**
  - `00–06 s`: Elevated cutaway into Command Hall holographic **4-planet** map (`Aven, Neris, Thalos, Veyra` — **no 5th planet!**).
  - `06–12 s`: Ivara assigns investigation; Rook nods near door (`03.3`–`03.5`).
  - `12–16 s`: Transit arc illuminates from Aven to Neris (`03.6`–`03.7`).

---

## Remaining Chapter 1 Cutscenes (`C03`–`C12`)
Retained verbatim from `assets/README.md` & `docs/05-Animation-Cutscene-Plan.md`:
- `C03_transit.mp4` (5–10 s) · `C04_neris_rescue.mp4` · `C05_thalos_recording.mp4` · `C06_veyra_invasion.mp4` · `C07_relic.mp4` (coordinate `0.52s` in-engine skyline flicker) · `C08_debrief.mp4` · `C09_home.mp4` · `C10_emergency.mp4` · `C11_sentinel.mp4` · `C12_boundary01.mp4`.

**Subtitle Alignment:** Subtitles render dynamically inside the game UI in the player's active language (`English` or `हिन्दी`). Never burn text into rendered video frames.
