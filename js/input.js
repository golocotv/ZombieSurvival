// Keyboard, on-screen buttons, touch joystick and tap/click to aim.
// The joystick logic is carried over unchanged from v2.2 (touch identifier tracking).

const ACTION_KEYS = { e: 'chop', f: 'fuel', b: 'build', g: 'pickup', c: 'chest', q: 'weapon', h: 'heal' };
const MOVE_KEYS = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'];

export function createInput({ canvas, pad, stick, buttons, isActive, onAction, onAim }) {
  const keys = new Set();
  let joyX = 0, joyY = 0, joyId = null, inputKind = null;

  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (MOVE_KEYS.includes(k) || ACTION_KEYS[k]) e.preventDefault();
    keys.add(k);
    if (!e.repeat && ACTION_KEYS[k] && isActive()) onAction(ACTION_KEYS[k]);
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

  for (const [action, el] of Object.entries(buttons)) el.onclick = () => { if (isActive()) onAction(action); };

  function moveJoy(e) {
    const r = pad.getBoundingClientRect();
    let x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    const m = Math.hypot(x, y), max = 36, k = Math.min(1, max / (m || 1));
    x *= k; y *= k;
    joyX = x / max; joyY = y / max;
    stick.style.transform = 'translate(-50%,-50%) translate(' + x + 'px,' + y + 'px)';
  }
  function resetJoy() { joyId = null; inputKind = null; joyX = joyY = 0; stick.style.transform = 'translate(-50%,-50%)'; }
  function reset() { keys.clear(); resetJoy(); }

  pad.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (!isActive()) return;
    if (inputKind === 'touch' && Array.from(e.touches).some((t) => t.identifier === joyId)) return;
    const t = e.changedTouches[0];
    if (t) { inputKind = 'touch'; joyId = t.identifier; moveJoy(t); }
  }, { passive: false });
  function syncTouch(e) {
    if (inputKind !== 'touch') return;
    const t = Array.from(e.touches).find((t) => t.identifier === joyId);
    if (t) moveJoy(t); else resetJoy();
  }
  for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) document.addEventListener(type, syncTouch, { capture: true, passive: true });
  pad.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || !isActive()) return;
    e.preventDefault(); inputKind = 'pointer'; joyId = e.pointerId; moveJoy(e);
  });
  window.addEventListener('pointermove', (e) => { if (inputKind === 'pointer' && e.pointerId === joyId) { if (e.buttons) moveJoy(e); else resetJoy(); } }, true);
  for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, (e) => { if (inputKind === 'pointer' && e.pointerId === joyId) resetJoy(); }, true);
  for (const type of ['blur', 'pagehide', 'resize', 'orientationchange']) window.addEventListener(type, reset);
  document.addEventListener('visibilitychange', reset);

  canvas.onpointerdown = (e) => { if (isActive()) onAim(e.clientX, e.clientY); };

  function move() {
    let dx = Number(keys.has('d') || keys.has('arrowright')) - Number(keys.has('a') || keys.has('arrowleft'));
    let dy = Number(keys.has('s') || keys.has('arrowdown')) - Number(keys.has('w') || keys.has('arrowup'));
    if (Math.hypot(joyX, joyY) > 0.08) { dx = joyX; dy = joyY; }
    return { dx, dy };
  }

  return { move, reset };
}
