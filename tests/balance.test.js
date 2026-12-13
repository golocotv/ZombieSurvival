// Plays whole games with scripted players. Results are deterministic for a given seed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { play, turretBot, activeBot } from './bots.js';

const SEEDS = Array.from({ length: 12 }, (_, i) => i + 1);

test('standing at the fire and shooting, without chopping or building, never wins', () => {
  for (const seed of SEEDS) {
    const s = play(seed, turretBot());
    assert.equal(s.status, 'lost', `seed ${seed} won without using the day`);
  }
});

test('a player who chops, feeds the fire, builds walls and explores usually wins', () => {
  const wins = SEEDS.filter((seed) => play(seed, activeBot()).status === 'won').length;
  assert.ok(wins >= 9, `only ${wins} of ${SEEDS.length} wins`);
});
