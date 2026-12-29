# OG — Exact Missing Asset & Generation Checklist

Prepared: 29 December 2026 (IST) · Branch: `development/antigravity`  
**Zero images, videos, music tracks, or voice files were generated in this session.**  
No credits were spent, no external uploads were performed, and zero commercial game assets were copied.

Companion detailed visual specifications live at `D:\Gaming\OG-AssetDesign\`:
- `01-Art-Direction.md` … `09-Asset-Manifest.md` and `HANDOFF.md`

## 1. Visual Art Slots (`assets/` — currently procedural Canvas placeholders)

| Priority | Folder / File Stem | Dimensions / Layout | Notes |
|---|---|---|---|
| **P0** | `assets/sprites/characters/nicris.png` | `64×64` cells (or `nicris_idle/walk/dash/fire/attack.png` 8-dir per `OG-AssetDesign/02`) | Charcoal coat, violet cape tab, silver shoulder trim, pale hair streak, cyan wrist prism |
| **P0** | `assets/sprites/characters/{lina,rook,ivara,jan,training-unit}.png` | `64×64` cells, 4-dir rows (`S,E,N,W`) | Matches `src/actors.ts` slug names |
| **P0** | `assets/portraits/{nicris,lina,rook,ivara,jan,iris,radio}.png` | `64×64` square RGBA | Optional expression strips per `OG-AssetDesign` |
| **P0** | `assets/sprites/enemies/{target,rusher,scout,guard}.png` | `64×64` cells | Distinct Aven training vs hostile plum livery |
| **P0** | `assets/tiles/{aven_ground,aven_water,aven_bridges}.png` | Modular `16×16` / `32×32` | Include clifftop rim strata, mountain mist drop, river spring & south waterfall plunge! |
| **P0** | `assets/tiles/buildings/{estate,observatory,command,iris-row,lantern-house,south-lodge}.png` | Split base + overhang roof RGBA | Fades smoothly when NICRIS passes behind north edge |
| **P1** | `assets/sprites/enemies/warden.png` | **Native `128×128` cells** (`6×3`) | Already supported by updated `src/actors.ts`! |
| **P1** | `assets/ui/title.png` | `576×324` opaque PNG | Dramatic elevated clifftop Aven vista; keep left third dark for menu; **no baked text** |
| **P2** | `assets/sprites/characters/{sol,sera,dock-operator,survivor}.png` | `64×64` cells | Chapter 1 later worlds |
| **P2** | `assets/sprites/enemies/{turret,sentinel}.png` + `assets/portraits/sentinel.png` | `64×64` / **native `128×128`** boss | Ivory ceramic mask, plum mantle, zero gore |
| **P2** | `assets/fx/relic.png` | `1024×128` (`8×128` frames) | Null Relic burst shockwave |
| **P2** | Optional `assets/ui/weapons/{pulse,sabre,tonfa,pike}.png` | `32×32` icons | 4 distinct original fictional blades |
| **Optional** | Optional star-map planet equirectangular textures | `256×128` seamless ×4 | Currently crisp original procedural rotating globes in `src/starmap.ts` |

## 2. Pixel-Styled 3D Cutscene Clips (`assets/cutscenes/`)
External creator generation via **Gemini / Google Flow** (silent 16:9, 720p H.264 `.mp4`, optional `.webm`, skippable fallback active):
- `C01_aven_garden.mp4` (16 s target opening; 6–8 s minimum) — **Run A/B comparison first using `prompts/C01-*.md`!**
- `C02_commander_briefing.mp4` (16 s target; 6 s minimum)
- `NB_MARKET_tala.mp4` (12 s) — Optional neighbor intro (`src/cinematics.ts` fallback active)
- `NB_BAKERY_bram.mp4` (11 s) — Optional neighbor daily task (`src/cinematics.ts` fallback active)
- `NB_COURIER_nera.mp4` (12 s) — First dock report (`src/cinematics.ts` fallback active)
- `NB_WATCH_vey.mp4` (13 s) — South waterfall beacon anomaly (`src/cinematics.ts` fallback active)
- See complete shot beats, character refs, EN/HI voice files, and subtitles in `docs/13-Cinematic-Production-Manifest.md`.
- `C03_transit.mp4` (5 s)
- `C04_neris_rescue.mp4` (5 s)
- `C05_thalos_recording.mp4` (5 s)
- `C06_veyra_invasion.mp4` (7 s)
- `C07_relic.mp4` (6 s — coordinate `0.52s` in-engine skyline flicker so it is not duplicated!)
- `C08_debrief.mp4` (6 s)
- `C09_home.mp4` (5 s)
- `C10_emergency.mp4` (5 s)
- `C11_sentinel.mp4` (5 s)
- `C12_boundary01.mp4` (8 s)

## 3. Original Music Tracks (`assets/audio/music/`)
Create original royalty-free loops (no commercial melodies or recognizable covers). Preferred format: `.ogg` (Opus/Vorbis) or `.mp3` / `.wav`, seamless loop points:
- `aven_peace.ogg` — Calm twilight mountain settlement (warm ambient strings/celesta/woodwind vibe)
- `transit_mystery.ogg` — Star map, Neris docks, Thalos orbital station (curious synth pulses, subtle suspense)
- `combat_tension.ogg` — Active skirmishes & Veyra invasion (driving sci-fi percussion, crisp pulse bass)
- `boss_encounter.ogg` — Training Warden & The Sentinel (high-contrast urgent motif, 3-phase energy)
- `cliffhanger_end.ogg` — Boundary 01 observatory disappearance & credits (sparse haunting resonance)

## 4. Bilingual Voice Audio (`assets/audio/voice/en/` and `assets/audio/voice/hi/`)
See complete 114-line bilingual voice script, character voice casting, emotional direction, filenames, and durations in `docs/11-Audio-And-Voice-Production.md`.
- Do **NOT** clone real people's voices without written permission.
- Zero progress blocking when files are absent (text-only fallback is live).

## 5. Font Packaging Note (Hindi Devanagari)
Currently `src/style.css` renders Devanagari cleanly with local system fonts (`'Noto Sans Devanagari', 'Nirmala UI', 'Kohinoor Devanagari', 'Mangal'`). To guarantee identical Devanagari glyph shaping across Linux/macOS/mobile browsers later, approve adding `@fontsource/noto-sans-devanagari` (SIL Open Font License 1.1) — **not installed yet to keep `package-lock.json` untouched.**

## 6. Provenance & Eligibility Reminder
Log generator name, model version, prompt file, date, and commercial/public-web distribution rights here before publishing or entering any contest.
