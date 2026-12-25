// Shared by cli.js and video.js: song options, and never-overwrite file names.
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { LAYERS } from './engine/index.js';
import { FORMULAS, FORMULA_IDS } from './engine/formulas.js';
import { STYLE_IDS } from './engine/styles.js';
import { PRESET_NAMES, sanitizePreset } from './engine/presets.js';
import { ALL_SCALE_NAMES, TUNING_NAMES, METER_NAMES, CHORD_MOVES, MELODY_NAMES } from './engine/scales2.js';
import { BLOCK_TYPES } from './engine/blocks.js';

export const NUMERIC = ['length', 'bpm', 'density', 'range', 'variation', 'gust', 'pulse', 'swing', 'brightness', 'reverb', 'delay', 'binaural', 'binauralHz', 'energy', 'octave'];
export const SONG_HELP = `  --seed <n|text>      song seed (default: made from the clock and printed)
  --from <file.json>   load seed + settings saved beside an earlier song
  --bpm <60-140>  --key <A|F#|...>
  --density --range --variation --gust --pulse --swing --brightness --reverb --delay  <0-1>
  --binaural <0-100>   binaural amount (0 = off; headphones needed)
  --binauralHz <1-30>  binaural beat frequency in Hz (default 8)
  --formula <id|file.json>  song shape: ${FORMULA_IDS.join(', ')}, or a saved file (formulas/<name>.json)
  --style <id>         ${STYLE_IDS.join(', ')}
  --preset <name|file.json>  cultural preset (or an exported "My preset" file): ${PRESET_NAMES.join(', ')} (sets the next options unless you give them)
  --scale <name>       any of ${ALL_SCALE_NAMES.length} scales, see --list    --tuning <${TUNING_NAMES.join('|')}>
  --meter <${METER_NAMES.join('|')}>   --drone <off|sustain|tanpura>
  --chords <${Object.keys(CHORD_MOVES).join('|')}>   --voicing <tertian|open>
  --melody <${MELODY_NAMES.join('|')}>   --orn <0-1> ornaments
  --energy <0-1>       0.5 is neutral    --octave <-2..2>    --motif <A|B|C>
  --blocks "<n>:key=val,key=val;<n>:..."   per-block overrides, n = block number from 1 in the formula
                       keys: key transpose scale bpm ramp octave density range variation motif energy pulse swing
                       gust brightness reverb delay binaural style mute=arp+lead level.pad=0.5
                       e.g. --blocks "3:transpose=3,scale=major;4:bpm=100,ramp=1"
  --list               list formulas, styles and block types, then exit
  --mute <layers>      comma list from: ${LAYERS.join(', ')}
  --level <l=0.5,...>  per-layer level`;

// Flags that take no value.
export function parseArgs(argv, flags = []) {
  const opt = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') { opt.help = true; continue; }
    if (!a.startsWith('--')) throw new Error('Unexpected argument: ' + a);
    if (flags.includes(a.slice(2))) { opt[a.slice(2)] = true; continue; }
    if (i + 1 >= argv.length) throw new Error('Missing value for ' + a);
    opt[a.slice(2)] = argv[++i];
  }
  return opt;
}

export function jobFromOptions(opt) {
  let seed, settings = {};
  if (opt.from) {
    const j = JSON.parse(readFileSync(opt.from, 'utf8'));
    seed = j.seed; settings = j.settings || {};
  }
  if (opt.seed !== undefined) seed = isNaN(Number(opt.seed)) ? opt.seed : Number(opt.seed);
  if (seed === undefined) seed = Date.now() % 1000000;
  if (opt.orn !== undefined) settings.orn = Number(opt.orn);
  for (const k of NUMERIC) if (opt[k] !== undefined) settings[k] = Number(opt[k]);
  if (opt.key !== undefined) settings.key = opt.key;
  if (opt.scale !== undefined) settings.scale = opt.scale;
  if (opt.preset !== undefined && (opt.preset.endsWith('.json') || opt.preset.includes('/'))) { // an exported user preset file
    const f = sanitizePreset(JSON.parse(readFileSync(opt.preset, 'utf8')));
    const v = { ...f.values, ...(f.style ? { style: f.style } : {}) };
    for (const [k, x] of Object.entries(v)) if (settings[k] === undefined) settings[k] = x; // anything given on the command line or in --from wins
    opt = { ...opt, preset: 'custom' };
  }
  for (const k of ['style', 'motif', 'preset', 'tuning', 'meter', 'drone', 'chords', 'voicing', 'melody']) if (opt[k] !== undefined) settings[k] = opt[k];
  if (opt.formula !== undefined) {
    if (FORMULAS[opt.formula]) settings.formula = opt.formula;
    else {
      const f = JSON.parse(readFileSync(opt.formula, 'utf8'));
      settings.formula = f.name || 'custom'; settings.blocks = f.blocks; settings.loop = !!f.loop;
    }
  }
  if (opt.blocks !== undefined) {
    if (!settings.blocks) {
      const f = FORMULAS[settings.formula || 'classic'];
      if (!f) throw new Error('Unknown formula: ' + settings.formula);
      settings.blocks = f.blocks.map((b) => ({ ...b })); settings.loop = !!f.loop;
    }
    for (const part of opt.blocks.split(';').filter(Boolean)) {
      const [n, rest] = part.split(':');
      const b = settings.blocks[Number(n) - 1];
      if (!b) throw new Error(`--blocks: no block ${n} (the formula has ${settings.blocks.length})`);
      for (const kv of rest.split(',').filter(Boolean)) {
        const [k, v] = kv.split('=');
        if (k === 'mute') { b.mix = b.mix || {}; for (const l of v.split('+')) b.mix[l] = { ...b.mix[l], mute: true }; }
        else if (k.startsWith('level.')) { const l = k.slice(6); b.mix = b.mix || {}; b.mix[l] = { ...b.mix[l], level: Number(v) }; }
        else if (k === 'ramp') b.ramp = v === undefined || v === '1' || v === 'true';
        else if (['scale', 'motif', 'style', 'key', 'type'].includes(k)) b[k] = v;
        else b[k] = Number(v);
      }
    }
  }
  settings.mix = settings.mix || {};
  const mix = (l) => (settings.mix[l] = settings.mix[l] || {});
  for (const l of (opt.mute || '').split(',').filter(Boolean)) mix(l).mute = true;
  for (const kv of (opt.level || '').split(',').filter(Boolean)) { const [l, v] = kv.split('='); mix(l).level = Number(v); }
  return { seed, settings };
}

// base + ext, or base-2 + ext, ... never an existing file. Creates the folder.
export function freeName(base, exts) {
  let name = base, n = 2;
  while (exts.some((e) => existsSync(name + e))) name = `${base}-${n++}`;
  mkdirSync(dirname(name + exts[0]), { recursive: true });
  return name;
}

export function listText() {
  return 'Formulas:\n' + FORMULA_IDS.map((f) => `  ${f.padEnd(22)} ${FORMULAS[f].blocks.map((b) => b.type).join(' > ')}${FORMULAS[f].loop ? '  (loops)' : ''}`).join('\n')
    + '\nPresets:\n  ' + PRESET_NAMES.join(', ') + '\nScales:\n  ' + ALL_SCALE_NAMES.join(', ') + '\nStyles:\n  ' + STYLE_IDS.join(', ') + '\nBlock types:\n  ' + BLOCK_TYPES.join(', ');
}
