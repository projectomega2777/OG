# OG · Overhead development handoff
29 December 2026 IST. Local Codex (GPT-6 based), branch development/codex. No remote changes, purchases, external artwork or generated media. This is a non-submission branch. No verified Astra checkpoint was available. Keep any later verified competition work independent.

## A · Overhead base
The creator authorized the in-place change. Tag pre-overhead-20261229 (24dafee) contains the previous game and planning sources. Use git archive on that tag for a separate inspection copy, without resetting the working tree. Prior timing does not apply to the current game. Older saves remain untouched. The new browser namespace is og.district.2.

TypeScript, Canvas, Vite, supplied dialogue, audio feedback, portraits, title, settings and clip handling remain in OG. No new dependencies. The overhead world replaces the old runtime and camera. Removed the incompatible training instruction “jump” in S02. No other spoken lines changed.

Verified first pass with npm run build, npm run preview on localhost port 46129, node tests/play.mjs and node tests/recovery.mjs on Chrome 159.0.8154.113. Aven eight-stage route to briefing, three Warden phases and replay passed, 66.189 seconds fast route including startup with dialogue skipped, 57 mean fps. Recovery passed house collision, estate and residential interior, arrows, diagonal movement, camera follow, M map, discovery, combat loss and retry, reload, mouse fire, remap, viewport checks and new game. No browser console errors on passing runs. See qa-output/aven.log and qa-output/district/. The ten-minute target is unmet at this checkpoint.

That first pass is tagged `overhead-aven-20261229` (da9fe46). The following sections supersede its content counts.

## B · Expanded overhead build

**Implemented.** OG now starts at Vale Estate. The same two-axis camera, world geometry and actor system serve Aven, Neris, Thalos, Veyra and Aven’s outer port. Aven has six enterable buildings, three river crossings, two training areas and ten discoveries. The 13 main Aven checkpoints lead into 30 further story checkpoints. The six assignments at Command are optional. The first-clear bonus is awarded only once per assignment. A district survey includes the four home archives and six outdoor sites, honors earlier discoveries and finishes on return to Command.

Quest data drives evidence, rescues, timed routes, escorts, counterfire, facility defense, Warden and Sentinel phases, the module choice, relic activation and the Boundary 01 cliffhanger. The script in docs/04 supplies the 114 numbered lines. The game saves at stage boundaries and after discoveries. Stage retries reset enemies, crates, timers and health. The save contains stable blade, relic and appearance keys. Only the pulse blade, Null Relic and envoy appearance are playable in these slots.

**Verified.** Built with `npm run build` and tested against the compiled preview from `npm run preview` at http://127.0.0.1:46129/. Browser runs used installed Chrome 159.0.8154.113, isolated profiles, real-time input and a read-only state probe. The driver follows objective coordinates and advances dialogue as soon as it finishes typing. It uses no teleport, save injection or time acceleration. These timings describe different routes and must not be summed. Some browser tests overlapped. Run them individually when comparing performance.

| Check | Observation | Local evidence under qa-output/ |
|---|---|---|
| `npm test` | 20 passed. Includes geometry, all stage anchors, partial survey, supplies, deflection, failure conditions, all optional assignments, 114 lines and 12 clip cues. Standard with Flux and Challenge with reinforced suit both reached the ending in simulation. | overhead-tests.log |
| `node tests/play.mjs --story` | 43 main stages, 114 lines matched, both three-phase bosses, 10 rescues, all 3 packets, 4 achievements, ending and replay. 468.213 s wall, 461.66 s game clock, 59 mean fps, zero deaths. This run preceded the optional board, upgraded interior details and final trail. | district-story.log |
| `node tests/play.mjs --story --field` | Final build. Main Aven briefing at 141.428 s, all six optional assignments and all ten finds at 413.924 s wall, 405.88 s game clock, 59 mean fps. Verified 23 main lines, board reload and departure for Neris. | aven-survey.log |
| `node tests/play.mjs` | Final build with dialogue skips. 43 main stages, all six boss phases, 10 rescues, 3 packets, 4 achievements, completion and replay. 451.689 s wall, 445.36 s game clock, 58 mean fps, zero deaths. | district-skip.log |
| `npm run test:recovery` | Final build passed all three bridge crossings before the first objective, house collision, interiors, mouse, remapping, discovery, pause, reload, combat defeat, retry, reset and aspect ratio at 844 × 390, 960 × 900 and 1920 × 1080. Zero browser errors. | district-recovery.log |
| `npm run test:media` | Isolated C01 fixture passed skip, invalid clip and stalled transfer in 148, 90 and 2982 ms respectively. All resumed at 01.3. One concurrent attempt timed out waiting for the clip overlay. The same test passed when run alone. | district-media.log |
| In-app preview | Refreshed the open local tab from its paused previous build. Confirmed the overhead title and Start mission. Browser profiles retain the previous save namespace. | district/title.png and district/start.png show the corresponding Chrome views |

The final local preview and its compiled script both returned HTTP 200. Main JavaScript is dist/assets/index-DzkVdqVD.js. All passing chapter and assignment runs asserted no console errors or uncaught page errors. The automated browser runs used Standard. Challenge was covered by simulation only.

**Pending.** Human first-play timing and balancing, low-end graphics and additional browser coverage. The ten-minute and one-hour pacing goals remain unverified. Avoid extending these times with waits or repeated waves. The closest next step is a timed blind Standard run through the estate, optional routes, Warden and Command, then route-specific expansion of the Neris rescue and Thalos investigation. See PROGRESS.md.

**Blocked by missing inputs.** No creator art, music or video is present. All scenery, characters and portraits use temporary Canvas geometry, with dialogue fallback and nonmusical Web Audio effects. The exact asset slots and rights ledger are in assets/README.md. Valid creator video playback and final artwork placement cannot be verified until supplied. No publishing or competition submission was performed.

## Files and continuation

Changed paths relative to `pre-overhead-20261229` are grouped below. Use `git diff --name-status pre-overhead-20261229 codex-overhead-20261229` to compare directly.

- Root and media — AGENTS.md, HANDOFF.md, PROGRESS.md, README.md, package.json, assets/README.md
- docs/ — 01-Story-Bible-Campaign.md, 03-Main-Character-Design.md, 04-Demo-Dialogue-Script.md, 05-Animation-Cutscene-Plan.md, 06-Images-Pixel-Art-Assets.md, 07-Local-Codex-Development-Plan.md, 08-OG-Refinement.md, 09-Future-Features.md
- src/ — actors.ts, audio.ts, combat.ts, data.ts, enemies.ts, equipment.ts, game.ts, main.ts, missions.ts, physics.ts, player.ts, render.ts, save.ts, scenery.ts, style.css, ui.ts, world.ts
- tests/ — game.test.mjs, media.mjs, play.mjs, recovery.mjs, routes.test.mjs

Local tag `codex-overhead-20261229` is the continuation baseline. The source entry is index.html → src/main.ts. The compiled site is dist/. Logs and screenshots under qa-output/ are local only. Use the district/ subfolder for overhead screenshots. Older files elsewhere under qa-output/ include historical results. The complete archive for this build is qa-output/OG-Overhead-20261229.zip.

Codex or Antigravity should read AGENTS.md and this file, inspect `git status`, and confirm which tag is checked out. Hand off the working tree to a single writer. Antigravity should continue in a separate non-submission copy from the new tag. Keep competition work and prior tags intact. Use README.md for run commands, keyboard controls, settings and save behavior. No new packages or changes to the lockfile were needed.
