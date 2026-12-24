// Turns {seed, settings} into a plan: sections, chords, and note events per layer.
// No audio here, only decisions.
import { makeRng } from './rng.js';
import {
  SCALES, PROGRESSIONS_MINOR, PROGRESSIONS_MAJOR, chordFor, degToSemis, mtof,
} from './theory.js';

const SECTIONS = [
  ['intro', 15], ['build', 20], ['bloom', 20], ['breakdown', 15], ['peak', 20], ['outro', 10],
];
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

// Whole phrases per section. Any leftover bars go to the outro so the song
// length stays within a bar of the request.
function allocatePhrases(n) {
  if (n < 6) { // very short song: keep intro and outro, share the rest in the usual proportions
    const p = [1, 0, 0, 0, 0, 1];
    for (let r = n - 2; r > 0; r--) {
      let best = 2, bd = -Infinity;
      for (const i of [1, 2, 3, 4]) { const d = (SECTIONS[i][1] / 100) * n - p[i]; if (d > bd) { bd = d; best = i; } }
      p[best]++;
    }
    return p;
  }
  const q = SECTIONS.map(([, w]) => (w / 100) * n);
  const p = q.map((x) => Math.max(1, Math.floor(x)));
  let sum = p.reduce((a, b) => a + b, 0);
  while (sum > n) {
    let best = -1, bd = -Infinity;
    p.forEach((v, i) => { if (v > 1 && v - q[i] > bd) { bd = v - q[i]; best = i; } });
    p[best]--; sum--;
  }
  while (sum < n) {
    let best = 0, bd = -Infinity;
    p.forEach((v, i) => { if (q[i] - v > bd) { bd = q[i] - v; best = i; } });
    p[best]++; sum++;
  }
  return p;
}

function makeMotif(rng, s, melLen) {
  const n = clamp(Math.round(3 + s.density * 7), 3, 10);
  const evens = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28];
  const odds = [3, 7, 11, 15, 19, 23, 27];
  const on = new Set([0]);
  while (on.size < n) on.add(rng.chance(0.1 + 0.2 * s.density) ? rng.pick(odds) : rng.pick(evens));
  const steps = [...on].sort((a, b) => a - b);
  const maxD = 3 + Math.round(s.range * 7), minD = -2;
  let deg = rng.pick([0, 2, 4]);
  const moves = [-3, -2, -1, -1, 0, 1, 1, 2, 3];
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
  // End on a stable note.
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

export function compose(seed, s) {
  const bpm = s.bpm;
  const beatSec = 60 / bpm, barSec = beatSec * 4, stepSec = beatSec / 4;
  // The WAV is exactly s.length seconds. Whole bars of music, then whatever is
  // left (at least a second) is the reverb tail.
  const wantTail = Math.min(3 + 7 * s.reverb, 0.3 * s.length);
  let bars = Math.max(2, Math.floor((s.length - wantTail) / barSec));
  while (bars > 2 && s.length - bars * barSec < 1) bars--;
  const tailSec = s.length - bars * barSec;
  const phraseBars = bars >= 48 ? 8 : bars >= 24 ? 4 : bars >= 12 ? 2 : 1;
  const nPhr = Math.floor(bars / phraseBars);
  const alloc = allocatePhrases(nPhr);

  const sections = [];
  let bar = 0;
  SECTIONS.forEach(([name], i) => {
    const b = alloc[i] * phraseBars;
    sections.push({ name, startBar: bar, bars: b });
    bar += b;
  });
  sections[5].bars += bars - bar; // leftover bars to the outro
  const sectionAt = (b) => sections.find((x) => b < x.startBar + x.bars) || sections[5];

  const scale = SCALES[s.scale];
  const mel = scale.melody;
  const keyRoot = 33 + ((s.key - 33) % 12 + 12) % 12; // MIDI 33..44

  // Harmony
  const hr = makeRng(seed, 'harmony');
  const major = s.scale === 'major' || s.scale === 'lydian';
  const base = hr.pick(major ? PROGRESSIONS_MAJOR : PROGRESSIONS_MINOR);
  const alt = hr.pick([4, 6, 3, 5].filter((d) => d !== base[3]));
  const progB = [base[0], base[1], base[2], alt];
  const progRot = [base[2], base[3], base[0], base[1]];
  const progFor = (sec, phr) => {
    if ((sec.name === 'bloom' || sec.name === 'peak') && phr % 2 === 1) return progB;
    if (sec.name === 'breakdown') return progRot;
    return base;
  };

  // Chord segments of two bars
  const segs = [];
  for (let b = 0; b < bars; b += 2) {
    const sec = sectionAt(b);
    const inSec = b - sec.startBar;
    const phr = Math.floor(inSec / phraseBars);
    const blk = Math.floor(inSec / 2) % 4;
    const deg = progFor(sec, phr)[blk];
    segs.push({
      bar0: b, bar1: Math.min(b + 2, bars), sec, phr, blk,
      chord: chordFor(s.scale, deg),
      t0: b * barSec, t1: Math.min(b + 2, bars) * barSec,
    });
  }

  const barInfo = [];
  for (let b = 0; b < bars; b++) {
    const sec = sectionAt(b);
    barInfo.push({ sec, name: sec.name, inSec: b - sec.startBar, frac: (b - sec.startBar) / sec.bars });
  }

  const swing = s.swing * 0.33 * stepSec;
  const stepT = (bar0, step) => (bar0 * 16 + step) * stepSec + (step % 2 ? swing : 0);

  const ev = { harp: [], pad: [], arp: [], lead: [], bass: [], kick: [], clap: [], hat: [], shimmer: [] };
  const rootOf = (c, lowOnly) => (c.rootPc > 6 ? c.rootPc - 12 : c.rootPc);

  // Motifs: A is the tune, B is a related answer (A reshaped and moved up).
  const motif = makeMotif(makeRng(seed, 'motif'), s, mel.length);
  const motifB = varyMotif(motif, 0.45, makeRng(seed, 'motifB')).map((n) => ({ ...n, deg: n.deg + 1 }));
  const OPEN = 3; // the first notes of A open every block, so the theme stays recognisable

  // Per-song character so different seeds differ in timbre, not only in notes.
  const cr = makeRng(seed, 'character');
  const character = {
    arpOct: cr.pick([24, 24, 36]), leadOct: cr.pick([12, 24, 24]), padDetune: cr.range(6, 16),
    delayBeats: cr.pick([0.75, 0.75, 0.5, 1.0]), kickPitch: cr.range(42, 54), leadSub: cr.range(0.1, 0.4),
    leadSaw: cr.range(0.2, 0.45),
  };
  const meldeg = (deg) => degToSemis(mel, deg);

  // Harp string panning stays the same all song
  const pr = makeRng(seed, 'harp-pan');
  const pans = [-0.7, -0.4, -0.15, 0.15, 0.4, 0.7].map((p) => p + pr.range(-0.08, 0.08));
  for (let i = pans.length - 1; i > 0; i--) { const j = pr.int(0, i); [pans[i], pans[j]] = [pans[j], pans[i]]; }

  // Arp
  const ar = makeRng(seed, 'arp');
  const arpSeqs = [[0, 1, 2, 3, 4, 3, 2, 1], [0, 2, 1, 3, 2, 4, 3, 5], [0, 1, 2, 3, 4, 5, 6, 7], [0, 4, 1, 5, 2, 6, 3, 7],
    [0, 2, 4, 2, 5, 2, 4, 2], [0, 3, 1, 4, 2, 5, 3, 6], [7, 5, 3, 1, 6, 4, 2, 0]];
  const seqA = ar.pick(arpSeqs), seqB = ar.pick(arpSeqs);

  const leadCfg = {
    bloom: { fac: 0.6, vel: 0.9 },
    breakdown: { fac: 0.4, vel: 0.55, blocks: [0, 2] },
    peak: { fac: 1.0, vel: 1.0, dbl: true },
    outro: { fac: 0.3, vel: 0.7 },
  };
  const blockBase = [0.15, 0.45, 0.2, 0.75];
  const leadRng = makeRng(seed, 'lead-rest');

  const arpOn = new Set(['build', 'bloom', 'breakdown', 'peak', 'outro']);
  const bassOn = new Set(['build', 'bloom', 'peak', 'outro']);
  const beatOn = new Set(['build', 'bloom', 'peak', 'outro']);
  const arpRng = makeRng(seed, 'arp-gate');
  const hatRng = makeRng(seed, 'hat');
  const bassRng = makeRng(seed, 'bass');

  segs.forEach((g, j) => {
    const c = g.chord, name = g.sec.name;
    const rp = rootOf(c);
    const nb = g.bar1 - g.bar0;

    // Pad: root, 3rd, 5th, 7th plus octave of the root
    const padMidis = [0, 1, 2, 3].map((k) => keyRoot + 12 + rp + c.intervals[k]);
    padMidis.push(keyRoot + 24 + rp);
    for (const m of padMidis) ev.pad.push({ t0: g.t0, t1: g.t1, midi: m, vel: m === padMidis[4] ? 0.5 : 1 });

    // Harp: six strings tuned to the chord, two octaves
    const sp = [];
    for (let k = 0; k < 4; k++) sp.push(keyRoot + 24 + rp + c.intervals[k]);
    sp.push(keyRoot + 36 + rp + c.intervals[0], keyRoot + 36 + rp + c.intervals[2]);
    sp.sort((a, b) => a - b);
    sp.forEach((m, idx) => ev.harp.push({ t0: g.t0, t1: g.t1, midi: m, idx, pan: pans[idx] }));

    // Arpeggio
    if (arpOn.has(name)) {
      const pool = [];
      for (const o of [0, 1]) for (let k = 0; k < 4; k++) pool.push(keyRoot + character.arpOct + rp + c.intervals[k] + 12 * o);
      pool.sort((a, b) => a - b);
      const seq = g.blk % 2 ? seqB : seqA;
      for (let st = 0; st < nb * 16; st++) {
        const open = name === 'build' ? 0.3 + 0.7 * ((g.bar0 - g.sec.startBar + st / 16) / g.sec.bars) : 1;
        const p = (st % 2 === 0 ? 0.95 : 0.2 + 0.8 * s.density) * (0.4 + 0.6 * open);
        if (!arpRng.chance(p)) continue;
        const vel = (st % 4 === 0 ? 1 : 0.65) * (name === 'breakdown' ? 0.6 : 1);
        ev.arp.push({
          t: stepT(g.bar0, st), midi: pool[seq[st % seq.length] % pool.length], vel,
          pan: st % 2 ? 0.35 : -0.35, open,
        });
      }
    }

    // Lead motif
    const lc = leadCfg[name];
    const rest = (name === 'bloom' || name === 'outro') && g.blk === 1 && leadRng.chance(0.35);
    if (lc && !rest && (!lc.blocks || lc.blocks.includes(g.blk))) {
      const amount = clamp(blockBase[g.blk] * lc.fac * (0.5 + 1.5 * s.variation), 0, 1);
      const vr = makeRng(seed, 'var' + j);
      const src = g.blk === 2 ? motifB : motif;
      const lift = g.phr % 2 === 1 && name !== 'breakdown' ? 2 : 0;
      const open = motif.slice(0, OPEN), cut = open[open.length - 1].step;
      const varied = (amount > 0 ? varyMotif(src, amount, vr) : src).filter((n) => n.step > cut).map((n) => ({ ...n, deg: n.deg + lift }));
      const notes = [...open, ...varied];
      let shift = 0, bd = 99;
      mel.forEach((m, i) => { const d = Math.min(Math.abs(m - c.rootPc), 12 - Math.abs(m - c.rootPc)); if (d < bd) { bd = d; shift = i; } });
      for (const n of notes) {
        if (n.step >= nb * 16) continue;
        const midi = keyRoot + character.leadOct + meldeg(n.deg + shift);
        const t = stepT(g.bar0, n.step);
        const dur = n.len * stepSec * 0.95;
        ev.lead.push({ t, dur, midi, vel: lc.vel, pan: 0.1 });
        if (lc.dbl) ev.lead.push({ t, dur, midi: midi + 12, vel: lc.vel * 0.4, pan: -0.2 });
      }
    }

    // Bass, kick, hat, shimmer by bar
    for (let b = g.bar0; b < g.bar1; b++) {
      const bi = barInfo[b];
      const sec = bi.name;
      const bt = b * barSec;
      if (bassOn.has(sec)) {
        let bm = keyRoot + rp; if (bm < 31) bm += 12;
        for (const st of [2, 6, 10, 14]) {
          const up = sec === 'peak' && st === 14 && bassRng.chance(0.5);
          ev.bass.push({ t: stepT(b, st), dur: stepSec * 1.7, midi: up ? bm + 12 : bm, vel: st === 2 ? 1 : 0.85 });
        }
        if (sec === 'peak' && bassRng.chance(0.4)) ev.bass.push({ t: stepT(b, 15), dur: stepSec * 0.9, midi: bm, vel: 0.6 });
      }
      if (beatOn.has(sec)) {
        const half = sec === 'build' && bi.frac < 0.5;
        for (let beat = 0; beat < 4; beat++) {
          if (half && beat % 2) continue;
          ev.kick.push({ t: bt + beat * beatSec, vel: beat === 0 ? 1 : 0.9 });
          if (beat % 2 === 1 && !(sec === 'build' && bi.frac < 0.25)) ev.clap.push({ t: bt + beat * beatSec, vel: sec === 'peak' ? 1 : 0.8 });
        }
        for (const st of [2, 6, 10, 14]) {
          ev.hat.push({ t: stepT(b, st), vel: 1, open: true, pan: st % 4 === 2 ? 0.25 : -0.25 });
        }
        for (const st of [3, 7, 11, 15]) {
          if (hatRng.chance(0.15 + 0.35 * s.density)) ev.hat.push({ t: stepT(b, st), vel: 0.35, open: false, pan: 0.3 });
        }
      }
      const first = bi.inSec === 0;
      if ((first && (sec === 'bloom' || sec === 'peak')) || (bi.inSec % 4 === 0 && ['build', 'bloom', 'peak', 'breakdown', 'outro'].includes(sec))) {
        ev.shimmer.push({ t: bt, vel: first && (sec === 'bloom' || sec === 'peak') ? 1 : 0.55, fc: mtof(keyRoot + 60 + rp) });
      }
      if (b === sectionAt(b).startBar + sectionAt(b).bars - 1 && (sec === 'intro' || sec === 'breakdown')) {
        ev.shimmer.push({ t: bt + 2 * beatSec, vel: 0.8, fc: mtof(keyRoot + 64 + rp) }); // riser into the next section
      }
    }
  });

  // Layer gain curves, one value per beat (linearly interpolated while mixing).
  const GAINS = {
    intro:     { harp: [0.7, 1], pad: [0.4, 0.9], arp: 0, lead: 0, bass: 0, perc: 1 },
    build:     { harp: [0.8, 0.6], pad: [0.9, 1], arp: [0.5, 1], lead: 0, bass: [0.7, 1], perc: 1 },
    bloom:     { harp: 0.6, pad: 1, arp: 1, lead: 1, bass: 1, perc: 1 },
    breakdown: { harp: [0.9, 1], pad: 1, arp: 0.45, lead: 0.8, bass: 0, perc: 1 },
    peak:      { harp: 0.7, pad: 1, arp: 1, lead: 1, bass: 1, perc: 1 },
  };
  const exitOrder = ['perc', 'bass', 'lead', 'arp', 'pad', 'harp'];
  const totalBeats = bars * 4;
  const gains = {};
  for (const layer of ['harp', 'pad', 'arp', 'lead', 'bass', 'perc']) {
    const cur = new Float32Array(totalBeats + 1);
    for (let k = 0; k <= totalBeats; k++) {
      const b = Math.min(bars - 1, Math.floor(k / 4));
      const sec = sectionAt(b);
      const frac = clamp((k / 4 - sec.startBar) / sec.bars, 0, 1);
      let g;
      if (sec.name === 'outro') {
        const i = exitOrder.indexOf(layer);
        const end = 0.25 + i * 0.15;
        g = 1 - clamp((frac - (end - 0.15)) / 0.15, 0, 1);
        if (layer === 'harp' || layer === 'pad') g = Math.min(g, 1);
      } else {
        const v = GAINS[sec.name][layer];
        g = Array.isArray(v) ? v[0] + (v[1] - v[0]) * frac : v;
      }
      cur[k] = g;
    }
    gains[layer] = cur;
  }

  gains.binaural = gains.pad;
  return {
    bpm, beatSec, barSec, stepSec, bars, phraseBars, totalSec: bars * barSec, tailSec, character,
    sections, keyRoot, scale: s.scale, events: ev, gains, motif, segs,
    progression: base,
  };
}
