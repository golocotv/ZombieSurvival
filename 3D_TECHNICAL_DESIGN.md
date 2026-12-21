# 3D transition — proposed technical plan

## Scope and status
Working release name: **5.0 — 3D Edition** (proposed because the existing release is 4.1). This is a planning document, not a release. The designer's low-poly player, forest, third-person camera and four animation states are requirements; the engineering details below are proposals to validate before coding.

## Architecture
- Preferred candidate: Three.js/WebGL, subject to validating browser compatibility and dependency packaging before implementation. Use a pinned and reproducible dependency, served with the static build on GitHub Pages; no server, API keys or paid services.
- Preserve the tested pure rules in `js/game.js`, seeded RNG and provisional tuning in `js/config.js`; avoid rewriting combat and balance for a graphics change.
- Create a separate 3D preview branch/path; do not replace `index.html`, the current live URL or its 4.1 release label during prototyping. Keep drawing, input, animation and rules separated. Make a small coordinate adapter between the existing 2D simulation plane and the 3D X/Z ground plane (Y is up); keep a consistent world scale and convert speed, reach and collision together.
- Start with a horizontal walkable ground plane. Terrain elevation, jumping, advanced physics and new gameplay mechanics are not part of the initial prototype.
- Drive simulation using elapsed time or fixed steps, render through requestAnimationFrame, clamp large frame gaps and reset input on pause/background events. Animation poses are visual outputs of state; collisions and resource changes remain in simulation.

## Camera and controls
- Third-person perspective, initially behind and slightly above the character facing into the forest; full-body visibility and a useful view ahead. Smooth follow and yaw changes without inducing input lag. Proposed adjustable camera distance/pitch; clamp pitch to prevent flipping.
- Handle collision/occlusion with trees/rocks: shorten or reposition the camera smoothly; avoid intersecting terrain or hiding the player behind nearby scenery.
- Proposed mobile/tablet scheme: left analog joystick moves relative to camera heading; right-side swipe rotates camera; separate Run and Action controls. Desktop: WASD/arrows, mouse-drag camera, Shift run, E gather. Exact aim/fire, inventory and existing action bindings to be finalized before full integration. Manual aiming remains required; no automatic targeting.
- Movement direction and camera rotation must cooperate: movement turns the character naturally toward travel, and when no camera gesture is active the camera follows from behind. Rotation-only gestures must not move the player.
- Preserve the existing touch-identifier handling: lock each gesture to its own contact, ignore unrelated contacts, support simultaneous move/look/action, release on end/cancel or missing touch. Clear keyboard and touch state on blur, visibility changes, orientation/resize, restart and pause; ensure no stuck joystick. Disable page scrolling only in game-control areas.
- Give clear feedback for valid/invalid gather actions. Proposed one contextual Action button for gathering in the preview; retain explicit campfire, build, pickup, weapon and heal functionality in full integration.

## Browser performance
Flat materials, low triangle counts, reuse geometries/materials, instance repeated forest objects where practical, frustum cull; limit shadows, lights, effects and draw distance. Use scalable render resolution and quality, cap high device pixel ratios where needed, dispose of GPU resources on teardown/restart and avoid allocations in animation loops. Gracefully report WebGL unavailable or context loss; preserve access to the unchanged 4.1 game during preview.

Proposed measurement targets (not guaranteed): 30 fps sustained on a representative real iPad/iPhone and 60 fps target on a typical desktop in the prototype, with crowded-night checks for integration. Record device/browser, resolution, typical and worst-frame behavior, startup time and screenshots; revise quality if necessary. A device-independent fixed geometry budget can be set after measuring the first model and forest.

## Build gates
1. Documentation review and designer direction confirmation.
2. Isolated playable preview: character, rig/animations, trailing camera, forest clearing, movement, run and one gatherable tree; no claim of full survival game.
3. Integrate existing day/night, campfire, wall building/repair, loot, manual combat, health, upgrades, progression and end states, preserving existing balance tests.
4. Implement distinct 3D zombie visuals and weapon representations; validate all currently implemented features and retain backlog for previously approved but unfinished ones.
5. Browser and device regression checks, visual approval and release decision. Only after approval change the version label/title and publish to the same permanent GitHub Pages URL; retain a rollback point.

## 5.1 integration implementation contract
- Import the actual legacy `js/game.js` and `js/config.js`; do not duplicate or fork the rules. World adapter maps legacy (x,y) to 3D (x,z) with campfire at origin and 48 simulation units per world unit; all gameplay distances remain legacy distances. Use the game's actual seeded trees, rocks, chests and zombie positions. Render destroyed trees as stumps; walls represent all eight full arc sectors; show wall damage. Keep the legacy rule that players can pass walls.
- Keep camera-relative joystick/keyboard motion, drag to look and Shift/Run; full run reproduces legacy maximum movement speed, walk is provisionally 55% of that speed. No stamina or other tuning changes. Manual fire follows the camera heading with a projected aiming marker on the shot path, never auto-selects targets; hold Fire or Space for repeated attacks at existing cooldown. Desktop can also aim by dragging the scene. Explicit actions for chop, fuel, build/repair, pick up, chest, switch weapon, heal. Use touch-safe controls and clear on blur/pause/status change.
- Campfire flame/lighting responds to fuel; nighttime remains legible with cool ambient light and warm campfire illumination. Distinguish four enemy silhouettes and animate movement/attacks; render projectiles, loot, chests, night weapon and equipped five weapons. HUD displays phase/time or remaining enemies, wood, food, ammo, selected weapon, fuel, fire and player health. Overlay starts/restarts and presents upgrades and end conditions. A renderer only consumes state; resource changes come only from rules.
- Minimize draw calls by using instanced forest, pooling dynamic meshes and sharing geometry/materials. Test legacy rules, adapter mapping/aim, scene sync, all entity types, input reset, and build/upgrade/end-state flows. Report device/FPS validation separately.

## 5.2 mobile input and camera stability
Designer reported accidental native page zoom and text selection/copy/search callouts during mobile play. Scope: retain semantic HTML for HUD/buttons (including accessibility labels), but treat the full game surface as a non-selectable, non-scrollable interactive canvas. Set viewport scale to one and discourage pinch/double-tap zoom using CSS touch-action, overscroll and non-passive Safari gesture cancellation; block selection, callout, context-menu and drag affordances on the game surface. Do not swallow normal button clicks or unrelated pointer gestures; multi-finger joystick/aim/fire interaction and reset handlers remain intact. Device-level accessibility magnification is not controlled by the game. Smooth camera obstacle distance changes rather than snapping; retain third-person obstacle avoidance and deliberate Character inspection. No game rules or balance changes. Preserve 5.1 at /preview-3d/ and 4.1 at /; make a self-contained 5.2 snapshot at /v5.2/ and never overwrite old releases.

## 5.3 iPhone Chrome touch follow-up
The physical Chrome test of 5.2 still showed stuck movement and native selection on buttons; Safari is untested. Track touchscreen input directly from each event's contact identifier and reconcile with the reported active contacts. Use separate pointer handling for mouse/pen. Cancel native gestures starting inside the game controls, and draw button lettering into a non-interactive canvas while retaining native button semantics and accessible names. Do not change gameplay. Publish a new self-contained /v5.3/ preview; leave older URLs untouched.
