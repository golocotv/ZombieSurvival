// Canvas drawing. Reads game state, never changes it.
import * as C from './config.js';
import { fire, wallPosition } from './game.js';

const { center, size } = C.MAP;

export function createRenderer(canvas, hud) {
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, hudCache = '';

  function resize() {
    // Draw at the screen's real pixel density so it stays sharp on iPad and Retina screens.
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function circle(x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  function limb(x, y, w, h, col) { ctx.fillStyle = col; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, 3); else ctx.rect(x, y, w, h); ctx.fill(); }

  const ZOMBIE_LOOK = {
    normal: { cloth: '#4d5542', skin: '#9da98a', eyes: '#e5a66b' },
    fast: { cloth: '#746c49', skin: '#a7ae8c', eyes: '#f0c070' },
    tank: { cloth: '#3d4650', skin: '#8f9a83', eyes: '#e88a5a' },
    boss: { cloth: '#5a2b2b', skin: '#8c947c', eyes: '#ff4a3a' },
  };

  function person(x, y, a, step, { zombie = null, scale = 1, armed = false } = {}) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a + Math.PI / 2); ctx.scale(scale, scale);
    ctx.fillStyle = '#09130f88'; ctx.beginPath(); ctx.ellipse(3, 6, 16, 21, 0, 0, Math.PI * 2); ctx.fill();
    const swing = Math.sin(step) * 5, look = zombie && ZOMBIE_LOOK[zombie];
    const cloth = look ? look.cloth : '#586b55', skin = look ? look.skin : '#c8a080';
    limb(-8, 7 + swing, 7, 14, '#303b35'); limb(1, 7 - swing, 7, 14, '#303b35');
    limb(-8, 17 + swing, 8, 6, '#222a25'); limb(1, 17 - swing, 8, 6, '#222a25');
    limb(-11, -8, 22, 24, cloth);
    limb(-16, -7, 6, zombie ? 22 : 16, cloth); limb(10, -7, 6, zombie ? 22 : 16, cloth);
    circle(-13, zombie ? 13 : 8, 4, skin); circle(13, zombie ? 13 : 8, 4, skin);
    if (!zombie) { limb(-8, 1, 16, 11, '#75664a'); limb(-7, -6, 3, 18, '#343b31'); limb(4, -6, 3, 18, '#343b31'); }
    circle(0, -9, 9, '#33392e'); circle(0, -11, 8, skin);
    if (zombie) {
      circle(-3, -14, 1.6, look.eyes); circle(3, -14, 1.6, look.eyes); limb(-3, -9, 6, 2, '#3c4534');
    } else {
      ctx.fillStyle = '#44382e'; ctx.beginPath(); ctx.arc(0, -11, 8, Math.PI, 2 * Math.PI); ctx.fill();
      if (armed) limb(11, -13, 5, 18, '#343b40'); else { limb(12, -2, 3, 18, '#8a6241'); limb(8, -5, 12, 6, '#a8ada8'); }
    }
    ctx.restore();
  }

  function draw(s) {
    const camX = s.p.x - W / 2, camY = s.p.y - H / 2;
    const visible = (o, m = 55) => o.x >= camX - m && o.x <= camX + W + m && o.y >= camY - m && o.y <= camY + H + m;
    const now = performance.now();
    ctx.fillStyle = s.phase === 'day' ? '#354c32' : '#172b28';
    ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(-camX, -camY);

    for (let x = Math.max(0, Math.floor((camX - 65) / 65) * 65); x < Math.min(size, camX + W + 65); x += 65)
      for (let y = Math.max(0, Math.floor((camY - 65) / 65) * 65); y < Math.min(size, camY + H + 65); y += 65)
        circle(x + 17 * Math.sin(y), y + 12 * Math.cos(x), 4, '#60704a55');
    circle(center, center, 150, '#6c6044');
    for (const r of s.rocks) { if (!visible(r)) continue; circle(r.x + 4, r.y + 5, r.r, '#16231d'); circle(r.x, r.y, r.r, '#777c70'); circle(r.x - 4, r.y - 4, r.r * 0.55, '#a1a69a'); }
    for (const t of s.trees) {
      if (!visible(t)) continue;
      circle(t.x + 8, t.y + 10, t.r + 5, '#101c1766'); circle(t.x, t.y, 7, '#6b4930');
      circle(t.x, t.y - 9, t.r, '#1c3926'); circle(t.x - 5, t.y - 15, t.r * 0.75, '#34583a'); circle(t.x + 7, t.y - 9, t.r * 0.55, '#426746');
    }
    if (s.phase === 'night') {
      const g = ctx.createRadialGradient(center, center, 10, center, center, 200);
      g.addColorStop(0, '#ffb24a77'); g.addColorStop(1, '#ffb24a00');
      ctx.fillStyle = g; ctx.fillRect(center - 200, center - 200, 400, 400);
    }
    circle(center, center, 24, '#929083'); circle(center, center, 18, '#382b21');
    circle(center, center, 12 + Math.sin(now / 90) * 3, '#ff812b'); circle(center, center - 4, 8, '#ffe18a');

    // Walls: one plank section per slot, wide enough to close the ring.
    const chord = 2 * C.WALLS.radius * Math.sin(Math.PI / C.WALLS.slots);
    s.walls.forEach((w, i) => {
      if (!w) return;
      const pos = wallPosition(i);
      ctx.save(); ctx.translate(pos.x, pos.y); ctx.rotate(pos.angle + Math.PI / 2);
      ctx.fillStyle = '#a47847'; ctx.fillRect(-chord / 2, -11, chord, 22);
      ctx.fillStyle = '#593e29'; for (let x = -chord / 2 + 6; x < chord / 2; x += 9) ctx.fillRect(x, -11, 2, 22);
      ctx.fillStyle = '#83c67c'; ctx.fillRect(-chord / 2, -16, (chord * Math.max(0, w.hp)) / C.WALLS.hp, 3);
      ctx.restore();
    });

    if (s.phase === 'night' && !s.nightWeaponTaken) { ctx.fillStyle = '#d9dce0'; ctx.fillRect(center + 34, center - 10, 23, 8); ctx.fillRect(center + 37, center - 3, 7, 10); }
    for (const o of s.chests) { if (!visible(o)) continue; ctx.fillStyle = o.open ? '#524332' : '#a47735'; ctx.fillRect(o.x - 12, o.y - 9, 24, 18); ctx.fillStyle = '#e4c77a'; ctx.fillRect(o.x - 2, o.y - 4, 4, 8); }
    for (const o of s.loot) { circle(o.x, o.y, 6, '#b77d61'); if (o.ammo) circle(o.x + 8, o.y, 4, '#e4ce65'); if (o.weapon) circle(o.x - 8, o.y, 4, '#9fd3ff'); }

    for (const z of s.zombies) {
      if (!visible(z, 80)) continue;
      const T = C.ZOMBIES[z.type];
      if (z.type === 'boss' && z.attacking) {
        // Telegraph: a pulsing red ring while the boss smashes something.
        ctx.strokeStyle = '#ff3a2a' + (Math.sin(now / 80) > 0 ? 'cc' : '55'); ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(z.x, z.y, z.radius + 14, 0, Math.PI * 2); ctx.stroke();
      }
      const target = Math.hypot(s.p.x - z.x, s.p.y - z.y) < C.ZOMBIE_AGGRO_RADIUS ? s.p : fire;
      person(z.x, z.y, Math.atan2(target.y - z.y, target.x - z.x), now / (z.type === 'fast' ? 65 : 115) + z.x, { zombie: z.type, scale: T.scale });
      if (z.type === 'tank' || z.type === 'boss') {
        ctx.fillStyle = '#0008'; ctx.fillRect(z.x - 20, z.y - z.radius - 22, 40, 4);
        ctx.fillStyle = '#e0533f'; ctx.fillRect(z.x - 20, z.y - z.radius - 22, (40 * z.hp) / z.maxHp, 4);
      }
    }
    for (const b of s.shots) circle(b.x, b.y, 3, '#ffe4a0');
    person(s.p.x, s.p.y, s.p.facing, s.p.walk, { armed: !!C.WEAPONS[s.weapon][0] });
    ctx.restore();

    if (s.phase === 'night') {
      const g = ctx.createRadialGradient(W / 2, H / 2, 65, W / 2, H / 2, Math.max(W, H) * 0.65);
      g.addColorStop(0, '#0000'); g.addColorStop(1, '#02080bd9');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }

    const left = s.queue.length + s.zombies.length;
    const label = (s.phase === 'day' ? 'DAY ' + s.night + ' · ' + Math.max(0, Math.ceil(s.time)) + 's' : 'NIGHT ' + s.night + ' · ' + left + ' zombies') +
      ' | Wood ' + s.wood + ' | Fuel ' + Math.max(0, Math.ceil(s.fuel)) + '% | Fire ' + Math.max(0, Math.ceil(s.fireHp)) + '% | HP ' + Math.ceil(s.hp) + '/' + s.maxHp +
      ' | Food ' + s.food + ' | ' + s.weapon + ' | Ammo ' + s.ammo + (s.noticeTime > 0 ? ' | ' + s.notice : '');
    if (label !== hudCache) { hud.textContent = label; hudCache = label; }
  }

  return { resize, draw, screenToWorld: (s, x, y) => ({ x: x + s.p.x - W / 2, y: y + s.p.y - H / 2 }) };
}
