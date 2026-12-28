import React from 'react';
import { typeOf } from '../data/monsters.js';
import { COLS, ROWS } from '../logic/ensemble.js';
import { assetUrl } from '../utils/assets.js';

// Eggs and sleep illustrations are individual transparent cutouts; no atlas frames can leak into them.
export function Sprite({
  type,
  frame = 'idle',
  active = false,
  className = '',
  effects = {},
  beat = 0.56,
}) {
  const egg = frame === 'egg',
    sleeping = frame === 'sleep',
    newArt = !egg && !sleeping;
  const x = { egg: 0, idle: 0, play: 0, play2: 20 }[frame] ?? 0;
  const url = assetUrl(
    egg
      ? 'art/eggs/' + type.id + '.webp'
      : sleeping
        ? 'art/sleep/' + type.id + '.webp'
        : 'art/performance-' + type.sheet + '.webp'
  );
  return (
    <span
      aria-hidden="true"
      className={
        'sprite ' +
        (egg ? 'egg-frame ' : sleeping ? 'sleep-frame ' : 'performance-atlas ') +
        className +
        (active && newArt ? ' sprite-playing' : '')
      }
      style={{
        backgroundImage: 'url(' + JSON.stringify(url) + ')',
        '--sprite-y': egg || sleeping ? '0%' : type.row * 50 + '%',
        '--sprite-x': x + '%',
        '--anim-time': Math.min(0.85, Math.max(0.48, beat)) + 's',
        '--distort': effects.distortion || 0,
        '--resonance': effects.resonance || 0,
        '--reverb': effects.reverb || 0,
        '--delay': effects.delay || 0,
      }}
    />
  );
}
// A visual-only snapshot is left behind for the bubble burst. The musical voice is gone immediately.
export const POP_MS = 560;
export function BubblePop({ monster, frame }) {
  const t = typeOf(monster.id);
  return (
    <span
      className="monster-pop"
      aria-hidden="true"
      style={{
        left: ((monster.x + 0.5) * 100) / COLS + '%',
        top: ((monster.y + 0.5) * 100) / ROWS + '%',
        '--pop-color': t.color,
      }}
    >
      <span className="pop-body">
        <Sprite type={t} frame={frame} />
      </span>
      <span className="pop-ring" />
      {Array.from({ length: 8 }, (_, i) => (
        <i
          key={i}
          className="pop-droplet"
          style={{
            '--pop-angle': i * 45 + 18 + 'deg',
            '--pop-distance': 42 + (i % 3) * 9 + '%',
            '--pop-size': 5 + (i % 3) * 2 + 'px',
          }}
        />
      ))}
    </span>
  );
}
export function SleepLetters() {
  return (
    <span className="sleep-letters" aria-hidden="true">
      <i>Z</i>
      <i>Z</i>
      <i>Z</i>
    </span>
  );
}
