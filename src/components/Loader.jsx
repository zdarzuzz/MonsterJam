import React from 'react';
import { TYPES } from '../data/monsters.js';
import { Sprite } from './MonsterSprite.jsx';

export function Loader({ progress }) {
  return (
    <div className="loader paper">
      <div className="loader-logo">
        monster<span>jam</span>
        <b>.</b>
      </div>
      <div className="loader-monsters">
        {[TYPES[0], TYPES[4], TYPES[8]].map((t, i) => (
          <div className="loader-dance" key={t.id} style={{ animationDelay: i * 0.13 + 's' }}>
            <Sprite type={t} frame="play" active />
          </div>
        ))}
      </div>
      <p>Монстрики настраивают инструменты…</p>
      <div className="load-track">
        <i style={{ width: progress + '%' }} />
      </div>
      <span>{progress}%</span>
    </div>
  );
}
