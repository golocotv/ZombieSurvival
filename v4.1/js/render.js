// Canvas drawing. Reads game state, never changes it.
// All art is drawn in code (no image files). Scenery is painted once into small cached
// sprites and copied each frame, so the per-frame cost stays low on iPad-class devices.
import * as C from './config.js';
import { fire, wallPosition } from './game.js';
import { createHud } from './hud.js';

const { center, size } = C.MAP;
const TAU = Math.PI * 2;
const NIGHT_DARKNESS = 0.8; // how dark the forest is away from any light (1 = black)
const DUSK_SECONDS = 12; // the last seconds of each day fade toward night
const LIGHT_SCALE = 0.5; // the light map is smooth, so it is drawn at half resolution

// Stable 0..1 noise from two integers, so scenery looks the same every frame.
export function hash(x, y) {
  let h = Math.imul((x | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((y | 0) + 0x632be5ab, 0xc2b2ae35);
  h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
function seq(seed) { let i = 0; return () => hash(seed, i++); }
const hex2 = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');

const ZOMBIE_LOOK = {
  normal: { cloth: '#5c6a4a', rag: '#46503a', skin: '#a9b88e', skinDark: '#6f7d5c', eyes: '#ffb15a', hair: '#2b2a22' },
  fast: { cloth: '#857a4e', rag: '#62593a', skin: '#c9c79c', skinDark: '#8a8962', eyes: '#ffe35a', hair: '#3a3324' },
  tank: { cloth: '#343e4a', rag: '#262e37', skin: '#7f8b74', skinDark: '#56614c', eyes: '#ff7a3a', hair: '#1f2420' },
  boss: { cloth: '#4e1d1f', rag: '#331214', skin: '#7a8270', skinDark: '#4c5345', eyes: '#ff2a1a', hair: '#141414' },
};
const EYES = { normal: [2.6, -11.5], fast: [2.2, -14], tank: [2.2, -10], boss: [2.8, -13] };
// Normal and Fast zombies are drawn a little larger than their hit circle so they read clearly.
const LOOK_SCALE = { normal: 1.2, fast: 1.2, tank: 1.05, boss: 1 };
const TREE_LOOK = 1.25; // canopies overhang the trunk that blocks movement

export function createRenderer(canvas, hudEl) {
  const ctx = canvas.getContext('2d');
  const hud = createHud(hudEl);
  let W = 0, H = 0, dpr = 0;
  let sprites = new Map(), groundPattern = null;
  let light = null, lctx = null;

  // Render-only memory: shows hits, deaths and swings without touching game state.
  let lastHp = new WeakMap(), hitAt = new WeakMap(), treeHitAt = new WeakMap(), lastTreeHp = new WeakMap();
  let lastGame = null, lastZombies = new Set(), effects = [], lastPlayerHp = null, hurtAt = -1e9;
  let lastCooldown = 0, swingAt = -1e9, swingAngle = 0;

  function resize() {
    // Draw at the screen's real pixel density so it stays sharp on iPad and Retina screens.
    const newDpr = Math.min(window.devicePixelRatio || 1, 2);
    if (newDpr !== dpr) sprites = new Map();
    dpr = newDpr;
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    light = makeCanvas(Math.ceil(W * LIGHT_SCALE), Math.ceil(H * LIGHT_SCALE));
    lctx = light.getContext('2d');
  }

  function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; }

  // A cached sprite of w x h CSS pixels, painted at device resolution.
  function sprite(key, w, h, paint) {
    let s = sprites.get(key);
    if (!s) {
      s = makeCanvas(Math.ceil(w * dpr), Math.ceil(h * dpr));
      const g = s.getContext('2d');
      g.scale(dpr, dpr);
      paint(g);
      s.w = w; s.h = h;
      sprites.set(key, s);
    }
    return s;
  }
  function blit(s, x, y) { ctx.drawImage(s, x - s.w / 2, y - s.h / 2, s.w, s.h); }

  // ---- small drawing helpers ----
  function circle(g, x, y, r, color) { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  function ellipse(g, x, y, rx, ry, color, rot = 0) { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill(); }
  function blob(g, x, y, r, points, rough, rnd) {
    // Closed irregular outline, used for rocks and ragged cloth.
    g.beginPath();
    for (let i = 0; i < points; i++) {
      const a = (i / points) * TAU, rr = r * (1 - rough + rough * 2 * rnd());
      if (i === 0) g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    g.closePath();
  }
  function glow(g, x, y, r, inner, outer) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, inner); gr.addColorStop(1, outer);
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function line(g, x1, y1, x2, y2, w, col) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }

  // ---- ground ----
  function ground() {
    if (groundPattern) return groundPattern;
    const T = 256, tile = makeCanvas(T, T), g = tile.getContext('2d'), rnd = seq(7);
    g.fillStyle = '#34492f'; g.fillRect(0, 0, T, T);
    // Shapes near an edge are drawn again on the far side, so the tile repeats without seams.
    const wrap = (fn) => { for (const dx of [-T, 0, T]) for (const dy of [-T, 0, T]) { g.save(); g.translate(dx, dy); fn(); g.restore(); } };
    for (let i = 0; i < 26; i++) { const x = rnd() * T, y = rnd() * T, rx = 18 + rnd() * 30, ry = 10 + rnd() * 22, c = rnd() < 0.5 ? '#3b5333' : '#2f432b', r = rnd() * 3; wrap(() => ellipse(g, x, y, rx, ry, c, r)); }
    for (let i = 0; i < 520; i++) circle(g, rnd() * T, rnd() * T, 0.6 + rnd() * 1.3, rnd() < 0.5 ? '#4c633e' : '#243522');
    g.lineCap = 'round';
    for (let i = 0; i < 160; i++) { const x = 3 + rnd() * (T - 6), y = 8 + rnd() * (T - 8); line(g, x, y, x + (rnd() - 0.5) * 5, y - 3 - rnd() * 4, 1, rnd() < 0.6 ? '#557047' : '#6b7f4a'); }
    for (let i = 0; i < 30; i++) ellipse(g, 3 + rnd() * (T - 6), 3 + rnd() * (T - 6), 2.2, 1.3, rnd() < 0.5 ? '#7a5d33' : '#8a6e3a', rnd() * 3);
    groundPattern = ctx.createPattern(tile, 'repeat');
    return groundPattern;
  }

  function decor(kind) {
    if (kind === 0) return sprite('fern', 34, 34, (g) => {
      for (let i = 0; i < 7; i++) { g.save(); g.translate(17, 17); g.rotate((i / 7) * TAU); ellipse(g, 0, -8, 3.2, 9, i % 2 ? '#2d5230' : '#3b6538'); g.restore(); }
    });
    if (kind === 1) return sprite('flowers', 26, 26, (g) => {
      const rnd = seq(3);
      for (let i = 0; i < 6; i++) circle(g, 5 + rnd() * 16, 5 + rnd() * 16, 1.8, ['#d8d2a0', '#c9a6d8', '#e8e0d0'][i % 3]);
    });
    return sprite('pebbles', 24, 18, (g) => {
      const rnd = seq(11);
      for (let i = 0; i < 5; i++) { const x = 4 + rnd() * 16, y = 4 + rnd() * 10, r = 1.5 + rnd() * 2; circle(g, x + 0.8, y + 0.8, r, '#1e2a20aa'); circle(g, x, y, r, '#8a8b80'); }
    });
  }

  // ---- trees and rocks ----
  function treeSprite(r, variant) {
    const rb = Math.round(r / 3) * 3, S = Math.ceil(2 * rb + 16);
    return sprite('tree' + variant + ':' + rb, S, S, (g) => {
      const c = S / 2, rnd = seq(variant * 97 + rb);
      if (variant >= 2) {
        // Pine seen from above: layered star shapes, lighter toward the top.
        const pal = variant === 2 ? ['#12291c', '#1a3a26', '#25502f', '#346a3a'] : ['#142a22', '#1d3b31', '#2a5243', '#3d6b55'];
        for (let layer = 0; layer < 4; layer++) {
          const lr = rb * (1.05 - layer * 0.24), pts = 11 + layer * 2, off = layer * 1.2;
          g.fillStyle = pal[layer]; g.beginPath();
          for (let i = 0; i < pts * 2; i++) {
            const a = (i / (pts * 2)) * TAU + layer * 0.4, rr = i % 2 ? lr * 0.62 : lr * (0.92 + rnd() * 0.12);
            const x = c - off + Math.cos(a) * rr, y = c - off + Math.sin(a) * rr;
            if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
          }
          g.closePath(); g.fill();
        }
        circle(g, c - 4, c - 4, 2.2, '#4f7c4a');
        return;
      }
      // Broadleaf tree: clusters of leafy lobes, lit from the top left.
      const pal = variant === 0 ? ['#16301f', '#22462b', '#2f5d36', '#4a7c45'] : ['#22301a', '#334726', '#475f30', '#6a7f3f'];
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + rnd() * 0.5, d = rb * 0.48; circle(g, c + Math.cos(a) * d, c + Math.sin(a) * d, rb * (0.5 + rnd() * 0.12), pal[0]); }
      circle(g, c, c, rb * 0.75, pal[0]);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + rnd(), d = rb * 0.36; circle(g, c - 2 + Math.cos(a) * d, c - 2 + Math.sin(a) * d, rb * (0.38 + rnd() * 0.1), pal[1]); }
      for (let i = 0; i < 4; i++) { const a = Math.PI * 1.05 + i * 0.45 + rnd() * 0.3, d = rb * 0.3; circle(g, c - 4 + Math.cos(a) * d, c - 4 + Math.sin(a) * d, rb * (0.24 + rnd() * 0.08), pal[2]); }
      for (let i = 0; i < 18; i++) { const a = rnd() * TAU, d = rnd() * rb * 0.8; circle(g, c - 3 + Math.cos(a) * d, c - 3 + Math.sin(a) * d, 1.2 + rnd() * 1.6, rnd() < 0.6 ? pal[3] : pal[1]); }
    });
  }

  function rockSprite(r, variant) {
    const rb = Math.round(r / 3) * 3, S = Math.ceil(2 * rb + 12);
    return sprite('rock' + variant + ':' + rb, S, S, (g) => {
      const c = S / 2, rnd = seq(variant * 31 + rb * 7);
      blob(g, c, c, rb, 9, 0.16, rnd);
      const gr = g.createLinearGradient(c - rb, c - rb, c + rb, c + rb);
      gr.addColorStop(0, '#a3a69a'); gr.addColorStop(0.55, '#767a6e'); gr.addColorStop(1, '#4a4e45');
      g.fillStyle = gr; g.fill();
      g.strokeStyle = '#2a2e28'; g.lineWidth = 1.5; g.stroke();
      blob(g, c - rb * 0.22, c - rb * 0.25, rb * 0.5, 7, 0.2, rnd);
      g.fillStyle = '#b9bcb055'; g.fill();
      g.strokeStyle = '#3a3e36'; g.lineWidth = 1; g.beginPath();
      g.moveTo(c + rb * 0.1, c - rb * 0.1); g.lineTo(c + rb * 0.35, c + rb * 0.2); g.lineTo(c + rb * 0.3, c + rb * 0.5); g.stroke();
      if (variant % 2 === 0) for (let i = 0; i < 4; i++) circle(g, c - rb * 0.5 + rnd() * rb * 0.6, c - rb * 0.6 + rnd() * rb * 0.4, 2 + rnd() * 2.5, '#5f7a3fbb');
    });
  }

  // ---- campfire ----
  function campfire(s, now) {
    const fuel = Math.max(0, Math.min(1, s.fuel / C.FIRE.maxFuel)), hp = Math.max(0, s.fireHp / C.FIRE.hp);
    blit(sprite('firepit', 70, 70, (g) => {
      glow(g, 35, 35, 34, '#140c08cc', '#140c0800');
      const rnd = seq(5);
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * TAU, x = 35 + Math.cos(a) * 22, y = 35 + Math.sin(a) * 22, r = 5 + rnd() * 2.2;
        circle(g, x + 1.2, y + 1.6, r, '#0f1410aa');
        const gr = g.createLinearGradient(x - r, y - r, x + r, y + r);
        gr.addColorStop(0, '#b2ada0'); gr.addColorStop(1, '#5a5850');
        g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r, r * 0.85, a, 0, TAU); g.fill();
      }
      circle(g, 35, 35, 16, '#2a1e16');
      for (let i = 0; i < 3; i++) {
        g.save(); g.translate(35, 35); g.rotate(i * 1.05 + 0.3);
        g.fillStyle = '#5a3a22'; g.fillRect(-15, -3.2, 30, 6.4);
        g.fillStyle = '#2b1a10'; g.fillRect(-15, -3.2, 30, 2);
        circle(g, -15, 0, 3.2, '#8a6a48'); circle(g, 15, 0, 3.2, '#8a6a48'); circle(g, 15, 0, 1.6, '#5a3a22');
        g.restore();
      }
    }), center, center);

    if (fuel <= 0) return;
    // Flames shrink as the fuel runs low, so the fire itself shows how much is left.
    const scale = 0.55 + 0.45 * fuel;
    ctx.save(); ctx.translate(center, center); ctx.globalCompositeOperation = 'lighter';
    glow(ctx, 0, 0, 30 * scale, '#ff7a2a88', '#ff7a2a00');
    for (const [col, w, h] of [['#ff4a12', 15, 22], ['#ff9a2a', 11, 16], ['#ffe08a', 6, 10]]) {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU + now / 900, f = 0.75 + 0.25 * Math.sin(now / (70 + i * 11) + i * 2);
        const bx = Math.cos(a) * w * 0.35 * scale, by = Math.sin(a) * w * 0.25 * scale;
        const tipX = bx + Math.sin(now / 160 + i) * 3, tipY = by - h * f * scale * 1.4;
        ctx.fillStyle = col + 'cc'; ctx.beginPath();
        ctx.moveTo(bx - w * 0.35 * scale, by);
        ctx.quadraticCurveTo(bx - w * 0.3 * scale, tipY * 0.5, tipX, tipY);
        ctx.quadraticCurveTo(bx + w * 0.3 * scale, tipY * 0.5, bx + w * 0.35 * scale, by);
        ctx.closePath(); ctx.fill();
      }
    }
    for (let i = 0; i < 7; i++) {
      const p = (now / 1600 + i * 0.37) % 1;
      circle(ctx, Math.sin(i * 12.9 + p * 6) * 9 * scale, -6 - p * 55 * scale, 1.4 * (1 - p) + 0.4, '#ffc45a' + hex2((1 - p) * 200 + 30));
    }
    ctx.restore();
    if (hp < 0.6) {
      // Smoke once zombies have damaged the fire.
      for (let i = 0; i < 5; i++) {
        const p = (now / 2600 + i * 0.2) % 1;
        circle(ctx, center + Math.sin(i * 3 + p * 4) * 10 + p * 18, center - 14 - p * 70, 6 + p * 14, '#5a5a5a' + hex2((1 - p) * (0.6 - hp) * 200));
      }
    }
  }

  // ---- walls ----
  function walls(s) {
    const chord = 2 * C.WALLS.radius * Math.sin(Math.PI / C.WALLS.slots), stakes = Math.floor(chord / 8);
    s.walls.forEach((w, i) => {
      if (!w) return;
      const pos = wallPosition(i), shown = Math.min(1, Math.max(0, w.hp) / C.WALLS.hp);
      // Local axes: x runs along the wall, negative y points away from the fire.
      ctx.save(); ctx.translate(pos.x, pos.y); ctx.rotate(pos.angle + Math.PI / 2);
      for (let k = 0; k < stakes; k++) {
        if (shown < 0.35 && hash(i, k) < 0.35) continue; // badly damaged: gaps in the palisade
        const x = -chord / 2 + 4 + (k * (chord - 8)) / (stakes - 1);
        ctx.fillStyle = '#0b120e88'; ctx.fillRect(x - 3, -6, 8, 18); // shadow
        ctx.fillStyle = hash(k, i + 9) < 0.5 ? '#8f6a3e' : '#a47a48';
        ctx.beginPath(); ctx.moveTo(x - 3.6, 10); ctx.lineTo(x - 3.6, -8); ctx.lineTo(x, -14); ctx.lineTo(x + 3.6, -8); ctx.lineTo(x + 3.6, 10); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#5c4027'; ctx.fillRect(x + 1.6, -8, 2, 18);
        circle(ctx, x, 10, 3.4, '#c09a68');
      }
      ctx.fillStyle = '#4a3220'; ctx.fillRect(-chord / 2, -3, chord, 3); ctx.fillRect(-chord / 2, 4, chord, 2.5);
      if (shown < 0.7) {
        ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 1.2; ctx.beginPath();
        for (let k = 0; k < 3; k++) { const x = (hash(i, 50 + k) - 0.5) * chord * 0.8; ctx.moveTo(x, -6); ctx.lineTo(x + 3, 0); ctx.lineTo(x - 1, 7); }
        ctx.stroke();
      }
      if (w.hp < C.WALLS.hp) {
        ctx.fillStyle = '#000a'; ctx.fillRect(-chord / 2 + 6, 15, chord - 12, 3.5);
        ctx.fillStyle = shown < 0.35 ? '#e0533f' : '#83c67c'; ctx.fillRect(-chord / 2 + 6, 15, (chord - 12) * shown, 3.5);
      }
      ctx.restore();
    });
  }

  // ---- props ----
  function chest(o, now) {
    blit(sprite(o.open ? 'chest-open' : 'chest', 34, 30, (g) => {
      ellipse(g, 18, 22, 15, 6, '#0b120e88');
      if (o.open) {
        g.fillStyle = '#6e4e2c'; g.fillRect(5, 3, 24, 8); // lid tipped back
        g.fillStyle = '#3a2716'; g.fillRect(5, 9, 24, 16);
        g.fillStyle = '#120b06'; g.fillRect(8, 12, 18, 10);
        g.fillStyle = '#4a4e52'; g.fillRect(5, 9, 24, 2); g.fillRect(5, 23, 24, 2);
      } else {
        g.fillStyle = '#8a5f30'; g.fillRect(5, 7, 24, 18);
        g.fillStyle = '#a5743c'; g.fillRect(5, 7, 24, 7);
        g.fillStyle = '#6a4522'; for (let x = 11; x < 29; x += 6) g.fillRect(x, 7, 1, 18);
        g.fillStyle = '#3e4246'; g.fillRect(5, 13, 24, 2.2); g.fillRect(8, 7, 2.2, 18); g.fillRect(24, 7, 2.2, 18);
        g.fillStyle = '#e4c77a'; g.fillRect(15.5, 12, 3, 5);
        g.strokeStyle = '#2a1a0e'; g.lineWidth = 1; g.strokeRect(5, 7, 24, 18);
      }
    }), o.x, o.y);
    if (o.open) return;
    // A glint every few seconds helps players spot chests in the undergrowth.
    const p = ((now / 1000 + hash(o.x | 0, o.y | 0) * 4) % 4) / 4;
    if (p < 0.12) {
      const k = 1 - Math.abs(p / 0.06 - 1), x = o.x + 5, y = o.y - 6;
      ctx.globalAlpha = k;
      ctx.strokeStyle = '#fff4c8'; ctx.lineWidth = 1.4; ctx.beginPath();
      ctx.moveTo(x - 5 * k, y); ctx.lineTo(x + 5 * k, y); ctx.moveTo(x, y - 5 * k); ctx.lineTo(x, y + 5 * k); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function loot(o, now) {
    const bob = Math.sin(now / 300 + o.x) * 2;
    ellipse(ctx, o.x, o.y + 6, 9, 3.5, '#0b120e66');
    blit(sprite('meat', 22, 16, (g) => {
      g.lineCap = 'round'; line(g, 11, 8, 19, 4, 3, '#e8e0cc');
      circle(g, 19.5, 3, 2, '#e8e0cc'); circle(g, 20.5, 5, 2, '#e8e0cc');
      ellipse(g, 9, 9, 7.5, 5.5, '#9b4a32', -0.3); ellipse(g, 8, 8, 5, 3.2, '#c06a48', -0.3);
    }), o.x, o.y + bob);
    if (o.ammo) blit(sprite('ammo', 16, 14, (g) => {
      for (let i = 0; i < 3; i++) { g.fillStyle = '#c89a3a'; g.fillRect(2 + i * 4.5, 5, 3.4, 7); circle(g, 3.7 + i * 4.5, 5, 1.7, '#b8b8b0'); }
    }), o.x + 11, o.y - 2 + bob);
    if (o.weapon) {
      glow(ctx, o.x - 11, o.y + bob, 12, '#9fd3ff88', '#9fd3ff00');
      blit(sprite('crate', 14, 14, (g) => {
        g.fillStyle = '#6a7f94'; g.fillRect(1, 1, 12, 12);
        g.strokeStyle = '#c8e4ff'; g.lineWidth = 1.2; g.strokeRect(1.5, 1.5, 11, 11); g.beginPath(); g.moveTo(2, 2); g.lineTo(12, 12); g.stroke();
      }), o.x - 11, o.y + bob);
    }
  }

  function nightPistol(now) {
    const x = center + 46, y = center - 4, k = 0.5 + 0.5 * Math.sin(now / 220);
    glow(ctx, x, y, 22, '#ffd56a' + hex2(40 + k * 60), '#ffd56a00');
    ctx.globalAlpha = 0.4 + 0.5 * k;
    ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, 15 + k * 3, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#5a4026'; ctx.fillRect(x - 11, y - 7, 22, 14);
    ctx.fillStyle = '#2b2f33'; ctx.fillRect(x - 8, y - 4, 15, 4.5); ctx.fillRect(x - 7, y - 1, 4.5, 6);
    ctx.fillStyle = '#7a8088'; ctx.fillRect(x - 8, y - 4, 15, 1.2);
  }

  // ---- characters ----
  // Local coordinates: the character faces up (negative y); (0, 0) is the body centre.
  function weapon(name) {
    ctx.lineCap = 'round';
    if (name === 'Axe') {
      line(ctx, 9, 4, 12, -18, 2.6, '#7a5434');
      ctx.fillStyle = '#b8bdc0'; ctx.beginPath(); ctx.moveTo(11, -14); ctx.lineTo(19, -19); ctx.lineTo(18, -11); ctx.closePath(); ctx.fill();
      return;
    }
    if (name === 'Sword') { line(ctx, 9, 2, 10, -6, 2.6, '#4a3420'); line(ctx, 5, -6, 15, -6, 2.4, '#c9a24a'); line(ctx, 10, -6, 11, -28, 3, '#d8dde0'); return; }
    if (name === 'Pistol') { line(ctx, 0, -10, 0, -22, 4, '#2b2f33'); line(ctx, -6, -8, 0, -12, 3.4, '#c8a080'); line(ctx, 6, -8, 0, -12, 3.4, '#c8a080'); return; }
    // Shotgun and Rifle: long guns with a wooden stock; the rifle also has a scope.
    const long = name === 'Rifle' ? 34 : 28;
    line(ctx, 0, -4, 0, -10, 5, '#6a4a2c'); line(ctx, 0, -8, 0, -long, name === 'Shotgun' ? 4.4 : 3.2, '#2b2f33');
    if (name === 'Rifle') line(ctx, 0, -12, 0, -18, 5, '#1c1f22');
    line(ctx, -6, -6, 0, -10, 3.4, '#c8a080'); line(ctx, 6, -12, 0, -18, 3.4, '#c8a080');
  }

  function player(s, now) {
    const p = s.p, step = Math.sin(p.walk) * 4;
    ctx.save(); ctx.translate(p.x, p.y);
    ellipse(ctx, 3, 5, 15, 18, '#08100c77');
    ctx.rotate(p.facing + Math.PI / 2);
    ellipse(ctx, -5, 8 + step, 4, 6, '#3a2a1c'); ellipse(ctx, 5, 8 - step, 4, 6, '#3a2a1c');
    ctx.fillStyle = '#6b5636'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-8, 3, 16, 10, 3); else ctx.rect(-8, 3, 16, 10); ctx.fill(); // backpack
    ellipse(ctx, 0, 0, 12, 8.5, '#2f6f73'); // jacket
    ellipse(ctx, -2, -2, 8, 5, '#3f8a8c');
    ctx.fillStyle = '#4a3a22'; ctx.fillRect(-7, -4, 2.4, 9); ctx.fillRect(4.6, -4, 2.4, 9); // straps
    ellipse(ctx, -11, -2, 3.6, 5, '#2f6f73'); ellipse(ctx, 11, -2, 3.6, 5, '#2f6f73');
    if (!C.WEAPONS[s.weapon][0]) { circle(ctx, -10, -6, 3, '#c8a080'); circle(ctx, 10, -4, 3, '#c8a080'); }
    weapon(s.weapon);
    circle(ctx, 0, -3, 7.5, '#1b1410');
    circle(ctx, 0, -4, 6.8, '#d0a684');
    ctx.fillStyle = '#4a3220'; ctx.beginPath(); ctx.arc(0, -3, 7, -0.2, Math.PI + 0.2); ctx.fill(); // hair
    ctx.fillStyle = '#b8314a'; ctx.fillRect(-6, 1.5, 12, 2.4); // scarf
    ctx.restore();
    const t = (now - swingAt) / 160;
    if (t >= 0 && t < 1) {
      // Melee swing arc.
      ctx.globalAlpha = 0.7 * (1 - t);
      ctx.strokeStyle = '#f4f1e0'; ctx.lineWidth = 3; ctx.beginPath();
      ctx.arc(p.x, p.y, C.WEAPONS[s.weapon][4] * 0.7, swingAngle - 1.1, swingAngle - 1.1 + 2.2 * Math.min(1, t * 1.6)); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function zombie(z, a, step, now) {
    const T = C.ZOMBIES[z.type], L = ZOMBIE_LOOK[z.type], type = z.type;
    const swing = Math.sin(step), reach = Math.sin(step * 0.5 + z.x) * 2;
    const rnd = seq(type.length * 1000 + 17); // same ragged outline for every zombie of a type
    // Each limb gets a dark outline so arms stand out against the ground.
    const limb = (x1, y1, x2, y2, w, col) => { if (w > 2) line(ctx, x1, y1, x2, y2, w + 2, '#0a0d08'); line(ctx, x1, y1, x2, y2, w, col); };
    const hand = (x, y) => {
      circle(ctx, x, y, 2.6, L.skinDark);
      ctx.strokeStyle = L.skinDark; ctx.lineWidth = 1; ctx.beginPath();
      for (let f = -1; f <= 1; f++) { ctx.moveTo(x + f * 1.4, y); ctx.lineTo(x + f * 2, y - 3.4); }
      ctx.stroke();
    };
    ctx.save(); ctx.translate(z.x, z.y);
    if (type === 'boss') glow(ctx, 0, 0, z.radius * 2.4, '#6a0a0a' + hex2(70 + (0.5 + 0.5 * Math.sin(now / 300)) * 60), '#6a0a0a00');
    ellipse(ctx, 4, 6, z.radius * 1.15, z.radius * 1.35, '#05090788');
    ctx.rotate(a + Math.PI / 2); ctx.scale(T.scale * LOOK_SCALE[type], T.scale * LOOK_SCALE[type]);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    if (type === 'fast') {
      // Lean, crouched sprinter with a faint motion trail.
      ctx.globalAlpha = 0.25; ellipse(ctx, 0, 14, 6, 9, L.cloth); ctx.globalAlpha = 1;
      ellipse(ctx, -4, 9 + swing * 6, 3, 6, L.rag); ellipse(ctx, 4, 9 - swing * 6, 3, 6, L.rag);
      limb(-7, -2, -6, -18 + reach, 3.2, L.skin); limb(7, -2, 6, -18 - reach, 3.2, L.skin);
      hand(-6, -18 + reach); hand(6, -18 - reach);
      blob(ctx, 0, 1, 9, 12, 0.18, rnd); ctx.fillStyle = L.cloth; ctx.fill(); ctx.strokeStyle = '#0a0d08'; ctx.lineWidth = 1.3; ctx.stroke();
      circle(ctx, 0, -9, 6.2, L.skinDark); circle(ctx, 0, -9.6, 5.6, L.skin);
    } else if (type === 'tank') {
      // Hulking brute: broad shoulders, thick arms, scrap-metal plates.
      ellipse(ctx, -6, 10 + swing * 3, 5, 6.5, L.rag); ellipse(ctx, 6, 10 - swing * 3, 5, 6.5, L.rag);
      limb(-15, -2, -11, -15 + reach, 7, L.skin); limb(15, -2, 11, -15 - reach, 7, L.skin);
      hand(-11, -16 + reach); hand(11, -16 - reach);
      blob(ctx, 0, 1, 15, 14, 0.1, rnd); ctx.fillStyle = L.cloth; ctx.fill(); ctx.strokeStyle = '#08090a'; ctx.lineWidth = 1.6; ctx.stroke();
      circle(ctx, -12, -2, 6.5, L.cloth); circle(ctx, 12, -2, 6.5, L.cloth);
      ctx.fillStyle = '#6a6f74'; ctx.fillRect(-16, -6, 8, 7); ctx.fillRect(8, -6, 8, 7); ctx.fillRect(-5, 3, 10, 7);
      for (const [x, y] of [[-14, -4], [-10, -4], [10, -4], [14, -4], [-3, 5], [3, 5]]) circle(ctx, x, y, 0.9, '#2a2d30');
      circle(ctx, 0, -6, 6.4, L.skinDark); circle(ctx, 0, -6.8, 5.6, L.skin);
    } else if (type === 'boss') {
      // Towering horror: ragged cloak, bone spikes, long claws and horns.
      blob(ctx, 0, 6, 17, 16, 0.3, rnd); ctx.fillStyle = L.rag; ctx.fill();
      ellipse(ctx, -6, 11 + swing * 3, 4.5, 6, '#1a0c0c'); ellipse(ctx, 6, 11 - swing * 3, 4.5, 6, '#1a0c0c');
      limb(-13, -2, -10, -20 + reach, 5.5, L.skin); limb(13, -2, 10, -20 - reach, 5.5, L.skin);
      for (const sx of [-1, 1]) {
        const x = 10 * sx, y = -21 + (sx < 0 ? reach : -reach);
        circle(ctx, x, y, 3.2, L.skinDark);
        for (let f = -1; f <= 1; f++) limb(x + f * 1.8, y, x + f * 3, y - 5.5, 1.5, '#d8d0bc');
      }
      blob(ctx, 0, 1, 13, 14, 0.14, rnd); ctx.fillStyle = L.cloth; ctx.fill(); ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#d8d0bc';
      for (const [x, y, dx, dy] of [[-10, -3, -6, -6], [10, -3, 6, -6], [-5, 6, -3, 8], [5, 6, 3, 8], [0, 8, 0, 9]]) {
        ctx.beginPath(); ctx.moveTo(x - 2, y); ctx.lineTo(x + dx, y + dy); ctx.lineTo(x + 2, y); ctx.closePath(); ctx.fill();
      }
      circle(ctx, 0, -8, 7, L.skinDark); circle(ctx, 0, -8.8, 6.2, L.skin);
      ctx.fillStyle = '#cfc6b0';
      for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(4 * sx, -12); ctx.quadraticCurveTo(10 * sx, -14, 9 * sx, -21); ctx.lineTo(6 * sx, -13); ctx.closePath(); ctx.fill(); }
    } else {
      // Normal: shambling, arms reaching forward, torn clothes.
      ellipse(ctx, -4.5, 9 + swing * 4, 3.6, 6, L.rag); ellipse(ctx, 4.5, 9 - swing * 4, 3.6, 6, L.rag);
      limb(-10, -1, -8, -17 + reach, 4, L.cloth); limb(10, -1, 8, -17 - reach, 4, L.cloth);
      limb(-9, -9 + reach / 2, -8, -17 + reach, 3.4, L.skin); limb(9, -9 - reach / 2, 8, -17 - reach, 3.4, L.skin);
      hand(-8, -18 + reach); hand(8, -18 - reach);
      blob(ctx, 0, 1, 11, 13, 0.16, rnd); ctx.fillStyle = L.cloth; ctx.fill(); ctx.strokeStyle = '#0a0d08'; ctx.lineWidth = 1.3; ctx.stroke();
      ellipse(ctx, 3, 3, 4, 3, L.rag);
      circle(ctx, 0, -7, 6.8, L.skinDark); circle(ctx, 0, -7.6, 6, L.skin);
    }
    // Patchy hair, sunken eye sockets and eyes.
    const [ex, ey] = EYES[type];
    for (let i = 0; i < 3; i++) circle(ctx, (rnd() - 0.5) * 7, ey + 6 + rnd() * 3, 1.6 + rnd() * 1.4, L.hair);
    ellipse(ctx, -ex, ey, 2.2, 1.7, '#14100c'); ellipse(ctx, ex, ey, 2.2, 1.7, '#14100c');
    circle(ctx, -ex, ey, 1.1, L.eyes); circle(ctx, ex, ey, 1.1, L.eyes);
    const since = now - (hitAt.get(z) ?? -1e9);
    if (since < 110) { ctx.globalAlpha = 0.65 * (1 - since / 110); circle(ctx, 0, -2, 13, '#ffffff'); ctx.globalAlpha = 1; } // hit flash
    ctx.restore();

    if (type === 'boss' && z.attacking) {
      // Telegraph: a pulsing red ring while the boss smashes something.
      ctx.strokeStyle = '#ff3a2a' + (Math.sin(now / 80) > 0 ? 'cc' : '55'); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(z.x, z.y, z.radius + 14, 0, TAU); ctx.stroke();
    }
    if (type === 'tank' || type === 'boss') {
      const w = type === 'boss' ? 56 : 40, y = z.y - z.radius - 24;
      ctx.fillStyle = '#000b'; ctx.fillRect(z.x - w / 2 - 1, y - 1, w + 2, 6);
      ctx.fillStyle = type === 'boss' ? '#d4302a' : '#e07a3f'; ctx.fillRect(z.x - w / 2, y, (w * Math.max(0, z.hp)) / z.maxHp, 4);
    }
  }

  // World position of a zombie's eyes, so they can glow above the darkness.
  function eyePositions(z, a) {
    const sc = C.ZOMBIES[z.type].scale * LOOK_SCALE[z.type], [ex, ey] = EYES[z.type], r = a + Math.PI / 2, c = Math.cos(r), s = Math.sin(r);
    return [-ex, ex].map((lx) => ({ x: z.x + (lx * c - ey * s) * sc, y: z.y + (lx * s + ey * c) * sc }));
  }

  // ---- lighting ----
  // A darkness layer with holes cut where there is light: the fire, the player and bullets.
  function lighting(s, camX, camY, now, darkness) {
    const fuel = Math.max(0, Math.min(1, s.fuel / C.FIRE.maxFuel));
    lctx.setTransform(LIGHT_SCALE, 0, 0, LIGHT_SCALE, 0, 0);
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, W, H);
    lctx.fillStyle = 'rgba(4,9,20,' + darkness.toFixed(3) + ')';
    lctx.fillRect(0, 0, W, H);
    lctx.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, k) => {
      const g = lctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(0,0,0,' + k + ')'); g.addColorStop(0.45, 'rgba(0,0,0,' + (k * 0.8).toFixed(3) + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g; lctx.fillRect(x - r, y - r, r * 2, r * 2);
    };
    const flicker = 1 + 0.035 * Math.sin(now / 73) + 0.025 * Math.sin(now / 131);
    const fireR = fuel > 0 ? (150 + 140 * fuel) * flicker : 0; // a low fire lights a smaller circle
    if (fireR) hole(center - camX, center - camY, fireR, 1);
    hole(s.p.x - camX, s.p.y - camY, 105, 0.6); // the player can see a little around them
    for (const b of s.shots) hole(b.x - camX, b.y - camY, 46, 0.55);
    ctx.drawImage(light, 0, 0, W, H);
    if (fireR) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      glow(ctx, center - camX, center - camY, fireR * 0.8, 'rgba(255,140,60,' + (0.16 * Math.min(1, darkness / NIGHT_DARKNESS)).toFixed(3) + ')', 'rgba(255,140,60,0)');
      ctx.restore();
    }
  }

  // Notices hits, deaths, chops and swings by comparing with the previous frame.
  function track(s, now) {
    if (s !== lastGame) {
      lastGame = s; lastZombies = new Set(); effects = []; lastPlayerHp = s.hp; lastCooldown = s.cooldown;
      lastHp = new WeakMap(); lastTreeHp = new WeakMap();
    }
    const current = new Set(s.zombies);
    for (const z of s.zombies) {
      const prev = lastHp.get(z);
      if (prev !== undefined && z.hp < prev) hitAt.set(z, now);
      lastHp.set(z, z.hp);
    }
    for (const z of lastZombies) if (!current.has(z) && z.hp <= 0) effects.push({ x: z.x, y: z.y, t: now, scale: C.ZOMBIES[z.type].scale });
    lastZombies = current;
    for (const t of s.trees) {
      const prev = lastTreeHp.get(t);
      if (prev !== undefined && t.hp < prev) treeHitAt.set(t, now);
      lastTreeHp.set(t, t.hp);
    }
    if (s.hp < lastPlayerHp - 0.01) hurtAt = now;
    lastPlayerHp = s.hp;
    if (s.cooldown > lastCooldown + 0.01 && !C.WEAPONS[s.weapon][0]) { swingAt = now; swingAngle = s.p.facing; }
    lastCooldown = s.cooldown;
  }

  function draw(s) {
    const now = performance.now();
    const camX = s.p.x - W / 2, camY = s.p.y - H / 2;
    const visible = (o, m = 60) => o.x >= camX - m && o.x <= camX + W + m && o.y >= camY - m && o.y <= camY + H + m;
    const darkness = s.phase === 'night' ? NIGHT_DARKNESS : Math.max(0, Math.min(1, (DUSK_SECONDS - s.time) / DUSK_SECONDS)) * NIGHT_DARKNESS * 0.75;
    track(s, now);

    ctx.fillStyle = '#0a1410'; ctx.fillRect(0, 0, W, H); // beyond the map edge
    ctx.save(); ctx.translate(-camX, -camY);

    // Ground, clipped to the map, with scattered ferns, flowers and pebbles.
    const gx0 = Math.max(0, camX), gy0 = Math.max(0, camY), gx1 = Math.min(size, camX + W), gy1 = Math.min(size, camY + H);
    if (gx1 > gx0 && gy1 > gy0) { ctx.fillStyle = ground(); ctx.fillRect(gx0, gy0, gx1 - gx0, gy1 - gy0); }
    const CELL = 110;
    for (let x = Math.max(0, Math.floor((camX - 40) / CELL)); x * CELL < Math.min(size, camX + W + 40); x++)
      for (let y = Math.max(0, Math.floor((camY - 40) / CELL)); y * CELL < Math.min(size, camY + H + 40); y++) {
        const h = hash(x, y);
        if (h > 0.55) continue;
        const px = x * CELL + hash(y, x) * CELL, py = y * CELL + hash(x + 7, y) * CELL;
        if (Math.hypot(px - center, py - center) < 180) continue;
        blit(decor(h < 0.3 ? 0 : h < 0.42 ? 1 : 2), px, py);
      }
    // Campfire clearing: trampled earth that fades into the grass.
    const cg = ctx.createRadialGradient(center, center, 20, center, center, 175);
    cg.addColorStop(0, '#6f5f42'); cg.addColorStop(0.6, '#625437'); cg.addColorStop(1, 'rgba(70,72,45,0)');
    ctx.fillStyle = cg; ctx.fillRect(center - 175, center - 175, 350, 350);
    // Darken the map edge so the forest fades out instead of stopping at a hard line.
    if (camX < 60 || camY < 60 || camX + W > size - 60 || camY + H > size - 60) {
      for (const [x, y, w, h, x1, y1, x2, y2] of [[0, 0, 60, size, 0, 0, 60, 0], [size - 60, 0, 60, size, size, 0, size - 60, 0], [0, 0, size, 60, 0, 0, 0, 60], [0, size - 60, size, 60, 0, size, 0, size - 60]]) {
        const g = ctx.createLinearGradient(x1, y1, x2, y2); g.addColorStop(0, '#0a1410'); g.addColorStop(1, '#0a141000');
        ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
      }
    }

    // All shadows in one pass, so no canopy ends up under another tree's shadow.
    ctx.fillStyle = '#07100b70'; ctx.beginPath();
    for (const r of s.rocks) if (visible(r)) { ctx.moveTo(r.x + 4 + r.r, r.y + 5); ctx.ellipse(r.x + 4, r.y + 5, r.r, r.r * 0.8, 0, 0, TAU); }
    for (const t of s.trees) if (visible(t)) { const r = t.r * TREE_LOOK + 3; ctx.moveTo(t.x + 10 + r, t.y + 12); ctx.ellipse(t.x + 10, t.y + 12, r, r * 0.8, 0, 0, TAU); }
    ctx.fill();
    for (const r of s.rocks) if (visible(r)) blit(rockSprite(r.r, Math.floor(hash(r.x | 0, r.y | 0) * 4)), r.x, r.y);

    campfire(s, now);
    walls(s);
    if (s.phase === 'night' && !s.nightWeaponTaken) nightPistol(now);
    for (const o of s.chests) if (visible(o)) chest(o, now);
    for (const o of s.loot) if (visible(o)) loot(o, now);

    // Fading dust where a zombie fell (no gore).
    effects = effects.filter((e) => now - e.t < 650);
    for (const e of effects) {
      const k = (now - e.t) / 650, d = (6 + k * 18) * e.scale;
      ctx.globalAlpha = 0.55 * (1 - k);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + e.x; circle(ctx, e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, (5 + k * 4) * e.scale, '#3a3d33'); }
      ctx.globalAlpha = 1;
    }

    const shown = [];
    for (const z of s.zombies) {
      if (!visible(z, 90)) continue;
      const target = Math.hypot(s.p.x - z.x, s.p.y - z.y) < C.ZOMBIE_AGGRO_RADIUS ? s.p : fire;
      const a = Math.atan2(target.y - z.y, target.x - z.x);
      zombie(z, a, now / (z.type === 'fast' ? 70 : z.type === 'tank' ? 170 : 130) + z.x, now);
      shown.push([z, a]);
    }
    ctx.lineCap = 'round';
    for (const b of s.shots) {
      const len = Math.hypot(b.vx, b.vy) || 1;
      line(ctx, b.x - (b.vx / len) * 16, b.y - (b.vy / len) * 16, b.x, b.y, 2.4, '#ffe9a8');
    }
    player(s, now);

    // Trees last, so the player and zombies pass under the edge of the canopy.
    for (const t of s.trees) {
      if (!visible(t)) continue;
      const since = now - (treeHitAt.get(t) ?? -1e9), shake = since < 220 ? Math.sin(since / 18) * 2.5 * (1 - since / 220) : 0;
      if (t.hp < C.TREE.hp) for (let i = 0; i < 4; i++) circle(ctx, t.x + (hash(i, t.x | 0) - 0.5) * t.r * 1.6, t.y + t.r * 0.7 + hash(t.y | 0, i) * 6, 1.6, '#d6b07a'); // wood chips
      ctx.globalAlpha = Math.hypot(t.x - s.p.x, t.y - s.p.y) < t.r * TREE_LOOK + 12 ? 0.75 : 1; // see the player under a tree
      blit(treeSprite(t.r * TREE_LOOK, Math.floor(hash(t.x | 0, t.y | 0) * 4)), t.x + shake, t.y - 3);
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    if (darkness > 0.01) {
      lighting(s, camX, camY, now, darkness);
      if (darkness > 0.3) {
        // Eyes glow in the dark, so the player can see what is coming.
        ctx.save(); ctx.translate(-camX, -camY); ctx.globalCompositeOperation = 'lighter';
        for (const [z, a] of shown) {
          const col = ZOMBIE_LOOK[z.type].eyes, sc = C.ZOMBIES[z.type].scale * LOOK_SCALE[z.type];
          const spr = sprite('eyes-' + z.type, 12, 12, (g) => { glow(g, 6, 6, 6, col + 'aa', col + '00'); circle(g, 6, 6, 1.2, col); });
          for (const e of eyePositions(z, a)) ctx.drawImage(spr, e.x - 6 * sc, e.y - 6 * sc, 12 * sc, 12 * sc);
        }
        ctx.restore();
      }
    }

    // Red screen edge when hurt, and a slow pulse when health is low.
    const hurt = Math.max(0, 1 - (now - hurtAt) / 350), low = s.hp / s.maxHp < 0.25 ? 0.25 + 0.15 * Math.sin(now / 250) : 0;
    const red = Math.max(hurt * 0.5, low);
    if (red > 0.01) {
      const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
      g.addColorStop(0, 'rgba(160,0,0,0)'); g.addColorStop(1, 'rgba(160,0,0,' + red.toFixed(3) + ')');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }

    hud.update(s);
  }

  return { resize, draw, screenToWorld: (s, x, y) => ({ x: x + s.p.x - W / 2, y: y + s.p.y - H / 2 }) };
}
