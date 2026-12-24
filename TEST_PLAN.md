# Test plan
Automated rule and balance tests run with `npm test` (see `tests/`). `tests/render.test.js` draws many game situations on a fake canvas and catches drawing errors, but it cannot judge how the game looks. Device and browser checks below are still manual.
## Legacy 4.1 and full survival integration acceptance checks
- Desktop and iPad: movement, manual aiming, attack, responsive layout and no accidental page scrolling during play.
- Forest: camera explores large map; each approved environment feature appears and behaves according to finalized rules.
- Day: axe gathers wood; wood fuels campfire; walls can be built and repaired.
- Night: weapon spawns near fire; zombies approach and attack defenses; all four enemy types work; all twelve weapons work by full-scope release.
- Loot: every defeated zombie drops meat; seeded or repeated tests validate configured random drops.
- Progression: successive waves grow stronger/larger and rewards improve.
- End states: final wave survival wins; destroyed fire loses; fuel depletion behavior tested after confirmation.
- Regression: restart resets game, no duplicate spawns, no stuck controls, no uncaught browser errors.
- Deployment: verify public GitHub Pages URL and assets on real iPad and desktop; report actual results, not assumed passes.
- Graphics: on a real iPad, check the game stays smooth on a crowded night (night 10), the HUD is readable and does not cover the action, and zombies are easy to tell apart.

## 3D preview acceptance (required before integrating survival mechanics)
| Check | Pass condition |
|---|---|
| Human model | Front/side/back review matches every required appearance item in [PLAYER_DESIGN.md](PLAYER_DESIGN.md); natural slim silhouette, long limbs, no cube/block body parts, no face details. |
| Animation | Idle, walking, running and successful gathering visibly distinct; transitions recover after interruption, no severe sliding or disconnected limbs. |
| Camera | Starts behind player facing forest; follows turns, maintains character visibility and does not pass through trees/rocks/ground in representative cases. |
| Forest | Angular pines, grass, faceted rocks, open clearing; valid navigation and gathering interaction; no unreasonable clipping or blocked paths. |
| Controls | Desktop keyboard + camera; iPad/iPhone joystick + look + action; simultaneous contacts independent. Diagonal input normalized and movement frame-rate independent. |
| Stuck control regression | Release outside joystick; cancel touch; add/remove second finger; rotate device, switch app, pause/resume, restart and blur while moving. Movement stops when input is no longer active; no scrolling in game-control area. |
| Performance | Proposed 30 fps sustained on representative mobile device and 60 fps desktop target; report measured figures, device/browser, render settings and worst slowdowns. |
| Browser resilience | No uncaught errors, restart without duplicate events/resources, sensible message if 3D unsupported; legacy release remains available. |

Automate coordinate transforms, input reset, animation state transitions and deterministic gather/collision rules where practical. Add real WebGL browser smoke tests where infrastructure permits; existing fake 2D canvas tests are not proof of 3D correctness. Keep existing `npm test` passing; no rule or balance test changes without designer approval.

## Release gate for full 3D conversion
All preview checks plus legacy survival acceptance and regression checks above. Confirm visual/readability in daytime and crowded night 10, manual aiming and each current weapon, all enemy types, campfire/wall behavior, resources and end states. Check actual Safari/iPad/iPhone and desktop browser; state explicitly if a device cannot be tested. Verify unchanged permanent GitHub Pages URL, updated version and title, asset loading and rollback readiness only when release is approved. No 3D tests have been executed during documentation planning.

## 5.1 survival preview checks
- Coordinate adapter round-trip and manual aim alignment; no duplicated rule state. Check every 4.1 mechanic is reachable from desktop and touch.
- Scene state: fuel/health, wall sectors, depleted trees, chests, night pistol, all five held weapon visuals, each zombie type, projectile and loot removal; deterministic restart without extra meshes.
- Validate start, timed night, pickup, fighting, loot, upgrade selection, victory and each legacy loss reason with rules; verify HUD and overlay sync. Separate automated simulation results from actual WebGL and physical device results.

## 5.2 mobile gesture regression
- On physical iPhone/iPad: tap controls and HUD repeatedly, double tap, long press, pinch and move two fingers together; no native page zoom, selection highlights, copy/search menu or accidental scrolling. Controls remain usable, including move + look + attack, utility taps, upgrade selection, pause, restart and links.
- Verify page zoom remains at the initial scale during gameplay; orientation changes resize the canvas without stuck gestures. Camera distance may still adjust for obstruction or inspection, but changes should be smooth rather than abrupt.
- Automated: assert gesture guard cancels native selection/context menu/double-click/gesture events with non-passive listeners; cancels only multi-touch moves, does not cancel normal single touches or button clicks; verify independent pointer ID release; camera smoothing finite and monotonic; rules identical; verify prior version files unchanged and all permanent paths present.

## 5.3 touch regression
- Move and hold an action; release either finger first. Only its control stops. Release outside, simulate touchcancel, and omit the joystick from an active TouchList; it must return to center. Blur, rotation, pause and restart also clear input.
- Long-press button lettering and drag off a tap-action button; no text selection or stray tap. A clean short tap fires once; keyboard activation and accessible button names remain.
- Confirm on physical iPhone Chrome first, then Safari. Synthetic touch and desktop browser tests do not replace either.

## 5.4 release regression
- Real iPhone/iPad Safari and Chrome: tap/double tap, hold, drag, pinch across HUD, controls, navigation, disabled buttons, overlay and forest. Play while holding joystick and attack/look. No browser zoom, selection, copy/search or scroll, no stuck contacts. Test portrait/landscape, app switching and restart; verify forced viewport magnification still leaves game fitted.
- In-game camera: traverse trees and rocks; the camera should not rush into the player. Occluding scenery returns after leaving; harvested trees stay removed and obstacles still collide. Character inspection alone intentionally adjusts distance.
- Automated: full-page gesture cancellation, short link taps, independent contacts and cancellation, viewport fitting math, stable follow camera/occlusion geometry, exact legacy rule bytes and root/fixed snapshot paths. Browser smoke tests check root load, canvas sizing, control clicks and touch behavior at mobile viewport sizes; distinguish emulation from physical devices.

## 5.5 regression and acceptance
- Positive horizontal drag must turn camera and manual weapon aim right relative to prior heading; negative drag left. Verify both touch and mouse; vertical look, movement, multitouch, no zoom/selection and reset unchanged.
- Actual valid firearm attacks consume existing ammo and show brief flash/recoil with a visible aligned trace. Dry fire must not flash; melee remains distinct. Compare unchanged engine, tuning values and deterministic balance tests.
- Nonlethal hit visually reacts without changing HP beyond the rules; lethal hit immediately removes the zombie from wave state, shows a grounded fall for a limited time, restores pooled actors on reuse and keeps loot independent. No visual-only deaths award rewards.
- Every real kill spawns meat and optionally 30% ammo / 5% rare weapon; test independent seeded probabilities, exact pickup/collection, loot marker visibility, unopened vs opened chests, and disposal/restart. Verify root title/label and frozen version paths. Physical iPhone/iPad testing remains required.
