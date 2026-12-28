import React from 'react';
import { Modal } from './Modal.jsx';
import { Btn } from './Controls.jsx';

export function SettingsDialog({
  closeModal,
  uiSound,
  setUiSound,
  fatigue,
  setFatigue,
  setAllEnergy,
  notify,
  setTutorial,
  monsters,
  clearing,
  clearMeadow,
}) {
  return (
    <Modal onClose={closeModal} className="settings-modal" label="Настройки">
      <h2>Настройки поляны</h2>
      <label className="switch-row">
        <span>
          <b>Звуки интерфейса</b>
          <small>Тихий щелчок каждого элемента</small>
        </span>
        <input type="checkbox" checked={uiSound} onChange={(e) => setUiSound(e.target.checked)} />
      </label>
      <label className="switch-row">
        <span>
          <b>Монстрики устают</b>
          <small>Паузы на сон между партиями</small>
        </span>
        <input
          type="checkbox"
          checked={fatigue}
          onChange={(e) => {
            setFatigue(e.target.checked);
            if (!e.target.checked) setAllEnergy();
          }}
        />
      </label>
      <Btn
        icon="reset"
        onClick={() => {
          setAllEnergy();
          notify('Все отдохнули');
        }}
      >
        Восстановить энергию
      </Btn>
      <Btn
        icon="help"
        onClick={() => {
          closeModal();
          setTutorial(0);
        }}
      >
        Пройти обучение снова
      </Btn>
      <Btn
        icon="clear"
        className="settings-clear"
        disabled={!monsters.length || clearing}
        onClick={clearMeadow}
      >
        Очистить поляну
      </Btn>
    </Modal>
  );
}
