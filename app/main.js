import { KEY_NAMES, SCALE_NAMES } from '../engine/theory.js';
import { LAYERS } from '../engine/settings.js';
import { encodeWav } from '../engine/wav.js';
import { VERSION } from '../engine/version.js';
import { STYLE_IDS } from '../engine/styles.js';
import { SCALES2, SCALE_GROUPS, ALL_SCALE_NAMES, TUNINGS, TUNING_NAMES, METERS, METER_NAMES, CHORD_MOVES, VOICINGS, MELODY_STYLES, MELODY_NAMES } from '../engine/scales2.js';
import { PRESETS, PRESET_NAMES } from '../engine/presets.js';
import { initUserPresets } from './userpresets.js';
import { makeFold } from './fold.js';
import { initTutorial } from './tutorial.js';
import { initBlocks, BLOCK_COLORS } from './blocks.js';
import { labelWithHelp, helpButton } from './help.js';

const $ = (id) => document.getElementById(id);
$('version').textContent = 'v' + VERSION;
const pct = (v) => Math.round(v * 100);

// ---- Control definitions ----
// auto: the seed may choose the value. lock: skipped by Randomize.
const GROUPS = [
  { name: 'Song', items: [
    { id: 'seed', type: 'seed', label: 'Seed' },
    { id: 'length', type: 'range', label: 'Length (s)', min: 10, max: 600, step: 1, def: 180, lock: true, fmt: (v) => v + ' s', number: true },
    { id: 'bpm', type: 'range', label: 'BPM', min: 60, max: 320, step: 1, def: 100, auto: true, fmt: (v) => v, number: true },
    { id: 'key', type: 'select', label: 'Key', options: KEY_NAMES, def: 'A', auto: true },
    { id: 'scale', type: 'select', label: 'Scale', options: ALL_SCALE_NAMES, rand: SCALE_NAMES, def: 'minor', auto: true, groups: scaleGroups(), names: (v) => SCALES2[v].label,
      describe: (v) => { const x = SCALES2[v]; return x ? `${x.group}: ${x.desc}` : ''; } },
  ] },
  { name: 'World', items: [
    { id: 'preset', type: 'select', label: 'Preset', options: ['none', ...PRESET_NAMES], def: 'none', lock: true, names: (v) => (v === 'none' ? 'None (my own settings)' : PRESETS[v].label),
      describe: (v) => (PRESETS[v] ? `${PRESETS[v].desc} Simplified: ${PRESETS[v].note}` : 'Choose one to fill in the controls below and the scale, style and tempo range. Every value stays editable.') },
    { id: 'tuning', type: 'select', label: 'Tuning', options: TUNING_NAMES, def: 'equal', lock: true, names: (v) => TUNINGS[v].label, describe: (v) => TUNINGS[v].desc },
    { id: 'meter', type: 'select', label: 'Meter', options: METER_NAMES, def: '4/4', lock: true, names: (v) => METERS[v].label, describe: (v) => METERS[v].desc },
    { id: 'drone', type: 'select', label: 'Drone', options: ['off', 'sustain', 'tanpura'], def: 'off', lock: true },
    { id: 'chords', type: 'select', label: 'Chords', options: Object.keys(CHORD_MOVES), def: 'auto', lock: true, names: (v) => CHORD_MOVES[v].label, describe: (v) => CHORD_MOVES[v].desc },
    { id: 'voicing', type: 'select', label: 'Voicing', options: Object.keys(VOICINGS), def: 'tertian', lock: true, names: (v) => (v === 'open' ? 'Open (root, fifth, octave)' : 'Tertian (stacked thirds)'), describe: (v) => VOICINGS[v] },
    { id: 'melody', type: 'select', label: 'Melody style', options: MELODY_NAMES, def: 'auto', lock: true, names: (v) => MELODY_STYLES[v].label, describe: (v) => MELODY_STYLES[v].desc },
    { id: 'orn', type: 'range', label: 'Ornaments', min: 0, max: 1, step: 0.01, def: 0, lock: true, fmt: pct },
  ] },
  { name: 'Style', v2: true, items: [
    { id: 'style', type: 'select', label: 'Style', options: STYLE_IDS, def: 'aeolian-drift' },
    { id: 'energy', type: 'range', label: 'Energy', min: 0, max: 1, step: 0.01, def: 0.5, fmt: pct },
    { id: 'octave', type: 'range', label: 'Octave', min: -2, max: 2, step: 1, def: 0, fmt: (v) => v },
    { id: 'motif', type: 'select', label: 'Motif', options: ['auto', 'A', 'B', 'C'], def: 'auto' },
  ] },
  { name: 'Binaural', items: [
    { id: 'binaural', type: 'range', label: 'Amount', min: 0, max: 100, step: 1, def: 0, lock: true, fmt: (v) => v },
    { id: 'binauralHz', type: 'range', label: 'Beat (Hz)', min: 1, max: 30, step: 0.5, def: 8, lock: true, fmt: (v) => v + ' Hz' },
  ] },
  { name: 'Melody', items: ['density', 'range', 'variation'].map(unit) },
  { name: 'Feel', items: [['gust', 'Wind / gust'], ['pulse', 'Pulse'], ['swing', 'Swing'], ['brightness', 'Brightness'], ['reverb', 'Reverb'], ['delay', 'Delay']].map(unit) },
];
function scaleGroups() { return SCALE_GROUPS.map((g) => ({ name: g.name || g, options: ALL_SCALE_NAMES.filter((n) => SCALES2[n].group === (g.name || g)) })); }
const WORLD_IDS = ['preset', 'tuning', 'meter', 'drone', 'chords', 'voicing', 'melody', 'orn'];
function unit(x) {
  const [id, label] = Array.isArray(x) ? x : [x, x[0].toUpperCase() + x.slice(1)];
  return { id, type: 'range', label, min: 0, max: 1, step: 0.01, def: 0.5, auto: true, fmt: pct };
}

const state = {};   // id -> {value, auto, lock}
const mix = {};     // layer -> {level, mute}
const els = {};     // id -> {input, val, autoBox, lockBox, row}
let last = null;    // last render result
let worker = null;
let dirty = false;
const folds = {};   // section name -> fold handle (open/close what is shown; never touches settings)
const OPEN_BY_DEFAULT = ['Song', 'World']; // the rest are collapsed until opened; the choice is remembered (aeolian.ui.v1)

function build() {
  const root = $('controls');
  for (const g of GROUPS) {
    const fs = document.createElement('fieldset');
    if (g.v2) fs.id = 'v2group';
    fs.innerHTML = `<legend>${g.name}</legend><div class="row"><span></span><span></span><span></span><span class="head">auto</span><span class="head">lock</span></div>`;
    for (const c of g.items) {
      state[c.id] = { value: c.type === 'seed' ? randomSeed() : c.def, auto: !!c.auto, lock: !!c.lock || c.type === 'seed' && false };
      fs.append(row(c));
    }
    root.append(fs);
    folds[g.name] = makeFold({ box: fs, head: fs.querySelector('legend'), bodyNodes: [...fs.children].filter((n) => n.tagName !== 'LEGEND'), id: g.name.toLowerCase(), defaultOpen: OPEN_BY_DEFAULT.includes(g.name) });
  }
  const fs = document.createElement('fieldset');
  fs.innerHTML = '<legend>Mix</legend>';
  for (const l of LAYERS) {
    mix[l] = { level: 0.8, mute: false };
    const r = document.createElement('div'); r.className = 'row mix';
    r.innerHTML = `<span class="lab"><label>${l}</label></span><input type="range" min="0" max="1.5" step="0.05" value="0.8"><span class="val">0.80</span><label class="chk"><input type="checkbox"> mute</label>`;
    const [labCell, rng, val, mute] = r.children; labCell.append(helpButton('mix.' + l));
    rng.oninput = () => { mix[l].level = Number(rng.value); val.textContent = mix[l].level.toFixed(2); markDirty(); };
    mute.firstElementChild.onchange = (e) => { mix[l].mute = e.target.checked; markDirty(); };
    els['mix.' + l] = { rng, val, mute: mute.firstElementChild };
    fs.append(r);
  }
  root.append(fs);
  folds.Mix = makeFold({ box: fs, head: fs.querySelector('legend'), bodyNodes: [...fs.children].filter((n) => n.tagName !== 'LEGEND'), id: 'mix', defaultOpen: false });
}

function row(c) {
  const r = document.createElement('div'); r.className = 'row';
  const label = document.createElement('label'); label.textContent = c.label; r.append(labelWithHelp(label, c.id));
  let input;
  if (c.type === 'seed') { input = document.createElement('input'); input.type = 'text'; }
  else if (c.type === 'select') {
    input = document.createElement('select');
    const nm = (o) => (c.names ? c.names(o) : o);
    if (c.groups) for (const g of c.groups) { const og = document.createElement('optgroup'); og.label = g.name; for (const o of g.options) og.append(new Option(nm(o), o)); input.append(og); }
    else for (const o of c.options) input.add(new Option(nm(o), o));
  }
  else { input = document.createElement('input'); input.type = 'range'; input.min = c.min; input.max = c.max; input.step = c.step; }
  let val = document.createElement('span'); val.className = 'val';
  let numBox = null;
  if (c.number) { // type-in box beside the slider, synced both ways
    numBox = document.createElement('input'); numBox.type = 'number'; numBox.className = 'numbox';
    numBox.min = c.min; numBox.max = c.max; numBox.step = c.step; val = numBox;
  }
  const st0 = state[c.id];
  const autoBox = document.createElement('input'); autoBox.type = 'checkbox'; autoBox.title = 'Let the seed choose';
  const lockBox = document.createElement('input'); lockBox.type = 'checkbox'; lockBox.title = 'Randomize skips this control';
  const a = document.createElement('span'); a.className = 'chk'; if (c.auto) a.append(autoBox);
  const k = document.createElement('span'); k.className = 'chk'; k.append(lockBox);
  if (c.type === 'range') r.append(input, val, a, k);
  else { input.style.gridColumn = 'span 2'; r.append(input, a, k); } // text and dropdown fields get the extra width
  if (c.type === 'seed') {
    const dice = document.createElement('button'); dice.textContent = '🎲'; dice.title = 'Random seed (does not render)';
    dice.style.padding = '2px 6px';
    dice.onclick = () => { st0.value = randomSeed(); show('seed'); markDirty(); save(); };
    a.append(dice);
  }
  els[c.id] = { input, val, numBox, autoBox, lockBox, row: r, def: c };
  if (c.describe) { const d = document.createElement('div'); d.className = 'note desc'; d.style.gridColumn = '1 / -1'; r.append(d); els[c.id].desc = d; }
  const st = state[c.id];
  if (numBox) {
    const take = (final) => {
      let v = Number(numBox.value);
      if (numBox.value === '' || !isFinite(v)) { if (final) show(c.id); return; }
      if (!final && (v < c.min || v > c.max)) return; // let the person finish typing
      v = Math.min(c.max, Math.max(c.min, Math.round(v / c.step) * c.step));
      st.value = v;
      if (c.auto) { st.auto = false; autoBox.checked = false; }
      if (final) show(c.id); else { input.value = v; row.classList.remove('auto-on'); }
      markDirty();
    };
    const row = r;
    numBox.oninput = () => take(false);
    numBox.onchange = () => take(true);
  }
  input.oninput = input.onchange = () => {
    st.value = c.type === 'range' ? Number(input.value) : input.value;
    if (c.auto) { st.auto = false; autoBox.checked = false; }
    show(c.id); worldChanged(c.id); markDirty(); blocksUI.redraw();
  };
  autoBox.onchange = () => { st.auto = autoBox.checked; if (st.auto && last) applyResolved(last.settings, c.id); show(c.id); markDirty(); };
  lockBox.onchange = () => { st.lock = lockBox.checked; save(); };
  lockBox.checked = st.lock; autoBox.checked = st.auto;
  show(c.id);
  return r;
}

function show(id) {
  const { input, val, row, def: c } = els[id], st = state[id];
  input.value = st.value;
  if (c.type === 'range') { if (els[id].numBox) els[id].numBox.value = st.value; else val.textContent = c.fmt(st.value); }
  row.classList.toggle('auto-on', !!st.auto);
  if (c.describe && els[id].desc) els[id].desc.textContent = c.describe(st.value);
}

function randomSeed() { return Math.floor(Math.random() * 1e6); }
function parseSeed(v) { return v !== '' && !isNaN(Number(v)) ? Number(v) : String(v); }

// ---- World controls: presets, tunings, meters and the extra scales run on the v2 engine ----
let customActive = false; // a "My preset" is in use: the engine levels the loudness as it does for built-in presets
function worldActive() {
  if (customActive) return true;
  if (state.scale && !state.scale.auto && !SCALE_NAMES.includes(state.scale.value)) return true;
  return WORLD_IDS.some((id) => state[id].value !== els[id].def.def);
}
function applyPreset(name) {
  const p = PRESETS[name]; if (!p) return;
  const set = { ...p.values, style: p.style };
  for (const [k, v] of Object.entries(set)) {
    if (!state[k]) continue;
    state[k].value = v;
    if (els[k].def.auto) { state[k].auto = false; els[k].autoBox.checked = false; }
    show(k);
  }
  // the tempo comes from the preset's style unless the person has set it
  state.bpm.auto = true; els.bpm.autoBox.checked = true; show('bpm');
}
function worldChanged(id) {
  if (id === 'preset') { customActive = false; applyPreset(state.preset.value); }
  if (id === 'scale' || WORLD_IDS.includes(id)) { if (worldActive()) blocksUI.forceV2(); }
}

// ---- Settings <-> state ----
function collect() {
  if (worldActive()) blocksUI.forceV2();
  const settings = { mix: JSON.parse(JSON.stringify(mix)) };
  if (customActive) settings.preset = 'custom';
  for (const g of GROUPS) for (const c of g.items) {
    if (c.type === 'seed' || (g.v2 && !blocksUI.isV2())) continue;
    if (WORLD_IDS.includes(c.id) && !blocksUI.isV2()) continue;
    const st = state[c.id];
    if (c.auto && st.auto) continue; // left unset: the seed decides
    settings[c.id] = c.id === 'key' ? st.value : st.value;
  }
  if (customActive) settings.preset = 'custom';
  Object.assign(settings, blocksUI.collect());
  if (blocksUI.build()) delete settings.length; // build mode: the blocks decide
  return { seed: parseSeed(String(state.seed.value)), settings };
}

function apply(seed, settings, { explicit }) {
  customActive = settings.preset === 'custom';
  state.seed.value = seed; show('seed');
  for (const g of GROUPS) for (const c of g.items) {
    if (c.type === 'seed') continue;
    let v = settings[c.id];
    if (v == null) continue;
    if (c.id === 'preset' && v === 'custom') continue;
    if (c.id === 'key' && typeof v === 'number') v = KEY_NAMES[v];
    state[c.id].value = v;
    if (c.auto && explicit) { state[c.id].auto = false; els[c.id].autoBox.checked = false; }
    show(c.id);
  }
  // A job that names a preset but leaves values out (for example just {preset:'klezmer'}) means "the preset's values", as the
  // engine reads it. Fill those in the way choosing the preset does, so the app renders the same song as the command line.
  const pr = PRESETS[settings.preset], pset = pr ? { ...pr.values, style: pr.style } : {};
  for (const [k, v] of Object.entries(pset)) {
    if (settings[k] != null || !state[k]) continue;
    state[k].value = v;
    if (els[k].def.auto) { state[k].auto = false; els[k].autoBox.checked = false; }
    show(k);
  }
  for (const id of WORLD_IDS) if (settings[id] == null && !(id in pset)) { state[id].value = els[id].def.def; show(id); }
  blocksUI.apply(settings); syncV2(); syncBuild();
  for (const l of LAYERS) {
    const m = settings.mix && settings.mix[l];
    if (!m) continue;
    mix[l] = { level: m.level, mute: !!m.mute };
    els['mix.' + l].rng.value = m.level; els['mix.' + l].val.textContent = m.level.toFixed(2); els['mix.' + l].mute.checked = !!m.mute;
  }
}

// Show what the seed chose for controls left on auto.
function applyResolved(settings, only) {
  for (const g of GROUPS) for (const c of g.items) {
    if (!c.auto || (only && c.id !== only)) continue;
    if (!state[c.id].auto) continue;
    let v = settings[c.id];
    if (c.id === 'key') v = KEY_NAMES[v];
    state[c.id].value = v; show(c.id);
  }
}

// ---- Render ----
function render() {
  const prob = blocksUI.problem();
  if (prob) { $('status').textContent = prob; return; }
  if (worker) worker.terminate();
  stopPlayback();
  worker = new Worker('./worker.js', { type: 'module' });
  const job = collect();
  $('render').disabled = true;
  $('progress').hidden = false; $('progress').value = 0;
  $('status').textContent = 'Rendering…';
  const t0 = performance.now();
  worker.onmessage = (e) => {
    const m = e.data;
    if (m.type === 'progress') { $('progress').value = m.fraction; $('status').textContent = `Rendering ${m.stage}…`; }
    else if (m.type === 'error') { $('status').textContent = 'Error: ' + m.message; done(); }
    else if (m.type === 'done') {
      last = m; loopNote(); applyResolved(m.settings);
      if (blocksUI.build()) { state.length.value = m.settings.length; show('length'); } blocksUI.setInfo(m.info, m.settings); blocksUI.redraw();
      dirty = false; $('stale').hidden = true;
      const secs = ((performance.now() - t0) / 1000).toFixed(1);
      $('status').textContent = `Rendered in ${secs} s: ${m.settings.bpm} bpm, ${KEY_NAMES[m.settings.key]} ${m.settings.scale}.`;
      for (const id of ['play', 'stop', 'dlWav', 'dlJson']) $(id).disabled = false;
      drawTimeline(); updateTime();
      if (location.search.includes('hash')) { // self-check: compare with `sha256sum` of the CLI's WAV
        crypto.subtle.digest('SHA-256', encodeWav(m.left, m.right, m.sampleRate)).then((d) => {
          document.title = 'sha256 ' + [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, '0')).join('');
        });
      }
      done();
      startPlayback(0);
    }
  };
  worker.onerror = (e) => { $('status').textContent = 'Worker error: ' + e.message; done(); };
  worker.postMessage(job);
  function done() { $('render').disabled = false; $('progress').hidden = true; }
}

function markDirty() { dirty = true; if (last) $('stale').hidden = false; save(); }

// ---- Remember controls across reloads (browser storage, this page only) ----
// Key keeps its old name so settings saved before the rename still load.
const STORE = 'aeolian.controls.v1';
function save() {
  try { localStorage.setItem(STORE, JSON.stringify({ state, mix, blocks: blocksUI.dump() })); } catch {}
}
function restore() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (!s) return;
    if (s.blocks) blocksUI.load(s.blocks);
    for (const id of Object.keys(state)) {
      if (!s.state || !s.state[id]) continue;
      const o = s.state[id];
      state[id].value = o.value; state[id].auto = !!o.auto && !!els[id].def.auto; state[id].lock = !!o.lock;
      els[id].autoBox.checked = state[id].auto; els[id].lockBox.checked = state[id].lock; show(id);
    }
    for (const l of LAYERS) {
      const m = s.mix && s.mix[l]; if (!m) continue;
      mix[l] = { level: m.level, mute: !!m.mute };
      els['mix.' + l].rng.value = m.level; els['mix.' + l].val.textContent = m.level.toFixed(2); els['mix.' + l].mute.checked = !!m.mute;
    }
  } catch {}
}

// ---- Playback ----
let ac = null, src = null, startedAt = 0, offset = 0, playing = false;
function duration() { return last ? last.left.length / last.sampleRate : 0; }
const loopOn = () => $('loopSong').checked;
function position() {
  if (!playing) return offset;
  const t = offset + ac.currentTime - startedAt, d = duration();
  return loopOn() && d > 0 ? t % d : Math.min(d, t);
}
function startPlayback(at) {
  if (!last) return;
  ac = ac || new AudioContext({ sampleRate: last.sampleRate });
  if (ac.state === 'suspended') ac.resume();
  killSource();
  const buf = ac.createBuffer(2, last.left.length, last.sampleRate);
  buf.copyToChannel(last.left, 0); buf.copyToChannel(last.right, 1);
  src = ac.createBufferSource(); src.buffer = buf; src.connect(ac.destination);
  src.loop = loopOn(); src.loopStart = 0; src.loopEnd = buf.duration;
  src.onended = () => { if (src && playing && position() >= duration() - 0.05) { playing = false; offset = 0; $('play').textContent = 'Play'; } };
  src.start(0, at);
  offset = at; startedAt = ac.currentTime; playing = true; $('play').textContent = 'Pause';
}
// Switching Loop on or off while playing: keep the playhead where it is, then change the flag.
// Turned off, the current pass plays to the end and stops.
$('loopSong').onchange = () => {
  if (playing && src) { offset = position(); startedAt = ac.currentTime; src.loop = loopOn(); }
  loopNote();
};
function loopNote() {
  const el = $('loopNote');
  el.hidden = !(loopOn() && last && last.info && !last.info.loop);
}
function killSource() { if (src) { src.onended = null; try { src.stop(); } catch {} src.disconnect(); src = null; } }
function pausePlayback() { offset = position(); playing = false; killSource(); $('play').textContent = 'Play'; }
function stopPlayback() { playing = false; offset = 0; killSource(); $('play').textContent = 'Play'; updateTime(); }
$('play').onclick = () => (playing ? pausePlayback() : startPlayback(offset >= duration() - 0.05 ? 0 : offset));
$('stop').onclick = stopPlayback;

$('loopHelp').append(helpButton('loopSong'));
$('buildHelp').append(helpButton('buildMode'));
$('formulaHelp').append(helpButton('formula'));
const fmtT = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function updateTime() { $('time').textContent = last ? `${fmtT(position())} / ${fmtT(duration())}` : '0:00 / 0:00'; }

// ---- Timeline ----
const COLORS = BLOCK_COLORS;
function drawTimeline() {
  const cv = $('canvas'); cv.width = cv.clientWidth * devicePixelRatio; cv.height = 46 * devicePixelRatio;
  const g = cv.getContext('2d'); g.scale(devicePixelRatio, devicePixelRatio);
  const W = cv.clientWidth, H = 46;
  g.clearRect(0, 0, W, H);
  if (!last) return;
  const dur = duration(), barSec = last.info.songSeconds / last.info.bars;
  g.font = '11px system-ui'; g.textBaseline = 'middle';
  for (const s of last.info.sections) {
    if (!s.bars) continue;
    const x = s.startBar * barSec / dur * W, w = s.bars * barSec / dur * W;
    g.fillStyle = COLORS[s.name] || '#444'; g.fillRect(x, 0, w - 1, H);
    g.fillStyle = '#e8eef8'; if (w > 40) g.fillText(s.name, x + 6, H / 2);
  }
  const tx = last.info.songSeconds / dur * W;
  g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(tx, 0, W - tx, H);
  const px = position() / dur * W;
  g.fillStyle = '#fff'; g.fillRect(px - 1, 0, 2, H);
}
$('canvas').onclick = (e) => {
  if (!last) return;
  const r = e.target.getBoundingClientRect();
  const at = (e.clientX - r.left) / r.width * duration();
  if (playing) startPlayback(at); else { offset = at; updateTime(); drawTimeline(); }
};
function tick() { if (last) { updateTime(); drawTimeline(); } requestAnimationFrame(tick); }
window.addEventListener('resize', drawTimeline);

// ---- Export / import ----
const used = new Set();
function baseName() {
  const b = `solar-aeolia-v${VERSION}-${last.seed}`;
  let n = b, i = 2;
  while (used.has(n)) n = `${b}-${i++}`;
  return n; // the browser also never overwrites: it renames duplicates itself
}
let exportName = null;
function download(name, blob) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const jsonOf = () => ({ version: VERSION, engine: last.engine, seed: last.seed, settings: last.settings });
$('dlWav').onclick = () => {
  exportName = baseName(); used.add(exportName);
  download(exportName + '.wav', new Blob([encodeWav(last.left, last.right, last.sampleRate)], { type: 'audio/wav' }));
  download(exportName + '.json', new Blob([JSON.stringify(jsonOf(), null, 2) + '\n'], { type: 'application/json' }));
};
$('dlJson').onclick = () => {
  const n = baseName(); used.add(n);
  download(n + '.json', new Blob([JSON.stringify(jsonOf(), null, 2) + '\n'], { type: 'application/json' }));
};
$('loadJson').onchange = async (e) => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const j = JSON.parse(await f.text());
    apply(j.seed, j.settings || {}, { explicit: true }); save();
    render();
  } catch (err) { $('status').textContent = 'Could not read that JSON: ' + err.message; }
  e.target.value = '';
};

// ---- Buttons ----
$('render').onclick = render;
$('newSong').onclick = () => { state.seed.value = randomSeed(); show('seed'); save(); render(); };
$('randomize').onclick = () => {
  for (const g of GROUPS) for (const c of g.items) {
    const st = state[c.id];
    if (st.lock || (g.v2 && !blocksUI.isV2())) continue;
    if (c.type === 'seed') st.value = randomSeed();
    else if (c.type === 'select') { const o = c.rand || c.options; st.value = o[Math.floor(Math.random() * o.length)]; }
    else { const n = Math.round((c.min + Math.random() * (c.max - c.min)) / c.step) * c.step; st.value = Number(n.toFixed(2)); }
    if (c.auto) { st.auto = false; els[c.id].autoBox.checked = false; }
    show(c.id);
  }
  save(); render();
};

build();
// "My presets": saved settings of this browser, in the World section under the preset control.
const PRESET_CONTROLS = ['scale', 'tuning', 'meter', 'drone', 'chords', 'voicing', 'melody', 'orn', 'style', 'energy', 'octave', 'motif', 'density', 'range', 'variation', 'gust', 'pulse', 'swing', 'brightness', 'reverb', 'delay', 'binaural', 'binauralHz', 'bpm', 'key'];
els.preset.row.after(initUserPresets({
  host: document.body,
  say: (m) => { $('status').textContent = m; },
  current: () => {
    const values = { mix: JSON.parse(JSON.stringify(mix)) };
    for (const id of PRESET_CONTROLS) { const st = state[id]; if (!st || (els[id].def.auto && st.auto)) continue; if (id !== 'style') values[id] = st.value; }
    return { values, style: state.style.value };
  },
  apply: (p) => {
    const set = { ...p.values, ...(p.style ? { style: p.style } : {}) };
    for (const id of PRESET_CONTROLS) {
      if (set[id] === undefined || !state[id]) continue;
      state[id].value = set[id];
      if (els[id].def.auto) { state[id].auto = false; els[id].autoBox.checked = false; }
      show(id);
    }
    if (set.bpm === undefined) { state.bpm.auto = true; els.bpm.autoBox.checked = true; show('bpm'); }
    if (set.mix) for (const l of LAYERS) { const m = set.mix[l]; if (!m) continue; mix[l] = { level: m.level ?? mix[l].level, mute: m.mute ?? mix[l].mute }; els['mix.' + l].rng.value = mix[l].level; els['mix.' + l].val.textContent = mix[l].level.toFixed(2); els['mix.' + l].mute.checked = mix[l].mute; }
    state.preset.value = 'none'; show('preset');
    customActive = true; blocksUI.forceV2(); markDirty(); blocksUI.redraw();
  },
}));
const blocksUI = initBlocks({
  onChange: () => { markDirty(); syncV2(); syncBuild(); },
  songValue: (id) => (id.startsWith('mix.') ? mix[id.slice(4)] : state[id] ? state[id].value : undefined),
});
// Build mode: the length follows from the blocks, so the Length control shows it and is locked.
function syncBuild() {
  const on = blocksUI.build(), e = els.length;
  const est = on && blocksUI.estimate();
  if (est) { state.length.value = Math.min(600, Math.max(10, est)); show('length'); }
  e.input.disabled = on; if (e.numBox) e.numBox.disabled = on;
  e.input.title = on ? 'Set by the blocks in build mode' : '';
}
const shapeBox = $('shape');
folds.Shape = makeFold({ box: shapeBox, head: shapeBox.querySelector('h2'), bodyNodes: [...shapeBox.children].filter((n) => n.tagName !== 'H2'), id: 'shape', defaultOpen: false, onOpen: () => blocksUI.redraw() });
function syncV2() { const f = $('v2group'); if (f) f.hidden = !blocksUI.isV2(); }
syncV2();
for (const id of Object.keys(state)) els[id].lockBox.checked = state[id].lock;
restore();
syncBuild();
tick();
// ?job={"seed":..,"settings":{..}} loads and renders a saved song (used for self-checks).
const jobParam = new URLSearchParams(location.search).get('job');
if (jobParam) { const j = JSON.parse(jobParam); apply(j.seed, j.settings || {}, { explicit: true }); render(); }

// Tutorial (text only: it never changes a setting or a song). Part 1 is a five-step quick start and opens on a first visit;
// part 2 tours every section. A section the tour opens is put back the way it was.
const qs = new URLSearchParams(location.search);
const showSection = (name) => () => {
  const f = folds[name], was = f.isOpen(); f.setOpen(true);
  const v2 = name === 'Style' ? $('v2group') : null, wasHidden = v2 && v2.hidden; if (v2) v2.hidden = false;
  return () => { f.setOpen(was); if (v2) v2.hidden = wasHidden; };
};
initTutorial({
  button: $('tutorial'),
  auto: !qs.has('hash') && !qs.has('job'),
  parts: {
    1: { name: 'Quick start', steps: [
      { title: 'Render a song', target: () => $('render'), text: 'Press Render to make a song from the current settings. It takes a few seconds, and the same seed and settings always give the same song.' },
      { title: 'Play it', target: () => $('play'), text: 'When the render is done, press Play to listen. Stop ends it, and Loop song repeats it.' },
      { title: 'Try New song', target: () => $('newSong'), text: 'New song picks a new seed and renders again, so you get a different song with the same feel.' },
      { title: 'Pick a cultural preset', target: () => els.preset.row, reveal: showSection('World'), text: 'A preset fills in a scale, rhythm and instruments inspired by a musical tradition. You can change any value afterwards. Press Render to hear it.' },
      { title: 'Download the WAV', target: () => $('dlWav'), text: 'Download WAV saves the song as an audio file. It is greyed out until you have rendered one. Download JSON saves the settings beside it, so the song can be remade.',
        extra: 'Optional extras: the small "?" buttons explain every control, and the Shape section at the bottom has formulas and Build mode for laying out your own song.' },
    ] },
    2: { name: 'Tour the sections', steps: [
      { title: 'Song', target: () => folds.Song.box, reveal: showSection('Song'), text: 'The basics: seed, length, tempo, key and scale. Change the key or scale and the mood shifts from bright to dark, and a new seed gives a different song.' },
      { title: 'World', target: () => folds.World.box, reveal: showSection('World'), text: 'Cultural presets, tunings, meters, drones and chord movements. You hear different scales, rhythms and instruments, inspired by traditions from Japan to the Delta blues. My presets keeps your own.' },
      { title: 'Style', target: () => folds.Style.box, reveal: showSection('Style'), text: 'Style swaps the instruments and drum sounds, from the default aeolian drift to classic trance, chillout and synthwave. This section only appears when a song uses a preset, formula or blocks; the tour shows it for you.' },
      { title: 'Binaural', target: () => folds.Binaural.box, reveal: showSection('Binaural'), text: 'Adds a quiet tone with a slightly different pitch in each ear, and shifts the harp, pad, arpeggio and lead the same way. It needs headphones, and it is off at 0.' },
      { title: 'Melody', target: () => folds.Melody.box, reveal: showSection('Melody'), text: 'Density is how many notes you hear, range is how far the tune travels, and variation is how much it wanders from the main motif.' },
      { title: 'Feel', target: () => folds.Feel.box, reveal: showSection('Feel'), text: 'Wind, pulse, swing, brightness, reverb and delay. More wind and reverb sound softer and airier; more pulse and swing sound tighter and more rhythmic.' },
      { title: 'Mix', target: () => folds.Mix.box, reveal: showSection('Mix'), text: 'A level and a mute for each layer: harp, pad, arpeggio, lead, bass, percussion and binaural. Mute one to hear what it adds, or turn the beat down for a calmer song.' },
      { title: 'Shape', target: () => folds.Shape.box, reveal: showSection('Shape'), text: 'Shape lays the song out in blocks such as intro, build, peak and outro. Pick a formula for a ready-made arc, or switch on Build mode to place blocks with exact lengths in bars. You hear where the song builds, drops and ends.' },
    ] },
  },
});
