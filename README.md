# OG · Boundary 01

A local, keyboard-first browser action game. Play NICRIS, investigate the attacks, recover three evidence packets and protect the evacuation. Complete the observatory sequence to finish the chapter. This is the Codex development build. It has no public deployment or verified Astra checkpoint.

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
| Run | A / D or left / right arrows |
| Jump | Space or up arrow. Hold for height. |
| Dash | Shift. Jump first to clear wide gaps. |
| Shoot | Hold J for assisted forward fire or point and hold the mouse button. |
| Pulse blade | K. Break a guard’s shield or reflect approaching fire. |
| Interact | E near an amber marker |
| Null Relic | F after acquisition, when charged |
| Advance dialogue | Enter, E, Space or click. First press finishes typing. |
| Skip | Q or Esc for dialogue. Click Skip or press a key during a clip. |
| Pause / journal | Esc / Tab |
| Menus | Arrow keys, Enter or mouse |

Watch the cyan health and amber dash bars. Use crates as cover, then shoot them to expose health. Upper ledges offer optional score pickups. Follow the arrow toward remaining targets, then leave by the cyan gate. On escort missions use E for every survivor and lead them to the exit. On gate defense keep attackers away from the cyan line. During the Sentinel fight, avoid the lane telegraphs and punish openings after the gold shield drops.

**Saving.** Each stage begins at a safe autosave. Restart restores the current stage, including fresh health and unclaimed pickups. Resume after a reload returns to the latest stage start. Pause freezes the run. A confirmed New game replaces the run, keeping preferences and best scores. Replay offers Challenge with stronger and faster enemies and tighter escape limits. Rescue assist reduces incoming hit damage and adds time to Standard escapes.

## Checks

- `npm test` runs the deterministic movement, combat, progression, script order and route tests without a browser.
- With the preview running, `node tests/play.mjs --smoke` checks the opening. `npm run test:recovery` covers controls, a fall and retry, reload, reset and viewport checks.
- `npm run test:browser` plays through the preview with dialogue skips. `npm run test:story` waits for every numbered line to match the approved script. These use an isolated headless Chrome profile, real-time keyboard events and a read-only state probe enabled by ?qa=1. No warps or prefilled saves. Run browser tests one at a time to avoid input timing jitter. Use `$env:BROWSER='msedge'` to select installed Edge instead.
- `npm run test:media` creates a disposable dev fixture in qa-output/ with a corrupt C01 and verifies skipping, failure and timeout behavior. It does not supply or validate finished footage.
- Developer screenshots and logs go in qa-output/. No telemetry is sent.

## Project files

- [Handoff and test results](HANDOFF.md)
- [Creator asset checklist and credits](assets/README.md)
- [Game instructions](AGENTS.md) and [approved dialogue](docs/04-Demo-Dialogue-Script.md)
- [Aven data](src/data.ts), [chapter encounters](src/missions.ts), [gameplay simulation](src/game.ts), [browser entry](src/main.ts)

The checked-in script is the source of the numbered English dialogue. The executable does not import future campaign notes. Treat the art as placeholders and the quest duration as a measured prototype. Keep the development branch separate from any later verified competition work.
