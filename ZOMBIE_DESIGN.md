# Zombie design
## Approved
Scary-looking zombies; four types: Normal, Fast, Tank and Boss. Waves increase in size and strength each night. Every defeated zombie drops meat; ammunition and alternative weapons may drop randomly.
## Proposed roles
- Normal: baseline enemy.
- Fast: faster movement, lower durability.
- Tank: slow, high durability.
- Boss: exceptional durability and distinct attack telegraph.
Use unsettling silhouettes, ragged clothing and eerie movement without graphic gore. Zombies seek the campfire and attack obstructing walls. Exact health, speed, damage, spawn schedules, boss abilities and drop probabilities are TBD. Keep enemy types visually distinguishable.

## 3D visual migration (proposed)
Translate current enemy designs into original low-poly articulated human-like silhouettes consistent with [player design](PLAYER_DESIGN.md), using distinct proportions, ragged clothing, restrained colors and readable movement. Normal shambles, Fast is lean and quicker, Tank is broad and heavy, Boss is large and clearly telegraphed. Keep enemies distinct from the blue-shirt player even at night. No blocky cube bodies or graphic gore. Preserve all four enemy roles and existing gameplay rules during the renderer migration; special behaviors remain TBD. Enemy integration follows the player/forest preview.

## 5.1 integration
Render all four existing types using the actual legacy state and configured scale/health. Use gray-green skin, tattered muted garments, outstretched/attacking arms, a lankier Fast silhouette, broad Tank and formidable Boss. No gore; distinguish type and damage via model, color and health cues. Enemy behavior, damage, pack spawning, aggro and boss nights are unchanged.

## 5.5 combat feedback
On damage, briefly flash/stagger the zombie visually without changing its speed or hitbox. At zero HP, the zombie immediately stops fighting and counting toward the wave; show a non-gory fall, a short-lived grounded body, then remove the body. The existing meat/optional ammo/optional weapon loot remains collectible independently of this visual, until picked up. Distinguish drops using clear colored shapes and a ground marker. Preserve independent 30% ammo and 5% weapon odds; no gameplay changes.
