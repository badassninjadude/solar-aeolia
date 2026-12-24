import { KEY_NAMES, SCALE_NAMES } from './engine/theory.js';
import { LAYERS } from './engine/settings.js';
import { encodeWav } from './engine/wav.js';

const $ = (id) => document.getElementById(id);
const pct = (v) => Math.round(v * 100);

// ---- Control definitions ----
// auto: the seed may choose the value. lock: skipped by Randomize.
const GROUPS = [
  { name: 'Song', items: [
    { id: 'seed', type: 'seed', label: 'Seed' },
    { id: 'length', type: 'range', label: 'Length (s)', min: 10, max: 600, step: 1, def: 180, lock: true, fmt: (v) => v + ' s', number: true },
    { id: 'bpm', type: 'range', label: 'BPM', min: 60, max: 140, step: 1, def: 100, auto: true, fmt: (v) => v },
    { id: 'key', type: 'select', label: 'Key', options: KEY_NAMES, def: 'A', auto: true },
    { id: 'scale', type: 'select', label: 'Scale', options: SCALE_NAMES, def: 'minor', auto: true },
  ] },
  { name: 'Binaural', items: [
    { id: 'binaural', type: 'range', label: 'Amount', min: 0, max: 100, step: 1, def: 0, lock: true, fmt: (v) => v },
    { id: 'binauralHz', type: 'range', label: 'Beat (Hz)', min: 1, max: 30, step: 0.5, def: 8, lock: true, fmt: (v) => v + ' Hz' },
  ] },
  { name: 'Melody', items: ['density', 'range', 'variation'].map(unit) },
  { name: 'Feel', items: [['gust', 'Wind / gust'], ['pulse', 'Pulse'], ['swing', 'Swing'], ['brightness', 'Brightness'], ['reverb', 'Reverb'], ['delay', 'Delay']].map(unit) },
];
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

function build() {
  const root = $('controls');
  for (const g of GROUPS) {
    const fs = document.createElement('fieldset');
    fs.innerHTML = `<legend>${g.name}</legend><div class="row"><span></span><span></span><span></span><span class="head">auto</span><span class="head">lock</span></div>`;
    for (const c of g.items) {
      state[c.id] = { value: c.type === 'seed' ? randomSeed() : c.def, auto: !!c.auto, lock: !!c.lock || c.type === 'seed' && false };
      fs.append(row(c));
    }
    root.append(fs);
  }
  const fs = document.createElement('fieldset');
  fs.innerHTML = '<legend>Mix</legend>';
  for (const l of LAYERS) {
    mix[l] = { level: 0.8, mute: false };
    const r = document.createElement('div'); r.className = 'row mix';
    r.innerHTML = `<label>${l}</label><input type="range" min="0" max="1.5" step="0.05" value="0.8"><span class="val">0.80</span><label class="chk"><input type="checkbox"> mute</label>`;
    const [, rng, val, mute] = r.children;
    rng.oninput = () => { mix[l].level = Number(rng.value); val.textContent = mix[l].level.toFixed(2); markDirty(); };
    mute.firstElementChild.onchange = (e) => { mix[l].mute = e.target.checked; markDirty(); };
    els['mix.' + l] = { rng, val, mute: mute.firstElementChild };
    fs.append(r);
  }
  root.append(fs);
}

function row(c) {
  const r = document.createElement('div'); r.className = 'row';
  const label = document.createElement('label'); label.textContent = c.label; r.append(label);
  let input;
  if (c.type === 'seed') { input = document.createElement('input'); input.type = 'text'; }
  else if (c.type === 'select') { input = document.createElement('select'); for (const o of c.options) input.add(new Option(o, o)); }
  else { input = document.createElement('input'); input.type = 'range'; input.min = c.min; input.max = c.max; input.step = c.step; }
  const val = document.createElement('span'); val.className = 'val';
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
  els[c.id] = { input, val, autoBox, lockBox, row: r, def: c };
  const st = state[c.id];
  input.oninput = input.onchange = () => {
    st.value = c.type === 'range' ? Number(input.value) : input.value;
    if (c.auto) { st.auto = false; autoBox.checked = false; }
    show(c.id); markDirty();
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
  if (c.type === 'range') val.textContent = c.fmt(st.value);
  row.classList.toggle('auto-on', !!st.auto);
}

function randomSeed() { return Math.floor(Math.random() * 1e6); }
function parseSeed(v) { return v !== '' && !isNaN(Number(v)) ? Number(v) : String(v); }

// ---- Settings <-> state ----
function collect() {
  const settings = { mix: JSON.parse(JSON.stringify(mix)) };
  for (const g of GROUPS) for (const c of g.items) {
    if (c.type === 'seed') continue;
    const st = state[c.id];
    if (c.auto && st.auto) continue; // left unset: the seed decides
    settings[c.id] = c.id === 'key' ? st.value : st.value;
  }
  return { seed: parseSeed(String(state.seed.value)), settings };
}

function apply(seed, settings, { explicit }) {
  state.seed.value = seed; show('seed');
  for (const g of GROUPS) for (const c of g.items) {
    if (c.type === 'seed') continue;
    let v = settings[c.id];
    if (v == null) continue;
    if (c.id === 'key' && typeof v === 'number') v = KEY_NAMES[v];
    state[c.id].value = v;
    if (c.auto && explicit) { state[c.id].auto = false; els[c.id].autoBox.checked = false; }
    show(c.id);
  }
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
      last = m; applyResolved(m.settings);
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
  try { localStorage.setItem(STORE, JSON.stringify({ state, mix })); } catch {}
}
function restore() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (!s) return;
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
function position() { return playing ? Math.min(duration(), offset + ac.currentTime - startedAt) : offset; }
function startPlayback(at) {
  if (!last) return;
  ac = ac || new AudioContext({ sampleRate: last.sampleRate });
  if (ac.state === 'suspended') ac.resume();
  killSource();
  const buf = ac.createBuffer(2, last.left.length, last.sampleRate);
  buf.copyToChannel(last.left, 0); buf.copyToChannel(last.right, 1);
  src = ac.createBufferSource(); src.buffer = buf; src.connect(ac.destination);
  src.onended = () => { if (src && playing && position() >= duration() - 0.05) { playing = false; offset = 0; $('play').textContent = 'Play'; } };
  src.start(0, at);
  offset = at; startedAt = ac.currentTime; playing = true; $('play').textContent = 'Pause';
}
function killSource() { if (src) { src.onended = null; try { src.stop(); } catch {} src.disconnect(); src = null; } }
function pausePlayback() { offset = position(); playing = false; killSource(); $('play').textContent = 'Play'; }
function stopPlayback() { playing = false; offset = 0; killSource(); $('play').textContent = 'Play'; updateTime(); }
$('play').onclick = () => (playing ? pausePlayback() : startPlayback(offset >= duration() - 0.05 ? 0 : offset));
$('stop').onclick = stopPlayback;

const fmtT = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function updateTime() { $('time').textContent = last ? `${fmtT(position())} / ${fmtT(duration())}` : '0:00 / 0:00'; }

// ---- Timeline ----
const COLORS = { intro: '#3a5a7a', build: '#4b7a6a', bloom: '#7a6aa8', breakdown: '#3a4a66', peak: '#a8708a', outro: '#4a4f5c' };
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
    g.fillStyle = COLORS[s.name]; g.fillRect(x, 0, w - 1, H);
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
  const b = `solar-aeolia-${last.seed}`;
  let n = b, i = 2;
  while (used.has(n)) n = `${b}-${i++}`;
  return n; // the browser also never overwrites: it renames duplicates itself
}
let exportName = null;
function download(name, blob) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const jsonOf = () => ({ engine: last.engine, seed: last.seed, settings: last.settings });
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
    if (st.lock) continue;
    if (c.type === 'seed') st.value = randomSeed();
    else if (c.type === 'select') st.value = c.options[Math.floor(Math.random() * c.options.length)];
    else { const n = Math.round((c.min + Math.random() * (c.max - c.min)) / c.step) * c.step; st.value = Number(n.toFixed(2)); }
    if (c.auto) { st.auto = false; els[c.id].autoBox.checked = false; }
    show(c.id);
  }
  save(); render();
};

build();
for (const id of Object.keys(state)) els[id].lockBox.checked = state[id].lock;
restore();
tick();
// ?job={"seed":..,"settings":{..}} loads and renders a saved song (used for self-checks).
const jobParam = new URLSearchParams(location.search).get('job');
if (jobParam) { const j = JSON.parse(jobParam); apply(j.seed, j.settings || {}, { explicit: true }); render(); }
