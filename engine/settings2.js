// v2 settings: everything v1 has, plus style, formula/blocks, energy, octave and motif,
// and per-block overrides. Unset (null) controls are picked by the seed, drawing from the
// same random streams as v1 so the same seed gets the same key, scale and so on.
import { makeRng } from './rng.js';
import { SCALE_NAMES, keyToPc } from './theory.js';
import { AUTO, LAYERS } from './settings.js';
import { STYLES } from './styles.js';
import { BLOCK_TYPES } from './blocks.js';
import { FORMULAS } from './formulas.js';
import { ALL_SCALE_NAMES, TUNING_NAMES, METERS, METER_NAMES, CHORD_MOVES, VOICINGS, MELODY_STYLES } from './scales2.js';
import { PRESETS } from './presets.js';
import { hasBars, fixedLength } from './barlength.js';

// A job that sets none of these runs the frozen v1 engine, so old songs never change.
export const V2_KEYS = ['v', 'formula', 'blocks', 'style', 'energy', 'octave', 'motif', 'loop',
  'preset', 'tuning', 'meter', 'drone', 'chords', 'voicing', 'melody', 'orn'];
// A scale outside the original five also needs v2 (the frozen v1 engine only knows those five).
export const needsV2 = (settings) => !!settings && (V2_KEYS.some((k) => settings[k] !== undefined && settings[k] !== null)
  || (typeof settings.scale === 'string' && ALL_SCALE_NAMES.includes(settings.scale) && !SCALE_NAMES.includes(settings.scale)));
export const DRONES = ['off', 'sustain', 'tanpura'];

export const BLOCK_NUMERIC = ['density', 'range', 'variation', 'gust', 'pulse', 'swing', 'brightness', 'reverb', 'delay', 'energy'];
export const MOTIFS = ['auto', 'A', 'B', 'C'];

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const isNum = (v) => typeof v === 'number' && isFinite(v);
const num = (v, d, lo, hi) => (isNum(v) ? clamp(v, lo, hi) : d);

// Keeps only valid overrides. Anything missing or null means "follow the song".
export function cleanBlock(b) {
  if (!b || !BLOCK_TYPES.includes(b.type)) return null;
  const o = { type: b.type, weight: num(b.weight, 10, 1, 100) };
  if (isNum(b.bars) && b.bars >= 1) o.bars = Math.round(clamp(b.bars, 1, 300)); // build mode: an exact length in bars
  for (const k of BLOCK_NUMERIC) if (isNum(b[k])) o[k] = clamp(b[k], 0, 1);
  if (isNum(b.binaural)) o.binaural = clamp(b.binaural, 0, 100);
  if (isNum(b.bpm)) o.bpm = Math.round(clamp(b.bpm, 50, 320));
  if (b.ramp === true) o.ramp = true;
  if (isNum(b.octave)) o.octave = Math.round(clamp(b.octave, -2, 2));
  if (b.key !== undefined && b.key !== null) { const pc = keyToPc(b.key); if (pc !== null) o.key = pc; }
  if (isNum(b.transpose) && Math.round(b.transpose) !== 0) o.transpose = Math.round(clamp(b.transpose, -12, 12));
  if (ALL_SCALE_NAMES.includes(b.scale)) o.scale = b.scale;
  if (MOTIFS.includes(b.motif) && b.motif !== 'auto') o.motif = b.motif;
  if (STYLES[b.style]) o.style = b.style;
  if (b.mix && typeof b.mix === 'object') {
    for (const l of LAYERS) {
      const m = b.mix[l];
      if (!m || typeof m !== 'object') continue;
      const c = {};
      if (isNum(m.level)) c.level = clamp(m.level, 0, 1.5);
      if (typeof m.mute === 'boolean') c.mute = m.mute;
      if (Object.keys(c).length) (o.mix = o.mix || {})[l] = c;
    }
  }
  return o;
}

export function resolveSettings2(seed, rawInput = {}) {
  // A preset fills in settings the user has not set; explicit values always win.
  // 'custom' marks a user's own saved preset: its values are already in the settings, so only the loudness levelling applies.
  const preset = PRESETS[rawInput.preset] || rawInput.preset === 'custom' ? rawInput.preset : null;
  let input = rawInput;
  if (preset && preset !== 'custom') {
    input = { ...PRESETS[preset].values, style: PRESETS[preset].style };
    for (const [k, v] of Object.entries(rawInput)) if (v !== undefined && v !== null) input[k] = v;
  }
  const style = STYLES[input.style] ? input.style : 'aeolian-drift';
  const ST = STYLES[style];
  const rng = makeRng(seed, 'settings');
  const bpmAuto = rng.int(ST.bpm[0], ST.bpm[1]);
  const keyAuto = rng.int(0, 11);
  const scaleAuto = rng.pick(SCALE_NAMES);
  const out = { v: 2 };
  out.length = Math.round(num(input.length, 180, 10, 600) * 100) / 100;
  const meter = METERS[input.meter] ? input.meter : '4/4';
  out.bpm = input.bpm == null ? bpmAuto : Math.round(num(input.bpm, bpmAuto, METERS[meter].eighth ? 100 : 60, METERS[meter].eighth ? 320 : 140));
  const pc = input.key == null ? keyAuto : keyToPc(input.key);
  out.key = pc == null ? keyAuto : pc;
  out.scale = ALL_SCALE_NAMES.includes(input.scale) ? input.scale : scaleAuto;
  for (const [k, base] of Object.entries(AUTO)) {
    const [c, spread] = ST.auto[k] || base;
    const r = makeRng(seed, 'auto:' + k).range(-spread, spread);
    out[k] = isNum(input[k]) ? clamp(input[k], 0, 1) : clamp(c + r, 0, 1);
  }
  out.binaural = num(input.binaural, 0, 0, 100);
  out.binauralHz = num(input.binauralHz, 8, 1, 30);
  out.energy = num(input.energy, 0.5, 0, 1);
  out.octave = Math.round(num(input.octave, 0, -2, 2));
  out.motif = MOTIFS.includes(input.motif) ? input.motif : 'auto';
  out.style = style;
  out.preset = preset || 'none';
  out.tuning = TUNING_NAMES.includes(input.tuning) ? input.tuning : 'equal';
  out.meter = meter;
  out.drone = DRONES.includes(input.drone) ? input.drone : 'off';
  out.chords = CHORD_MOVES[input.chords] ? input.chords : 'auto';
  out.voicing = VOICINGS[input.voicing] ? input.voicing : 'tertian';
  out.melody = MELODY_STYLES[input.melody] ? input.melody : 'auto';
  out.orn = num(input.orn, 0, 0, 1);
  out.mix = {};
  for (const l of LAYERS) {
    const m = (input.mix && input.mix[l]) || {};
    out.mix[l] = { level: num(m.level, 0.8, 0, 1.5), mute: !!m.mute };
  }
  // The block list: explicit blocks win, otherwise the named formula.
  let blocks = Array.isArray(input.blocks) ? input.blocks.map(cleanBlock).filter(Boolean) : [];
  let formula = typeof input.formula === 'string' && input.formula ? input.formula : 'classic';
  let loop = input.loop === true;
  if (!blocks.length) {
    const f = FORMULAS[formula] || FORMULAS.classic;
    if (!FORMULAS[formula]) formula = 'classic';
    blocks = f.blocks.map(cleanBlock);
    loop = !!f.loop;
  }
  out.formula = formula;
  out.loop = loop;
  out.blocks = blocks;
  // Build mode (every block has a length in bars): with no length given, it follows from the blocks.
  if (input.length == null && hasBars(blocks)) out.length = Math.round(clamp(fixedLength(blocks, out.bpm, out.reverb, loop, METERS[meter].bpb), 10, 600) * 100) / 100;
  return out;
}
