# OG · Boundary 01

A local overhead 2.5D action RPG. Play as NICRIS, meet Lina in the observatory garden, train with Rook and report to Ivara. Explore Aven in any direction. After the briefing, pick a field assignment or depart for Neris. Recover three evidence packets, protect the evacuation and finish the observatory sequence. This Codex development build has no public deployment or verified Astra checkpoint.

## Play locally

Open [OG on this computer](http://127.0.0.1:46129/) while preview is running. The title has a field guide, settings, mute and fullscreen controls. No player account, external service, paid content or installer is needed.

If the preview has stopped, from PowerShell run the following in the current checkout.

```powershell
Set-Location -LiteralPath 'D:\Gaming\og'
npm run preview
```

For a fresh checkout, install the locked packages with `npm ci`, then run `npm run build` before preview. This development environment used Node 26.13.0 and npm 11.20.0. The existing preview uses the compiled dist/ directory, which needs an HTTP server. Opening index.html directly from Explorer will not work.

Use `npm run dev` for the development server at [port 46128](http://127.0.0.1:46128/). The host is loopback only. Save slots are per browser profile and origin, so switching between dev and preview also switches saves. A port-in-use warning may mean an existing OG server is running. Do not stop another project to free a port.

## Controls

| Action | Default |
|---|---|
| Move | WASD or arrows. Combine two directions to move diagonally. |
| Dodge | Space or Shift. Move to select a direction. |
| Shoot | Hold J to track a visible enemy, or point and hold the mouse button. |
| Pulse blade | K. Break a guard’s shield or reflect approaching fire. |
| Interact | E to speak, scan, enter a building, leave or claim a discovery |
| District map | M to open and close |
| Null Relic | F after acquisition, when charged |
| Advance dialogue | Enter, E, Space or click. First press finishes typing. |
| Skip | Q or Esc for dialogue. Click Skip or press a key during a clip. |
| Pause / journal | Esc / Tab |
| Menus | Arrow keys, Enter or mouse |

The gold trail points toward the current objective. Blue doors lead indoors. Violet signals grant three additional maximum health and restore health once per discovery. The map shows all active objectives, including scans you can do in any order. Cross the river by any of three bridges and return to Command after the Warden. Choose a stronger suit or faster dodge recovery.

Watch the cyan health and amber dodge bars. Shoot supply crates for healing. Use E to gather an escort and keep the unit near you until you both reach extraction. Defend the cyan ring during gate attacks. Evade marked lanes and attack bosses after the gold shield drops.

## Optional Aven assignments

The briefing opens six assignments. Each first clear grants 500 bonus points. Completed assignments carry a diamond on the board. Pause and choose **Leave assignment** to return early. **Depart for Neris** advances the main story.

| Assignment | Goal |
|---|---|
| Open patrol | Visit the six outdoor landmarks and four home archives in any order. Earlier finds count. Return to Command and press E. |
| Express route | Choose a fast route between eight timed courier stops. |
| Counterfire | Parry incoming shots with K. Turrets here only take damage from reflected shots. |
| Lifeline | Guard a training unit across the river through successive ambushes. |
| Woodland sweep | Secure four forest posts while dodging impacts. |
| Overdrive | Face the Warden with flanking enemies and incoming strikes. |

**Saving.** Each stage begins at a checkpoint. Retry or reload and Resume to restart that stage with full health. Discoveries persist. The optional board also saves between assignments. Pause freezes the run. Confirming New game replaces the current run and keeps preferences and best scores. Challenge adds damage, faster attacks and tighter deadlines. Rescue assist reduces damage and extends timers in Standard. The current save namespace is `og.district.2`. Older saves are untouched.

## Checks

- `npm test` runs the deterministic movement, combat, progression, script order and route tests without a browser.
- With the preview running, `npm run test:recovery` checks camera movement, doors, collision, discoveries, controls, defeat, retry, reload, reset and viewport sizes.
- `npm run test:field` plays Aven from a new game, checks its dialogue, visits the assignment board, completes all six assignments, reloads the save and departs for Neris.
- `npm run test:browser` plays through the preview with dialogue skips. `npm run test:story` waits for every numbered line to match the approved script. These use an isolated headless Chrome profile, real-time keyboard events and a read-only state probe enabled by ?qa=1. No warps or prefilled saves. Run browser tests one at a time to avoid input timing jitter. Use `$env:BROWSER='msedge'` to select installed Edge instead.
- `npm run test:media` creates a disposable dev fixture in qa-output/ with a corrupt C01 and verifies skipping, failure and timeout behavior. It does not supply or validate finished footage.
- Developer screenshots and logs go in qa-output/. No telemetry is sent.

## Project files

- [Handoff and test results](HANDOFF.md)
- [Milestones and next work](PROGRESS.md)
- [Creator asset checklist and credits](assets/README.md)
- [Game instructions](AGENTS.md) and [approved dialogue](docs/04-Demo-Dialogue-Script.md)
- [Aven data](src/data.ts), [chapter encounters](src/missions.ts), [gameplay simulation](src/game.ts), [browser entry](src/main.ts)

The checked-in script is the source of the numbered English dialogue. The executable does not import future campaign notes. Treat the art as placeholders and the quest duration as a measured prototype. Keep the development branch separate from any later verified competition work.
