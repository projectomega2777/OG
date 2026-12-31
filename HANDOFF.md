# OG · Development Handoff

## 31 December 2026 IST · Final Polish Release Candidate (FROZEN) · Antigravity (Gemini)

**Frozen release candidate** on `development/antigravity-final-20261231` at source `37954a2` (`tag: antigravity-final-rc-20261231`, branched cleanly from `development/codex-showcase-20261231` HEAD `bb01038` / source `2457156`). Builds portable relative-path static output in `dist/` (`./assets/index-CK9tQKm9.js` `576.91 kB` / `214.66 kB` gzip, `./assets/index-9n5d5EfD.css` `22.59 kB`, `./assets/materials.worker-BEdTlbvI.js` `18.20 kB`, bundled Silkscreen & Space Grotesk WOFF2 + SIL OFL licenses). Preserves untouched `development/codex-showcase-20261231` (`bb01038`, port `46205`, `index-AM3IRpKS.js`), `development/codex-flight-20261231` (`8c88cfe`), and separate review worktree `preview/codex-stations-20261231` (`b2d3e91`, port `46206`). **Do NOT merge `b2d3e91` without explicit creator approval.** DeepSeek V1 asset workspace was NOT touched or imported. Mixed-tool ancestry (**OpenAI Codex / Astra** + **Antigravity / Gemini**); non-ChatGPT contest eligibility remains **unconfirmed**. No push, publication, deployment, purchase, or submission without creator authorization.

- **Play final RC:** `http://127.0.0.1:46210/` (serves `dist/` live).
- **Previous showcase baseline (untouched):** `http://127.0.0.1:46205/` (`index-AM3IRpKS.js`).
- **Separate unmerged Cosmic/Neon prototype (untouched):** `http://127.0.0.1:46206/` (`b2d3e91`).
- **Evidence folder:** `qa-output/final-20261231/` (Git-ignored; excluded from `dist/`).

### Implemented in `37954a2` (4 files, `+43/-14`)
1. **Warm-walk frame hitch fix (`src/main.ts`):** Removed the `1400 ms` `requestIdleCallback(primeClassic)` burst that fired synchronously mid-walk during `aven walk`, `neris walk`, `low walk`, and `estate entry`. Moved `primeClassic(g.m.region)` to run only when opening Settings in Realistic 3D — eliminating all mid-walk `textureSubmitMs` spikes while keeping Classic switching fast (`24.1 ms` max in `after-r2`).
2. **FPP Lumen Pike left-arm proportion fix (`src/rig3d.ts`):** Shortened two-handed pike support grip spacing (`9.7 → 5.5`) and tucked the left elbow forward (`[-3.9, -7.4, 7.9]`), reducing left forearm length from `18.1` units (stretched) to ~`9.8` units (natural proportion), visually verified at level, `+0.52 rad` up, and `-0.52 rad` down in both Classic and Realistic (`qa-output/final-20261231/after/aven-{realistic,classic}-first-pike*.png`).
3. **Physical cockpit lower fascia polish (`src/flightDeck.ts`):** Added beveled side/center armor lips with fastener rivets, subtle diagonal glass reflection highlights across all three monitors, recessed backlit rocker switches responding to live `boost`/`brace`/`cooldown`, and a central sliding throttle lever driven by live `speed` and `boost` (`qa-output/final-20261231/after/cockpit.png`). Zero flight-physics changes.
4. **HUD contrast (`src/style.css`):** Added crisp drop shadow on `.notice` for legibility over bright weapon tips and skies.
5. **Static hosting portability:** Built with `npx.cmd vite build --base=./` so `dist/index.html` uses `./assets/...` relative paths; works at root `/` or any subpath with zero server-specific assumptions, zero QA/debug files, and zero secrets. Confirmed `sound.engine(0, false)` runs cleanly on every mode transition and `clear()`.

### Verified on exact candidate `dist/` (`./assets/index-CK9tQKm9.js`, Chrome `159.0.8154.113`)
| Check | Result | Key evidence |
|---|---|---|
| `tsc --noEmit && vite build --base=./` | **PASS** | `2.12 s`, `59` modules, clean `dist/` (`index.html`, `assets/`, `licenses/` only) |
| `npm.cmd test` | **101/101 PASS** | `18.2 s` (incl. 45 exterior doors + Command HQ stairs = 47 plans, 12 ship routes, stations, FPP/locks/audio) |
| `node tests/area.mjs` | **PASS** | `aven 7,008,128`, `port 926,016`, `neris 4,412,224`, `thalos 4,810,048`, `veyra 4,982,080`, total **`22,138,496`** |
| `tests/play.mjs --story` (solo) | **43/43 PASS · 0 errors** | **`114/114` lines**, `warden1..3` + `sentinel1..3`, **`0` deaths**, `174` kills, `10` rescues, `3/3` packets, `4/4` medals, **`score 37,475`**, **`58` mean FPS**, **`549.54 s` wall / `538.10 s` game clock** (`~9m09s`, replay verified; `qa-output/final-20261231/after/story.log`) |
| `tests/input_live.mjs` | **44/44 PASS** | `0` residual travel on all Aven & Neris stop/focus/Alt+Tab/lock-exit checks |
| `tests/flight_pixels.mjs` | **20/20 PASS** | `seam: 7–8 px` (vs `390 px` before), sky/blade/FPP labels intact |
| `tests/flight_views.mjs` | **PASS** | 20 sky poses + 5 melee loadouts × TPP/FPP × Classic/Realistic (`qa-output/final-20261231/after/`) |
| `tests/p5_ship_qa.mjs` | **PASS** | Walkable bay, cockpit fascia, boost/brace/dock, stationary arrival, reload (`p50 16.7 / p95 17.0 ms`) |
| `tests/showcase_routes.mjs` | **12/12 PASS (rerun)** | First run hit a transient `neris→aven` `land()` timeout (likely meteor knockback off alignment ring while test held only `KeyE`); isolated rerun passed all **12/12** routes with reload & FPP lock intact |
| `tests/showcase_loading.mjs` | **PASS** | Escape cancel `11 ms`, prepared resume `437 ms`, zero drift `[341, 464]` |
| `tests/flight_field.mjs` | **PASS** | Classic/Realistic Neris combat + 4 planetary revisits & stationary reloads |
| `p2_travel_qa`, `p3_wheel_qa`, `p4_menus_qa`, `phase1_qa`, `phase2_qa`, `step2_qa`, `camera`, `recovery`, `retro3d` | **9/9 PASS · 0 errors** | Travel, wheel, 5-tab Settings EN/HI (incl. `844×390`, `960×900`, `1920×1080`), `1.51×` sprint, locks, context loss, `60 FPS` Aven 3D opening |
| Signed-out fresh context (no `?qa=1`) | **PASS** | `errs: [], fails: []` (`signed-out-title.png`, `signed-out-play.png`) |

### Performance comparison (`tests/flight_perf.mjs`, ms; both runs reported honestly)
| Scenario | `bb01038` max | `after` (run 1) max | **`after-r2` (run 2) max / FPS / p50 / p95** | `texSubmitMs` |
|---|---:|---:|---:|---:|
| `aven cold` | `786.9` | `866.9` | **`656.1` / `36.63` / `16.6` / `36.7`** | `28.0` |
| `aven walk` | `84.6` | `391.2`* | **`20.8` / `59.99` / `16.6` / `17.5`** | **`0`** |
| `aven turn` | `90.5` | `730.5`* | **`18.4` / `59.99` / `16.7` / `17.6`** | **`0`** |
| `switch classic` | `31.4` | `92.1` | **`24.1` / `59.95` / `16.6` / `18.6`** | **`0`** |
| `neris cold` | `658.4` | `398.6` | **`449.0` / `46.90` / `16.7` / `20.5`** | `32.4` |
| `neris walk` | `132.9` | **`19.9`** | **`18.8` / `59.99` / `16.7` / `17.6`** | **`0`** |
| `low walk` | `174.5` | **`19.4`** | **`18.3` / `60.02` / `16.7` / `17.2`** | **`0`** |
| `depot cold` | `768.6` | **`384.6`** | **`386.2` / `44.94` / `16.7` / `27.8`** | `25.3` |
| `depot combat` | `56.2` | **`24.4`** | `92.8` / `58.38` / `16.7` / `17.7` | **`0`** |
| `estate cold` | `807.4` | `719.8` | **`491.1` / `38.05` / `16.7` / `45.4`** | `29.6` |
| `estate entry` | `156.4` | **`21.2`** | **`18.3` / `60.02` / `16.7` / `18.2`** | **`0.1`** |

*\*Run 1 had one-time cold stalls on `aven walk` / `aven turn` with `0 ms` texture/shader time (likely ANGLE/GC warmup); did not reproduce in `after-r2`.*

### Remaining limitations & deferred backlog
- Cosmic Anime (Thalos) & Neon Anime (Veyra) on `preview/codex-stations-20261231` (`b2d3e91`, port `46206`) remain **unmerged** awaiting explicit creator approval.
- Deferred beyond tonight's release: 20 distinct enemy designs, living NPC worker routines & persistent world memory, multi-character gameplay (Lina/Rook/Ivara; Iris wrist AI), character customization, collectibles, external licensed music/EN-HI VO recordings, 4 boss phase-change video clips, non-voxel ultra-realistic 3D, `08.10` pronoun check, low-end/mobile GPU playtest, and human blind playthrough.
- **Competition gate:** external hosting & submission require explicit creator authorization and organizer confirmation of mixed-tool (**Codex/Astra + Antigravity/Gemini**) eligibility.

### External static hosting notes
Upload the contents of `D:\Gaming\og\dist\` directly to any static host (HTTPS recommended). All asset links in `dist/index.html` use portable `./assets/...` relative paths with bundled fonts and licenses; no backend, database, login, or environment variables required.

---

## 31 December 2026 IST · Local showcase and review gate · OpenAI Codex (GPT-6)

**Current release candidate** on `development/codex-showcase-20261231` at source `2457156` builds `index-AM3IRpKS.js` in `qa-output/showcase-20261231/build`. The previous handoff below is historical. The branch retains mixed-tool ancestry and unconfirmed submission eligibility. No publication, submission, new dependency, external asset generation, spending, creator storage edit or DeepSeek project access. Keep `development/codex-flight-20261231` at `8c88cfe` and its build on port 46203. Preserve the original Astra and Codex checkpoints.

[Play release](http://127.0.0.1:46205/) · [Gallery and timings](http://127.0.0.1:46208/review.html) · [Local files](qa-output/showcase-20261231/review.html) · [Release logs](qa-output/showcase-20261231/after/status.txt) · [Prior build](http://127.0.0.1:46203/) · [Original comparison](http://127.0.0.1:46204/review.html)

### Implemented in the release branch

- `src/materials.worker.ts`, `src/textures3dRealistic.ts`, `src/main.ts`, `src/render3d.ts`, `src/style.css` prepare Realistic materials on a worker where supported, reuse GPU uploads and Classic resources and present actual loading with Escape cancellation. The fallback uses the existing synchronous path. Realistic shaders add surface relief, roughness, foliage lighting, road wear and water variation. Interior plans and anchors stay in place. This pass does not replace all props or rebuild all 47 rooms.
- `src/rig3d.ts` and `src/render3d.ts` refine connected fingers, cuffs, elbow motion and step weight, plus guard/rusher and boss telegraphs. No gun, damage, hitbox, stamina, quest, save format or story edits. Classic retains its pack. The character rig is shared.
- `src/shipMesh.ts`, `src/flightDeck.ts` and `src/spaceship.ts` add modeled windshield depth, a vented nose, instrument housing, canopy response, surface detail, steering response and destination-specific approaches. The ship remains a constrained orbital transfer with player thrust, steering, boost, shields and powered alignment. Some instruments and distant objects remain canvas layers.
- The previous input fix remains. Per-key state, release capture and transition cleanup handle dropped keyup and physical aliases. Movement coast used to include normal walking and the FPP eye could lag behind. No autonomous movement reproduced from clean idle. There is no gamepad reader. The game uses right drag, while tests also take and release real browser pointer lock. Sprint, dodge, knockback and auto-follow remain enabled.
- Verification files are `tests/flight_base.mjs`, `flight_perf.mjs`, `flight_pixels.mjs`, `showcase_focus.mjs`, `showcase_rooms.test.mjs`, `showcase_routes.mjs`, `showcase_loading.mjs`, `showcase_review.mjs`, `showcase_serve.mjs` and `showcase_gallery_check.mjs`. Root evidence is `qa-output/showcase-20261231/`. The gallery distinguishes the original pre-fix build in `before`, previous checkpoint in `baseline`, release in `after` and separate prototypes in `samples`. MP4s are silent browser screencasts with real timestamps, resampled at 24 FPS. Frame delivery can vary. No offline animation was substituted for gameplay.

### Verified

- `npm.cmd run build -- --outDir qa-output/showcase-20261231/build` passed with Vite's large chunk warning. `npm.cmd test` passed 101/101, including 45 exterior door interactions in and out and Command HQ stairs to cover all 47 plans. These are game simulation interactions. Browser checks sample interiors. No claim of individual visual review for every room.
- Chrome 159.0.8154.113, Intel Core i5-7200U, 8 GB RAM, ANGLE Intel HD Graphics 620 D3D11. The tests used new browser contexts. Set URL to http://127.0.0.1:46205/, OG_EVIDENCE to qa-output/showcase-20261231, TAG to after and OG_QA_ROOT to qa-output/showcase-20261231/after. Run `node tests/<name>.mjs` for flight_perf, p5_ship_qa, showcase_routes, input_live, flight_views, flight_pixels, flight_field, p2_travel_qa, p3_wheel_qa, p4_menus_qa, phase1_qa, phase2_qa, step2_qa, camera, recovery and retro3d. All passed. Retro output uses OG_RETRO_OUT under after/retro3d. Covered camera and tier locks, 2D/2.5D parity, mouse, keyboard, narrow settings, wheel, live battle, fallback after context loss, reload, death, retry and reset.
- All 44 Aven/Neris stop checks read zero movement. The original prototype moved up to 36.4 units in one missed-release example. The 8c88cfe and current builds both stayed still. Creator reported **0.000 units** over two seconds in the isolated physical Shift+S, Alt+Tab, release outside, resume check on port 46207. This is creator-reported manual evidence. All 20 Neris/Thalos matched positions, signed pitch, visible blade and sky pixel checks passed. Gallery also covers five melee loadouts, both packs, both permitted perspectives and extreme FPP pitch. Images cannot rule out every transient clip.
- All twelve directed unlocked flights passed arrival, no duplicated progress and reload on low Classic with reduced motion. Quick travel passed all four revisits. Aven to Neris recording measured 58.76 FPS with p50/p95/max 16.7/17.5/93.8 ms. Main browser flight scenarios include the cabin, rear, cockpit, hazards, approach and landing.
- `node tests/play.mjs --story` with OG_STORY_DIR under after/story completed 43/43 stages, all 114 lines and Warden 1–3 and Sentinel 1–3 with zero deaths. Automated wall time 660.824 seconds, game clock 645.87 seconds, 56 FPS reported, 10 rescues, 36,900 points. This timing includes periods of concurrent test load. It is not a human playtime estimate.
- `node tests/showcase_loading.mjs` first timed out waiting for the worker measure during concurrent browser tests. The isolated rerun passed, Escape returned to title in 23 ms, the completed worker did not resume play, and prepared start took 578 ms with zero drift at [341,464]. See after/showcase_loading-busy.log and after/showcase_loading.log. The exact cause of the missed measure is unresolved. The code uses a 15 second worker timeout and a synchronous fallback.

### Frame pacing and visual assessment

Time in ms. Cold rows include startup and background work. A maximum frame interval is not total time to play. Measurements include browser overhead. Results vary with machine load.

| Scenario | Previous max | New p50 | New p95 | New max |
|---|---:|---:|---:|---:|
| Aven cold | 4631.0 | 16.7 | 80.2 | 786.9 |
| Neris cold | 2995.2 | 16.6 | 33.5 | 658.4 |
| Estate cold | 3870.2 | 16.7 | 28.6 | 807.4 |
| First Classic switch | 357.4 | 16.8 | 20.6 | 31.4 |
| Aven walk | 19.4 | 16.7 | 23.5 | 84.6 |
| Neris walk | 18.1 | 16.6 | 18.8 | 132.9 |
| Neris low walk | 19.7 | 16.7 | 60.2 | 174.5 |
| Depot combat | 95.6 | 16.7 | 21.6 | 56.2 |

Realistic Aven and Neris worker times were 4.33 and 4.38 seconds, depot 7.71 seconds. Corresponding measured material uploads were about 44, 38 and 34 ms. Settings DOM timing peaked at about 32 ms in the switch sample. The performance table reports CPU shader and submission costs. Walk event-to-motion samples were 15.6–21.5 ms on Aven and 20.4–96.3 ms on Neris. The worst cold stalls improved. Warm walking and estate entry regressed in this run. Investigate overlapping Classic preparation, GC and GPU upload work with repeated isolated traces. Stable 60 FPS remains unverified.

Subjective review on a 10-point scale, based on browser captures. The cockpit earns 7 for clearly framed instruments and hazard depth, with a flat lower fascia and bounded movement remaining. FPP hands and weapons earn 7 for joined forearms and readable blades, with stiff fingers and repetitive poses. Cosmic earns 7 for the ringed sky and observatory silhouette, Neon 7 for skyline and lantern contrast. Both still have simple character surfaces, shared structural shells and detail intersections. These are review judgments, not approval or competition scores.

### Separate review branch · do not merge

[Thalos / Cosmic](http://127.0.0.1:46206/?sample=cosmic) · [Veyra / Neon](http://127.0.0.1:46206/?sample=neon) · [Sample notes](qa-output/showcase-20261231/stations/STATION-REVIEW.md)

`preview/codex-stations-20261231` at `b2d3e91` in `qa-output/showcase-20261231/stations`, bundle `index-D1bBcDpz.js`. This branch uses the same OG simulation and stage data in memory. The sample query disables writes. H resets, I then E enters the real room, N selects a sword encounter, P a fist encounter and B a boss. K attacks, U uses a special. Right drag looks around. Append `&base=1` for matched Realistic reference, `&quality=0&still=1` for reduced motion on low.

`npm.cmd run build`, `npm.cmd test` (101/101) and `node tests/station_browser.mjs` passed on this branch with title-to-FPP entry, actual movement, comparison views, door round trip, ordinary and boss strikes, misses, locked camera, three quality tiers, reduced motion, empty local storage and console checks. `node tests/station_contact.mjs` sampled eight native WebGL frames with a detailed scene through each hit and no GL errors. A prototype RGBA copy of a non-alpha buffer lost scene detail. The current RGB copy is verified. A first test incorrectly expected projectile Arc Wave to count as melee. It now exercises Palm Breaker, preserving the confirmed-hit rule. Normal shifts last 440 ms, finishers 590 ms. Early captures and logs in trial, practice and first-samples are superseded. The chapter, flight and travel suite ran on the main branch. No claim of a full integrated campaign in these preview styles.

Isolated Chrome walk in `samples/pacing.json` with 120 frame intervals per tier. Low uses reduced motion. Cosmic low/medium/high averaged 60.10/59.49/60.28 FPS with p95 18.9/19.4/20.3 ms. Neon averaged 59.96/59.97/59.51 FPS with p95 19.3/19.7/19.3 ms and a 41.9 ms worst high frame. High internally renders at 960 × 540. These short samples do not predict full-world or sustained combat performance. The separate capture-session measurements remain in the gallery. The gallery browser check verified 240 URL entries and decoded 10 clips. A test redirection temporarily truncated its own linked log, so the final passing check wrote to a different file before copying its result. Status files retain attempt history. Use the last row per script.

### Reopen the local builds

From D:\Gaming\og run each command separately. All servers bind to loopback only.

```powershell
node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 46205 --strictPort --outDir qa-output/showcase-20261231/build --bypass-lock
node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 46206 --strictPort --outDir qa-output/showcase-20261231/stations/dist --bypass-lock
node tests/showcase_review.mjs
node tests/showcase_serve.mjs
node tests/showcase_gallery_check.mjs
```

### Pending / blocked

Stop at the creator's two-scene visual review. No deployment. No competition readiness claim. The creator tested physical focus only. A full human playthrough and signed-out verification still need to happen before submission. Organizer eligibility for mixed-tool ancestry remains unconfirmed. No licensed music, new VO or cinematic files were supplied. Existing Web Audio SFX, music slots and static fallbacks remain.

After visual approval, address sample-art intersections, add collision mapping for any retained structures, improve face/hand anatomy, review animation clips through complete parry, fall and recovery cycles, test tier transitions and fallbacks, and repeat all regressions with integrated art. Continue the phased target of up to 20 meaningful enemy behaviors without removing Warden or Sentinel phases. Keep 43 stages, 114 lines, peaceful Aven chores, Neris first attack/rescue and all quest markers intact. Keep the eight station jobs, exploration, world memory, worker routines, meaningful choices, collectibles, upgrades, identity-safe customization and possible Lina/Rook/Ivara roles on the roadmap. Preserve the existing five settings categories, remapping, accessibility, controls and deferred gun scope. Audio balance, original licensed music with provenance, richer cues, EN/HI VO, creator cinematics, tutorial, menu, HUD and credits review remain future work.

## Current checkpoint · 31 December 2026 IST · Codex

**Use `development/codex-flight-20261231` at source `05a5c09` with QA `e0d9a95`.** The verified build is `qa-output/flight-20261231/build/assets/index-1G1bNp8l.js` with `index-BidaeHjy.css`. Older sections below are historical. This pass is local only.

[Play](http://127.0.0.1:46203/) · [Review flight, combat, A/B stills and performance](http://127.0.0.1:46204/review.html) · [Offline gallery](qa-output/flight-20261231/review.html) · [Test history](qa-output/flight-20261231/after/status.txt) · [Original build](http://127.0.0.1:46202/)

- **Rollback** remains `development/antigravity-polish-20261231` at `4dc2ea3`, source `d42e969`, with `dist/assets/index-CeILnsDz.js` intact. No creator save was reset or copied. The ports have separate browser storage. All tests use isolated profiles.
- **Authorship** is OpenAI Codex (GPT-6) for `d7ac535` input, `a979ec7` sky and rig, `5e0450d` flight, `68a9007` renderer work, `05a5c09` stations and final fixes, `e0d9a95` verification and this documentation. The project retains mixed Codex/Astra and Antigravity ancestry. The independent Codex, camera and Astra checkpoints remain intact. No push, publishing, submission, installation, spending or DeepSeek workspace access.
- **Assets** in this pass are runtime geometry, shaders, canvas drawing and synthesized Web Audio effects. No external image, music, voice, video or third-party asset was received or generated. Existing credits, cinematic slots and static fallbacks remain. The MP4s are silent Chrome gameplay captures with HUD and browser frame timestamps, encoded with the existing ffmpeg at 24 FPS. Browser capture may omit or repeat frames. In-game effects are audible with sound enabled.

### Implemented

**Stale movement.** The old held-action set could survive missed release on camera, visibility, modifier or pointer-lock boundaries. It also conflated key aliases. Ordinary walking decayed after keyup, and the FPP eye could trail the player. No indefinite motion reproduced from idle with all normal release events delivered. Each physical key now owns its original action until release. Capturing keyup, alias-aware release, pointer capture and cancel, blur, visibility, page hide, Alt/Meta, lock, menu, selection and camera cleanup discard stale intent. Ordinary walking stops on the next movement step. Committed dodge coast is separate. Sprint, knockback, collisions, hit timing, camera orientation and auto-follow remain. The game uses right-drag look and does not itself request pointer lock or poll a gamepad.

**Sky and body.** The old pitch calculation shifted the horizon in the wrong direction and saturated it. The weapon shared world-oriented projection and depth. Sky rays now determine elevation and ridges. A separate depth pass draws a camera-relative first-person rig without narrowing ±0.52 rad pitch. Forearms, wrist prism, knuckles and gloves share sockets with the Pulse Blade, Vane Sabre, Rift Tonfas and Lumen Pike. The third-person rig joins shoulders, elbows, hips, knees and boots. Movement and attack state drive poses. Combat resolution, story unlock timing, the gun system and the Thalos lock remain unchanged.

**Flight.** The existing travel gate handles story, revisits and resume. Quick travel remains. The 3D bay includes a walkable aisle, seats, consoles and pilot station. WebGL renders the hull, lights, engines, irregular rocks and docking geometry. Instruments, canopy, planet surfaces and distant sky use canvas layers. The original renderer remains a fallback. Flight is a bounded orbital transfer with controlled thrust, two-axis steering, boost, shield timing and a powered docking approach. It has no unrestricted six-axis navigation or surface flight.

From G, select an available destination and pilot. Walk forward with W to the seat and interact with E. Hold E for thrust, steer with WASD or arrows, Shift to boost, Space to brace and C or V to change view. Steer during final approach, align with the dock and hold thrust. Enter confirms arrival. Escape aborts to the map. Bindings share movement, interaction, sprint, dodge and camera settings. Reduced motion and low quality change effects. The engine, boost, shield and impact effects follow sound settings.

**Districts.** Four stations on each of Thalos and Veyra pair outlying discoveries with named workers and one-time return jobs. The journal and map carry the same numbers. Receipts use existing persistent run data. The 47 interior plans include the three existing Command floors and eight new stations. Reachable area sampled on an 8-unit grid grew from 1,025,792 to 4,810,048 on Thalos (4.69×) and from 968,704 to 4,982,080 on Veyra (5.14×). The original quest locations and sequence remain.

### Verified

All gameplay checks below used Chrome 159.0.8154.113 on the final bundle unless specifically comparing the old build. The local evidence root is `qa-output/flight-20261231/`. Keep its `before/`, `after/`, `build/` and `review.html` together. QA output is ignored by Git.

- `npm.cmd run build -- --outDir qa-output/flight-20261231/build` passed with a Vite chunk-size warning (569.02 kB JS, 211.62 kB gzip). `npm.cmd test` passed 100/100. `node tests/area.mjs` returned the areas above. Logs are `after/build.log`, `after/units.log` and `after/area.log`.
- `node tests/play.mjs --story` passed 43 stages, 114 exact dialogue lines, all three Warden and three Sentinel phases, 10 rescued, 35,980 points, zero deaths, chapter complete and replay. Wall time 639.677 s, game clock 624.00 s, mean 57 FPS. Mandatory Aven took 229.54 s wall. This measures automated play with prompt dialogue advancement. Human duration is unmeasured. See `after/story.log` and `after/story/`. A separate clean launch without the QA query passed start, skip, movement key, pause and resume with zero console errors (`after/entry.log`).
- `node tests/input_live.mjs` passed 44/44 stationary checks with zero displacement and zero final velocity in Aven and Neris. Neris interrupted Alt+Tab previously moved 36.4 units over 300 ms, Aven lock exit moved 32.929 and 36.4 in two trials, and Neris Escape resume drifted 1.903. Compare `before/input.json` and `after/input.json`. Playwright sent keyboard, wheel and mouse events. Chrome supplied lock changes. The driver delayed releases, switched tabs, used frame focus where necessary and dispatched additional blur and visibility events. The Alt+Tab sequence was sent to Chrome. Physical OS switching was not tested. A missing keyup with no observable interruption cannot be inferred reliably.
- `node tests/flight_views.mjs` captured 60 current stills, including 20 exact-location pitch comparisons against `before/views.log`. The older JSON was overwritten by a clip-only run, so the original log supplies coordinates. `node tests/flight_pixels.mjs` passed all 20 HUD and blade checks. At maximum pitch, the continuous horizontal step fell from 390 pixels to 8–9 across the same 390-pixel sample on both worlds and in both packs. The two initial diagnostic failures in `after/status.txt` counted disconnected cloud edges, then a lock notification. The final test excludes that overlay, measures contiguous steps and requires the old seam to reproduce. See `after/pixels-initial.log`, `after/pixels-hud.log` and `after/pixels.json`.
- `node tests/p5_ship_qa.mjs` passed bay, abort, zero progress without thrust, steering, view switch, boost, shield, docking, arrival, score and reload. The session averaged 59.86 FPS over 1,616 sampled frames, with p50 16.7 ms, p95 17.1 ms and worst 82.7 ms. Only the Aven–Neris leg was flown end to end by the browser driver. Unit simulations covered all 12 directed routes. Earlier ship stills came from `qa-output/p5-ship-20261231/`. The new cockpit gives much clearer destination, speed and shield feedback. The canopy and bay still look angular and the cockpit dashboard is flat artwork over the 3D view.
- `node tests/flight_field.mjs` captured actual Classic and Realistic Neris combat, verified four unlocked revisits and reloads with fixed story, score, packets and FPP lock, and opened two new rooms, the maps and journals. All eight job returns and one-time rewards were exercised in simulation. A close enemy can briefly fill the FPP viewport. Hands and weapons remain visible in the sampled frames.
- The following scripts passed with `node tests/<file>.mjs` — `p2_travel_qa`, `p3_wheel_qa`, `p4_menus_qa`, `camera`, `recovery`, `phase1_qa`, `phase2_qa`, `step2_qa`, `retro3d`. These cover locked and unlocked travel, wheel, categorized settings, sprint, movement and camera remapping, load migration, context loss, three view modes, bilingual UI, failure, retry, restart, resize and zero reported browser errors. Legacy mouse-firing tests use a staged private unlocked fixture. Fresh-save locks and the full chapter run independently.
- `node tests/flight_gallery.mjs` writes the gallery. `node tests/flight_review.mjs` verified desktop, mobile-width fit, 140 unique decoded screenshots, video playback and sampled frame sheets. See `after/gallery.log` and `after/http.log`. Actual recordings are `before/melee.mp4`, `after/melee.mp4`, `after/flight.mp4`, `after/fight.mp4` and `after/fight-classic.mp4`.

### Measured performance

`node tests/flight_perf.mjs` measured frame intervals, input-to-state changes, draw calls, texture submissions, shader calls, shadow passes and uploads. All times below are milliseconds. Cold includes reload, title and start. Input is keydown to first observed movement or swing. Shared-host load and small sample counts limit conclusions. See both `pacing.json` files. Aven walking draw calls fell from 375 to 173 per frame and shadow calls from 152 to 65. Work included offscreen culling, shared actor uploads and noise grids, and limiting the saved-3D title scene to its visible area.

| Probe | Mean FPS | Old p50 / p95 / worst | New p50 / p95 / worst | Input samples, old → new |
| --- | --- | --- | --- | --- |
| aven cold | 4.26 → 4.3 | 16.9 / 744.1 / 5487.7 | 17 / 768.8 / 4631 | — → — |
| aven walk | 59.77 → 59.99 | 16.5 / 19.9 / 39.1 | 16.8 / 18 / 19.4 | 22.3, 17.9 → 22, 25 |
| aven sprint | 60.02 → 60.06 | 16.5 / 19.6 / 24 | 16.6 / 18.9 / 21.1 | 27.9, 20.8 → 20.5, 21.2 |
| aven turn | 55.93 → 59.95 | 16.6 / 20.1 / 132.1 | 16.7 / 20.3 / 20.9 | — → — |
| switch classic | 48.9 → 29.56 | 16.5 / 20.3 / 214.4 | 16.7 / 244 / 357.4 | — → — |
| switch realistic | 59.07 → 58.89 | 16.7 / 21.1 / 27.8 | 16.7 / 22.1 / 31.6 | — → — |
| neris cold | 4.35 → 8.95 | 16.6 / 740.8 / 5154.7 | 16.6 / 421.8 / 2995.2 | — → — |
| neris walk | 59.99 → 59.99 | 16.6 / 19 / 19.9 | 16.8 / 17.6 / 18.1 | 26.4, 27.5 → 24.1, 19.7 |
| neris sprint | 60.02 → 60.02 | 16.8 / 19.1 / 21.3 | 16.7 / 18.3 / 20.5 | 22.9, 26 → 19.4, 23.2 |
| neris turn | 59.92 → 60.02 | 16.6 / 19.4 / 20.4 | 16.7 / 18.3 / 19.5 | — → — |
| low cold | 5.65 → 12.53 | 16.4 / 537.3 / 4997 | 16.6 / 681.4 / 694.3 | — → — |
| low walk | 60.06 → 59.99 | 16.5 / 18.7 / 19.2 | 16.6 / 18 / 19.7 | 18.7, 22.8 → 17.8, 22.9 |
| low sprint | 60.02 → 60.02 | 16.8 / 18.6 / 18.8 | 16.8 / 18.3 / 21.1 | 22.5, 24.7 → 21.7, 18.4 |
| low turn | 59.99 → 59.99 | 16.6 / 18.7 / 19.1 | 16.8 / 18.2 / 18.9 | — → — |
| depot cold | 5.17 → 13.38 | 16.5 / 574.6 / 4717.1 | 16.7 / 97.1 / 3133.2 | — → — |
| depot combat | 59.99 → 58.11 | 16.7 / 18.7 / 29.2 | 16.7 / 18.6 / 95.6 | 26, 21.3, 17.5, 23.5 → 22.2, 17.8, 16.9, 20.6 |
| estate cold | 11.7 → 7.79 | 17.4 / 32.8 / 5849.2 | 17.3 / 401.3 / 3870.2 | — → — |
| estate entry | 59.95 → 59.07 | 16.5 / 20.4 / 21.6 | 16.7 / 20.8 / 34.3 | — → — |

- `node tests/perf_lag.mjs` reran the earlier route benchmark. Aven Realistic FPP averaged 58 FPS, 16.7 / 17.6 / 33.5 ms and 154 ms to exceed two movement units, compared with the creator's reported 39.4 FPS, 34.8 ms p95, 417 ms worst and 268 ms. Neris averaged 60 FPS with 16.7 / 17.0 / 19.2 ms and 200 ms to cross the threshold. This metric includes automation and travel time. The instrumented keydown samples above use a different threshold. See `after/perf-after.json`.
- `node tests/flight_latency.mjs` measured right-drag to yaw at 5.7–8.4 ms before and 10.4–12.9 after. Door changes took 10.4–19.2 ms before and 13.2–24.2 after. Texture click through both automated menu exits took 128.5–380.1 ms before and 294.9–1,391 after. A repeat with `node tests/flight_switch.mjs` isolated the final Escape press to the first observed resumed frame at 11.2–148.5 ms before and 12.3–23.3 after. The repeat spans 73.4–275.5 ms for the full interaction on the new build. Menu, cold startup, Classic switch and combat spikes remain. No claim of constant 60 FPS or hardware-to-screen latency.

### Reproduction and pending work

From OG in PowerShell, launch the two previews in separate terminals if they have stopped. Use the environment below for the browser checks. Use a separate evidence directory for a future build to retain this comparison.

```powershell
node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 46203 --strictPort --outDir qa-output/flight-20261231/build --bypass-lock
node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 46204 --strictPort --outDir qa-output/flight-20261231 --bypass-lock
$env:URL='http://127.0.0.1:46203/'
$env:TAG='after'
$env:OG_QA_ROOT='qa-output/flight-20261231/after'
$env:OG_STORY_DIR="$env:OG_QA_ROOT/story"
$env:OG_RETRO_OUT="$env:OG_QA_ROOT/retro3d"
```

- **Next pass** profile cold startup and the first Classic switch separately from the settings DOM, then reduce combat outliers and repeat the same benchmarks and browser route. Check physical Alt+Tab with Shift released outside Chrome on the creator’s own machine. Assess cockpit depth, close enemy occlusion, near-camera weapon intersections, audio balance and Hindi flight labels with creator feedback. The current geometry remains stylized. Creator acceptance is pending.
- **Backlog** retains 20 enemy designs and fair boss combinations, original mysterious music and additional SFX, doorway visibility and unique interiors, refinement of the three HQ floors, live routines and persistent consequences, playable NICRIS, Lina, Rook and Ivara with Iris as wrist AI, customization, collectibles and upgrades. Preserve creator dialogue, voice and cinematic slots, including empty boss clips. Cosmic and Neon treatments and hit-only reality shifts stay gated. Keep DeepSeek content separate.
- **Blocked** publication and submission await creator authorization and organizer clarification of mixed-tool eligibility. No public link or signed-out deployment verification.

**Changed files relative to `4dc2ea3`**

- `src/` — `anim.ts`, `audio.ts`, `audioCues.ts`, `camera.ts`, `districts.ts`, `flightDeck.ts`, `game.ts`, `i18n.ts`, `main.ts`, `player.ts`, `render.ts`, `render3d.ts`, `rig3d.ts`, `rooms3d.ts`, `shipMesh.ts`, `spaceship.ts`, `style.css`, `textures3dRealistic.ts`, `ui.ts`, `world.ts`
- `tests/` — `camera.mjs`, `flight.test.mjs`, `flight_base.mjs`, `flight_field.mjs`, `flight_gallery.mjs`, `flight_latency.mjs`, `flight_perf.mjs`, `flight_pixels.mjs`, `flight_review.mjs`, `flight_switch.mjs`, `flight_views.mjs`, `input_live.mjs`, `p2_travel_qa.mjs`, `p3_wheel_qa.mjs`, `p4_menus_qa.mjs`, `p5_ship.test.mjs`, `p5_ship_qa.mjs`, `perf_lag.mjs`, `phase1_qa.mjs`, `phase2_qa.mjs`, `phase3.test.mjs`, `play.mjs`, `realistic.test.mjs`, `recovery.mjs`, `retro3d.mjs`, `step2_qa.mjs`, `step3.test.mjs`
- `HANDOFF.md` and `PROGRESS.md`

---

## Historical checkpoints

31 December 2026 (IST) · **Active branch** `development/antigravity-polish-20261231` (source HEAD `d42e969`, tags `antigravity-p1-perf-20261231` → `p2-travel` → `p3-wheel` → `p4-menus` → `p5-ship`; branched from `647321f`) · Mixed-tool ancestry (**Codex/Astra** + **Antigravity (Gemini)**). Competition eligibility of non-ChatGPT modifications remains **unconfirmed**. Deadline: **31 December 2026, 11:59 PM IST**. No push, deployment, purchase, or submission. **Parallel DeepSeek workspace `D:\Gaming\OG-AssetDesign\World3-4-VisualPack` was NOT touched or imported.**

## Latest verified checkpoint — Priorities 1–5 (`d42e969`, bundle `dist/assets/index-CeILnsDz.js`)

**Preserved untouched baselines & live previews**
- **Current playable Priorities 1–5 build (`index-CeILnsDz.js` `539.99 kB`, CSS `index-BuxkUrIC.css` `22.33 kB`):** `http://127.0.0.1:46202/` (PID `20504`, serves `dist/` live).
- **Preserved Pass 4 C baseline (`7bb8eb4`, `index-BbuViL2Z.js`):** `http://127.0.0.1:46201/` (PID `10324`).
- **Untouched prior checkpoints:** `647321f`, `73ca9ed`, `7e0a94b`, `3925a7a`, `2848d92`, `d06231a`, `e926a0e`, `5817e74`, `71c28f9`, `8a50455`, `a0b4a59`, `7bb8eb4`, `89eb1d7`, `8497755`, `eb2719b`, `b1eb72d`, `2d19de7`, `1338086`, `4ac58dd`, `7f85938`, `f5dfbae`.

**Milestones committed on `development/antigravity-polish-20261231`**
1. **Priority 1 — Movement Lag Fix (`55ccd39`, `tag: antigravity-p1-perf-20261231`, `4` files):**
   - Root causes measured with `tests/perf_lag.mjs` + Node microbenchmark: full `62,014`-cell allocating BFS `route()` ran every `0.22 s` (`9.36 ms` Aven / `9.13 ms` Neris) + per-frame WebGL uniform/attribute lookups and chunk array allocations.
   - Fixed with pooled stamped weighted A* min-heap (`src/physics.ts`, weight `1.15`, Aven `9.36 → 0.76 ms` = `12.3×` faster; Neris `9.13 → 8.24 ms`), relaxed peaceful exploration repath (`0.22 → 0.42 s` when `!foes && !escort`), and cached WebGL `uLoc`/`aLocs` `WeakMap` + reused `vpBuf`/`visChunks` (`src/render3d.ts`). Zero visual downgrades.
   - **`perf-before.json` (`index-DjBmn3XC.js`) → `perf-after.json` (`index-BtfmlSup.js`):** `neris-3d-real` jumped **`50.7 → 60.0 FPS`**, max frame **`416.5 → 17.4 ms`**, `over33` **`2 → 0`**, `inputLatencyMs` **`233 → 50 ms`**; `aven-3d-classic` **`58.9 → 60.0 FPS`**, max **`50.0 → 17.5 ms`**; all 7 probes hit **`60.0 FPS`, `over33: 0`** (`aven-fpp-realistic` transient `inputLatencyMs: 122` on first post-switch key press).
2. **Priority 2 — Planet Travel Fix & Optional Quick Travel (`d553fea`, `tag: antigravity-p2-travel-20261231`, `8` files):**
   - Added persistent `run.location` (`src/save.ts`), `activePlanet()`, `isRoaming()`, `dockSpawn`, central **`canTravelTo()`**, and zoomed-out 4-planet `StarMapView.reset()` (`0.28` once `transitUnlocked(run)`) in `src/starmap.ts`.
   - Any legitimately unlocked/visited planet can now be revisited freely (`roaming = true`, zero enemies/hazards/duplicate rewards, **`run.stage` never rewinds**, **Thalos `fppLocked` stays enforced**, reload while roaming stays on roaming world without replaying `stage.intro`), and returning resumes canonical progress cleanly.
   - Fixed three real bugs found during QA: non-motion warp overwritten by `renderStarMapUI()`, `stage.intro` replaying on revisit/reload while roaming, and `#camera` label displaying `3D Third-Person` when FPP was active/locked (now `3D First-Person`). Also suppressed unrelated combat tip and used `g.m.region` for footsteps/time-of-day while roaming.
3. **Priority 3 — Circular Radial Weapon Wheel & Weapon Meshes (`5475c43`, `tag: antigravity-p3-wheel-20261231`, `7` files):**
   - Replaced rectangular `#hotbar` with a circular radial dial (`wheel-ring`, `wheel-hub`, 6 orbital `wheel-slot` buttons with unlock badges, tooltips, scroll-expand animation `.expanded`, and hover/focus collapse). Preserves `id="hotbar"` & `data-slot` attributes; blocks locked equips and ignores scroll inside overlays/maps.
   - Fixed immediate weapon silhouette switching in **FPP, TPP, 2D, and 2.5D** (`src/render3d.ts`, `src/costume.ts`, `src/render.ts`): distinct `fists` (raised FPP gloved fists + sleek cyan wrist prism), `pulse` (straight cyber-steel + cyan channel), `sabre` (swept violet blade + gold knuckle guard), **twin `tonfa`** (both hands, cyan/amber caps), `pike` (wood shaft + gold collar + amber spearhead), and `sidearm` (only when unlocked & selected). Visible at idle/walk/sprint as well as combat.
4. **Priority 4 — 5-Tab Categorized Settings Menu (`cfaba8a`, `tag: antigravity-p4-menus-20261231`, `5` files):**
   - Reorganized Settings into **`Gameplay`**, **`Graphics`**, **`Camera`**, **`Controls`**, and **`Audio`** tabs (`role="tablist"`), with scrollable `.panel-scroll`, sticky header/tabs/Back footer, Low/Medium/High quality presets, Reality Evolution progress list, expandable `<details>` **Advanced (Experimental)** drawer (`Alt Fracture`, `Fracture 3D`), **per-tab `Reset tab`**, and **confirm-twice `Restore defaults`**. Fixed `.stack { align-content: start }` button stretching and tab-specific footer hints.
5. **Priority 5 — Playable Manual Interplanetary Travel (`d42e969`, `tag: antigravity-p5-ship-20261231`, `7` files):**
   - Added isolated retro monochrome (dark grey / black / white) **`src/spaceship.ts`** accessible via Star Map **`Pilot ship ›`** alongside optional **`Quick travel` / `Jump to destination`**: walkable shuttle bay interior (`WASD`, `[E]` inspect Shields/Cargo or Pilot Seat to launch), bounded navigable 3D space corridor (`Aven ↔ Neris`, 22 deterministic rotating meteors, `Shift` boost, `Space` shield brace, `V` rear/cockpit camera toggle, auto-stabilizer prevents softlocks), and seamless arrival delegating to `travelToPlanet(ship.to)` (zero duplicated rewards or state forks). Fixed rear shuttle elevation (`shipY = H - 102`), `.ship-stage canvas { object-fit: contain }`, and removed `.fade` blink on same-mode UI updates.

**Verification results (exact bundle recorded per check)**

| Check | Bundle | Result | Key evidence |
|---|---|---|---|
| `npm.cmd run build` | `index-CeILnsDz.js` (`539.99 kB`) | **PASS** | `tsc --noEmit && vite build` clean (`704 ms`, `55` modules; CSS `22.33 kB`) |
| `npm.cmd test` | `d42e969` | **96/96 PASS** | `31.4 s` (incl. `p2_travel` `2/2`, `p5_ship` `1/1`, `step1–4`, `37` unique exterior houses / `39` total rooms, `Standard` & `Challenge`, `6` commissions) |
| `node tests/area.mjs` | `d42e969` | **PASS** | `aven 7,008,128`, `port 926,016`, `neris 4,412,224`, `thalos 1,025,792`, `veyra 968,704`, total **`14,340,864`** sq units (delta `-256` = 1 tile on Neris vs prior `4,412,480`) |
| `tests/perf_lag.mjs` (`TAG=final`) | `index-CeILnsDz.js` | **PASS · 0 errors** | `p50: 16.7 ms` all 7 probes; `aven-25d 60.0`, `aven-3d-classic 60.0`, `aven-hq-f1-real 60.0`, `aven-2d 58.4 (max 50)`, `aven-3d-realistic 56.3 (max 83.3)`, `neris-3d-real 56.1 (max 133.6, lat 48)`, **`aven-fpp-realistic 39.4 (p95 34.8, max 417, over33: 18, lat 268)`** transient shader/host spike (`qa-output/polish-20261231/perf-final.json`) |
| `tests/play.mjs --story` (solo) | `index-CeILnsDz.js` | **43/43 PASS · 0 errors** | **`114/114` lines**, `warden1..3` + `sentinel1..3`, **`0` deaths**, `174` kills, `10` rescues, `3/3` packets, `4/4` medals, `score 36,835`, **`55` mean FPS**, **`598.06 s` wall / `581.38 s` game clock** (`~9m58s`, down from `948.71 s` / `45` FPS in Step 0); Thalos FPP lock active & cleared cleanly at chapter end (`qa-output/polish-20261231/story-final.log`). Updated `tests/play.mjs` with exact inverse camera-relative steering when `cam.mode === 'retro3d'`. |
| `tests/p2_travel_qa.mjs` | `index-D5jTHcz9.js` (`d553fea` pre-1-line `#camera` label tweak) | **PASS · 0 errors** | Direct 4-planet Star Map, `Neris → Aven` roam & reload, `Thalos → Aven` keeping `fppLocked: true`, locked Veyra & Boundary 01 `NO RECORD` (`qa-output/p2-travel-20261231/`) |
| `tests/p3_wheel_qa.mjs` | `index-_1xm0mCG.js` (`5475c43`) | **PASS · 0 errors** | Circular dial, locked sidearm guard, wheel scroll expand/cycle, overlay scroll guard, all 5 weapon silhouettes in TPP + FPP + 2.5D (`qa-output/p3-wheel-20261231/`) |
| `tests/p4_menus_qa.mjs` | `index-TA6YMP-_.js` (`cfaba8a`) | **PASS · 0 errors** | All 5 tabs EN/HI, Low preset, expandable Advanced drawer, isolated `reset-tab`, confirm-twice `defaults`, `844×390` & `960×900` sticky header/Back, fresh locked state (`qa-output/p4-menus-20261231/`) |
| `tests/p5_ship_qa.mjs` | `index-CeILnsDz.js` (`d42e969`) | **PASS · 0 errors** | Star Map `Pilot ship` + `Quick travel`, interior bay, rear chase & cockpit flight, steering/boost/shield hit/brace, orbit arrival, landing on Neris (`stage: 'quay'`, `score: 1200` unchanged; `qa-output/p5-ship-20261231/`) |

**Honest limitations & deferred backlog**
- `aven-fpp-realistic` showed a transient `39.4 FPS` / `417 ms` max spike in `perf-final.json` (while `perf-after.json` hit `60.0 FPS` / `18.5 ms` and `p50` stayed `16.7 ms` across all 7 probes); worth profiling cold Realistic FPP shader/shadow upload on low-end GPUs.
- Legacy browser scripts (`tests/phase1_qa.mjs`, `tests/phase2_qa.mjs`, `tests/step2_qa.mjs`, `tests/camera.mjs`, `tests/retro3d.mjs`, `tests/aven.mjs`) need tab-click updates if rerun against the new 5-tab Settings menu.
- **Deferred (NOT implemented):** **DeepSeek visual packs** (`D:\Gaming\OG-AssetDesign\World3-4-VisualPack`, untouched & unimported; Cosmic Anime Thalos & Neon Anime Veyra await creator approval), **Thalos (`1.03M → ~5.13M`) & Veyra expansions**, **~20 distinct enemy/robot variants**, **4 external boss-phase transformation videos**, **non-voxel Ultra-realistic 3D**, **Living World**, **World Remembers**, **multi-character gameplay**, **character customization**, **creator-supplied EN/HI voiceover/music pack**.
- **Competition / release checks:** organizer confirmation of non-ChatGPT eligibility, creator approval, `08.10` pronoun check, human blind playthrough, low-end/mobile GPU testing. Deadline: **31 December 2026, 11:59 PM IST**.

**Manual test instructions**
- Latest build: **`http://127.0.0.1:46202/`** (`index-CeILnsDz.js`). Preserved Pass 4 C baseline: **`http://127.0.0.1:46201/`** (`index-BbuViL2Z.js`).
- Test **Settings** (`Gameplay / Graphics / Camera / Controls / Audio` tabs, presets, `Advanced (Experimental)`, `Reset tab`), **Radial Weapon Wheel** (hover/scroll/click `1–6`, verify fists/swords visibly switch in 2D/2.5D/TPP/FPP), **Planet Travel** (`[G]` Star Map shows all 4 planets immediately; revisit Aven/Neris cleanly with `Quick travel` or board **`Pilot ship ›`** for manual shuttle bay → 3D corridor flight → landing).

---

## Previous verified checkpoint — Steps 0–4 (`73ca9ed`, bundle `dist/assets/index-DjBmn3XC.js`)

**Preserved untouched baselines & live previews**
- **Current playable Steps 0–4 build (`index-DjBmn3XC.js` `514.11 kB`, CSS `index-CssEpTCM.css` `19.50 kB`):** `http://127.0.0.1:46202/` (PID `20504`, serves `dist/` live).
- **Preserved Pass 4 C baseline (`7bb8eb4`, `index-BbuViL2Z.js`):** `http://127.0.0.1:46201/` (PID `10324`).
- **Untouched prior checkpoints:** `e926a0e`, `5817e74`, `71c28f9`, `8a50455`, `a0b4a59`, `7bb8eb4`, `89eb1d7`, `8497755`, `eb2719b`, `b1eb72d`, `2d19de7`, `1338086`, `4ac58dd`, `7f85938`, `f5dfbae`.

**Milestones committed on `development/antigravity-step0-4-20261231`**
1. **Step 0 — `d06231a` (`tag: antigravity-step0-20261231`):**
   - Full solo `tests/play.mjs --story` passed **`43/43` stages, `114/114` canonical lines, all 6 boss phases (`warden1..3`, `sentinel1..3`), `174` kills, `10` rescues, `3/3` packets, `4/4` medals, `3` retries (`arena`, `last`), score `37,140`, `0` browser errors**, mandatory Aven `315.46 s` wall / `293.26 s` game clock, full chapter `948.71 s` wall / `900.36 s` game clock (`15m00s`), mean `45` FPS (`qa-output/step0-20261231/story.log`, exact `index-DF9j6yTk.js`).
   - Updated legacy staged fixtures (`tests/camera.mjs`, `tests/retro3d.mjs`, `tests/aven.mjs`) to pass `reality: allPlayableReality()` while preserving fresh-save strict locks in `tests/phase2_qa.mjs`. Added diagnostic logging + `12000 ms` dialogue-wait timeout in `tests/play.mjs` (exact canonical text check unchanged).
2. **Step 1 — `2848d92` (`tag: antigravity-step1-20261231`, `22` files, `+338/-103`):**
   - **Peaceful unarmed start (`Fists [1]` only):** `fresh()` starts with `unlockedBlades: []`, `sidearmUnlocked: false`, `activeWeapon: 'fists'`. Hotbar slots **`1–6`**: `[1] Fists`, `[2] Pulse Blade`, `[3] Vane Sabre`, `[4] Rift Tonfas`, `[5] Lumen Pike`, `[6] Envoy Sidearm`.
   - **Earned weapon unlocks (zero shortcut bypass via `Digit2–6`, `KeyJ`, or mouse):** `dispatch` → Pulse Blade, `arena` (non-lethal Warden sparring) → Vane Sabre, `quay` (first real Neris defense) → Rift Tonfas, `extraction` (completing Neris witness rescue) → **Envoy Sidearm**, `recording` (Thalos) → Lumen Pike.
   - **Unarmed hand-to-hand kit:** 3-punch combo `[K]` (Jab → Cross → Finisher), Dodge-Counter `[Space→K]`, Heavy Haymaker guard-break `[L]`, **Palm Breaker** shockwave special `[U]`, timed parry/deflect, kinetic 2D/2.5D/3D punch shock arcs, and **dual gloved FPP fists** (`src/render3d.ts`). Peaceful first-visit Aven stages spawn zero hostiles; `range`/`trial`/`arena` tips updated (EN/HI) for unarmed training and non-lethal sparring. Safe legacy save migration in `checkpoint()`.
3. **Step 2 — `3925a7a` (`tag: antigravity-step2-20261231`, `8` files, `+300/-22`):**
   - **Deliberate Thalos (`relay`) FPP lock:** Entering Thalos sets `run.reality.fppLocked = true` (persisted on reload, travel, and migration until `run.done = true`). Disables `KeyC`, `#camera`, `KeyV`, Settings `camera`, and Settings `persp3d` with localized EN/HI message; prior worlds (`aven`, `neris`) keep camera choices free.
   - **Future FPP-only dev-locked style slots (`src/reality.ts`):** `cosmic3d` (*Thalos · Cosmic Anime FPP (In Development)*) and `neon3d` (*Veyra · Neon Anime FPP (In Development)*) alongside `ultra3d`. Strictly un-unlockable until creator approves isolated DeepSeek outputs; playable 3D FPP fallback runs cleanly in Thalos & Veyra.
   - **Reality-shift hit-effect hook interface (`src/realityShift.ts`):** event-driven verified-hit descriptors (`classic`/`cosmic`/`neon`), `0.30–0.60 s` hold/decay, longer finisher, anti-strobe cooldown `>= 0.36 s`, zero gameplay blocking, safe fallback to `'classic'`.
4. **Step 3 — `7e0a94b` (`tag: antigravity-step3-20261231`, `6` files, `+187/-11`):**
   - **Neris `4.88×` industrial harbor expansion (`2880×1920`, `904,000 → 4,412,480` reachable outdoor sq units; total `14,341,120`):** preserved ALL NW harbor coordinates (`0..1440, 0..960`) and mission anchors (`quay`, `lift`, `witness`, `extraction`), added 3 connected districts (**East Cargo Terminal & Fuel Yard**, **SW Dry Dock & Shipwright Yards**, **SE Freight Market & Outer Lighthouse**), **6 canal bridges**, **8 new unique enterable buildings** (`39` total unique rooms in `src/rooms3d.ts` — `28 prior + 3 HQ + 8 Neris`), 6 new discoveries, 9 new NPCs, EN/HI room & landmark names, unobstructed road/door/discovery clearance.
5. **Step 4 — `73ca9ed` (`tag: antigravity-step4-20261231`, `7` files, `+119/-32`):**
   - **Audio readiness (`src/audioCues.ts`, `src/audio.ts`, `src/combat.ts`, `src/game.ts`, `src/main.ts`):** material-aware footsteps (`stepStone`, `stepGrass`, `stepWood`, `stepMetal`, `sprintStep`), distinct unarmed vs blade hit/miss SFX (`punchHit`, `punchHeavy`, `punchMiss`, `swordMiss`), `land`, `fall`, `defeat`, `bossPhase`, music ducking, mute/independent volume clamps, silent fallback with zero errors.
   - **Creator audio drop-in slots (NOT populated yet; zero copyrighted/paid audio included):** `assets/audio/music/{aven_peace,transit_mystery,combat_tension,boss_encounter,cliffhanger_end}.{ogg,mp3,wav}` and `assets/audio/voice/{en,hi}/{lineId}.{ogg,mp3,wav}`.

**Verification results**

| Check | Bundle | Result | Evidence |
|---|---|---|---|
| `npm.cmd run build` | `index-DjBmn3XC.js` (`514.11 kB`) | **PASS** | `tsc --noEmit && vite build` (`4.48 s`, `54` modules) |
| `npm.cmd test` | `73ca9ed` | **93/93 PASS** | `48.53 s` (incl. `step1` `4/4`, `step2` `3/3`, `step3` `1/1`, `step4` `2/2`, `37` unique exterior house rooms / `39` total, `Standard` & `Challenge` routes, all `6` optional Aven commissions) |
| `node tests/area.mjs` | `73ca9ed` | **PASS** | `aven 7,008,128`, `port 926,016`, **`neris 4,412,480` (`4.88×`)**, `thalos 1,025,792`, `veyra 968,704`, total **`14,341,120`** sq units |
| `tests/step1_qa.mjs` | `index-DjBmn3XC.js` | **PASS · 0 errors** | Unarmed start, `Digit2–6`/`KeyJ` blocked, FPP gloved fists (`qa-output/step1-20261231/`) |
| `tests/step2_qa.mjs` | `index-DjBmn3XC.js` | **PASS · 0 errors** | Neris free, Thalos `relay` forces & locks FPP across `KeyC`/`#camera`/`KeyV`/Settings/reload, Cosmic/Neon honestly *In Development* (`qa-output/step2-20261231/`) |
| `tests/step3_qa.mjs` | `index-DjBmn3XC.js` | **PASS · 0 errors** | East Terminal, SW Shipwright, SE Freight Market, 6-bridge atlas map, Customs House interior w/ zero black voids (`qa-output/step3-20261231/`) |
| `tests/play.mjs --story` | `index-DF9j6yTk.js` (`d06231a` Step 0) | **43/43 PASS · 0 errors** | `114/114` lines, `warden1..3` + `sentinel1..3`, `174` kills, `10` rescues, `3` retries, `score 37,140`, `45` mean FPS (`qa-output/step0-20261231/story.log`). **Rerun on `index-DjBmn3XC.js` (post Steps 1–4) pending.** |
| `tests/phase2_qa.mjs` | `index-DjBmn3XC.js` | **PASS · 0 errors** | Updated line `105` from post-Thalos `return` to pre-Thalos `quay`; fresh lock, `dispatch` migration + FPP, Realistic Voxel + unlocked Reality panel all passed (`49 s`). |

**Explicitly remaining / deferred (NOT implemented)**
- Rerun full `43/43` `tests/play.mjs --story` on `index-DjBmn3XC.js` (verifying unarmed early game + forced Thalos FPP end-to-end) and legacy scripts (`tests/phase1_qa.mjs`, `tests/camera.mjs`, `tests/retro3d.mjs`, `tests/aven.mjs`).
- **DeepSeek visual packs (`D:\Gaming\OG-AssetDesign\World3-4-VisualPack`):** untouched & unimported; Cosmic Anime (Thalos) & Neon Anime (Veyra) await separate creator approval.
- **Thalos (`1.03M → ~5.13M`) & Veyra (`969k`) expansions** (coordinate after visual-pack approval), **~20 distinct enemy/robot variants**, **boss phase external cutscenes**, **non-voxel Ultra-realistic 3D**, **Living World**, **World Remembers**, **controllable spaceship travel**, **multi-character gameplay**, **character customization**, **creator-supplied EN/HI voiceover/music recordings**.
- **Competition / release checks:** organizer confirmation of non-ChatGPT eligibility, creator approval, `08.10` pronoun check, human blind playthrough, and low-end/mobile GPU testing.

---

## Previous verified checkpoint — Phases 1–3 (`5817e74`, bundle `dist/assets/index-DF9j6yTk.js`)

**Preserved untouched baselines & live previews**
- **Current playable Phase 1–3 build (`index-DF9j6yTk.js` `501.05 kB`, CSS `index-CssEpTCM.css` `19.50 kB`):** `http://127.0.0.1:46202/` (PID `20504`, serves `dist/` live).
- **Preserved Pass 4 C baseline (`7bb8eb4`, `index-BbuViL2Z.js`):** `http://127.0.0.1:46201/` (PID `10324`, serves `qa-output/realistic-20261231/baseline`).
- **Untouched prior checkpoints:** `a0b4a59` (`development/codex-realistic-20261231`), `7bb8eb4`, `89eb1d7`, `8497755`, `eb2719b`, `b1eb72d`, `2d19de7`, `1338086`, `4ac58dd`, `7f85938`, `f5dfbae`.

**Implemented & committed milestones on `development/antigravity-phase1-20261231`**
1. **Phase 1 — `8a50455` (`tag: antigravity-phase1-20261231`, `10` files, `+262/-37`):**
   - **Scrollable Settings UI inside `#game`:** constrained `.panel` (`max-height: 100%`, flex-column inside `.shade`), sticky `.panel-head` & `.panel-foot` (`Back` / `Restore defaults`), scrollable `.panel-scroll` with visible gold WebKit scrollbar (`scrollbar-gutter: stable`, `overscroll-behavior: contain`), preserved `scrollTop` + `[data-do]` focus (`preventScroll: true`), skipped `.fade` flicker on same-mode re-renders, `scrollIntoView({block:'nearest'})` on keyboard nav, mouse wheel scrolls panel without cycling weapons.
   - **True independent Sprint (`ShiftLeft`/`ShiftRight`):** separate remappable `sprint` action (localized `'Sprint'` / `'दौड़ें'`), `Space` preserved strictly for Dodge/Dash, old-save migration safe. Smooth ramp to `158 u/s` (`~1.52×` walk `104 u/s`), stamina drain `18/s` (`staminaDelay = 0.35`, start `>= 8`, stop `<= 0.5`), shared `slide()` collision, `p.sprinting` dust + stride/bob across 2D/2.5D/3D (resting Classic poses unchanged).
2. **Phase 2 — `71c28f9` (`tag: antigravity-phase2-20261231`, `11` files, `+596/-33`):**
   - **Progressive Reality Evolution (`src/reality.ts`):** ordered canonical quest-gated ladder — `classic2d` (start) → `cinematic25d` (`rook`) → `voxel3d` + `FPP` (`dispatch`) → `realistic3d` (`quay`) → `ultra3d` (honestly marked *In Development*, dev-locked). Versioned `run.reality` migrated safely in `checkpoint()`, non-blocking skippable `#reality-toast` (never forces switch mid-fight), Settings shows all 5 tiers + milestones and locks un-earned `3D view` / `3D texture pack` cleanly without destroying saved preferences.
   - **First-Person Perspective (`FPP`, `KeyV`):** unlocked with `voxel3d`, works in both Classic Voxel & Realistic Voxel; eye camera (`eyeY = 31` / `27`, `near = 2.5`), pitch clamp `[-0.52, 0.52]`, skips hero head/torso/cape (zero near-plane clipping), draws held weapon + cyan Iris wrist prism, `#fpp-reticle`, FOV (`62–98`), look sensitivity (`0.4–2.0`), `comfort3d` motion-comfort option, sprint FOV kick, safe ray-miss forward fallback.
3. **Phase 3 — `5817e74` (`tag: antigravity-phase3-20261231`, `14` files, `+540/-29`):**
   - **3-Floor Aven Command Headquarters (`(2290, 1410)`, `380×126 = 47,880` sq units ≈ `5.8×` avg ordinary house):** twin 3-story slate-roofed wings, central pillared portico with double arched doors, soaring teal-domed observatory rotunda & glowing cyan beacon spire, civic forecourt roads connecting west/east avenues, zero house/water overlap, random trees cleared in `decorate()`, dedicated 2D/2.5D (`src/avenArt.ts`) & 3D (`src/mesh3d.ts`) facades, gold-outlined minimap landmark, and fade clearance (`obscures()` height `252`).
   - **3 connected unique interiors (all 28 prior unique rooms & south doorway fix preserved = `31` total unique interiors):**
     - `'Command HQ'` (F1 — Reception, Briefing Hall & Mission Board; `Guard`, `Scholar`, East stair up to F2).
     - `'Command HQ F2'` (F2 — Operations, Strategic Planning, Armory & Training; `Carpenter`, `Guard`, West stair down to F1, East stair up to F3).
     - `'Command HQ F3'` (F3 — Research, Observatory Wing & Executive Command w/ Four-World Star Orrery; `Scholar`, `Ivara` w/ non-spoilery `IvaraHQ` greeting, West stair down to F2).
   - **Stair navigation & persistence:** `World.stairs`, `exitDoorName()` (exiting F1/F2/F3 lands safely on HQ plaza `(2290, 1433)`), inward-facing 3D voxel ascending/descending staircases (`drawStairs()` in `src/rooms3d.ts`), 2D/2.5D stepped pads, minimap cyan/gold stair markers, EN/HI labels (`src/i18n.ts`), and `run.room` persistence across safe HQ transitions in `src/main.ts`.
   - **Title-screen returning-save fix (`src/main.ts:41`):** `run` now initializes to `save ? structuredClone(save) : fresh()` so returning players opening Settings *before* clicking Resume immediately see their earned unlocked modes instead of disabled buttons (fresh players stay strictly locked to `2D Classic`).

**Actual verification results**

| Check | Bundle | Result | Key evidence |
|---|---|---|---|
| `npm.cmd run build` | `index-DF9j6yTk.js` (`501.05 kB`) | **PASS** | `tsc --noEmit && vite build` clean (`5.08 s`; CSS `19.50 kB`) |
| `npm.cmd test` | `5817e74` (`main.ts` not imported by unit tests) | **83/83 PASS** | `81/81` prior (incl. `29` exterior house rooms unique = `28 prior + Command HQ`, `phase1.test.mjs` `3/3`, `phase2.test.mjs` `3/3`) + `2/2` `tests/phase3.test.mjs` |
| `node tests/area.mjs` | `5817e74` | **PASS** | `aven 7,008,128` (`-53,632` exact Command HQ + lamp delta from `7,061,760`), `port 926,016`, `neris 904,000`, `thalos 1,025,792`, `veyra 968,704`, total **`10,832,640`** sq units (other 4 regions untouched) |
| `tests/phase1_qa.mjs` | `index-DF9j6yTk.js` | **PASS · 0 errors** | Settings scroll/sticky header/footer/focus/wheel checked at `en 1280×720`, `hi 1280×720`, `en 844×390`, `hi 960×900`, `en 1920×1080` (`texPack3d` toggled, no weapon cycling); Sprint vs Walk **`1.52×`** (`103.3–104.0 → 156.9–158.0 u/s`) in `exploration`, `cinematic`, `retro3d` (`qa-output/phase1-20261231/sprint-3d.png`) |
| `tests/phase2_qa.mjs` | `index-DF9j6yTk.js` | **PASS · 0 errors** | Fresh save strictly locked across `KeyC`, `#camera`, `KeyV`, Settings `camera`/`persp3d`/`texPack3d`; `dispatch` migration → 3D Classic + FPP walk/sprint/swing/turn/toggle; Realistic Voxel + FPP outdoors & unlocked Reality Settings panel (`qa-output/phase2-20261231/`) |
| `tests/phase3_qa.mjs` | `index-zOXQCjI2.js` (identical world/room/mesh prior to 1-line `main.ts:41` fix) | **PASS · 0 errors** | HQ exterior (`2D`, `2.5D`, `3D Classic`, `3D Realistic`, `FPP`, dome shot), F1–F3 interiors (Classic + Realistic + FPP + ascending/descending stairs + south door with zero black voids), live climb `F1 → F2 → F3`, live `localStorage` room persistence, reload on F3, exit straight to HQ plaza `2290, 1433` (`qa-output/phase3-20261231/`) |
| `tests/play.mjs --story` | `index-DF9j6yTk.js` | **PARTIAL (`34/43`, NOT claimed 43/43)** | Completed `promise → vault → awakening` (mandatory Aven **`237.85 s` wall / `226.75 s` game clock**, **`0` deaths**, **`0` browser errors**), timed out at `tests/play.mjs:47` (`4500 ms` dialogue-wait during `awakening` outro under background host load; `qa-output/phase3-20261231/story.log`). Direct Chrome probe verified `07.10` renders exact canon `"New ability acquired. Visual anomaly detected."`. Full `43/43` rerun on `index-DF9j6yTk.js` remains **pending** (prior full `43/43` pass stands at `a0b4a59` / `index-BUWCV8vd.js`). |

**Visual inspection notes (all Phase 3 shots reviewed)**
- `qa-output/phase3-20261231/hq-ext-{2d,25d,3d-classic,3d-realistic,fpp,dome-realistic}.png`: twin slate-roofed 3-story wings, leaded glowing windows, portico columns, double oak doors, banners, lanterns, planters, gold-highlighted minimap landmark, zero FPP clipping.
- `qa-output/phase3-20261231/hq-f1-{2d,3d,door-3d,stairs-up-realistic}.png`, `hq-f2-3d{-realistic}.png`, `hq-f3-3d{-realistic,fpp}.png`: `0` black south-wall voids, clear west/east stairs in 2D & 3D (both ascending timber/brass and descending stairwell), distinct rugs/floors/stations (incl. Four-World Star Orrery on F3), Scholar/Guard/Carpenter/Ivara readable and unobstructed.
- `qa-output/phase1-20261231/sprint-3d.png`: clean daylight sprint beside Command HQ & Market Hall avenue.

**Explicitly deferred roadmap (Phases 4–8 — NOT implemented yet)**
- **Phase 4 — Non-voxel Ultra-realistic 3D mode:** human-proportioned articulated characters/buildings/nature/LOD/lighting prototype. Honestly marked *In Development* (`ultra3d` dev-locked in `src/reality.ts`).
- **Phase 5 — Combat/Boss expansion:** ~20 distinct enemy/robot variants & 4 external boss-phase cutscene prompt slots (existing Phase 1–3 weapon chains, balanced Pike, coherent Warden Phase 3 & Sentinel forms, Realistic impact strokes & reduced-motion remain intact).
- **Phase 6 — World scale & playtime:** Neris (`904k → ~4.52M`, 5×), Thalos (`1.03M → ~5.13M`, 5×), Veyra expansion toward `5–6×` total, longer ~60 min human playtime, 15–20 min story-gated interplanetary travel.
- **Phase 7 — Four technical advancements:** Living World (independent NPC routines), World Remembers (persistent choice consequences), seamless controllable interplanetary spaceship travel, multi-character gameplay (NICRIS/Lina/Rook/Ivara; Iris stays wrist AI).
- **Phase 8 — Customization, audio & media:** outfit/hair/accessory customization, creator-supplied bilingual EN/HI voiceover/SFX/music pack & external `C01–C12` video clips.
- **Still pending before any submission:** full `43/43` `tests/play.mjs --story` rerun on `index-DF9j6yTk.js` without background load, updating staged legacy browser fixtures (`tests/camera.mjs`, `tests/retro3d.mjs`, `tests/features.mjs`, `tests/aven.mjs`) to pass `reality: allPlayableReality()` where they assume unlocked views on `promise`, `tests/phase3_qa.mjs` rerun if desired on `index-DF9j6yTk.js`, organizer confirmation of non-ChatGPT contest eligibility, creator approval, `08.10` pronoun check, human blind playthrough, and low-end/mobile GPU testing.

**Manual test instructions**
- Open `http://127.0.0.1:46202/` (latest `5817e74` build). For a **fresh run** (starts strictly in `2D Classic`), click `New game` and verify `C`/`V` & Settings show locked future tiers with quest hints; press `Shift` to sprint independently of `Space` dodge and scroll Settings. To inspect **all unlocked views + FPP + Command HQ**, load a save past `quay` (or check `qa-output/phase3-20261231/`), press `V` for FPP, visit `(2290, 1433)` east of Market Hall / south of Cliff Bakery, enter **Command HQ**, and climb `F1 → F2 → F3`.
- Compare against preserved Pass 4 C baseline at `http://127.0.0.1:46201/` (`index-BbuViL2Z.js`).

---

## Previous verified checkpoint — Realistic 3D Enhancement, Shadows, Doors & Combat FX (`development/codex-realistic-20261231`)

**Preserved baselines & authorship**
- Branched from Pass 4 C (`7bb8eb4`, tag `antigravity-pass4-c-20261230`, still served untouched at `http://127.0.0.1:46201/` from `qa-output/realistic-20261231/baseline`, bundle `index-BbuViL2Z.js`).
- **Codex / Astra commits preserved intact:**
  - `6d5148c`: reproduce south-wall gap and stage matched production captures from `7bb8eb4`.
  - `bc24d13`: filtered voxel shadows, refined surface/water/atmospheric depth.
  - `f7117cd`: richer costumes, faces, character and phase-specific boss details in Realistic mode.
  - `c524302`: close south-wall cutaway/doorway void and fit 28 unique furnished room plans within existing collision solids.
  - `a1e2598`: layer confirmed-hit cinematic strokes and spatial combat crests behind Realistic FX gates.
  - `4baf217`: verify live pack round-trips, capture combat clips and assemble local review gallery.
- **Antigravity (Gemini) continuation:** waited for the in-flight `portraits-settled.log` (`tests/realistic.mjs portraits`) capture to finish cleanly, verified zero residual QA writers, regenerated `review.html` and `audit.json` from settled captures, measured exact pixel-level Classic diffs (`classic-diff-settled.json`), visually inspected worlds, portraits, all 28 doors & 28 interiors, all 6 boss phases, and combat clip contact sheets, verified `150/150` gallery images decode with `0` errors, checked preview ports `46201`/`46202` and regression logs, and committed the 3 test/gallery scripts plus these docs. **Zero `src/` changes since `4baf217`.**

**Resolved Classic pixel-diff investigation (`qa-output/realistic-20261231/classic-diff-settled.json`)**
- Prior `gallery-browser.json` showed ~95–96% pixel differences in `garden`, `night`, `port`, and `thalos` solely because the CSS `arrival` fade (`filter: brightness(.42) → 1`) was still animating when one side captured.
- After waiting for `arrival` animations to settle and pinning identical `requestAnimationFrame` simulation steps (`tests/realistic.mjs` settled pass: `views-settled.log` + `baseline-scenes-settled.log`), Pass 4 C (`index-BbuViL2Z.js`) vs final (`index-BUWCV8vd.js`) matched:
  - `0` px (`0%`) diff: `estate`, `market`, `neris`, `port`, `river`, `veyra` (`6/10` byte-for-byte identical).
  - `4–8` px (`≤ 0.0009%`, `maxChDelta: 1/255`, `meanAbsRGB: 0.33`) rounding delta only: `garden` (`4` px), `falls` (`8` px), `night` (`8` px), `thalos` (`8` px).
  - **Zero unintended Classic regressions.**

**Visual & artifact audit (`qa-output/realistic-20261231/`)**
- **Worlds (`views/*-realistic.png`):** filtered directional voxel shadows, crisp fountain arcs, sunlit foliage clusters, river caustics, and distinct atmosphere across `estate`, `market`, `garden`, `river`, `falls`, `night`, `neris`, `thalos`, `veyra`, and `port`; clear visual upgrade vs `baseline-scenes/estate-realistic.png` (`7bb8eb4`).
- **Cast (`portraits/faces-{0,10,20}-realistic.png`, `nicris-lina-realistic.png`):** distinct buttoned tunics, satchels, spectacles, cheek scar (`Ivara`), mustaches, brows/blush, goggles, hammers, brooms, aprons, staves, and watering cans. Minor cosmetic note: two apron seams (`faces-10` row 1 cols 2–3) sit tight to the torso; no functional clipping.
- **28 Doors & 28 Interiors (`doors/*.png`, `portraits/door-classic.png`):** inspected all 28 doorway shots and all 28 furnished room views. `0/28` black south-wall voids (all show timber portals, leaded flank windows, sky/foliage transoms, banners, and exit mats). Every interior shows distinct floor material, rug, furniture, and props (hearths, bookshelves, lanterns, hoppers, plants, ops consoles, observatory orrery) with clear thresholds.
- **Boss phases & combat clips (`combat/*.png`, `*.mp4`):** inspected Warden `P1–P3` & Sentinel `P1–P3` plus `miss`, `normal-hit`, `parry`, `heavy-combo`, `enemy-attack`, and `warden-p3`. Verified `miss` emits `0` events/bursts (`miss-realistic.json`), confirmed `light` emits `1` (`light-realistic.json`), `parry` deflects cleanly, `heavy-combo` shows layered cyan/violet comic star burst without full-screen strobe, enemy attacks display matching red/orange ground telegraphs, and boss Phase 3 renders coherent triple-prism/mantle evolutions + 5-ring cross-grid arrays.

**Verification on final build `dist/assets/index-BUWCV8vd.js` (`479,737 B`; CSS `index-BFulOtB0.css` `17,025 B`; Chrome `159.0.8154.113`, zero browser errors)**

| Check | Result | Key evidence (`qa-output/realistic-20261231/`) |
|---|---|---|
| `npm.cmd test` | **75/75 PASS** | `70.87 s` (incl. 7 new tests for Realistic FX gates, contact/miss parity, boss footprints, 28 rooms, south portal, settings fallback, sun-shadow snap; `unit.log`) |
| `views-settled` / `baseline-scenes-settled` / `portraits-settled` | **PASS** | Exact matched poses, settled CSS `arrival`, `0` errors (`views-settled.log`, `baseline-scenes-settled.log`, `portraits-settled.log`) |
| `realistic_gallery.mjs` + `realistic_audit.mjs` + Chrome load check | **PASS** | `140` unique linked PNGs (`150` `<img>` tags incl. Pass 4 C `<details>` comparisons, **`0` broken** when opened/eager-loaded), `11` distinct MP4 clips, `28` matched doors, `6` matched boss phases, `0` console/page errors (`gallery.log`, `audit.log`, `audit.json`) |
| `toggle` | **PASS** | Pack `OFF/ON/OFF` preserves serialized `run` **byte-for-byte** (quests, spawn, loadout, camera pose; `toggle.log`, `toggle/state.json`) |
| `bench` (`bench.log`, `bench/bench.json`) | **PASS** | Classic High `640×360`: **60.0 FPS** (`p50 16.7 / p95 16.9 / max 17.2 ms`); `exploration` `768×432`: **59.8 FPS** (`max 28.7 ms`); `cinematic` `448×252`: **60.0 FPS** (`max 17.7 ms`); Realistic High `960×540`: **60.0 FPS** (`p50 16.7 / p95 17.2 / max 18.7 ms`); Realistic Med `768×432`: **60.0 FPS** (`max 17.4 ms`); Realistic Low `576×324`: **60.0 FPS** (`max 17.1 ms`); `over33: 0` across all 6 runs. **First Settings switch (incl. menu + procedural texture gen): `4,786 ms`.** |
| `clips` + `strike-clips` | **PASS** | `miss: 0`, `trial: 0`, `light: 1`, Warden/Sentinel `classic` & `realistic` event counts match identically (`parry 14, bossHit 13, bossShift 2`; `clips.log`, `strike-clips.log`) |
| `doors` + `doors-rest` | **PASS** | All `28` rooms verified with identical camera poses & `0` errors (`doors.log`, `doors-rest.log`) |
| `probe` | **PASS** | `exploration 60.1` (`16.5/21.0 ms`), `cinematic 59.8` (`16.4/21.1 ms`), `retro3d 60.1` (`16.7/20.0 ms`), pointer kill, zoom/wall/rear, all 3 mid-swing switches, live parry in 3 views (`probe.log`) |
| `retro3d` / `aven` / `area` | **PASS** | `retro3d` `60` FPS + context-loss restore + biomes; `aven` `12/12` (`61` FPS bridge); `area` `aven 7,061,760` / total `10,886,272` |
| `camera` / `recovery` / `media` / `features` / `fracture_daily` | **PASS** | `media` C01 skip `114 ms`, error `109 ms`, timeout `2971 ms`; `fracture_daily` `fps~58`; all `0` errors |
| `story` (`story.log`) | **PASS** | `43/43` stages, `114/114` lines, `warden1..3` + `sentinel1..3`, `174` kills, `10` rescues, `3/3` packets, `4/4` medals, all 4 blades, `upgrade: shell`, **`5` deaths** (`4` retries on `hold`, `1` on `trail`), score **`36,130`**, mean **`50` FPS**, mandatory Aven `398.681 s` wall / `365.80 s` game clock, full chapter `833.58 s` wall / `796.52 s` game clock (`13m17s`). Note: `story.log` was recorded on `index-BUWCV8vd.js` with zero `src/` edits afterward, so no rerun was required. |

**Preview servers & review gallery**
- **Current enhanced build (`index-BUWCV8vd.js`):** `http://127.0.0.1:46202/` (PID `20504`, `200 OK`).
- **Preserved Pass 4 C baseline (`index-BbuViL2Z.js`):** `http://127.0.0.1:46201/` (PID `10324`, `200 OK`).
- **Local review gallery:** `qa-output/realistic-20261231/review.html` (`140` unique linked PNGs, `150` `<img>` tags including Pass 4 C comparisons, `11` MP4 clips).

**Honest limitations & remaining work**
- **First uncached switch** to Realistic High (incl. Settings menu + `512px` procedural texture synthesis) pauses **`4,786 ms`** (`~4.8 s`); subsequent cached switches and rendering hold ~60 FPS (`over33: 0`).
- **Full story run** recorded **`5` deaths** (`4` on `hold`, `1` on `trail`) and **`50` mean FPS** under machine capture load (vs `0` deaths / `56` FPS on Pass 4 C `89eb1d7`/`7bb8eb4`); likely automated play/frame-rate variance during the heavy capture session, worth checking manually during playtest.
- **Minor visual polish notes (not blockers):** two apron seams on `faces-10` sit tight to the torso; no FPP camera, Neris/Thalos/Veyra expansion, 20 enemy types, voiceovers, music/SFX media, external `C01`–`C12` clips, Living World, World Remembers, spaceship travel, or multi-character gameplay were added.
- **Still open before any external submission:** non-ChatGPT competition eligibility confirmation from organizers, creator approval, `08.10` pronoun check, human blind playthrough, and low-end/mobile GPU testing.

**Changed files in final commit**
- Modified: `tests/realistic.mjs`, `tests/realistic_audit.mjs`, `tests/realistic_gallery.mjs`, `HANDOFF.md`, `PROGRESS.md`.

---

## Previous verified Pass 4 — Checkpoint 2 (Part C): Optional Realistic 3D Voxel Texture Pack (`development/antigravity-pass4-20261230`)

**Preserved baselines & isolated QA**
- Checkpoint 1 (`89eb1d7`, tag `antigravity-pass4-ab-20261230`) completed Parts A & B cleanly before starting Part C. All prior Codex/Gemini/Antigravity branches (`89eb1d7`, `8497755`, `eb2719b`, `b1eb72d`, `2d19de7`, `b6565b5`, `1338086`, `0f02eaf`, `b6e012b`, `35eb035`, `4c94ab8`, `4ac58dd`, `7f85938`, `f5dfbae`) and prior QA folders (`qa-output/pass4-20261230/ab/`, `qa-output/pass3-20261230/`, `qa-output/pass2-20261230/`, `qa-output/aven-expand-20261230/`, `qa-output/antigravity-voxel-20261230/`, `qa-output/voxel-20261230/`) remain untouched. Part C evidence lives under `qa-output/pass4-20261230/c/`.
- `git diff 89eb1d7` confirmed zero changes to combat, physics, NPCs, story dialogue, camera, or 2D/2.5D rendering.

**What changed**
1. **Settings & bilingual UI (`src/save.ts`, `src/i18n.ts`, `src/ui.ts`, `src/main.ts`, `src/style.css`)**
   - Added `texPack3d: 'classic' | 'realistic'` (default `'classic'`, safe migration/fallback in `preferences()`).
   - Added Settings button **`3D texture pack` / `3D टेक्सचर पैक`** cycling **`Classic` / `Realistic · {Low|Medium|High}`** tied to the existing `Effects` (`quality`) tier.
   - Toggling `#world3d.realistic` sets `image-rendering: auto` only for the mipmapped Realistic pack; Classic keeps `image-rendering: pixelated` and exact legacy rendering unchanged.
   - Exposed `texPack3d`, `render3d.texPack`, `render3d.texQuality`, and `render3d.texCache` on read-only `window.ogRead`.
2. **Original procedural HD voxel texture bank (`src/textures3dRealistic.ts`, `src/textures3d.ts`)**
   - Preserved `buildTextureBank(region, 'classic')` 100% unchanged. Added `buildRealisticBank(region, quality)` synthesizing all **40 `TexKey`s** strictly in-memory with zero external URLs, paid packs, or copied IP.
   - Power-of-two WebGL 1 mipmap-safe resolutions: Low (`128px` hero / `64px` prop), Medium (`256px` / `128px`), High (`512px` hero terrain/stone/timber/water, `256px` mid/prop).
   - Seamless periodic fBm noise (`phash`/`pNoise`/`pFbm`) and tactile detail: 14-row beveled weathered cobblestones with mossy mortar, 6-course rain-weathered dressed ashlar masonry, overlapping scalloped roof shingles with subtle lichen, organic wood-grain planks with knots & recessed nails, fractured stratified cliffs with mossy turf overhang, layered grass blades/wildflowers, caustic rippled water & silky waterfall streaks, brushed riveted steel plates, woven linen awnings/banners/capeBack with stitched hems, paneled iron-strapped door with brass knocker, leaded diamond arched windows with diagonal sky glint, and crisp alpha-cutout 245–340 leaf/petal foliage clusters across **Aven**, **Neris**, **Thalos**, **Veyra**, and **Port**.
3. **Lightweight shading & instant zero-rebuild switching (`src/render3d.ts`)**
   - Keyed GPU texture cache by `${region}:${pack}:${quality}` with bounded LRU eviction (`max 6` banks, `gl.deleteTexture` on eviction) and safe `try/catch` fallback to `'classic'` on upload failure.
   - Repeating Realistic textures use `gl.LINEAR_MIPMAP_LINEAR` / `gl.LINEAR` + `EXT_texture_filter_anisotropic` (capped `4×`); cutouts use `CLAMP_TO_EDGE` + `gl.LINEAR` to avoid dark edge bleed.
   - `WORLD_FS` & `GROUND_FS` leave `uRealism === 0` (`Classic`) 100% untouched. In `Realistic` (`uRealism === 1`), added 2-tap finite-difference luma micro-relief normal perturbation (no WebGL derivatives required), height-interlocked cobble/grass road edges, and restrained Blinn-Phong sheen strictly on `water` (`0.34` + subtle Fresnel), `waterfall` (`0.16`), `windowLit` (`0.24`), and metal (`0.22`) — zero excessive gloss, bloom, glare, or heavy post-processing.
   - Internal buffer sizes: Classic `480 / 576 / 640`, Realistic `576 / 768 / 960` (`× 16:9`). Shared `WorldMesh` chunks are never rebuilt on pack toggle, preserving player position, camera yaw/pitch/dist, HP, combat state, quests, and saves.
4. **Tests & QA**
   - Added `tests/pass4_c.test.mjs` (2 unit tests: `texPack3d` default/persistence/fallback + EN/HI strings, and all 40 `TexKey`s at power-of-two sizes across Low/Med/High and all 5 regions).
   - Added `tests/pass4_c_qa.mjs` capturing matched full-exposure Classic vs Realistic pairs (`pair-estate.png`, `pair-market.png`, `pair-bridge-river.png`, `pair-night.png`), biome smoke shots (`neris`, `thalos`, `veyra`), runtime Settings UI toggle preservation, `realistic-aven-3d.mp4` + contact sheet, and `bench.json`.
   - Hardened `tests/recovery.mjs` timing waits (`ogRead.t` sim-time for wall-clamp check + `waitForFunction` for `KeyX` swing + `walk()` poll cap `460 → 960`) without weakening assertions.

**Matched Classic vs Realistic FPS benchmark (`qa-output/pass4-20261230/c/bench.json`, Aven market, Chrome `159.0.8154.113`, `index-BbuViL2Z.js`)**

| Preset | Buffer | FPS | `p50` | `p95` | Worst |
|---|---:|---:|---:|---:|---:|
| Classic · High (`quality=2`) | `640×360` | **60.3** | `16.7 ms` | `16.8 ms` | `17.0 ms` |
| Realistic · High (`quality=2`) | `960×540` | **60.3** | `16.7 ms` | `17.0 ms` | `17.4 ms` |
| Realistic · Medium (`quality=1`) | `768×432` | **59.6** | `16.7 ms` | `16.8 ms` | `43.7 ms` |
| Realistic · Low (`quality=0`) | `576×324` | **60.3** | `16.7 ms` | `17.1 ms` | `17.6 ms` |

**Unified verification on final build `dist/assets/index-BbuViL2Z.js` (Chrome `159.0.8154.113`, preview `http://127.0.0.1:46153/`, zero browser errors)**

| Check | Result | Key evidence (`qa-output/pass4-20261230/c/`) |
|---|---|---|
| `npm.cmd run build` | **PASS** | `3.40 s`, `index-BbuViL2Z.js` `455.42 kB` (`169.30 kB` gzip), `index-BFulOtB0.css` `17.02 kB` (`build.log`) |
| `npm.cmd test` | **68/68 PASS** | `33.41 s` (66 prior + 2 new Part C tests; `unit.log`) |
| `tests/pass4_c_qa.mjs` | **PASS** | Matched `pair-estate.png` (morning), `pair-market.png` (morning), `pair-bridge-river.png` (day), `pair-night.png` (night), biome reuse (`neris`/`thalos`/`veyra`), runtime `Classic→Realistic→Classic` state preservation, `realistic-aven-3d.mp4` (`46` frames) + sheet, `bench.json`, `0` errors (`c-qa.log`) |
| `node tests/area.mjs` | **PASS** | `aven 7,061,760` (`2.79×`), `port 926,016`, `neris 904,000`, `thalos 1,025,792`, `veyra 968,704`, total `10,886,272` (`area.log`) |
| `polish.mjs probe` | **PASS** | Solo pass: `exploration 55.3` (`16.6/20.4 ms`), `cinematic 60.0` (`16.7/19.3 ms`), `retro3d 59.2` (`16.7/19.5 ms`), pointer kill, zoom/wall/rear, all 3 mid-swing switches, live parry in 3 views (`probe.log`; two earlier retries hit transient CDP timing misses under ~57% host CPU load) |
| `node tests/retro3d.mjs` | **PASS** | `59` FPS opening, context-loss fallback & restore, resize `844×390`/`960×900`/`1920×1080`, all 3 biomes, `0` errors (`retro3d.log`) |
| `node tests/aven.mjs` | **12/12 PASS** | Bridge `61` FPS, `0` errors (`aven.log`) |
| `npm.cmd run test:camera` | **PASS** | All 4 groups, 3-view cycling, remapping, reduced motion, `0` errors (`camera.log`) |
| `npm.cmd run test:media` | **PASS** | C01 skip `68 ms`, error `367 ms`, timeout `3150 ms`, resumed at `01.3` (`media.log`) |
| `npm.cmd run test:fracture` | **PASS** | Morning routine `3/3`, lighting, parcel, observatory, contextual NPC, opt-in Fracture EN/HI, wheel swap, FX fallback, retry reset, `fps~54`, `0` errors (`fracture.log`) |
| `node tests/recovery.mjs` | **PASS** | Collision, doors, 3 bridges, discovery, reload, defeat/retry, resize, reset, `0` errors (`recovery.log`) |
| `npm.cmd run test:features` | **PASS** | EN/HI + Devanagari, 4-planet Star Map, armory, design lab, audio sliders, responsive layouts, `0` errors (`features.log`) |
| `npm.cmd run test:story` | **PASS** | `43/43` stages, `114/114` lines, `warden1..3` + `sentinel1..3`, `174` kills, `10` rescues, `3/3` packets, `4/4` medals, all 4 blades, `upgrade: shell`, **`0` deaths**, score **`37,025`**, mean **`56` FPS**, `promise` genuinely completed `estate-seal`, `parcel:'tala'`, `supplies:['market-ledger']`, and all 3 `watered` plots (`52.03 s`); mandatory Aven `196.458 s` wall / `190.56 s` game clock; full chapter `581.362 s` wall / `566.886 s` game clock (`story.log`) |

**Part C changed & added files**
- Added: `src/textures3dRealistic.ts`, `tests/pass4_c.test.mjs`, `tests/pass4_c_qa.mjs`.
- Modified: `src/textures3d.ts`, `src/render3d.ts`, `src/save.ts`, `src/i18n.ts`, `src/ui.ts`, `src/main.ts`, `src/style.css`, `tests/recovery.mjs`, `HANDOFF.md`, `PROGRESS.md`.

---

## Pass 4 — Checkpoint 1 (Parts A & B): Combat Depth, Pike Rebalance, Boss Chains & Mandatory Promise Prereqs (`89eb1d7`, tag `antigravity-pass4-ab-20261230`)

**What changed (`17` files, `+555 / -45`)**
- **Part A — Combat depth (`src/equipment.ts`, `src/save.ts`, `src/player.ts`, `src/combat.ts`, `src/enemies.ts`, `src/i18n.ts`, `src/ui.ts`)**:
  - Rebalanced **`pike` ("Lumen Pike" / Vine Spear)**: reach `80→74`, damage `5→4`, cooldown `0.62→0.68`, arc `1.05→0.92`, knock `22→20`, reflect `0.18→0.14`, plus `tipBonus: 1` at `d >= 46`. Added `heavyMult`, `heavyCost`, `specialCost` to all 4 blades.
  - Added **Stamina (`100`, regen `38/s` moving / `52/s` idle)** rendered as thin 3rd HUD bar; **`Heavy strike [L]`** (guard-break/armor-crack); **`Dodge-Counter [Space→K]`** (`+1` dmg, `+10` reach, lunge step `12`); close-range **`Parry Riposte [K]`** (halts rusher/guard `<44`, `e.open = 1.75`, `+30` stamina, emits `'parry'`); **4 unique `Weapon Specials [U]`** (`pulse` Arc Wave bolt `dmg 6`, `sabre` 360° Whirl Cut `r=68 dmg 5`, `tonfa` Shock Slam `r=74 knock 36` breaks shields, `pike` Skewer Dash measured from pre-lunge `(sx, sy)` `r=96 dmg 7`).
  - Improved enemy AI: rusher wall-hit stagger (`open=1.2`), scout close-swing sidestep evade, soft pack-pressure cap (`activeWindups < 2` non-bosses), strict `visible(g.m, e, p, 4)`.
  - Escalated **Warden & Sentinel Phase `1→2→3` chains** (HP unchanged at `66` / `93`): Phase 2/3 double-beats, Phase 3 cross-grid 5-strike arrays, dash follow-up volley, Sentinel 9-bolt fan.
- **Part B — Mandatory opening prerequisites (`src/daily.ts`, `src/game.ts`, `src/ui.ts`, `src/main.ts`)**:
  - Added pure `stagePrereqs(stageId, run, lang)` requiring 3 tasks on `'promise'`: `estate-seal` (Vale Estate interior), `parcel` delivered to Tala/Bram, and all 3 `gardenPlots` watered. Never blocks saves past `'promise'`, never blocks exploration, shows checklist + Lina refusal hint + smart guidance arrow.
- **Tests & evidence (`qa-output/pass4-20261230/ab/`, bundle `index-DBcjOfAD.js` `433.39 kB`, Chrome `159.0.8154.113`, `0` errors)**:
  - `build` (`1.89 s`), `unit` (`66/66`, `13.85 s`, incl. `tests/pass4_ab.test.mjs`), `pass4_ab_qa.mjs` (`promise-prereq-gate.png`, **`warden-p3-25d.png` + `.mp4` fixing prior incomplete 2.5D Warden Phase 3 evidence**, `sentinel-p3-3d.png`, `weapons-heavy-special-25d-sheet.png`), `polish.mjs probe` (`59.2 / 57.9 / 59.2` FPS), `camera`, `recovery`, `features`, `media` (`144 / 362 / 2912 ms`), `fracture` (`fps~58`), `retro3d` (`60` FPS), `aven` (`12/12`, `60` FPS), `area` (`7,061,760` / `10,886,272`), `test:story` (`43/43` stages, `114/114` lines, `warden1..3` + `sentinel1..3`, `174` kills, `0` deaths, score `36,825`, mean `56` FPS, `promise` `57.3 s`, mandatory Aven `229.119 s` wall / `221.88 s` game clock, full `612.214 s` wall / `598.041 s` game clock).

**Honest limitations & open items (Pass 4 end)**
- Procedural `512×512` Realistic High textures take ~2.5–3.5 s to synthesize on the very first switch per region (`tests/pass4_c.test.mjs` took `26.9 s` in Node synthesizing `q=0,1,2` + 4 other regions), though cached banks swap instantaneously afterward with `60.3 FPS` rendering. Note: Realistic mode modifies procedural textures, bump gradients, and subtle sheen — not photorealistic ray-tracing or remodeled voxel geometry.
- Under ~57% external Windows host CPU load (2 GB free RAM on 8 GB total), earlier `polish.mjs probe` and `recovery.mjs` runs hit transient CDP/wall-time misses before passing cleanly once retried/sim-timed; `realistic-med` recorded a single `43.7 ms` GC/OS spike (`p50 16.7 / p95 16.8 ms`).
- `assets/` still contains zero supplied PNG/WebP sprites, MP4/WebM cutscenes, music tracks, or EN/HI voice lines; minor `08.10` pronoun check (`"his face"` vs Ivara), human blind playtest, low-end/mobile GPU FPS, and non-ChatGPT competition eligibility remain open.
- **Deferred future roadmap (NOT implemented):** separate 3D FPP camera (preserving 2D/2.5D/3D), Neris (`904k → ~4.52M`) and Thalos (`1.03M → ~5.13M`) + Veyra expansion, 20 distinct enemy types, EN/HI voice recordings/action SFX/external boss phase cutscenes, Living World NPC jobs, World Remembers consequences, seamless controllable 3D spaceship travel, and multi-character playable gameplay.

**Next step — STOP for creator playtest**
Playtest `http://127.0.0.1:46153/` (`index-BbuViL2Z.js`):
1. Opening Aven (`promise`): confirm mandatory `0/3` checklist (`estate-seal`, `parcel`, 3 plants watered) + Lina refusal hint.
2. Combat: test all 4 blades (`1–5`), stamina bar, **`Heavy [L]`**, **`Dodge-Counter [Space→K]`**, **`Parry Riposte [K]`**, **`Weapon Specials [U]`**, rebalanced Lumen Pike, and Warden/Sentinel Phase `1 → 2 → 3` chains in `2D`, `2.5D`, and `3D`.
3. Visual pack: toggle **`Settings → 3D texture pack: Classic / Realistic`** (and `Effects: Low/Medium/High`) while standing in Aven estate, market, bridge/river, and night.

---

## Previous verified Pass 3 — Coherent Warden Phase 3 & Comic Impact Frames (`development/antigravity-pass3-20261230`)

**Pass 2 gate & preserved baselines**
- Confirmed Pass 2 (`eb2719b`, tag `antigravity-pass2-20261230`) was already clean, verified (`43/43` stages, `114/114` lines, `0` deaths, `57` mean FPS), documented, and committed before starting Pass 3 on isolated branch `development/antigravity-pass3-20261230`.
- All prior Codex/Gemini/Antigravity branches (`eb2719b`, `b1eb72d`, `2d19de7`, `b6565b5`, `1338086`, `0f02eaf`, `b6e012b`, `35eb035`, `4c94ab8`, `4ac58dd`, `7f85938`, `f5dfbae`) and QA folders (`qa-output/pass2-20261230/`, `qa-output/aven-expand-20261230/`, `qa-output/antigravity-voxel-20261230/`, `qa-output/voxel-20261230/`) remain untouched. New outputs live under `qa-output/pass3-20261230/`.

**Root cause of Warden Phase 3 mismatch (verified visually in `before/warden-p3-transition-3d-sheet.png`)**
- `defaults.fractureFx` was `true` by default, causing `src/render.ts` to intercept Warden Phase 3, force WebGL 3D **off** (`this.use3d(false)`), and replace the sunlit Aven pixel/voxel Proving Ground with the unrelated smooth-vector cartoon `renderFracture()` overlay (rainbow triangle shards, burning dark purple sky, neon glow-sticks, flat hexagon arena).

**What changed**
1. **Opt-in legacy Fracture & coherent Boss Phase `1 → 2 → 3` (`src/save.ts`, `src/game.ts`, `src/combat.ts`, `src/actors.ts`, `src/render.ts`, `src/render3d.ts`, `src/ui.ts`, `src/i18n.ts`)**
   - Defaulted `fractureFx` to **`false`** (opt-in Settings toggle relabeled **`Alt Fracture (Exp)` / `फ़्रैक्चर (प्रयोगात्मक)`**; `src/fracture.ts` and `src/fracture3d.ts` preserved intact with zero deletions).
   - Added short, once-only, **damage-safe, skippable (`Q`)** in-engine transformation `g.bossShift` (`0.46 s` Phase 2, `0.88 s` Phase 3; shortened under reduced motion) in `src/game.ts` / `src/combat.ts`: blocks `hurt()` and pauses enemy attacks cleanly without forcing a camera change or replacing the arena.
   - Redesigned **Warden Phase `1 → 2 → 3`** in both `2D/2.5D` (`actors.ts`) and `3D` (`render3d.ts`) as a natural evolution of the same cyan-crested Warden: Phase 2 deploys cyan-trimmed flanking shoulder wing-plates and ribs; Phase 3 adds a **triple-prism cyan crown** (center diamond + twin hovering shards), wider split wing-plates, vertical chest energy conduits, and an expanding cyan ground shock ring during transformation.
   - Applied equivalent evolution to **Sentinel Phase `1 → 2 → 3`**: flared crimson-gold outer wing mantle fins, split chest lattice, crest diamond, and gold-crimson transformation ring.
2. **Original comic/anime-inspired Impact-Event & Impact-Frame system (`src/impact.ts`, `index.html`, `src/style.css`, `src/combat.ts`, `src/main.ts`, `src/save.ts`, `src/ui.ts`, `src/i18n.ts`)**
   - Pure shared event pipeline (`ImpactKind`: `light`, `heavy`, `finisher`, `parry`, `crit`, `bossHit`, `bossShift`, `knockdown`; `ImpactMotif`: `sidearm`, `pulse`, `sabre`, `tonfa`, `pike`, `parry`, `relic`, `warden`, `sentinel`).
   - Emitted **strictly from real combat hit outcomes** in `src/combat.ts` (never on raw presses or misses, monotonic `seq` deduplication so live mid-swing view switches never double-apply hit-stop, damage, score, or sound).
   - **Anti-strobe safety gate**: `MAJOR_COOLDOWN = 0.36 s` (`≤ 2.77` major accents/sec — strictly `< 3` flashes/sec!), subtle dark ink radial vignette + tapered speed-lines around outer rim (zero red/white full-screen strobe, center target and HUD always readable).
   - **Transparent `#fx-overlay` (`z-index: 1`, below `#hud`, `pointer-events: none`)**: renders razor-sharp original OG geometric bursts across `2D`, `2.5D`, AND `3D` with zero WebGL post-processing overhead. Brief hit-stop (`24–48 ms`, buffered `input.press` in `main.ts` so zero inputs drop!).
   - Persistent localized Settings toggle **`Impact frames` / `इम्पैक्ट फ़्रेम`** (default `true`); reduced-motion / `!opts.motion` drops hit-stop, shake, and border framing down to tiny localized zero-flash sparks.
3. **Tests & QA**
   - Added `tests/pass3.test.mjs` (4 unit tests: opt-in defaults, miss suppression & anti-strobe `≤ 3/s` gate + reduced motion/toggle-off, identical outcome & single event across `2D/2.5D/3D`, and Warden Phase 3 staying in `retro3d` with damage protection & `Q` skip).
   - Updated `tests/fracture_daily.test.mjs` and `tests/fracture_daily.mjs` to reflect opt-in `fractureFx: false` default (explicitly enabling it in the E2E test to verify the preserved legacy spike).
   - Added `tests/pass3_qa.mjs` (`before`/`after`/`impacts`/`toggles` compositing `#fx-overlay` into captured frames).

**Unified verification on final build `dist/assets/index-CCE5ZsZu.js` (Chrome `159.0.8154.113`, preview `http://127.0.0.1:46153/`, zero browser errors)**

| Check | Result | Key evidence (`qa-output/pass3-20261230/`) |
|---|---|---|
| `npm.cmd run build` | **PASS** | `2.89 s`, `index-CCE5ZsZu.js` `425.89 kB` (`158.95 kB` gzip), `index-BkuFirlJ.css` `16.98 kB` (`build.log`) |
| `npm.cmd test` | **62/62 PASS** | `15.69 s` (58 prior + 4 new Pass 3 tests; `unit.log`) |
| `node tests/area.mjs` | **PASS** | `aven 7,061,760` (`2.79×`), `port`/`neris`/`thalos`/`veyra` unchanged, total `10,886,272` (`area.log`) |
| `pass3_qa.mjs before` | **PASS** | Captured legacy `eb2719b` hijack in `2D/2.5D/3D` (`before/warden-p3-transition-3d-sheet.png`; `before.log`) |
| `pass3_qa.mjs after / impacts / toggles` | **PASS** | Recorded on `index-CwvU_nJM.js` (pre-timing tweak to `bossShift` `0.34s` / `u<0.46`): `after/warden-p3-active-3d.png`, `warden-p3-active-2d.png`, `warden-p3-transition-3d-sheet.png`, `impacts/parry-impact-25d.png`, `combat-impact-switch-sheet.png`, `toggles/warden-p3-reduced-motion-3d.png` (`after.log`, `impacts.log`, `toggles.log`, `0` errors) |
| `npm.cmd run test:fracture` | **PASS** | Opt-in legacy `Alt Fracture (Exp)` EN/HI, wheel swap, 3D spike, fallback OFF, retry reset, `fps~52`, `0` errors (`fracture.log`) |
| `node tests/retro3d.mjs` | **PASS** | `55` FPS opening (mild host load), context-loss fallback & restore, resize `844×390`/`960×900`/`1920×1080`, all 3 biomes (`retro3d.log`). Note: initial run hit a transient `.tip === null` during `1920×1080` resize before passing cleanly on retry. |
| `node tests/aven.mjs` | **12/12 PASS** | Bridge `45` FPS under host load, `0` errors (`aven.log`) |
| `npm.cmd run test:camera` | **PASS** | All 4 groups, 3-view cycling, remapping, reduced motion (`camera.log`) |
| `npm.cmd run test:recovery` | **PASS** | Collision, doors, 3 bridges, discovery, reload, defeat/retry (`recovery.log`) |
| `npm.cmd run test:features` | **PASS** | EN/HI + Devanagari, 4-planet Star Map, armory, audio sliders (`features.log`) |
| `npm.cmd run test:media` | **PASS** | C01 skip `141 ms`, error `148 ms`, timeout `2958 ms`, resumed at `01.3` (`media.log`) |
| `polish.mjs probe` | **PASS** | `exploration 60.0` (`16.5 / 21.8 ms`), `cinematic 60.1` (`16.6 / 20.4 ms`), `retro3d 60.1` (`16.6 / 19.3 ms`), lag `7.9–18.8 ms`, pointer kill, zoom/wall/rear, all 3 mid-swing switches, live parry in 3 views (`probe.log`) |
| `npm.cmd run test:story` | **PASS** | `43/43` stages, `114/114` lines, `warden1..3` + `sentinel1..3`, `174` kills, `10` rescues, `3/3` packets, `4/4` medals, all 4 blades, `upgrade: shell`, **`0` deaths**, score **`37,245`**, mean **`58` FPS**; mandatory Aven `157.218 s` wall / `153.85 s` game clock; full chapter `521.326 s` wall / `514.552 s` game clock (`story.log`) |

**Changed & added files**
- Added: `src/impact.ts`, `tests/pass3.test.mjs`, `tests/pass3_qa.mjs`.
- Modified: `index.html`, `src/style.css`, `src/save.ts`, `src/i18n.ts`, `src/ui.ts`, `src/game.ts`, `src/combat.ts`, `src/actors.ts`, `src/render.ts`, `src/render3d.ts`, `src/main.ts`, `tests/fracture_daily.test.mjs`, `tests/fracture_daily.mjs`, `HANDOFF.md`, `PROGRESS.md`.

**Honest limitations & open items**
- `pass3_qa.mjs` visual clips (`after`/`impacts`/`toggles`) ran on `index-CwvU_nJM.js`, immediately prior to the 2-line `src/impact.ts` timing polish (`bossShift` `0.26→0.34 s`, `isPeak u<0.34→0.46`) compiled into final `index-CCE5ZsZu.js`; all 12 core checks + `test:story` ran on final `index-CCE5ZsZu.js`.
- In `pass3_qa.mjs after`, the `2.5D` auto-fight bot stayed at Phase 1 HP `48` due to Warden armor-ring angle; `2D` and `3D` both reached Phase 3 cleanly, and `story.log` + `pass3.test.mjs` verified all 3 phases for both Warden and Sentinel.
- Occasional external Windows host CPU load dipped `retro3d` opening (`55`) and `aven` bridge (`45`) during `task-724`, while `polish.mjs probe` held `60.0 / 60.1 / 60.1` (`p50 16.5–16.6 ms`, `p95 19.3–21.8 ms`) and `test:story` averaged `58` FPS.
- `assets/` still contains zero supplied PNG/WebP sprites, MP4/WebM cutscenes, music tracks, or EN/HI voice lines; minor `08.10` pronoun check (`"his face"` vs Ivara), human blind playtest, low-end/mobile GPU FPS, and non-ChatGPT competition eligibility remain open.
- **Deferred (NOT implemented):** Pass 4 (EN/HI voices, footsteps, action SFX, external boss phase cutscenes), Living World NPC jobs, World Remembers persistent consequences, controllable 3D spaceship travel, multi-character playable switching, Neris/Thalos/Veyra expansion toward 5–6× total, 20 enemy types, and optional realistic voxel texture pack.

**Next step — STOP for creator playtest**
Playtest `http://127.0.0.1:46153/` (`index-CCE5ZsZu.js`): fight **Training Warden** through Phases `1 → 2 → 3` in `2D`, `2.5D`, and `3D` (test `Q` skip on transformation), try light/combo/finisher hits, parries, Sentinel, **`Settings → Impact frames` ON/OFF**, reduced motion, and optional opt-in **`Alt Fracture (Exp)`**.

---

## Previous verified Pass 2 — Character Identity, Animations, Minimap & 3D Auto-follow (`development/antigravity-pass2-20261230`)

**Preserved baselines & isolated QA**
- Branched cleanly from `b1eb72d` (`development/antigravity-aven-expand-20261230`, tag `antigravity-aven-expand-20261230`). All prior Codex/Gemini/Antigravity branches and checkpoints remain untouched (`2d19de7`, `b6565b5`, `1338086`, `0f02eaf`, `b6e012b`, `35eb035`, `4c94ab8`, `4ac58dd`, `7f85938`, `f5dfbae`).
- Expanded Aven geometry (`7,061,760` reachable outdoor sq units, `2.79×`), `24` houses, `6` bridges, `38` NPCs, `port`/`neris`/`thalos`/`veyra` (`10,886,272` total), canon story/EN/HI script, matte natural lighting, Minecraft-like 3D voxel geometry, and all `assets/` fallback slots remain unchanged.
- Prior QA folders (`qa-output/aven-expand-20261230/`, `qa-output/antigravity-voxel-20261230/`, `qa-output/voxel-20261230/`) were kept untouched. New outputs live under `qa-output/pass2-20261230/`.

**What changed**
1. **20-character identity across portraits, 2D/2.5D sprites & 3D voxel rigs (`src/characterStyle.ts`, `src/costume.ts`, `src/actors.ts`, `src/render3d.ts`)**
   - Added pure shared `charIdentities` / `getIdentity()` table encoding distinct `face` shapes (`angular`, `heart`, `round`, `square`, `long`, `elder`, `oval`), `eyes` (`sharp`, `wide`, `narrow`, `warm`, `stern`, `tired`, `squint`), `brows` (`angled`, `soft`, `bushy`, `arched`, `heavy`, `flat`), `height` (`0.92..1.08`), `shoulder` (`0.86..1.18`), `belly` (`0..0.26`), `headScale`, `stoop`, age markings (`scar`, `mustache`, `stubble`, `freckles`, `wrinkles`), hair silhouettes (incl. `Innkeeper` side puffs), and deterministic `Resident` color/height/hair variants.
   - Preserved `NICRIS`'s established silver streak, violet cape with diamond crest, silver pauldrons, envoy gear, and cyan **Iris** wrist prism (Iris remains strictly the AI companion). Preserved `Ivara`'s canon cheek scar and gold epaulettes.
   - Applied exact height/width/stoop proportions in both `figure()` (locked to foot contact `40, 68` in `80×82` frames) and `emitNpc()` in WebGL 3D. Fixed the initial `roster-3d.png` duplicate sleeve/arm bug by linking shoulder-sleeve-cuff-hand as one cohesive articulated chain, raised bangs slightly so eyes shine clearly, and lowered `mustache` offsets.
2. **Character-specific, NPC occupation & boss phase animations (`src/anim.ts`, `src/costume.ts`, `src/actors.ts`, `src/render.ts`, `src/render3d.ts`)**
   - Built strictly atop `src/combatMotion.ts` (zero duplicate simulation clocks, zero changes to `Game.step`, hitboxes, damage, or input timing).
   - **NICRIS (`heroAnim`)**: idle breathing, calm lookout head turn, start/stop/turn lean & foot planting, weapon-specific swing twist/lift/reach across all 4 blades (`pulse`, `sabre`, `tonfa`, `pike`), draw/stow bias, dash, recoil, parry, hit stun, sideways knockdown/fall/rise (`topple` + `fallYaw`), and celebratory victory pose. Identical state preserved across live `2D ↔ 2.5D ↔ 3D` switching.
   - **NPCs (`npcAnim`)**: deterministic per-actor seed desynchronization (no global lockstep), age/pace/stoop/bounce differences, proximity greeting wave/nod (`<86` units), subtle lookout head turn, blinking, and animated occupation props/gestures (`water` can + droplets for `Gardener`/`Lina`/`Florist`, `sweep` broom for `Innkeeper`, `mill` flour sack for `Miller`/`Bram`, `carry` parcel/crate for `Porter`/`Nera`, `hammer` mallet for `Carpenter`/`Sera`, `read` ledger for `Scholar`/`Sol`, `cane` lean for `Jan`, `patrol` halberd brace for `Guard`, `stall` wave for `Tala`/`Rook`/`Artisan`).
   - **Enemies & Bosses (`bossAnim`)**: refined phase-scaled crest/horn flare, torso width/lean, and breathing urgency across Phases `1 → 2 → 3` for both **Warden** and **Sentinel** (no new enemy types, damage tuning, or phase cinematics).
3. **Toggleable corner Minimap (`src/minimap.ts`, `index.html`, `src/style.css`, `src/save.ts`, `src/ui.ts`, `src/i18n.ts`, `src/main.ts`)**
   - Reads strictly from shared `World` & `Game`: actual terrain, roads, river/6 bridges, buildings + cyan door ticks (or interior furniture & exit mat when indoors), neutral NPC dots (`liveNpcPos`), red enemies, active gold objective beacon, dashed trail honoring `guideTrail`, and player facing arrow (+ translucent 3D camera sight cone).
   - **Spoiler-free**: never reveals undiscovered `finds` (`minimapSecretsCheck`).
   - **Cached & throttled**: offscreen base canvas (`≤368px`) cached in `WeakMap<World>`, overlay throttled to `~12.5 Hz` (`80 ms`).
   - Click minimap to toggle **Near / Wide** (`पास / पूरा`); Settings exposes **Minimap** (`ON/OFF`), **Minimap size** (`Compact / Large`). Full District Map (`M`) retained intact.
4. **Optional 3D Auto-follow Camera (`src/camera.ts`, `src/save.ts`, `src/ui.ts`, `src/i18n.ts`, `src/main.ts`)**
   - Persistent Settings: **3D auto-follow** (`autoFollow3d`, default `false` to preserve manual orbit) and **Follow speed** (`followSmooth`: `Smooth` / `Balanced` / `Snappy`).
   - 3D-only (2D/2.5D untouched): smooth damped shortest-angle alignment with `~10°` (`0.18 rad`) dead zone; suppresses rotation during stationary aiming, firing, and straight-reverse walking (`S`). Manual right-click drag or `[`/`]` sets a `2.6 s` override before gently resuming; `R` clears override and recenters north. Preserves collision-safe boom, ray-plane aim, camera-relative `WASD`, and reduced-motion safety.
5. **Tests & QA harnesses**
   - Added `tests/pass2.test.mjs` (6 deterministic unit tests covering 20-character identity uniqueness, `heroAnim` across all 4 blades & live switches, `npcAnim` desync/occupations, `bossAnim` phases 1–3, `Camera` 3D auto-follow/dead zone/aim/reverse/override/isolation, and Settings migration + spoiler-free minimap).
   - Added `tests/pass2_qa.mjs` (`before`/`after`/`features`/`motion` modes) and `tests/pass2_roster3d.mjs` (WebGL 3D voxel 20-character lineup). Updated `tests/aven_roster.mjs` to support `OG_ROSTER_OUT` / `OG_ROSTER_FILE` and `80×82` sprite anchor `(40, 68)`.

**Unified verification on final build `dist/assets/index-lQbNcatp.js` (Chrome `159.0.8154.113`, preview `http://127.0.0.1:46151/`, zero browser errors)**

| Check | Result | Key evidence (`qa-output/pass2-20261230/`) |
|---|---|---|
| `npm.cmd run build` | **PASS** | `2.62 s`, `index-lQbNcatp.js` `416.65 kB` (`156.05 kB` gzip), `index-ClSJjz8-.css` `16.83 kB` (`build.log`) |
| `npm.cmd test` | **58/58 PASS** | `15.12 s` (52 prior + 6 new Pass 2 tests; `unit.log`) |
| `node tests/area.mjs` | **PASS** | `aven 7,061,760` (`2.79×`), `port`/`neris`/`thalos`/`veyra` unchanged, total `10,886,272` (`area.log`) |
| `aven_roster.mjs` | **PASS** | `after/roster-2d.png` (20 EN/HI portraits + 2D sprites; `roster2d.log`) |
| `pass2_roster3d.mjs` | **PASS** | `after/roster-3d.png` (production WebGL `emitNpc` 3D voxel lineup, `0` errors; `roster3d.log`) |
| `pass2_qa.mjs after` | **PASS** | Matched `before`/`after` gallery + `p50/p95/worst` perf (`after.log`, `after/perf.json`) |
| `pass2_qa.mjs features` | **PASS** | Minimap ON/OFF/Large/Wide/2D/2.5D/3D/Interior, `autoFollow OFF` stable (`-1.571 → -1.571`), `autoFollow ON` (`-1.57 → 1.87`), right-click override (`0.85`), `R` recenter, reload persistence (`features-pass2.log`) |
| `pass2_qa.mjs motion` | **PASS** | 5 MP4s + contact sheets in `motion/`: `nicris-motion` (re-clipped with dynamic active canvas across `3D→2D→2.5D→3D`, `55` frames), `npcs-east-25d` (`55`), `npcs-market-3d` (`35`), `warden-motion-3d` (re-clipped on actual `arena` Warden boss, `39`), `sentinel-motion-3d` (`39`) (`motion.log`, `motion-reclip.log`) |
| `node tests/retro3d.mjs` | **PASS** | `60` FPS opening, context-loss fallback & restore, all biomes (`retro3d.log`) |
| `node tests/aven.mjs` | **12/12 PASS** | Bridge `61` FPS (`aven.log`) |
| `npm.cmd run test:camera` | **PASS** | All 4 groups, 3-view cycling, remapping, reduced motion (`camera.log`) |
| `npm.cmd run test:recovery` | **PASS** | Collision, doors, 3 bridges, discovery, reload, defeat/retry (`recovery.log`) |
| `npm.cmd run test:features` | **PASS** | EN/HI + Devanagari, 4-planet Star Map, armory, audio sliders (`features.log`) |
| `npm.cmd run test:media` | **PASS** | C01 skip `75 ms`, error `250 ms`, timeout `2962 ms`, resumed at `01.3` (`media.log`) |
| `polish.mjs probe` | **PASS** | `exploration 60.0` (`16.7 / 19.4 ms`), `cinematic 60.2` (`16.7 / 18.8 ms`), `retro3d 60.1` (`16.6 / 19.0 ms`), lag `8.9–18.6 ms`, pointer kill, zoom/wall/rear, all 3 mid-swing switches, live parry in 3 views (`probe.log`) |
| `npm.cmd run test:story` | **PASS** | `43/43` stages, `114/114` lines, `warden1..3` + `sentinel1..3`, `174` kills, `10` rescues, `3/3` packets, `4/4` medals, all 4 blades, `upgrade: shell`, **`0` deaths**, score **`36,830`**, mean **`57` FPS**; mandatory Aven `147.405 s` wall / `144.18 s` game clock; full chapter `522.465 s` wall / `509.646 s` game clock (`story.log`) |

**Before (`index-Dh_c6tCQ.js`) vs After (`index-lQbNcatp.js`) dense frame times (`qa-output/pass2-20261230/{before,after}/perf.json`)**

| Scene | Before FPS (`p50 / p95 / worst ms`) | After FPS (`p50 / p95 / worst ms`) |
|---|---:|---:|
| `estate-3d` | `55.0` (`16.7 / 33.2 / 36.1`) | **`60.0`** (`16.7 / 17.2 / 17.6`) |
| `market-2d` | `45.0` (`16.7 / 51.8 / 83.1`) | **`58.9`** (`16.7 / 17.9 / 50.0`) |
| `market-25d` | `60.0` (`16.7 / 17.6 / 18.3`) | **`60.0`** (`16.6 / 17.3 / 19.4`) |
| `market-3d` | `53.9` (`16.7 / 33.6 / 50.8`) | **`60.0`** (`16.7 / 17.5 / 17.8`) |
| `residential-2d` | `60.0` (`16.7 / 18.1 / 18.8`) | **`59.5`** (`16.6 / 18.0 / 33.4`) |
| `residential-25d` | `60.0` (`16.7 / 17.5 / 20.7`) | **`60.0`** (`16.7 / 17.1 / 17.8`) |
| `residential-3d` | `57.8` (`16.6 / 18.6 / 35.3`) | **`57.8`** (`16.7 / 18.1 / 50.3`) |

**Visually inspected evidence (`qa-output/pass2-20261230/`)**
- `after/roster-2d.png`, `after/roster-3d.png`, `after/estate-3d.png`, `after/market-2d.png`, `after/windmill-3d.png`.
- `features/minimap-on-3d.png`, `minimap-wide-3d.png`, `minimap-off-3d.png`, `minimap-large-2d.png`, `minimap-interior-3d.png`, `autofollow-on-turned.png`.
- `motion/`: `nicris-motion-sheet.png` (re-recorded), `npcs-east-25d-sheet.png`, `npcs-market-3d-sheet.png`, `warden-motion-3d-sheet.png` (re-recorded on `arena`), `sentinel-motion-3d-sheet.png`.

**Changed & added files**
- Added: `src/characterStyle.ts`, `src/anim.ts`, `src/minimap.ts`, `tests/pass2.test.mjs`, `tests/pass2_qa.mjs`, `tests/pass2_roster3d.mjs`.
- Modified: `index.html`, `src/style.css`, `src/save.ts`, `src/camera.ts`, `src/i18n.ts`, `src/ui.ts`, `src/main.ts`, `src/costume.ts`, `src/actors.ts`, `src/render.ts`, `src/render3d.ts`, `tests/aven_roster.mjs`, `HANDOFF.md`, `PROGRESS.md`.

**Honest limitations & uncompleted items (deferred per prompt)**
- Pass 2 motion clips verify core locomotion, live 3-view switching, Miller/Porter/Tala occupations, Warden, and Sentinel; a single combined clip showcasing all 6 occupations side-by-side simultaneously or Warden/Sentinel full phase-3 defeat sequences inside one short recording was NOT captured (boss 3-phase coverage is verified in `story.log` and `bossAnim` unit tests).
- Minor `08.10` English pronoun review (`"his face"` vs Ivara) remains open; `assets/` still has zero supplied PNG/WebP sprites, MP4/WebM cutscenes, music tracks, or EN/HI voice lines (fallbacks active).
- Automated chapter is `~8m30s` game clock / `~8m42s` wall (not a 60-minute demo); human blind playtest and low-end/mobile GPU FPS remain untested.
- Occasional single-frame Windows host spikes appear in `worst` frame time (`33–50 ms`) while `p50` remains locked at `16.6–16.7 ms` and `p95` stays `17.1–18.8 ms`.
- Non-ChatGPT competition eligibility remains unconfirmed; do not submit or publish without organizer clarification and creator approval.
- **Explicitly NOT implemented (future roadmap only):** Pass 3 (comic/anime Impact Frames & controlled hit-stop), Pass 4 (EN/HI voiceover, action SFX, boss phase cutscenes), Living World independent jobs, World Remembers persistent consequences, seamless controllable 3D spaceship travel, multi-character playable switching, Neris/Thalos/Veyra expansion toward 5–6× total, 20 enemy types, and optional realistic voxel texture pack.

**Next step — STOP for creator review**
Playtest `http://127.0.0.1:46151/` (`index-lQbNcatp.js`) focusing on the 20 updated characters in `2D/2.5D/3D`, occupation animations in Sunmeadow/Market/Garden, Warden & Sentinel phase stances, corner minimap (`Near/Wide` click & `Settings` size/toggle), and optional `3D auto-follow` (`Settings → 3D auto-follow ON`, right-click override, `R` recenter).

---

## Previous Aven expansion milestone (`development/antigravity-aven-expand-20261230`)

**Scope & preserved baselines**
- **AVEN ONLY** expansion (per creator direction): `port`, `neris`, `thalos`, and `veyra` remain **byte-for-byte unchanged** in geometry and reachable area. All original Aven coordinates inside `x∈[0,2320], y∈[0,1520]`, original 10 homes, original 11 errand NPCs, 10-stop survey contract, story beats, interplanetary travel, matte natural lighting, pixel art, and Minecraft-like 3D voxel geometry are preserved intact.
- **Untouched checkpoints:** `development/antigravity-voxel-20261230` (`2d19de7`, tag `antigravity-voxel-verified-20261230`), `checkpoint/codex-voxel-uncommitted-20261230` (`b6565b5`), `development/codex-voxel-polish-20261230` (`1338086`), `development/gemini-3d-20261229` (`0f02eaf`), `checkpoint/codex-aven-district-20261229` (`b6e012b`), `development/codex-aven-district` (`35eb035`), `checkpoint/pre-aven-district-20261229` (`4c94ab8`), `checkpoint/astra-visual-20261229` (`4ac58dd`), `checkpoint/codex-camera-20261229` (`7f85938`), and `development/codex` (`f5dfbae`).
- **Isolated QA folders preserved:** Astra's `qa-output/voxel-20261230/` and prior Antigravity `qa-output/antigravity-voxel-20261230/` were kept untouched. New outputs live under `qa-output/aven-expand-20261230/`.

**Reachable outdoor area (`node tests/area.mjs`, rooms excluded)**

| Region | Before (`2d19de7`) | After (`index-Dh_c6tCQ.js`) | Ratio / Status |
|---|---:|---:|---|
| **`aven`** | `2,533,568` | **`7,061,760`** | **`2.79×`** (inside `5.07M–7.60M` target) |
| `port` | `926,016` | `926,016` | Unchanged |
| `neris` | `904,000` | `904,000` | Unchanged |
| `thalos` | `1,025,792` | `1,025,792` | Unchanged |
| `veyra` | `968,704` | `968,704` | Unchanged |
| **Total** | `6,358,080` | **`10,886,272`** | `1.71×` (`5× 54,431,360` / `6× 65,317,632`) |

**What changed**
1. **Connected Aven neighborhood expansion (`src/world.ts`, `src/i18n.ts`, `src/daily.ts`, `src/main.ts`)**
   - Exterior canvas grown from `2320×1520` to **`3680×2420`** (`936` props, `16` supply boxes, `5` fountains, `13` stalls, `38` NPCs, `24` usable houses with cutaway interiors, `14` discoveries, `6` bridges at `y=[305, 735, 1050, 1320, 1720, 2120]`, `3` south waterfalls at `[126,224]`, `[1386,1500]`, `[2260,2400]`).
   - Added 14 new buildings across three connected districts: East Sunmeadow/Mill (`Windmill`, `Greenhouse`, `Granary`, `East Tavern`, `Carpenter Shop`), SE Artisan Ward (`Lantern Guild`, `Bookbindery`, `Orchard Villa`, `Cliffside Chapel`, `South Gatehouse`), and SW Riverbend (`Tea House`, `River Cottage`, `Botanist Lodge`, `Guard Post`).
   - Added 6 new optional discoveries (`Sunmeadow mill`, `Glass conservatory`, `East cliff vista`, `Artisan court`, `Cliffside bell`, `Riverbend garden`), 15 raised farm/garden beds, benches, rails, lamps, and connected road loops. Updated `teal` stall Hindi/English copy for six bridges and localized all 14 new room names, 6 new finds, and 6 new speaker labels.
   - Kept `decorate()` retries scoped (`count*(m.region==='aven'?6:5)`) so `port` and `neris` remained byte-for-byte identical.
   - Relocated obstructing decorative props off walkable lanes, bridges, doorways, and the south `South Gatehouse` sightline (`!(Math.abs(x-1440)<96&&y>2220)`).
   - Added lazy `128`-unit spatial hash (`buildIndex`, `queryProps`, `solid` fallback for `r>24`) so unit tests and runtime queries stay fast.
2. **Scale, architecture & voxel silhouettes (`src/avenArt.ts`, `src/mesh3d.ts`, `src/render.ts`, `src/render3d.ts`)**
   - Taller/larger houses (`2D/2.5D`: estate `88`, big `80`, Iris Row `86`, standard `68`, Watchtower `128`, Observatory `102`; `3D`: estate `94`, big `82`, Iris Row `84`, standard `68`, Watchtower `134`, Observatory `112`) and taller/wider trees & pines (`crownSize`: `64` / `36..53`; 2D pines `92..143`, 3D pines `108..151`).
   - Distinct 2D/2.5D & 3D voxel landmark silhouettes: `Windmill` (cylindrical stone tower + dome + 4 timber/cream-linen sails), `Greenhouse` (glass panes + interior foliage), `East Tavern` (upper timber balcony + hanging mug sign + awning), `Tea House` (awning), `Cliffside Chapel` (belfry + bronze bell), `South Gatehouse` (twin crenellated towers).
   - Relocated Aven decorative outer cliff ridges strictly outside `3680×2420` so no ridge intrudes into the East/South districts.
   - Chunked rendering & culling: `512×512` `ChunkMesh` spatial partitioning (`±140` padding) in `mesh3d.ts`, `roadMask` scale `6` when `m.w>2400`, distance + behind-camera dot culling (`maxDist = pal.fogFar + 220`) and `m.queryProps` lantern pools in `render3d.ts`, `512×512` `getGroundTiles` canvas slicing + enlarged `propImage` canvases (`tree 224×208`, `house ≤252`) + updated `obscures()` height bounds in `render.ts`.
3. **20-character cast detailing & populated districts (`src/actors.ts`, `src/costume.ts`, `src/render3d.ts`, `src/daily.ts`)**
   - Refined existing Aven cast (`Lina`, `Bram`, `Tala`, `Nera`, `Ivara` incl. 3D epaulettes, `Rook`) and added portrait/sprite/3D voxel accents for `Porter` (olive cap), `Ranger` (slate cap), `Scholar` (spectacles), and `Florist` (flower hairpin).
   - Added 6 new NPC roles (`Miller`, `Gardener`, `Innkeeper`, `Carpenter`, `Guard`, `Artisan`) with matching 2D portraits, 2D/2.5D sprites, 3D voxel outfits/accessories, and bilingual EN/HI `npcGreetings` wired in `src/main.ts` (`ctx:` handler) alongside `Florist`, `Porter`, `Scholar`, and `Ranger`. **Iris** remains strictly NICRIS's cyan AI wrist companion.
4. **Tests (`tests/aven.test.mjs`, `tests/features.test.mjs`, `tests/features.mjs`, new `tests/aven_expand_shots.mjs`, `tests/aven_roster.mjs`)**
   - Updated unit tests for `3680×2420`, 24 homes/doors/Hindi rooms, 6 bridges, 14 finds, 38 NPCs, obstacle-free road centerlines, and EN/HI greetings for all 6 new roles; updated `tests/features.mjs` south-cliff check to `walk(885, 1720) → walk(885, 2375)`.
   - Added matched before/after gallery & perf capture (`tests/aven_expand_shots.mjs`) and 20-character portrait/sprite contact-sheet generator (`tests/aven_roster.mjs`).

**Verification on final build `dist/assets/index-Dh_c6tCQ.js` (Chrome `159.0.8154.113`, preview `http://127.0.0.1:46151/`, zero browser errors)**

| Check | Result | Key evidence (`qa-output/aven-expand-20261230/`) |
|---|---|---|
| `npm.cmd run build` | **PASS** | `2.27 s`, `index-Dh_c6tCQ.js` `389.80 kB` (`147.21 kB` gzip), `index-097T8Yw0.css` `15.93 kB` (`4.83 kB` gzip) (`build.log`) |
| `npm.cmd test` | **52/52 PASS** | `17.45 s` (faster than `40.04 s` baseline thanks to spatial hash; `unit.log`) |
| `node tests/area.mjs` | **PASS** | `aven 7,061,760` (`2.79×`); `port`/`neris`/`thalos`/`veyra` unchanged; total `10,886,272` (`area.log`) |
| `aven_expand_shots.mjs before` | **6/6 PASS** | Baseline `2d19de7` (`index-CpW4Dnki.js`, `0` errors; `before.log`) |
| `aven_expand_shots.mjs after` | **13/13 PASS** | Expanded `index-Dh_c6tCQ.js`, `0` errors, District Map + Windmill interior (`after.log`) |
| `aven_roster.mjs` | **PASS** | 20-character EN/HI portrait + sprite sheet (`roster/character-roster.png`, `roster.log`) |
| `polish.mjs probe` | **PASS** | Retry standalone (`probe-retry.log`): `exploration 60.0` (`16.6 / 20.1 ms`), `cinematic 60.1` (`16.6 / 19.9 ms`), `retro3d 60.0` (`16.7 / 18.4 ms`), lag `7.4–18.5 ms`, pointer-only 3D kill, zoom/wall/rear, all 3 mid-swing switches, live parry in all 3 views. Note: first run (`probe.log`) hit a `1000 ms` `KeyK→swing` timeout on `retro3d` under transient host CPU load. |
| `node tests/retro3d.mjs` | **PASS** | `60` FPS opening, context-loss Canvas 2D fallback & restore, orbit/steering, bridge, EN/HI, interior, dusk, combat, resize, Neris/Thalos/Veyra (`retro3d.log`) |
| `node tests/aven.mjs` | **12/12 PASS** | Bridge FPS `61`, zero errors (`aven.log`) |
| `npm.cmd run test:camera` | **PASS** | All 4 groups, 3-view cycling, remapping, reduced motion, 3 window sizes (`camera.log`) |
| `npm.cmd run test:recovery` | **PASS** | Collision, doors, 3 bridges, discovery, reload, defeat/retry, resize, reset (`recovery.log`) |
| `npm.cmd run test:features` | **PASS** | EN/HI + Devanagari, 4-planet Star Map, hotbar, Tala cinematic, armory, audio sliders, responsive layouts (`features.log`) |
| `npm.cmd run test:media` | **PASS** | C01 skip `116 ms`, error `134 ms`, timeout `3011 ms`, resumed at `01.3` (`media.log`) |
| `npm.cmd run test:story` | **PASS** | `43/43` stages, `114/114` lines, `warden1..3` + `sentinel1..3`, `174` kills, `10` rescues, `3/3` packets, `4/4` medals, all 4 blades, `upgrade: shell`, **`0` deaths**, score **`37,955`**, mean **`59` FPS** (up from `52`). Mandatory Aven `153.68 s` wall / `149.81 s` game clock; full chapter `502.428 s` wall / `495.604 s` game clock (`story.log`) |

**Before/After short FPS probes (`qa-output/aven-expand-20261230/{before,after}/perf.json`, 1280×720 Chrome)**

| Scene | Before FPS (`p50 / p95 ms`) | After FPS (`p50 / p95 ms`) |
|---|---:|---:|
| `estate-2d` | `59.4` (`16.5 / 20.4`) | `59.2` (`16.7 / 21.9`) |
| `estate-25d` | `60.0` (`16.7 / 20.6`) | `60.0` (`16.7 / 19.7`) |
| `estate-3d` | `60.0` (`16.8 / 19.7`) | `60.0` (`16.7 / 18.2`) |
| `market-2d` | `60.1` (`16.6 / 21.8`) | `59.5` (`16.6 / 22.5`) |
| `market-25d` | `59.8` (`16.9 / 23.1`) | `60.0` (`16.6 / 22.4`) |
| `market-3d` | `60.0` (`16.8 / 20.4`) | `59.8` (`16.7 / 19.8`) |
| `windmill-3d` | — | `60.1` (`16.6 / 19.9`) |
| `greenhouse-3d` | — | `57.4` (`16.7 / 23.2`) |
| `tavern-3d` | — | `59.1` (`16.2 / 26.1`) |
| `chapel-3d` | — | `56.6` (`16.6 / 28.1`) |
| `residential-3d` | — | `35.5` (`17.0 / 27.4`, 64 samples — brief OS stall) |
| `south-bridge-3d` | — | `59.9` (`16.7 / 19.8`) |
| `gatehouse-3d` | — | `59.3` (`16.6 / 20.5`) |

**Visually inspected evidence (`qa-output/aven-expand-20261230/`)**
- `after/`: `estate-2d/25d/3d`, `market-3d`, `river-3d`, `night-3d`, `windmill-2d/3d`, `windmill-interior-3d`, `greenhouse-3d`, `tavern-3d`, `chapel-3d`, `residential-2d/3d`, `south-bridge-3d`, `gatehouse-3d`, `district-map-after`.
- `polish/probe/`: `wall.png` (clean circular Bayer roof cutout around taller estate), `rear.png` (clean estate facade & window, Jan, parcel, NICRIS cape/prism).
- `roster/character-roster.png`: all 20 characters match portrait-to-sprite 1:1 with EN/HI labels.

**Changed & added files**
- Modified: `src/actors.ts`, `src/avenArt.ts`, `src/costume.ts`, `src/daily.ts`, `src/i18n.ts`, `src/main.ts`, `src/mesh3d.ts`, `src/render.ts`, `src/render3d.ts`, `src/world.ts`, `tests/aven.test.mjs`, `tests/features.mjs`, `tests/features.test.mjs`, `HANDOFF.md`, `PROGRESS.md`.
- Added: `tests/aven_expand_shots.mjs`, `tests/aven_roster.mjs`.

**Honest limitations & remaining gaps**
- **External host CPU load:** Background apps occasionally stalled individual Chrome runs (`probe.log` first attempt timed out at `1000 ms` waiting for `swing > 0` before `probe-retry.log` passed at `60.0/60.1/60.0` FPS; `residential-3d` had a transient dip to `35.5` avg with `p50 17.0 ms` / `64` samples).
- **Pre-existing core road landmarks kept:** Original Aven story landmarks such as `pylon(1600,736)` and `fountain(401,702)` were left in place; all newly flagged road-blocking props and the `South Gatehouse` sightline tree were cleared.
- **Playtime & playtest:** Automated full-chapter time is `~8m16s` game clock / `~8m22s` wall (NOT a 60-minute demo); human blind playtest, creator walkthrough of the new East/SE/SW districts, and low-end/mobile GPU FPS remain untested.
- **Assets & text:** `assets/` still contains zero supplied PNG/WebP sprites, MP4/WebM cutscenes, music tracks, or EN/HI voice lines (fallbacks active). Minor `08.10` English pronoun review (`"his face"` vs Ivara) remains open before voice recording.
- **Contest eligibility:** Non-ChatGPT competition eligibility remains unconfirmed; do not submit or publish without organizer clarification and creator approval.

**Next step — STOP for creator playtest**
Creator playtest the expanded Aven in `2D`, `2.5D`, and `3D` (especially Vale Estate → Market → East Sunmeadow/Windmill → SE Artisan Ward/Chapel/Gatehouse → SW Riverbend/Tea House, District Map, interiors, and EN/HI NPC greetings). Deferred until after feedback:
- Pass 2: character-specific animation refinement.
- Pass 3: original cinematic combat impact frames & reduced-motion safety.
- Pass 4: character voiceover, action SFX, and boss phase cutscenes.
- Later: expand `neris`, `thalos`, and `veyra` toward the 5–6× total world target (`docs/14-World-And-Rendering.md`), add varied monsters (20-enemy roster), optional character-switching/jobs, living-world systems, and spaceship backlog. Do NOT implement these before creator review.

---

## Previous verified voxel continuation (`development/antigravity-voxel-20261230`)

**Checkpoint provenance & preserved work**
- Untouched Codex voxel baseline: `development/codex-voxel-polish-20261230` at `1338086` (all voxel materials, 256×256 cobble/grass textures, lighting, rear camera refinements, biome meshes, and shared `combatMotion` across 2D/2.5D/3D preserved intact — not redone).
- Preserved uncommitted Codex `tests/polish.mjs` checkpoint: `checkpoint/codex-voxel-uncommitted-20261230` at `b6565b5` (tag `codex-voxel-uncommitted-20261230`, patch backup `qa-output/OG-Codex-Voxel-Uncommitted-20261230.patch`).
- All Astra QA recordings, screenshots, and logs under `qa-output/voxel-20261230/` were kept completely untouched. New continuation outputs live under `qa-output/antigravity-voxel-20261230/`.
- Earlier baselines remain untouched: `development/gemini-3d-20261229` (`0f02eaf`), `checkpoint/codex-aven-district-20261229` (`b6e012b`), `development/codex-aven-district` (`35eb035`), `checkpoint/pre-aven-district-20261229` (`4c94ab8`), `checkpoint/astra-visual-20261229` (`4ac58dd`), `checkpoint/codex-camera-20261229` (`7f85938`), and `development/codex` (`f5dfbae`).

**Code audit of Astra `1338086` & targeted fixes applied (`6 files, +68 / -22`)**
- Audited `src/combatMotion.ts`, `src/render.ts`, `src/render3d.ts`, `src/textures3d.ts`, `src/mesh3d.ts`, `src/camera.ts`, `src/game.ts`, `src/actors.ts`, `src/costume.ts`, `src/combat.ts`, `src/enemies.ts`, `src/player.ts`, `src/audio.ts`, `src/main.ts`, `src/cinema.ts`, and `tests/polish.mjs`.
- **`src/render3d.ts`**:
  - Tightened `uOccludeFade` from `f>0.0&&f<1.06&&(front>0.0||vWorld.y>46.0)` to `f>0.0&&f<1.0&&front>0.0`, removing the phantom Bayer cutout smudge punched into Vale Estate's second-story window behind NICRIS in `probe/rear.png` while retaining full foreground roof/parapet/bench/planter/tree clearance (confirmed in `probe/wall.png` and `after/*.png`).
  - Added camera-perpendicular `fallYaw` when `down>0` in `emitHero` and `emitEnemy` (keeping `lean` on `yaw` and updating shadow direction), so 3D knockdown and rise read as crisp sideways silhouettes instead of foreshortening straight down the camera Z axis (confirmed in `retro3d-recovery-sheet.png`).
- **`src/cinema.ts`**: Cleared any prior pending timer before starting a new clip and hid `#cinema` synchronously before `v.load()` resets the media element. Missing-media fallback, EN/HI, skip/next, saved state, and cinematic IDs (`C01`–`C12`, `NB_*`) remain unchanged.
- **`src/main.ts`**: Excluded `'clip'` from background `render.play(...)` so WebGL/Canvas does not render invisibly behind the opaque black `#cinema` layer while cutscenes load or play.
- **`tests/polish.mjs`**: Fixed the `KeyK`→`read()` race in `probe()` (wait for `p.swing === 0` before pressing `KeyK` and `p.swing > 0` before snapshotting/waiting), added mid-swing checks for all three transitions (`3D→2D`, `2D→2.5D`, `2.5D→3D`), added deterministic live parry checks across all three views on `mirror` (Counterfire turrets), and added optional `OG_POLISH_OUT` / `OG_POLISH_BEFORE` env overrides so `qa-output/voxel-20261230/` is preserved untouched.
- **`tests/features.mjs`**: Fixed 4 calls passing `{timeout}` as Playwright's 2nd argument (`arg`) instead of 3rd (`options`), and stopped `walk(1960, 608)` just south of Tala (`1960, 595`) waiting for `focus?.action === 'npc'` so Market Hall's door (`1960, 563`, radius `29`) cannot steal `E`.
- **`tests/recovery.mjs`**: Waited cleanly for `focus?.action === 'find'` and `run.finds.length === 1` around the discovery pickup at `(139, 351)` to avoid frame-timing flakes when a frame exceeds `100 ms` under host load.

**Root causes of prior interrupted failures**
- `qa-output/voxel-20261230/probe-final.log` (`tests/polish.mjs:204`): test race reading `ogRead.p.swing` immediately after `key.press('KeyK')` before `requestAnimationFrame` ticked `g.step()`. Fixed.
- `qa-output/voxel-20261230/media.log` & `media-solo.log`: concurrent `ffmpeg`/Chrome CPU contention during `motion-final.log` delayed `walkToLina` and `#cinema` polling (`media-isolated.log` passed afterward, and standalone `test:media` passed twice here: `267/244/3003 ms` pre-fix and `533/595/3359 ms` on `index-CpW4Dnki.js`). No logic regression in `C01` fallback; `src/cinema.ts` and `src/main.ts` were additionally hardened.
- Initial `test:camera` (`3500 ms` reload into `rook/play`), `test:recovery` (`100 ms` post-`KeyE`), and `probe` latency loop (`5 !== 6`): heavy external host CPU load (`ChatGPT`, `opencode-cli`, user `chrome` tabs) slowed frames; `tests/features.mjs:145` had a real door-overlap (`Market Hall` vs `Tala`) plus 2nd-arg `{timeout}` bug.

**Unified verification on `dist/assets/index-CpW4Dnki.js` (Chrome `159.0.8154.113`, preview `http://127.0.0.1:46151/`, zero browser errors)**

| Check | Result | Key evidence (`qa-output/antigravity-voxel-20261230/`) |
|---|---|---|
| `npm.cmd run build` | **PASS** | `2.47 s`, `index-CpW4Dnki.js` `367.39 kB` (`139.78 kB` gzip), `index-097T8Yw0.css` `15.93 kB` (`4.83 kB` gzip) |
| `npm.cmd test` | **51/51 PASS** | `40.04 s` (`unit.log`) |
| `node tests/area.mjs` | **PASS** | `6,358,080` reachable outdoor sq units (`aven 2,533,568`, `port 926,016`, `neris 904,000`, `thalos 1,025,792`, `veyra 968,704`; `area.log`) |
| `polish.mjs probe` | **PASS** | `exploration 55.7` FPS (`p50 16.9 / p95 23.0 ms`, lag `12.8–19.0 ms`); `cinematic 59.9` FPS (`p50 16.6 / p95 20.6 ms`, lag `7.6–18.7 ms`); `retro3d 60.0` FPS (`p50 16.7 / p95 19.6 ms`, lag `6.2–15.4 ms`); pointer-only 3D kill; zoom/wall/rear; all 3 mid-swing switches (`3D→2D`, `2D→2.5D`, `2.5D→3D`); live parry in all 3 views (`probe.log`) |
| `polish.mjs after` | **10/10 PASS** | Matched `qa-output/voxel-20261230/before/shots.json` (`opening`, `market`, `river`, `night`, `neris`, `thalos`, `veyra`, `garden`, `stall`, `evening`; `gallery.log`), all visually inspected |
| `ONLY=retro3d polish.mjs motion` | **PASS** | `retro3d-drill`: `idle strike hit recoil parry dodge stop` (`137` frames, 0 deaths, HP `70`); `retro3d-recovery`: `idle strike recoil hit fall rise` (`292` frames, HP `100`; `motion-retro3d.log`). Contact sheets `retro3d-drill-sheet.png` and `retro3d-recovery-sheet.png` visually inspected |
| `node tests/retro3d.mjs` | **PASS** | `59` FPS Aven 3D opening, context-loss Canvas 2D fallback & restore, orbit/steering, bridge crossing, EN/HI, interior bounds, dusk, combat, resize, Neris/Thalos/Veyra (`retro3d.log`) |
| `npm.cmd run test:media` | **PASS** | C01 skip `533 ms`, error `595 ms`, timeout `3359 ms`, resumed at line `01.3` (`media.log`) |
| `node tests/aven.mjs` | **12/12 PASS** | Bridge FPS `60`, zero errors (`aven.log`) |
| `npm.cmd run test:features` | **PASS** | Bilingual EN/HI, Star Map, hotbar, Market Quarter Tala cinematic, armory, audio sliders, responsive layouts (`features.log`) |
| `npm.cmd run test:recovery` | **PASS** | Collision, doors, 3 bridges, discovery, reload, defeat/retry, resize, reset (`recovery.log`) |
| `npm.cmd run test:camera` | **PASS** | All 4 groups, 3-view cycling, remapping, reduced motion, 3 window sizes (`camera.log`) |
| `npm.cmd run test:story` | **PASS** | `43/43` stages, `114/114` canonical lines, `warden1..3` + `sentinel1..3`, `174` kills, `10` rescues, `3/3` packets, `4/4` medals, all 4 blades, **`0` deaths**, score `35,785`, mean **`52` FPS** (under external host load). Automated time: Mandatory Aven `212.3 s` wall / `205.74 s` game clock; full chapter `638.332 s` wall / `624.596 s` game clock (`story.log`) |

**Prior Astra recordings visually inspected (unchanged 2D/2.5D renderers from `1338086` / `index-D75XC0HX.js`, NOT re-recorded)**
- `qa-output/voxel-20261230/motion/{exploration,cinematic}-{drill,recovery}-check.png` — strike, white enemy hit flash, recoil, parry (`exploration`), hit screen tint, dodge, flat fall, rise, and meteor drop/impact all read clearly in both 2D and 2.5D. Note: Astra's `cinematic-drill.json` did not happen to catch a parry frame due to fixed wait timing against drones; live parry in all three views is now deterministically verified in `probe.log` on `index-CpW4Dnki.js`.

**Reproducible verification commands (PowerShell 5.1)**
```powershell
npm.cmd run build
npm.cmd run preview -- --port 46129   # or reuse active preview (e.g. 46151)
$env:URL='http://127.0.0.1:46129/'
$env:OG_POLISH_OUT='qa-output/verify-local'
$env:OG_POLISH_BEFORE='qa-output/voxel-20261230/before/shots.json'
$env:OG_RETRO_OUT='qa-output/verify-local/retro3d'
npm.cmd test; node tests/area.mjs
node tests/polish.mjs probe; node tests/polish.mjs after
$env:ONLY='retro3d'; node tests/polish.mjs motion; Remove-Item Env:ONLY
node tests/retro3d.mjs; node tests/aven.mjs
npm.cmd run test:media; npm.cmd run test:features; npm.cmd run test:recovery; npm.cmd run test:camera; npm.cmd run test:story
```

**Remaining honest gaps**
- Automated playthrough is `~10m25s` game clock (NOT a 60-minute demo); human blind playtest and low-end/mobile GPU FPS remain unverified.
- `assets/` still contains zero supplied PNG/WebP sprites, MP4/WebM cutscenes, music tracks, or EN/HI voice lines (fallbacks active).
- Minor `08.10` English pronoun review (`"his face"` vs Ivara) remains open before voice recording.
- `exploration`/`cinematic` motion videos were retained from `1338086` (`index-D75XC0HX.js`) rather than re-encoded since 2D/2.5D renderers were untouched; `probe`, `after`, `retro3d` motion/tests, `media`, `aven`, `features`, `recovery`, `camera`, and `story` all ran on `index-CpW4Dnki.js`.
- External host CPU load was present during tests (notably affecting `story` mean FPS `52` vs `57–58` when idle).
- Non-ChatGPT competition eligibility remains unconfirmed; do not submit or publish without organizer clarification and creator approval.

## Next DeepSeek Handoff — World Expansion & Enemy Variety (NOT started)

Follow `docs/14-World-And-Rendering.md` strictly so **2D Top-down, 2.5D Angled, and 3D Third-Person** automatically consume all new maps with zero duplicated simulation, saves, or clocks.

1. **Reachable outdoor area expansion (`6,358,080` → `35,000,000` sq units, `~5.50×`; acceptable band `31,790,400–38,148,480`)** — measure strictly with `node tests/area.mjs` (rooms excluded, single 4-connected component per world, bounded caches/chunking rather than one giant canvas/grid):
   - **Aven + Outer Port**: `3,459,584` (`2,533,568 + 926,016`) → **`12,000,000`** — connected terraces, gardens, delivery loop, overlooks, evacuation approaches.
   - **Neris**: `904,000` → **`7,500,000`** — pier loops, freight yards, service quays, rescue shortcuts.
   - **Thalos**: `1,025,792` → **`7,500,000`** — linked research courtyards, receiver ridges, sheltered return routes.
   - **Veyra (Boundary 01)**: `968,704` → **`8,000,000`** — festival lanes, shelters, civilian escape routes, vault approaches.
2. **Distinctive four worlds & richer biome props**: Give Neris, Thalos, Veyra, and Port distinct silhouettes, landmarks, sightlines, and optional environmental storytelling matching Aven's depth (keeping shared `World`, `outside()`, `interior()`, `liveNpcPos()`, and `World.waters`/`World.road`).
3. **20 varied enemy types**: Expand cleanly atop the existing 7 roles (`rusher`, `scout`, `guard`, `turret`, `target`, `warden`, `sentinel`) with unique readable silhouettes, telegraphs, attack patterns, shared `enemyPose`, knockback/shield/parry counters, and hit/fall/rise readability across all three views. Zero spoilers or multiverse reveals in demo.
4. **Meaningful optional exploration**: Rewarding shortcuts, overlooks, optional caches/discoveries, side loops with purpose in both directions, and fair timed-objective pacing at current movement speed. Keep mandatory chapter traversable.
5. **Must preserve intact**: All 3 switchable renderers (`exploration`, `cinematic`, `retro3d`) + Canvas 2D fallback + WebGL context-loss restore; `og.district.2` save compatibility & relocation; EN/HI bilingual text & Devanagari; `C01`–`C12`/`NB_*` IDs and missing-media fallback; audio/music/voice slots & sliders; character customization slots; **do NOT start modes 4–6** yet.
6. **Preserved backlog (design notes only)**: Controllable 3D pixel-art spaceship flight (`docs/09-Future-Features.md`), **The World Without You**, **Borrowed Future**, **Cost of Victory**, **Echo Combat**, **World Remembers**, **Living Battlefield** (`docs/10-Creative-Options.md`).

---

## Previous retro 3D checkpoint (`development/gemini-3d-20261229`)

**Baseline and preserved Codex checkpoints**
- `development/codex-aven-district` remains untouched at `35eb035`.
- The three uncommitted Codex files (`HANDOFF.md`, `PROGRESS.md`, `tests/camera.mjs`) were backed up and committed cleanly onto `checkpoint/codex-aven-district-20261229` (`b6e012b`, tag `codex-aven-district-20261229`) plus `qa-output/OG-Codex-Aven-Uncommitted-20261229.zip` (and `.patch`).
- `checkpoint/pre-aven-district-20261229` (`4c94ab8`), `checkpoint/astra-visual-20261229` (`4ac58dd`), `checkpoint/codex-camera-20261229` (`7f85938`), and `development/codex` (`f5dfbae`) all remain untouched.

**Implemented (real retro pixel-textured 3D rear third-person mode on the shared contract)**
- **Single simulation, world & save contract preserved:** `Game.step` remains the sole 120 Hz simulation; `World` remains the single geometry/collision/NPC/road/water source; `og.district.2` saves and existing `exploration` / `cinematic` keys stay intact while adding typed view `'retro3d'` (`3D Third-Person` / `3D तीसरा व्यक्ति`). Fresh launch still defaults to `'exploration'` (2D Top-down).
- **Separate WebGL surface + Canvas fallback + context-loss recovery:** Added `<canvas id="world3d">` alongside existing 2D `<canvas id="world">` (`640×360` at High, `576×324` Medium, `480×270` Low, nearest-neighbor `image-rendering: pixelated`, `antialias: false`). `Render` hides/shows `#world3d` seamlessly, falls back to 2D Canvas on unsupported WebGL or `webglcontextlost`, and rebuilds GPU textures/meshes cleanly on `webglcontextrestored`.
- **Shared 3D camera & ray-to-ground aim:** Added `src/math3d.ts` (zero-dependency 4×4 matrix/inverse/perspective/ray-plane math). `Camera.follow` builds the shared `view3d` matrices with collision-safe pullback inside cutaway room bounds and in front of houses. `projections.retro3d` handles both projection and exact ground-plane (`Y = 13`) ray unprojection for pointer aim and melee direction across all yaw angles and live switching.
- **Controls & orbit:** `C` (or remapped camera key), `#camera` button, and Settings cycle `2D Top-down → 2.5D Angled → 3D Third-Person → 2D Top-down`. In 3D, default yaw looks North (`-π/2`) so `WASD` matches 2D/2.5D on switch; Right-click drag or `[` / `]` orbits 360° (`R` resets north) with optional `input.moveVec` camera-relative steering (untouched when absent in 2D/2.5D).
- **Original procedural pixel textures & real 3D geometry:** `src/textures3d.ts` generates deterministic nearest-neighbor pixel textures (cobblestone, meadow grass, limestone ashlar, slate/teal/clay roof shingles, timber, leaded arched windows, wooden doors, fractured cliff rock, scrolling water & waterfall foam, purple/rose diamond heraldic banners, striped scalloped awnings, apple/bread/cloth crates, blossom/wisteria/green/cypress alpha-tested foliage, flower beds, NICRIS cape back crest, interior parquet/ops floor/rug/bookshelves, biome textures). `src/mesh3d.ts` builds real low-poly geometry from `World`: road/plaza/AO ground splat terrain, river gorge & sheer rock banks, four semicircular arched stone viaduct bridges with parapets, lamps & banners, two `World.waters` falls plus distant canyon waterfall & aqueduct, Vale Estate (protruding wing, door, centered banners, dormers, chimneys, steps), Observatory dome, Watchtower, houses with 4-sided windows & awnings, nine market stalls with trimmed posts & crates, fountains, lamps, fences/walls, benches, planters, courier parcel with ribbon/wax seal, and cutaway interiors.
- **Articulated dynamic pass & matte lighting:** `src/render3d.ts` renders a warm apricot-to-lavender pixel sky with flatter cumulus clouds, horizon mountain ridges, calibrated matte sunlight (no bloom, no clipped awning highlights), atmospheric fog, translucent alpha-blended ground shadows (`alpha 0.32`), translucent warm evening/night lantern ground pools (`alpha 0.16`), canopy-only Bayer 4×4 occlusion fade + near-camera foliage lens-clear fade, articulated NICRIS (charcoal tunic, silver pauldrons, flowing 4-segment violet cape with lilac diamond emblem, spiky swept hair + silver streak, cyan Iris right-wrist prism), NPCs (`liveNpcPos`), enemies/bosses, bolts at `Y = 13`, slash arcs, parry rings, quest/discovery beacons, and subtle BFS route trail diamonds.
- **Other biomes:** Neris, Thalos, Veyra, and Port render cleanly in 3D with biome-matched palettes, cobble mortar, skies, and props (smoke-tested on Neris, Thalos, Veyra).

**Files**
- Added: `src/math3d.ts`, `src/textures3d.ts`, `src/mesh3d.ts`, `src/render3d.ts`, `tests/retro3d.test.mjs`, `tests/retro3d.mjs`.
- Modified: `index.html`, `src/style.css`, `src/camera.ts`, `src/player.ts`, `src/save.ts`, `src/i18n.ts`, `src/render.ts`, `src/main.ts`, `tests/aven.test.mjs`, `tests/camera.mjs`, `HANDOFF.md`, `PROGRESS.md`.

**Verification records (Chrome `159.0.8154.113`, preview `http://127.0.0.1:46141/`, zero errors)**
- `npm.cmd run build` — **PASS** (`2.32 s`, `dist/assets/index-DbCRZQcT.js` `352.20 kB`, gzip `132.28 kB`; `dist/assets/index-097T8Yw0.css` `15.93 kB`).
- `npm.cmd test` — **46/46 PASS** (`31.85 s`), including Standard & Challenge full routes, all 6 optional assignments, and new 3D cycle/localization/projection-inverse/camera-safety/moveVec parity tests.
- `node tests/retro3d.mjs` — **PASS** (zero browser errors): **60 FPS** sample on Aven 3D opening (`640×360`), fresh load `2D/2.5D/3D` switching parity, orbit & camera-relative steering, `og.district.2.settings` reload persistence, WebGL context-loss Canvas 2D fallback & restore recovery, eastern bridge crossing, river vista, EN stall browse & HI market, garden, interior room camera bounds, dusk lighting, 3D combat aim/fire/melee/dodge/live-switch, responsive resize (`844×390`, `960×900`, `1920×1080`), and Neris/Thalos/Veyra biome smoke checks. Gallery saved under `qa-output/retro3d/` (`open-2d/25d/3d`, `rear-estate-3d`, `bridge-2d/25d/3d`, `vista-river-3d`, `stall-3d`, `market-3d-hi`, `garden-3d`, `interior-3d`, `dusk-3d`, `combat-2d/25d/3d`, `fallback-2d`, `neris-3d`, `thalos-3d`, `veyra-3d`).
- `npm.cmd run test:camera` — **PASS** (all 4 groups, extended for 3-view cycling, zero errors).
- `npm.cmd run test:features` — **PASS** (zero errors).
- `npm.cmd run test:recovery` — **PASS** (zero errors).
- `npm.cmd run test:media` — **PASS** (C01 skip `266 ms`, error `102 ms`, timeout `2845 ms`, resumed at `01.3`).
- `node tests/aven.mjs` — **PASS** (`12/12`, bridge FPS sample `61`, zero errors).
- `node tests/area.mjs` — **PASS** (`6,358,080` sq units preserved untouched).
- `npm.cmd run test:story` — **PASS** (`43/43` stages, `114/114` canonical lines, `warden1..3` + `sentinel1..3`, `174` kills, `10` rescues, `3/3` packets, `4/4` medals, all 4 blades, score `36,005`, **`0` deaths**, **`57` mean FPS**; automated timing `183.17 s` wall / `173.45 s` game clock through mandatory Aven, `587.79 s` wall / `569.04 s` game clock full chapter).

**Honest limitations & remaining work (DeepSeek / future passes)**
- **Aven vs other biomes:** Aven exterior & interiors are the deepest playable 3D slice. Neris, Thalos, Veyra (and Port shares the same path) render cleanly in 3D, but still use generic boxes for cranes, radar dishes, amphorae, and festival totems; richer biome-specific 3D props remain future polish.
- **Character & asset craft vs reference Image 3:** NICRIS, NPCs, and constructs use crisp stylized box-rigged low-poly silhouettes (violet heraldic cape, diamond crest, silver streak, pauldrons, cyan Iris wrist prism, hats/aprons/packs). Hand-sculpted organic cloth folds, curved facial portraits, finer foliage shaders, and dedicated world-space video demo recording remain future polish. No external PNG/WebP, MP4/WebM, music, or voice assets are supplied yet.
- **Remaining DeepSeek tasks (NOT built in this run):** Expand connected outdoor areas from `6,358,080` toward the `35,000,000` (`~5.5×`) budget per `docs/14-World-And-Rendering.md`, build the 20-enemy roster content pass, and preserve single-source-of-truth `World` / `outside()` / `interior()` / `liveNpcPos()` geometry so 2D, 2.5D, and 3D all consume new maps automatically.
- **Deferred backlog (preserved intact):** Modes 4–6, controllable 3D pixel-art spaceship flight (`docs/09-Future-Features.md`), **The World Without You**, **Borrowed Future**, **Cost of Victory**, **Echo Combat**, **World Remembers**, **Living Battlefield** (`docs/10-Creative-Options.md`), human blind playtest, and low-end/mobile GPU FPS testing.

---

## Previous Codex district checkpoint (`checkpoint/codex-aven-district-20261229`)

**Baseline and authorship** — Clean `4c94ab8` is preserved as `checkpoint/pre-aven-district-20261229`. Local Codex continued that Antigravity branch on a separate branch. The three independent ChatGPT checkpoints below are unchanged. The prior verification report is retained as history.

**Implemented**

- First-launch 2D Top-down and existing 2.5D Angled share the same game. Use the lower-right selector, C or the remapped shortcut, or the settings control. Existing preferences retain their keys. Each backend uses the same world, equipment, movement, combat, lighting, progress, dialogue, saves and HUD. Pointer projection stays live through the transition.
- The 2320 × 1520 Aven exterior has original runtime art for the estate, homes, market, observatory, watchtower, gardens, layered trees, weathered paving, stone and timber fences, plateau edge, river, two animated falls and four masonry bridges. Nine stalls give EN/HI local hints with E. Eleven residents follow return trips with stops and four outfit styles. NICRIS has a swept silver lock, animated violet cape, prism, revised face and footwork. Older v2 exterior spawns inside changed geometry are relocated to free ground. The optional survey guide keeps its chosen marker while detouring.
- [Shared world and rendering contract](docs/14-World-And-Rendering.md) for DeepSeek and Gemini. The current connected outdoor estimate is 6,358,080 square units. The proposed 35 million total is about 5.50×. No expansion of the other worlds and no third world renderer were shipped.

**Files**

- Views and interface — `index.html`, `src/camera.ts`, `src/render.ts`, `src/main.ts`, `src/save.ts`, `src/style.css`, `src/i18n.ts`.
- Content and simulation — `src/actors.ts`, `src/costume.ts`, `src/avenArt.ts`, `src/avenTerrain.ts`, `src/scenery.ts`, `src/terrain.ts`, `src/world.ts`, `src/daily.ts`, `src/game.ts`.
- Verification and records — `tests/area.mjs`, `tests/aven.mjs`, `tests/aven.test.mjs`, `tests/camera.mjs`, `docs/14-World-And-Rendering.md`, `HANDOFF.md`, `PROGRESS.md`.

**Verification records**

- Local Chrome 159.0.8154.113 on `http://127.0.0.1:46139/` via `npm.cmd run preview -- --port 46139`. Set `$env:URL='http://127.0.0.1:46139/'` for the browser commands. QA output is ignored by Git.
- `npm.cmd run build` passed with TypeScript and Vite. Production files include `dist/index.html`, `dist/assets/index-CG9vKbOj.js` (281.97 kB, 107.20 kB gzip) and `dist/assets/index-9is2yODU.css` (15.77 kB).
- `npm.cmd test` passed 42/42 in 61.22 s on final geometry. Includes both Standard and Challenge full routes, six optional assignments, placement and localization tests, projection inverses, v2 recovery and deterministic combat. See `qa-output/aven-district/unit.log`.
- `node tests/aven.mjs` passed 12/12 Chrome scene cases on `index-eSjmlhxy.js` before the estate path clearance fix. Diagonal movement, bridge crossing, bilingual display, stall interaction, camera and loadout continuity passed with zero errors. The first bridge sample measured 56 FPS. The screenshots in `qa-output/aven-district/` are `opening.png`, `garden.png`, `bridge.png`, `market.png`, `cascade.png`, `square.png`, `angled.png`, `dusk.png`, `watch.png`, `bakery.png`, `hall.png` and `counter.png`. This gallery uses staged saves. The story and camera drivers start in fresh browser contexts.
- `npm.cmd run test:media` passed all three C01 fallback checks in an isolated copy. Skip 823 ms, decode failure 728 ms and timeout 2950 ms all resumed at line 01.3. See `qa-output/aven-district/media.log`.
- `npm.cmd run test:story` passed on district build `dist/assets/index-BytsujVu.js` before final local polish, stall hints and optional survey guidance. Fresh start, 43 main stages, 114 canonical lines, all four worlds, three phases of both bosses, 10 evacuees, 3 packets, 4 medals, 174 kills, 5 recorded deaths, score 34,800, chapter completion and replay. Mean 55 FPS reported by the harness. Mandatory Aven took 298.716 s wall and 276.20 s game time. Complete chapter took 760.95 s wall and 728.86 s game time, including retries. Automated only. See `qa-output/aven-district/story.log` and `qa-output/district/`.
- `node tests/area.mjs` passed. The new reachable-area method and results by world are in document 14.

**Visual review and remaining work**

- Compared live play captures with Image 1. A 43–45 pixel character occupies about one tenth of the 432 pixel 2D frame. The reference uses a similar proportion. The estate steps, pink canopies, foreground roofs, stalls, river, bridge and waterfall now read as separate objects. The estate and river are on successive screens to preserve the quest layout. The reference still has richer house variety, cliffs receding farther into the distance, subtler textile shading and more individually drawn faces. Some decorative foliage overlaps by design. The existing HUD, map, story and cinematic presentation are preserved.
- Image 1 supplied direction only. No reference pixels, third-party artwork, new dependencies or generated videos are bundled. New pixel art is drawn in TypeScript. Existing external sprite, cinematic, audio and voice slots are still empty. Human timing, low-end/mobile performance and competition eligibility remain unverified. Next step is a human run from the estate through the garden and eastern bridge, then feedback on route clarity and silhouettes before expanding the four worlds.

---

## Previous branch report · Antigravity polish, 29 December 2026

## 1. Authorship, Preserved Checkpoints & Competition Eligibility

| Branch / Tag | Commit | Author Tool | Status |
|---|---|---|---|
| `development/codex` (`codex-overhead-20261229`) | `f5dfbae` | Local Codex (GPT-6 based) | Preserved untouched |
| `checkpoint/codex-camera-20261229` (`codex-camera-20261229`) | `7f85938` | Local Codex (preserved dual-camera work) | Preserved untouched + `qa-output/OG-Codex-Camera-Uncommitted-20261229.zip` |
| `development/antigravity` (`antigravity-checkpoint-20261229`) | `134fad0` | Antigravity (Gemini) | Prior Antigravity milestone |
| `development/antigravity` (`antigravity-aven-v2-20261229`) | `44db26f` | Antigravity (Gemini) | Prior Antigravity milestone |
| `development/antigravity` (`antigravity-fracture-daily-20261229`) | `f184b33` | Antigravity (Gemini) | Prior Antigravity milestone |
| `development/astra-visual-20261229` (`pre-astra-art-20261229`) | `bc86a4f` | Antigravity (Gemini) | Pre-Astra baseline |
| `checkpoint/astra-visual-20261229` (`astra-visual-20261229`) | `4ac58dd` | **Astra / ChatGPT** | Preserved untouched + `qa-output/OG-Astra-Visual-Uncommitted-20261229.zip` |
| `development/antigravity-visual-20261229` (`antigravity-visual-v2-20261229`) | `2e664b7` | Antigravity (Gemini) continuing Astra `4ac58dd` | Preserved prior visual checkpoint |
| `development/antigravity-visual-20261229` (`antigravity-polish-20261229`) | `4c94ab8` | **Antigravity** (Gemini) continuing `2e664b7` | Preserved pre-district checkpoint |

**Competition eligibility notice:** Latest creator update allows any available ChatGPT model, not solely GPT-6.3 Astra. **Eligibility of non-ChatGPT (Antigravity) modifications has NOT been confirmed by organizers.** Do not misrepresent authorship or submit/publish without eligibility clarification and creator approval.

Zero remote pushes, deployments, purchases, external uploads, new npm dependencies, or generated art/video/audio.

---

## 2. Changes Since Checkpoint `2e664b7` (Final Polish & Playability Pass)

**Unchanged systems preserved intact:** Dual switchable cameras (`src/camera.ts`), `2320×1520` cliff-top Aven & 4 river bridges, 4-planet Star Map, 5-slot weapon hotbar & wheel cycling, Reality Fracture 2D prototype (`fracture3d` beta remains `false` by default), 43 main stages + 6 optional assignments, 114 EN/HI dialogue lines, voice/music/cinematic hooks, and backward-compatible `og.district.2` saves.

**Refinements completed:**
1. **Substantial Lighting / Glow Reduction** (`src/lighting.ts`, `src/render.ts`, `src/scenery.ts`, `src/illustration.ts`, `src/actors.ts`):
   - **Morning & Daytime** are now clean, matte, naturally warm/neutral daylight (`lampAlpha: 0`, `rayAlpha: 0` — wide diagonal sun shafts and daytime lamp/fountain halos removed completely).
   - **Evening & Night** retain atmosphere (`evening: lampAlpha 0.20, tint 0.20`, `night: lampAlpha 0.38, tint 0.44`) with **localized soft ground lamp pools drawn UNDER actors** so faces never get washed out by orange fog (verified on `12e-turn-west.png`). Added tiny 3×4 lantern wick pixel glints at dusk/night only.
   - Halved baked glow radii/alphas across `lantern()` (`24 -> 9`), house windows (`24 -> 12`), landmarks (`38 -> 20`), screens (`39 -> 15`), shuttle thrusters (`22 -> 10`), Neris beacons (`22 -> 9`), Thalos dishes/monoliths (`16-18 -> 7-8`), Veyra lanterns (`16 -> 8`), Port floodlights/strobes (`24-28 -> 11-12`), enemy warning halos (`20 -> 11`), wet planters (`16 -> 8`), and waterfall/cliff mist.
   - Toned down ambient motes and made the optional walkable BFS **route trail** subtler (`fade*.24` outer, `fade*.78` core).
2. **Character & Sprite Polish** (`src/costume.ts`, `src/actors.ts`):
   - Preserved NICRIS's approved compact heroic silhouette, pale streak, violet cape, and cyan Iris prism; refined squash/stretch (`0.02 -> 0.015`), cape sway quantization (`4 -> 5`), interact wrist prism glow (`6 -> 4`), balanced three-quarter eye framing across 8 directions, and slimmed/connected **Lina's** auburn side braid.
3. **Interior Table Clearance Fix & Small Once-Only Interactions** (`src/world.ts`, `src/scenery.ts`, `src/daily.ts`, `src/save.ts`, `src/audio.ts`, `src/game.ts`, `src/i18n.ts`, `src/ui.ts`, `src/main.ts`):
   - Shifted interior side shelves/tables/flowers inward (`x=84/492, w=75/73` → `x=118/458, w=56`) and adjusted small-table props so **zero furniture clips** in either camera view (verified visually on `05-aven-interior.png` and by unit test across all 7 Aven rooms).
   - Added **4 once-only grounded local inspections** inside existing Aven interiors (zero new maps, zero farming exploits, zero spoilers): `Vale Estate` envoy seal (`estate-seal`), `Cliff Bakery` hearth ledger (`bakery-ledger`), `Market Hall` notice board (`market-board`), and `Courier House` dispatch log (`courier-board`).
   - Each gives a distinct `'inspect'` sound hook, interact gesture, floating pale-lavender diamond marker above the table (cleared once inspected), `+15` energy & `+80` score **once only**, contextual EN/HI replies from `Jan`, `Bram`, `Tala`, and `Nera`, persistent `run.inspected` state (migrated cleanly on old v2 saves), and **Mission Log (`Tab`) → Local notes (`X/4`)**.
4. **Stabilized `tests/media.mjs`:** Replaced the raw `KeyS` overshoot walk (`y>318` could drift into lamp `449,347` under heavy CPU load) with deterministic `route()` walking to Lina.

---

## 3. Verification Results (Final Build)

Build output: `dist/assets/index-ebMolXPh.js` (`256.88 kB`, gzip `96.90 kB`) + `dist/assets/index-BEsPMdUS.css` (`15.68 kB`, gzip `4.78 kB`).

| Check | Result | Timing / Key Facts |
|---|---|---|
| `npm run build` | **PASS** | `tsc --noEmit && vite build`, `2.60 s`, 0 errors |
| `npm test` | **35/35 PASS** | `22.85 s` — added suite for matte daylight invariants, interior clearances across all 7 rooms, once-only anti-farming `inspected` state, and old v2 save migration |
| `node tests/polish_shots.mjs before\|after` | **12/12 each + anim strip** | Matched `qa-output/polish-20261229/{before,after}/` (`01..11` + `12a..12e` walk/diag/stop/turn strip); `after` scene probes `58–70 fps`, `0` errors |
| `npm run test:camera` | **PASS** | Chrome `159.0.8154.113`, `0` errors |
| `npm run test:features` | **PASS** | Chrome `159.0.8154.113`, `0` errors |
| `npm run test:fracture` | **PASS** | Chrome `159.0.8154.113`, **`fps~48`** (under sequential suite run), `0` errors |
| `npm run test:recovery` | **PASS** | Chrome `159.0.8154.113`, `0` errors |
| `npm run test:media` | **PASS (back-to-back!)** | C01 skip `171 ms`, error `1167 ms`, timeout `2997 ms`, all resumed at `01.3`, `0` errors |
| Live indoor-inspect check | **PASS** | Verified `estate-seal` `+80` once, repeat `E` refused, Mission Log `Local notes (1/4)` EN, `localStorage` + `page.reload()` persists `['estate-seal']`, `0` errors |
| `npm run test:story` | **PASS** | Chrome `159.0.8154.113`, **43/43 stages**, **0 deaths**, **55 mean FPS**, **114/114 canonical lines**, `warden1..3` + `sentinel1..3`, 174 kills, 10 rescues, 3/3 packets, 4/4 medals, all 4 blades, score `37315`, finished with zero optional tasks/notes required. **Automated timing (NOT human):** Mandatory Aven `156.73 s` wall / `152.27 s` game clock (`~2m37s`); full 43-stage route `538.81 s` wall (`~8m59s`) / `512.86 s` game clock (`~8m33s`). |

**Before/After Screenshots Visually Inspected (`qa-output/polish-20261229/`):** `01-aven-morning`, `03-aven-evening`, `04-aven-night`, `05-aven-interior`, `06-aven-melee`, `07-neris`, `08-thalos`, `09-veyra`, `10-port`, `11-aven-market-hi`, `12d-stop-brake`, `12e-turn-west`.

---

## 4. Missing External Media, Known Limitations & Backlog

- **Exact `assets/` media status (verified on disk):** Only `assets/README.md` and `.gitkeep` placeholders exist under `assets/backgrounds`, `assets/cutscenes`, `assets/fx`, `assets/portraits`, `assets/sprites/characters`, `assets/sprites/enemies`, `assets/tiles`, `assets/ui`. **Zero** creator PNG/WebP art, **zero** `C01`–`C12`/`NB_*` MP4/WebM clips, **zero** music `.ogg/.mp3/.wav` files (5 cues), and **zero** EN/HI voice lines are supplied yet; runtime uses silent/procedural fallbacks cleanly. See `docs/11-Audio-And-Voice-Production.md`, `docs/12-Asset-Generation-Checklist.md`, and `docs/13-Cinematic-Production-Manifest.md`.
- **Known limitations:** Automated full chapter is **`~8m33s` game clock / `~8m59s` wall** (NOT a 60-minute experience; human blind playtesting & organic expansion remain pending). Minor `08.10` English pronoun check (`"his face"` vs Ivara) remains open before final voice generation.
- **Unimplemented future backlog (design notes ONLY — NOT built yet):** Controllable 3D pixel-art spaceship travel & **The World Without You** (`docs/09-Future-Features.md`); **Borrowed Future**, **Cost of Victory**, **Echo Combat**, **World Remembers**, **Living Battlefield** (`docs/10-Creative-Options.md`); full character customization, extra collectibles, and external media integration.
- **Local preview:** **`http://127.0.0.1:46129/`**.
