# Repository Overview

This repository is a dependency-free, client-side horizontal platform game named SKYBOUND. It runs directly in a browser and has no package manifest, build step, or framework.

## Main files

- `index.html` defines the page structure, canvas, HUD, start/restart overlays, and desktop/mobile controls.
- `game.js` owns game state, keyboard and pointer input, physics, collision detection, camera movement, and canvas rendering.
- `style.css` contains the responsive shell layout, canvas presentation, HUD/overlay styles, and mobile control styles.

## Run, test, and lint

There is no build, test runner, linter, or package script configured.

Serve the repository locally for browser testing:

```bash
cd /workspaces/my-first-app
python3 -m http.server 8000
```

Then open `http://localhost:8000/`. There is no automated test command or framework for running a single test.

Changes should be validated in a browser with the game started and restarted:

- Desktop: Arrow Left/Right or A/D for movement; Arrow Up, W, or Space for jump.
- Mobile: the pointer controls in `.touch-controls`.
- Cover both a normal browser viewport and the `@media (max-width: 700px)` layout.
- Check movement across gaps, spike collisions, coin collection, HUD updates, camera tracking, goal completion, and restart behavior.

## Architecture

The page is an HTML shell around a fixed logical canvas of `960 x 540`. `game.js` uses a single `requestAnimationFrame(frame)` loop; `update(delta)` advances physics and state, while `draw()` renders the scene.

The world is wider than the viewport:

- `WORLD_WIDTH` is `3820`; `cameraX` scrolls the canvas when the player moves.
- `platforms` are world-coordinate ground and elevated collision surfaces.
- `spikes` are ground hazards and `coins` are collectible world objects.
- The goal is reached when the player's `x` passes `WORLD_WIDTH - 180`.
- `player`, `input`, `cameraX`, `gameState`, `collectedCoins`, and `coins[].collected` are the central mutable state.

Physics is frame-rate capped in `frame()` and uses the constants `GRAVITY`, `SPEED`, `JUMP_SPEED`, and the platform `crossedTop` check for landing. Canvas coordinates and collision dimensions must remain consistent when changing player or world constants.

DOM controls are wired with element IDs in `index.html`; canvas rendering is state-driven in `game.js`; visual sizing and responsive behavior are in `style.css`.

## Conventions

- 説明は日本語で表示するようにして。
- Keep the game dependency-free: do not add package tooling unless the repository is intentionally migrated.
- Preserve the fixed canvas coordinate system (`WIDTH = 960`, `HEIGHT = 540`) and the world-to-camera convention. CSS scales the canvas, while world geometry remains in canvas coordinates.
- Define level geometry in the existing arrays near the top of `game.js`: `platforms`, `spikes`, and `coins`.
- Keep the player dimensions and world constants in the named constants; avoid scattering duplicate dimensions through collision and drawing code.
- Gameplay state changes belong in `update()` or `resetGame()`/`startGame()`; rendering belongs in `draw()` and the named `draw...()` helpers.
- Input is centralized in `input` and `setControl()`. Keyboard and touch controls feed that same state; release handling must clear movement and jump state.
- `gameState` values are `ready`, `playing`, and `won`. `resetGame()` restores player position, input, camera, coin state, and overlay state.
- User-facing copy is Japanese and UI labels use Japanese text in `index.html`, overlay functions, and win messaging.
- Responsive overrides live in `style.css`'s `@media (max-width: 700px)` block and small-screen `@media (max-width: 420px)` block.
- Preserve the existing DOM/CSS identifiers such as `#game`, `#game-overlay`, `#coin-count`, `#progress-fill`, and `[data-control]` unless updating both the HTML and JavaScript together.
