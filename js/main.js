// Wires the game rules, drawing and controls to the page.
import * as G from './game.js';
import { VERSION } from './config.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';

const $ = (id) => document.getElementById(id);
const canvas = $('c'), overlay = $('overlay'), startBtn = $('start'), upgradesBox = $('upgrades');
const renderer = createRenderer(canvas, $('hud'));
addEventListener('resize', renderer.resize);
renderer.resize();

document.title = 'Campfire Survival v' + VERSION;
$('version').textContent = 'Version ' + VERSION;

let game = null, last = 0, shownStatus = null;
const isActive = () => !!game && game.status === 'playing';

const actions = {
  chop: () => G.chop(game), fuel: () => G.addFuel(game), build: () => G.build(game), pickup: () => G.pickup(game),
  chest: () => G.openChest(game), weapon: () => G.cycleWeapon(game), heal: () => G.heal(game),
};
const input = createInput({
  canvas, pad: $('pad'), stick: $('stick'),
  buttons: { chop: $('axe'), fuel: $('fuel'), build: $('wall'), pickup: $('gun'), chest: $('chest'), weapon: $('switch'), heal: $('heal') },
  isActive,
  onAction: (name) => actions[name](),
  onAim: (x, y) => {
    const w = renderer.screenToWorld(game, x, y);
    game.p.facing = Math.atan2(w.y - game.p.y, w.x - game.p.x);
    G.shoot(game, w.x, w.y);
  },
});

function showOverlay(title, message) {
  $('title').textContent = title;
  $('message').textContent = message;
  overlay.hidden = false;
}

function onStatusChange() {
  input.reset();
  if (game.status === 'playing') { overlay.hidden = true; return; }
  if (game.status === 'upgrade') {
    showOverlay('Night survived!', 'Choose an upgrade');
    startBtn.hidden = true;
    upgradesBox.replaceChildren(...game.upgradeChoices.map((name) => {
      const btn = document.createElement('button');
      btn.textContent = name;
      btn.onclick = () => { G.applyUpgrade(game, name); upgradesBox.replaceChildren(); startBtn.hidden = false; last = performance.now(); };
      return btn;
    }));
    return;
  }
  const won = game.status === 'won';
  const why = { fire: 'Zombies destroyed the campfire.', fuel: 'The campfire ran out of wood.', player: 'You were overrun.' }[game.endReason] || '';
  showOverlay(won ? 'You survived!' : 'The campfire is lost', won ? 'All ten nights completed.' : why + ' Gather more wood and build walls.');
  startBtn.textContent = 'Play again';
}

startBtn.onclick = () => { game = G.createGame(); shownStatus = null; last = performance.now(); };

function frame(t) {
  const dt = Math.min(0.035, (t - last) / 1000 || 0);
  last = t;
  if (game) {
    if (game.status === 'playing') G.update(game, dt, input.move());
    if (game.status !== shownStatus) { shownStatus = game.status; onStatusChange(); }
    if (game.status === 'playing') renderer.draw(game);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
