# OG development handoff · 29 Dec 2026 IST
Codex (GPT-6 based), development/codex, local only. Baseline dc04252 is creator planning. No Astra-produced implementation was present. This work is separate development, with no assertion of contest eligibility. No publication.
## A · Aven vertical slice
Implemented five checkpoints, start, dialogue, training, combat, ability choice, briefing, slice win and replay with temporary geometry. No external creator media. Node 26.13.0, npm 11.20.0, Git 2.56.0. Exact changes are listed by git diff --name-only planning-20261229 slice-20261229.
- npm run build passed. Local dist/ preview using npm run preview -- --port 46129 --strictPort. Port 4173 already occupied.
- npm test passed 5/5. node tests/play.mjs --smoke passed movement, jump, dash, pause, log and reload checks. node tests/play.mjs passed Chrome 159.0.8154.113 at 1280×720, all five stages and replay, 46.586 s wall, mean 59 fps, dialogue skipped. No console or page errors in passing runs. An initial run stalled at a held movement key across rooms. Preserved held input on uninterrupted transitions and re-pressed keys in the regression driver. Local screenshots under qa-output/.
- At this point, chapter expansion, a browser defeat test and creator media were pending. The vertical slice did not run for ten minutes. See the later milestones below for current status.

## B–C · Chapter and presentation

Code checkpoint d7f6afe. The creator’s final pasted prompt supersedes the flat background direction. Fixed-plane side-scrolling physics run at 120 Hz, with Canvas parallax, foreground occlusion, shading, weather and ambient lights. No 3D gameplay, image generation, video generation, external music, paid services, tracking, deployment or remote Git actions. This local implementation and QA were performed by Codex (GPT-6 based). No other agent edited this tree through this session. The untracked creator backlog docs/09-Future-Features.md appeared during work and was read, left unchanged and excluded from the implementation commits.

Implemented 33 checkpoints across Aven, Neris, Thalos, Veyra and the return to Aven. Includes assisted and pointer fire, parry, dash, timed escapes, destructible supplies, rescues, hazards, optional upper routes, three evacuation defenses, a three-phase Sentinel, four awards, evidence, module choice, limited relic, replay and Challenge. The English dialogue reader consumes docs/04-Demo-Dialogue-Script.md directly. No hidden campaign narrative is imported. Saves are browser-local, at stage starts. The current stage starts over on reload. There is no cloud sync.

**Changed paths relative to dc04252**

- Root files are .gitattributes, .gitignore, index.html, package.json, package-lock.json, tsconfig.json, README.md and HANDOFF.md.
- src/ contains actors.ts, assets.ts, audio.ts, cinema.ts, combat.ts, data.ts, dialogue.ts, enemies.ts, game.ts, main.ts, missions.ts, paint.ts, physics.ts, player.ts, render.ts, save.ts, scenery.ts, style.css and ui.ts.
- tests/ contains game.test.mjs, routes.test.mjs, play.mjs, recovery.mjs and media.mjs.
- assets/README.md lists missing inputs, exact filenames, frame layout and permissions. Empty .gitkeep files preserve assets/{backgrounds,cutscenes,fx,portraits,sprites/characters,sprites/enemies,tiles,ui}/. Bundled fonts include public/licenses/silkscreen.txt and public/licenses/space-grotesk.txt.
- No creator-supplied images, clips, or audio were available. All figures and scenic layers are runtime placeholders. All 12 clip cues currently fall through to dialogue. The clips and image adapters need final-media validation. The reference was available as text prompts only.

## D · Verification

The chapter build runs on [loopback port 46129](http://127.0.0.1:46129/). Use `npm run preview` if stopped. See README.md for development, dependencies and controls. Build output is dist/. All automated browser checks use fresh headless profiles. Screenshots and test logs live in ignored qa-output/. These are developer checks, not human playtests.

- `npm run build` passed the TypeScript check and Vite production build. The compiled JS index-BoVz7h9B.js is 66.40 kB, 29.69 kB gzip, before any creator media.
- `npm test` passed 13/13. Includes both route simulations (Standard with Flux and Challenge with Reinforced suit), all 114 numbered lines in order, all 12 clip IDs, loss conditions, combat and rescue checks. Simulated times are excluded from duration claims.
- `node tests/recovery.mjs` passed on Chrome 159.0.8154.113. `$env:BROWSER='msedge'` followed by the same command passed on Edge 159.0.4402.78. Rebound jump, typewriter disabled, large text, garden interaction, saved flight course after reload, intentional fall, retry, pause freeze, restart, journal, cancel and confirm reset. Checked 16:9 containment at 844×390, 960×900 and 1920×1080. No page or console errors in those runs.
- `node tests/media.mjs` passed in isolated Vite fixtures with deliberately invalid C01. The click skip, decoder error and stalled download returned to line 01.3 in 77 ms, 65 ms and 3001 ms. These fixtures are under qa-output/media-*/. Successful playback of creator footage has not been tested.
- `node tests/play.mjs` on the first complete chapter before the Sentinel and dialogue refinements passed in 357.071 seconds wall time at 60 mean fps with dialogue skipped. Ten rescues, three evidence packets, four achievements, standard replay and zero retries. Preserved in qa-output/og-first-round-20261229.zip. This is a historical build only.
- Testing found duplicated dialogue when an isolated line was interpreted as a range. Corrected that parser and added an ordered coverage check. An earlier story test on the old build timed out in the Thalos sequence. Simultaneous headless runs also caused missed jumps on the training course. Use one browser test at a time. Earlier test logs such as story.log and final-story.log are incomplete and should not be used for timing.

### Final continuous playthrough

`node tests/play.mjs --story` against the production preview passed on Chrome 159.0.8154.113, headless 1280 × 720. From Start mission to Chapter complete took **439.477 seconds wall time (7:19)**. The game recorded 439.144 seconds. The browser averaged 60 animation frames per second over this run. No page exceptions, console errors, retries or checkpoint warps were observed. The keyboard driver followed the fast route and advanced once each line finished typing. This is much shorter than the one-hour target. It excludes natural reading pauses, exploratory play and future videos.

The final browser test matched all 114 numbered lines against the creator script, traversed all 33 checkpoints, acquired three packets and the relic, rescued ten people, detected all three Sentinel phases and earned the four listed awards. Final score 38,565 with the Reinforced suit. The test then started Challenge at the garden. The full Challenge route was exercised by simulation only. No user saves were touched. The browser driver gained a small ledge-grace check while this run was in progress, after the test process loaded. The game code was unchanged.

| First entry | Elapsed game clock |
|---|---|
| Neris | 01:02 |
| Thalos | 01:54 |
| Veyra | 02:55 |
| Aven debrief | 04:35 |
| Outer port | 05:12 |
| Sentinel | 06:38 |
| Observatory | 07:00 |
| Chapter complete | 07:19 |

Verified the local entry, JS and CSS each returned HTTP 200. The final development tag is codex-chapter-20261229. Reproducible source is in Git. The local build backup qa-output/OG-Codex-20261229.zip includes dist/, README, this handoff, the media manifest, tests.log, verified-story.log and selected browser screenshots. The JS file SHA-256 is 130F28134473003FA2C8F96E7F6465F02B287EC46990FACF9EAC4186317CAAC9. Serve dist/ as the HTTP root. Do not upload this internal QA archive.

## Pending, blocked and next work

1. **Duration is below target.** Run a first-time keyboard playtest at normal reading speed, including attempts and route choices. Record checkpoint splits for garden to briefing, docks to evidence, Veyra, home, evacuation and observatory. Separate active play, dialogue and retries. There is no human hour-long playthrough. A single automated run is not a typical-player estimate.
2. **Next implementation increment.** Expand Aven’s existing training arc first. Prototype a moving-platform crossing with a recoverable lower path, a parry course where reflected shots disable elevated targets, and a scored drill protecting Rook’s route. Keep exits clear and provide a checkpoint before each new skill. Compare human completion times and failure points against slice-20261229. Keep only sections that develop a distinct skill. Do not inflate walking distances or repeat ordinary waves.
3. **Subsequent increments.** Build out Neris with an escorted cargo-lift descent and Thalos with a moving receiver deck that makes evidence recovery depend on traversal. Extend Veyra’s existing evacuation with a player-chosen high-risk rescue lane and make the port’s three departures use distinct defense positions. Keep the current English lines, story order and four-world limit. Time and test each increment independently. Get review before adding new canon. The later creator backlog stays separate.
4. **Media blocked on delivery.** Use the creator’s chosen C01 first. Check framing, skip and failure on the actual export, then repeat for the other clips. See assets/README.md. The current sprite adapter has limited poses. A full art, animation and collision alignment pass is pending. No music is included.
5. **QA limits.** Full round testing uses Chrome desktop. Edge coverage is limited to the recovery script. No Safari, Firefox, gamepad, touch-only, manual audio mix, real clip decode or low-end hardware sign-off. Browser input is keyboard-first, with pointer aiming. Saves are stored by origin. Keyboard automation can miss timing under severe machine load.
6. **Contest / public build blocked.** This is local Codex development. No separately verifiable Astra-produced game was available. Preserve any later Astra-only checkpoint independently. Do not represent this branch as Astra-authored. No organizer eligibility determination was made, and no site was published, signed-out public test run, or entry submitted. Publication and submission remain creator decisions.
