# Development backlog

## Current baseline
Release 5.5 is the current 3D build; 4.1 is archived at /v4.1/. The existing day/night loop, four zombie types, five weapons, chests, upgrades, campfire/wood/walls, health/food and win/loss form the regression baseline. See [development log](DEVELOPMENT_LOG.md); real-device verification and balance questions remain open.

## Historical 5.0 prototype milestones
- [ ] P0 Review and approve updated design documents and proposed 3D engineering approach; resolve any blocking control decisions.
- [x] P1 Set up an isolated 3D preview and pinned static dependencies; do not modify the live release.
- [ ] P1 Create and review player in front/side/back views against [player design](PLAYER_DESIGN.md).
- [x] P1 Build idle, walk, run and gathering animations and smooth transitions.
- [x] P1 Create low-poly pine forest, grass, rocks, clearing and gatherable tree.
- [ ] P1 Implement camera following/occlusion, desktop movement and independent mobile joystick/look/action contacts; validate cancel/reset.
- [ ] P1 Verify preview on desktop and mobile/tablet; collect visual feedback. Designer accepts character and camera before expanding.
- [x] P2 Adapt the existing simulation plane, retain deterministic game rules, integrate day/night, fire, wood, walls, loot, health, upgrades and win/loss.
- [x] P2 Integrate manual aim/combat and five current weapons, all four zombie types and distinguishable 3D visual/animation states.
- [ ] P2 Run rule/balance regression, 3D smoke/control tests and crowded-night device checks. No gameplay rebalance without approval.
- [x] P3 Designer approved replacing the live release in 5.4; permanent URL and rollback retained.

## Existing approved scope still to complete
- [ ] Remaining weapons from the twelve-weapon roster.
- [ ] Caves, rivers/lakes, wild animals and abandoned cabins; retain rocks and chests.
- [ ] Finalize all unresolved gameplay/balance decisions, including wall usefulness, fuel depletion loss, enemy aggro, boss behavior and loot tuning.
- [ ] Polish audio, accessibility and night readability; validate performance on actual iPad/iPhone and desktop.

## 5.1 historical work authorization
Designer approved moving forward from the initial 3D preview to survival integration. Implement P2 now; visual review, actual device tests and release replacement approval remain outstanding. Original 4.1 stays live, 5.1 updates the isolated same preview URL. Do not expand unfinished 12-weapon roster or additional terrain scope in this migration.

5.1 integration implemented; automated state, geometry and legacy regression checks passed. Browser/physical-device validation, visual acceptance and live URL replacement are not checked off.

## 5.2 targeted mobile bug fix
- [x] Prevent native mobile browser zoom and text/callout selection in gameplay, maintain multi-touch input.
- [x] Smooth camera distance transitions; no new gameplay scope.
- [x] Create a dedicated immutable version folder and link, retain 5.1 and 4.1.
- [ ] Verify physical iPhone/iPad Safari gesture behavior and crowded-night FPS (pending device access).

## 5.3 iPhone control recovery
- [x] Specify native touch tracking and drawn button lettering after 5.2 iPhone Chrome feedback.
- [x] Run automated touch regression and prepare separate immutable preview.
- [ ] Playtest on physical iPhone Chrome and Safari.

## 5.4 iPhone/iPad release
- [x] Full-page native gesture protection and non-selectable controls, including links; visual viewport recovery.
- [x] Stable gameplay camera framing with reversible occluder hiding.
- [x] Preserve legacy 4.1 in /v4.1/ and fixed 3D snapshots; promote 5.4 to root.
- [x] Automated regression checks: 38 tests passed.
- [ ] Browser smoke checks: local Chromium executable unavailable; physical iPhone/iPad Safari and Chrome retests remain open.

## 5.5 control and combat polish
- [x] Reverse horizontal camera/aim input, leave vertical and joystick motion unchanged.
- [x] Improve aiming posture, recoil, muzzle flash, projectile visibility and zombie hit/fall animation.
- [x] Clearly distinguish meat, ammo, rare weapons and unopened chests; retain existing loot probabilities and pickup behavior.
- [x] Automated regression checks: all 44 passed, including new aim, muzzle, corpse and loot checks.
- [ ] Physical iPhone/iPad and WebGL playtest pending.
