# OG · Boundary 01

A browser-native, original elevated top-down 2.5D pixel-art sci-fi action RPG starring **NICRIS**. Features full **English and Hindi (हिन्दी)** support, dual switchable cameras, an expanded **`2320×1520` cliff-top Aven neighborhood** (Market Quarter, South Cascade Park, 4 river bridges, waterfall, interactive neighbors), a **5-slot weapon hotbar with mouse-wheel & left-click combat**, an animated **glowing walkable quest trail** with toggle, skippable **bilingual neighbor cinematics** (fallback active), an interactive **4-planet rotating Star Map**, and a layered audio/music/voice system.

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
| Dodge | `Space` or `Shift` |
| Select weapon | Click **Hotbar** slot, scroll **Mouse Wheel** (in play), or keys `1`–`5` (`Sidearm`, `Pulse Blade`, `Vane Sabre`, `Rift Tonfas`, `Lumen Pike`) |
| Attack (mouse) | **Left-click** world (ranged fire with Sidearm, directional melee combo with equipped blade) |
| Ranged / Melee (keys) | `J` (auto-tracking fire) / `K` (3-hit melee combo, opens shields, reflects orange shots) |
| Interact | `E` (talk, enter/exit door, scan, claim discovery, neighbor scenes) |
| Null Relic | `F` (after Veyra acquisition, when charged) |
| Switch camera | `C` or bottom-right button (**Exploration View** ↔ **Cinematic View**) |
| District map & Trail toggle | `M` (toggle **Route trail** On/Off or jump to Star Map) |
| Interactive Star Map | `G` (scroll or `+`/`−` to reveal **Aven → Neris → Thalos → Veyra**) |
| Pause / Mission Log / Replay Scenes | `Esc` / `Tab` (contains **Armory**, **Star Map**, **Replay scenes**, **Design Lab**) |
| Language toggle | **Title screen** corner button (`हिन्दी` / `EN`) or **Settings** |
| Advance / Skip | `Enter` / `Space` / Click; `Q` or `Esc` to skip scenes/dialogue |

## Verification Commands

- `npm run build` — `tsc --noEmit && vite build`
- `npm test` — 31 deterministic unit & route tests (expanded neighborhood, 4th bridge, neighbors, hotbar left-click melee vs ranged, 4-planet Star Map, 114 EN/HI lines, neighbor cinematics, favored concepts check, Standard/Challenge full routes)
- `npm run test:camera` — Chrome dual-camera switching, aim inversion, occlusion, reload, combat, 3 viewports
- `npm run test:features` — Chrome EN/HI Devanagari persistence, cliff waterfall barrier, hotbar/wheel/click/hidden-overlay checks, route trail toggle, Market Quarter neighbor cinematic, Star Map framing, Armory, Design Lab, audio sliders, 3 viewports
- `npm run test:recovery` — Chrome collisions, doors, bridges, mouse fire, map, discovery, defeat/retry, reset
- `npm run test:story` — Full Chrome 43-stage playthrough (`114/114` lines, both 3-phase bosses, replay)
- `npm run test:media` — Isolated C01 skip, error, and timeout fallback test

## Key Documents

- [HANDOFF.md](HANDOFF.md) · [PROGRESS.md](PROGRESS.md) · [AGENTS.md](AGENTS.md)
- [docs/04-Demo-Dialogue-Script.md](docs/04-Demo-Dialogue-Script.md) (canonical English)
- [docs/10-Creative-Options.md](docs/10-Creative-Options.md) (**Borrowed Future** & **Cost of Victory** favored; **Echo Combat** draft)
- [docs/11-Audio-And-Voice-Production.md](docs/11-Audio-And-Voice-Production.md) (114-line EN/HI voice & music cues)
- [docs/12-Asset-Generation-Checklist.md](docs/12-Asset-Generation-Checklist.md) (missing art/video/audio list)
- [docs/13-Cinematic-Production-Manifest.md](docs/13-Cinematic-Production-Manifest.md) (Google Flow / Gemini shot beats & EN/HI voice IDs)
