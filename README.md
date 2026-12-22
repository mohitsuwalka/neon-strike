# NEON STRIKE

A minimal, dark-themed typing space-defence game built with Phaser 3 and vanilla JavaScript.

## Run locally

1. Open this folder in VS Code or Google Antigravity.
2. Serve `neon-strike-starter/neon-strike/` with Live Server (or any static HTTP server).
3. Open `index.html` and click **START GAME** (or press `Enter` / `Space`).

Phaser 3.90.0 is loaded from jsDelivr, so an internet connection is required when opening the game.

## Controls

- `a`–`z`: Fire laser and lock onto the closest matching enemy.
- `Tab` / `Backspace`: Clear the current locked target so you can switch targets.
- `Escape`: Return to the main menu (or close the high-scores overlay).
- `Enter`: Start from the menu or restart after game over.

## Project Structure

- `index.html` — Entry point and script load order.
- `css/style.css` — Minimal `#08090c` layout styling.
- `js/config/constants.js` — Theme palette, typography, dimensions, and gameplay tuning.
- `js/data/words.js` — Tiered word lists (short, medium, long, boss, drone, power-ups).
- `js/utils/storage.js` — Safe `localStorage` persistence for top 5 high scores.
- `js/effects/ships.js` — Parallax starfield, procedural minimal vector ships, and targeting reticle.
- `js/scenes/MenuScene.js` — Main menu, ship preview, and high-scores viewer.
- `js/scenes/GameScene.js` — Core loop, targeting, lasers, WPM/accuracy, combos, waves, bosses, power-ups, and game-over screen.
- `js/main.js` — Phaser configuration and bootstrap.

## Features

- Smooth vector player interceptor with rotation tracking, thruster pulse, recoil, and parallax starfield.
- Distinct enemy silhouettes (Scout, Interceptor, Cruiser, Boss Dreadnought, Drone orbs) with sway and hit-flash animations.
- Smart typing targeting with unique starting-letter preference, dual-color typed/next/remaining labels, and animated corner reticle.
- Dual-layer rail lasers, muzzle flashes, impact sparks, expanding shockwave rings, and geometric debris bursts.
- Live WPM and accuracy tracking (timer begins on the first valid keystroke).
- Combo streak multiplier (`×1` to `×4`) and progressive wave scaling.
- Multi-phase Boss enemies every 3rd wave with drone spawns and guaranteed power-up drops.
- Typable power-ups: `emp`, `slow`, `heal`, and `boost` (2× score).
- Minimal game-over summary with persistent top 5 high scores stored in `localStorage`.
