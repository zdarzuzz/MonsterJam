import React, { useEffect, useRef, useState, useMemo } from 'react';
import { TYPES, createMonster, typeOf, stepFeel } from './data/monsters.js';
import {
  CAPACITY,
  COOLDOWN,
  validate,
  countTypes,
  instanceName,
  canPlace,
  audibleMix,
  DEPARTURE_MS,
} from './logic/ensemble.js';
import { audio } from './audio/engine.js';
import { assetUrl } from './utils/assets.js';
import { KEY, safeParse, loadInitial, download } from './utils/project.js';
import { POP_MS } from './components/MonsterSprite.jsx';
import { Hatchery } from './components/Hatchery.jsx';
import { Meadow } from './components/Meadow.jsx';
import { Inspector } from './components/Inspector.jsx';
import { Transport } from './components/Transport.jsx';
import { Loader } from './components/Loader.jsx';
import { Tutorial, TOUR } from './components/Tutorial.jsx';
import { HatchDialog } from './components/HatchDialog.jsx';
import { MixerDialog } from './components/MixerDialog.jsx';
import { SettingsDialog } from './components/SettingsDialog.jsx';
import { ShareDialog } from './components/ShareDialog.jsx';

export default function App() {
  const initial = useMemo(loadInitial, []);
  const [monsters, setMonsters] = useState(initial.monsters),
    [bpm, setBpm] = useState(initial.bpm),
    [master, setMaster] = useState(initial.master),
    [fatigue, setFatigue] = useState(initial.fatigue),
    [uiSound, setUiSound] = useState(true);
  const [armed, setArmed] = useState(null),
    [selected, setSelected] = useState(null),
    [playing, setPlaying] = useState(false),
    [step, setStep] = useState(-1),
    [active, setActive] = useState([]),
    [recording, setRecording] = useState(false),
    [modal, setModal] = useState(null),
    [hatch, setHatch] = useState(null),
    [toast, setToast] = useState(''),
    [loading, setLoading] = useState(true),
    [progress, setProgress] = useState(0),
    [tutorial, setTutorial] = useState(null);
  const [cooldowns, setCooldowns] = useState({}),
    [clock, setClock] = useState(Date.now());
  const [clearing, setClearing] = useState(false),
    [undoMeadow, setUndoMeadow] = useState(null),
    [popping, setPopping] = useState([]);
  const clearingRef = useRef(false),
    clearTimer = useRef(null),
    arrangementEpoch = useRef(0),
    popTimers = useRef(new Set());
  const cooldownRef = useRef({}),
    animUntil = useRef(new Map());
  const monsRef = useRef(monsters),
    bpmRef = useRef(bpm),
    fatigueRef = useRef(fatigue),
    playingRef = useRef(playing),
    stepRef = useRef(-1),
    fileRef = useRef(),
    dragRef = useRef(null),
    toastTimer = useRef(null),
    hatchFromTour = useRef(false);
  const chosen = monsters.find((m) => m.id === selected),
    panelMonster = chosen || popping.at(-1)?.monster,
    counts = countTypes(monsters),
    full = monsters.length >= CAPACITY;
  function notify(msg) {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 3600);
  }
  useEffect(
    () => () => {
      clearTimeout(clearTimer.current);
      clearTimeout(toastTimer.current);
      popTimers.current.forEach(clearTimeout);
    },
    []
  );
  useEffect(() => {
    let alive = true;
    const urls = [
      '/art/brand/monster-jam.webp',
      '/art/meadow.webp',
      ...TYPES.map((t) => '/art/eggs/' + t.id + '.webp'),
      ...Array.from({ length: 3 }, (_, i) => '/art/performance-' + i + '.webp'),
      ...TYPES.map((t) => '/art/sleep/' + t.id + '.webp'),
    ].map(assetUrl);
    let done = 0;
    const start = performance.now();
    Promise.all(
      urls.map(
        (url) =>
          new Promise((resolve) => {
            let img = new Image();
            img.onload = img.onerror = () => {
              if (alive) setProgress(Math.round((++done / urls.length) * 100));
              resolve();
            };
            img.src = url;
          })
      )
    ).then(() => {
      setTimeout(
        () => {
          if (alive) {
            setLoading(false);
            try {
              if (!localStorage.getItem('monster-jam-tour')) setTutorial(0);
            } catch {
              setTutorial(0);
            }
          }
        },
        Math.max(0, 1400 - (performance.now() - start))
      );
    });
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    monsRef.current = monsters;
    const mix = audibleMix(monsters);
    monsters.forEach((m) => audio.update(m, mix.active.has(m.id), mix.level(m)));
  }, [monsters]);
  useEffect(() => {
    if (!Object.keys(cooldowns).length) return;
    const timer = setInterval(() => {
      const now = Date.now();
      setClock(now);
      const next = Object.fromEntries(
        Object.entries(cooldownRef.current).filter(([, end]) => end > now)
      );
      if (Object.keys(next).length !== Object.keys(cooldownRef.current).length) {
        cooldownRef.current = next;
        setCooldowns(next);
      }
    }, 200);
    return () => clearInterval(timer);
  }, [cooldowns]);
  const getRemaining = (id) => Math.max(0, Math.ceil(((cooldowns[id] || 0) - clock) / 1000));
  function startCooldown(id) {
    const now = Date.now();
    const next = { ...cooldownRef.current, [id]: now + COOLDOWN };
    cooldownRef.current = next;
    setCooldowns(next);
    setClock(now);
  }
  function resetCooldowns() {
    cooldownRef.current = {};
    setCooldowns({});
  }
  function eggReady(id) {
    return (cooldownRef.current[id] || 0) <= Date.now();
  }

  useEffect(() => {
    bpmRef.current = bpm;
    audio.setTempo(bpm);
  }, [bpm]);
  useEffect(() => {
    fatigueRef.current = fatigue;
  }, [fatigue]);
  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);
  useEffect(() => {
    audio.updateMaster(master);
  }, [master]);
  useEffect(() => {
    audio.ui = uiSound;
  }, [uiSound]);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(snapshot()));
    } catch {}
  }, [
    monsters.map((m) => JSON.stringify({ ...m, energy: 0, sleep: 0 })).join(),
    bpm,
    master,
    fatigue,
  ]);
  function snapshot() {
    return {
      version: 3,
      monsters: monsters.map((m) => ({ ...m, energy: 100, sleep: 0 })),
      bpm,
      master,
      fatigue,
    };
  }
  useEffect(() => {
    if (!playing) {
      setStep(-1);
      setActive([]);
      stepRef.current = -1;
      animUntil.current.clear();
      return;
    }
    let cancelled = false,
      timer,
      nextAt = performance.now(),
      last = nextAt;
    audio.setTempo(bpmRef.current);
    const tick = () => {
      if (cancelled || clearingRef.current) return;
      const now = performance.now(),
        elapsed = Math.max(0, (now - last) / 1000);
      last = now;
      const s = (stepRef.current + 1) % 8;
      stepRef.current = s;
      setStep(s);
      const previous = monsRef.current,
        previousMix = audibleMix(previous);
      const next = previous.map((m) => {
        const t = typeOf(m);
        if (!fatigueRef.current) return m.sleep ? { ...m, energy: 100, sleep: 0 } : m;
        if (m.sleep > 0) {
          const rem = Math.max(0, m.sleep - elapsed);
          return { ...m, sleep: rem, energy: rem ? 100 * (1 - rem / t.rest) : 100 };
        }
        if (!previousMix.active.has(m.id)) return m;
        let hash = 0;
        for (const c of m.id) hash = (hash * 31 + c.charCodeAt(0)) | 0;
        const stamina = t.energy * (0.96 + (Math.abs(hash) % 13) / 100);
        const energy = Math.max(0, m.energy - (elapsed * 100) / stamina);
        return { ...m, energy, sleep: energy <= 0 ? t.rest : 0 };
      });
      monsRef.current = next;
      setMonsters(next);
      const mix = audibleMix(next),
        duration = 60 / bpmRef.current / 2;
      // One shared onset per step. Accent the beat while allowing offbeat parts to breathe.
      const onset = audio.ctx.currentTime + 0.025;
      next.forEach((m) => {
        const audible = mix.active.has(m.id);
        audio.update(m, audible, mix.level(m));
        if (!audible) {
          animUntil.current.delete(m.id);
          return;
        }
        const notes = m.pattern.filter((n) => Math.floor(n / 8) === s);
        if (notes.length) {
          const feel = stepFeel(typeOf(m), s);
          const velocity = feel.accent / Math.sqrt(notes.length);
          const noteLength = duration * feel.length;
          const noteOnset = onset + duration * feel.offset;
          notes.forEach((n) => audio.play(m, n % 8, noteOnset, noteLength, velocity));
          // Let a full six-frame gesture complete, instead of turning the atlas on/off each step.
          animUntil.current.set(
            m.id,
            now + Math.max((60 / bpmRef.current) * 1000, (noteLength + m.release) * 1000)
          );
        }
      });
      setActive(
        next
          .filter((m) => mix.active.has(m.id) && (animUntil.current.get(m.id) || 0) > now)
          .map((m) => m.id)
      );
      nextAt += duration * 1000;
      if (nextAt < performance.now() - 100) nextAt = performance.now() + duration * 1000;
      timer = setTimeout(tick, Math.max(8, nextAt - performance.now()));
    };
    tick();
    return () => {
      cancelled = true;
      clearTimeout(timer);
      monsRef.current.forEach((m) => audio.silence(m.id));
    };
  }, [playing]);
  const update = (id, change) =>
    !clearingRef.current &&
    setMonsters((old) => old.map((m) => (m.id === id ? { ...m, ...change } : m)));
  const updateChosen = (change) => chosen && update(chosen.id, change);
  async function preview(m, n) {
    if (clearingRef.current) return;
    try {
      await audio.ready();
      if (clearingRef.current || !monsRef.current.some((v) => v.id === m.id)) return;
      audio.update(m, true);
      const onset = audio.ctx.currentTime + 0.025;
      audio.play(m, n, onset, 0.22);
    } catch (e) {
      notify(e.message);
    }
  }
  async function play() {
    if (playing || clearingRef.current) return;
    const epoch = arrangementEpoch.current;
    try {
      await audio.ready();
      if (clearingRef.current || epoch !== arrangementEpoch.current) return;
      monsRef.current.forEach((m) => audio.bufferFor(m));
      setPlaying(true);
    } catch (e) {
      notify(e.message);
    }
  }
  async function stop() {
    setPlaying(false);
    if (recording) await finishRecord();
  }
  async function startRecord() {
    if (clearingRef.current) return;
    if (recording) return finishRecord();
    const epoch = arrangementEpoch.current;
    try {
      await audio.ready();
      if (clearingRef.current || epoch !== arrangementEpoch.current) return;
      await audio.recordStart();
      if (clearingRef.current || epoch !== arrangementEpoch.current) {
        await audio.recordStop();
        return;
      }
      setRecording(true);
      setPlaying(true);
      notify('Запись началась');
    } catch (e) {
      notify(e.message);
    }
  }
  async function finishRecord() {
    try {
      let blob = await audio.recordStop();
      setRecording(false);
      const ext = blob.type.includes('mp4') ? 'm4a' : blob.type.includes('ogg') ? 'ogg' : 'webm';
      download(blob, 'Monster-Jam.' + ext);
      notify('Аудиозапись сохранена');
    } catch (e) {
      setRecording(false);
      notify('Не удалось сохранить запись');
    }
  }
  function chooseEgg(id) {
    if (clearingRef.current) return;
    if (monsRef.current.length >= CAPACITY) {
      notify('На поляне больше нет свободного места');
      return;
    }
    if (!eggReady(id)) {
      notify(
        'Новое яйцо появится через ' +
          Math.ceil((cooldownRef.current[id] - Date.now()) / 1000) +
          ' сек.'
      );
      return;
    }
    setArmed((a) => (a === id ? null : id));
    if (tutorial === 1) setTutorial(2);
  }
  function place(id, x, y, move = false) {
    if (clearingRef.current) return;
    const type = typeOf(id);
    if (!type) return;
    const current = monsRef.current,
      existing = move ? current.find((m) => m.id === id) : null;
    if (move && !existing) return;
    if (!move && current.length >= CAPACITY) {
      notify('На поляне больше нет свободного места');
      return;
    }
    const error = canPlace(current, x, y, existing?.id);
    if (error) {
      notify(error);
      return;
    }
    if (existing) {
      update(id, { x, y });
      setSelected(id);
      setArmed(null);
      return;
    }
    if (!eggReady(type.id)) {
      notify('Яйцо ещё растёт. Подожди немного.');
      return;
    }
    const monster = createMonster(type, x, y),
      next = [...current, monster];
    setUndoMeadow(null);
    monsRef.current = next;
    setMonsters(next);
    startCooldown(type.id);
    setArmed(null);
    setSelected(monster.id);
    setHatch(type);
    setModal('hatch');
    hatchFromTour.current = tutorial === 2;
    audio
      .ready()
      .then(() => {
        if (clearingRef.current || !monsRef.current.some((v) => v.id === monster.id)) return;
        const mix = audibleMix(monsRef.current);
        audio.update(monster, true, mix.level(monster));
        if (!playingRef.current)
          audio.play(monster, type.sample ? 3 : 0, audio.ctx.currentTime + 0.014, 0.42, 0.74);
      })
      .catch(() => {});
  }
  function onCell(x, y) {
    if (clearingRef.current) return;
    if (armed) {
      place(armed, x, y);
      return;
    }
    if (tutorial === 2) {
      let t = TYPES.find((t) => eggReady(t.id));
      if (t) place(t.id, x, y);
      return;
    }
    if (chosen) {
      update(chosen.id, { x, y });
      notify(instanceName(chosen, monsters) + ' перемещён');
    }
  }
  function onDrag(e, id, kind) {
    if (clearingRef.current) {
      e.preventDefault();
      return;
    }
    if (kind === 'egg' && (full || !eggReady(id))) {
      e.preventDefault();
      notify(full ? 'На поляне больше нет свободного места' : 'Яйцо ещё растёт');
      return;
    }
    dragRef.current = { id, kind };
    e.dataTransfer.effectAllowed = kind === 'egg' ? 'copy' : 'move';
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.setData('application/x-monster-kind', kind);
    if (kind === 'egg') setArmed(id);
  }
  function onDrop(e, x, y) {
    e.preventDefault();
    let id = e.dataTransfer.getData('text/plain') || dragRef.current?.id,
      kind = e.dataTransfer.getData('application/x-monster-kind') || dragRef.current?.kind;
    if (id) place(id, x, y, kind === 'move');
    dragRef.current = null;
  }
  function remove(id) {
    const removed = monsRef.current.find((m) => m.id === id);
    if (clearingRef.current || !removed) return;
    const next = monsRef.current.filter((m) => m.id !== id);
    monsRef.current = next;
    audio.dispose(id);
    animUntil.current.delete(id);
    setActive((old) => old.filter((value) => value !== id));
    setMonsters(next);
    setSelected((old) => (old === id ? null : old));
    setArmed(null);
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const frame = removed.sleep > 0 ? 'sleep' : active.includes(id) ? 'play' : 'idle';
      setPopping((old) => [...old, { monster: removed, frame }]);
      const timer = setTimeout(() => {
        popTimers.current.delete(timer);
        setPopping((old) => old.filter((p) => p.monster.id !== id));
      }, POP_MS);
      popTimers.current.add(timer);
    }
    notify('Монстрик вернулся в ясли');
  }
  function clearMeadow() {
    const previous = monsRef.current;
    if (clearingRef.current || !previous.length) return;
    // Stop the performance first; allow an active recording to finish normally.
    clearingRef.current = true;
    arrangementEpoch.current++;
    setClearing(true);
    playingRef.current = false;
    stop();
    setUndoMeadow(previous);
    setArmed(null);
    setModal(null);
    setHatch(null);
    setTutorial(null);
    dragRef.current = null;
    animUntil.current.clear();
    setActive([]);
    previous.forEach((m) => audio.dispose(m.id));
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    clearTimer.current = setTimeout(
      () => {
        monsRef.current = [];
        setMonsters([]);
        setSelected(null);
        resetCooldowns();
        // A shared melody in the URL must not reappear after refreshing an emptied board.
        if (location.hash.startsWith('#jam='))
          history.replaceState(null, '', location.pathname + location.search);
        clearingRef.current = false;
        setClearing(false);
        notify('Поляна свободна! Собери новую мелодию');
      },
      reduced ? 30 : DEPARTURE_MS
    );
  }
  function undoClear() {
    if (clearingRef.current || monsRef.current.length || !undoMeadow) return;
    monsRef.current = undoMeadow;
    setMonsters(undoMeadow);
    setUndoMeadow(null);
    setArmed(null);
    setSelected(null);
    notify('Ансамбль вернулся на поляну');
  }
  function closeModal() {
    if (modal === 'hatch' && hatchFromTour.current) {
      setTutorial(3);
      hatchFromTour.current = false;
    }
    setModal(null);
  }
  function endTour() {
    setTutorial(null);
    try {
      localStorage.setItem('monster-jam-tour', '1');
    } catch {}
  }
  function nextTour() {
    if (tutorial === TOUR.length - 1) {
      endTour();
      return;
    }
    if (tutorial === 1 && !armed) {
      const t = TYPES.find((t) => eggReady(t.id));
      if (t) setArmed(t.id);
    }
    if (tutorial === 2) {
      if (!monsters.length) {
        notify('Сначала поставь яйцо на свободную клетку');
        return;
      }
      if (!chosen) setSelected(monsters[0].id);
    }
    setTutorial((n) => n + 1);
  }
  function save() {
    download(
      new Blob([JSON.stringify(snapshot(), null, 2)], { type: 'application/json' }),
      'Monster-Jam.json'
    );
    notify('Настройки композиции сохранены');
  }
  async function share() {
    const hash = btoa(unescape(encodeURIComponent(JSON.stringify(snapshot()))));
    const url = location.origin + location.pathname + '#jam=' + hash;
    try {
      await navigator.clipboard.writeText(url);
      notify('Ссылка на композицию скопирована');
    } catch {
      setModal('share');
      setShareUrl(url);
    }
  }
  const [shareUrl, setShareUrl] = useState('');
  async function importProject(e) {
    let f = e.target.files?.[0];
    if (!f || clearingRef.current) {
      e.target.value = '';
      return;
    }
    try {
      const data = validate(safeParse(await f.text()));
      if (!data) throw Error();
      if (clearingRef.current) {
        e.target.value = '';
        return;
      }
      arrangementEpoch.current++;
      setUndoMeadow(null);
      setPlaying(false);
      monsters.forEach((m) => audio.dispose(m.id));
      resetCooldowns();
      monsRef.current = data.monsters;
      setMonsters(data.monsters);
      setBpm(data.bpm);
      setMaster(data.master);
      setFatigue(data.fatigue);
      setSelected(null);
      setArmed(null);
      notify('Композиция загружена');
    } catch {
      notify('Этот файл не похож на композицию Monster Jam');
    }
    e.target.value = '';
  }
  function setAllEnergy() {
    setMonsters((old) => old.map((m) => ({ ...m, energy: 100, sleep: 0 })));
  }
  const onUiClick = (e) => {
    if (e.target.closest('button, input[type="checkbox"], input[type="range"], select'))
      audio.tap();
  };
  return (
    <div className="app" onClickCapture={onUiClick}>
      <Hatchery
        clearing={clearing}
        setSelected={setSelected}
        setArmed={setArmed}
        monsters={monsters}
        getRemaining={getRemaining}
        armed={armed}
        cooldowns={cooldowns}
        clock={clock}
        full={full}
        onDrag={onDrag}
        dragRef={dragRef}
        chooseEgg={chooseEgg}
        counts={counts}
        setTutorial={setTutorial}
        setModal={setModal}
      />
      <main
        className={
          'workspace ' + (panelMonster ? 'with-inspector ' : '') + (clearing ? 'is-clearing' : '')
        }
      >
        <Meadow
          playing={playing}
          clearing={clearing}
          monsters={monsters}
          full={full}
          step={step}
          clearMeadow={clearMeadow}
          armed={armed}
          dragRef={dragRef}
          onDrop={onDrop}
          notify={notify}
          onCell={onCell}
          selected={selected}
          active={active}
          bpm={bpm}
          onDrag={onDrag}
          setSelected={setSelected}
          setArmed={setArmed}
          remove={remove}
          popping={popping}
          undoMeadow={undoMeadow}
          undoClear={undoClear}
          chosen={chosen}
        />
        {panelMonster && (
          <Inspector
            key={panelMonster.id}
            monster={panelMonster}
            clearing={clearing || !chosen}
            displayName={chosen ? instanceName(chosen, monsters) : typeOf(panelMonster.id).name}
            update={updateChosen}
            onClose={() => setSelected(null)}
            onRemove={() => remove(panelMonster.id)}
            step={step}
            playing={playing}
            onPreview={preview}
            resetPattern={() =>
              updateChosen({ pattern: typeOf(panelMonster.id).base.map(([s, n]) => s * 8 + n) })
            }
          />
        )}
      </main>
      <Transport
        play={play}
        playing={playing}
        clearing={clearing}
        stop={stop}
        startRecord={startRecord}
        recording={recording}
        bpm={bpm}
        setBpm={setBpm}
        setModal={setModal}
        save={save}
        share={share}
        fileRef={fileRef}
        importProject={importProject}
      />
      {loading && <Loader progress={progress} />}
      {tutorial !== null && !loading && modal === null && (
        <Tutorial step={tutorial} next={nextTour} skip={endTour} selected={selected} />
      )}
      {modal === 'hatch' && hatch && <HatchDialog hatch={hatch} closeModal={closeModal} />}
      {modal === 'mixer' && (
        <MixerDialog
          closeModal={closeModal}
          master={master}
          setMaster={setMaster}
          monsters={monsters}
          update={update}
        />
      )}
      {modal === 'settings' && (
        <SettingsDialog
          closeModal={closeModal}
          uiSound={uiSound}
          setUiSound={setUiSound}
          fatigue={fatigue}
          setFatigue={setFatigue}
          setAllEnergy={setAllEnergy}
          notify={notify}
          setTutorial={setTutorial}
          monsters={monsters}
          clearing={clearing}
          clearMeadow={clearMeadow}
        />
      )}
      {modal === 'share' && <ShareDialog closeModal={closeModal} shareUrl={shareUrl} />}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
