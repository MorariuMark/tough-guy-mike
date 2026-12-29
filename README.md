# TOUGH GUY MIKE — 3D Retro Beat 'Em Up

A retro pixelated 3D beat 'em up built with **Three.js** and **Vite**, featuring a 5-level story campaign, an interactive post-level **Skill Tree**, biomechanically polished walk/run animation, authoritative landing physics, and strict 3D rigid-body limb-to-capsule hit detection.

## Quick Start

- **Windows:** Double-click `run.bat` (auto-installs dependencies if needed, launches the dev server, and opens the game in your browser).
- **CLI:**
  ```bash
  npm install
  npm run dev
  ```
- **Build:** `npm run build`
- **Mechanics Tests:** `npm test`

## Controls

| Input | Action |
|---|---|
| `WASD` / `Arrow Keys` | Move (auto-builds into jog/run when sustained) |
| `Hold Shift` + Move | Sprint |
| `2x Back` (`A`/`D`) | Roll Back (evade cancel, invulnerability, +CHI on dodge) |
| `2x Forward` / Air `Fwd+Space` | Frontflip Vault |
| `Back+Space` / Air `Space` | Jump Backflip |
| `Space` | Jump |
| `LMB` / `J` (x4) | 4-Hit Punch Combo (Air: Air Juggle Punch) |
| `RMB` / `K` (x4) | 4-Hit Kick Combo (Air: Flying Jump Kick) |
| `Punch → Kick` / `Kick → Punch` | Mix-Ups: Flying Knee, Heaven Axe Kick, Crushing Elbow |
| `Wheel Up` / `U` | Skyward Uppercut (Launcher) |
| `LMB+RMB` / Side Btn / `I` | Superman Punch *(Skill Tree: Brawler Tier 2)* |
| `Wheel Down` / `O` | Flying Drop Kick / Meteor Dive *(Air Dive: Acrobat Tier 2)* |
| `R` (or `RMB`/`K` in flip/roll) | Rolldown Kick *(Skill Tree: Acrobat Tier 2)* |
| `Q` (35 CHI) | EX Hurricane Spin Kick *(Skill Tree: Acrobat Tier 3)* |
| `E` (50 CHI) | EX Dragon Flurry *(Skill Tree: Brawler Tier 3)* |
| Hold `MMB` / `L` / `C` | Block & Perfect Parry |
| `F3` | Toggle 3D Hitbox / Hurtbox Debug Wireframes |
| `Esc` | Pause / Move List |

## Project Structure

```
├── run.bat                  # One-click Windows launcher
├── package.json             # Dependencies & scripts
├── vite.config.js           # Vite dev/build config
├── index.html               # Game HTML shell & UI modals
├── public/assets/           # Reserved for custom 3D models/textures/SFX
├── src/
│   ├── main.js              # Game loop & state machine
│   ├── style.css            # Retro CRT HUD, Story modal & Skill Tree UI
│   ├── config/              # Constants, moves, levels, skill tree definitions
│   ├── audio/               # Procedural Web Audio synthesizer
│   ├── rendering/           # Three.js scene, themed stages, rigs, VFX & F3 debug overlay
│   ├── gameplay/            # Animation, 3D capsule physics, fighter FSM, AI, input
│   └── ui/                  # HUD, Story briefing modal, interactive Skill Tree UI
└── tests/
    └── mechanics.test.mjs   # Automated physics, hit detection, skill tree & level tests
```
