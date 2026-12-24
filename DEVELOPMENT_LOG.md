# Development log
## 2026-12-12 — Documentation phase
GOAL.md established from supplied game concept. Designer selected realistic large explorable forest with seven environment features, scary zombies (Normal, Fast, Tank, Boss), twelve weapons and manual shooting. Supporting design, agent instructions, backlog and test plan prepared. Proposed mechanics and unresolved parameters explicitly marked. No HTML or game implementation created; no gameplay tests run.

## Version 2.1
Address reported joystick sticking with global release/cancel, visibility, resize and restart resets. Reduce rendering work by culling offscreen scenery and enemies, limiting terrain loops and avoiding redundant HUD writes. Browser/device regression testing pending.

## Version 2.2
Joystick tracks the touch identifier instead of pointer capture (from commit history; not recorded at the time).

## Version 3.0
Exploration chests, Sword, Shotgun and Rifle, player health and food, upgrades after each night, ten nights (from commit history; not recorded at the time).

## Version 4.0
Major release because it changes how the game plays. Review found the 3.0 game could be won by standing at the fire and shooting, without chopping or building, and that a complete wall ring let about 14% of zombies through.
- Code split into modules (`js/`); game rules have no DOM and use a seeded random generator.
- Walls: each of the 8 slots now blocks its whole 45-degree arc, so a full ring has no gaps.
- Day matters: faster fuel use (15 fuel per wood), less free ammo (pistol pickup 10 + 2 per night, 30% chance of 5 ammo per kill, 6 ammo in chests), chopping takes 3 hits per tree with a short delay, zombies arrive in packs from one direction.
- Zombies head for the fire and turn on the player only within 60 px (assumption, needs designer approval).
- Tank zombies from night 3, a Boss on nights 5 and 10 with a pulsing red telegraph ring; Boss special ability still TBD.
- Zombies can drop a weapon (5%).
- Desktop keys: C chest, Q switch weapon, H heal. Canvas draws at device pixel density for sharp iPad rendering.
- All numbers are provisional and live in `js/config.js`.
Tests: `npm test`, 10 automated tests in Node. In 30 seeded games a scripted player that never chops or builds lost all 30; a scripted player that chops, builds, repairs and opens chests won 27. Not tested on a real iPad or desktop browser yet.
Known gap: for a player with strong aim, walls still change the result little; the scripted player without walls won 26 of 30. Making walls decisive needs a design decision.

## Version 4.1
Graphics update. Game rules and balance are unchanged; only drawing and the on-screen stats changed.
- Forest: textured ground with ferns, flowers and pebbles; broadleaf and pine trees with layered canopies; shaded rocks with moss; soft shadows; the map edge fades into darkness.
- Night lighting: the forest goes dark and the campfire lights a circle around it that shrinks as fuel runs low. The player sees a little around them, bullets light their path, and the last 12 seconds of each day fade toward dusk.
- Campfire: stone ring, logs, animated flames and sparks; flames shrink with fuel and smoke appears when zombies damage the fire.
- Zombies: each type has its own look. Normal shambles with arms reaching out, Fast is lean and crouched, Tank is a hulk with scrap-metal plates, Boss has a ragged cloak, bone spikes, horns and a red aura. Eyes glow in the dark. Hits flash white and defeated zombies leave a fading dust cloud (no gore).
- Player: survivor with backpack and scarf, holding the current weapon (Axe, Sword, Pistol, Shotgun or Rifle); melee swings show an arc; the screen edge flashes red when hurt and pulses when health is low.
- Walls are wooden palisades that show cracks and gaps as they are damaged. Chests glint, loot bobs, and the night pistol glows by the fire.
- HUD: day or night and time left in large text, meters for fire fuel, fire health and player health (red when low), and wood, food, ammo and weapon on their own row. Notices show above the player.
- Performance: scenery is painted once into cached images; the light layer is drawn at half resolution.
Tests: `npm test`, 13 automated tests, including a new drawing smoke test with a fake canvas. No browser was available where this was built, so it was not checked in a real browser or on an iPad. Preview images were drawn with a small software canvas in Node; they are close but not exact, and they do not show the HUD, which is HTML.

## 2026-12-20 — Proposed version 5.0 / 3D design phase
Designer supplied a new low-poly human player brief: tall and slim, natural proportions, brown angular hair, tan skin, faceless polygonal head, blue T-shirt, dark charcoal pants, white shoes, long arms and legs; no Minecraft-style bodies. Required idle/walk/run/gather animation, trailing third-person camera, low-poly pine forest/grass/rocks/clearings and lightweight browser graphics. Updated core, environment, weapon/enemy adaptation, backlog, agent guidance and acceptance documents; added PLAYER_DESIGN.md and 3D_TECHNICAL_DESIGN.md. Candidate Three.js/WebGL architecture, camera/control mapping, performance targets and 5.0 naming are proposals. Existing 4.1 gameplay, source, balance tests and live release are unchanged. Documentation only; no new game build or gameplay tests performed. Next: review design, then isolated preview before any full integration/deployment.

## 2026-12-20 — 5.0 isolated 3D prototype 1
Added `preview-3d/` using bundled Three.js r180 (MIT license). Original faceted human with blue shirt, charcoal pants, angular brown hair, tan skin and white shoes; hierarchical idle/walk/run/gather poses. Seeded forest features instanced pines, grass, rocks, clearing, obstacle collision, tree harvesting, camera follow/orbit and independent touch/keyboard controls, including reset on focus/visibility changes. Character inspection camera included for visual review. No change to root game files or balance. All 18 Node tests passed (13 legacy and 5 new). Local Chromium could not launch because the browser executable is absent; actual WebGL/mobile performance is not yet verified. This is a separate preview, not the complete 5.0 release. Next: visual and device review, then existing survival mechanics integration.

## 2026-12-20 — 5.1 design update
Designer requested integrating all mechanics already implemented in 4.1 into the 3D preview. Updated gameplay, technical, player, forest, enemy, weapon, backlog and test specifications before implementation. Existing game rules, provisional balance and live 4.1 URL remain the baseline. 5.1 is an isolated survival preview.

## 2026-12-20 — 5.1 3D survival preview implementation
Integrated the exact legacy rules engine through a 48-units-per-meter adapter. Real seeded tree/rock/chest positions; 3D campfire, fuel light, eight wall sectors, collectible pistol, chests, loot, shots, all four enemy types, all five current weapons and animations. Day/night HUD, manual heading aim, all actions, start/restart, upgrades and loss/win states. Run retains full legacy speed; walk uses provisional 55%. All 22 Node tests passed (including four new adapter/action/scene/control tests and all legacy checks). No 4.1 engine or root page changes. Browser WebGL rendering and physical-device FPS/visual verification are not established by these tests.

## 5.2 design update
Designer reports accidental mobile page zoom and selection/search/copy callouts. Approved only targeted native interaction prevention, smoother camera distance transitions, and permanent version URLs. 5.2 will live at /v5.2/; 5.1 at /preview-3d/ and 4.1 at / remain unchanged. Update specs before code; no new gameplay scope.

## 5.2 implementation
Created self-contained /v5.2/ snapshot (including exact engine/rules and pinned Three.js). Non-selectable game surface, disabled browser callout/drag/native pinch and double-tap defaults via viewport/CSS and scoped non-passive gesture handling, independent touch contacts retained. Camera obstacle distances ease in both directions. All 26 automated tests passed, including four new tests covering gesture cancellation, unchanged normal taps, distance smoothing, input release, version UI and unchanged rule bytes. Physical iPhone/iPad Safari gestures and FPS remain unverified. 4.1 and 5.1 files unchanged.

## 5.3 — iPhone control recovery (2026-12-21)
- Report: physical Chrome on iPhone still selected button lettering and occasionally held movement in 5.2; Safari was not used.
- Use capture-phase native touch contacts reconciled against the active TouchList, separately from mouse/pen. Scope default cancellation to the game; preserve tap, keyboard and existing lifecycle resets. Paint labels into canvases inside accessible controls.
- All 32 Node tests pass, including movement release while another touch remains, missing touch, reset/cancel, button activation and non-text labels. Rules and existing release folders are unchanged. Physical iPhone Chrome and Safari retests are pending.

## 5.4 — Mobile stability and main release (2026-12-21)
Designer reported recurring native page zoom and text selection on iPhone/iPad and requested promotion of the corrected 3D build to the original permanent link. The earlier guard left links handling native touch defaults; gameplay camera obstacle avoidance could also shorten the view from over five world units down to 0.75. This release prevents native gestures from the beginning of document load, explicitly activates short link/button taps, clears selection, and fits the game to the visual viewport even if browser magnification is forced. Camera distance is stable in play; render-only occluding forest objects are hidden and restored without affecting collisions or depleted trees. Character inspection remains deliberate. Existing survival rules, models and gameplay tuning are unchanged. The legacy root 4.1 is archived at /v4.1/ with exact original code, and fixed 5.1, 5.2 and 5.3 gameplay remains untouched (only legacy navigation links corrected). Root and /v5.4/ serve the same version. All 38 Node tests pass; Chromium smoke test could not start because the browser executable is missing. No physical iPhone or iPad test has been completed.

## 5.5 — Correct horizontal aim and combat feedback (2026-12-23)
The designer requested reversing horizontal look/aim and making shooting and zombie deaths more believable. Rightward drag now increases heading; leftward drag decreases it, with unchanged vertical sensitivity and joystick mapping. Ranged weapons are held forward at night, with shot-triggered cosmetic flash, recoil and brighter tracers. Damage produces a small visual hit reaction; a defeated zombie immediately leaves the rule state, falls for about 0.62 seconds, and remains as a non-colliding cosmetic body for three seconds before pool reuse. Loot drops remain at rule-defined positions; readable markers and models distinguish meat, ammo, rare weapons and unopened chests. The final fall can finish before the upgrade/win panel. Original rule engine and tuning are unchanged; only the new snapshot's version metadata is 5.5. Existing 30% ammo and 5% weapon odds and automatic meat collection remain unchanged. Root serves 5.5; /v5.5/ is a permanent snapshot and /v5.4/ and older builds are unchanged. All 44 Node automated tests passed (including six new tests and updating the old 5.4 root-link assertion for promotion); local Chromium executable is unavailable, so 3D WebGL gameplay and physical iPhone/iPad verification remain pending.
