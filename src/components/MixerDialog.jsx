import React from 'react';
import { Modal } from './Modal.jsx';
import { Sprite } from './MonsterSprite.jsx';
import { Range } from './Controls.jsx';
import { typeOf } from '../data/monsters.js';
import { instanceName } from '../logic/ensemble.js';

export function MixerDialog({ closeModal, master, setMaster, monsters, update }) {
  return (
    <Modal onClose={closeModal} className="mixer-modal" label="Микшер">
      <div className="modal-heading">
        <h2>Микшер</h2>
        <p>Управляй всем ансамблем.</p>
      </div>
      <div className="mixer-master">
        <Range
          label="Общая громкость"
          value={master.volume}
          onChange={(v) => setMaster((m) => ({ ...m, volume: v }))}
        />
        <Range
          label="Общая реверберация"
          value={master.reverb}
          onChange={(v) => setMaster((m) => ({ ...m, reverb: v }))}
        />
        <Range
          label="Общее эхо"
          value={master.delay}
          onChange={(v) => setMaster((m) => ({ ...m, delay: v }))}
        />
      </div>
      {!monsters.length ? (
        <div className="empty-mixer">
          Поляна пока пуста. Добавь монстрика, чтобы управлять его голосом.
        </div>
      ) : (
        <div className="mixer-list">
          <div className="mixer-row mixer-labels">
            <span>Голос</span>
            <span>Громкость</span>
            <span>Панорама</span>
            <span>Mute / Solo</span>
          </div>
          {monsters.map((m) => {
            const t = typeOf(m.id);
            return (
              <div className="mixer-row" key={m.id}>
                <div className="mix-name">
                  <span className="mix-avatar" style={{ background: t.color + '66' }}>
                    <Sprite type={t} frame={m.sleep ? 'sleep' : 'idle'} />
                  </span>
                  <b>{instanceName(m, monsters)}</b>
                </div>
                <Range
                  label=""
                  value={m.volume}
                  onChange={(v) => update(m.id, { volume: v })}
                  small
                />
                <Range
                  label=""
                  value={m.pan}
                  min={-1}
                  max={1}
                  format={(v) =>
                    Math.abs(v) < 0.03 ? 'C' : (v < 0 ? 'L' : 'R') + Math.round(Math.abs(v) * 100)
                  }
                  onChange={(v) => update(m.id, { pan: v })}
                  small
                />
                <div className="mix-toggles">
                  <button
                    title="Отключить голос"
                    aria-pressed={m.mute}
                    className={m.mute ? 'is-muted' : ''}
                    onClick={() => update(m.id, { mute: !m.mute })}
                  >
                    M
                  </button>
                  <button
                    title="Соло"
                    aria-pressed={m.solo}
                    className={m.solo ? 'is-solo' : ''}
                    onClick={() => update(m.id, { solo: !m.solo })}
                  >
                    S
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Modal>
  );
}
