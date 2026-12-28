import React from 'react';
import { typeOf } from '../data/monsters.js';
import { COLS, ROWS, CAPACITY, instanceName, departurePath } from '../logic/ensemble.js';
import { Icon } from './Controls.jsx';
import { Sprite, BubblePop, SleepLetters } from './MonsterSprite.jsx';

export function Meadow({
  playing,
  clearing,
  monsters,
  full,
  step,
  clearMeadow,
  armed,
  dragRef,
  onDrop,
  notify,
  onCell,
  selected,
  active,
  bpm,
  onDrag,
  setSelected,
  setArmed,
  remove,
  popping,
  undoMeadow,
  undoClear,
  chosen,
}) {
  return (
    <section className="meadow" data-tour="field" aria-label="Музыкальная поляна">
      <div className="field-banner">
        <span className="field-status">
          <i className={playing ? 'live' : ''} />
          {clearing ? 'Монстрики разбегаются…' : playing ? 'Поляна играет' : 'Музыкальная поляна'}
        </span>
        <span className={'field-count ' + (full ? 'field-full' : '')}>
          {monsters.length} / {CAPACITY}
        </span>
        <span className="field-key" title="Базовые партии: До мажор → Ля минор 7">
          {playing ? (step < 4 ? 'C' : 'Am7') : 'C · Am7'}
        </span>
        {full && !clearing && <span className="full-banner">Нет свободных клеток</span>}
        <button
          className="clear-meadow"
          title="Очистить поляну и начать новую мелодию"
          disabled={!monsters.length || clearing}
          onClick={clearMeadow}
        >
          <Icon name="clear" />
          <span>Очистить поляну</span>
        </button>
      </div>
      <div
        className="grid-field"
        style={{
          '--cols': COLS,
          '--rows': ROWS,
          '--crowd-width':
            (monsters.length > 36
              ? 7.2
              : monsters.length > 20
                ? 9.6
                : monsters.length > 12
                  ? 12
                  : 15) + '%',
        }}
      >
        {Array.from({ length: COLS * ROWS }, (_, i) => {
          let x = i % COLS,
            y = Math.floor(i / COLS),
            occupied = monsters.some((m) => m.x === x && m.y === y);
          return (
            <button
              className={
                'field-cell ' +
                ((x + y) % 2 ? 'alt ' : '') +
                (armed && !occupied ? 'available ' : '') +
                (occupied ? 'occupied' : '')
              }
              key={i}
              style={{ gridColumn: x + 1, gridRow: y + 1 }}
              aria-label={'Клетка ' + (x + 1) + ', ' + (y + 1)}
              disabled={clearing}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = dragRef.current?.kind === 'move' ? 'move' : 'copy';
                e.currentTarget.classList.add('drop-hover');
              }}
              onDragLeave={(e) => e.currentTarget.classList.remove('drop-hover')}
              onDrop={(e) => {
                e.currentTarget.classList.remove('drop-hover');
                onDrop(e, x, y);
              }}
              onClick={() => (occupied ? armed && notify('Клетка уже занята') : onCell(x, y))}
            />
          );
        })}
        {monsters.map((m, index) => {
          let t = typeOf(m.id),
            isSelected = selected === m.id,
            isPlaying = playing && active.includes(m.id) && m.sleep <= 0,
            name = instanceName(m, monsters),
            path = clearing ? departurePath(m, index) : null;
          return (
            <React.Fragment key={m.id}>
              <button
                className={
                  'monster ' +
                  (isSelected ? 'chosen ' : '') +
                  (isPlaying ? 'sounding ' : '') +
                  (m.sleep > 0 ? 'asleep' : '') +
                  (playing && !m.sleep ? ' alive' : '') +
                  (clearing ? ' departing ' + (path.flying ? 'flying' : 'running') : '')
                }
                style={{
                  left: ((m.x + 0.5) * 100) / COLS + '%',
                  top: ((m.y + 0.5) * 100) / ROWS + '%',
                  '--monster-color': t.color,
                  '--res': m.resonance,
                  '--dist': m.distortion,
                  '--wet': m.reverb,
                  '--echo': m.delay,
                  zIndex: m.y + 2,
                  ...(path
                    ? {
                        '--escape-x': path.x + 'vw',
                        '--escape-y': path.y + 'vh',
                        '--escape-dir': path.direction,
                        '--escape-duration': path.duration + 'ms',
                        '--escape-delay': path.delay + 'ms',
                      }
                    : {}),
                }}
                draggable={!clearing}
                disabled={clearing}
                onDragStart={(e) => onDrag(e, m.id, 'move')}
                onDragEnd={() => {
                  dragRef.current = null;
                }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => onDrop(e, m.x, m.y)}
                onClick={() => {
                  if (armed) {
                    notify('Клетка уже занята');
                    return;
                  }
                  setSelected(m.id);
                  setArmed(null);
                }}
                aria-label={name + ' ' + (m.sleep ? 'спит' : 'настройки')}
              >
                <span className="ground-ring" />
                <span className="monster-fx">
                  <Sprite
                    type={t}
                    frame={clearing ? 'play' : m.sleep > 0 ? 'sleep' : isPlaying ? 'play' : 'idle'}
                    active={isPlaying || clearing}
                    effects={m}
                    beat={60 / bpm}
                  />
                </span>
                {m.sleep > 0 && !clearing && <SleepLetters />}
                <span className="mini-energy">
                  <i style={{ width: m.energy + '%' }} />
                </span>
                <span className="monster-name">{name}</span>
              </button>
              {isSelected && !clearing && !armed && (
                <span
                  className="monster-action-anchor"
                  style={{
                    left: ((m.x + 0.5) * 100) / COLS + '%',
                    top: ((m.y + 0.5) * 100) / ROWS + '%',
                  }}
                >
                  <button
                    type="button"
                    className="monster-remove"
                    aria-label={'Удалить ' + name}
                    title={'Удалить ' + name}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      remove(m.id);
                    }}
                  >
                    <Icon name="trash" />
                    <span>Удалить</span>
                  </button>
                </span>
              )}
            </React.Fragment>
          );
        })}
        {popping.map((p) => (
          <BubblePop key={'pop-' + p.monster.id} {...p} />
        ))}
      </div>
      {!monsters.length && !popping.length && (
        <div className="field-instruction">
          <span className="little-flower">✳</span>
          <strong>
            {armed
              ? 'Выбери свободную клетку'
              : undoMeadow
                ? 'Поляна свободна!'
                : 'Посели свой первый звук'}
          </strong>
          <span>
            {armed
              ? typeOf(armed).name + ' ждёт на яйце'
              : 'Перетащи яйцо из яслей или нажми на него'}
          </span>
          {undoMeadow && !armed && (
            <button className="undo-meadow" onClick={undoClear}>
              <Icon name="reset" />
              Вернуть ансамбль
            </button>
          )}
        </div>
      )}
      {armed && monsters.length > 0 && (
        <div className="placement-hint">
          <b>{typeOf(armed).name}</b> · выбери клетку{' '}
          <button onClick={() => setArmed(null)} aria-label="Отменить размещение">
            ×
          </button>
        </div>
      )}
      {chosen && !armed && !clearing && (
        <div className="board-hint">
          Перетащи {typeOf(chosen.id).name.toLowerCase()} на другую клетку
        </div>
      )}
    </section>
  );
}
