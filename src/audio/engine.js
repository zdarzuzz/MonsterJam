import { frequency, typeIdOf, typeOf } from '../data/monsters.js';
import { makeTone, makeTexture } from './timbres.js';
import { assetUrl } from '../utils/assets.js';
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
function set(param, value, ctx) {
  param.setTargetAtTime(value, ctx.currentTime, 0.025);
}
function impulse(ctx, seconds = 1.75) {
  const length = (ctx.sampleRate * seconds) | 0,
    b = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    let a = b.getChannelData(c);
    for (let i = 0; i < length; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2.4);
  }
  return b;
}
function shape(amount) {
  let curve = new Float32Array(512),
    k = amount * 65;
  for (let i = 0; i < curve.length; i++) {
    let x = (i * 2) / (curve.length - 1) - 1;
    curve[i] = k > 0 ? Math.tanh(x * (1 + k)) / Math.tanh(1 + k) : x;
  }
  return curve;
}
class AudioEngine {
  constructor() {
    this.ctx = null;
    this.channels = new Map();
    this.recording = null;
    this.ui = true;
    this.masterValues = { volume: 0.72, reverb: 0.08, delay: 0 };
    this.buffers = new Map();
    this.samplePromise = null;
  }
  async ready() {
    if (!this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) throw new Error('В этом браузере нет Web Audio.');
      const c = (this.ctx = new C());
      this.master = c.createGain();
      this.master.gain.value = 0.72;
      this.limiter = c.createDynamicsCompressor();
      this.limiter.threshold.value = -16;
      this.limiter.ratio.value = 5;
      this.master.connect(this.limiter);
      this.limiter.connect(c.destination);
      this.capture = c.createMediaStreamDestination();
      this.limiter.connect(this.capture);
      this.premaster = c.createGain();
      this.premaster.connect(this.master);
      this.globalReverb = c.createConvolver();
      this.globalReverb.buffer = impulse(c, 1.35);
      this.globalReverbSend = c.createGain();
      this.globalReverbSend.gain.value = 0.08;
      this.premaster.connect(this.globalReverbSend).connect(this.globalReverb).connect(this.master);
      this.globalDelay = c.createDelay(1);
      this.globalDelay.delayTime.value = 0.27;
      this.globalDelaySend = c.createGain();
      this.globalDelaySend.gain.value = 0;
      this.premaster.connect(this.globalDelaySend).connect(this.globalDelay).connect(this.master);
      // Shared wet buses keep a crowded meadow lightweight, with separate level controls per performer.
      this.voiceReverb = c.createConvolver();
      this.voiceReverb.buffer = impulse(c, 1.1);
      this.voiceReverb.connect(this.premaster);
      this.voiceDelay = c.createDelay(1);
      this.voiceDelay.delayTime.value = 0.23;
      this.voiceFeedback = c.createGain();
      this.voiceFeedback.gain.value = 0.24;
      this.voiceDelay.connect(this.premaster);
      this.voiceDelay.connect(this.voiceFeedback).connect(this.voiceDelay);
      this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
      let n = this.noise.getChannelData(0);
      for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
      this.updateMaster(this.masterValues);
      this.samplePromise = this.loadSamples();
    }
    if (this.ctx.state === 'suspended') await this.ctx.resume();
    await this.samplePromise;
    return this.ctx;
  }
  // The five unpitched performers use original dry one-shot recordings generated for this project.
  async loadSamples() {
    const names = ['call', 'whisper', 'stomp', 'crack', 'wing'];
    await Promise.all(
      names.map(async (name) => {
        try {
          const response = await fetch(assetUrl('sounds/' + name + '.wav'));
          if (!response.ok) throw Error('Missing sample');
          const buffer = await this.ctx.decodeAudioData(await response.arrayBuffer());
          this.buffers.set('sample:' + name, buffer);
        } catch {
          this.buffers.set('sample:' + name, this.toBuffer(makeTexture(name)));
        }
      })
    );
  }
  toBuffer(data, rate = 32000) {
    const buffer = this.ctx.createBuffer(1, data.length, rate);
    buffer.copyToChannel(data, 0);
    return buffer;
  }
  bufferFor(m) {
    const t = typeOf(m);
    if (t.sample) {
      const key = 'sample:' + t.sample;
      if (!this.buffers.has(key)) this.buffers.set(key, this.toBuffer(makeTexture(t.sample)));
      return this.buffers.get(key);
    }
    const key = t.id + ':' + m.oct + ':' + m.wave;
    if (!this.buffers.has(key))
      this.buffers.set(key, this.toBuffer(makeTone(t.id, frequency(m.oct, 0), m.wave)));
    return this.buffers.get(key);
  }
  updateMaster(values) {
    this.masterValues = values;
    if (!this.ctx) return;
    set(this.master.gain, values.volume, this.ctx);
    set(this.globalReverbSend.gain, values.reverb * 0.55, this.ctx);
    set(this.globalDelaySend.gain, values.delay * 0.5, this.ctx);
  }
  channel(m) {
    if (this.channels.has(m.id)) return this.channels.get(m.id);
    const c = this.ctx,
      input = c.createGain(),
      filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 7500;
    const distortion = c.createWaveShaper();
    distortion.curve = shape(0);
    distortion.oversample = '2x';
    const volume = c.createGain(),
      pan = c.createStereoPanner ? c.createStereoPanner() : c.createGain();
    const dry = c.createGain();
    dry.gain.value = 0.85;
    input.connect(filter).connect(distortion).connect(volume).connect(pan);
    pan.connect(dry).connect(this.premaster);
    const wet = c.createGain(),
      send = c.createGain();
    pan.connect(wet).connect(this.voiceReverb);
    pan.connect(send).connect(this.voiceDelay);
    const ch = { input, filter, distortion, volume, pan, wet, send, dry, amount: 0 };
    this.channels.set(m.id, ch);
    return ch;
  }
  update(m, audible = true, level = 1) {
    if (!this.ctx) return;
    const c = this.ctx,
      ch = this.channel(m);
    set(ch.volume.gain, audible ? m.volume * 0.7 * level : 0, c);
    if (ch.pan.pan) set(ch.pan.pan, m.pan, c);
    set(ch.wet.gain, m.reverb * 0.52, c);
    set(ch.send.gain, m.delay * 0.3, c);
    set(ch.filter.Q, 0.7 + m.resonance * 13, c);
    set(ch.filter.frequency, 4500 + 7500 * (1 - m.resonance), c);
    if (Math.abs(ch.amount - m.distortion) > 0.015) {
      ch.amount = m.distortion;
      ch.distortion.curve = shape(m.distortion);
    }
  }
  silence(id) {
    let ch = this.channels.get(id);
    if (ch && this.ctx) set(ch.volume.gain, 0, this.ctx);
  }
  setTempo(bpm) {
    if (this.ctx && this.voiceDelay) set(this.voiceDelay.delayTime, 60 / bpm / 2, this.ctx);
  }
  dispose(id) {
    const ch = this.channels.get(id);
    if (!ch) return;
    this.silence(id);
    this.channels.delete(id);
    setTimeout(() => {
      for (const key of ['input', 'filter', 'distortion', 'volume', 'pan', 'wet', 'send', 'dry'])
        try {
          ch[key].disconnect();
        } catch {}
    }, 80);
  }
  play(m, note, time, duration, velocity = 1) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const c = this.ctx,
      ch = this.channel(m),
      kind = typeOf(m);
    const buffer = this.bufferFor(m);
    // A tiny deterministic ensemble spread (duplicates never drift off the beat).
    let hash = 0;
    for (const letter of m.id) hash = (Math.imul(hash, 31) + letter.charCodeAt(0)) | 0;
    const spread = ((Math.abs(hash) % 41) - 20) / 10;
    const rate = kind.sample
      ? Math.pow(2, ((note - 3) * 0.55 + (m.oct - kind.oct) * 1.3 + spread * 0.035) / 12)
      : (frequency(m.oct, note) / frequency(m.oct, 0)) * Math.pow(2, spread / 1200);
    const src = c.createBufferSource(),
      env = c.createGain();
    src.buffer = buffer;
    src.playbackRate.value = rate;
    const t = Math.max(c.currentTime + 0.008, time),
      available = buffer.duration / rate;
    const attack = Math.max(0.002, m.attack),
      decay = Math.max(0.008, m.decay),
      release = Math.max(0.015, m.release),
      sustain = clamp(m.sustain, 0.001, 1);
    // The whisper/cry/wood sample contains its own natural transient. ADSR shapes the sound
    // without artificially forcing an oscillator to sustain. Melodic tones retain full pitch control.
    const a = Math.min(attack, available * 0.55),
      d = Math.min(decay, Math.max(0.008, available - a - 0.012));
    const held = Math.max(a + d + 0.008, duration);
    const finish = t + held + release;
    const amp = 0.49 * clamp(velocity, 0.1, 1.2);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(amp, t + a);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0001, amp * sustain), t + a + d);
    env.gain.setValueAtTime(Math.max(0.0001, amp * sustain), t + held);
    env.gain.exponentialRampToValueAtTime(0.0001, finish);
    src.connect(env).connect(ch.input);
    src.start(t);
    if (finish < t + available) src.stop(finish + 0.003);
    src.onended = () => {
      try {
        src.disconnect();
        env.disconnect();
      } catch {}
    };
  }
  tap(force = false) {
    if (!this.ui && !force) return;
    this.ready()
      .then((c) => {
        const src = c.createBufferSource(),
          g = c.createGain();
        const b = this.buffers.get('sample:crack');
        if (!b) return;
        src.buffer = b;
        src.playbackRate.value = 1.6;
        let t = c.currentTime;
        g.gain.setValueAtTime(0.065, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
        src.connect(g).connect(c.destination);
        src.start(t);
        src.stop(t + 0.075);
        src.onended = () => {
          try {
            src.disconnect();
            g.disconnect();
          } catch {}
        };
      })
      .catch(() => {});
  }
  async recordStart() {
    await this.ready();
    if (!window.MediaRecorder) throw new Error('Запись не поддерживается браузером');
    let options = {};
    for (const mimeType of ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'])
      if (MediaRecorder.isTypeSupported(mimeType)) {
        options.mimeType = mimeType;
        break;
      }
    let rec = new MediaRecorder(this.capture.stream, options),
      chunks = [];
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    this.recording = { rec, chunks };
    rec.start(250);
  }
  recordStop() {
    return new Promise((resolve, reject) => {
      if (!this.recording) return reject(new Error('Записи нет'));
      let { rec, chunks } = this.recording;
      rec.onstop = () => {
        this.recording = null;
        resolve(new Blob(chunks, { type: rec.mimeType || 'audio/webm' }));
      };
      rec.onerror = reject;
      rec.stop();
    });
  }
}
export const audio = new AudioEngine();
