# OG · Development Progress

29 December 2026 (IST) · **Active branch** `development/gemini-3d-20261229` · [Handoff](HANDOFF.md) · [Expansion and renderer contract](docs/14-World-And-Rendering.md)

## Retro pixel-textured 3D mode · Gemini (Antigravity)

Started from preserved Codex checkpoint `checkpoint/codex-aven-district-20261229` (`b6e012b`, tag `codex-aven-district-20261229`; original `development/codex-aven-district` untouched at `35eb035`). Mixed-tool ancestry; non-ChatGPT competition eligibility remains unconfirmed. No release, deploy, or push.

- Implemented typed third view `'retro3d'` (`3D Third-Person` / `3D तीसरा व्यक्ति`) on top of the shared `Game` / `World` / `Camera` / `og.district.2` contract using separate WebGL `<canvas id="world3d">` with automatic Canvas 2D fallback and `webglcontextlost`/`restored` recovery.
- Added `src/math3d.ts`, `src/textures3d.ts`, `src/mesh3d.ts`, `src/render3d.ts`, `tests/retro3d.test.mjs`, and `tests/retro3d.mjs`. Modified `index.html`, `src/style.css`, `src/camera.ts`, `src/player.ts`, `src/save.ts`, `src/i18n.ts`, `src/render.ts`, `src/main.ts`, `tests/aven.test.mjs`, `tests/camera.mjs`, `HANDOFF.md`, and `PROGRESS.md`.
- Verified in Chrome `159.0.8154.113`: `build` (`2.32 s`, `352.20 kB` / `132.28 kB` gzip), `test` (`46/46`), `retro3d.mjs` (**60 FPS** Aven 3D opening, all checks PASS, `0` errors), `test:camera` (all 4 groups, 3-view cycling), `test:features`, `test:recovery`, `test:media`, `aven.mjs` (`12/12`, bridge FPS `61`), `area.mjs` (`6,358,080` preserved), `test:story` (`43/43` stages, `114/114` lines, `0` deaths, `57` mean FPS, score `36,005`).
- Pending for DeepSeek / creator: `~5.5×` map expansion (`6.36M → 35M` per `docs/14-World-And-Rendering.md`), 20-enemy roster content pass, richer non-Aven 3D biome prop meshes, modes 4–6, spaceship flight, external media assets, and human/mobile playtesting.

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
| `development/codex-aven-district` | `35eb035` | Local Codex (GPT-6) | Preserved untouched district commit |
| `checkpoint/codex-aven-district-20261229` (`codex-aven-district-20261229`) | `b6e012b` | Local Codex (uncommitted docs/test preserved) | Preserved 3 uncommitted Codex files + zip backup |
| `development/gemini-3d-20261229` (`gemini-retro3d-v1-20261229`) | current HEAD | **Gemini (Antigravity)** continuing `b6e012b` | Retro pixel-textured 3D rear third-person mode on shared contract |

## Previous milestone coverage at 4c94ab8

| Area | Implemented & Verified | Pending / Blocked |
|---|---|---|
| Lighting & Atmosphere | Matte daylight (`lampAlpha: 0`, `rayAlpha: 0`), soft evening/night ground lamp pools *under* actors, halved baked glows across all 5 locales, subtle trail | Creator visual review |
| Characters & Locomotion | NICRIS silhouette & transitions intact, refined Lina braid & balanced 3/4 eyes, gentler squash/sway, crisp wrist prism glint, verified `12a..12e` walk/diag/stop/turn strip | Creator sprite sheets |
| Interiors & Local Interactions | Fixed side-table/shelf clearance across all 7 Aven rooms (`0` clipping), 4 once-only indoor inspections (`estate-seal`, `bakery-ledger`, `market-board`, `courier-board`) with SFX, markers, contextual replies, anti-farm guard & Mission Log `(X/4)` | Human blind pacing measurement |
| Audio & Media Readiness | Verified `assets/` has zero supplied media yet; 5 music cues, EN/HI voice ducking, and stabilized `test:media` fallback all intact | Creator voice, music, sprites, `C01`–`C12`/`NB_*` clips |
| QA Suite | `build` (`2.60 s`), `35/35` unit, `polish_shots` (`12/12` before+after, `58–70 fps`), `camera`, `features`, `fracture` (`fps~48`), `recovery`, `media` (back-to-back pass), indoor inspect reload check, `story` (`43` stages, `114/114` lines, `55 fps`, `0` deaths, `~8m33s` automated game clock) | Creator review & human playtest |

See [HANDOFF.md](HANDOFF.md) for full results, screenshot paths, and future backlog notes.
