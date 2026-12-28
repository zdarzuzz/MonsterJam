import React from 'react';
import { Modal } from './Modal.jsx';
import { Sprite } from './MonsterSprite.jsx';
import { Btn } from './Controls.jsx';

export function HatchDialog({ hatch, closeModal }) {
  return (
    <Modal onClose={closeModal} className="hatch-modal" label={'Знакомься: ' + hatch.name}>
      <div className="hatch-illustration" style={{ '--hatch-color': hatch.color }}>
        <span className="hatch-star star1">✧</span>
        <span className="hatch-star star2">✦</span>
        <Sprite type={hatch} frame="play" active />
        <span className="hatch-star star3">✧</span>
      </div>
      <div className="type-label">Новый монстрик · {hatch.role}</div>
      <h2>{hatch.name}!</h2>
      <p>{hatch.desc}</p>
      <div className="hatch-hint">{hatch.hint}</div>
      <Btn primary onClick={closeModal}>
        На поляну
      </Btn>
    </Modal>
  );
}
