# GOAL.md — Campfire Survival

## Vision
Build a third-person, low-poly 3D survival game where the player balances daytime resource management with nighttime combat against increasingly difficult waves of zombies.

## Core mechanics
- **Campfire management:** Keep the fire alive during the day and protect it from zombie destruction at night.
- **Day cycle:** Use an axe to chop trees and collect wood. Build and repair defensive walls around the campfire.
- **Night cycle:** A weapon automatically spawns near the fire at night. Shoot incoming zombies before they breach the walls and reach the fire.
- **Loot:** Zombies always drop meat and have a random chance to drop ammunition or alternative weapons.
- **Progression:** Each succeeding night features larger, stronger zombie waves and better loot rewards for surviving.

## Win and loss conditions
- Win by surviving all scheduled zombie waves.
- Lose if the campfire is destroyed by zombies. Whether fuel depletion should also cause immediate loss remains a design decision; preserve the existing behavior until confirmed.

## Delivery constraints
- Browser-based game hosted on GitHub Pages.
- Support iPad/iPhone touch controls and desktop keyboard/mouse controls.
- Develop incrementally and test each release.
- Keep personal information and credentials out of the public repository.

## Initial acceptance criteria
- A playable day/night loop with wood gathering, wall construction and repair, and campfire management.
- Nighttime weapon spawning, zombie combat, loot drops, and escalating waves.
- Working win and loss states.
- Playable on iPad and desktop.

## Open design decisions
Final values for wave count, day/night duration, fire fuel consumption, wall costs and durability, player health, meat usage, ammunition rules, loot probabilities and exact control layout remain provisional or open. The approved weapon roster is documented in WEAPON_DESIGN.md. Do not treat provisional values as approved design decisions.

## Development approach
Review the updated 3D design, agent instructions, backlog and test plan before implementing the isolated 3D preview. Keep release 4.1 playable until the 3D replacement is tested and approved. The game designer approves material gameplay changes.

## Next visual milestone
The designer requires a human-shaped low-poly player (blue T-shirt, charcoal pants, white shoes, brown hair, tan skin, faceless polygonal head), idle/walk/run/gather animations, a trailing third-person camera, and a lightweight low-poly forest with angular pine trees, rocks, grass and clearings. See [player design](PLAYER_DESIGN.md), [forest design](FOREST_DESIGN.md) and [3D transition plan](3D_TECHNICAL_DESIGN.md). The survival loop and previous approved scope remain intact. This is a new visual direction, not a change to the live release.

## 5.4 release direction
Designer approves promotion of the fixed 3D game to the original root link. Preserve the legacy top-down game in /v4.1/ and all previous 3D version links. Prevent accidental browser gestures and camera zoom on iPhone/iPad without changing survival mechanics.
