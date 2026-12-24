# Forest design

## Approved world and visual direction
Large explorable forest with trees, rocks, caves, hidden treasure chests, rivers and lakes, wild animals and abandoned cabins. For the new 3D direction, use flat-shaded angular pine trees, grass, faceted rocks and open clearings, in natural greens, browns and muted stone colors. Simple original models and lightweight basic lighting; no block-based or photorealistic terrain. Previous desired forest realism now refers to believable forest layout and silhouettes, not detailed photorealism.

## Proposed implementation
- Third-person perspective behind the player; a recognizable central campfire clearing and navigable routes between trees.
- Angular pine canopies built from faceted shapes, tapered trunks; patches of short grass, irregular faceted rocks and open spaces at human scale. Avoid vegetation clutter obscuring the player or interactables.
- Initial preview: simple walkable forest floor, pines, rocks, grass, a clearing and at least one gatherable tree. Maintain a stable map seed where practical. Tree and rock collision must permit navigation and the camera must handle occlusion.
- Later integration: preserve existing tree wood harvesting, chests and campfire; keep the other approved environment features on the backlog until implemented. Day/night lighting must make the player, resources and enemies readable; campfire remains a landmark at night.
- Reuse meshes/materials, instance repeated scenery, distance-cull small props and limit lighting costs. See [3D technical design](3D_TECHNICAL_DESIGN.md).

Animal behavior, swimming, map dimensions, respawning and loot tables remain unresolved or provisional. No changes to gameplay tuning are implied.

## 5.1 scene
The existing rule engine's deterministic map supplies actual trees, rocks and chests. A central stone-ring campfire uses animated low-poly flames; eight visible palisade sectors align with rule collision arcs. Fuel and wall/fire health are shown on HUD; depleted trees leave stumps. Chest state and loot are visible and synchronized to gameplay. Dusk transitions into a cool readable night. Unimplemented caves, water, animals and cabins remain deferred.

## 5.5 loot visibility
Give unopened existing treasure chests a readable gold marker; defeated zombies leave recognizable stylized meat, optional ammo and optional rare weapons at the actual rule-defined drop position. Ground markers and bobbing loot improve visibility in darkness. Existing chest locations, contents, pickup range and odds remain unchanged.
