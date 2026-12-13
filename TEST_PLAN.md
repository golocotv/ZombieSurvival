# Test plan
Automated rule and balance tests run with `npm test` (see `tests/`). `tests/render.test.js` draws many game situations on a fake canvas and catches drawing errors, but it cannot judge how the game looks. Device and browser checks below are still manual.
## Acceptance checks
- Desktop and iPad: movement, manual aiming, attack, responsive layout and no accidental page scrolling during play.
- Forest: camera explores large map; each approved environment feature appears and behaves according to finalized rules.
- Day: axe gathers wood; wood fuels campfire; walls can be built and repaired.
- Night: weapon spawns near fire; zombies approach and attack defenses; all four enemy types work; all twelve weapons work by full-scope release.
- Loot: every defeated zombie drops meat; seeded or repeated tests validate configured random drops.
- Progression: successive waves grow stronger/larger and rewards improve.
- End states: final wave survival wins; destroyed fire loses; fuel depletion behavior tested after confirmation.
- Regression: restart resets game, no duplicate spawns, no stuck controls, no uncaught browser errors.
- Deployment: verify public GitHub Pages URL and assets on real iPad and desktop; report actual results, not assumed passes.
- Graphics: on a real iPad, check the game stays smooth on a crowded night (night 10), the HUD is readable and does not cover the action, and zombies are easy to tell apart.
