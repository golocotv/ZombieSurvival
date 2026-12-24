# Development agent instructions
Read GOAL.md, GAME_DESIGN.md, PLAYER_DESIGN.md, FOREST_DESIGN.md, ZOMBIE_DESIGN.md, WEAPON_DESIGN.md, 3D_TECHNICAL_DESIGN.md, BACKLOG.md and TEST_PLAN.md before coding. Treat approved design as requirements; label assumptions and seek approval for material changes. Maintain DEVELOPMENT_LOG.md for each iteration. Use static browser-compatible code for GitHub Pages; support iPad/iPhone touch and desktop keyboard/mouse. Keep public repository free of personal data, secrets and unlicensed assets. Use original or appropriately licensed visuals/audio. Prefer modular code, deterministic tests where practical, accessible controls and clear game state. Test changes before release; report failures and untested devices honestly.

## Release convention
The root https://golocotv.github.io/ZombieSurvival/ is the permanent latest-release link. Designer explicitly approved promoting the fixed 3D build to root in 5.4. Preserve every released version at its own path, including archived 4.1 at /v4.1/, original 5.1 at /preview-3d/, 5.2 at /v5.2/, 5.3 at /v5.3/, 5.4 at /v5.4/ and 5.5 at /v5.5/. Keep snapshots self-contained and do not overwrite gameplay in old releases; navigation may be corrected to point to the 4.1 archive. Root serves the latest build directly, with aligned title/version label. Update README and DEVELOPMENT_LOG; keep previous commits as rollback points.

## Code layout and tests
Current release is 5.5. Root `index.html` loads `v5.5/main.js`; the legacy `js/` directory is retained for the 4.1 regression tests. Each 3D version contains its own renderer, input, rules and vendor modules.
- `js/game.js`: game rules and state, no DOM, so it runs in Node.
- `js/config.js`: all tuning numbers. They are provisional until the designer approves them.
- `js/rng.js`: seeded random numbers, so games and tests can be replayed.
- `js/render.js`, `js/hud.js`, `js/input.js`, `js/main.js`: drawing, on-screen stats, controls and page wiring. All art is drawn in code; `tests/render.test.js` checks the drawing code with a fake canvas.
Run `npm test` (Node 18 or later, no dependencies) before every release. `tests/balance.test.js` plays whole games with scripted players: keep it passing, and update it only with the designer's approval.

## 3D transition guardrails
Use the designer's player and forest specification as the visual requirements. The 5.0 prototype was historical; 5.5 is the current approved 3D release. Document and validate the engineering approach before coding. Build the 3D preview in isolation (separate branch/preview path); keep the existing live game and release label unchanged until the designer approves publication. Preserve all implemented mechanics, approved but unfinished scope, manual combat and deterministic rules and balance tests. Do not treat the preview as a complete game or change game balance without approval. Follow the 3D test plan, including real-device multi-touch reset and camera occlusion checks. Record measured results and limitations in DEVELOPMENT_LOG.md.
