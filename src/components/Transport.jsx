import React from 'react';
import { Icon, Btn } from './Controls.jsx';

export function Transport({
  play,
  playing,
  clearing,
  stop,
  startRecord,
  recording,
  bpm,
  setBpm,
  setModal,
  save,
  share,
  fileRef,
  importProject,
}) {
  return (
    <footer className="transport" data-tour="transport">
      <div className="transport-group">
        <Btn
          icon="play"
          primary
          onClick={play}
          disabled={clearing}
          className={playing ? 'playing' : ''}
          aria-label="Воспроизвести"
        >
          {playing ? 'Играет' : 'Play'}
        </Btn>
        <Btn icon="stop" disabled={clearing} onClick={stop}>
          Stop
        </Btn>
        <Btn
          icon="record"
          onClick={startRecord}
          disabled={clearing}
          className={'record ' + (recording ? 'recording' : '')}
        >
          {recording ? 'Завершить' : 'Запись'}
        </Btn>
      </div>
      <div className="tempo">
        <label htmlFor="bpm">BPM</label>
        <button aria-label="Уменьшить темп" onClick={() => setBpm((v) => Math.max(50, v - 5))}>
          −
        </button>
        <input
          id="bpm"
          type="number"
          min="50"
          max="180"
          value={bpm}
          onChange={(e) => setBpm(Math.min(180, Math.max(50, +e.target.value || 100)))}
        />
        <button aria-label="Увеличить темп" onClick={() => setBpm((v) => Math.min(180, v + 5))}>
          +
        </button>
      </div>
      <div className="transport-group files">
        <div data-tour="mixer">
          <Btn icon="mix" disabled={clearing} onClick={() => setModal('mixer')}>
            Микшер
          </Btn>
        </div>
        <Btn icon="save" disabled={clearing} onClick={save}>
          Сохранить
        </Btn>
        <Btn icon="share" disabled={clearing} onClick={share}>
          Поделиться
        </Btn>
        <button
          className="import-btn"
          title="Загрузить настройки"
          aria-label="Загрузить настройки"
          disabled={clearing}
          onClick={() => fileRef.current.click()}
        >
          <Icon name="import" />
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={importProject}
        />
      </div>
    </footer>
  );
}
