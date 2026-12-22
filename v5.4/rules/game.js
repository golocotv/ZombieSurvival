// Game rules and state. No DOM or canvas code here, so it runs in Node for tests.
import { createRng } from './rng.js';
import * as C from './config.js';

const { center } = C.MAP;
export const fire = { x: center, y: center };
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function createGame(seed = (Math.random() * 2 ** 32) >>> 0) {
  const rng = createRng(seed);
  const s = {
    seed, rng,
    p: { x: center + 70, y: center, facing: 0, walk: 0 },
    trees: [], rocks: [], chests: [],
    walls: new Array(C.WALLS.slots).fill(null),
    zombies: [], loot: [], shots: [],
    wood: C.TREE.startWood, ammo: 0, food: 0,
    fuel: C.FIRE.maxFuel, fireHp: C.FIRE.hp,
    hp: C.PLAYER.maxHp, maxHp: C.PLAYER.maxHp,
    inventory: ['Axe'], weapon: 'Axe',
    mods: { damage: 1, speed: 1, wallBonus: 1, harvest: C.TREE.harvest },
    night: 1, phase: 'day', time: C.FIRST_DAY_SECONDS,
    queue: [], spawnTimer: 0, nightWeaponTaken: false, cooldown: 0, chopCooldown: 0,
    notice: '', noticeTime: 0,
    status: 'playing', // playing | upgrade | won | lost
    endReason: '', upgradeChoices: [],
  };
  for (let i = 0; i < C.MAP.chests; i++) {
    const a = i * 2.4, d = 220 + rng() * 650;
    s.chests.push({ x: center + Math.cos(a) * d, y: center + Math.sin(a) * d, open: false });
  }
  for (let i = 0; i < C.MAP.trees; i++) {
    const o = { x: 40 + rng() * (C.MAP.size - 80), y: 40 + rng() * (C.MAP.size - 80), hp: C.TREE.hp, r: 16 + rng() * 15 };
    if (dist(o, fire) > 155) s.trees.push(o);
  }
  for (let i = 0; i < C.MAP.rocks; i++) {
    const o = { x: rng() * C.MAP.size, y: rng() * C.MAP.size, r: 12 + rng() * 12 };
    if (dist(o, fire) > 160) s.rocks.push(o);
  }
  return s;
}

function say(s, text) { s.notice = text; s.noticeTime = 2; }
const playing = (s) => s.status === 'playing';

// ---- Walls ----
export function wallSlotAt(x, y) {
  const a = Math.atan2(y - center, x - center);
  const n = C.WALLS.slots;
  return ((Math.round(a / ((2 * Math.PI) / n)) % n) + n) % n;
}
export function wallPosition(slot) {
  const a = slot * ((2 * Math.PI) / C.WALLS.slots);
  return { x: center + C.WALLS.radius * Math.cos(a), y: center + C.WALLS.radius * Math.sin(a), angle: a };
}
// The wall that occupies the point (x, y), if any. A built slot blocks its whole arc.
export function wallAt(s, x, y) {
  const d = Math.hypot(x - center, y - center);
  if (Math.abs(d - C.WALLS.radius) > C.WALLS.thickness) return null;
  const slot = wallSlotAt(x, y);
  return s.walls[slot] ? { slot, wall: s.walls[slot] } : null;
}

// ---- Player actions ----
export function chop(s) {
  if (!playing(s) || s.phase !== 'day' || s.chopCooldown > 0) return false;
  const t = s.trees.find((t) => dist(t, s.p) < C.TREE.reach);
  if (!t) { say(s, 'Move closer to a tree'); return false; }
  s.chopCooldown = C.TREE.chopCooldown;
  t.hp--;
  s.wood += s.mods.harvest;
  if (t.hp <= 0) s.trees.splice(s.trees.indexOf(t), 1);
  say(s, '+' + s.mods.harvest + ' wood');
  return true;
}

export function addFuel(s) {
  if (!playing(s)) return false;
  if (dist(s.p, fire) > C.FIRE.reach) { say(s, 'Move closer to the fire'); return false; }
  if (s.wood < 1) { say(s, 'Need wood'); return false; }
  if (s.fuel >= C.FIRE.maxFuel) { say(s, 'Fire is full'); return false; }
  s.wood--;
  s.fuel = Math.min(C.FIRE.maxFuel, s.fuel + C.FIRE.fuelPerWood);
  say(s, 'Fire fueled');
  return true;
}

export function build(s) {
  if (!playing(s) || s.phase !== 'day') return false;
  const d = dist(s.p, fire);
  if (d > C.WALLS.maxBuildDistance || d < C.WALLS.minBuildDistance) { say(s, 'Build around the campfire'); return false; }
  const slot = wallSlotAt(s.p.x, s.p.y), w = s.walls[slot];
  const maxHp = C.WALLS.hp;
  if (w && w.hp >= maxHp) { say(s, 'Wall already strong'); return false; }
  const cost = w ? C.WALLS.repairCost : C.WALLS.buildCost;
  if (s.wood < cost) { say(s, 'Need ' + cost + ' wood'); return false; }
  s.wood -= cost;
  if (w) w.hp = maxHp; else s.walls[slot] = { hp: maxHp };
  say(s, w ? 'Wall repaired' : 'Wall ready');
  return true;
}

export function pickup(s) {
  if (!playing(s) || s.phase !== 'night' || s.nightWeaponTaken) return false;
  if (dist(s.p, fire) > C.FIRE.reach) { say(s, 'Weapon is near the fire'); return false; }
  s.nightWeaponTaken = true;
  if (!s.inventory.includes('Pistol')) s.inventory.push('Pistol');
  s.weapon = 'Pistol';
  s.ammo += C.NIGHT_WEAPON_AMMO(s.night);
  say(s, 'Pistol collected');
  return true;
}

function hit(s, z, power) {
  if (z.hp <= 0) return;
  z.hp -= power;
  if (z.hp <= 0) {
    const r = s.rng();
    s.loot.push({ x: z.x, y: z.y, ammo: r < C.LOOT.ammoChance, weapon: s.rng() < C.LOOT.weaponChance });
  }
}

export function shoot(s, x, y) {
  if (!playing(s) || s.phase !== 'night' || s.cooldown > 0) return false;
  const [cost, pellets, power, delay, range] = C.WEAPONS[s.weapon];
  const a = Math.atan2(y - s.p.y, x - s.p.x);
  s.p.facing = a;
  if (cost && s.ammo < 1) { say(s, 'Out of ammo, switch weapon'); return false; }
  s.ammo -= cost;
  s.cooldown = delay;
  const dmg = power * s.mods.damage;
  if (!cost) {
    const z = s.zombies.find((z) => {
      if (z.hp <= 0 || dist(z, s.p) >= range + z.radius) return false;
      const za = Math.atan2(z.y - s.p.y, z.x - s.p.x);
      return Math.abs(Math.atan2(Math.sin(za - a), Math.cos(za - a))) < 1.1;
    });
    if (z) hit(s, z, dmg);
    return true;
  }
  for (let i = 0; i < pellets; i++) {
    const q = a + (i - (pellets - 1) / 2) * 0.14;
    s.shots.push({ x: s.p.x, y: s.p.y, vx: Math.cos(q) * C.SHOT_SPEED, vy: Math.sin(q) * C.SHOT_SPEED, life: range / C.SHOT_SPEED, power: dmg });
  }
  return true;
}

function giveRandomWeapon(s) {
  const options = C.DROPPABLE_WEAPONS.filter((w) => !s.inventory.includes(w));
  if (!options.length) return null;
  const w = options[Math.floor(s.rng() * options.length)];
  s.inventory.push(w);
  s.weapon = w;
  return w;
}

export function openChest(s) {
  if (!playing(s)) return false;
  const o = s.chests.find((o) => !o.open && dist(o, s.p) < C.CHEST.reach);
  if (!o) { say(s, 'Find a nearby chest'); return false; }
  o.open = true;
  const w = s.rng() < C.CHEST.weaponChance ? giveRandomWeapon(s) : null;
  if (w) { s.ammo += C.CHEST.weaponAmmo; say(s, 'Found ' + w); }
  else {
    const sup = C.CHEST.supplies;
    s.wood += sup.wood; s.ammo += sup.ammo; s.food += sup.food;
    say(s, 'Supplies found');
  }
  return true;
}

export function cycleWeapon(s) {
  if (!playing(s)) return;
  s.weapon = s.inventory[(s.inventory.indexOf(s.weapon) + 1) % s.inventory.length];
  say(s, s.weapon);
}

export function heal(s) {
  if (!playing(s) || !s.food || s.hp >= s.maxHp) return false;
  s.food--;
  s.hp = Math.min(s.maxHp, s.hp + C.PLAYER.healPerFood);
  say(s, 'Healed');
  return true;
}

export function applyUpgrade(s, name) {
  if (s.status !== 'upgrade' || !s.upgradeChoices.includes(name)) return false;
  if (name === 'Faster movement') s.mods.speed *= 1.12;
  else if (name === 'More damage') s.mods.damage *= 1.2;
  else if (name === 'Stronger walls') s.mods.wallBonus *= 1.25;
  else if (name === 'More health') { s.maxHp += 20; s.hp = s.maxHp; }
  else if (name === 'More wood') s.mods.harvest++;
  s.upgradeChoices = [];
  s.status = 'playing';
  say(s, 'Day ' + s.night + ', prepare!');
  return true;
}

function finish(s, won, reason) { s.status = won ? 'won' : 'lost'; s.endReason = reason; }

// ---- Simulation step ----
// input: { dx, dy } movement in -1..1
export function update(s, dt, input = {}) {
  if (!playing(s)) return;
  s.cooldown = Math.max(0, s.cooldown - dt);
  s.chopCooldown = Math.max(0, s.chopCooldown - dt);
  s.noticeTime -= dt;
  movePlayer(s, dt, input.dx || 0, input.dy || 0);

  s.fuel -= dt * (s.phase === 'day' ? C.FIRE.drainDay : C.FIRE.drainNight);
  if (s.fuel <= 0) return finish(s, false, 'fuel');
  s.time -= dt;

  if (s.phase === 'day' && s.time <= 0) startNight(s);
  if (s.phase === 'night') {
    spawnZombies(s, dt);
    moveZombies(s, dt);
    if (s.fireHp <= 0) return finish(s, false, 'fire');
    if (s.hp <= 0) return finish(s, false, 'player');
    moveShots(s, dt);
    if (!s.queue.length && !s.zombies.length) return endNight(s);
  }
  collectLoot(s);
}

function blocked(s, x, y) {
  const hitTest = (o) => (o.x - x) ** 2 + (o.y - y) ** 2 < (o.r + C.PLAYER.radius) ** 2;
  return s.trees.some(hitTest) || s.rocks.some(hitTest);
}

function movePlayer(s, dt, dx, dy) {
  const m = Math.hypot(dx, dy);
  if (m <= 0.08) return;
  s.p.facing = Math.atan2(dy, dx);
  s.p.walk += dt * 11;
  const l = Math.max(1, m), step = C.PLAYER.speed * s.mods.speed * dt;
  const clamp = (v) => Math.max(15, Math.min(C.MAP.size - 15, v));
  const nx = clamp(s.p.x + (dx / l) * step), ny = clamp(s.p.y + (dy / l) * step);
  if (!blocked(s, nx, s.p.y)) s.p.x = nx;
  if (!blocked(s, s.p.x, ny)) s.p.y = ny;
}

function startNight(s) {
  s.phase = 'night';
  s.time = 0;
  s.queue = C.waveFor(s.night, s.rng);
  s.spawnTimer = 0;
  s.nightWeaponTaken = false;
  say(s, 'Night ' + s.night + ', collect the pistol!');
}

function spawnZombies(s, dt) {
  s.spawnTimer -= dt;
  if (!s.queue.length || s.spawnTimer > 0) return;
  // Zombies arrive in small packs from one direction, so later nights can overwhelm one gunner.
  const a = s.rng() * Math.PI * 2, pack = Math.min(s.queue.length, C.packSize(s.night));
  for (let i = 0; i < pack; i++) {
    const type = s.queue.shift(), T = C.ZOMBIES[type], aa = a + (i - (pack - 1) / 2) * 0.12;
    s.zombies.push({
      type, x: center + Math.cos(aa) * C.ZOMBIE_SPAWN_RADIUS, y: center + Math.sin(aa) * C.ZOMBIE_SPAWN_RADIUS,
      hp: T.hp(s.night), maxHp: T.hp(s.night), radius: T.radius, attacking: false,
    });
  }
  s.spawnTimer = C.spawnInterval(s.night) * pack;
}

function moveZombies(s, dt) {
  for (const z of s.zombies) {
    if (z.hp <= 0) continue;
    const T = C.ZOMBIES[z.type];
    z.attacking = false;
    const dPlayer = dist(z, s.p);
    if (dPlayer < C.ZOMBIE_ATTACK_RANGE + z.radius - 14) { s.hp -= T.player * dt; z.attacking = true; continue; }
    const dFire = dist(z, fire);
    if (dFire < C.FIRE_ATTACK_RANGE) { s.fireHp -= T.fire * dt; z.attacking = true; continue; }
    const target = dPlayer < C.ZOMBIE_AGGRO_RADIUS ? s.p : fire;
    const d = dist(z, target);
    const nx = z.x + ((target.x - z.x) / d) * T.speed * dt, ny = z.y + ((target.y - z.y) / d) * T.speed * dt;
    const w = wallAt(s, nx, ny);
    if (w) {
      w.wall.hp -= (T.wall * dt) / s.mods.wallBonus;
      z.attacking = true;
      if (w.wall.hp <= 0) s.walls[w.slot] = null;
      continue;
    }
    z.x = nx; z.y = ny;
  }
}

function moveShots(s, dt) {
  for (const b of s.shots) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    const z = s.zombies.find((z) => z.hp > 0 && dist(z, b) < z.radius + 5);
    if (z) { hit(s, z, b.power); b.life = 0; }
  }
  s.shots = s.shots.filter((b) => b.life > 0);
  s.zombies = s.zombies.filter((z) => z.hp > 0);
}

function endNight(s) {
  if (s.night >= C.NIGHTS) return finish(s, true, 'survived');
  s.night++;
  s.phase = 'day';
  s.time = C.DAY_SECONDS;
  s.shots = [];
  s.fuel = Math.min(C.FIRE.maxFuel, s.fuel + C.FIRE.nightSurvivedBonus);
  const opts = C.UPGRADES.slice();
  for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(s.rng() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
  s.upgradeChoices = opts.slice(0, 3);
  s.status = 'upgrade';
}

function collectLoot(s) {
  s.loot = s.loot.filter((o) => {
    if (dist(o, s.p) >= 28) return true;
    s.food++;
    const parts = ['Meat'];
    if (o.ammo) { s.ammo += C.LOOT.ammoAmount; parts.push('+' + C.LOOT.ammoAmount + ' ammo'); }
    if (o.weapon) { const w = giveRandomWeapon(s); if (w) parts.push(w); else { s.ammo += C.LOOT.ammoAmount; } }
    say(s, parts.join(', '));
    return false;
  });
}
