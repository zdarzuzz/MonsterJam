import React, { useEffect, useState } from 'react';
import { Btn } from './Controls.jsx';

export const TOUR = [
  {
    target: 'logo',
    title: 'Добро пожаловать в Monster Jam!',
    text: 'Это музыкальная поляна. Здесь каждый монстрик — отдельный голос синтезатора. Логотип возвращает к полю.',
  },
  {
    target: 'eggs',
    title: 'Выбери яйцо',
    text: 'В библиотеке девять видов. Перетащи яйцо на поляну. Через пять секунд появится новое яйцо того же вида — можно создать целый хор.',
  },
  {
    target: 'field',
    title: 'Засели поляну',
    text: 'Нажми на свободную клетку, чтобы вылупить выбранного монстрика. Можно перемещать взрослых существ по клеткам.',
  },
  {
    target: 'sequence',
    title: 'Напиши партию',
    text: 'У мелодических монстриков — восемь нот, у голосовых и шумовых — восемь вариантов тембра. Все играют по восьми шагам в общем ритме.',
  },
  {
    target: 'effects',
    title: 'Измени характер звука',
    text: 'Эффекты меняют голос и внешний облик монстрика. ADSR управляет тем, как звук возникает и затухает.',
  },
  {
    target: 'transport',
    title: 'Пусть поляна зазвучит',
    text: 'Запусти музыку, настрой BPM, запиши аудио или сохрани настройки. Монстрики иногда засыпают, а затем снова вступают в такт.',
  },
  {
    target: 'mixer',
    title: 'Собери ансамбль',
    text: 'В микшере можно настроить громкость, панораму, отключить голос или оставить его соло. Там же общие эффекты.',
  },
];
export function Tutorial({ step, next, skip, selected }) {
  const [rect, setRect] = useState(null);
  useEffect(() => {
    const measure = () => {
      let el = document.querySelector('[data-tour="' + TOUR[step].target + '"]');
      if (!el) el = document.querySelector('[data-tour="field"]');
      if (el) {
        const b = el.getBoundingClientRect();
        setRect({
          left: Math.max(4, b.left - 5),
          top: Math.max(4, b.top - 5),
          width: Math.min(innerWidth - b.left + 1, b.width + 10),
          height: Math.min(innerHeight - b.top + 1, b.height + 10),
        });
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    let t = setTimeout(measure, 180);
    return () => {
      ro.disconnect();
      clearTimeout(t);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [step, selected]);
  if (!rect) return null;
  const wide = innerWidth > 700,
    w = Math.min(345, innerWidth - 24),
    top =
      rect.top + rect.height + 18 < innerHeight - 245
        ? rect.top + rect.height + 12
        : Math.max(12, rect.top - 218),
    left = Math.max(12, Math.min(innerWidth - w - 12, rect.left + (rect.width - w) / 2));
  return (
    <div className="tour-layer">
      <div className="spotlight" style={rect} />
      <div className="tour-tooltip paper" style={{ top, left, width: w }}>
        <div className="tour-progress">
          <span>Знакомство с поляной</span>
          <b>
            {step + 1}/{TOUR.length}
          </b>
        </div>
        <h3>{TOUR[step].title}</h3>
        <p>{TOUR[step].text}</p>
        <div className="tour-actions">
          <button className="text-button" onClick={skip}>
            Пропустить
          </button>
          <Btn primary onClick={next}>
            {step === TOUR.length - 1 ? 'Готово' : 'Далее'}
          </Btn>
        </div>
      </div>
    </div>
  );
}
