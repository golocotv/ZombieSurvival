import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game.js';
import * as C from '../js/config.js';

test('same seed builds the same forest', () => {
  const a = G.createGame(42), b = G.createGame(42), c = G.createGame(43);
  assert.deepEqual(a.trees, b.trees);
  assert.deepEqual(a.chests, b.chests);
  assert.notDeepEqual(a.trees, c.trees);
});

test('every angle on the wall ring belongs to a slot, and a built slot blocks its whole arc', () => {
  const s = G.createGame(1);
  s.walls = s.walls.map(() => ({ hp: C.WALLS.hp }));
  for (let deg = 0; deg < 360; deg += 0.25) {
    const a = (deg * Math.PI) / 180;
    const x = G.fire.x + Math.cos(a) * C.WALLS.radius, y = G.fire.y + Math.sin(a) * C.WALLS.radius;
    assert.ok(G.wallAt(s, x, y), `gap at ${deg} degrees`);
  }
});

test('a complete wall ring stops every zombie (v3.0 let about 14% through)', () => {
  const s = G.createGame(5);
  s.walls = s.walls.map(() => ({ hp: 1e9 }));
  s.p.x = G.fire.x; s.p.y = G.fire.y + 2000; // keep the player out of the way
  s.phase = 'night'; s.time = 0;
  s.queue = Array.from({ length: 400 }, (_, i) => ['normal', 'fast', 'tank', 'boss'][i % 4]);
  for (let t = 0; t < 400 && s.status === 'playing'; t += 1 / 30) {
    s.spawnTimer = 0; // spawn as fast as possible
    G.update(s, 1 / 30, {});
    if (!s.queue.length) break;
  }
  for (let t = 0; t < 30; t += 1 / 30) G.update(s, 1 / 30, {});
  assert.ok(s.zombies.length > 300, 'zombies should be stuck at the walls');
  assert.ok(s.zombies.every((z) => z.attacking), 'every zombie should be attacking a wall');
  assert.equal(s.fireHp, C.FIRE.hp);
  for (const z of s.zombies) assert.ok(G.dist(z, G.fire) > C.WALLS.radius - C.WALLS.thickness, 'zombie inside the ring');
});

test('a wall slot is chosen from where the player stands and repair costs less than building', () => {
  const s = G.createGame(1);
  s.wood = 20;
  s.p.x = G.fire.x + 150; s.p.y = G.fire.y;
  assert.ok(G.build(s));
  assert.equal(s.wood, 20 - C.WALLS.buildCost);
  assert.ok(s.walls[0]);
  assert.equal(G.build(s), false, 'full wall cannot be rebuilt');
  s.walls[0].hp = 10;
  assert.ok(G.build(s));
  assert.equal(s.wood, 20 - C.WALLS.buildCost - C.WALLS.repairCost);
});

test('every defeated zombie drops meat', () => {
  const s = G.createGame(9);
  s.phase = 'night'; s.weapon = 'Pistol'; s.inventory.push('Pistol'); s.ammo = 999; s.mods.damage = 100;
  s.p.x = G.fire.x; s.p.y = G.fire.y + 60;
  s.queue = ['normal', 'fast', 'tank', 'normal'];
  let kills = 0;
  for (let t = 0; t < 60 && (s.queue.length || s.zombies.length); t += 1 / 30) {
    const before = s.zombies.length + s.queue.length;
    const z = s.zombies[0];
    if (z) G.shoot(s, z.x, z.y);
    s.p.y = G.fire.y + 2000; // stay away from the loot so it stays on the ground
    G.update(s, 1 / 30, {});
    s.p.x = G.fire.x; s.p.y = G.fire.y + 60;
    kills += before - (s.zombies.length + s.queue.length);
  }
  assert.equal(kills, 4);
  assert.equal(s.loot.length, 4);
});

test('waves grow, Tanks join from night 3 and a Boss comes on nights 5 and 10', () => {
  const rng = () => 0.5;
  assert.ok(!C.waveFor(1, rng).some((t) => t !== 'normal'));
  assert.ok(C.waveFor(3, rng).includes('tank'));
  assert.ok(C.waveFor(5, rng).includes('boss'));
  assert.ok(C.waveFor(10, rng).includes('boss'));
  assert.ok(!C.waveFor(6, rng).includes('boss'));
  for (let n = 2; n <= C.NIGHTS; n++) assert.ok(C.waveFor(n, rng).length > C.waveFor(n - 1, rng).length - (C.BOSS_NIGHTS.includes(n - 1) ? 1 : 0));
});

test('the fire goes out without wood', () => {
  const s = G.createGame(3);
  s.p.x = G.fire.x; s.p.y = G.fire.y + 2000;
  for (let t = 0; t < 400 && s.status === 'playing'; t += 1 / 30) G.update(s, 1 / 30, {});
  assert.equal(s.status, 'lost');
});

test('choosing an upgrade resumes the next day', () => {
  const s = G.createGame(2);
  s.phase = 'night'; s.queue = []; s.zombies = [];
  G.update(s, 1 / 30, {});
  assert.equal(s.status, 'upgrade');
  assert.equal(s.night, 2);
  assert.equal(s.upgradeChoices.length, 3);
  assert.ok(G.applyUpgrade(s, s.upgradeChoices[0]));
  assert.equal(s.status, 'playing');
  assert.equal(s.phase, 'day');
});
