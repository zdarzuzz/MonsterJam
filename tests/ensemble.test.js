import test from 'node:test';
import assert from 'node:assert/strict';
import { TYPES, createMonster, typeOf, SCALE, stepFeel } from '../src/data/monsters.js';
import {
  CAPACITY,
  COLS,
  ROWS,
  COOLDOWN,
  validate,
  instanceName,
  canPlace,
  audibleMix,
  departurePath,
  DEPARTURE_MS,
} from '../src/logic/ensemble.js';

test('all four pitched voices follow the same two harmonies', () => {
  for (const t of TYPES.filter((t) => !t.sample)) {
    for (const [step, note] of t.base) {
      assert.ok(
        (step < 4 ? [0, 4, 7] : [0, 4, 7, 9]).includes(SCALE[note] % 12),
        t.name + ' / ' + step + ' / ' + note
      );
    }
  }
});
test('duplicates have individual identity, settings and names', () => {
  const t = TYPES[6],
    a = createMonster(t, 1, 2),
    b = createMonster(t, 2, 2);
  assert.notEqual(a.id, b.id);
  assert.equal(typeOf(a.id), t);
  assert.deepEqual(a.pattern, b.pattern);
  b.pattern = [0, 1];
  const state = validate({ version: 2, monsters: [a, b] });
  assert.equal(state.monsters.length, 2);
  assert.deepEqual(state.monsters[1].pattern, [0, 1]);
  assert.equal(instanceName(a, state.monsters), 'Топтун 1');
  assert.equal(instanceName(b, state.monsters), 'Топтун 2');
  const mix = audibleMix(state.monsters);
  assert.equal(mix.active.size, 2);
  assert.ok(mix.level(a) < 1 && mix.level(a) > 0);
});
test('full board, occupancy, move and cooldown', () => {
  const t = TYPES[6],
    field = Array.from({ length: CAPACITY }, (_, i) =>
      createMonster(t, i % COLS, Math.floor(i / COLS))
    );
  assert.equal(validate({ version: 2, monsters: field }).monsters.length, 96);
  assert.ok(canPlace(field, 0, 0));
  assert.ok(canPlace(field, 12, 8));
  assert.equal(canPlace(field, 0, 0, field[0].id), null);
  assert.equal(COOLDOWN, 5000);
});
test('legacy species identity survives and custom patterns are preserved', () => {
  const t = TYPES[0];
  const state = validate({
    version: 1,
    monsters: [
      { ...createMonster(t, 0, 0, t.id), pattern: [0, 34, 48] },
      { ...createMonster(t, 1, 0, 'gudun~custom'), pattern: [2, 7] },
    ],
  });
  assert.deepEqual(
    state.monsters[0].pattern,
    t.base.map(([s, n]) => s * 8 + n)
  );
  assert.deepEqual(state.monsters[1].pattern, [2, 7]);
});

test('v2 stock defaults migrate while hand-written grids and effects survive', () => {
  const t = TYPES[4],
    old = createMonster(t, 2, 2),
    custom = createMonster(t, 3, 2);
  const state = validate({
    version: 2,
    monsters: [
      {
        ...old,
        pattern: [0, 2, 4, 32, 34, 37],
        volume: 0.62,
        reverb: 0.46,
        attack: 0.4,
        decay: 0.25,
        sustain: 0.75,
        release: 0.7,
      },
      { ...custom, pattern: [10, 27], volume: 0.32, reverb: 0.69 },
    ],
  });
  const [stock, edited] = state.monsters;
  assert.deepEqual(
    stock.pattern,
    t.base.map(([s, n]) => s * 8 + n)
  );
  assert.equal(stock.volume, t.volume);
  assert.equal(stock.reverb, t.wet);
  assert.equal(stock.attack, t.a);
  assert.deepEqual(edited.pattern, [10, 27]);
  assert.equal(edited.volume, 0.32);
  assert.equal(edited.reverb, 0.69);
});
test('five organic samples and four distinct melodic voices share a gentle swing', () => {
  assert.equal(TYPES.filter((t) => t.sample).length, 5);
  assert.equal(TYPES.filter((t) => !t.sample).length, 4);
  for (const t of TYPES)
    for (let s = 0; s < 8; s++) {
      const feel = stepFeel(t, s);
      assert.ok(feel.length > 0 && feel.accent > 0 && feel.accent <= 1);
      assert.equal(feel.offset, s % 2 ? 0.105 : 0);
    }
});

test('meadow departure paths send walkers sideways and winged creatures up before clear completes', () => {
  for (let i = 0; i < CAPACITY; i++) {
    const t = TYPES[i % TYPES.length],
      m = createMonster(t, i % COLS, Math.floor(i / COLS));
    const path = departurePath(m, i);
    assert.deepEqual(path, departurePath(m, i));
    assert.equal(path.direction, m.x < (COLS - 1) / 2 ? -1 : 1);
    assert.equal(Math.sign(path.x), path.direction);
    assert.equal(path.flying, ['sheptun', 'mahovik'].includes(t.id));
    if (path.flying) assert.ok(path.y <= -55);
    else assert.ok(Math.abs(path.x) >= 57);
    assert.ok(path.duration + path.delay < DEPARTURE_MS);
  }
});
