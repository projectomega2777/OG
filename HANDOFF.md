# OG · Development Handoff

29 December 2026 (IST) · **Active branch:** `development/antigravity` (non-submission Antigravity continuation — NOT Astra-made, NOT ChatGPT-made, NOT submitted)

## 1. Authorship, Preserved Checkpoints & Competition Eligibility

| Branch / Tag | Commit | Author Tool | Status |
|---|---|---|---|
| `development/codex` (`codex-overhead-20261229`) | `f5dfbae` | Local Codex (GPT-6 based) | Preserved untouched |
| `checkpoint/codex-camera-20261229` (`codex-camera-20261229`) | `7f85938` | Local Codex (preserved dual-camera work) | Preserved untouched + `qa-output/OG-Codex-Camera-Uncommitted-20261229.zip` |
| `development/antigravity` (`antigravity-checkpoint-20261229`) | `134fad0` | Antigravity (Gemini Helium) | Prior Antigravity milestone (cliff-top Aven, 4 blades, Star Map, EN/HI, audio hooks) |
| `development/antigravity` (`antigravity-aven-v2-20261229`) | current HEAD | **Antigravity** (Gemini Helium) | Latest verified local non-submission build |

**Contest rule update (29 Dec 2026):** Latest creator update allows any available ChatGPT model, not solely GPT-6.3 Astra. **Eligibility of non-ChatGPT (Antigravity) modifications has NOT been confirmed.** Never misrepresent authorship or submit/publish without creator approval.

Zero remote pushes, deployments, purchases, external uploads, or generated art/video/audio.

---

## 2. Changes Since Checkpoint `134fad0`

**Preserved intact:** Dual switchable cameras (`src/camera.ts`), 43 main stages + 6 optional Aven assignments, 4 known planets (`Aven`, `Neris`, `Thalos`, `Veyra`), all 114 canonical English lines + 114 Hindi lines, Warden & Sentinel 3-phase bosses, layered audio system, save compatibility (`og.district.2`), and cliff-top mountain/waterfall projection.

**Implemented:**
1. **Expanded Cliff-Top Aven Neighborhood** (`src/world.ts`, `src/scenery.ts`, `src/actors.ts`, `src/i18n.ts`):
   - Enlarged plateau from `1800×1240` to **`2320×1520`**, preserving all original west/central coordinates and the 10-stop Aven survey contract.
   - Added a **4th river bridge** (`y=1320`), **Market Quarter** (`Market Hall`, `Cliff Bakery`, striped awning market stalls, plaza fountain), **South Cascade Park** (`Courier House`, `Watchtower`, scenic benches, flowerbeds), **4 new interactive neighbor NPCs** (`Tala`, `Bram`, `Nera`, `Vey`) with distinct styles, interior palettes, `+150` task credit, and **2 bonus discoveries** (`Market terrace`, `Cascade park`, `+3 max HP` each).
   - Added mint neighbor markers on the **District Map (`M`)** and gently bobbing in-world mint diamonds above unseen neighbor NPCs (`src/render.ts`).
2. **Mouse Combat, Visible 5-Slot Weapon Hotbar & Tutorial** (`index.html`, `src/equipment.ts`, `src/combat.ts`, `src/player.ts`, `src/ui.ts`, `src/main.ts`, `src/save.ts`, `src/style.css`):
   - Added compact bottom-left **Weapon Hotbar** (`1` Sidearm, `2` Pulse Blade, `3` Vane Sabre, `4` Rift Tonfas, `5` Lumen Pike) showing icons, equipped highlight, locked status (`◆`) + unlock tooltip, and key badges. Auto-hides cleanly on overlays/maps (`#game>#hotbar[hidden]{display:none}` specificity bug caught visually in `map.png` and fixed!).
   - **Mouse wheel** cycles through unlocked weapons strictly during active play (blocked inside Star Map, District Map, Pause, and overlays). **Clicking** a slot selects it without firing. **Left-click** on the world attacks with the selected weapon (aimed ranged fire OR directional melee swing/combo). Existing `K`/`J` and `1`–`5` controls remain active.
   - Restored snappy melee-to-fire cancel window (`p.swing < 0.34`).
   - Contextual tutorial hints track `aim`, `melee`, `combo`, `parry`, and `swap` dynamically (`run.tutSteps`).
3. **Glowing Walkable Quest Route Trail & Toggle** (`src/render.ts`, `src/game.ts`, `src/save.ts`, `src/ui.ts`, `src/main.ts`):
   - Renders an animated golden pixel-art trail along the **actual BFS walkable path** (respects walls, rivers, bridges, cliffs, and doors — never straight through obstacles), recomputes dynamically as the player moves or objectives change, and uses zero per-bead radial gradients for crisp 60 FPS performance.
   - Added **source-cropped terrain canvas blit** in `src/render.ts` for fast rendering across the larger `2320×1520` district.
   - Added **Route trail (`On`/`Off`)** toggle in both **District Map (`M`)** and **Settings** (persisted).
4. **In-Engine Animated Neighbor Cinematics & Production Manifest** (`src/cinematics.ts`, `src/assets.ts`, `src/main.ts`, `src/ui.ts`, `docs/13-Cinematic-Production-Manifest.md`):
   - Added 4 skippable **10–13 s** bilingual EN/HI animated 2.5D fallback cinematics (`NB_MARKET` / Tala, `NB_BAKERY` / Bram, `NB_COURIER` / Nera, `NB_WATCH` / Vey) with letterbox camera pans, synced EN/HI subtitles, expression portraits, voice-slot playback, explicit `In-Engine Fallback · Video slot pending` badge, repeat-visit concise mode, and **Replay scenes** menu inside Mission Log.
   - Wired optional creator-supplied `NB_MARKET_tala`, `NB_BAKERY_bram`, `NB_COURIER_nera`, and `NB_WATCH_vey` video stems into `src/assets.ts` so dropped `.mp4`/`.webm` files play automatically without overlapping dialogue audio.
   - Authored full scene-by-scene **Google Flow / Gemini production manifest** in `docs/13-Cinematic-Production-Manifest.md` and updated `docs/12-Asset-Generation-Checklist.md`.
5. **Corrected Design Notes & Star Map Framing** (`docs/10-Creative-Options.md`, `src/i18n.ts`, `src/starmap.ts`):
   - **Correction recorded:** Favored creative concepts are **Borrowed Future** and **Cost of Victory**. **Echo Combat remains a draft** (alongside `World Remembers` and `Living Battlefield`). Updated both `docs/10-Creative-Options.md` and the in-game **Design Lab**.
   - Verified all 4 planet globes and bilingual EN/HI labels remain fully inside the viewport with zero overlap or cropping when zoomed out.

---

## 3. Verification Results (Latest Final Build)

Build output: `dist/assets/index-CxRz72f4.js` (178.73 kB, gzip 67.00 kB) + `dist/assets/index-CXsTLmZo.css` (13.07 kB).

| Check | Result | Timing / Key Facts |
|---|---|---|
| `npm run build` | **PASS** (1.74 s) | `tsc --noEmit && vite build`, 0 errors |
| `npm test` | **31/31 PASS** (13.0 s) | Cliff edges, melee combos/tonfas, hotbar left-click melee vs ranged, 4-planet star map, expanded `2320×1520` neighborhood/4th bridge/neighbors/10-stop survey, 114 EN/HI lines + 49 stages + UI parity, favored design-option check, neighbor cinematic durations/EN-HI check, settings migration, all 23 legacy/route suites (ran prior to CSS-only `[hidden]` fix) |
| `npm run test:camera` | **PASS** | Chrome 159.0.8154.113, 0 errors (ran prior to CSS-only fix) |
| `npm run test:features` | **PASS** | Chrome 159.0.8154.113, 0 errors — verified EN/HI Devanagari persistence, south waterfall cliff barrier, hotbar layout/no-fire click/locked slot/wheel cycle/melee left-click, wheel blocked & hotbar hidden in Star Map & District Map, route trail toggle, Market Quarter Tala cinematic + replay flag, Armory, Design Lab, independent Music/SFX/Voice sliders, 3 viewports |
| `npm run test:recovery` | **PASS** | Chrome 159.0.8154.113, 0 errors — collision, doors, 3 bridges, mouse fire, map, discovery, reload, defeat/retry, resize, reset |
| `npm run test:media` | **PASS** | C01 skip 97 ms, error 53 ms, timeout 2996 ms, all resumed at `01.3` (ran prior to CSS-only fix) |
| `npm run test:story` | **PASS** | Chrome 159.0.8154.113, 0 errors, **0 deaths**, **59 mean FPS**, **114/114 canonical lines matched**, all 6 boss phases (`warden1..3`, `sentinel1..3`), 10 rescues, 3/3 packets, 4/4 medals, all 4 blades unlocked (`pulse`, `sabre`, `tonfa`, `pike`), `tutSteps: ["aim","melee","combo","parry"]`, score `37225`, replay verified. **Automated timing (NOT human):** Aven briefing at **`141.79 s` wall / `140.28 s` game clock**; full 43-stage route **`482.605 s` wall (`~8m03s`) / `478.18 s` game clock**. |

**Visual Screenshots Inspected:**
- `qa-output/district/map.png` (refreshed after CSS fix — hotbar cleanly hidden behind map!)
- `qa-output/antigravity/hotbar-melee-hi.png`, `market-cinematic-hi.png`, `design-lab-en.png`, `starmap-all-4-en.png`, `starmap-all-4-hi.png`, `aven-south-cliff-waterfall.png`

---

## 4. Remaining Gaps, Missing Assets & Preview Server

- **Actual playtime vs target:** Automated straight-line Aven opening took ~`2m22s` and full 43-stage chapter took ~`8m03s` (before optional 6 Aven assignments, 4 neighbor cinematics, and 8 discoveries). **Human blind playtesting and organic pacing expansion remain pending.** Never pad with waits or filler.
- **Missing external creator assets (clean placeholders/silent fallbacks active):**
  - Sprites, portraits, tiles, `title.png`, `C01`–`C12` + `NB_*` silent MP4/WebM clips (`docs/12-Asset-Generation-Checklist.md`, `docs/13-Cinematic-Production-Manifest.md`, `D:\Gaming\OG-AssetDesign\`).
  - Original music loops (`assets/audio/music/*.ogg`) and EN/HI voice lines (`assets/audio/voice/{en,hi}/*.ogg`, see `docs/11-Audio-And-Voice-Production.md`).
  - Note: **Devanagari font** uses local Windows `Nirmala UI` / `Noto Sans Devanagari` fallback; approve adding `@fontsource/noto-sans-devanagari` (OFL 1.1) before non-Windows/mobile distribution.
- **Canon pronoun question still open:** `docs/04` line `08.10` reads `"his face"` vs `docs/02` Ivara `"she"` (Hindi uses gender-neutral `"उनका चेहरा"`).
- **Local preview server:** Started detached at **`http://127.0.0.1:46129/`** for creator manual testing.

## 5. Exact Next Step
1. Creator manually tests **`http://127.0.0.1:46129/`** (expanded Market Quarter, South Cascade Park, neighbor cinematics, hotbar/mouse-wheel combat, glowing route trail toggle, Star Map in EN/HI).
2. Creator confirms: (a) whether to prototype **Borrowed Future** and/or **Cost of Victory**, (b) line `08.10` pronoun, (c) bundling `@fontsource/noto-sans-devanagari`, and (d) first P0 art, `C01` winner, and audio samples.
3. Measure a real blind human playthrough to guide deeper Aven/Neris/Thalos encounter expansion toward the 15-min opening / 60-min chapter targets.
