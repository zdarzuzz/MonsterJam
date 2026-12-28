// Original, acoustic-modelled tone generator for the four melodic monsters.
// Each modal bank represents a material (bowed wood, marimba, string, bell).
// Wave selection still changes the oscillator/excitation spectrum; it is not an inert control.
const TAU = Math.PI * 2;
const colour = {
  sine: [1, 0.73, 0.6, 0.48],
  triangle: [1, 0.92, 0.82, 0.62],
  sawtooth: [1, 1.28, 1.42, 1.53],
  square: [1, 0.65, 1.45, 0.78],
};
const SPECS = {
  gudun: {
    length: 2.6,
    attack: 0.055,
    modes: [
      [1, 1, 0.95],
      [2, 0.4, 0.86],
      [3, 0.25, 0.81],
      [4, 0.13, 0.78],
      [5, 0.072, 0.69],
      [6, 0.055, 0.68],
      [7, 0.027, 0.58],
      [8, 0.02, 0.54],
    ],
    noise: 0.05,
    noiseDecay: 0.1,
    kind: 'bow',
  },
  pereliv: {
    length: 1.8,
    attack: 0.002,
    modes: [
      [1, 1, 0.39],
      [4.0, 0.24, 0.048],
      [9.1, 0.058, 0.018],
      [2.0, 0.07, 0.17],
      [3.02, 0.024, 0.085],
    ],
    noise: 0.06,
    noiseDecay: 0.012,
    kind: 'wood',
  },
  shchipun: {
    length: 1.65,
    attack: 0.003,
    modes: [
      [1, 1, 0.34],
      [2.001, 0.58, 0.21],
      [3.003, 0.3, 0.15],
      [4.005, 0.18, 0.1],
      [5.01, 0.12, 0.068],
      [6.02, 0.07, 0.055],
      [7.03, 0.04, 0.04],
      [8.045, 0.025, 0.028],
    ],
    noise: 0.08,
    noiseDecay: 0.022,
    kind: 'string',
  },
  zvonar: {
    length: 2.15,
    attack: 0.002,
    modes: [
      [1, 1, 0.49],
      [2.002, 0.32, 0.28],
      [3.007, 0.14, 0.18],
      [4.03, 0.1, 0.12],
      [2.77, 0.061, 0.17],
      [5.42, 0.055, 0.06],
      [6.81, 0.031, 0.048],
    ],
    noise: 0.033,
    noiseDecay: 0.016,
    kind: 'bell',
  },
};
const seedRandom = (seed) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
  return ((seed >>> 0) / 4294967296) * 2 - 1;
};
const profile = (wave, index) => (colour[wave] || colour.sine)[Math.min(3, index)];
export function makeTone(type, frequency, wave = 'sine', rate = 32000) {
  const spec = SPECS[type];
  if (!spec) throw Error('Unknown melodic instrument');
  const samples = new Float32Array(Math.ceil(spec.length * rate));
  const random = seedRandom(Math.round(frequency * 71) + type.length * 429);
  let filtered = 0,
    prevNoise = 0;
  const partials = spec.modes
    .filter(([ratio]) => ratio * frequency < rate * 0.46)
    .map(([ratio, amplitude, decay], i) => ({
      omega: (TAU * ratio * frequency) / rate,
      amplitude: amplitude * profile(wave, i),
      damp: Math.exp(-1 / (decay * rate)),
      phase: random() * 0.2,
      env: 1,
    }));
  const bow = spec.kind === 'bow';
  const n = samples.length;
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    const excitation = Math.min(1, t / spec.attack);
    const vibrato = bow ? 0.27 * Math.sin(TAU * 4.4 * t) * Math.min(1, t / 0.35) : 0;
    let value = 0;
    for (let p = 0; p < partials.length; p++) {
      const h = partials[p];
      value += h.amplitude * h.env * Math.sin(h.phase + vibrato * (p + 1));
      h.phase += h.omega;
      h.env *= h.damp;
    }
    const noise = random();
    filtered = 0.9 * filtered + 0.1 * noise;
    // Real instruments have attack transients, breathing amplitude and a small body resonance.
    const rasp =
      spec.noise * (0.65 * filtered + 0.35 * (noise - prevNoise)) * Math.exp(-t / spec.noiseDecay);
    prevNoise = noise;
    const body = bow ? 1 + 0.032 * Math.sin(TAU * 3.1 * t) + 0.014 * Math.sin(TAU * 6.2 * t) : 1;
    value = excitation * (value * body + rasp);
    const endFade = Math.min(1, (n - i) / (rate * 0.045));
    samples[i] = value * endFade;
  }
  let peak = 0;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(samples[i]));
  const scale = 0.86 / Math.max(peak, 0.001);
  for (let i = 0; i < n; i++) samples[i] *= scale;
  return samples;
}
// Quiet local fallback when a device fails to decode a bundled one-shot.
export function makeTexture(kind, rate = 32000) {
  const duration = kind === 'whisper' ? 0.75 : kind === 'call' ? 0.43 : 0.34,
    n = Math.floor(duration * rate),
    samples = new Float32Array(n),
    random = seedRandom(kind.length * 989);
  let low = 0,
    band = 0,
    phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / rate,
      white = random();
    low = 0.955 * low + 0.045 * white;
    band = 0.78 * band + 0.22 * white;
    let y = 0;
    if (kind === 'whisper') {
      let breath = Math.sin((Math.PI * t) / duration) ** 1.5;
      y = (white * 0.43 + band * 0.57) * breath * (0.6 + 0.4 * Math.sin(TAU * 3 * t) ** 2);
    } else if (kind === 'call') {
      phase += (TAU * (170 + 110 * Math.sin((Math.PI * t) / duration))) / rate;
      y =
        (Math.sin(phase) + 0.36 * Math.sin(phase * 2) + 0.18 * Math.sin(phase * 3) + 0.12 * band) *
        0.5 *
        Math.sin((Math.PI * t) / duration) ** 1.25;
    } else if (kind === 'stomp') {
      phase += (TAU * (59 + 58 * Math.exp(-t * 38))) / rate;
      y = (0.65 * Math.sin(phase) + 0.35 * low) * Math.exp(-t * 16);
    } else if (kind === 'crack') {
      y = (white * 0.7 + band * 0.3) * Math.exp(-t * 28) * (1 + 0.3 * Math.sin(TAU * 50 * t));
    } else {
      y = (white - band) * Math.exp(-t * 15) * (0.5 + 0.5 * Math.sin(TAU * 21 * t) ** 2);
    }
    samples[i] = 0.79 * y * Math.min(1, t / 0.003, (duration - t) / 0.015);
  }
  return samples;
}
