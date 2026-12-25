// Cultural presets: one choice fills in scale, tuning, melody style, ornaments, drone, chord movement,
// meter and instrument style (which also sets the tempo range). Every value is an ordinary setting:
// anything the user sets explicitly wins over the preset, so all of it stays editable.
// These are stylised, simplified sketches of each tradition, not transcriptions. See the notes in each entry.
export const PRESETS = {
  japanese: {
    label: 'Japanese', style: 'world-japanese',
    desc: 'Hirajoshi scale, shakuhachi-like flute, koto-like plucks and a taiko-like drum. Sparse, spacious, with a held drone.',
    values: { scale: 'hirajoshi', tuning: 'equal', melody: 'sparse', orn: 0.5, drone: 'sustain', chords: 'static', voicing: 'open', meter: '4/4' },
    note: 'Real shakuhachi and koto pitch bends and free rhythm are only hinted at; the scale is a 12-tone equal approximation.',
  },
  chinese: {
    label: 'Chinese', style: 'world-chinese',
    desc: 'Pentatonic gong/yu mode, erhu-like bowed lead, guzheng-like plucks, steady drum.',
    values: { scale: 'chinese-yu', tuning: 'equal', melody: 'stepwise', orn: 0.5, drone: 'off', chords: 'stepwise', voicing: 'open', meter: '4/4' },
    note: 'Regional styles differ a great deal; this is a generic pentatonic sketch. Guzheng glides and erhu slides are approximated.',
  },
  persian: {
    label: 'Persian', style: 'world-persian',
    desc: 'Shur-like mode, ney-like flute, tar-like plucks and a zarb-like drum in a rolling 6/8.',
    values: { scale: 'shur', tuning: 'equal', melody: 'melismatic', orn: 0.7, drone: 'sustain', chords: 'static', voicing: 'open', meter: '6/8' },
    note: 'Koron and sori (about 60 cents flat / 40 cents sharp) are not used; the mode is rounded to 12-tone equal steps. Dastgah are far richer than a scale.',
  },
  arabic: {
    label: 'Arabic', style: 'world-arabic',
    desc: 'Bayati maqam with true quarter tones (tuned in just intonation), oud-like plucks, darbuka maqsum rhythm.',
    values: { scale: 'bayati', tuning: 'just', melody: 'melismatic', orn: 0.7, drone: 'sustain', chords: 'vamp', voicing: 'open', meter: '4/4' },
    note: 'A maqam is more than its scale (it has typical phrases and a path). Quarter-tone sizes differ by region and player; here they are exactly half a step.',
  },
  indian: {
    label: 'Indian', style: 'world-indian',
    desc: 'Raga Bhairav in just intonation over a tanpura drone, sitar-like melody with glides, a 16-count tabla cycle.',
    values: { scale: 'raga-bhairav', tuning: 'just', melody: 'raga', orn: 0.8, drone: 'tanpura', chords: 'static', voicing: 'open', meter: '16-beat' },
    note: 'No real gamaka (continuous microtonal ornament), no time-of-day rules, no alap/jor/jhala form. Tabla is a drum-synth sketch of teental.',
  },
  balkan: {
    label: 'Balkan folk', style: 'world-balkan',
    desc: 'Phrygian dominant scale, fiddle-like lead, tambura-like plucks, a limping 7/8 (2+2+3) rachenitsa dance.',
    values: { scale: 'phrygian-dominant', tuning: 'equal', melody: 'dance', orn: 0.6, drone: 'sustain', chords: 'vamp', voicing: 'open', meter: '7/8' },
    note: 'BPM counts eighth notes in this meter. Real Balkan music varies by region and uses its own tunings and ornaments.',
  },
  celtic: {
    label: 'Celtic', style: 'world-celtic',
    desc: 'Dorian mode, whistle-like lead with cuts and rolls, harp-like plucks, bodhran-like drum in a 6/8 jig.',
    values: { scale: 'dorian', tuning: 'equal', melody: 'jig', orn: 0.4, drone: 'sustain', chords: 'vamp', voicing: 'open', meter: '6/8' },
    note: 'Cuts and rolls are generic patterns, not a specific player. The Dorian choice and chord movement come from general knowledge.',
  },
  bluegrass: {
    label: 'Bluegrass', style: 'world-bluegrass',
    desc: 'Mixolydian-blues colour, fiddle-like lead, banjo-roll arpeggios, boom-chick bass, I-IV-V movement.',
    values: { scale: 'major-blues', tuning: 'equal', melody: 'fiddle', orn: 0.6, drone: 'off', chords: 'folk', voicing: 'tertian', meter: '2/4' },
    note: 'Banjo rolls are simplified; there is no real flatpicking or vocal. Tempo, blues notes and I-IV-V come from general knowledge.',
  },
  // ---- v0.12.0 ----
  flamenco: {
    label: 'Flamenco', style: 'world-flamenco',
    desc: 'Phrygian mode with the falling Andalusian cadence, nylon-string guitar strums on the accents of the 12-count compás, cajón and palmas.',
    values: { scale: 'flamenco', tuning: 'equal', melody: 'flamenco', orn: 0.6, drone: 'off', chords: 'andalusian', voicing: 'tertian', meter: 'compas' },
    note: 'Only the 3+3+2+2+2 count and its accents are modelled, not the palo (soleá, bulería and so on differ in tempo and where they start). No cante, no guitar techniques such as golpe or picado. The Andalusian cadence is a four-chord loop.',
  },
  klezmer: {
    label: 'Klezmer', style: 'world-klezmer',
    desc: 'Freygish mode, a sobbing clarinet, accordion pads and a duple oom-pah bass under a bulgar-style drum figure.',
    values: { scale: 'freygish', tuning: 'equal', melody: 'klezmer', orn: 0.7, drone: 'sustain', chords: 'descending', voicing: 'tertian', meter: '4/4' },
    note: 'Mode changes within a tune (a klezmer habit) are not modelled; neither are the krekhts "sob" and dreydlekh turns as played by a real clarinettist. The drum figure and bass pattern are from general knowledge, not a transcription.',
  },
  andean: {
    label: 'Andean', style: 'world-andean',
    desc: 'Minor pentatonic, a quena-like flute, charango strums on the huayno rhythm (long, short, short) and a bombo drum.',
    values: { scale: 'pentatonic', tuning: 'equal', melody: 'sparse', orn: 0.4, drone: 'sustain', chords: 'descending', voicing: 'open', meter: '2/4' },
    note: 'Sources disagree on where the huayno accent falls; this uses the long-short-short grouping. No zampoña interlocking (siku) and no sung part. The charango is a plucked-string sketch.',
  },
  'west-african': {
    label: 'West African', style: 'world-westafrican',
    desc: 'The standard seven-stroke bell pattern, interlocking mbira-like tines, a kora-like harp-lute and low and high drums.',
    values: { scale: 'sahel-pentatonic', tuning: 'scale', melody: 'dance', orn: 0.3, drone: 'off', chords: 'vamp', voicing: 'open', meter: 'bell-12' },
    note: 'West Africa is many traditions: this blends the Ewe bell pattern, Mande kora and Shona-style mbira into one sketch. No polyrhythm beyond the bell and a two-drum part. The tuning offsets are approximate.',
  },
  'gamelan-slendro': {
    label: 'Gamelan (slendro)', style: 'world-gamelan',
    desc: 'Five near-equal steps tuned to measured Javanese slendro, with paired, slightly detuned metal bars, a gong each bar and a soft kendang.',
    values: { scale: 'slendro', tuning: 'scale', melody: 'sparse', orn: 0.2, drone: 'off', chords: 'static', voicing: 'open', meter: '4/4' },
    note: 'Real gamelan builds its sets around layered melodic roles and a gong cycle (colotomy) that is not modelled; this keeps one gong per bar. The slendro numbers are an average of many sets; each real gamelan is tuned differently.',
  },
  'gamelan-pelog': {
    label: 'Gamelan (pelog)', style: 'world-gamelan',
    desc: 'Seven unequal pelog notes with their own tuning, paired metal bars, gong and kendang.',
    values: { scale: 'pelog', tuning: 'scale', melody: 'sparse', orn: 0.2, drone: 'off', chords: 'static', voicing: 'open', meter: '4/4' },
    note: 'The pelog cents are representative round figures (no single set is typical). The pathet (mode) rules that choose five of the seven notes are not modelled; try the "pelog bem" scale for a five-note subset.',
  },
  nordic: {
    label: 'Nordic', style: 'world-nordic',
    desc: 'A 3/4 polska with stressed first and third beats, a nyckelharpa-like fiddle over drone strings, kantele-like plucks and a foot stamp.',
    values: { scale: 'nordic-neutral', tuning: 'equal', melody: 'stepwise', orn: 0.35, drone: 'sustain', chords: 'vamp', voicing: 'open', meter: '3/4' },
    note: 'The neutral third and the beat stress are general knowledge (I found no source for specific modes). Real polskor are asymmetric (uneven beats); this one is even. A kantele is Finnish, a nyckelharpa Swedish: both are used here as generic Nordic colour.',
  },
  korean: {
    label: 'Korean', style: 'world-korean',
    desc: 'Pyeongjo pentatonic, a daegeum-like flute, gayageum-like plucks with deep vibrato and a janggu hourglass drum in a 12-beat jungmori cycle.',
    values: { scale: 'pyeongjo', tuning: 'equal', melody: 'sparse', orn: 0.6, drone: 'sustain', chords: 'static', voicing: 'open', meter: '12/8' },
    note: 'Scholars disagree on the exact notes of the jo (modes), and a jo is defined by its bending and ornaments (sigimsae) more than its notes: both are only hinted at. The janggu part is a plain group-of-three pattern, not a real jangdan.',
  },
  'delta-blues': {
    label: 'Delta blues', style: 'world-delta',
    desc: 'Blues scale over dominant chords, bottleneck-slide guitar with glides to the blue notes, a fingerpicked shuffle and a stomped beat.',
    values: { scale: 'delta-blues', tuning: 'equal', melody: 'bluesy', orn: 0.6, drone: 'off', chords: 'blues', voicing: 'open', meter: '12/8' },
    note: 'Chords are open (root and fifth, no third), so the blue third in the melody does not clash with a major chord. The 12-bar form is not followed: an 8-bar phrase of I - IV - I - V stands in for it. No lyrics or voice, no real slide intonation (the blue notes are fixed equal-tempered pitches).',
  },
};
export const PRESET_NAMES = Object.keys(PRESETS);

// ---- user presets: the person's own saved settings (browser storage, or an exported JSON file) ----
// File format: {"kind": "solar-aeolia-preset", "name": "...", "desc": "...", "style": "<style id>", "values": {settings}}
// Only known controls with valid values are kept, so a hand-edited or imported file cannot break a render.
import { ALL_SCALE_NAMES, TUNING_NAMES, METER_NAMES, CHORD_MOVES, VOICINGS, MELODY_STYLES } from './scales2.js';
import { STYLES } from './styles.js';
import { LAYERS } from './settings.js';
import { keyToPc } from './theory.js';
const PICK = { scale: ALL_SCALE_NAMES, tuning: TUNING_NAMES, meter: METER_NAMES, drone: ['off', 'sustain', 'tanpura'],
  chords: Object.keys(CHORD_MOVES), voicing: Object.keys(VOICINGS), melody: Object.keys(MELODY_STYLES), motif: ['A', 'B', 'C', 'auto'] };
const RANGE = { orn: [0, 1], density: [0, 1], range: [0, 1], variation: [0, 1], gust: [0, 1], pulse: [0, 1], swing: [0, 1], brightness: [0, 1],
  reverb: [0, 1], delay: [0, 1], energy: [0, 1], octave: [-2, 2], binaural: [0, 100], binauralHz: [1, 30], bpm: [50, 320] };
export function sanitizePreset(raw) {
  if (!raw || typeof raw !== 'object' || raw.kind !== 'solar-aeolia-preset' || !raw.values || typeof raw.values !== 'object') throw new Error('not a Solar Aeolia preset file');
  const name = String(raw.name ?? '').trim().slice(0, 60);
  if (!name) throw new Error('the preset has no name');
  const values = {};
  for (const [k, list] of Object.entries(PICK)) if (list.includes(raw.values[k])) values[k] = raw.values[k];
  for (const [k, [lo, hi]] of Object.entries(RANGE)) { const v = raw.values[k]; if (typeof v === 'number' && isFinite(v)) values[k] = Math.min(hi, Math.max(lo, v)); }
  if (raw.values.key !== undefined && raw.values.key !== null && keyToPc(raw.values.key) !== null) values.key = raw.values.key;
  if (raw.values.mix && typeof raw.values.mix === 'object') {
    const mix = {};
    for (const l of LAYERS) { const m = raw.values.mix[l]; if (!m || typeof m !== 'object') continue; const c = {};
      if (typeof m.level === 'number' && isFinite(m.level)) c.level = Math.min(1.5, Math.max(0, m.level));
      if (typeof m.mute === 'boolean') c.mute = m.mute;
      if (Object.keys(c).length) mix[l] = c; }
    if (Object.keys(mix).length) values.mix = mix;
  }
  const out = { kind: 'solar-aeolia-preset', name, desc: String(raw.desc ?? '').slice(0, 300), values };
  if (STYLES[raw.style]) out.style = raw.style;
  return out;
}
