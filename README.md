# ZombieSurvival — Campfire Survival v5.5

A browser-based survival game: gather supplies by day, protect the campfire and defend against escalating zombies at night.

## Permanent version links

| Version | Link |
|---|---|
| Latest (5.5) | [Play Zombie Survival](https://golocotv.github.io/ZombieSurvival/) |
| 5.5 | [Aiming and combat visuals](https://golocotv.github.io/ZombieSurvival/v5.5/) |
| 5.4 | [3D mobile stability release](https://golocotv.github.io/ZombieSurvival/v5.4/) |
| 5.3 | [iPhone controls preview](https://golocotv.github.io/ZombieSurvival/v5.3/) |
| 5.2 | [Mobile control fix / 3D survival](https://golocotv.github.io/ZombieSurvival/v5.2/) |
| 5.1 | [Original 3D survival](https://golocotv.github.io/ZombieSurvival/preview-3d/) |
| 4.1 | [Original top-down game archive](https://golocotv.github.io/ZombieSurvival/v4.1/) |

The root always serves the latest approved build; fixed-version paths preserve prior gameplay. Version 5.5 fixes reversed horizontal aiming and adds firearm recoil, visible shots, zombie hit/fall animations and clearer existing loot drops. Version 5.4’s mobile protections remain in place; damage, ammunition, loot odds and other gameplay values are unchanged.

## Design documents
- [GOAL.md](GOAL.md) — vision and requirements
- [GAME_DESIGN.md](GAME_DESIGN.md) — survival mechanics and scope
- [PLAYER_DESIGN.md](PLAYER_DESIGN.md) — human character and animations
- [FOREST_DESIGN.md](FOREST_DESIGN.md) — forest and exploration
- [ZOMBIE_DESIGN.md](ZOMBIE_DESIGN.md) — enemies
- [WEAPON_DESIGN.md](WEAPON_DESIGN.md) — fictional game weapons
- [3D_TECHNICAL_DESIGN.md](3D_TECHNICAL_DESIGN.md) — proposed architecture, camera, controls and performance
- [BACKLOG.md](BACKLOG.md) — staged work
- [TEST_PLAN.md](TEST_PLAN.md) — acceptance and regression
- [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md) — release history
- [AGENTS.md](AGENTS.md) — development guidance

Run existing automated tests with `npm test` (Node 18+). Test each release before publishing; real iPhone/iPad testing is tracked separately.
