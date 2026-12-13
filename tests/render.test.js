// Smoke test for the drawing code, run in Node with a fake canvas.
// It draws many game situations and fails on errors a browser would throw or silently ignore:
// invalid colours, negative radii and non-finite coordinates. It cannot judge how things look.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game.js';
import * as C from '../js/config.js';

const COLOR = /^(#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|rgba?\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+\s*(,\s*[\d.]+\s*)?\))$/i;
const problems = [];
let calls = 0;

function checkColor(c, where) { if (typeof c === 'string' && !COLOR.test(c)) problems.push(where + ': bad colour ' + c); }
function checkNums(name, args) { if (args.some((a) => typeof a === 'number' && !Number.isFinite(a))) problems.push(name + ': non-finite argument ' + args.join(',')); }

function fakeContext() {
  const gradient = () => ({ addColorStop(o, c) { if (!(o >= 0 && o <= 1)) problems.push('colour stop offset ' + o); checkColor(c, 'gradient'); } });
  const special = {
    createRadialGradient(...a) { checkNums('createRadialGradient', a); if (a[2] < 0 || a[5] < 0) problems.push('negative gradient radius'); return gradient(); },
    createLinearGradient(...a) { checkNums('createLinearGradient', a); return gradient(); },
    createPattern() { return { pattern: true }; },
    arc(...a) { checkNums('arc', a); if (a[2] < 0) problems.push('negative arc radius ' + a[2]); },
    ellipse(...a) { checkNums('ellipse', a); if (a[2] < 0 || a[3] < 0) problems.push('negative ellipse radius'); },
  };
  const state = {};
  return new Proxy(state, {
    get(t, k) {
      if (k in special) return (...a) => { calls++; return special[k](...a); };
      if (k in t) return t[k];
      if (k === 'roundRect') return (...a) => { calls++; checkNums(k, a); };
      return (...a) => { calls++; checkNums(String(k), a); };
    },
    set(t, k, v) {
      if (k === 'fillStyle' || k === 'strokeStyle') checkColor(v, k);
      if (k === 'globalAlpha' && !(v >= 0 && v <= 1)) problems.push('globalAlpha ' + v);
      if (k === 'lineWidth' && !(v > 0)) problems.push('lineWidth ' + v);
      t[k] = v;
      return true;
    },
  });
}

function fakeElement() {
  return {
    className: '', textContent: '', style: {}, children: [],
    appendChild(c) { this.children.push(c); return c; },
    replaceChildren(...c) { this.children = c; },
    classList: { toggle() {} },
  };
}

globalThis.window = { devicePixelRatio: 2, innerWidth: 1024, innerHeight: 768 };
globalThis.document = {
  createElement(tag) {
    if (tag !== 'canvas') return fakeElement();
    const ctx = fakeContext();
    return { width: 0, height: 0, getContext: () => ctx };
  },
};
const { createRenderer } = await import('../js/render.js');

function renderer() {
  const canvas = document.createElement('canvas');
  const r = createRenderer(canvas, fakeElement());
  r.resize();
  return r;
}

function nightScene(seed) {
  const s = G.createGame(seed);
  s.phase = 'night'; s.night = 10; s.time = 0;
  s.walls = s.walls.map((_, i) => (i % 3 === 2 ? null : { hp: C.WALLS.hp * (i + 1) / 8 }));
  const types = ['normal', 'fast', 'tank', 'boss'];
  for (let i = 0; i < 24; i++) {
    const type = types[i % 4], T = C.ZOMBIES[type], a = i * 0.6, d = 60 + i * 12;
    s.zombies.push({ type, x: s.p.x + Math.cos(a) * d, y: s.p.y + Math.sin(a) * d, hp: T.hp(10), maxHp: T.hp(10), radius: T.radius, attacking: i % 2 === 0 });
  }
  for (let i = 0; i < 6; i++) s.shots.push({ x: s.p.x + i * 30, y: s.p.y, vx: 650, vy: 0, life: 1, power: 2 });
  s.loot.push({ x: s.p.x + 40, y: s.p.y + 40, ammo: true, weapon: true }, { x: s.p.x - 40, y: s.p.y, ammo: false, weapon: false });
  s.chests[0].x = s.p.x + 80; s.chests[0].y = s.p.y - 60; s.chests[0].open = true;
  s.chests[1].x = s.p.x - 80; s.chests[1].y = s.p.y - 60;
  return s;
}

test('draws day, dusk, night, every zombie type and every weapon without canvas errors', () => {
  const r = renderer();
  const s = nightScene(3);
  for (const weapon of Object.keys(C.WEAPONS)) { s.weapon = weapon; r.draw(s); }

  s.zombies[0].hp -= 1; r.draw(s); // hit flash
  s.zombies[1].hp = 0; s.zombies.splice(1, 1); r.draw(s); // death dust
  s.weapon = 'Axe'; s.cooldown = 0.45; r.draw(s); // melee swing
  s.hp = 10; r.draw(s); // hurt and low-health warning
  s.fuel = 0; s.fireHp = 5; r.draw(s); // fire out
  s.fuel = 3; r.draw(s); // nearly out, smoking

  const day = G.createGame(4);
  r.draw(day);
  day.time = 5; r.draw(day); // dusk
  day.p.x = 20; day.p.y = 20; r.draw(day); // map corner
  day.p.x = C.MAP.size - 20; day.p.y = C.MAP.size - 20; r.draw(day);
  day.trees[0].hp = 1; r.draw(day); // chopped tree

  assert.deepEqual(problems, []);
});

test('a crowded night frame stays within a drawing budget suitable for iPad', () => {
  const r = renderer();
  const s = nightScene(5);
  r.draw(s); // first frame also paints the cached sprites
  calls = 0;
  r.draw(s);
  const busy = calls;
  // 24 zombies, 6 bullets, walls, scenery and the light layer. The 4.0 renderer used about
  // 2,800 calls for this frame. Scenery now comes from cached sprites; most of the cost is zombies.
  assert.ok(busy < 6000, 'canvas calls per frame: ' + busy);
  console.log('canvas calls in a crowded night frame:', busy);
  assert.deepEqual(problems, []);
});

test('drawing never changes the game state', () => {
  const r = renderer();
  const s = nightScene(7);
  const { rng, ...rest } = s;
  const before = JSON.stringify(rest);
  for (let i = 0; i < 5; i++) r.draw(s);
  const { rng: _, ...after } = s;
  assert.equal(JSON.stringify(after), before);
});
