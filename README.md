# OG: Boundary 01

An original browser-native science-fiction action RPG with an evolving visual style, four explorable planets, melee combat and a playable spaceship. Follow NICRIS, a young envoy, as a strange signal draws him from the peaceful streets of Aven into a larger mystery.

## Play locally

Requires Node.js and npm. A modern desktop browser with WebGL 2 is recommended for 3D. No game account or backend is required.

```sh
npm ci
npm run dev
```

Open the localhost address printed by Vite. To test a production build:

```sh
npm run build
npm run preview
```

The production output is in `dist/`. For portable static hosting, use `npx vite build --base=./` after the TypeScript check.

## What is playable

- Four distinct planets: Aven, Neris, Thalos and Veyra, plus the Outer Port.
- Quest-driven progression, exploration, interiors, a three-level command headquarters, civilian rescues and two three-phase bosses.
- Evolving 2D, 2.5D, Classic 3D and Realistic 3D modes, with first-person and third-person camera support subject to story progression.
- Unarmed combat, unlockable melee weapons, sprint, dash, weapon wheel and layered impact effects.
- Directly piloted spaceship with cockpit and rear cameras, interplanetary travel and optional quick travel to unlocked worlds.
- English/Hindi UI and dialogue, categorized settings, minimap and a journal.

## Controls

| Action | Default |
| --- | --- |
| Move | WASD or arrow keys |
| Sprint / dash | Shift / Space |
| Interact | E |
| Attack | Left click or K for melee |
| Select weapon | Scroll wheel or number keys |
| Camera mode | C (unlocked modes) |
| Map / Star Map | M / G |
| Journal / pause | Tab / Esc |
| Ship | WASD, E thrust, Shift boost, Space shield, C view |

The in-game Controls tab lists current bindings. Camera and weapon availability follow story progression.

## Release status

**0.1.0 release candidate, 31 December 2026.** Verified using the frozen local source checkpoint `37954a2`: 101 unit tests passed; full 43-stage automated story replay finished, including both bosses, with zero deaths and a 58 FPS average in that run. All 12 directed ship routes passed the rerun, along with input and sky/weapon regressions. Actual performance depends on hardware; occasional loading and frame-time spikes remain. Cosmic and Neon prototype worlds, expanded humanoid visual rigs, and future ultra-realistic art remain separate from this release candidate.

```sh
npm test
npm run build
npm run test:story
```

Browser QA requires local Chromium setup. The project uses TypeScript, Vite, Canvas and WebGL with procedural art. Development has included OpenAI ChatGPT/Codex and Antigravity/Gemini contributions. Third-party font notices are under `public/licenses/`. The public repository preserves the development history with private internal conversation references excluded. The project is original; no additional license is granted by this README.

> Development design documents may contain story spoilers.
