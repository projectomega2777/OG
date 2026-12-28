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
Every stem below takes a .png or .webp extension, in that order. The sprite, portrait, foreground and effects slots need transparency. Use exact lowercase names. Render scale is 576 × 324, integer-rounded camera, 32-pixel ground tiles.

| Path relative to assets/ | Exact stems or expansion | Layout |
|---|---|---|
| sprites/characters/ | nicris, jan, lina, rook, ivara, sol, sera, dock-operator, survivor | Horizontal row of 64 × 64 frames. Foot anchor at bottom center, face right. Idle, four run frames, air, firing. A single frame also works. |
| sprites/enemies/ | rusher, scout, guard, turret, target, sentinel | Single square pose, 64 × 64. Centered, face right. Sentinel draws at twice the standard scale. |
| portraits/ | nicris, jan, lina, rook, ivara, sol, sera, dock-operator, survivor, iris, radio, sentinel | 64 × 64 square portrait |
| backgrounds/ | For each of garden, academy, command, docks, lab, colony, ruins, vault, port, append -0, -1, -2, -3 | Layer 0 is a 576 × 324 sky. Layers 1–3 are 1152 × 324 seamless far city, near city, architecture. Put no collision features in decorative layers. |
| tiles/ | garden, academy, command, docks, lab, colony, ruins, vault, port | 32 × 64 ground section with surface at top |
| ui/ | title | Optional full 576 × 324 background including terrace. Leave left third dark and omit text. |
| fx/ | relic | Eight 128 × 128 frames side by side |

For example, assets/backgrounds/garden-0.png and assets/portraits/lina.png are real loader paths. Adding or renaming assets requires restarting dev or rebuilding. Vite resolves URLs, and a browser only requests the art referenced by the current scene. Only the active video is attached. Final art still needs pose-specific animation tuning and in-browser inspection. Keep originals out of public/ and dist/.

## Provenance
Record every later delivery here with logical ID, author, generator and version if applicable, prompt or source reference, original location, approved export filename, usage permission, required on-screen attribution, approval date and reviewer. Preserve any mandatory credits in the game as well. There are no creator media deliveries to list yet.

- Story and script are supplied local OG documents. No private chat access was assumed.
- Temporary visuals, layout, and nonmusical synthesized effects were implemented by Codex for this project. This build is separate from a verified contest entry.
- Silkscreen and Space Grotesk are bundled locally via Fontsource. SIL Open Font License 1.1 texts and author notices ship under public/licenses/ and dist/licenses/.
