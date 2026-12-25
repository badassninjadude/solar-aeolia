// v2 composer: turns {seed, resolved settings with blocks} into a plan.
// No audio here, only decisions: block layout, tempo map, control curves, chords and note events.
import { makeRng } from './rng.js';
import { SCALES, PROGRESSIONS_MINOR, PROGRESSIONS_MAJOR, chordFor, degToSemis, mtof } from './theory.js';
import { BLOCKS, arrangement } from './blocks.js';
import { STYLES } from './styles.js';
import { smooth } from './dsp2.js';
import { SCALES2, chordFor2, CHORD_MOVES, METERS, MELODY_STYLES, tuneMidi } from './scales2.js';

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const lerp = (a, b, t) => a + (b - a) * t;
const LAYERS6 = ['harp', 'pad', 'arp', 'lead', 'bass', 'perc'];
const ENERGY_LAYERS = new Set(['arp', 'lead', 'bass', 'perc']);
export const PREROLL = 4; // seconds of lead-in rendered before a loopable song's first beat

// ---- the tune (same recipes as v1, copied because v1 is frozen) ----
function makeMotif(rng, s, melLen, mstyle) {
  const n = clamp(Math.round(3 + s.density * 7), 3, 10);
  const evens = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28];
  const odds = [3, 7, 11, 15, 19, 23, 27];
  const on = new Set([0]);
  while (on.size < n) on.add(rng.chance(mstyle && mstyle.off != null ? mstyle.off * 0.5 : 0.1 + 0.2 * s.density) ? rng.pick(odds) : rng.pick(evens));
  const steps = [...on].sort((a, b) => a - b);
  const maxD = 3 + Math.round(s.range * 7), minD = -2;
  let deg = rng.pick([0, 2, 4]);
  const moves = mstyle && mstyle.moves ? mstyle.moves : [-3, -2, -1, -1, 0, 1, 1, 2, 3];
  const notes = steps.map((st, i) => {
    if (i > 0) {
      let d = deg + rng.pick(moves);
      if (d > maxD) d = maxD - 1 - rng.int(0, 1);
      if (d < minD) d = minD + 1 + rng.int(0, 1);
      deg = d;
    }
    const next = i + 1 < steps.length ? steps[i + 1] : 32;
    return { step: st, len: Math.min(next - st, 8), deg };
  });
  const last = notes[notes.length - 1];
  last.deg = [0, 2, 4, melLen].reduce((b, c) => (Math.abs(c - last.deg) < Math.abs(b - last.deg) ? c : b));
  last.len = Math.min(8, 32 - last.step);
  return notes;
}

function varyMotif(notes, amount, rng) {
  const out = [];
  for (const n of notes) {
    if (rng.chance(amount * 0.12) && n.step > 0) continue;
    const m = { ...n };
    if (rng.chance(amount * 0.5)) m.deg += rng.pick([-2, -1, 1, 2]);
    out.push(m);
    if (n.len >= 2 && rng.chance(amount * 0.25)) {
      const h = Math.floor(n.len / 2);
      m.len = h;
      out.push({ step: n.step + h, len: n.len - h, deg: m.deg + rng.pick([-1, 1]) });
    }
  }
  return out;
}

// A block with less (or more) density than the song thins (or splits) the motif's weaker notes.
function reshape(notes, dd, rng) {
  if (Math.abs(dd) < 0.03) return notes;
  const out = [];
  for (const n of notes) {
    if (dd < 0 && n.step % 4 !== 0 && rng.chance(Math.min(0.85, -dd * 1.8))) continue;
    if (dd > 0 && n.len >= 2 && rng.chance(Math.min(0.8, dd * 1.4))) {
      const h = Math.floor(n.len / 2);
      out.push({ ...n, len: h }, { step: n.step + h, len: n.len - h, deg: n.deg + (rng.chance(0.5) ? 1 : -1) });
    } else out.push(n);
  }
  return out;
}

// ---- block layout and tempo map ----
// Whole phrases per block, shared out by weight. When there are more blocks than phrases the
// lowest-weight middle blocks are dropped (first and last always stay).
function layout(blocksIn, B) {
  if (blocksIn.every((b) => b.bars > 0)) { // exact bars (build mode): no sharing out, nothing dropped
    const phraseBars = B >= 48 ? 8 : B >= 24 ? 4 : B >= 12 ? 2 : 1;
    let bar = 0;
    const list = blocksIn.map((b, i) => { const o = { ...b, src: i, startBar: bar }; bar += b.bars; return o; });
    return { list, phraseBars };
  }
  const phraseBars = B >= 48 ? 8 : B >= 24 ? 4 : B >= 12 ? 2 : 1;
  const nPhr = Math.max(1, Math.floor(B / phraseBars));
  const list = blocksIn.map((b, i) => ({ ...b, src: i }));
  while (list.length > nPhr && list.length > 1) {
    let drop = list.length - 1, lo = Infinity;
    for (let i = 1; i < list.length - 1; i++) if (list[i].weight < lo) { lo = list[i].weight; drop = i; }
    list.splice(drop, 1);
  }
  const W = list.reduce((a, b) => a + b.weight, 0);
  const q = list.map((b) => (b.weight / W) * nPhr);
  const p = q.map((x) => Math.max(1, Math.floor(x)));
  let sum = p.reduce((a, b) => a + b, 0);
  while (sum > nPhr) {
    let best = -1, bd = -Infinity;
    p.forEach((v, i) => { if (v > 1 && v - q[i] > bd) { bd = v - q[i]; best = i; } });
    if (best < 0) break;
    p[best]--; sum--;
  }
  while (sum < nPhr) {
    let best = 0, bd = -Infinity;
    p.forEach((v, i) => { if (q[i] - v > bd) { bd = q[i] - v; best = i; } });
    p[best]++; sum++;
  }
  let bar = 0;
  list.forEach((b, i) => { b.bars = p[i] * phraseBars; b.startBar = bar; bar += b.bars; });
  list[list.length - 1].bars += B - bar; // leftover bars go to the last block
  return { list, phraseBars };
}

// Beat durations. A block with `bpm` plays at that tempo; with `ramp` it glides there linearly
// from where the previous block ended, over the whole block. kf scales every tempo (loops).
function tempoMap(list, songBpm, kf, offset, BPB = 4) {
  const beatSec = [];
  let prev = songBpm;
  for (const b of list) {
    const target = b.bpm ?? songBpm, n = b.bars * BPB;
    b.bpm0 = b.ramp ? prev : target; b.bpm1 = target;
    for (let j = 0; j < n; j++) beatSec.push(60 / ((b.ramp ? prev + (target - prev) * (j + 0.5) / n : target) * kf));
    prev = target;
  }
  const beatTime = new Float64Array(beatSec.length + 1);
  beatTime[0] = offset;
  for (let k = 0; k < beatSec.length; k++) beatTime[k + 1] = beatTime[k] + beatSec[k];
  return { beatSec, beatTime, total: beatTime[beatSec.length] - offset };
}

// Adds one lead note, possibly with an ornament: grace, cut, mordent, roll, trill (extra short notes)
// or slide (the note glides up from just below). Draws come from their own stream, so plain songs are untouched.
function addOrnament(out, n, mel, deg, base, rng, amount, mstyle) {
  const list = mstyle && mstyle.orn.length ? mstyle.orn : [['slide', 2], ['grace', 1], ['mordent', 1]];
  if (!rng.chance(clamp(amount * 0.6, 0, 1)) || n.dur < 0.12) { out.push(n); return; }
  const tot = list.reduce((a, b) => a + b[1], 0);
  let x = rng.range(0, tot), kind = list[0][0];
  for (const [k, w] of list) { if (x < w) { kind = k; break; } x -= w; }
  const up = n.midi - degToSemis(mel, deg) + degToSemis(mel, deg + 1) + (base - base);
  const down = n.midi - degToSemis(mel, deg) + degToSemis(mel, deg - 1);
  const short = Math.min(0.07, n.dur * 0.2);
  const seq = (pitches) => { let t = n.t; pitches.forEach((m, k) => { const last = k === pitches.length - 1; const d = last ? n.dur - (t - n.t) : short; out.push({ ...n, t, dur: Math.max(0.03, d), midi: m, vel: n.vel * (last ? 1 : 0.7) }); t += short; }); };
  if (kind === 'slide') out.push({ ...n, from: down, glide: Math.min(0.18, n.dur * 0.4) });
  else if (kind === 'grace' || kind === 'cut') seq([kind === 'cut' ? up + 0 : down, n.midi]);
  else if (kind === 'mordent') seq([n.midi, up, n.midi]);
  else if (kind === 'roll') seq([n.midi, up, n.midi, down, n.midi]);
  else if (kind === 'trill') seq([n.midi, up, n.midi, up, n.midi]);
  else out.push(n);
}

export function compose2(seed, s) {
  const loop = !!s.loop;
  const MET = METERS[s.meter] || METERS['4/4'];
  const BPB = MET.bpb, SPB = MET.spb, SPBAR = BPB * SPB; // beats per bar, grid steps per beat, steps per bar
  const barSec0 = 60 * BPB / s.bpm;
  const blocksIn = s.blocks;
  const offset = loop ? PREROLL : 0;
  const wantTail = loop ? 0 : Math.min(3 + 7 * s.reverb, 0.3 * s.length);

  // Choose the number of bars so the music fits the length (leaving a tail of at least a second),
  // whatever the tempo does. Loops instead pick the bar count closest to the length and scale
  // the tempo slightly so the music is exactly as long as the song.
  const build = (B, kf = 1) => { const L = layout(blocksIn, B); return { ...L, tm: tempoMap(L.list, s.bpm, kf, offset, BPB), B }; };
  let cur, kf = 1;
  const fixedBars = blocksIn.every((b) => b.bars > 0);
  if (fixedBars) {
    // Build mode: the blocks set the bar count. Loops nudge the tempo to fill the length exactly.
    const B = blocksIn.reduce((a, b) => a + b.bars, 0);
    cur = build(B);
    if (loop) { kf = cur.tm.total / s.length; cur = build(B, kf); }
    else if (cur.tm.total > s.length - 1) throw new Error(`The blocks need ${cur.tm.total.toFixed(1)} s of music plus a 1 s tail; the length is ${s.length} s.`);
  } else if (loop) {
    const B0 = Math.max(2, Math.round(s.length / barSec0));
    let bestScore = Infinity;
    for (let B = Math.max(2, B0 - 4); B <= B0 + 4; B++) {
      const c = build(B), score = Math.abs(Math.log(c.tm.total / s.length));
      if (score < bestScore) { bestScore = score; cur = c; }
    }
    kf = cur.tm.total / s.length;
    cur = build(cur.B, kf);
  } else {
    const fits = (c) => c.tm.total <= s.length - wantTail && s.length - c.tm.total >= 1;
    let B = Math.max(2, Math.floor((s.length - wantTail) / barSec0));
    cur = build(B);
    while (B > 2 && !fits(cur)) cur = build(--B);
    for (let n = 0; n < 4000; n++) { const nx = build(B + 1); if (!fits(nx)) break; cur = nx; B++; }
  }
  const { list, phraseBars, tm } = cur;
  const bars = cur.B, totalBeats = bars * BPB;
  const { beatSec, beatTime } = tm;
  const totalSec = tm.total;
  const tailSec = loop ? 0 : s.length - totalSec;
  const lastBeatSec = beatSec[beatSec.length - 1];
  // Time (s) of a position in beats, also past the end of the music.
  const T = (pos) => {
    const k = Math.floor(pos);
    return k >= totalBeats ? beatTime[totalBeats] + (pos - totalBeats) * lastBeatSec : beatTime[k] + (pos - k) * beatSec[k];
  };

  // ---- per-block values: the song's unless the block overrides them ----
  const nB = list.length;
  const val = (i, k) => list[i][k] ?? s[k];
  const scaleOf = (i) => list[i].scale ?? s.scale;
  const keyPcOf = (i) => (list[i].key != null ? list[i].key : (((s.key + (list[i].transpose || 0)) % 12) + 12) % 12);
  const rootOfPc = (pc) => 33 + (((pc - 33) % 12) + 12) % 12;
  const mixOf = (i, l) => { const m = list[i].mix && list[i].mix[l]; return { level: m?.level ?? s.mix[l].level, mute: m?.mute ?? s.mix[l].mute }; };
  const on = (i, l) => { const m = mixOf(i, l); return !m.mute && m.level > 0; };
  const styleOf = (i) => STYLES[list[i].style] ? list[i].style : s.style;
  const epsOf = (i) => clamp(val(i, 'energy') - 0.5, -0.5, 0.5);

  // ---- control curves: one value per beat, blended smoothly across block boundaries ----
  const bStart = list.map((b) => b.startBar * BPB), bLen = list.map((b) => b.bars * BPB);
  const blockOfBeat = (k) => { for (let i = nB - 1; i > 0; i--) if (k >= bStart[i]) return i; return 0; };
  const fracIn = (i, k) => clamp((k - bStart[i]) / bLen[i], 0, 1);
  const halfWin = (i) => Math.min(8, 0.5 * Math.min(bLen[i], bLen[i + 1])) / 2;
  function curve(fn) {
    const out = new Float32Array(totalBeats + 1);
    for (let k = 0; k <= totalBeats; k++) {
      const i = blockOfBeat(k);
      let v = fn(i, fracIn(i, k));
      if (i + 1 < nB) { const h = halfWin(i), bd = bStart[i + 1]; if (k > bd - h) v = lerp(v, fn(i + 1, fracIn(i + 1, k)), smooth((k - (bd - h)) / (2 * h))); }
      if (i > 0) { const h = halfWin(i - 1), bd = bStart[i]; if (k < bd + h) v = lerp(fn(i - 1, fracIn(i - 1, k)), v, smooth((k - (bd - h)) / (2 * h))); }
      out[k] = v;
    }
    return out;
  }
  const curves = {
    brightness: curve((i) => val(i, 'brightness')),
    gust: curve((i) => val(i, 'gust')),
    reverb: curve((i) => val(i, 'reverb')),
    delay: curve((i) => val(i, 'delay')),
    pulse: curve((i) => val(i, 'pulse')),
    binaural: curve((i) => (on(i, 'binaural') ? val(i, 'binaural') : 0)),
    duck: curve((i) => (0.15 + 0.6 * val(i, 'pulse')) * STYLES[styleOf(i)].pump),
  };
  const gains = {};
  for (const layer of LAYERS6) {
    gains[layer] = curve((i, frac) => {
      const m = mixOf(i, layer);
      if (m.mute) return 0;
      return m.level * arrangement(list[i].type, layer, frac) * (ENERGY_LAYERS.has(layer) ? 1 + 0.8 * epsOf(i) : 1);
    });
  }
  gains.binaural = curve((i, frac) => { const m = mixOf(i, 'binaural'); return m.mute ? 0 : m.level * arrangement(list[i].type, 'pad', frac); });

  // ---- harmony ----
  const hr = makeRng(seed, 'harmony');
  const major = s.scale === 'major' || s.scale === 'lydian' || !!SCALES2[s.scale].major;
  const base = [...hr.pick(major ? PROGRESSIONS_MAJOR : PROGRESSIONS_MINOR)];
  const alt = hr.pick([4, 6, 3, 5].filter((d) => d !== base[3]));
  const chordMove = CHORD_MOVES[s.chords || 'auto'];
  if (chordMove && chordMove.prog) base.splice(0, 4, ...chordMove.prog);
  const progB = [base[0], base[1], base[2], alt];
  const progRot = [base[2], base[3], base[0], base[1]];
  const progFor = (kind, phr) => (kind === 'alt' ? (phr % 2 === 1 ? progB : base) : kind === 'rot' ? progRot : base);

  // Chord segments of two bars, per block. Before a key or scale change the last segment of the
  // block is already the dominant (V) chord of the new key, so the change resolves smoothly.
  const voicing = s.voicing || 'tertian';
  const chordF = (sc, d) => (voicing === 'tertian' && SCALES[sc] ? chordFor(sc, d) : chordFor2(sc, d, voicing));
  const segs = [];
  list.forEach((blk, i) => {
    for (let b = blk.startBar; b < blk.startBar + blk.bars; b += 2) {
      const inB = b - blk.startBar;
      const phr = Math.floor(inB / phraseBars), ci = Math.floor(inB / 2) % 4;
      const bar1 = Math.min(b + 2, blk.startBar + blk.bars);
      let keyPc = keyPcOf(i), scale = scaleOf(i), deg = progFor(BLOCKS[blk.type].prog, phr)[ci], pivot = false;
      if (bar1 === blk.startBar + blk.bars && i + 1 < nB && blk.bars >= 2 && (keyPcOf(i + 1) !== keyPc || scaleOf(i + 1) !== scale)) {
        keyPc = keyPcOf(i + 1); scale = scaleOf(i + 1); deg = 4; pivot = true;
      }
      segs.push({
        bar0: b, bar1, blockIdx: i, type: blk.type, phr, blk: ci, pivot, scale, keyRoot: rootOfPc(keyPc),
        chord: chordF(scale, deg), t0: T(b * BPB), t1: T(bar1 * BPB),
      });
    }
  });

  // Key as a smooth MIDI number per beat (glides, never jumps) for the binaural drone.
  const keyCurve = new Float32Array(totalBeats + 1);
  {
    let prev = segs[0].keyRoot, si = 0;
    const raw = new Float32Array(totalBeats + 1);
    for (let k = 0; k <= totalBeats; k++) {
      while (si + 1 < segs.length && k >= segs[si + 1].bar0 * BPB) si++;
      let v = segs[si].keyRoot;
      while (v - prev > 6) v -= 12;
      while (prev - v > 6) v += 12;
      raw[k] = prev = v;
    }
    for (let k = 0; k <= totalBeats; k++) {
      let a = 0, n = 0;
      for (let d = -2; d <= 2; d++) { const j = clamp(k + d, 0, totalBeats); a += raw[j]; n++; }
      keyCurve[k] = a / n;
    }
  }
  curves.keyRoot = keyCurve;

  // Delay time per beat follows the tempo.
  // (character.delayBeats is drawn below; the array is filled once it is known.)

  // ---- per-song character: same draws as v1, so a seed keeps its voice ----
  const cr = makeRng(seed, 'character');
  const character = {
    arpOct: cr.pick([24, 24, 36]), leadOct: cr.pick([12, 24, 24]), padDetune: cr.range(6, 16),
    delayBeats: cr.pick([0.75, 0.75, 0.5, 1.0]), kickPitch: cr.range(42, 54), leadSub: cr.range(0.1, 0.4),
    leadSaw: cr.range(0.2, 0.45),
  };
  const delaySec = new Float64Array(totalBeats + 1);
  for (let k = 0; k <= totalBeats; k++) delaySec[k] = character.delayBeats * beatSec[Math.min(k, beatSec.length - 1)];

  // ---- motifs: A is the tune, B a related answer, C a contrasting tune ----
  const mel0 = SCALES2[s.scale].melody;
  const mstyle = s.melody && s.melody !== 'auto' ? MELODY_STYLES[s.melody] : null;
  // The motif is written on a 32-step, two-bar grid; other meters stretch it to their own two bars.
  const gridF = (2 * SPBAR) / 32;
  const fit = (notes) => (gridF === 1 ? notes : notes.map((n) => ({ ...n, step: Math.round(n.step * gridF), len: Math.max(1, Math.round(n.len * gridF)) })));
  const motif = fit(makeMotif(makeRng(seed, 'motif'), s, mel0.length, mstyle));
  const motifB = varyMotif(motif, 0.45, makeRng(seed, 'motifB')).map((n) => ({ ...n, deg: n.deg + 1 }));
  const motifC = fit(makeMotif(makeRng(seed, 'motifC'), { density: clamp(s.density * 0.8 + 0.1, 0, 1), range: clamp(s.range + 0.15, 0, 1) }, mel0.length, mstyle));
  const MP = { steps: SPBAR, spb: SPB, groups: MET.groups };
  const OPEN = 3;

  const pr = makeRng(seed, 'harp-pan');
  const pans = [-0.7, -0.4, -0.15, 0.15, 0.4, 0.7].map((p) => p + pr.range(-0.08, 0.08));
  for (let i = pans.length - 1; i > 0; i--) { const j = pr.int(0, i); [pans[i], pans[j]] = [pans[j], pans[i]]; }

  const ar = makeRng(seed, 'arp');
  const arpSeqs = [[0, 1, 2, 3, 4, 3, 2, 1], [0, 2, 1, 3, 2, 4, 3, 5], [0, 1, 2, 3, 4, 5, 6, 7], [0, 4, 1, 5, 2, 6, 3, 7],
    [0, 2, 4, 2, 5, 2, 4, 2], [0, 3, 1, 4, 2, 5, 3, 6], [7, 5, 3, 1, 6, 4, 2, 0]];
  const seqA = ar.pick(arpSeqs), seqB = ar.pick(arpSeqs);
  const blockBase = [0.15, 0.45, 0.2, 0.75];
  const arpRng = makeRng(seed, 'arp-gate'), hatRng = makeRng(seed, 'hat'), bassRng = makeRng(seed, 'bass'), drumRng = makeRng(seed, 'drums');

  const ev = { harp: [], pad: [], arp: [], lead: [], bass: [], kick: [], clap: [], snare: [], tom: [], hat: [], shimmer: [] };
  const stepDurB = (b) => T(b * BPB + 1 / SPB) - T(b * BPB);
  const rootOf = (c) => (c.rootPc > 6 ? c.rootPc - 12 : c.rootPc);
  const barSegIdx = new Int32Array(bars);
  segs.forEach((g, j) => { for (let b = g.bar0; b < g.bar1; b++) barSegIdx[b] = j; });

  segs.forEach((g, j) => {
    const i = g.blockIdx, blk = list[i], bt = BLOCKS[g.type];
    const sty = styleOf(i), ST = STYLES[sty];
    const c = g.chord, rp = rootOf(c), nb = g.bar1 - g.bar0, keyRoot = g.keyRoot;
    const mel = SCALES2[g.scale].melody;
    const mark = { pad: ev.pad.length, harp: ev.harp.length, arp: ev.arp.length, lead: ev.lead.length, bass: ev.bass.length };
    const stepDur = T(g.bar0 * BPB + 1 / SPB) - T(g.bar0 * BPB);
    const eps = epsOf(i), dens = val(i, 'density'), rangeV = val(i, 'range'), vari = val(i, 'variation');
    const swSteps = clamp(val(i, 'swing') + ST.swingBias, 0, 1) * 0.33;
    const stepT = (bar, step) => T(bar * BPB + (step + (step % 2 ? swSteps : 0)) / SPB);

    // Pad: root, 3rd, 5th, 7th plus octave of the root
    if (on(i, 'pad')) {
      const padMidis = [0, 1, 2, 3].map((k) => keyRoot + 12 + rp + c.intervals[k]);
      padMidis.push(keyRoot + 24 + rp);
      for (const m of padMidis) ev.pad.push({ t0: g.t0, t1: g.t1, midi: m, vel: m === padMidis[4] ? 0.5 : 1, style: sty });
      if (s.drone === 'sustain') for (const m of [keyRoot + 12, keyRoot + 19]) ev.pad.push({ t0: g.t0, t1: g.t1, midi: m, vel: 0.7, style: sty });
    }
    // Harp: six strings tuned to the chord, two octaves
    if (on(i, 'harp')) {
      const sp = [];
      for (let k = 0; k < 4; k++) sp.push(keyRoot + 24 + rp + c.intervals[k]);
      sp.push(keyRoot + 36 + rp + c.intervals[0], keyRoot + 36 + rp + c.intervals[2]);
      sp.sort((a, b) => a - b);
      sp.forEach((m, idx) => ev.harp.push({ t0: g.t0, t1: g.t1, midi: m, idx, pan: pans[idx], style: sty }));
    }
    // Arpeggio
    if (bt.arp && on(i, 'arp')) {
      const pool = [];
      for (const o of [0, 1]) for (let k = 0; k < 4; k++) pool.push(keyRoot + character.arpOct + rp + c.intervals[k] + 12 * o);
      pool.sort((a, b) => a - b);
      const seq = g.blk % 2 ? seqB : seqA;
      for (let st = 0; st < nb * SPBAR; st++) {
        const open = bt.arp === 'open' ? 0.3 + 0.7 * ((g.bar0 - blk.startBar + st / SPBAR) / blk.bars) : 1;
        const p = ST.arpProb(st % SPBAR, dens, MP) * (0.4 + 0.6 * open) * (1 + 1.2 * eps);
        if (!arpRng.chance(clamp(p, 0, 1))) continue;
        const vel = (st % SPB === 0 ? 1 : 0.65) * (bt.arp === 'soft' ? 0.6 : 1);
        ev.arp.push({ t: stepT(g.bar0, st), midi: pool[seq[st % seq.length] % pool.length], vel, pan: st % 2 ? 0.35 : -0.35, open, style: sty });
      }
    }
    // Lead motif
    const lc = bt.lead;
    if (lc && on(i, 'lead')) {
      const rest = lc.rest && g.blk === 1 && makeRng(seed, 'lead-rest' + j).chance(0.35);
      if (!rest && (!lc.blocks || lc.blocks.includes(g.blk))) {
        const amount = clamp(blockBase[g.blk] * lc.fac * (0.5 + 1.5 * vari), 0, 1);
        const vr = makeRng(seed, 'var' + j);
        const want = val(i, 'motif');
        const pickC = want === 'C' || (want === 'auto' && bt.motifAuto === 'C');
        const srcM = want === 'A' ? motif : want === 'B' ? motifB : pickC ? motifC : g.blk === 2 ? motifB : motif;
        const lift = g.phr % 2 === 1 && g.type !== 'breakdown' ? 2 : 0;
        const head = (pickC ? motifC : motif).slice(0, OPEN), cut = head[head.length - 1].step;
        const varied = reshape((amount > 0 ? varyMotif(srcM, amount, vr) : srcM).filter((n) => n.step > cut), dens - s.density, vr);
        const rs = (0.4 + 1.2 * rangeV) / (0.4 + 1.2 * s.range);
        const sc = (d) => (rs === 1 ? d : Math.round(2 + (d - 2) * rs));
        const notes = [...head.map((n) => ({ ...n, deg: sc(n.deg) })), ...varied.map((n) => ({ ...n, deg: sc(n.deg + lift) }))];
        let shift = 0, bd = 99;
        mel.forEach((m, k) => { const d = Math.min(Math.abs(m - c.rootPc), 12 - Math.abs(m - c.rootPc)); if (d < bd) { bd = d; shift = k; } });
        const oct = val(i, 'octave');
        const orr = makeRng(seed, 'orn' + j);
        for (const n of notes) {
          if (n.step >= nb * SPBAR) continue;
          let midi = keyRoot + character.leadOct + 12 * oct + degToSemis(mel, n.deg + shift);
          while (midi < 36) midi += 12;
          const t = stepT(g.bar0, n.step), dur = n.len * 0.95 * stepDur;
          if (s.orn > 0) { addOrnament(ev.lead, { t, dur, midi, vel: lc.vel, pan: 0.1, style: sty, vib: s.orn }, mel, n.deg + shift, keyRoot + character.leadOct + 12 * oct, orr, s.orn, mstyle); if (lc.dbl) ev.lead.push({ t, dur, midi: midi + 12, vel: lc.vel * 0.4, pan: -0.2, style: sty }); continue; }
          ev.lead.push({ t, dur, midi, vel: lc.vel, pan: 0.1, style: sty });
          if (lc.dbl) ev.lead.push({ t, dur, midi: midi + 12, vel: lc.vel * 0.4, pan: -0.2, style: sty });
        }
      }
    }
    // Bass, drums, shimmer by bar
    for (let b = g.bar0; b < g.bar1; b++) {
      const inB = b - blk.startBar, frac = inB / blk.bars, last = b === blk.startBar + blk.bars - 1;
      if ((bt.bass || s.drone === 'tanpura') && on(i, 'bass')) {
        let bm = keyRoot + rp; if (bm < 31) bm += 12;
        const P = { intense: !!bt.intense, ...MP };
        const pat = ST.bassPat(P);
        if (s.drone === 'tanpura') {
          // Pa, Sa, Sa, low Sa, one pluck per quarter of the bar, in place of the bass line.
          const cyc = [keyRoot + 7, keyRoot + 12, keyRoot + 12, keyRoot];
          for (let q = 0; q < 4; q++) ev.bass.push({ t: stepT(b, Math.round(q * SPBAR / 4)), dur: SPBAR / 4 * 1.9 * stepDur, midi: cyc[q], vel: q === 3 ? 0.9 : 0.7, style: sty });
          bm = null;
        }
        else for (const [st, len, vel, oct] of pat) {
          const up = oct !== undefined ? oct : (bt.bassRun && sty === 'aeolian-drift' && st === 14 && bassRng.chance(0.5) ? 12 : 0);
          ev.bass.push({ t: stepT(b, st), dur: len * stepDurB(b), midi: bm + up, vel, style: sty });
        }
        if (bm !== null && bt.bassRun && sty === 'aeolian-drift' && bassRng.chance(0.4)) ev.bass.push({ t: stepT(b, 15), dur: 0.9 * stepDurB(b), midi: bm, vel: 0.6, style: sty });
      }
      if (on(i, 'perc')) {
        const mode = bt.beat;
        const fill = !!bt.fill && last;
        const velK = 1 + 0.3 * eps;
        const P = {
          ...MP, mode, frac, eps, dens, fill, intense: !!bt.intense, rnd: (p) => hatRng.chance(clamp(p, 0, 1)),
          kick: (st, v) => ev.kick.push({ t: stepT(b, st), vel: clamp(v * velK, 0, 1.2), style: sty }),
          clap: (st, v) => ev.clap.push({ t: stepT(b, st), vel: v, style: sty }),
          snare: (st, v) => ev.snare.push({ t: stepT(b, st), vel: v, style: sty }),
          hat: (st, v, open, pan) => ev.hat.push({ t: stepT(b, st), vel: v, open, pan, style: sty }),
          tom: (st, v, pitch) => ev.tom.push({ t: stepT(b, st), vel: v, pitch, style: sty }),
        };
        if (mode !== 'none' || fill) ST.drums(P);
        const first = inB === 0;
        const every = bt.shimmerEvery;
        if ((first && bt.shimmerFirst) || (every && inB % every === 0)) {
          ev.shimmer.push({ t: T(b * BPB), vel: first && bt.shimmerFirst ? 1 : 0.55, fc: mtof(keyRoot + 60 + rp), style: sty });
        }
        if (last && bt.riser) ev.shimmer.push({ t: T(b * BPB + BPB / 2), vel: 0.8, fc: mtof(keyRoot + 64 + rp), style: sty });
      }
    }
    if (s.tuning && s.tuning !== 'equal') {
      for (const k of ['pad', 'harp', 'arp', 'lead', 'bass']) for (let x = mark[k]; x < ev[k].length; x++) {
        const e = ev[k][x]; e.midi = tuneMidi(e.midi, keyRoot, s.tuning, g.scale);
        if (e.from != null) e.from = tuneMidi(e.from, keyRoot, s.tuning, g.scale);
      }
    }
  });
  void drumRng;

  const ctl = makeCtl(beatTime, totalBeats, curves);
  return {
    bpm: s.bpm, kf, loop, beatSec, beatTime, bars, totalBeats, phraseBars, totalSec, tailSec, offset, character, keyRoot: segs[0].keyRoot,
    blocks: list.map((b, i) => ({ idx: b.src, type: b.type, startBar: b.startBar, bars: b.bars, bpm0: b.bpm0 * kf, bpm1: b.bpm1 * kf, key: keyPcOf(i), scale: scaleOf(i), style: styleOf(i) })),
    events: ev, gains, curves, ctl, delaySec, segs, motif,
  };
}

// Reads a control curve at any time (seconds). Values are linear between beats.
function makeCtl(bt, totalBeats, curves) {
  const beatAt = (t) => {
    if (t <= bt[0]) return 0;
    if (t >= bt[totalBeats]) return totalBeats;
    let lo = 0, hi = totalBeats;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (bt[m] <= t) lo = m; else hi = m; }
    return lo + (t - bt[lo]) / (bt[lo + 1] - bt[lo]);
  };
  return {
    beatAt,
    at(name, t) {
      const c = curves[name], kf = beatAt(t), k = Math.floor(kf);
      return k >= totalBeats ? c[totalBeats] : c[k] + (c[k + 1] - c[k]) * (kf - k);
    },
  };
}
