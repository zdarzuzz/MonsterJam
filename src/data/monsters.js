export const NOTES = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'];
export const SCALE = [0, 2, 4, 5, 7, 9, 11, 12];
export const DEFAULT_BPM = 96;
// The pitched voices leave room for each other's attacks. Foley is a separate rhythmic layer.
// First half C major, second half A minor seventh; the pitches are original.
export const TYPES = [
  {
    id: 'gudun',
    name: 'Гудун',
    role: 'Басовые струны',
    desc: 'Гудит низкими бархатными нотами, водя смычком по струнам волшебной семенной коробочки.',
    hint: 'Тёплый деревянный бас',
    color: '#76aaca',
    sheet: 0,
    row: 0,
    oct: 2,
    wave: 'triangle',
    base: [
      [0, 0],
      [4, 5],
    ],
    a: 0.045,
    d: 0.2,
    s: 0.72,
    r: 0.24,
    volume: 0.76,
    wet: 0.12,
    hold: 1.75,
    energy: 64,
    rest: 13,
  },
  {
    id: 'pereliv',
    name: 'Перелив',
    role: 'Маримба',
    desc: 'Перебирает разноцветные пластинки деревянной маримбы. Каждый удар рассыпается мягкими звонкими нотами.',
    hint: 'Главная мелодия · тёплое дерево',
    color: '#f3c64e',
    sheet: 0,
    row: 1,
    oct: 4,
    wave: 'sine',
    base: [
      [0, 2],
      [2, 4],
      [4, 7],
      [6, 2],
    ],
    a: 0.004,
    d: 0.25,
    s: 0.28,
    r: 0.18,
    volume: 0.68,
    wet: 0.1,
    hold: 0.9,
    energy: 50,
    rest: 12,
  },
  {
    id: 'svistun',
    name: 'Крикун',
    role: 'Звериный возглас',
    desc: 'Набирает воздух в круглые щёки и выкрикивает своё собственное забавное «уа-а!». Это живой короткий голос, а не музыкальная нота.',
    hint: 'Природный голос · ответ в конце фразы',
    color: '#e58880',
    sheet: 0,
    row: 2,
    oct: 4,
    wave: 'sine',
    base: [[7, 3]],
    a: 0.006,
    d: 0.18,
    s: 0.84,
    r: 0.08,
    volume: 0.53,
    wet: 0.07,
    hold: 1.25,
    sample: 'call',
    energy: 48,
    rest: 11,
  },
  {
    id: 'shchipun',
    name: 'Щипун',
    role: 'Щипковые струны',
    desc: 'Четырьмя лапками перебирает упругие струны собственного хвоста.',
    hint: 'Мягкое арпеджио, как струны калимбы',
    color: '#a3b965',
    sheet: 1,
    row: 0,
    oct: 3,
    wave: 'triangle',
    base: [
      [1, 0],
      [3, 4],
      [5, 5],
      [7, 2],
    ],
    a: 0.004,
    d: 0.25,
    s: 0.24,
    r: 0.17,
    volume: 0.59,
    wet: 0.09,
    hold: 0.8,
    energy: 55,
    rest: 12,
  },
  {
    id: 'sheptun',
    name: 'Шептун',
    role: 'Шёпот и дыхание',
    desc: 'Шепчет тремя ртами едва слышное «ш-ш-х», словно шелест листьев. Его звук дышит, а не поёт по нотам.',
    hint: 'Воздушный шёпот · негромкая текстура',
    color: '#c2a1d9',
    sheet: 1,
    row: 1,
    oct: 3,
    wave: 'sine',
    base: [
      [1, 3],
      [5, 3],
    ],
    a: 0.025,
    d: 0.22,
    s: 0.7,
    r: 0.18,
    volume: 0.46,
    wet: 0.16,
    hold: 1.7,
    sample: 'whisper',
    energy: 70,
    rest: 15,
  },
  {
    id: 'zvonar',
    name: 'Звонарь',
    role: 'Колокольчики',
    desc: 'Раскачивает свои цветочные колокольчики. Светящиеся усики дрожат при каждом звоне.',
    hint: 'Редкие светлые акценты · маленькие колокольчики',
    color: '#e9ae56',
    sheet: 1,
    row: 2,
    oct: 5,
    wave: 'sine',
    base: [
      [3, 4],
      [5, 2],
    ],
    a: 0.003,
    d: 0.3,
    s: 0.2,
    r: 0.36,
    volume: 0.38,
    wet: 0.16,
    hold: 0.8,
    energy: 58,
    rest: 12,
  },
  {
    id: 'toptun',
    name: 'Топтун',
    role: 'Топот',
    desc: 'Топает огромными лапами-корнями. Под ногами глухо стучит земля и полая древесина.',
    hint: 'Глубокий природный пульс',
    color: '#8b9652',
    sheet: 2,
    row: 0,
    oct: 2,
    wave: 'sine',
    base: [
      [0, 3],
      [4, 3],
    ],
    a: 0.003,
    d: 0.22,
    s: 0.7,
    r: 0.09,
    volume: 0.75,
    wet: 0.05,
    hold: 0.85,
    sample: 'stomp',
    energy: 60,
    rest: 10,
  },
  {
    id: 'treskun',
    name: 'Трескун',
    role: 'Треск и щелчки',
    desc: 'Хлопает пластинками на лапах, словно ломаются сухие веточки и семенные коробочки.',
    hint: 'Сухой деревянный треск · ответ на топот',
    color: '#df745a',
    sheet: 2,
    row: 1,
    oct: 3,
    wave: 'triangle',
    base: [
      [2, 3],
      [6, 3],
    ],
    a: 0.002,
    d: 0.16,
    s: 0.67,
    r: 0.08,
    volume: 0.58,
    wet: 0.04,
    hold: 0.85,
    sample: 'crack',
    energy: 50,
    rest: 10,
  },
  {
    id: 'mahovik',
    name: 'Маховик',
    role: 'Шелест крыльев',
    desc: 'Порхает четырьмя пёстрыми крыльями — слышится сухое шуршание, будто крылья мотылька касаются листьев.',
    hint: 'Нежный ритмический шелест',
    color: '#86adce',
    sheet: 2,
    row: 2,
    oct: 4,
    wave: 'sine',
    base: [
      [1, 3],
      [3, 3],
      [5, 3],
      [7, 3],
    ],
    a: 0.003,
    d: 0.13,
    s: 0.48,
    r: 0.09,
    volume: 0.4,
    wet: 0.06,
    hold: 0.6,
    sample: 'wing',
    energy: 45,
    rest: 11,
  },
];
export const typeIdOf = (id) =>
  id && typeof id === 'object' ? id.type || String(id.id).split('~')[0] : String(id).split('~')[0];
export const typeOf = (id) => TYPES.find((t) => t.id === typeIdOf(id));
export function createMonster(
  type,
  x,
  y,
  id = type.id +
    '~' +
    (globalThis.crypto?.randomUUID?.() ||
      Date.now().toString(36) + '-' + Math.random().toString(36).slice(2))
) {
  return {
    id,
    type: type.id,
    x,
    y,
    pattern: type.base.map(([s, n]) => s * 8 + n),
    wave: type.wave,
    oct: type.oct,
    volume: type.volume,
    pan: Math.round(((x - 5.5) / 5.5) * 35) / 100,
    mute: false,
    solo: false,
    reverb: type.wet,
    delay: 0,
    resonance: 0.05,
    distortion: 0,
    attack: type.a,
    decay: type.d,
    sustain: type.s,
    release: type.r,
    energy: 100,
    sleep: 0,
  };
}
export function frequency(oct, note) {
  return 440 * Math.pow(2, ((oct + 1) * 12 + SCALE[note] - 69) / 12);
}
export function noteLabel(oct, n) {
  return NOTES[n] + (oct + (n === 7 ? 1 : 0));
}
export function voiceLabel(type, oct, n) {
  return type.sample ? 'Тембр ' + (n + 1) : noteLabel(oct, n);
}
// All performers share a light swing and alternating dynamics. No random note selection.
export function stepFeel(type, s) {
  const accent = type.sample
    ? type.id === 'mahovik'
      ? s % 4 === 1
        ? 0.7
        : 0.53
      : type.id === 'sheptun'
        ? 0.78
        : 1
    : s % 4 === 0
      ? 1
      : s % 2 === 0
        ? 0.85
        : 0.71;
  return { accent, offset: s % 2 ? 0.105 : 0, length: type.hold };
}
