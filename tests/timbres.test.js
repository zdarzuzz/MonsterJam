import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TYPES, frequency } from '../src/data/monsters.js';
import { makeTone, makeTexture } from '../src/audio/timbres.js';

test('acoustic sounds render without clipping, distinguishable waveform choices', () => {
  for (const t of TYPES.filter((t) => !t.sample)) {
    const a = makeTone(t.id, frequency(t.oct, 0), 'sine'),
      b = makeTone(t.id, frequency(t.oct, 0), 'square');
    let peak = 0,
      difference = 0,
      energy = 0;
    for (let i = 0; i < a.length; i++) {
      assert.ok(Number.isFinite(a[i]));
      peak = Math.max(peak, Math.abs(a[i]));
      difference += (a[i] - b[i]) ** 2;
      energy += a[i] ** 2;
    }
    assert.ok(peak > 0.8 && peak < 0.88);
    assert.ok(energy / a.length > 0.0002);
    assert.ok(difference / a.length > 0.00001);
  }
});
test('all five original one shots exist as valid 32 kHz mono PCM WAV and fallbacks are finite', () => {
  for (const t of TYPES.filter((t) => t.sample)) {
    const file = readFileSync(new URL('../public/sounds/' + t.sample + '.wav', import.meta.url));
    assert.equal(file.toString('ascii', 0, 4), 'RIFF');
    assert.equal(file.toString('ascii', 8, 12), 'WAVE');
    assert.equal(file.readUInt16LE(22), 1);
    assert.equal(file.readUInt32LE(24), 32000);
    assert.equal(file.readUInt16LE(34), 16);
    let peak = 0,
      energy = 0;
    for (let i = 44; i + 1 < file.length; i += 2) {
      const a = file.readInt16LE(i) / 32768;
      peak = Math.max(peak, Math.abs(a));
      energy += a * a;
    }
    assert.ok(peak > 0.5 && peak < 0.9);
    assert.ok(energy / ((file.length - 44) / 2) > 0.001);
    assert.ok(makeTexture(t.sample).every(Number.isFinite));
  }
});
