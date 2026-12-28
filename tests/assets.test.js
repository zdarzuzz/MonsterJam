import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveAssetUrl } from '../src/utils/assets.js';
import { TYPES } from '../src/data/monsters.js';
import { existsSync } from 'node:fs';
const allMedia = [
  'art/brand/monster-jam.webp',
  'art/meadow.webp',
  ...TYPES.map((t) => 'art/eggs/' + t.id + '.webp'),
  ...TYPES.map((t) => 'art/sleep/' + t.id + '.webp'),
  ...Array.from({ length: 3 }, (_, i) => 'art/performance-' + i + '.webp'),
  ...['call', 'whisper', 'stomp', 'crack', 'wing'].map((t) => 'sounds/' + t + '.wav'),
];
test('all public art and audio assets exist and point at the document root on a dedicated domain', () => {
  for (const path of allMedia) {
    assert.ok(existsSync(new URL('../public/' + path, import.meta.url)), path);
    assert.equal(resolveAssetUrl(path, 'https://example.test/'), 'https://example.test/' + path);
    assert.equal(
      resolveAssetUrl('/' + path, 'https://example.test/index.html#jam=abc'),
      'https://example.test/' + path
    );
  }
});
test('all media paths stay inside a GitHub Pages project even when used in a stylesheet in assets/', () => {
  for (const path of allMedia) {
    const origin = 'https://owner.github.io/Monster-Jam/';
    const resolved = resolveAssetUrl(path, origin + '?v=2#jam=abc');
    assert.equal(resolved, origin + path);
    assert.equal(new URL(resolved, origin + 'assets/index-xyz.css').href, origin + path);
    assert.equal(resolveAssetUrl(path, origin + 'index.html'), origin + path);
  }
});
test('explicit Vite base and nested deployments resolve correctly', () => {
  assert.equal(
    resolveAssetUrl('/art/eggs/gudun.webp', 'http://localhost:5173/', '/'),
    'http://localhost:5173/art/eggs/gudun.webp'
  );
  assert.equal(
    resolveAssetUrl('art/eggs/gudun.webp', 'https://host.test/repo/', '/repo/'),
    'https://host.test/repo/art/eggs/gudun.webp'
  );
});
