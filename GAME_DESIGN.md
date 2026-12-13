# Campfire Survival — game design
## Approved gameplay
Top-down survival on a large realistic forest map. During daytime chop trees with an axe, collect wood, keep the campfire alive and build or repair defensive walls. At night a weapon spawns near the fire; manually aim and shoot zombies before they breach defenses. Every zombie drops meat, with random ammunition or alternative weapon drops. Successive nights feature larger, stronger waves and better rewards. Win after all scheduled waves. Lose if the campfire is destroyed; whether fuel depletion also causes immediate loss needs confirmation (see GOAL.md).
## Design references
- [Forest](FOREST_DESIGN.md): trees, rocks, caves, chests, rivers/lakes, animals, cabins.
- [Zombies](ZOMBIE_DESIGN.md): scary Normal, Fast, Tank, Boss.
- [Weapons](WEAPON_DESIGN.md): all twelve selected weapons, manual shooting.
## Proposed first release
One explorable forest, day/night state machine, wood inventory, campfire fuel and health, wall placement/repair, basic combat, loot and win/loss screens. Expand the full roster and environment in subsequent increments; do not silently remove approved features.
## Open decisions
Wave count, cycle duration, player health and death, meat usage, fire depletion, costs, loot odds, weapon stats, animal behavior, map generation, save system and exact controls. Proposed defaults require approval or explicit labeling as provisional.
