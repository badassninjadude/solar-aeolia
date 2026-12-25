// The block timeline: pick a formula, edit its blocks, click a block to open its controls.
// A block follows the song setting unless it overrides it; "Reset block" drops all its overrides.
import { KEY_NAMES } from '../engine/theory.js';
import { ALL_SCALE_NAMES as SCALE_NAMES } from '../engine/scales2.js';
import { LAYERS } from '../engine/settings.js';
import { FORMULAS, FORMULA_IDS } from '../engine/formulas.js';
import { BLOCK_TYPES } from '../engine/blocks.js';
import { STYLE_IDS } from '../engine/styles.js';
import { labelWithHelp, helpButton } from './help.js';
import { hasBars, musicSeconds, totalBars, fixedLength } from '../engine/barlength.js';

const $ = (id) => document.getElementById(id);
export const BLOCK_COLORS = { intro: '#3a5a7a', build: '#4b7a6a', bloom: '#7a6aa8', breakdown: '#3a4a66', peak: '#a8708a', bridge: '#8a7a4a', interlude: '#4a7a88', drift: '#556a8a', outro: '#4a4f5c' };
const FORMULA_STORE = 'aeolian.formulas.v1'; // saved formulas of this browser
const clone = (x) => JSON.parse(JSON.stringify(x));

// One row per per-block control. `song` names the song-wide control it follows.
const OVERRIDES = [
  { id: 'transpose', label: 'Key shift', kind: 'num', min: -12, max: 12, step: 1, def: 0, note: 'semitones' },
  { id: 'key', label: 'Key', kind: 'select', options: KEY_NAMES },
  { id: 'scale', label: 'Scale', kind: 'select', options: SCALE_NAMES },
  { id: 'bpm', label: 'BPM', kind: 'num', min: 50, max: 320, step: 1, def: 100, song: 'bpm' },
  { id: 'ramp', label: 'Glide tempo', kind: 'check', note: 'ramp from the last block over this whole block' },
  { id: 'octave', label: 'Octave', kind: 'num', min: -2, max: 2, step: 1, def: 0, song: 'octave' },
  { id: 'density', label: 'Density', kind: 'unit', song: 'density' },
  { id: 'range', label: 'Range', kind: 'unit', song: 'range' },
  { id: 'variation', label: 'Variation', kind: 'unit', song: 'variation' },
  { id: 'motif', label: 'Motif', kind: 'select', options: ['A', 'B', 'C'], song: 'motif' },
  { id: 'energy', label: 'Energy', kind: 'unit', song: 'energy' },
  { id: 'pulse', label: 'Pulse', kind: 'unit', song: 'pulse' },
  { id: 'swing', label: 'Swing', kind: 'unit', song: 'swing' },
  { id: 'gust', label: 'Wind / gust', kind: 'unit', song: 'gust' },
  { id: 'brightness', label: 'Brightness', kind: 'unit', song: 'brightness' },
  { id: 'reverb', label: 'Reverb', kind: 'unit', song: 'reverb' },
  { id: 'delay', label: 'Delay', kind: 'unit', song: 'delay' },
  { id: 'binaural', label: 'Binaural', kind: 'num', min: 0, max: 100, step: 1, def: 0, song: 'binaural' },
  { id: 'style', label: 'Style', kind: 'select', options: STYLE_IDS, song: 'style' },
];

export function initBlocks({ onChange, songValue }) {
  // songValue(id) -> the song-wide value of a control (for showing what a block follows)
  let engine2 = false;           // false: the original v1 engine, no blocks
  let formula = 'classic';       // id of the formula the blocks came from (or a saved name)
  let blocks = clone(FORMULAS.classic.blocks);
  let loop = false;
  let sel = 0;
  let info = null;               // last render's block layout
  // Build mode: its own timeline (exact bars per block). The standard formula is parked while it is on
  // and the build timeline is parked while it is off, so switching never loses either.
  let bm = false, undo = [];
  const parked = { std: null, bld: { formula: 'my-formula', blocks: [], loop: false, sel: 0, undo: [] } };
  const DEFAULT_BARS = 8, MAX_SONG = 600;
  const park = () => { parked[bm ? 'bld' : 'std'] = { formula, blocks, loop, sel, undo, engine2 }; };
  const unpark = (k) => { const s = parked[k]; formula = s.formula; blocks = s.blocks; loop = s.loop; sel = s.sel; undo = s.undo; engine2 = k === 'bld' ? true : !!s.engine2; };
  function setBuild(on) {
    if (on === bm) return;
    park(); bm = on; unpark(on ? 'bld' : 'std'); refresh(); onChange();
  }
  let saved = readSaved();

  function readSaved() { try { return JSON.parse(localStorage.getItem(FORMULA_STORE) || '{}'); } catch { return {}; } }
  function writeSaved() { try { localStorage.setItem(FORMULA_STORE, JSON.stringify(saved)); } catch {} }
  const changed = () => { drawStrip(); drawPanel(); onChange(); };

  // ---- formula picker and buttons ----
  const pick = $('formulaPick');
  function fillPicker() {
    pick.innerHTML = '';
    pick.add(new Option('Original engine (v1, no blocks)', 'v1'));
    for (const id of FORMULA_IDS) pick.add(new Option(FORMULAS[id].name + (FORMULAS[id].loop ? ' (loops)' : ''), 'f:' + id));
    for (const n of Object.keys(saved)) pick.add(new Option('Saved: ' + n, 's:' + n));
    pick.disabled = bm; $('fImport').disabled = bm;
    pick.value = bm ? (saved[formula] ? 's:' + formula : pick.options[0].value) : !engine2 ? 'v1' : FORMULAS[formula] ? 'f:' + formula : saved[formula] ? 's:' + formula : pick.options[1].value;
  }
  pick.onchange = () => {
    const v = pick.value;
    if (v === 'v1') engine2 = false;
    else {
      engine2 = true;
      const f = v.startsWith('f:') ? FORMULAS[v.slice(2)] : saved[v.slice(2)];
      if (hasBars(f.blocks)) { park(); bm = true; unpark('bld'); }
      formula = v.slice(2); blocks = clone(f.blocks); loop = !!f.loop; sel = 0; undo = [];
    }
    refresh(); onChange();
  };
  $('fSave').onclick = () => {
    if (!engine2) return;
    const name = (prompt('Name for this formula:', '') || '').trim();
    if (!name) return;
    let n = name, i = 2;
    while (saved[n] || FORMULAS[n]) n = `${name}-${i++}`; // never overwrite a saved formula
    saved[n] = { name: n, loop, blocks: cleanForSave() };
    writeSaved(); formula = n; fillPicker();
    $('shapeNote').textContent = `Saved as “${n}” in this browser.`;
  };
  $('fDelete').onclick = () => {
    if (!saved[formula]) { $('shapeNote').textContent = 'Only your own saved formulas can be deleted here.'; return; }
    if (!confirm(`Remove the saved formula “${formula}” from this browser?`)) return;
    delete saved[formula]; writeSaved(); formula = 'classic'; fillPicker();
  };
  $('fExport').onclick = () => {
    if (!engine2) return;
    const name = FORMULAS[formula] ? formula + '-edited' : formula;
    const f = { name, loop, blocks: cleanForSave() };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(f, null, 2) + '\n'], { type: 'application/json' }));
    a.download = name.replace(/[^\w.-]+/g, '-') + '.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    $('shapeNote').textContent = 'Put the file in formulas/ to use it from the command line (--formula formulas/<name>.json).';
  };
  $('fImport').onchange = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    try {
      const f = JSON.parse(await file.text());
      if (!Array.isArray(f.blocks) || !f.blocks.every((b) => BLOCK_TYPES.includes(b.type))) throw new Error('not a formula file');
      let n = (f.name || file.name.replace(/\.json$/, '')).trim() || 'imported', i = 2; const base = n;
      while (saved[n] || FORMULAS[n]) n = `${base}-${i++}`;
      saved[n] = { name: n, loop: !!f.loop, blocks: clone(f.blocks) }; writeSaved();
      engine2 = true; formula = n; blocks = clone(f.blocks); loop = !!f.loop; sel = 0;
      if (hasBars(f.blocks)) { bm = false; setBuild(true); blocks = clone(f.blocks); formula = n; loop = !!f.loop; }
      refresh(); onChange();
    } catch (err) { $('shapeNote').textContent = 'Could not read that formula: ' + err.message; }
    e.target.value = '';
  };

  // ---- block toolbar ----
  const addType = $('bAddType');
  for (const t of BLOCK_TYPES) addType.add(new Option(t, t));
  const newBlock = (type) => (bm ? { type, weight: DEFAULT_BARS, bars: DEFAULT_BARS } : { type, weight: 15 });
  const insertAt = (i, b) => { blocks.splice(i, 0, b); sel = i; changed(); };
  const remember = () => { undo.push({ blocks: blocks.slice(), sel }); if (undo.length > 50) undo.shift(); };
  $('bAdd').onclick = () => insertAt(blocks.length ? sel + 1 : 0, newBlock(addType.value));
  $('bDup').onclick = () => { if (blocks.length) insertAt(sel + 1, clone(blocks[sel])); };
  $('bRemove').onclick = () => { if (!blocks.length || (!bm && blocks.length < 2)) return; remember(); blocks.splice(sel, 1); sel = Math.max(0, Math.min(sel, blocks.length - 1)); changed(); };
  $('bUndo').onclick = () => { const u = undo.pop(); if (!u) return; blocks = u.blocks; sel = u.sel; changed(); };
  $('bmClear').onclick = () => { if (!blocks.length) return; remember(); blocks = []; sel = 0; changed(); };
  $('bmCopy').onclick = () => {
    const src = (bm ? parked.std : null) || { blocks: FORMULAS.classic.blocks, loop: false };
    const W = src.blocks.reduce((a, b) => a + b.weight, 0);
    remember();
    blocks = clone(src.blocks).map((b) => { const bars = Math.max(2, 2 * Math.round(b.weight / W * 32)); return { ...b, weight: Math.min(100, bars), bars }; });
    loop = !!src.loop; sel = 0; changed();
  };
  $('buildMode').onchange = () => setBuild($('buildMode').checked);
  // Library of every block type: drag into the timeline, or click / press Enter to add after the selected block.
  const lib = $('lib');
  for (const t of BLOCK_TYPES) {
    const item = document.createElement('div'); item.className = 'libitem';
    const bt = document.createElement('button'); bt.type = 'button'; bt.className = 'libadd'; bt.draggable = true;
    bt.style.background = BLOCK_COLORS[t]; bt.textContent = t; bt.title = 'Click to add after the selected block, or drag it into the timeline';
    bt.onclick = () => insertAt(blocks.length ? sel + 1 : 0, newBlock(t));
    bt.ondragstart = (e) => { e.dataTransfer.setData('text/plain', 'block:' + t); e.dataTransfer.effectAllowed = 'copy'; };
    item.append(bt, helpButton('block.' + t));
    lib.append(item);
  }
  const strip0 = $('blockStrip');
  const dropIndex = (x) => { const cs = [...strip0.querySelectorAll('.chip')]; let i = 0; for (const c of cs) { const r = c.getBoundingClientRect(); if (x > r.left + r.width / 2) i++; } return i; };
  const clearMark = () => strip0.querySelectorAll('.dropmark').forEach((m) => m.remove());
  strip0.ondragover = (e) => {
    if (!bm || !e.dataTransfer || ![...e.dataTransfer.types].includes('text/plain')) return;
    e.preventDefault(); e.dataTransfer.dropEffect = 'copy';
    clearMark();
    const i = dropIndex(e.clientX), m = document.createElement('div'); m.className = 'dropmark';
    const cs = strip0.querySelectorAll('.chip'); strip0.insertBefore(m, cs[i] || null);
  };
  strip0.ondragleave = (e) => { if (!strip0.contains(e.relatedTarget)) clearMark(); };
  strip0.ondrop = (e) => {
    if (!bm) return;
    const d = e.dataTransfer.getData('text/plain'); clearMark();
    if (!d.startsWith('block:') || !BLOCK_TYPES.includes(d.slice(6))) return;
    e.preventDefault(); insertAt(dropIndex(e.clientX), newBlock(d.slice(6)));
  };
  // The block type help button follows the chosen type.
  const typeHelp = (sel_, host) => { const draw = () => { host.innerHTML = ''; host.append(helpButton('block.' + sel_.value, true)); }; sel_.addEventListener('change', draw); return draw; };
  const drawTypeHelps = [typeHelp($('bType'), $('bTypeHelp')), typeHelp(addType, $('bAddHelp'))];
  $('bLeft').onclick = () => { if (sel > 0) { [blocks[sel - 1], blocks[sel]] = [blocks[sel], blocks[sel - 1]]; sel--; changed(); } };
  $('bRight').onclick = () => { if (sel < blocks.length - 1) { [blocks[sel + 1], blocks[sel]] = [blocks[sel], blocks[sel + 1]]; sel++; changed(); } };
  // Help buttons for the block toolbar.
  { const wrap = (el, key) => { const p = el.parentElement; p.append(helpButton(key, true)); };
    wrap($('bWeight'), 'weight'); wrap($('bBars'), 'bars'); wrap($('bLoop'), 'loop'); }
  $('bType').onchange = () => { blocks[sel].type = $('bType').value; changed(); };
  for (const t of BLOCK_TYPES) $('bType').add(new Option(t, t));
  $('bBars').oninput = () => { const v = Math.round(Number($('bBars').value)); if (v >= 1 && v <= 300 && blocks[sel]) { blocks[sel].bars = v; blocks[sel].weight = Math.min(100, v); drawStrip(); drawTotal(); onChange(); } };
  $('bWeight').oninput = () => { const w = Number($('bWeight').value); if (w >= 1 && w <= 100) { blocks[sel].weight = w; drawStrip(); onChange(); } };
  $('bReset').onclick = () => {
    const b = blocks[sel];
    for (const k of Object.keys(b)) if (k !== 'type' && k !== 'weight' && k !== 'bars' && !isLocked(b, k)) delete b[k];
    if (b.mix) { for (const l of Object.keys(b.mix)) if (!isLocked(b, 'mix.' + l)) delete b.mix[l]; if (!Object.keys(b.mix).length) delete b.mix; }
    changed();
  };
  $('bLoop').onchange = () => { loop = $('bLoop').checked; onChange(); };

  // ---- strip ----
  function drawStrip() {
    const strip = $('blockStrip'); strip.innerHTML = '';
    if (!blocks.length) { const h = document.createElement('p'); h.className = 'dim emptyhint'; h.textContent = bm ? 'The timeline is empty. Drag a block here from the library, or click one to add it.' : ''; strip.append(h); }
    const secs = bm ? blocks.map((_, i) => musicSeconds(blocks.slice(0, i + 1), bpmNow()) - musicSeconds(blocks.slice(0, i), bpmNow())) : [];
    blocks.forEach((b, i) => {
      const d = document.createElement('button');
      const fresh = info && info.n === blocks.length && !bm; // the last render matches this block list
      const lay0 = fresh && info.blocks.find((x) => x.idx === i);
      d.className = 'chip' + (i === sel ? ' sel' : '') + (fresh && !lay0 ? ' dropped' : '');
      d.style.flexGrow = bm ? b.bars : b.weight; d.style.background = BLOCK_COLORS[b.type];
      const n = overrideKeys(b).length;
      const lay = lay0;
      d.innerHTML = `<b>${b.type}</b>${bm ? `<span class="badge">${b.bars} bars · ${secs[i].toFixed(1)} s</span>` : ''}${n ? `<span class="badge">${n} changed</span>` : ''}`;
      d.title = fresh && !lay ? 'Left out of the last render: the song was too short for every block (see the note under the strip)' : lay ? `${lay.bars} bars, ${Math.round(lay.bpm0)}${Math.round(lay.bpm0) === Math.round(lay.bpm1) ? '' : '→' + Math.round(lay.bpm1)} bpm, ${KEY_NAMES[lay.key]} ${lay.scale}` : 'Click to edit this block';
      d.onpointerdown = (e) => startDrag(e, i, d);
      d.onkeydown = (e) => { if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); $('bRemove').click(); } else if (e.key === 'ArrowLeft') $('bLeft').click(); else if (e.key === 'ArrowRight') $('bRight').click(); };
      strip.append(d);
    });
  }
  // Drag a block along the strip: the others slide aside and the block snaps into the nearest
  // slot when released. A press without movement just selects the block.
  function startDrag(e, from, el) {
    if (e.button !== 0) return;
    const chips = [...$('blockStrip').children];
    const rects = chips.map((c) => c.getBoundingClientRect());
    const x0 = e.clientX, gap = rects.length > 1 ? Math.max(0, rects[1].left - rects[0].right) : 3;
    const w = rects[from].width + gap;
    let to = from, moved = false;
    const centers = rects.map((r) => r.left + r.width / 2);
    try { el.setPointerCapture(e.pointerId); } catch (_) { /* synthetic events */ }
    const move = (ev) => {
      const dx = ev.clientX - x0;
      if (!moved && Math.abs(dx) < 5) return;
      if (!moved) { moved = true; el.classList.add('dragging'); chips.forEach((c) => { if (c !== el) c.classList.add('slide'); }); }
      const lo = rects[0].left - rects[from].left, hi = rects[rects.length - 1].right - rects[from].right;
      const cx = Math.min(hi, Math.max(lo, dx));
      el.style.transform = `translateX(${cx}px)`;
      const mid = centers[from] + cx;
      to = centers.filter((c, k) => k !== from && c < mid).length;
      chips.forEach((c, k) => {
        if (c === el) return;
        const shift = from < to && k > from && k <= to ? -w : from > to && k >= to && k < from ? w : 0;
        c.style.transform = shift ? `translateX(${shift}px)` : '';
      });
    };
    const up = () => {
      el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
      if (!moved) { sel = from; drawStrip(); drawPanel(); return; }
      if (to !== from) { const [b] = blocks.splice(from, 1); blocks.splice(to, 0, b); sel = to; changed(); }
      else { sel = from; drawStrip(); drawPanel(); }
    };
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }

  // Shortest song (seconds) from which every block gets at least one phrase, at the song tempo.
  // Mirrors the engine: phrase size from the bar count, then music plus a tail that fits.
  function minLengthForAll(n, bpm, reverb) {
    // Phrases get longer as the song grows (8 bars from 48 bars), so a longer song can have fewer
    // phrases than a shorter one. Take the first bar count after which every bar count fits.
    const ok = (B) => Math.floor(B / (B >= 48 ? 8 : B >= 24 ? 4 : B >= 12 ? 2 : 1)) >= n;
    let B = 8 * n + 8;
    while (B > 1 && ok(B - 1)) B--;
    const music = B * 240 / bpm, a = 3 + 7 * (reverb ?? 0.4);
    return Math.max(music + 1, Math.min(music + a, music / 0.7));
  }
  function drawDropped() {
    const el = $('droppedNote');
    const gone = info && info.n === blocks.length && !bm ? blocks.map((b, i) => [b, i]).filter(([, i]) => !info.blocks.some((x) => x.idx === i)) : [];
    if (!gone.length) { el.hidden = true; el.textContent = ''; return; }
    const names = gone.map(([b, i]) => `${i + 1}. ${b.type}`).join(', ');
    const min = Math.ceil(minLengthForAll(blocks.length, info.bpm, info.reverb));
    el.textContent = `Too short for every block: left out ${names}. ${blocks.length} blocks need at least ${min} s at ${Math.round(info.bpm)} BPM; this song is shorter, so the lowest-weight middle blocks were dropped.`;
    el.hidden = false;
  }
  // Locked rows keep their value: they can't be edited or cleared, and "Reset block" skips them.
  // (Interface state only; it is not saved in the song.)
  const locks = new WeakMap();
  const isLocked = (b, id) => !!(locks.get(b) && locks.get(b).has(id));
  const ICON_OPEN = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor"/><path d="M5 7V5a3 3 0 0 1 5.8-1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  const ICON_SHUT = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor"/><path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  // A labelled Lock toggle (open padlock when unlocked, closed when locked). `controls()` are
  // the inputs of the row that freeze while it is locked.
  function lockToggle(b, id, row, controls, resetBtn) {
    const t = document.createElement('button'); t.type = 'button'; t.className = 'lockbtn';
    const apply = () => {
      const on = isLocked(b, id);
      t.setAttribute('aria-pressed', on); t.classList.toggle('on', on);
      t.innerHTML = (on ? ICON_SHUT : ICON_OPEN) + '<span>Lock</span>';
      t.title = on ? 'Locked: this setting is kept as it is (unlock to change it)' : 'Lock: keep this setting as it is, even through Reset block';
      row.classList.toggle('locked', on);
      controls().forEach((c) => { c.disabled = on; });
      resetBtn.disabled = on;
    };
    t.onclick = () => { const set = locks.get(b) || new Set(); set.has(id) ? set.delete(id) : set.add(id); locks.set(b, set); apply(); };
    return { t, apply };
  }
  function resetButton() {
    const r = document.createElement('button'); r.type = 'button'; r.className = 'songbtn';
    r.textContent = '\u21ba Song value'; r.title = 'Stop overriding this setting in this block';
    return r;
  }
  const overrideKeys = (b) => Object.keys(b).filter((k) => k !== 'type' && k !== 'weight' && k !== 'bars');

  // ---- the selected block's controls ----
  function drawPanel() {
    const b = blocks[sel];
    $('blockPanel').hidden = !engine2 || !b;
    $('bUndo').disabled = !undo.length;
    drawTotal();
    if (!engine2 || !b) return;
    $('weightLbl').hidden = bm; $('barsLbl').hidden = !bm;
    $('bType').value = b.type; $('bWeight').value = b.weight; $('bLoop').checked = loop;
    if (bm) { $('bBars').value = b.bars; }
    drawTypeHelps.forEach((f) => f());
    $('bTitle').textContent = `Block ${sel + 1} of ${blocks.length}: ${b.type}`;
    const host = $('bControls'); host.innerHTML = '';
    for (const o of OVERRIDES) host.append(overrideRow(o, b));
    const mixBox = document.createElement('div'); mixBox.className = 'mixgrid';
    mixBox.innerHTML = '<div class="sub">Layers (move a control to override it in this block)</div>';
    for (const l of LAYERS) mixBox.append(mixRow(l, b));
    host.append(mixBox);
  }

  // A row follows the song until its control is touched; then it is "overridden" (highlighted,
  // with a button that hands just that setting back to the song).
  function overrideRow(o, b) {
    const r = document.createElement('div'); r.className = 'brow';
    const label = document.createElement('label'); label.textContent = o.label;
    const reset = resetButton();
    r.append(labelWithHelp(label, o.id, true));
    const isOver = () => (o.kind === 'check' ? !!b.ramp : b[o.id] !== undefined && b[o.id] !== null);
    const paint = () => { const on = isOver(); r.classList.toggle('over', on); r.classList.toggle('follow', !on); reset.style.visibility = on ? 'visible' : 'hidden'; };
    let input, val, fmt = () => {}, showSong = () => {}, value;
    const song = o.song ? songValue(o.song) : undefined;
    if (o.kind === 'check') {
      input = document.createElement('input'); input.type = 'checkbox'; input.checked = !!b.ramp;
      const w = document.createElement('label'); w.className = 'chk span2'; w.append(input, ' ' + o.note); w.title = o.note;
      r.append(w);
      input.onchange = () => { if (input.checked) b.ramp = true; else delete b.ramp; paint(); drawStrip(); onChange(); };
      showSong = () => { input.checked = false; };
    } else {
      if (o.kind === 'select') {
        input = document.createElement('select');
        for (const v of o.options) input.add(new Option(v, v));
        showSong = () => {
          const cur = song, cv = o.id === 'key' && typeof cur === 'number' ? KEY_NAMES[cur] : cur;
          input.value = o.options.includes(cv) ? cv : o.options[0];
        };
        r.append(input);
      } else {
        input = document.createElement('input'); input.type = 'range';
        const unit = o.kind === 'unit';
        input.min = unit ? 0 : o.min; input.max = unit ? 1 : o.max; input.step = unit ? 0.01 : o.step;
        val = document.createElement('span'); val.className = 'val';
        fmt = () => { val.textContent = unit ? Math.round(input.value * 100) : input.value; };
        showSong = () => { input.value = song ?? o.def ?? 0.5; fmt(); };
        r.append(input, val);
      }
      value = () => (o.kind === 'select' ? input.value : Number(input.value));
      if (b[o.id] !== undefined) {
        if (o.kind === 'select') { const cv = o.id === 'key' && typeof b[o.id] === 'number' ? KEY_NAMES[b[o.id]] : b[o.id]; input.value = o.options.includes(cv) ? cv : o.options[0]; }
        else { input.value = b[o.id]; fmt(); }
      } else showSong();
      // Touching the control overrides the song value.
      input.oninput = input.onchange = () => { fmt(); b[o.id] = value(); paint(); drawStrip(); onChange(); };
    }
    r.append(reset);
    const lk = lockToggle(b, o.id, r, () => [input], reset);
    reset.onclick = () => { delete b[o.id]; showSong(); paint(); drawStrip(); onChange(); };
    r.append(lk.t); paint(); lk.apply();
    return r;
  }

  function mixRow(l, b) {
    const r = document.createElement('div'); r.className = 'brow';
    const m = (b.mix && b.mix[l]) || {};
    const label = document.createElement('label'); label.textContent = l;
    const labCell = labelWithHelp(label, 'mix.' + l, true);
    const rng = document.createElement('input'); rng.type = 'range'; rng.min = 0; rng.max = 1.5; rng.step = 0.05;
    const val = document.createElement('span'); val.className = 'val';
    const mute = document.createElement('input'); mute.type = 'checkbox';
    const ml = document.createElement('label'); ml.className = 'chk mutelbl'; ml.append(mute, ' mute');
    const reset = resetButton();
    const show = (src) => { rng.value = src.level ?? songMix(l).level; mute.checked = src.mute ?? songMix(l).mute; val.textContent = Number(rng.value).toFixed(2); };
    show(m);
    const isOver = () => !!(b.mix && b.mix[l]);
    const paint = () => { const on = isOver(); r.classList.toggle('over', on); r.classList.toggle('follow', !on); reset.style.visibility = on ? 'visible' : 'hidden'; };
    const touch = () => {
      val.textContent = Number(rng.value).toFixed(2);
      b.mix = b.mix || {}; b.mix[l] = { level: Number(rng.value), mute: mute.checked };
      paint(); drawStrip(); onChange();
    };
    rng.oninput = touch; mute.onchange = touch;
    reset.onclick = () => {
      if (b.mix) { delete b.mix[l]; if (!Object.keys(b.mix).length) delete b.mix; }
      show({}); paint(); drawStrip(); onChange();
    };
    const lk = lockToggle(b, 'mix.' + l, r, () => [rng, mute], reset);
    r.append(labCell, rng, val, ml, reset, lk.t); paint(); lk.apply();
    return r;
  }
  // ---- build mode: lengths and totals ----
  const bpmNow = () => { const v = Number(songValue('bpm')); return v >= 60 && v <= 140 ? v : 100; };
  const reverbNow = () => { const v = Number(songValue('reverb')); return isFinite(v) ? v : 0.5; };
  const lengthNow = () => (bm && blocks.length ? fixedLength(cleanBars(), bpmNow(), reverbNow(), loop) : null);
  const cleanBars = () => blocks.map((b) => ({ ...b, bars: b.bars || DEFAULT_BARS }));
  const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
  function problem() {
    if (!bm) return null;
    if (!blocks.length) return 'Build mode: add at least one block to the timeline.';
    const len = lengthNow();
    if (len > MAX_SONG) return `This timeline makes a ${mmss(len)} song, over the ${MAX_SONG} s (10:00) maximum. Shorten some blocks or remove blocks.`;
    return null;
  }
  function drawTotal() {
    const box = $('bmTotal'), warn = $('bmWarn');
    $('bSecs').textContent = '';
    if (!bm) return;
    if (!blocks.length) { box.textContent = 'Empty timeline'; warn.hidden = true; return; }
    const m = musicSeconds(cleanBars(), bpmNow()), len = lengthNow();
    box.textContent = `${totalBars(cleanBars())} bars · music ${m.toFixed(1)} s + ${loop ? 'no tail (loop)' : 'reverb tail'} = song ${len} s (${mmss(len)}) at ${Math.round(bpmNow())} BPM`;
    const b = blocks[sel];
    if (b) { const i = sel; $('bSecs').textContent = `= ${(musicSeconds(cleanBars().slice(0, i + 1), bpmNow()) - musicSeconds(cleanBars().slice(0, i), bpmNow())).toFixed(1)} s`; }
    const pr = problem();
    warn.hidden = !pr; warn.textContent = pr || '';
  }
  const songMix = (l) => songValue('mix.' + l) || { level: 0.8, mute: false };

  // What goes into the job: only the overrides, plus type and weight.
  function cleanForSave() { return clone(blocks).map((b) => { for (const k of Object.keys(b)) if (b[k] === undefined || b[k] === null) delete b[k]; if (bm) { b.bars = b.bars || DEFAULT_BARS; b.weight = Math.min(100, b.bars); } else delete b.bars; return b; }); }

  function refresh() {
    fillPicker();
    $('shape2').hidden = !engine2;
    $('buildMode').checked = bm; $('buildPanel').hidden = !bm; $('shape2').classList.toggle('building', bm);
    $('bLoop').checked = loop;
    drawStrip(); drawPanel();
  }
  refresh();

  return {
    isV2: () => engine2,
    // Presets, tunings, meters and the extra scales need the v2 engine: switch it on with the classic shape.
    forceV2() {
      if (engine2) return;
      engine2 = true; formula = 'classic'; blocks = clone(FORMULAS.classic.blocks); loop = false; sel = 0; undo = [];
      refresh(); onChange();
    },
    // Settings to add to the job when blocks are in use.
    build: () => bm,
    estimate: () => lengthNow(),
    problem,
    // In build mode the length follows from the blocks (and the BPM shown).
    collect() {
      if (!engine2) return {};
      const o = { formula, loop, blocks: cleanForSave() };
      // length is left to the engine (it adds the tail from the song's resolved reverb); the app shows an estimate
      if (bm && blocks.length) o.bpm = bpmNow();
      return o;
    },
    // Load from a saved song's settings (v2 songs carry their blocks).
    apply(settings) {
      if (settings && hasBars(settings.blocks)) {
        if (!bm) { park(); bm = true; unpark('bld'); }
        formula = settings.formula || 'my-formula'; blocks = clone(settings.blocks); loop = !!settings.loop; sel = 0; undo = [];
        refresh(); return;
      }
      if (bm) { park(); bm = false; unpark('std'); }
      if (settings && Array.isArray(settings.blocks) && settings.blocks.length) {
        engine2 = true; formula = settings.formula || 'classic'; blocks = clone(settings.blocks); loop = !!settings.loop; sel = 0;
      } else if (settings && typeof settings.formula === 'string' && FORMULAS[settings.formula]) {
        engine2 = true; formula = settings.formula; blocks = clone(FORMULAS[formula].blocks); loop = !!FORMULAS[formula].loop; sel = 0;
      } else if (settings && ['v', 'style', 'energy', 'octave', 'motif', 'loop', 'preset', 'tuning', 'meter', 'drone', 'chords', 'voicing', 'melody', 'orn'].some((k) => settings[k] != null)) {
        engine2 = true;
      } else engine2 = false;
      refresh();
    },
    setInfo(i, resolved) {
      info = i && i.blocks ? { n: blocks.length, blocks: i.blocks.map((b, n) => ({ ...b, idx: b.idx ?? n })), bpm: i.bpm, reverb: resolved && resolved.reverb } : null;
      drawStrip(); drawDropped();
    },
    // For the saved browser state.
    dump() { park(); return { engine2: parked.std ? parked.std.engine2 : engine2, formula: parked.std ? parked.std.formula : formula, blocks: (parked.std || { blocks }).blocks, loop: (parked.std || { loop }).loop, sel: (parked.std || { sel }).sel, bm, build: { formula: parked.bld.formula, blocks: parked.bld.blocks, loop: parked.bld.loop, sel: parked.bld.sel } }; },
    load(s) {
      if (!s) return;
      const b0 = s.blocks && s.blocks.length ? s.blocks : clone(FORMULAS.classic.blocks);
      parked.std = { engine2: !!s.engine2, formula: s.formula || 'classic', blocks: b0, loop: !!s.loop, sel: Math.min(s.sel || 0, b0.length - 1), undo: [] };
      if (s.build && Array.isArray(s.build.blocks)) parked.bld = { formula: s.build.formula || 'my-formula', blocks: s.build.blocks, loop: !!s.build.loop, sel: Math.min(s.build.sel || 0, Math.max(0, s.build.blocks.length - 1)), undo: [] };
      bm = false; unpark('std');
      if (s.bm) { park(); bm = true; unpark('bld'); }
      refresh();
    },
    redraw() { drawPanel(); },
  };
}
