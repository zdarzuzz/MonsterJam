import { createMonster, typeOf, typeIdOf, DEFAULT_BPM } from '../data/monsters.js';
export const COLS = 12,
  ROWS = 8,
  CAPACITY = COLS * ROWS,
  COOLDOWN = 5000;
export const DEFAULT_MASTER = { volume: 0.72, reverb: 0.08, delay: 0 };
const V1 = {
  gudun: [0, 34, 48],
  pereliv: [0, 2, 4, 35, 37],
  svistun: [10, 28, 45, 60],
  shchipun: [0, 20, 34, 52],
  sheptun: [0, 4, 34, 37],
  zvonar: [20, 55],
  toptun: [0, 32],
  treskun: [16, 48],
  mahovik: [8, 24, 40, 56],
};
// v1/v2 stock material gets the new arrangement; user-authored grids survive.
const V2 = {
  gudun: [0, 20, 37, 50],
  pereliv: [0, 2, 4, 26, 32, 34, 37, 60],
  svistun: [10, 20, 31, 45, 52, 58],
  shchipun: [4, 18, 24, 37, 50, 56],
  sheptun: [0, 2, 4, 32, 34, 37],
  zvonar: [28, 58],
  toptun: [0, 32],
  treskun: [16, 48],
  mahovik: [8, 24, 40, 56],
};
const V2_ADSR = {
  gudun: [0.025, 0.22, 0.56, 0.25],
  pereliv: [0.008, 0.18, 0.12, 0.18],
  svistun: [0.045, 0.13, 0.75, 0.22],
  shchipun: [0.009, 0.16, 0.12, 0.22],
  sheptun: [0.4, 0.25, 0.75, 0.7],
  zvonar: [0.005, 0.38, 0.12, 0.5],
  toptun: [0.002, 0.16, 0.02, 0.1],
  treskun: [0.003, 0.13, 0.02, 0.12],
  mahovik: [0.006, 0.06, 0.01, 0.06],
};
// Keep each creature's escape path stable across React renders.
// Walking creatures leave the closest side of the meadow, winged creatures climb above it.
export function departurePath(monster, index = 0) {
  const flying = ['sheptun', 'mahovik'].includes(typeIdOf(monster));
  const direction = monster.x < (COLS - 1) / 2 ? -1 : 1;
  const variation = (index * 7 + monster.x * 3 + monster.y * 5) % 9;
  return {
    flying,
    direction,
    x: direction * (flying ? 30 + variation * 3 : 57 + variation * 2),
    y: flying ? -(55 + variation * 3) : (monster.y - (ROWS - 1) / 2) * 2 + (variation - 4) * 1.2,
    duration: 750 + variation * 30,
    delay: (index % 7) * 18,
  };
}
export const DEPARTURE_MS = 1160;
export const countTypes = (monsters) =>
  monsters.reduce((counts, m) => {
    const t = typeIdOf(m);
    counts[t] = (counts[t] || 0) + 1;
    return counts;
  }, {});
export function instanceName(m, list) {
  const same = list.filter((n) => typeIdOf(n) === typeIdOf(m));
  return typeOf(m).name + (same.length > 1 ? ' ' + (same.findIndex((n) => n.id === m.id) + 1) : '');
}
export function canPlace(monsters, x, y, movingId = null) {
  if (monsters.some((m) => m.x === x && m.y === y && m.id !== movingId)) return 'Клетка уже занята';
  if (!movingId && monsters.length >= CAPACITY) return 'На поляне больше нет свободного места';
  return null;
}
export function audibleMix(monsters) {
  const solo = monsters.some((m) => m.solo);
  const audible = monsters.filter((m) => !m.mute && (!solo || m.solo) && m.sleep <= 0);
  const counts = countTypes(audible),
    active = new Set(audible.map((m) => m.id));
  // Equal instruments build a chorus without multiplying output gain linearly.
  const headroom = Math.min(1, Math.sqrt(10 / Math.max(10, audible.length)));
  return { active, level: (m) => headroom / Math.pow(counts[typeIdOf(m)] || 1, 0.78) };
}
const clamp = (v, d, min, max) => (Number.isFinite(+v) ? Math.max(min, Math.min(max, +v)) : d);
function samePattern(a, b) {
  return a?.length === b?.length && a?.every((n) => b.includes(n));
}
export function validate(raw) {
  if (!raw || !Array.isArray(raw.monsters)) return null;
  const used = new Set(),
    cells = new Set();
  const monsters = raw.monsters.flatMap((m) => {
    const t = typeOf(m);
    if (!t) return [];
    const x = clamp(m.x, 0, 0, COLS - 1) | 0,
      y = clamp(m.y, 0, 0, ROWS - 1) | 0;
    if (cells.has(y * COLS + x)) return [];
    let id =
      typeof m.id === 'string' && typeIdOf(m.id) === t.id && m.id.length <= 110 && !used.has(m.id)
        ? m.id
        : undefined;
    const base = createMonster(t, x, y, id);
    used.add(base.id);
    cells.add(y * COLS + x);
    const supplied = Array.isArray(m.pattern)
      ? [...new Set(m.pattern.filter((n) => Number.isInteger(n) && n >= 0 && n < 64))]
      : base.pattern;
    // Old stock patterns are upgraded; hand-written arrangements stay untouched.
    const v = raw.version ?? 1,
      legacy = v < 3;
    const stock = legacy && (samePattern(supplied, V2[t.id]) || samePattern(supplied, V1[t.id]));
    const pattern = stock ? base.pattern : supplied;
    const original = V2_ADSR[t.id];
    const migrated = (field, previous) =>
      legacy && Math.abs(Number(m[field]) - previous) < 1e-6 ? base[field] : m[field];
    return [
      {
        ...base,
        pattern,
        wave: ['sine', 'triangle', 'sawtooth', 'square'].includes(m.wave) ? m.wave : base.wave,
        oct: clamp(m.oct, base.oct, 1, 6) | 0,
        volume: clamp(migrated('volume', 0.62), base.volume, 0, 1),
        pan: clamp(m.pan, base.pan, -1, 1),
        reverb: clamp(migrated('reverb', t.id === 'sheptun' ? 0.46 : 0.18), base.reverb, 0, 1),
        delay: clamp(migrated('delay', 0.1), base.delay, 0, 1),
        resonance: clamp(migrated('resonance', 0.15), base.resonance, 0, 1),
        distortion: clamp(m.distortion, 0, 0, 1),
        attack: clamp(migrated('attack', original[0]), base.attack, 0, 1),
        decay: clamp(migrated('decay', original[1]), base.decay, 0.01, 1),
        sustain: clamp(migrated('sustain', original[2]), base.sustain, 0, 1),
        release: clamp(migrated('release', original[3]), base.release, 0.01, 1.5),
        mute: !!m.mute,
        solo: !!m.solo,
        energy: 100,
        sleep: 0,
      },
    ];
  });
  return {
    monsters,
    bpm: clamp(raw.bpm, DEFAULT_BPM, 50, 180),
    master: {
      volume: clamp(raw.master?.volume, 0.72, 0, 1),
      reverb: clamp(raw.master?.reverb, 0.08, 0, 1),
      delay: clamp(raw.master?.delay, 0, 0, 1),
    },
    fatigue: raw.fatigue !== false,
  };
}
