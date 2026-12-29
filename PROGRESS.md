# OG · Development Progress

29 December 2026 (IST) · **Active branch** `development/codex-aven-district` · [District handoff](HANDOFF.md) · [Expansion and renderer contract](docs/14-World-And-Rendering.md)

## Aven district · Codex (GPT-6)

Started at clean `4c94ab8`, preserved locally on `checkpoint/pre-aven-district-20261229`. This branch has mixed-tool ancestry. The clean competition branches remain separate. No release or push.

- Implemented the 2D Top-down default for fresh settings and preserved the 2.5D Angled view, both using one session. The view key and button are remappable and localized. The settlement now has cut-stone houses, new rooflines, a market with nine browsable stalls, eleven moving residents, planters, fences, bridges, two falls and a detailed river. NICRIS retains his violet cape, silver streak and cyan prism.
- Measured a connected exterior estimate of 6,358,080 square units. The four-world plan targets 35,000,000 total. The retro 3D world renderer and expanded areas remain future work.
- Modified `index.html`, `src/actors.ts`, `src/camera.ts`, `src/costume.ts`, `src/daily.ts`, `src/game.ts`, `src/i18n.ts`, `src/main.ts`, `src/render.ts`, `src/save.ts`, `src/scenery.ts`, `src/style.css`, `src/terrain.ts`, `src/world.ts`, `tests/camera.mjs`, `HANDOFF.md` and `PROGRESS.md`.
- Added `src/avenArt.ts`, `src/avenTerrain.ts`, `tests/area.mjs`, `tests/aven.mjs`, `tests/aven.test.mjs` and `docs/14-World-And-Rendering.md`.
- `npm.cmd run build` and `node tests/area.mjs` passed. `npm.cmd run test:story` completed 43 stages, 114 lines and replay in Chrome with five deaths. Automated wall time was 4m59s through mandatory Aven and 12m41s for the chapter. This run preceded the final local art, stall and survey adjustments. Human timing remains unknown.
- The visual comparison and exact verification scope are in [HANDOFF.md](HANDOFF.md). Screenshots and logs are under `qa-output/aven-district/`, `qa-output/district/` and `qa-output/camera/`.
- `npm.cmd test` passed 42/42 including the six optional assignments and both complete simulation routes. `node tests/aven.mjs` passed all 12 staged Chrome cases before the estate tree clearance adjustment. `npm.cmd run test:media` passed skip, decode error and timeout. The Open Patrol detour regression was corrected without extending the time limit.

## Authorship & Checkpoints

| Branch / Tag | Commit | Author Tool | Role |
|---|---|---|---|
| `development/codex` (`codex-overhead-20261229`) | `f5dfbae` | Local Codex (GPT-6) | Preserved untouched baseline |
| `checkpoint/codex-camera-20261229` (`codex-camera-20261229`) | `7f85938` | Local Codex | Preserved dual-camera work |
| `development/antigravity` (`antigravity-checkpoint-20261229`) | `134fad0` | Antigravity (Gemini) | Cliff-top Aven, 4 blades, Star Map, EN/HI, audio hooks |
| `development/antigravity` (`antigravity-aven-v2-20261229`) | `44db26f` | Antigravity (Gemini) | Expanded `2320×1520` Aven, hotbar, trail, neighbor scenes |
| `development/antigravity` (`antigravity-fracture-daily-20261229`) | `f184b33` | Antigravity (Gemini) | Reality Fracture 2D prototype, lighting progression, morning routine |
| `development/astra-visual-20261229` (`pre-astra-art-20261229`) | `bc86a4f` | Antigravity (Gemini) | Pre-Astra baseline |
| `checkpoint/astra-visual-20261229` (`astra-visual-20261229`) | `4ac58dd` | **Astra / ChatGPT** | Preserved uncommitted visual pass + zip backup |
| `development/antigravity-visual-20261229` (`antigravity-visual-v2-20261229`) | `2e664b7` | Antigravity (Gemini) continuing Astra `4ac58dd` | Compact heroic characters, clean portraits/enemies, all-planet visual overhaul |
| `development/antigravity-visual-20261229` (`antigravity-polish-20261229`) | `4c94ab8` | **Antigravity** (Gemini) continuing `2e664b7` | Matte lighting/glow reduction, braid & eye polish, interior table fix, once-only local notes, stabilized `test:media` |

## Previous milestone coverage at 4c94ab8

| Area | Implemented & Verified | Pending / Blocked |
|---|---|---|
| Lighting & Atmosphere | Matte daylight (`lampAlpha: 0`, `rayAlpha: 0`), soft evening/night ground lamp pools *under* actors, halved baked glows across all 5 locales, subtle trail | Creator visual review |
| Characters & Locomotion | NICRIS silhouette & transitions intact, refined Lina braid & balanced 3/4 eyes, gentler squash/sway, crisp wrist prism glint, verified `12a..12e` walk/diag/stop/turn strip | Creator sprite sheets |
| Interiors & Local Interactions | Fixed side-table/shelf clearance across all 7 Aven rooms (`0` clipping), 4 once-only indoor inspections (`estate-seal`, `bakery-ledger`, `market-board`, `courier-board`) with SFX, markers, contextual replies, anti-farm guard & Mission Log `(X/4)` | Human blind pacing measurement |
| Audio & Media Readiness | Verified `assets/` has zero supplied media yet; 5 music cues, EN/HI voice ducking, and stabilized `test:media` fallback all intact | Creator voice, music, sprites, `C01`–`C12`/`NB_*` clips |
| QA Suite | `build` (`2.60 s`), `35/35` unit, `polish_shots` (`12/12` before+after, `58–70 fps`), `camera`, `features`, `fracture` (`fps~48`), `recovery`, `media` (back-to-back pass), indoor inspect reload check, `story` (`43` stages, `114/114` lines, `55 fps`, `0` deaths, `~8m33s` automated game clock) | Creator review & human playtest |

See [HANDOFF.md](HANDOFF.md) for full results, screenshot paths, and future backlog notes.
