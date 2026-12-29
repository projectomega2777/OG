# OG · Boundary 01

A browser-native, original elevated top-down 2.5D pixel-art sci-fi action RPG starring **NICRIS**. Full **English and Hindi (हिन्दी)** support, dual switchable cameras, a mountain cliff-top Aven district, four distinct fictional melee weapons, an interactive rotating 4-planet **Star Map**, and a layered audio/voice/music system.

**Current branch:** `development/antigravity` (non-submission Antigravity continuation; preserved Codex baselines remain untouched on `development/codex` at `f5dfbae` and `checkpoint/codex-camera-20261229` at `7f85938`). No public deployment or competition submission has been performed.

## Play Locally

```powershell
Set-Location -LiteralPath 'D:\Gaming\og'
npm run build
npm run preview
```

Open [http://127.0.0.1:46129/](http://127.0.0.1:46129/). Use `npm run dev` for development at port `46128` (loopback only).

## Controls

| Action | Default |
|---|---|
| Move | `WASD` or Arrow keys (8-direction normalized) |
| Dodge | `Space` or `Shift` |
| Ranged fire | Hold `J` (auto-tracks visible foe) or point & hold mouse button |
| Melee / parry | `K` (3-hit combo chain, opens shields, reflects incoming shots) |
| Swap unlocked blade | `1`–`4` or **Pause → Armory** (`Pulse Blade`, `Vane Sabre`, `Rift Tonfas`, `Lumen Pike`) |
| Interact | `E` (talk, enter door, exit, scan, claim discovery) |
| Null Relic | `F` (after Veyra acquisition, when charged) |
| Switch camera | `C` or bottom-right button (**Exploration View** ↔ **Cinematic View**) |
| District map | `M` |
| Interactive Star Map | `G` (scroll or `+`/`−` to zoom out and reveal **Aven → Neris → Thalos → Veyra**) |
| Pause / Mission Log | `Esc` / `Tab` |
| Language toggle | **Title screen** corner button (`हिन्दी` / `EN`) or **Settings** |
| Advance / Skip dialogue | `Enter` / `Space` / Click; `Q` or `Esc` to skip |

## Audio & Media Slots (Optional — Fallbacks Active)

- **Music (`assets/audio/music/`):** `aven_peace`, `transit_mystery`, `combat_tension`, `boss_encounter`, `cliffhanger_end` (`.ogg`/`.mp3`/`.wav`). Auto-loops, crossfades, and ducks under dialogue/voice. Silent fallback if missing.
- **Voice (`assets/audio/voice/en/` & `hi/`):** Named `<lineId>.ogg` (`01.1.ogg` … `12.12.ogg`). Zero overlap, text fallback if missing. Full 114-line script & casting guide in [docs/11-Audio-And-Voice-Production.md](docs/11-Audio-And-Voice-Production.md).
- **Visuals & Cutscenes:** See [docs/12-Asset-Generation-Checklist.md](docs/12-Asset-Generation-Checklist.md), [assets/README.md](assets/README.md), and `D:\Gaming\OG-AssetDesign\`.

## Verification Commands

- `npm run build` — TypeScript check (`tsc --noEmit`) + Vite production bundle
- `npm test` — 28 deterministic unit & full-route tests (cliff boundaries, melee combos/parry, 4-planet star map, bilingual EN/HI completeness, settings migration, all 6 Aven assignments, Standard + Challenge chapter routes)
- `npm run test:camera` — Chrome dual-camera switching, aim inversion, occlusion, reload, combat, remapping, 3 viewports
- `npm run test:features` — Chrome EN/HI Devanagari persistence, Lina's seedling, south cliff waterfall barrier, progressive 4-planet Star Map, Armory, Design Lab, independent audio sliders, 3 viewports
- `npm run test:recovery` — Chrome collisions, doors, 3 bridges, map, discovery, defeat/retry, reset
- `npm run test:media` — Isolated C01 skip, error, and stalled-timeout fallback check

## Key Documents

- [HANDOFF.md](HANDOFF.md) · [PROGRESS.md](PROGRESS.md) · [AGENTS.md](AGENTS.md)
- [docs/04-Demo-Dialogue-Script.md](docs/04-Demo-Dialogue-Script.md) (canonical English)
- [docs/10-Creative-Options.md](docs/10-Creative-Options.md) (pending creative choices)
- [docs/11-Audio-And-Voice-Production.md](docs/11-Audio-And-Voice-Production.md) (114-line bilingual voice & music sheet)
- [docs/12-Asset-Generation-Checklist.md](docs/12-Asset-Generation-Checklist.md) (missing asset list)
