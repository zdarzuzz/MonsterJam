import React from 'react';
import { typeOf, voiceLabel } from '../data/monsters.js';
import { Icon, Range, WaveIcon } from './Controls.jsx';
import { Sprite } from './MonsterSprite.jsx';

function Energy({ monster }) {
  return (
    <div className="energy">
      <span>
        <Icon name="moon" />{' '}
        {monster.sleep > 0 ? 'Спит · ' + Math.ceil(monster.sleep) + ' сек.' : 'Энергия'}
      </span>
      <strong>{Math.round(monster.energy)}%</strong>
      <div className="energy-track">
        <i
          style={{
            width: monster.energy + '%',
            background: monster.energy < 25 ? '#d85c48' : '#df94ab',
          }}
        />
      </div>
    </div>
  );
}
export function Inspector({
  monster,
  displayName,
  update,
  onClose,
  onRemove,
  step,
  playing,
  onPreview,
  resetPattern,
  clearing,
}) {
  const t = typeOf(monster.id);
  return (
    <aside className="inspector paper" data-tour="panel" inert={clearing ? true : undefined}>
      <div className="monster-head">
        <div className="portrait" style={{ background: t.color + '66' }}>
          <Sprite type={t} frame={monster.sleep > 0 ? 'sleep' : 'idle'} />
        </div>
        <div className="monster-heading">
          <div className="type-label">{t.role}</div>
          <h2>{displayName}</h2>
          <Energy monster={monster} />
        </div>
        <button
          className="round close"
          aria-label="Закрыть настройки"
          title="Закрыть"
          onClick={onClose}
        >
          <Icon name="close" />
        </button>
      </div>
      <section className="panel-section sequencer" data-tour="sequence">
        <div className="section-title">
          <h3>{t.sample ? 'Ритм и тембр' : 'Секвенсор'}</h3>
          <div className="octave-control">
            <button
              aria-label="Октава ниже"
              onClick={() => update({ oct: Math.max(1, monster.oct - 1) })}
            >
              −
            </button>
            <span>{t.sample ? 'Регистр ' + monster.oct : 'C' + monster.oct}</span>
            <button
              aria-label="Октава выше"
              onClick={() => update({ oct: Math.min(6, monster.oct + 1) })}
            >
              +
            </button>
          </div>
        </div>
        <div className="sequence-grid">
          <i />
          {Array.from({ length: 8 }, (_, s) => (
            <div key={s} className={'step-label ' + (playing && step === s ? 'now' : '')}>
              {s + 1}
            </div>
          ))}
          {Array.from({ length: 8 }, (_, r) => 7 - r).map((n) => (
            <React.Fragment key={n}>
              <button
                className="note-label"
                title={'Прослушать ' + voiceLabel(t, monster.oct, n)}
                onClick={() => onPreview(monster, n)}
              >
                {t.sample ? n + 1 : voiceLabel(t, monster.oct, n)}
              </button>
              {Array.from({ length: 8 }, (_, s) => {
                const index = s * 8 + n,
                  on = monster.pattern.includes(index);
                return (
                  <button
                    key={s}
                    className={
                      'note-cell ' + (on ? 'on ' : '') + (playing && step === s ? 'playhead' : '')
                    }
                    style={{ '--note-color': t.color }}
                    aria-label={voiceLabel(t, monster.oct, n) + ', шаг ' + (s + 1)}
                    aria-pressed={on}
                    onClick={() => {
                      update({
                        pattern: on
                          ? monster.pattern.filter((p) => p !== index)
                          : [...monster.pattern, index],
                      });
                      if (!on) onPreview(monster, n);
                    }}
                  />
                );
              })}
            </React.Fragment>
          ))}
        </div>
        <div className="sequence-actions">
          <button onClick={() => update({ pattern: [] })}>Очистить</button>
          <button onClick={resetPattern}>
            Базовая партия <Icon name="reset" />
          </button>
        </div>
      </section>
      <section className="panel-section">
        {t.sample ? (
          <>
            <div className="section-title">
              <h3>Живой звук</h3>
              <span className="quiet">Сэмпл</span>
            </div>
            <div className="sample-note">8 вариантов тембра · меняй ритм и регистр</div>
          </>
        ) : (
          <>
            <div className="section-title">
              <h3>Форма волны</h3>
              <span className="quiet">Акустический осциллятор</span>
            </div>
            <div className="wave-options">
              {['sine', 'triangle', 'sawtooth', 'square'].map((w) => (
                <button
                  key={w}
                  aria-label={w}
                  title={
                    { sine: 'Синус', triangle: 'Треугольник', sawtooth: 'Пила', square: 'Квадрат' }[
                      w
                    ]
                  }
                  onClick={() => update({ wave: w })}
                  className={monster.wave === w ? 'selected' : ''}
                >
                  <WaveIcon wave={w} />
                </button>
              ))}
            </div>
          </>
        )}
      </section>
      <section className="panel-section" data-tour="effects">
        <div className="section-title">
          <h3>Способности</h3>
          <span className="quiet">Эффекты</span>
        </div>
        <Range
          label="Реверберация"
          value={monster.reverb}
          onChange={(v) => update({ reverb: v })}
        />
        <Range label="Эхо" value={monster.delay} onChange={(v) => update({ delay: v })} />
        <Range
          label="Резонанс"
          value={monster.resonance}
          onChange={(v) => update({ resonance: v })}
        />
        <Range
          label="Искажение"
          value={monster.distortion}
          onChange={(v) => update({ distortion: v })}
        />
      </section>
      <section className="panel-section">
        <div className="section-title">
          <h3>ADSR</h3>
          <span className="quiet">Огибающая</span>
        </div>
        <div className="adsr-grid">
          {[
            ['A', 'attack', 1],
            ['D', 'decay', 1],
            ['S', 'sustain', 1],
            ['R', 'release', 1.5],
          ].map(([label, key, max]) => (
            <label
              key={key}
              className="knob-container"
              title={
                { attack: 'Атака', decay: 'Спад', sustain: 'Удержание', release: 'Затухание' }[key]
              }
            >
              <span
                className="knob"
                style={{ '--angle': -135 + (270 * monster[key]) / max + 'deg' }}
              >
                <i />
              </span>
              <input
                type="range"
                aria-label={key}
                min={key === 'attack' ? 0 : 0.01}
                max={max}
                step=".01"
                value={monster[key]}
                onChange={(e) => update({ [key]: +e.target.value })}
              />
              <b>{label}</b>
              <small>
                {key === 'sustain'
                  ? Math.round(monster[key] * 100) + '%'
                  : monster[key].toFixed(2) + ' с'}
              </small>
            </label>
          ))}
        </div>
      </section>
      <section className="panel-section">
        <Range label="Громкость" value={monster.volume} onChange={(v) => update({ volume: v })} />
        <Range
          label="Панорама"
          value={monster.pan}
          min={-1}
          max={1}
          onChange={(v) => update({ pan: v })}
          format={(v) =>
            Math.abs(v) < 0.03 ? 'C' : (v < 0 ? 'L' : 'R') + Math.round(Math.abs(v) * 100)
          }
        />
        <button className="remove" onClick={onRemove}>
          Вернуть в яйцо
        </button>
      </section>
    </aside>
  );
}
