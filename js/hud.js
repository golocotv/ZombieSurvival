// Heads-up display: phase, three meters and the inventory, laid out as HTML over the canvas.
// It only writes to the page when a value changes.
import * as C from './config.js';

export function createHud(root) {
  const el = (tag, cls, parent, text) => {
    const e = document.createElement(tag);
    e.className = cls;
    if (text) e.textContent = text;
    parent.appendChild(e);
    return e;
  };
  root.replaceChildren();
  const top = el('div', 'hud-top', root);
  const phase = el('div', 'hud-phase', top);
  const sub = el('div', 'hud-sub', top);

  const meters = el('div', 'hud-meters', root);
  const meter = (label, kind) => {
    const box = el('div', 'meter ' + kind, meters);
    const head = el('div', 'meter-head', box);
    el('span', 'meter-label', head, label);
    const value = el('span', 'meter-value', head);
    const fill = el('div', 'meter-fill', el('div', 'meter-track', box));
    return { box, value, fill, last: null };
  };
  const fuel = meter('Fire fuel', 'fuel'), fireHp = meter('Fire', 'firehp'), health = meter('Health', 'health');

  const chips = el('div', 'hud-chips', root);
  const chip = (label, kind) => { const c = el('div', 'chip ' + kind, chips); el('span', 'chip-label', c, label); return { v: el('b', 'chip-value', c), last: null }; };
  const wood = chip('Wood', 'wood'), food = chip('Food', 'food'), ammo = chip('Ammo', 'ammo'), weapon = chip('Weapon', 'weapon');

  const toast = el('div', 'hud-toast', root);
  let lastPhase = null, lastSub = null, lastToast = null;

  const setText = (o, text) => { if (o.last !== text) { o.v.textContent = text; o.last = text; } };
  const setMeter = (m, value, max, text) => {
    const pct = Math.max(0, Math.min(100, Math.round((value / max) * 100)));
    const key = pct + '|' + text;
    if (m.last === key) return;
    m.last = key;
    m.fill.style.width = pct + '%';
    m.value.textContent = text;
    m.box.classList.toggle('low', pct <= 25);
  };

  function update(s) {
    const night = s.phase === 'night';
    const p = (night ? 'Night ' : 'Day ') + s.night + ' of ' + C.NIGHTS;
    if (p !== lastPhase) { phase.textContent = p; root.classList.toggle('night', night); lastPhase = p; }
    const left = s.queue.length + s.zombies.length;
    const t = night ? left + (left === 1 ? ' zombie left' : ' zombies left') : Math.max(0, Math.ceil(s.time)) + 's until dark';
    if (t !== lastSub) { sub.textContent = t; lastSub = t; }

    const f = Math.max(0, Math.ceil(s.fuel)), h = Math.max(0, Math.ceil(s.fireHp)), hp = Math.max(0, Math.ceil(s.hp));
    setMeter(fuel, f, C.FIRE.maxFuel, f + '%');
    setMeter(fireHp, h, C.FIRE.hp, h + '%');
    setMeter(health, hp, s.maxHp, hp + '/' + s.maxHp);

    setText(wood, String(s.wood));
    setText(food, String(s.food));
    setText(ammo, String(s.ammo));
    setText(weapon, s.weapon);

    const n = s.noticeTime > 0 ? s.notice : '';
    if (n !== lastToast) { toast.textContent = n; toast.classList.toggle('show', !!n); lastToast = n; }
  }

  return { update };
}
