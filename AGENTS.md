# Development agent instructions
Read GOAL.md, GAME_DESIGN.md, FOREST_DESIGN.md, ZOMBIE_DESIGN.md, WEAPON_DESIGN.md, BACKLOG.md and TEST_PLAN.md before coding. Treat approved design as requirements; label assumptions and seek approval for material changes. Maintain DEVELOPMENT_LOG.md for each iteration. Use static browser-compatible code for GitHub Pages; support iPad touch and desktop keyboard/mouse. Keep public repository free of personal data, secrets and unlicensed assets. Use original or appropriately licensed visuals/audio. Prefer modular code, deterministic tests where practical, accessible controls and clear game state. Test changes before release; report failures and untested devices honestly.

## Release convention
Always publish at https://golocotv.github.io/ZombieSurvival/ without version query parameters. Current release is 4.1. Update the visible persistent on-screen version label and HTML title for every release; keep the public URL unchanged.

## Code layout and tests
The documentation phase is over; implementation is in progress. `index.html` loads `js/main.js` as an ES module.
- `js/game.js`: game rules and state, no DOM, so it runs in Node.
- `js/config.js`: all tuning numbers. They are provisional until the designer approves them.
- `js/rng.js`: seeded random numbers, so games and tests can be replayed.
- `js/render.js`, `js/hud.js`, `js/input.js`, `js/main.js`: drawing, on-screen stats, controls and page wiring. All art is drawn in code; `tests/render.test.js` checks the drawing code with a fake canvas.
Run `npm test` (Node 18 or later, no dependencies) before every release. `tests/balance.test.js` plays whole games with scripted players: keep it passing, and update it only with the designer's approval.
