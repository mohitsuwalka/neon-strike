# NEON STRIKE

### A Typing-Powered Comet Defence Game

**NEON STRIKE** is a minimal, dark-themed browser typing shooter built with Phaser 3 and vanilla JavaScript. Type incoming comet and asteroid words to lock on, fire physical projectiles from your spaceship, and defend your perimeter across multiple modes.

**[PLAY NEON STRIKE](https://mohitsuwalka.github.io/neon-strike/)**

---

## Features

- **Physical Projectile Combat:** Every correctly typed letter fires a real moving projectile upward from your spaceship with velocity, tracking, swept segment-circle collision detection, and impact sparks. Comets only explode **after** the final projectile physically collides with them.
- **Comets & Asteroids:** Incoming hazards never fire bullets. Varieties include:
  - **Ice Comet** — Small, fast blue comet with glowing tail.
  - **Asteroid** — Medium tumbling slate rock.
  - **Iron Boulder** — Heavy multi-stage asteroid with HP bar above its word.
  - **Shadow Comet** — Dark obsidian comet that phases its word until locked.
  - **Ember Comet** — Large glowing amber comet.
  - **Super-Comet (Boss)** — Colossal multi-stage planetoid boss with dual tails and craters.
- **Five Unlockable Weapons** (switch in-game with `1`–`5`):
  - **Pulse Blaster** (`1`) — Default single balanced blue bolt.
  - **Triple Shot** (`2`) — Three spread projectiles with chip damage to neighbors.
  - **Rapid Fire** (`3`) — Fast alternating twin-barrel darts.
  - **Plasma Cannon** (`4`) — Heavy purple plasma orb with high damage.
  - **Homing Missiles** (`5`) — Guided missiles with limited ammo (refillable via drops).
- **Smart Shuffle-Bag Word System:** 2,049 unique lowercase English words organized into Easy (3–5), Medium (6–8), Hard (9–12), and Expert (13+). Every word is used once per bag before reshuffling, with zero duplicate active words and no back-to-back cycle repeats.
- **Power-Ups & Weapon Upgrades:** Type drifting capsules to activate `slow`, `emp`, `shield`, `rapid`, `triple`, `plasma`, and `rocket`.
- **7 Game Modes:** Classic, Time Attack 60, Time Attack 120, Endless, Precision, Boss Rush, and seeded Daily Challenge.
- **Progression & Stats:** XP, Levels, Coins (for weapon unlocks), 4 unlockable spaceships, 8 achievements, WPM/accuracy tracking, SVG history charts, and persistent `localStorage` saves.
- **Procedural Audio & Mobile Support:** Distinct Web Audio sound per weapon, explosions, subtle ambient music, mute/volume sliders, and responsive mobile `KEYS` input.

## Controls

| Key | Action |
|---|---|
| `A`–`Z` | Type words and fire projectiles upward |
| `1`–`5` | Switch unlocked weapons |
| `Tab` / `Backspace` | Clear current locked target |
| `Enter` | Start from menu or restart after game over |
| `Escape` | Pause / resume (or return to menu) |

## Project Structure

```text
neon-strike/
├── index.html
├── assets/
│   ├── neon-strike-logo.png
│   └── favicon.svg
├── css/
│   └── style.css
└── js/
    ├── config/
    │   └── constants.js
    ├── data/
    │   └── words.js
    ├── effects/
    │   └── ships.js
    ├── scenes/
    │   ├── GameScene.js
    │   └── MenuScene.js
    ├── systems/
    │   ├── audio.js
    │   ├── enemyManager.js
    │   ├── powerupManager.js
    │   ├── scoring.js
    │   ├── storage.js
    │   ├── typingSystem.js
    │   ├── weaponSystem.js
    │   └── wordManager.js
    ├── ui/
    │   └── overlays.js
    └── main.js
```

## Run Locally

1. Clone this repository:
   ```bash
   git clone https://github.com/mohitsuwalka/neon-strike.git
   ```
2. Serve the folder with VS Code Live Server or any static HTTP server.
3. Open `index.html` in your browser.

Phaser 3.90.0 is loaded from jsDelivr, so an internet connection is required when opening the game.

## Live Demo

**[https://mohitsuwalka.github.io/neon-strike/](https://mohitsuwalka.github.io/neon-strike/)**

## Developer

**Mohit Suwalka** — [GitHub](https://github.com/mohitsuwalka) · [LinkedIn](https://www.linkedin.com/in/mohit-suwalka-574216363/)
