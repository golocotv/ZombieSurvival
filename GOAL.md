# GOAL.md — Campfire Survival

## Vision
Build a top-down survival game where the player balances daytime resource management with nighttime combat against increasingly difficult waves of zombies.

## Core mechanics
- **Campfire management:** Keep the fire alive during the day and protect it from zombie destruction at night.
- **Day cycle:** Use an axe to chop trees and collect wood. Build and repair defensive walls around the campfire.
- **Night cycle:** A weapon automatically spawns near the fire at night. Shoot incoming zombies before they breach the walls and reach the fire.
- **Loot:** Zombies always drop meat and have a random chance to drop ammunition or alternative weapons.
- **Progression:** Each succeeding night features larger, stronger zombie waves and better loot rewards for surviving.

## Win and loss conditions
- Win by surviving all scheduled zombie waves.
- Lose if the campfire goes out or is destroyed by zombies. Extinguishing is specified in the supplied core mechanics even though its loss-condition section mentions only destruction; confirm this interpretation before implementation.

## Delivery constraints
- Browser-based game hosted on GitHub Pages.
- Support iPad touch controls and desktop keyboard controls.
- Develop incrementally and test each release.
- Keep personal information and credentials out of the public repository.

## Initial acceptance criteria
- A playable day/night loop with wood gathering, wall construction and repair, and campfire management.
- Nighttime weapon spawning, zombie combat, loot drops, and escalating waves.
- Working win and loss states.
- Playable on iPad and desktop.

## Open design decisions
Number of waves, day/night duration, fire fuel consumption, wall costs and durability, player health, meat usage, weapon types, ammunition rules, loot probabilities, control layout, and visual style remain to be defined in GAME_DESIGN.md. Do not treat these as approved design decisions.

## Development approach
Complete supporting design, agent instructions, backlog and test plan before implementing HTML. The game designer approves material gameplay changes.
