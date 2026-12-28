import React from 'react';
import { TYPES } from '../data/monsters.js';
import { CAPACITY, COOLDOWN } from '../logic/ensemble.js';
import { Icon } from './Controls.jsx';
import { Sprite } from './MonsterSprite.jsx';

export function Hatchery({
  clearing,
  setSelected,
  setArmed,
  monsters,
  getRemaining,
  armed,
  cooldowns,
  clock,
  full,
  onDrag,
  dragRef,
  chooseEgg,
  counts,
  setTutorial,
  setModal,
}) {
  return (
    <header className="top-bar paper">
      <button
        className="brand"
        data-tour="logo"
        disabled={clearing}
        onClick={() => {
          setSelected(null);
          setArmed(null);
        }}
        title="Вернуться к поляне"
      >
        <span className="brand-mark">
          <i />
          <i />
          <i />
          <i />
          <i />
        </span>
        <span className="wordmark">
          monster<span>jam</span>
          <i>.</i>
        </span>
      </button>
      <div className="egg-library" data-tour="eggs">
        <div className="egg-title">
          <strong>Ясли</strong>
          <small>
            {monsters.length}/{CAPACITY} на поляне
          </small>
        </div>
        <div className="eggs">
          {TYPES.map((t) => {
            const remaining = getRemaining(t.id);
            return (
              <button
                key={t.id}
                title={
                  t.name + ' · ' + t.role + (remaining ? ' · готовится ' + remaining + ' сек.' : '')
                }
                className={
                  'egg ' + (armed === t.id ? 'armed ' : '') + (remaining ? 'recharging' : '')
                }
                style={{
                  '--egg-color': t.color,
                  '--egg-fill': remaining
                    ? Math.max(0, 1 - (cooldowns[t.id] - clock) / COOLDOWN) * 100 + '%'
                    : '100%',
                }}
                draggable={!remaining && !full && !clearing}
                disabled={clearing}
                onDragStart={(e) => onDrag(e, t.id, 'egg')}
                onDragEnd={() => {
                  dragRef.current = null;
                }}
                onClick={() => chooseEgg(t.id)}
                aria-pressed={armed === t.id}
                aria-label={
                  t.name + (remaining ? ' · яйцо через ' + remaining + ' сек.' : ' · яйцо готово')
                }
              >
                <Sprite type={t} frame="egg" />
                <span>{t.name}</span>
                {counts[t.id] > 0 && <b className="egg-count">{counts[t.id]}</b>}
                {remaining > 0 && <b className="egg-timer">{remaining} с</b>}
                <i className="egg-recharge-track" />
              </button>
            );
          })}
        </div>
      </div>
      <div className="header-actions">
        <button
          className="round"
          title="Инструкция"
          aria-label="Инструкция"
          disabled={clearing}
          onClick={() => setTutorial(0)}
        >
          <Icon name="help" />
        </button>
        <button
          className="round"
          title="Настройки"
          aria-label="Настройки"
          disabled={clearing}
          onClick={() => setModal('settings')}
        >
          <Icon name="settings" />
        </button>
      </div>
    </header>
  );
}
