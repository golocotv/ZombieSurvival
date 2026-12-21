# Zombie Survival — 5.2 3D survival preview

The existing version 4.1 survival rules now drive the separate 3D game at /v5.2/. Version 5.1 remains at /preview-3d/ and 4.1 remains at the root URL.

- Desktop: WASD/arrows, Shift run, drag to look/aim, Space attack; E chop, F fuel, B build/repair, G pickup, C chest, Q switch weapon, H heal.
- Touch: left joystick, drag the forest to aim, hold Run or Attack; dedicated action buttons.
- Day: chop trees, fuel the campfire and build walls. Night: pick up the pistol near the fire, aim and fight. Collect dropped meat, ammo and weapons, explore chests, heal and select upgrades between nights. Survive ten nights.
- Character opens a paused inspection mode; resume to return. Restart begins a new seeded game.
- Attack is manual camera-heading aim. The aim marker/ground guide indicate direction, never select a zombie.

All legacy tuning and mechanics are reused directly, including fuel and player-death losses. Full run equals legacy movement speed; walk is provisionally 55%. Three.js r180 is bundled (MIT license). Run `python -m http.server 8000` from the repository root and open `/v5.2/`. Run `npm test` for legacy and 3D state/geometry checks.

The other seven planned weapons, caves, water, animals and cabins were not implemented in 4.1 and remain backlog items. No device FPS claim is made; real iPad/iPhone/desktop visual and control validation is required before replacing 4.1.

5.2 disables in-game browser selection, native callouts, accidental page gestures and smooths camera obstacle transitions. No gameplay changes; the three legacy rules modules and vendor dependencies are copied into this permanent version folder.
