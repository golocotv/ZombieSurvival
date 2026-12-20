# Zombie Survival — 5.0 3D preview

An isolated playable character/forest prototype, not the complete 5.0 release.

- Desktop: WASD or arrow keys; Shift to run; drag scene to orbit camera; E to gather when near a tree.
- Touch: left joystick, drag the forest with another finger, hold Run, tap Gather.
- Character toggles a closer inspection camera; drag to see all sides.
- Each tree gives three wood when fully harvested. Reset restores the forest and player.

Three.js r180 (npm package three@0.180.0) is bundled under vendor/ with its MIT license. No external CDN is needed. From repository root, serve over HTTP (e.g. `python -m http.server 8000`) and open `/preview-3d/`. `npm test` runs legacy checks plus new preview rule and geometry tests.

This prototype does not include survival combat, fire, health, walls, loot, weather, or day/night scheduling. Movement speed, camera settings and gathering reach/timing are provisional. A real iPhone/iPad test, performance measurement and visual approval remain required.
