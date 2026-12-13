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
