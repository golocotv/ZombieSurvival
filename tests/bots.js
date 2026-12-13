// Scripted players used to check that the rules reward the day phase.
import * as G from '../js/game.js';
import * as C from '../js/config.js';
import { createRng } from '../js/rng.js';

const toward = (s, t) => { const dx = t.x - s.p.x, dy = t.y - s.p.y, d = Math.hypot(dx, dy) || 1; return { dx: dx / d, dy: dy / d }; };
const nearestZombie = (s) => s.zombies.filter((z) => z.hp > 0).sort((a, b) => G.dist(a, s.p) - G.dist(b, s.p))[0];

// Never chops, builds or explores: feeds the fire from the starting wood and fights at night
// with the same aim, weapon switching and melee as the active player.
export const turretBot = () => activeBot({ buildWalls: false, openChests: false, chop: false });

// Chops, keeps the fire fed, builds and repairs all walls, defends from inside the ring.
export function activeBot({ buildWalls = true, openChests = true, chop = true, seed = 7, aimError = 0.15 } = {}) {
  const rand = createRng(seed);
  const ignored = new Set();
  let target = null, lastPos = null, stuckFor = 0, sidestep = 0, side = 1;
  // Walk toward a point; if a tree or rock blocks the way, step sideways for a moment.
  function go(s, dt, t) {
    const dir = toward(s, t);
    if (lastPos && G.dist(lastPos, s.p) < 0.3) stuckFor += dt; else stuckFor = 0;
    lastPos = { x: s.p.x, y: s.p.y };
    if (stuckFor > 0.25) { sidestep = 0.5 + rand() * 0.8; side = rand() < 0.5 ? -1 : 1; stuckFor = 0; }
    if (sidestep > 0) { sidestep -= dt; return { dx: -dir.dy * side + dir.dx * 0.2, dy: dir.dx * side + dir.dy * 0.2 }; }
    return dir;
  }
  return function (s, dt) {
    const home = { x: G.fire.x + 60, y: G.fire.y };
    if (s.hp < 55) G.heal(s);
    if (s.phase === 'night') {
      target = null;
      if (!s.nightWeaponTaken) { if (G.dist(s.p, G.fire) > 90) return go(s, dt, home); G.pickup(s); }
      const ranged = ['Rifle', 'Shotgun', 'Pistol'].find((w) => s.inventory.includes(w));
      const melee = s.inventory.includes('Sword') ? 'Sword' : 'Axe';
      const want = s.ammo > 0 && ranged ? ranged : melee;
      if (s.weapon !== want) { for (let i = 0; i < 6 && s.weapon !== want; i++) G.cycleWeapon(s); }
      const z = nearestZombie(s);
      const isMelee = !C.WEAPONS[s.weapon][0];
      if (z && G.dist(z, s.p) < (isMelee ? C.WEAPONS[s.weapon][4] + z.radius - 4 : 300)) {
        // Aim like a person: a little off target, more so on a touch screen.
        const a = Math.atan2(z.y - s.p.y, z.x - s.p.x) + (rand() - 0.5) * 2 * aimError;
        G.shoot(s, s.p.x + Math.cos(a) * 100, s.p.y + Math.sin(a) * 100);
      }
      if (isMelee && z && G.dist(z, G.fire) < 95) return go(s, dt, z);
      const safe = !z || G.dist(z, s.p) > 220;
      const drop = safe && s.loot.filter((o) => G.dist(o, G.fire) < 200).sort((a, b) => G.dist(a, s.p) - G.dist(b, s.p))[0];
      if (drop) return go(s, dt, drop);
      return G.dist(s.p, home) > 8 ? go(s, dt, home) : {};
    }
    if (s.fuel < 75 && s.wood > 0) {
      if (G.dist(s.p, G.fire) < 90) { G.addFuel(s); return {}; }
      return go(s, dt, G.fire);
    }
    const slot = s.walls.findIndex((w) => !w || w.hp < C.WALLS.hp * 0.6);
    const cost = slot >= 0 && s.walls[slot] ? C.WALLS.repairCost : C.WALLS.buildCost;
    if (buildWalls && slot >= 0 && s.wood >= cost + 2) {
      const pos = G.wallPosition(slot), spot = { x: G.fire.x + Math.cos(pos.angle) * 150, y: G.fire.y + Math.sin(pos.angle) * 150 };
      if (G.dist(s.p, spot) < 10) { G.build(s); return {}; }
      return go(s, dt, spot);
    }
    if (s.time < 10 || !chop) return G.dist(s.p, home) > 8 ? go(s, dt, home) : {};
    const loot = s.loot.sort((a, b) => G.dist(a, s.p) - G.dist(b, s.p))[0];
    if (loot) return go(s, dt, loot);
    if (s.wood > 30 && openChests) {
      const chest = s.chests.filter((o) => !o.open && !ignored.has(o)).sort((a, b) => G.dist(a, s.p) - G.dist(b, s.p))[0];
      if (chest && G.dist(chest, s.p) < s.time * 70) {
        if (G.dist(chest, s.p) < C.CHEST.reach - 5) { G.openChest(s); return {}; }
        return go(s, dt, chest);
      }
      return G.dist(s.p, home) > 8 ? go(s, dt, home) : {};
    }
    if (!target || !s.trees.includes(target)) {
      target = s.trees.filter((t) => !ignored.has(t)).sort((a, b) => G.dist(a, s.p) - G.dist(b, s.p))[0];
    }
    if (!target) return go(s, dt, home);
    if (G.dist(target, s.p) < C.TREE.reach - 5) { G.chop(s); return {}; }
    return go(s, dt, target);
  };
}

export function play(seed, bot, { dt = 1 / 30, maxSeconds = 3600 } = {}) {
  const s = G.createGame(seed);
  for (let t = 0; t < maxSeconds; t += dt) {
    if (s.status === 'upgrade') G.applyUpgrade(s, s.upgradeChoices[0]);
    if (s.status !== 'playing') break;
    G.update(s, dt, bot(s, dt) || {});
  }
  return s;
}
