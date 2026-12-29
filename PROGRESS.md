# OG · Development Progress

29 December 2026 (IST) · **Active branch:** `development/antigravity` · [Play locally](http://127.0.0.1:46129/) · [README](README.md)

## Authorship & Checkpoints

| Branch / Tag | Commit | Author Tool | Role |
|---|---|---|---|
| `development/codex` (`codex-overhead-20261229`) | `f5dfbae` | Local Codex (GPT-6) | Preserved untouched baseline |
| `checkpoint/codex-camera-20261229` (`codex-camera-20261229`) | `7f85938` | Local Codex | Preserved dual-camera work |
| `development/antigravity` (`antigravity-checkpoint-20261229`) | `134fad0` | Antigravity (Gemini Helium) | Prior Antigravity milestone |
| `development/antigravity` (`antigravity-aven-v2-20261229`) | current HEAD | **Antigravity** (Gemini Helium) | Latest verified non-submission build |

## Current Milestone Coverage

| Area | Implemented & Verified | Pending / Blocked |
|---|---|---|
| Expanded Aven | `2320×1520` cliff-top neighborhood, 4 bridges, Market Hall, Cliff Bakery, Courier House, Watchtower, 4 neighbors (`Tala`, `Bram`, `Nera`, `Vey`), stalls, benches, waterfall, 8 discoveries | Creator art tilesets/sprites (`docs/12-Asset-Generation-Checklist.md`) |
| Mouse Combat & Hotbar | 5-slot visible hotbar (`1`–`5`, click select, mouse wheel cycle in play only, left-click aimed fire or directional melee), 3-hit combos, parry ring, contextual tutorial | Creator choice on **Borrowed Future** & **Cost of Victory** (`docs/10-Creative-Options.md`) |
| Walkable Route Trail | Animated glowing BFS trail respecting walls, rivers, bridges, cliffs, doors; toggle in Map (`M`) & Settings; source-cropped terrain blit | Human navigation feedback |
| Neighbor Cinematics | 4 bilingual 10–13 s in-engine fallback cinematics + Replay menu + `NB_*` video slots + Flow manifest (`docs/13-Cinematic-Production-Manifest.md`) | External Gemini/Flow MP4 clips & EN/HI voice audio |
| Star Map & EN/HI | 4 rotating globes (`Aven`, `Neris`, `Thalos`, `Veyra`), crisp zoomed-out framing in EN & HI, story-locked transit, skippable warp, 114 EN/HI lines + 49 stages | Confirm `08.10` pronoun; optional `@fontsource/noto-sans-devanagari` |
| Audio & QA | Music crossfade/ducking, voice loader, ambience, SFX, independent sliders; `31/31` unit, `camera`, `features`, `recovery`, `media`, `story` (`114/114` lines, `59` FPS) | Original music/voice files; **human blind playthrough timing** (automated: `2m22s` Aven / `8m03s` chapter) |

See [HANDOFF.md](HANDOFF.md) for exact test outputs and next steps.
