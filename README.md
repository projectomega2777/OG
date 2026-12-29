# OG · Boundary 01

A browser-native, original elevated top-down 2.5D pixel-art sci-fi action RPG starring **NICRIS**. Features full **English and Hindi (हिन्दी)** support, dual switchable cameras, an expanded **`2320×1520` cliff-top Aven neighborhood** with **morning/day/evening/night lighting progression**, **interactive daily-life morning routine** (garden watering, estate parcel delivery choice, Observatory 4-world sky sweep, living NPC patrols & contextual reactions), a **5-slot weapon hotbar with mouse-wheel & left-click combat**, a **glowing walkable quest trail**, bilingual **neighbor cinematics**, an interactive **4-planet Star Map**, a **layered audio/music/voice system**, and the playable **Reality Fracture** cel-shaded 2D boss phase prototype on **Training Warden Phase 3**.

**Active branch:** `development/antigravity` (non-submission Antigravity continuation; Codex baselines remain preserved on `development/codex` at `f5dfbae` and `checkpoint/codex-camera-20261229` at `7f85938`). No deployment or competition submission has been performed.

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
| Move | `WASD` or Arrow keys (8-way normalized) |
| Dodge / Resonance Evade | `Space` or `Shift` |
| Select weapon | Click **Hotbar**, scroll **Mouse Wheel** (in play), or keys `1`–`5` (`Sidearm`, `Pulse Blade`, `Vane Sabre`, `Rift Tonfas`, `Lumen Pike`) |
| Attack (mouse) | **Left-click** world (aimed ranged fire or directional melee combo) |
| Ranged / Melee (keys) | `J` (auto-tracking fire) / `K` (3-hit melee combo, parry, **Resonance Break** in Fracture) |
| Interact / Daily Routine | `E` (water plants, pick up/deliver parcel, Observatory sky sweep, talk, doors, scan, discoveries) |
| Null Relic | `F` (after Veyra acquisition, when charged) |
| Switch camera | `C` or bottom-right button (**Exploration View** ↔ **Cinematic View**) |
| District map & Trail toggle | `M` (toggle **Route trail** On/Off or jump to Star Map) |
| Interactive Star Map | `G` (scroll or `+`/`−` to reveal **Aven → Neris → Thalos → Veyra**) |
| Pause / Mission Log / Replay Scenes | `Esc` / `Tab` (shows **Morning & neighborhood (x/3)**, **Armory**, **Star Map**, **Replay scenes**, **Design Lab**) |
| Settings | Toggle **Language (`EN`/`हिन्दी`)**, **Fracture FX** (2D cel vs pixel fallback), **Route trail**, **Cinematics**, and independent **SFX / Music / Voice** sliders |
| Skip FX / Dialogue / Scenes | `Q` or `Esc` |

## Verification Commands

- `npm run build` — `tsc --noEmit && vite build`
- `npm test` — 34 deterministic unit & route tests
- `npm run test:fracture` — Chrome morning routine (3/3), lighting, parcel, Observatory, contextual NPCs, Warden Phase 3 Reality Fracture EN/HI, wheel swap, FX fallback, retry reset (`~60 fps`)
- `npm run test:camera` · `npm run test:features` · `npm run test:recovery` · `npm run test:media`
- `npm run test:story` — Full Chrome 43-stage playthrough (`114/114` lines, both 3-phase bosses, `60 fps`, replay)

## Key Documents

- [HANDOFF.md](HANDOFF.md) · [PROGRESS.md](PROGRESS.md) · [AGENTS.md](AGENTS.md)
- [docs/04-Demo-Dialogue-Script.md](docs/04-Demo-Dialogue-Script.md) · [docs/10-Creative-Options.md](docs/10-Creative-Options.md)
- [docs/11-Audio-And-Voice-Production.md](docs/11-Audio-And-Voice-Production.md) · [docs/12-Asset-Generation-Checklist.md](docs/12-Asset-Generation-Checklist.md) · [docs/13-Cinematic-Production-Manifest.md](docs/13-Cinematic-Production-Manifest.md)
