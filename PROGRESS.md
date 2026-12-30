# OG · Development Progress

30 December 2026 (IST) · **Active branch** `development/antigravity-pass3-20261230` (tag `antigravity-pass3-20261230`, branched from `eb2719b`) · [Handoff](HANDOFF.md) · [Expansion and renderer contract](docs/14-World-And-Rendering.md)

## Pass 3 — Coherent Warden Phase 3 & comic impact frames · Antigravity (Gemini)

Confirmed Pass 2 (`eb2719b`) was clean and verified before branching `development/antigravity-pass3-20261230`. Mixed-tool ancestry; non-ChatGPT competition eligibility remains unconfirmed. No push, deploy, purchase, or submission.

- Diagnosed creator's Warden Phase 3 mismatch in `before/warden-p3-transition-3d-sheet.png`: `defaults.fractureFx = true` forced WebGL 3D off and swapped the sunlit voxel arena for the unrelated flat-vector `renderFracture` overlay.
- Defaulted `fractureFx` to **`false`** (opt-in Settings toggle `Alt Fracture (Exp)` / `फ़्रैक्चर (प्रयोगात्मक)`; source preserved intact) and built coherent in-engine Phase `1 → 2 → 3` evolutions for **Warden** (triple-prism cyan crown, split flanking shoulder wing-plates, vertical chest conduits, cyan shock ring) and **Sentinel** (crimson-gold swept wing mantle fins, chest lattice, crest diamond, gold-crimson shock ring) in both `2D/2.5D` and `3D`, with short damage-safe `Q`-skippable `g.bossShift` transformation.
- Added shared anti-strobe comic/ink impact-event system (`src/impact.ts`, transparent `#fx-overlay` below `#hud`): weapon/parry/relic/boss motifs, zero emission on misses, `seq` deduplication across mid-swing view switches, `MAJOR_COOLDOWN = 0.36 s` (`≤ 2.77/s`), buffered input across `24–48 ms` hit-stop, persistent **`Impact frames`** toggle, and reduced-motion safety.
- Added `tests/pass3.test.mjs` (4 unit tests) and `tests/pass3_qa.mjs`; updated `tests/fracture_daily.test.mjs` and `tests/fracture_daily.mjs` for opt-in default.
- Verified on final `dist/assets/index-CCE5ZsZu.js` (Chrome `159.0.8154.113`, `http://127.0.0.1:46153/`, `qa-output/pass3-20261230/`, zero browser errors): `build` (`2.89 s`, `425.89 kB`), `test` (`62/62`, `15.69 s`), `area.mjs` (`7,061,760` Aven / `10,886,272` total), `test:fracture` (`fps~52`), `retro3d.mjs` (`55` FPS opening under host load, passed after transient `1920×1080` `.tip` retry), `aven.mjs` (`12/12`, `45` FPS), `test:camera`, `test:recovery`, `test:features`, `test:media` (`141 / 148 / 2958 ms`), `polish.mjs probe` (`60.0 / 60.1 / 60.1` FPS, `p50 16.5–16.6 / p95 19.3–21.8 ms`), `test:story` (`43/43` stages, `114/114` lines, `0` deaths, **`58` mean FPS**, score `37,245`, `~8m35s` game clock). Visual clips captured on pre-timing-tweak `index-CwvU_nJM.js` (0 errors).
- **Stopped for creator playtest.** Pass 4 (voices, footsteps, SFX, boss phase cutscenes), Living World, World Remembers, spaceship travel, multi-character gameplay, remaining world expansion, 20 enemies, and realistic voxel pack remain deferred.

## Pass 2 — Character identity, animations, minimap & 3D auto-follow · Antigravity (Gemini)

Started from clean milestone `b1eb72d` (`development/antigravity-aven-expand-20261230`). Aven expanded world (`7,061,760`), other planets (`10,886,272` total), canon story/EN/HI script, matte lighting, and voxel aesthetic preserved intact. Mixed-tool ancestry; non-ChatGPT competition eligibility remains unconfirmed. No push, deploy, purchase, or submission.

- Added `src/characterStyle.ts` and refined `src/costume.ts`, `src/actors.ts`, and `src/render3d.ts` so all 20 Aven roster characters have distinct face shapes, eyes, brows, ages, builds, heights, postures, hair silhouettes, and accessories across portraits, 2D/2.5D sprites, and 3D voxel rigs (incl. fixed cohesive 3D arm-sleeve-cuff chain, `Ivara` scar, `Jan`/`Bram` mustaches, `Innkeeper` side puffs, `NICRIS` silver streak/violet cape/Iris prism).
- Added `src/anim.ts` strictly atop `src/combatMotion.ts`: NICRIS breathing/lookout/blade-specific melee (`pulse`, `sabre`, `tonfa`, `pike`)/draw bias/victory pose; desynced NPC occupation animations (`water`, `sweep`, `mill`, `carry`, `hammer`, `read`, `cane`, `patrol`, `stall`, greeting wave, head turn, blink); and Warden/Sentinel phase `1→2→3` crest/lean/urgency flares.
- Added cached, throttled, spoiler-free corner minimap (`src/minimap.ts`, click `Near/Wide`, Settings `ON/OFF` & `Compact/Large`, interior furniture & exit mat, 3D camera sight cone, respects `guideTrail`) and optional 3D-only `autoFollow3d` camera with dead zone, damped rotation, aiming/reverse guards, `2.6 s` manual right-click/`[`/`]` override, and `R` recenter.
- Added `tests/pass2.test.mjs` (6 new unit tests), `tests/pass2_qa.mjs`, and `tests/pass2_roster3d.mjs`.
- Verified on `dist/assets/index-lQbNcatp.js` (Chrome `159.0.8154.113`, `http://127.0.0.1:46151/`, `qa-output/pass2-20261230/`, zero browser errors): `build` (`2.62 s`, `416.65 kB`), `test` (`58/58`, `15.12 s`), `area.mjs` (`7,061,760` Aven / `10,886,272` total), `roster-2d.png` & `roster-3d.png`, `after` dense probes (`estate-3d 60.0`, `market 58.9/60.0/60.0`, `residential 59.5/60.0/57.8`, `p50 16.6–16.7 / p95 17.1–18.1 ms`), `features` (minimap & auto-follow + reload persistence), 5 motion MP4s/sheets (`nicris-motion` re-recorded across `3D→2D→2.5D→3D`, `npcs-east-25d`, `npcs-market-3d`, `warden-motion-3d` on `arena`, `sentinel-motion-3d`), `retro3d.mjs` (`60` FPS), `aven.mjs` (`12/12`, `61` FPS), `test:camera`, `test:recovery`, `test:features`, `test:media` (`75 / 250 / 2962 ms`), `polish.mjs probe` (`60.0 / 60.2 / 60.1` FPS), `test:story` (`43/43` stages, `114/114` lines, `0` deaths, `57` mean FPS, score `36,830`, `~8m30s` game clock).
- **Stopped for creator review.** Pass 3 (Impact Frames / hit-stop), Pass 4 (EN/HI voices, SFX, boss phase cutscenes), Living World, World Remembers, spaceship travel, multi-character gameplay, remaining world expansion, 20 enemies, and realistic texture pack remain deferred.

## Aven expansion & cast detailing · Antigravity (Gemini)

Started from preserved verified voxel baseline `development/antigravity-voxel-20261230` (`2d19de7`). **AVEN ONLY** (`port`, `neris`, `thalos`, and `veyra` unchanged). Mixed-tool ancestry; non-ChatGPT competition eligibility remains unconfirmed. No push, deploy, purchase, or submission.

- Expanded Aven exterior from `2320×1520` (`2,533,568` reachable outdoor sq units) to **`3680×2420` (`7,061,760`, `2.79×`)** via `node tests/area.mjs` (total `10,886,272`; all 4 other regions identical).
- Added 14 new usable buildings (`24` total) across East Sunmeadow/Mill (`Windmill`, `Greenhouse`, `Granary`, `East Tavern`, `Carpenter Shop`), SE Artisan Ward (`Lantern Guild`, `Bookbindery`, `Orchard Villa`, `Cliffside Chapel`, `South Gatehouse`), and SW Riverbend (`Tea House`, `River Cottage`, `Botanist Lodge`, `Guard Post`), 2 bridges (`6` total), 3rd south waterfall, 4 stalls (`13` total), 2 fountains (`5` total), 6 discoveries (`14` total), 5 supply crates (`16` total), and 16 NPCs (`38` total); cleared obstructing props and relocated outer cliff ridges outside `3680×2420`.
- Scaled houses and trees taller relative to NICRIS with unique 2D/2.5D/3D voxel silhouettes (`Windmill` sails, `Greenhouse` glass, `East Tavern` balcony/mug sign, `Cliffside Chapel` belfry/bell, `South Gatehouse` twin battlements, awnings); preserved matte lighting and Minecraft-like voxel aesthetic.
- Detailed existing cast (`Lina`, `Bram`, `Tala`, `Nera`, `Ivara`, `Rook`, `Porter`, `Ranger`, `Scholar`, `Florist`), added 6 new NPC roles (`Miller`, `Gardener`, `Innkeeper`, `Carpenter`, `Guard`, `Artisan`) with EN/HI greetings and 20-character portrait/sprite roster (`qa-output/aven-expand-20261230/roster/character-roster.png`). Iris stays NICRIS's AI wrist companion.
- Added `128`-unit spatial hash in `src/world.ts`, `512×512` `ChunkMesh` + fog/dot culling in `src/mesh3d.ts`/`src/render3d.ts`, and `512×512` `getGroundTiles` slicing in `src/render.ts`.
- Verified on `dist/assets/index-Dh_c6tCQ.js` (Chrome `159.0.8154.113`, `http://127.0.0.1:46151/`, `qa-output/aven-expand-20261230/`, zero browser errors): `build` (`2.27 s`, `389.80 kB`), `test` (`52/52`, `17.45 s`), `area.mjs` (`7,061,760` Aven), `aven_expand_shots` (`6/6` before + `13/13` after; `estate 59.2/60.0/60.0`, `market 59.5/60.0/59.8`, `windmill-3d 60.1`, `south-bridge-3d 59.9`, `gatehouse-3d 59.3`; transient `residential-3d 35.5` avg / `p50 17.0 ms`), `aven_roster.mjs`, `polish.mjs probe` retry (`60.0 / 60.1 / 60.0` FPS, pointer kill, zoom/wall/rear, all 3 mid-swing switches, live parry in 3 views; initial attempt timed out under host load), `retro3d.mjs` (`60` FPS), `aven.mjs` (`12/12`, bridge `61` FPS), `test:camera`, `test:recovery`, `test:features`, `test:media` (`116 / 134 / 3011 ms`), `test:story` (`43/43` stages, `114/114` lines, `0` deaths, **`59` mean FPS**, score `37,955`, `~8m16s` game clock).
- **Stopped for creator playtest.** Pass 2 (character-specific animations), Pass 3 (cinematic combat impact frames / reduced motion), Pass 4 (voiceover / SFX / boss cutscenes), and remaining world expansion (Neris/Thalos/Veyra, 20 enemies, jobs, living-world systems) remain deferred.

## Voxel polish continuation & unified verification · Antigravity (Gemini)

Started from preserved Codex voxel baseline `development/codex-voxel-polish-20261230` (`1338086`); committed uncommitted Codex `tests/polish.mjs` onto `checkpoint/codex-voxel-uncommitted-20261230` (`b6565b5`, tag `codex-voxel-uncommitted-20261230`, patch `qa-output/OG-Codex-Voxel-Uncommitted-20261230.patch`). Preserved all Astra captures/logs under `qa-output/voxel-20261230/`. Mixed-tool ancestry; non-ChatGPT competition eligibility remains unconfirmed. No push, deploy, purchase, or submission.

- Audited Astra's voxel/material/camera/combatMotion pass without redoing it.
- Fixed two visual polish defects in `src/render3d.ts`: tightened `uOccludeFade` to `f>0.0&&f<1.0&&front>0.0` (removing the phantom window cutout behind NICRIS in `probe/rear.png` while preserving foreground clearance in `probe/wall.png`) and added camera-perpendicular `fallYaw` for `down>0` knockdown/rise silhouettes in `emitHero` and `emitEnemy` (confirmed visually in `retro3d-recovery-sheet.png`).
- Hardened `src/cinema.ts` (clear stale timer on re-entry, hide `#cinema` before `v.load()`) and excluded `'clip'` from background `render.play(...)` in `src/main.ts`.
- Repaired test races without weakening assertions: `tests/polish.mjs` (`probe` swing wait, all 3 mid-swing view switches, live parry checks across all 3 views, `OG_POLISH_OUT`/`OG_POLISH_BEFORE`), `tests/features.mjs` (Market Hall door vs Tala overlap + 4 misplaced `{timeout}` args), and `tests/recovery.mjs` (discovery pickup frame wait).
- Unified verification on `dist/assets/index-CpW4Dnki.js` (Chrome `159.0.8154.113`, preview `http://127.0.0.1:46151/`, `qa-output/antigravity-voxel-20261230/`, zero browser errors): `build` (`2.47 s`, `367.39 kB`), `test` (`51/51`, `40.04 s`), `area.mjs` (`6,358,080`), `polish.mjs probe` (`55.7 / 59.9 / 60.0` FPS, pointer kill, zoom/wall/rear, all 3 mid-swing switches, live parry in 3 views), `polish.mjs after` (`10/10`), `ONLY=retro3d polish.mjs motion` (`drill` w/ parry & 0 deaths + `recovery`), `retro3d.mjs` (`59` FPS opening), `test:media` (`533 / 595 / 3359 ms`), `aven.mjs` (`12/12`, bridge FPS `60`), `test:features`, `test:recovery`, `test:camera`, `test:story` (`43/43` stages, `114/114` lines, `0` deaths, `52` mean FPS under external host load, score `35,785`).
- Ready for DeepSeek handoff (see [HANDOFF.md](HANDOFF.md)): expand reachable outdoor area `6,358,080 → 35,000,000` (`~5.50×`), distinctive 4 worlds, 20 enemy types, meaningful optional exploration; preserve customization, audio, voice/video, spaceship backlog, and all 3 switchable renderers.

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
| `development/gemini-3d-20261229` (`gemini-retro3d-v1-20261229`) | `0f02eaf` | **Gemini (Antigravity)** continuing `b6e012b` | Retro pixel-textured 3D rear third-person mode on shared contract |
| `development/codex-voxel-polish-20261230` | `1338086` | **Codex / Astra** continuing `0f02eaf` | Voxel materials, 256×256 textures, rear camera, biome meshes, shared `combatMotion` |
| `checkpoint/codex-voxel-uncommitted-20261230` (`codex-voxel-uncommitted-20261230`) | `b6565b5` | Codex (uncommitted `tests/polish.mjs` preserved) | Preserved uncommitted `tests/polish.mjs` + patch backup before Antigravity continuation |
| `development/antigravity-voxel-20261230` (`antigravity-voxel-verified-20261230`) | `2d19de7` | **Antigravity (Gemini)** continuing `b6565b5` | Window cutout & 3D knockdown fixes, cinema/clip hardening, test race fixes, unified verification, DeepSeek handoff |
| `development/antigravity-aven-expand-20261230` (`antigravity-aven-expand-20261230`) | `b1eb72d` | **Antigravity (Gemini)** continuing `2d19de7` | Aven-only expansion (`2.79×`), taller houses/trees, prop clearance, 3D chunking & spatial hash, 20-char cast & EN/HI greetings |
| `development/antigravity-pass2-20261230` (`antigravity-pass2-20261230`) | `eb2719b` | **Antigravity (Gemini)** continuing `b1eb72d` | Pass 2: 20-char identity across 2D/2.5D/3D, `anim.ts` hero/NPC/boss animations, spoiler-free minimap, optional 3D auto-follow |
| `development/antigravity-pass3-20261230` (`antigravity-pass3-20261230`) | current HEAD | **Antigravity (Gemini)** continuing `eb2719b` | Pass 3: coherent Warden/Sentinel Phase 3, opt-in legacy Fracture, anti-strobe comic impact frames (`#fx-overlay`) |

## Previous milestone coverage at 4c94ab8

| Area | Implemented & Verified | Pending / Blocked |
|---|---|---|
| Lighting & Atmosphere | Matte daylight (`lampAlpha: 0`, `rayAlpha: 0`), soft evening/night ground lamp pools *under* actors, halved baked glows across all 5 locales, subtle trail | Creator visual review |
| Characters & Locomotion | NICRIS silhouette & transitions intact, refined Lina braid & balanced 3/4 eyes, gentler squash/sway, crisp wrist prism glint, verified `12a..12e` walk/diag/stop/turn strip | Creator sprite sheets |
| Interiors & Local Interactions | Fixed side-table/shelf clearance across all 7 Aven rooms (`0` clipping), 4 once-only indoor inspections (`estate-seal`, `bakery-ledger`, `market-board`, `courier-board`) with SFX, markers, contextual replies, anti-farm guard & Mission Log `(X/4)` | Human blind pacing measurement |
| Audio & Media Readiness | Verified `assets/` has zero supplied media yet; 5 music cues, EN/HI voice ducking, and stabilized `test:media` fallback all intact | Creator voice, music, sprites, `C01`–`C12`/`NB_*` clips |
| QA Suite | `build` (`2.60 s`), `35/35` unit, `polish_shots` (`12/12` before+after, `58–70 fps`), `camera`, `features`, `fracture` (`fps~48`), `recovery`, `media` (back-to-back pass), indoor inspect reload check, `story` (`43` stages, `114/114` lines, `55 fps`, `0` deaths, `~8m33s` automated game clock) | Creator review & human playtest |

See [HANDOFF.md](HANDOFF.md) for full results, screenshot paths, and future backlog notes.
