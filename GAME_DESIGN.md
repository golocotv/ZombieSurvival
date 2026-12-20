# Campfire Survival — game design
## Approved gameplay
Third-person survival on a large low-poly 3D forest map, replacing the legacy top-down perspective. During daytime chop trees with an axe, collect wood, keep the campfire alive and build or repair defensive walls. At night a weapon spawns near the fire; manually aim and shoot zombies before they breach defenses. Every zombie drops meat, with random ammunition or alternative weapon drops. Successive nights feature larger, stronger waves and better rewards. Win after all scheduled waves. Lose if the campfire is destroyed; whether fuel depletion also causes immediate loss needs confirmation (see GOAL.md).
## Design references
- [Player](PLAYER_DESIGN.md): original human-shaped model, blue shirt, dark pants, white shoes, idle/walk/run/gather.
- [3D technical plan](3D_TECHNICAL_DESIGN.md): proposed camera, controls, architecture, performance and release gates.
- [Forest](FOREST_DESIGN.md): trees, rocks, caves, chests, rivers/lakes, animals, cabins.
- [Zombies](ZOMBIE_DESIGN.md): scary Normal, Fast, Tank, Boss.
- [Weapons](WEAPON_DESIGN.md): all twelve selected weapons, manual shooting.
## Existing survival foundation (legacy 4.1)
The 4.1 release implements an explorable forest, day/night cycles, wood inventory, campfire fuel/health, walls, combat, loot, player health/food, chests, upgrades, four zombie types, five weapons and ten nights. Values are provisional; see config and the development log. Expand the full approved roster and environment in subsequent increments; do not silently remove approved features.
## Open decisions
Wave count, cycle duration, player health and death, meat usage, fire depletion, costs, loot odds, weapon stats, animal behavior, map generation, save system and exact controls. Proposed defaults require approval or explicit labeling as provisional.

## Next milestone: proposed 5.0
First validate the 3D player and forest, responsive third-person camera, stable movement/run and gathering animation on a separate playable preview. Then migrate the existing survival loop and all implemented functionality before replacing the live game. The preview alone is not a full release. Gameplay tuning, sprint speed/stamina, camera/aim control details and additional mechanics are not approved by this visual specification.

## 5.1 — 3D survival integration (2026-12-20)
Designer requested the complete implemented 4.1 game loop in the 3D preview. The 4.1 rules and tuning are the baseline: ten nights, day 45s then 55s, finite campfire fuel and health, tree harvesting, eight build/repair wall sectors, night pistol/ammo pickup, manual combat with Axe, Sword, Pistol, Shotgun and Rifle, Normal/Fast/Tank/Boss waves, openable supply/weapon chests, meat/ammo/weapon loot, healing, three upgrade choices between nights, victory and loss/restart. No new balance values or previously unfinished weapons/environment features are approved by this request. Preserve existing fuel-depletion and player-death loss behavior. The 3D preview remains isolated at /preview-3d/ until real-device approval.
