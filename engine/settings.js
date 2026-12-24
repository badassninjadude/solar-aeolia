import { makeRng } from './rng.js';
import { SCALE_NAMES, keyToPc } from './theory.js';

export const LAYERS = ['harp', 'pad', 'arp', 'lead', 'bass', 'perc', 'binaural'];

// null = the seed picks a value near `center`, so different seeds get different
// character. The resolved value is what gets saved in the JSON.
export const AUTO = {
  density: [0.5, 0.3], range: [0.5, 0.3], variation: [0.6, 0.25], gust: [0.5, 0.3],
  pulse: [0.75, 0.2], swing: [0.15, 0.15], brightness: [0.5, 0.25], reverb: [0.5, 0.25], delay: [0.35, 0.2],
};

export const DEFAULTS = {
  length: 180,      // seconds (10 to 600). The WAV is exactly this long, tail included.
  bpm: null,        // 60 to 140; null = chosen by the seed
  key: null,        // 'A', 'F#', ...; null = chosen by the seed
  scale: null,      // minor, dorian, lydian, major, pentatonic; null = seed
  density: null, range: null, variation: null, gust: null,
  pulse: null, swing: null, brightness: null, reverb: null, delay: null,
  binaural: 0,      // 0 (off) to 100
  binauralHz: 8,    // beat frequency, 1 to 30 Hz
  mix: {
    harp: { level: 0.8, mute: false },
    pad: { level: 0.8, mute: false },
    arp: { level: 0.8, mute: false },
    lead: { level: 0.8, mute: false },
    bass: { level: 0.8, mute: false },
    perc: { level: 0.8, mute: false },
    binaural: { level: 0.8, mute: false },
  },
};

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const num = (v, d, lo, hi) => (typeof v === 'number' && isFinite(v) ? clamp(v, lo, hi) : d);

// Fills in everything the seed decides. The result is complete, so saving it
// next to a WAV lets the song be remade exactly.
export function resolveSettings(seed, input = {}) {
  const rng = makeRng(seed, 'settings');
  const bpmAuto = rng.int(72, 130);
  const keyAuto = rng.int(0, 11);
  const scaleAuto = rng.pick(SCALE_NAMES);
  const out = {};
  out.length = Math.round(num(input.length, 180, 10, 600) * 100) / 100;
  out.bpm = input.bpm == null ? bpmAuto : Math.round(num(input.bpm, bpmAuto, 60, 140));
  const pc = input.key == null ? keyAuto : keyToPc(input.key);
  out.key = pc == null ? keyAuto : pc;
  out.scale = SCALE_NAMES.includes(input.scale) ? input.scale : scaleAuto;
  for (const [k, [c, spread]] of Object.entries(AUTO)) {
    const r = makeRng(seed, 'auto:' + k).range(-spread, spread);
    out[k] = typeof input[k] === 'number' ? num(input[k], c, 0, 1) : clamp(c + r, 0, 1);
  }
  out.binaural = num(input.binaural, 0, 0, 100);
  out.binauralHz = num(input.binauralHz, 8, 1, 30);
  out.mix = {};
  for (const l of LAYERS) {
    const m = (input.mix && input.mix[l]) || {};
    out.mix[l] = { level: num(m.level, DEFAULTS.mix[l].level, 0, 1.5), mute: !!m.mute };
  }
  return out;
}
