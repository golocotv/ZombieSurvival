# Development agent instructions
Read GOAL.md, GAME_DESIGN.md, PLAYER_DESIGN.md, FOREST_DESIGN.md, ZOMBIE_DESIGN.md, WEAPON_DESIGN.md, 3D_TECHNICAL_DESIGN.md, BACKLOG.md and TEST_PLAN.md before coding. Treat approved design as requirements; label assumptions and seek approval for material changes. Maintain DEVELOPMENT_LOG.md for each iteration. Use static browser-compatible code for GitHub Pages; support iPad/iPhone touch and desktop keyboard/mouse. Keep public repository free of personal data, secrets and unlicensed assets. Use original or appropriately licensed visuals/audio. Prefer modular code, deterministic tests where practical, accessible controls and clear game state. Test changes before release; report failures and untested devices honestly.

## Release convention
The root https://golocotv.github.io/ZombieSurvival/ remains the 4.1 release. Designer requested persistent per-version links: keep the existing /preview-3d/ link frozen at 5.1; publish 5.2 at /v5.2/ and future releases in new /vX.Y/ folders without replacing old versions. Include each version’s rules, assets and dependencies in its own folder (or use explicitly immutable vendored assets); keep the visible version label and HTML title aligned. List links in README.md. No redirects or deletion of old versions.

## Code layout and tests
Legacy 4.1 implementation is in place; next 3D milestone is in design/documentation phase. `index.html` loads `js/main.js` as an ES module.
- `js/game.js`: game rules and state, no DOM, so it runs in Node.
- `js/config.js`: all tuning numbers. They are provisional until the designer approves them.
- `js/rng.js`: seeded random numbers, so games and tests can be replayed.
- `js/render.js`, `js/hud.js`, `js/input.js`, `js/main.js`: drawing, on-screen stats, controls and page wiring. All art is drawn in code; `tests/render.test.js` checks the drawing code with a fake canvas.
Run `npm test` (Node 18 or later, no dependencies) before every release. `tests/balance.test.js` plays whole games with scripted players: keep it passing, and update it only with the designer's approval.

## 3D transition guardrails
Use the designer's player and forest specification as the visual requirements. Proposed milestone is 5.0, not a released version. Document and validate the engineering approach before coding. Build the 3D preview in isolation (separate branch/preview path); keep the existing live game and release label unchanged until the designer approves publication. Preserve all implemented mechanics, approved but unfinished scope, manual combat and deterministic rules and balance tests. Do not treat the preview as a complete game or change game balance without approval. Follow the 3D test plan, including real-device multi-touch reset and camera occlusion checks. Record measured results and limitations in DEVELOPMENT_LOG.md.
