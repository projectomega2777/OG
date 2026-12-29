# OG media manifest · development
No creator image, audio, video or approved C01 reference file was in the project at inspection. The text brief in prompts/ is the visual reference for this build. All the slots below are **missing** and optional. Project-authored Canvas geometry provides temporary scenery, actor poses, portraits, effects, and interface elements. Missing cinematics go directly to the corresponding dialogue. No media generation or stock downloads were used. The only sound is nonmusical Web Audio feedback.

## Cinematics
The game resolves these relative to assets/cutscenes/ in src/assets.ts. MP4 (H.264) is preferred, WebM with the same stem is also accepted. Use one silent, compressed 16:9 export per cue, ideally 720p. Neither dialogue nor a logo should be burned into frames. Save the approved original separately, preserve any required attribution, and confirm media rights before distribution.

| Slot | Missing filename | Cue | Target |
|---|---|---|---|
| C01 | C01_aven_garden.mp4 | Lina and NICRIS at the seedling | 6–8 s |
| C02 | C02_commander_briefing.mp4 | Ivara’s briefing | 6 s |
| C03 | C03_transit.mp4 | Transit to Neris | 5 s |
| C04 | C04_neris_rescue.mp4 | Witness | 5 s |
| C05 | C05_thalos_recording.mp4 | Sol’s handoff | 5 s |
| C06 | C06_veyra_invasion.mp4 | Skyline fracture | 7 s |
| C07 | C07_relic.mp4 | Vault | 6 s |
| C08 | C08_debrief.mp4 | Ivara’s reaction | 6 s |
| C09 | C09_home.mp4 | Lina’s garden | 5 s |
| C10 | C10_emergency.mp4 | Outer port alert | 5 s |
| C11 | C11_sentinel.mp4 | Sentinel arrival | 5 s |
| C12 | C12_boundary01.mp4 | Observatory | 8 s |

Keep Flow/Gemini comparison results and original source files outside the runtime globs. The creator owns the comparison using the three C01 prompts. Use the selected, authorized export only. C07 has a half-second in-engine skyline at activation. Coordinate the final clip’s timing to avoid duplicating that moment.

## Image slots
Every stem below takes a .png or .webp extension, in that order. Use lowercase names and transparent sprites, portraits, props and effects. Compose for the elevated overhead camera. The internal view is 576 × 324. Rendering rounds camera positions to whole pixels. Keep roofs, trees and buildings separate from the ground so they can fade when characters pass behind them.

| Path relative to assets/ | Exact stems or expansion | Layout |
|---|---|---|
| sprites/characters/ | nicris, jan, lina, rook, ivara, sol, sera, dock-operator, survivor, resident | 64 × 64 frames, feet at bottom center. Columns are idle, four walk frames, firing. Rows are south, east and north. West mirrors east. A single 64 × 64 frame also works. |
| sprites/enemies/ | rusher, scout, guard, turret, target, warden, sentinel | Single square pose, 64 × 64, centered and facing right. Bosses draw at twice the standard scale. |
| portraits/ | nicris, jan, lina, rook, ivara, sol, sera, dock-operator, survivor, iris, radio, sentinel | 64 × 64 square portrait |
| backgrounds/ | Reserved for future approved district floor layers | Terrain, paths, inlays and water currently use Canvas. No background file is required or loaded here. |
| tiles/ | house, tree, pine, lamp, wall, flower, rock, fountain, screen, table, shelf, shuttle, pylon, cargo, crystal | One overhead prop per kind, native pixel dimensions. Anchor at bottom center. Match the footprint in src/world.ts. Heights can extend above the footprint. |
| ui/ | title | Optional 576 × 324 overhead estate view. Leave left third dark and omit text. |
| fx/ | relic | Eight 128 × 128 frames side by side |

The first suggested deliveries are assets/sprites/characters/nicris.png, assets/portraits/lina.png and assets/cutscenes/C01_aven_garden.mp4. Restart dev or rebuild after adding or renaming files. Keep masters outside the runtime globs, public/ and dist/. Vite resolves URLs. Only the current clip is attached. Final art still needs pose, footprint, occlusion and animation checks in the browser. The general house and wall slots currently cover several sizes. Add size-specific variants before approving final architecture.

## Audio slots (added on `development/antigravity`)
No creator music or voice files are present yet. Missing audio falls back cleanly with zero errors and never blocks gameplay.
- `assets/audio/music/{aven_peace,transit_mystery,combat_tension,boss_encounter,cliffhanger_end}.{ogg,mp3,wav}` — Seamless original loops (crossfade + ducking under dialogue/voice).
- `assets/audio/voice/{en,hi}/<lineId>.{ogg,mp3,wav}` — Bilingual voice lines `01.1` through `12.12`. Full casting sheet & script: `docs/11-Audio-And-Voice-Production.md`.
- See `docs/12-Asset-Generation-Checklist.md` for the full missing art/video/audio checklist.

## Provenance
Record every later delivery here with logical ID, author, generator and version if applicable, prompt or source reference, original location, approved export filename, usage permission, required on-screen attribution, approval date and reviewer. Preserve any mandatory credits in the game as well. There are no creator media deliveries to list yet.

- Story and script are supplied local OG documents. No private chat access was assumed.
- Base overhead build & dual-camera checkpoint (`f5dfbae`, `7f85938`) were created by local Codex (GPT-6 based). Cliff-top Aven upgrades, 4-planet procedural star map, fictional melee weapon slots, bilingual EN/HI localization, and layered audio/voice hooks on `development/antigravity` were created by **Antigravity** (Gemini Helium). This branch is separate from any verified ChatGPT contest entry.
- Silkscreen and Space Grotesk are bundled locally via Fontsource. SIL Open Font License 1.1 texts and author notices ship under public/licenses/ and dist/licenses/. Devanagari renders via local system fonts (`Nirmala UI` / `Noto Sans Devanagari`).
