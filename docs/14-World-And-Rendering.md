# OG shared world and rendering

Local Codex pass on the mixed-tool branch `development/codex-aven-district`. The four-world expansion below is a proposal. The current playable map retains its original dimensions.

## Runtime boundary for Gemini

The application constructs one `Game` for a stage. The existing stage loader, retry and checkpoint logic own that lifecycle. A view switch updates only the stored preference and `g.cam.mode`. Use the following entry points.

| Contract | Owner | Responsibility |
|---|---|---|
| `Game.step` | `src/game.ts` | Single 120 Hz simulation. Player, energy, inventory, foes, projectiles, escort, objectives, effects and interactions |
| `World` | `src/world.ts` | Static district geometry, doors, NPCs, roads, water, encounter rings and discoveries |
| `Run`, `Settings` | `src/save.ts` | Existing v2 data and preferences under `og.district.2`. Preserve the `exploration` and `cinematic` keys |
| `Frame`, `Projection`, `Camera` | `src/camera.ts` | World-to-viewport projection and inverse, tracking, transition and aim |
| `WorldRenderer.play(game, quality, motion, lang)` | `src/render.ts` | Read the supplied game, draw one frame, no simulation or writes to gameplay state. TypeScript's Readonly is shallow |
| `Render.play` | `src/render.ts` | Shared lighting transition and view dispatch. The existing short Fracture effect has its own override |
| `apply`, `switchCamera`, `tick` | `src/main.ts` | Controls, remapping, settings, game loop, dialogue, cinematic override, DOM HUD and sound |

The existing Canvas renderers share a depth-sorted sprite pass. 2D uses the orthographic floor at native pixel scale, a 768 × 432 outdoor viewport, 576 × 324 room and circular gameplay radii. Town sprites have illustrated fronts and roofs, like the target. 2.5D retains the angled floor, partner framing and 448-wide camera that pulls back to 512 in combat. Both use the live interpolated transform while switching. Ground coordinates increase east and south. An upright object is anchored by its feet. Project ground contact first, then subtract the visual height. In both views the projectile center has lift 13. The inverse accepts fractions of the actual game rectangle. Keep this consistent with camera shake, letterboxing, CSS scaling and live zoom.

For a future retro 3D backend, add a typed view entry, projection and renderer to their registries, update the v2 preference validator and extend the bilingual selector and cycling logic. Provide matching view/projection matrices and ray intersection with the gameplay plane. Share the same unprojection for fire and melee. Use a separate presentation surface for WebGL if needed, since the existing world canvas already owns a 2D context. Keep a Canvas fallback for unsupported devices, restore it on context loss and preserve the active session. Use the same time of day, NPC position helper, asset IDs, equipment and quest markers. Never run a second clock, collision engine, save, quest script or actor roster. The existing optional Fracture experiment is separate from a full world renderer.

## Content contract for DeepSeek

- Construct outdoor maps via `outside(region)` and rooms via `interior(region, room)`. Cached geometry stays fixed during play. Replace a district instance when changing static geometry so its ground and route caches cannot go stale. Aven's port belongs to Aven.
- Use `World.add` and `home` for solid props. Footprint bounds are x ± w/2 and y − h through y. The exterior contact is 23 units south of the door. Keep a free approach with room for a radius-7 player, larger route clearance and a safe exit in both directions. A roof, crown or lamp sprite can extend beyond its footprint. Update fade bounds for larger art.
- `World.road(width, ...points)` supplies centerlines and full widths. Terrain follows those centerlines. Navigation, line of sight, projectile blocking and the map consume the world. Only decorative details like grass, petals, reflections and low ground cover may be paint-only.
- River bounds and crossing centers live in `World.waters`. A crossing extends `halfBridge` units north and south before subtracting the actor radius. Falls are pairs of start and end rows in non-walkable water. Keep deck art, bridge rails, falls, map and collision tests aligned.
- Use stable IDs for stages, conversations, supplies, tasks, room labels and discoveries. Duplicate display names like Resident are cosmetic. New persistent NPCs need unique IDs. `liveNpcPos` in `src/daily.ts` resolves both interaction and render positions. Errands use a home point and a destination, a timed return and two pauses. Verify the whole segment against solids.
- Register a new objective through the shared stage data. Include doors, spawn, combat centers, pins and escort endpoints in route tests. Preserve approved English/Hindi dialogue and cinematic IDs. Do not add story reveals. No new saves per view. Test v2 resumption after adding any solid.
- New district content should be partitioned into connected areas with authored exits and bounded terrain caches. Avoid allocating the entire planned campaign as a single canvas or a single navigation grid. Defer new travel and story gates until approved.

## Reachable outdoor area budget

`node tests/area.mjs` measures the component reachable from an entry point in each exterior. It samples 8 × 8 cells at their centers with radius 7 and cardinal connections. This is a repeatable estimate. Narrow diagonal shortcuts may be missed. Rooms are excluded, so duplicating interiors cannot inflate the target. Use the same probe on eventual new connected districts and count each outdoor area once.

| World | Current reachable square units | Proposed total | Exploration focus |
|---|---:|---:|---|
| Aven including outer port | 3,459,584 | 12,000,000 | Connect terraces, gardens, a delivery loop, overlooks and evacuation approaches |
| Neris | 904,000 | 7,500,000 | Pier loops, rescue shortcuts, freight yards and service quays |
| Thalos | 1,025,792 | 7,500,000 | Linked research courtyards, receiver ridges and sheltered return routes |
| Veyra | 968,704 | 8,000,000 | Festival lanes, shelters, civilian escape routes and vault approaches |
| **Total** | **6,358,080** | **35,000,000** | **About 5.50× combined area** |

The planned range is 31,790,400 to 38,148,480 square units. These are area budgets. Do not multiply both axes by five. Keep the current mandatory chapter traversable while building optional loops. Before accepting each expansion, check that both directions have a purpose, recognizable silhouettes lead to the next stop, a shortcut rewards exploration, and timed objectives remain fair at the existing movement speed. Measure human pacing separately.

## Acceptance before integration

Run `npm run build`, `npm test`, `npm run test:camera`, `node tests/aven.mjs` and `npm run test:story` against a local production preview. Check fresh start, saved settings, doors, bridge collision, moving NPCs, held aim, combat, regional handoffs, recovery and chapter replay. Verify EN and HI on desktop and narrow windows. Keep screenshot probes and logs local. No release approval is implied.
