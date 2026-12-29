# OG · Boundary 01

A browser-native, original elevated top-down 2.5D pixel-art sci-fi action RPG starring **NICRIS**. Features full **English and Hindi (हिन्दी)** support, dual switchable cameras with gentle lookahead, compact expressive characters with snappy locomotion & secondary cape sway, clean 64×64 portraits, an expanded **`2320×1520` cliff-top Aven neighborhood** with **morning/day/evening/night lighting**, culturally distinct **Neris docks**, **Thalos arctic array**, **Veyra festival world**, and **Outer Port** evacuation zones, **interactive daily-life morning routine**, a **5-slot mouse weapon hotbar**, a **glowing walkable quest trail**, bilingual **neighbor cinematics**, an interactive **4-planet Star Map**, layered audio/music/voice hooks, and the playable **Reality Fracture** cel-shaded 2D boss phase prototype on **Training Warden Phase 3** (`Fracture 3D` beta off by default).

**Active branch:** `development/antigravity-visual-20261229` (non-submission Antigravity continuation of Astra's preserved `4ac58dd` visual pass). Codex checkpoints remain untouched on `development/codex` (`f5dfbae`), `checkpoint/codex-camera-20261229` (`7f85938`), and `checkpoint/astra-visual-20261229` (`4ac58dd`). No deployment or competition submission has been performed.

## Play Locally

Open [http://127.0.0.1:46129/](http://127.0.0.1:46129/) while preview is running, or start it in PowerShell:

```powershell
Set-Location -LiteralPath 'D:\Gaming\og'
npm run build
npm run preview
```

## Controls

| Action | Default |
|---|---|
| Move | `WASD` or Arrow keys (8-way normalized, snappy accel/brake) |
| Dodge / Resonance Evade | `Space` or `Shift` |
| Select weapon | Click **Hotbar**, scroll **Mouse Wheel** (in play), or keys `1`–`5` (`Sidearm`, `Pulse Blade`, `Vane Sabre`, `Rift Tonfas`, `Lumen Pike`) |
| Attack (mouse) | **Left-click** world (aimed ranged fire or directional melee combo) |
| Ranged / Melee (keys) | `J` (auto-tracking fire) / `K` (3-hit melee combo, parry, **Resonance Break** in Fracture) |
| Interact / Daily Routine | `E` (water plants, pick up/deliver parcel, Observatory sky sweep, Watchtower beacon, talk, doors, scan, discoveries) |
| Null Relic | `F` (after Veyra acquisition, when charged) |
| Switch camera | `C` or bottom-right button (**Exploration View** ↔ **Cinematic View**) |
| District map & Trail toggle | `M` (toggle **Route trail** On/Off or jump to Star Map) |
| Interactive Star Map | `G` (scroll or `+`/`−` to reveal **Aven → Neris → Thalos → Veyra**) |
| Pause / Mission Log / Replay Scenes | `Esc` / `Tab` |
| Settings | Toggle **Language (`EN`/`हिन्दी`)**, **Fracture FX**, **Fracture 3D (Beta)** (default Off), **Route trail**, **Cinematics**, and independent **SFX / Music / Voice** sliders |
| Skip FX / Dialogue / Scenes | `Q` or `Esc` |

## Verification Commands

- `npm run build` — `tsc --noEmit && vite build`
- `npm test` — 35 deterministic unit & route tests (incl. matte daylight invariants, interior clearances & once-only local inspections)
- `npm run test:camera` · `npm run test:features` · `npm run test:fracture` · `npm run test:recovery` · `npm run test:media` (stabilized `route()` walker)
- `node tests/polish_shots.mjs before|after` — 12-scene matched lighting, interior & animation-strip comparison (`qa-output/polish-20261229/`)
- `node tests/gallery.mjs after` — 10-shot visual gallery (`qa-output/astra-visual-20261229/after/`)
- `node tests/showcase.mjs before|after` — 16-shot matched showcase across Aven & all 5 locales (`qa-output/visual-v2/`)
- `npm run test:story` — Full Chrome 43-stage playthrough (`114/114` lines, both 3-phase bosses, `0` deaths; automated game clock `~8m33s`)

## Key Documents

- [HANDOFF.md](HANDOFF.md) · [PROGRESS.md](PROGRESS.md) · [AGENTS.md](AGENTS.md)
- [docs/09-Future-Features.md](docs/09-Future-Features.md) (approved 3D spaceship flight & **The World Without You** notes) · [docs/10-Creative-Options.md](docs/10-Creative-Options.md)
- [docs/11-Audio-And-Voice-Production.md](docs/11-Audio-And-Voice-Production.md) · [docs/12-Asset-Generation-Checklist.md](docs/12-Asset-Generation-Checklist.md) · [docs/13-Cinematic-Production-Manifest.md](docs/13-Cinematic-Production-Manifest.md)