import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { TYPES } from '../src/data/monsters.js';

test('each species has its own independent transparent WebP egg asset', () => {
  const hashes = new Set();
  for (const type of TYPES) {
    const data = readFileSync(new URL('../public/art/eggs/' + type.id + '.webp', import.meta.url));
    assert.equal(data.toString('ascii', 0, 4), 'RIFF', type.id);
    assert.equal(data.toString('ascii', 8, 12), 'WEBP', type.id);
    assert.ok(
      data.includes(Buffer.from('VP8L')) || data.includes(Buffer.from('ALPH')),
      type.id + ' has alpha-capable WebP encoding'
    );
    hashes.add(createHash('sha256').update(data).digest('hex'));
  }
  assert.equal(hashes.size, TYPES.length);
});
