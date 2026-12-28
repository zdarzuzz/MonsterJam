import { DEFAULT_BPM } from '../data/monsters.js';
import { DEFAULT_MASTER, validate } from '../logic/ensemble.js';

export const KEY = 'monster-jam-v1';
export const safeParse = (s) => {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
};
export function loadInitial() {
  try {
    if (location.hash.startsWith('#jam=')) {
      const decoded = decodeURIComponent(escape(atob(location.hash.slice(5))));
      const x = validate(safeParse(decoded));
      if (x) return x;
    }
    const x = validate(safeParse(localStorage.getItem(KEY)));
    if (x) return x;
  } catch {}
  return { monsters: [], bpm: DEFAULT_BPM, master: DEFAULT_MASTER, fatigue: true };
}
export function download(blob, name) {
  const url = URL.createObjectURL(blob),
    a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
