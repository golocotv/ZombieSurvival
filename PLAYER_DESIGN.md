# Player character — 3D design

## Status and visual requirement
The designer supplied the following appearance and animation specification for the next 3D iteration. It supersedes the previous top-down survivor art (including scarf/backpack as default apparel). Implemented in the 3D releases; the same appearance remains the baseline for 5.5.

- Tall, slim adult human, natural human proportions, moderately wide shoulders and long legs.
- Short, dark brown, slightly angular hair; light tan skin.
- Polygonal human head with no visible facial features; no eyes, mouth, nose details or facial textures.
- Plain blue short-sleeved T-shirt, dark charcoal pants and simple white shoes.
- Long arms; relaxed hands reach the upper thighs. Simple hands without individually modeled fingers.
- Flat-shaded low-poly 3D geometry, angular surfaces and basic lighting. Use tapered limbs, a shaped torso, a neck and articulated joints. No Minecraft-style cubes, boxy heads, rectangular limbs or blocky silhouette.
- Avoid photorealism, high-resolution textures and ornamental detail. Keep original artwork or properly licensed assets.

## Proposed modeling guide (tunable, not fixed requirements)
Use roughly 7.5–8 head heights for total body height, approximately half the height from hips to ground, and a shoulder width of about 2–2.5 head widths. Use a tapered chest/waist, slim upper/lower limbs and rounded-angular cross sections (roughly 5–8 sides). Keep hair as a small faceted cap with angular tufts. Use matte blue, charcoal, white, warm tan and dark brown materials; exact colors are provisional. Review front, side and rear silhouette before integrating.

The model must be genuinely 3D from any viewing angle. A rig or hierarchical joint system must support torso, neck, shoulders, elbows, hips, knees and ankles. Visual mesh and collision shape are separate; collision must not depend on animated limbs.

## Required animation states
| State | Visual behavior | Trigger |
|---|---|---|
| Idle | Subtle breathing and weight shift; arms relaxed | No movement or interaction |
| Walking | Opposing arm/leg swings, bent elbows/knees, planted feet | Normal movement |
| Running | Longer strides, stronger arm swing and slight forward lean | Sprint |
| Gathering | Turn toward resource; visibly reach or swing axe at gatherable object | Valid gathering action |

Use smooth transitions and movement-speed-linked animation to minimize sliding. Gathering visuals must reflect validated game actions, not independently award resources. Cancel/interruption must restore appropriate locomotion state. Do not add jump, crouch, death or attack animation mechanics merely because a rig supports them; combat visuals belong in the later integration stage.

## Acceptance
- Full-body front, side and back views unmistakably show a human silhouette with required outfit, hair, skin and long arms.
- Player is recognizable from the trailing camera while walking and running, not hidden by normal scenery.
- All four required states can be triggered using controls; transitions are stable and do not stretch, detach or clip body parts excessively.
- Actual in-browser review at mobile and desktop sizes, not only model screenshots.

## 5.1 integration
Retain the original model and four animations. Add equipped-item poses, melee swing and ranged attack animation driven by successful rule actions; no change to appearance or collision. Preserve run/walk, with run at legacy maximum speed and walk at 55% as a provisional input choice.

## 5.5 combat pose refinement
Raise and align equipped ranged weapons to the manual heading at night, with readable support-arm pose for long guns, slight visual recoil and brief muzzle flash on a successful shot. Keep leg movement responsive while aiming and preserve the original model and gameplay hitboxes.
