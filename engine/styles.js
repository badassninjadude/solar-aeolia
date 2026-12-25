// Styles. A style is a full instrument set and a rhythm feel, not just levels:
//   pad / arp / lead / bass: oscillators, filters and envelopes (read by voices.js)
//   kick / snare / hat: drum sounds
//   arpProb / bassPat / drums: the patterns (read by plan2.js)
//   bpm: range used when BPM is left unset.  auto: centres for unset controls.
//   swingBias, pump (kick ducking amount), harp (harp loudness), cal (per-layer loudness trim)
// Oscillator tags: saw, tri, sine, pulse (pwm = wobbling pulse width), fm (r = modulator ratio, idx = depth)

import { WORLD_STYLES } from './worldstyles.js';

const even = (st) => st % 2 === 0;

export const STYLES = {
  // ---------- today's sound ----------
  'aeolian-drift': {
    name: 'Aeolian drift', bpm: [72, 130], swingBias: 0, pump: 1, harp: 1, auto: {},
    cal: { pad: 1, arp: 1, lead: 0.72, bass: 1, perc: 1 },
    pad: { pre: 0.9, att: 1.8, rel: 2.8, vel: 0.16, fc: (b) => 350 + 2600 * b, q: 0.6, lfo: 0.35, jit: 2.5,
      osc: [{ w: 'saw', c: -1, gl: 0.6, gr: 0.15 }, { w: 'saw', c: 0, gl: 0.35, gr: 0.35 }, { w: 'saw', c: 1, gl: 0.15, gr: 0.6 }] },
    arp: { kind: 'saw2', tau: (b) => 0.14 + 0.1 * b, fc: (b) => 1200 + 5500 * b, amp: 0.3, len: 0.6 },
    lead: { A: 0.03, R: 0.5, vib: 0.002, vibDelay: 0.4, fc: (b) => 800 + 3500 * b, fcEnv: 1.2, fcTau: 0.25, q: 0.8, amp: 0.3, sub: true,
      osc: [{ w: 'saw', c: -5.2, g: 'saw' }, { w: 'saw', c: 5.2, g: 'saw' }] },
    bass: { sine: 0.8, saw: 0.4, tri: 0, fc: (b) => 220 + 500 * b, q: 0.9, tau: 0.4, fenv: 0, amp: 0.5 },
    kick: { pitch: 1, sweep: 120, st: 0.03, dec: 0.2, drive: 1.8, amp: 0.7, len: 0.55, click: 0 },
    snare: { tone: 190, toneDec: 0.07, toneAmt: 0.6, nfc: 2500, nq: 0.8, nDec: 0.12, gate: 0, amp: 0.5 },
    hat: { fc: 7000, bright: 2000, vol: 0.08, volP: 0.08, openTau: 0.045, closedTau: 0.015 },
    arpProb: (st, d) => (even(st) ? 0.95 : 0.2 + 0.8 * d),
    bassPat: () => [[2, 1.7, 1], [6, 1.7, 0.85], [10, 1.7, 0.85], [14, 1.7, 0.85]],
    drums(P) {
      if (P.mode !== 'hats' && P.mode !== 'none') {
        for (let beat = 0; beat < 4; beat++) {
          if (P.mode === 'build' && P.frac < 0.5 && beat % 2) continue;
          if (P.mode === 'light' && beat % 2) continue;
          P.kick(beat * 4, (beat === 0 ? 1 : 0.9) * (P.mode === 'light' ? 0.75 : 1));
          if (beat % 2 === 1 && P.mode !== 'light' && !(P.mode === 'build' && P.frac < 0.25)) P.clap(beat * 4, P.intense ? 1 : 0.8);
        }
      }
      if (P.mode === 'none') return;
      for (const st of [2, 6, 10, 14]) P.hat(st, P.mode === 'hats' ? 0.5 : 1, true, st % 4 === 2 ? 0.25 : -0.25);
      if (P.eps > -0.3) for (const st of [3, 7, 11, 15]) if (P.rnd(0.15 + 0.35 * P.dens + 0.3 * P.eps)) P.hat(st, 0.35, false, 0.3);
    },
  },

  // ---------- driving, bright ----------
  'classic-trance': {
    name: 'Classic trance', bpm: [128, 140], swingBias: -0.1, pump: 1.5, harp: 0.526,
    auto: { pulse: [0.9, 0.08], brightness: [0.65, 0.15], reverb: [0.45, 0.2], delay: [0.4, 0.15], swing: [0.02, 0.05] },
    cal: { pad: 1.13, arp: 0.73, lead: 2.78, bass: 1.62, perc: 0.77 },
    pad: { pre: 0.5, att: 0.6, rel: 1.6, vel: 0.12, fc: (b) => 700 + 4200 * b, q: 0.7, lfo: 0.25, jit: 3.5,
      osc: [{ w: 'saw', c: -1.4, gl: 0.5, gr: 0.1 }, { w: 'saw', c: -0.7, gl: 0.4, gr: 0.2 }, { w: 'saw', c: 0, gl: 0.3, gr: 0.3 },
        { w: 'saw', c: 0.7, gl: 0.2, gr: 0.4 }, { w: 'saw', c: 1.4, gl: 0.1, gr: 0.5 }] },
    arp: { kind: 'pulse', pw: 0.4, tau: (b) => 0.08 + 0.06 * b, fc: (b) => 1800 + 6000 * b, amp: 0.3, len: 0.4 },
    lead: { A: 0.01, R: 0.45, vib: 0.0015, vibDelay: 0.3, fc: (b) => 1500 + 4500 * b, fcEnv: 1.0, fcTau: 0.3, q: 0.7, amp: 0.22,
      osc: [{ w: 'saw', c: -14, g: 0.2 }, { w: 'saw', c: -7, g: 0.2 }, { w: 'saw', c: 0, g: 0.2 }, { w: 'saw', c: 7, g: 0.2 }, { w: 'saw', c: 14, g: 0.2 }] },
    bass: { sine: 0.55, saw: 0.55, tri: 0, fc: (b) => 300 + 900 * b, q: 1.1, tau: 0.16, fenv: 1.2, amp: 0.5 },
    kick: { pitch: 1.05, sweep: 160, st: 0.025, dec: 0.16, drive: 2.8, amp: 0.72, len: 0.4, click: 0.3 },
    snare: { tone: 200, toneDec: 0.06, toneAmt: 0.4, nfc: 3000, nq: 0.7, nDec: 0.1, gate: 0, amp: 0.45 },
    hat: { fc: 8000, bright: 1800, vol: 0.1, volP: 0.08, openTau: 0.07, closedTau: 0.014 },
    arpProb: (st, d) => (even(st) ? 0.98 : 0.8 + 0.2 * d),
    bassPat: () => [[2, 0.85, 1], [3, 0.85, 0.7], [6, 0.85, 1], [7, 0.85, 0.7], [10, 0.85, 1], [11, 0.85, 0.7], [14, 0.85, 1], [15, 0.85, 0.7]],
    drums(P) {
      if (P.mode === 'build' || P.mode === 'full' || P.mode === 'light') {
        for (let beat = 0; beat < 4; beat++) {
          if (P.mode === 'build' && P.frac < 0.5 && beat % 2) continue;
          if (P.mode === 'light' && beat % 2) continue;
          P.kick(beat * 4, beat === 0 ? 1 : 0.92);
          if (beat % 2 === 1 && P.mode !== 'light' && !(P.mode === 'build' && P.frac < 0.25)) P.clap(beat * 4, P.intense ? 1 : 0.85);
        }
        for (const st of [2, 6, 10, 14]) P.hat(st, 0.9, true, st % 4 === 2 ? 0.25 : -0.25);
        if (P.eps > -0.3) for (const st of [1, 3, 5, 7, 9, 11, 13, 15]) if (P.rnd(0.45 + 0.4 * (P.dens + P.eps))) P.hat(st, 0.3, false, st % 4 === 1 ? -0.3 : 0.3);
      } else if (P.mode === 'hats') {
        for (const st of [2, 6, 10, 14]) P.hat(st, 0.45, true, 0.2);
      }
      if (P.fill) { // snare roll into the next block
        for (let st = 0; st < 16; st += st < 8 ? 4 : st < 12 ? 2 : 1) P.snare(st, 0.25 + 0.75 * (st / 15));
      }
    },
  },

  // ---------- dark, slow, sparse ----------
  'deep-ambient': {
    name: 'Deep ambient', bpm: [60, 82], swingBias: 0, pump: 0.35, harp: 1.06,
    auto: { pulse: [0.3, 0.12], brightness: [0.35, 0.12], reverb: [0.8, 0.1], gust: [0.65, 0.2], delay: [0.45, 0.15], swing: [0.05, 0.05] },
    cal: { pad: 1.1, arp: 0.32, lead: 2.2, bass: 0.6, perc: 1.5 },
    pad: { pre: 1.6, att: 3.4, rel: 4.5, vel: 0.17, fc: (b) => 160 + 1000 * b, q: 0.5, lfo: 0.5, jit: 3,
      osc: [{ w: 'saw', c: -1, gl: 0.45, gr: 0.12 }, { w: 'tri', c: 0, gl: 0.5, gr: 0.5 }, { w: 'saw', c: 1, gl: 0.12, gr: 0.45 }] },
    arp: { kind: 'bell', tau: (b) => 0.8 + 0.5 * b, fc: (b) => 2000 + 4000 * b, amp: 0.26, len: 3.2 },
    lead: { A: 0.3, R: 1.6, vib: 0.001, vibDelay: 0.8, fc: () => 6000, fcEnv: 0, fcTau: 0.3, q: 0.6, amp: 0.3,
      osc: [{ w: 'sine', c: 0, g: 0.6 }, { w: 'fm', r: 2, idx: 0.9, c: 0, g: 0.35 }, { w: 'sine', mul: 2, c: 0, g: 0.08 }] },
    bass: { sine: 1.0, saw: 0.1, tri: 0, fc: (b) => 160 + 250 * b, q: 0.7, tau: 1.4, fenv: 0, amp: 0.5 },
    kick: { pitch: 0.85, sweep: 70, st: 0.05, dec: 0.34, drive: 1.2, amp: 0.6, len: 0.8, click: 0 },
    snare: { tone: 160, toneDec: 0.1, toneAmt: 0.5, nfc: 1600, nq: 0.6, nDec: 0.2, gate: 0, amp: 0.3 },
    hat: { fc: 5200, bright: 1500, vol: 0.07, volP: 0.05, openTau: 0.07, closedTau: 0.03 },
    arpProb: (st, d) => (st % 4 === 0 ? 0.45 + 0.4 * d : 0.04),
    bassPat: () => [[0, 14, 1]],
    drums(P) {
      if (P.mode === 'none') return;
      if (P.mode !== 'hats') { P.kick(0, 0.85); if (P.intense || P.mode === 'full') if (P.rnd(0.5)) P.kick(8, 0.55); }
      if (P.mode === 'full' && P.rnd(0.35)) P.snare(12, 0.35);
      for (const st of [2, 6, 10, 14]) if (P.rnd(0.6)) P.hat(st, 0.35, false, st % 4 === 2 ? 0.4 : -0.4);
      if (P.rnd(0.2)) P.hat(10, 0.4, true, 0);
    },
  },

  // ---------- warm, loose, syncopated ----------
  chillout: {
    name: 'Chillout', bpm: [75, 100], swingBias: 0.2, pump: 0.5, harp: 1.1,
    auto: { pulse: [0.45, 0.12], brightness: [0.45, 0.12], reverb: [0.55, 0.15], swing: [0.3, 0.08], delay: [0.4, 0.15] },
    cal: { pad: 0.76, arp: 0.48, lead: 0.8, bass: 0.6, perc: 1.3 },
    pad: { pre: 0.6, att: 0.8, rel: 2.2, vel: 0.17, fc: (b) => 450 + 2400 * b, q: 0.5, lfo: 0.2, jit: 2,
      osc: [{ w: 'tri', c: -0.6, gl: 0.6, gr: 0.2 }, { w: 'tri', c: 0.6, gl: 0.2, gr: 0.6 }, { w: 'sine', c: 0, gl: 0.4, gr: 0.4 }, { w: 'saw', c: 0, gl: 0.1, gr: 0.1 }] },
    arp: { kind: 'tri', tau: (b) => 0.28 + 0.1 * b, fc: (b) => 1500 + 3000 * b, amp: 0.4, len: 1.0 },
    lead: { A: 0.05, R: 0.7, vib: 0.0035, vibDelay: 0.5, fc: (b) => 1200 + 2500 * b, fcEnv: 0.6, fcTau: 0.3, q: 0.6, amp: 0.34,
      osc: [{ w: 'tri', c: 0, g: 0.6 }, { w: 'sine', mul: 2, c: 0, g: 0.2 }, { w: 'tri', c: 5, g: 0.3 }] },
    bass: { sine: 0.85, saw: 0, tri: 0.35, fc: (b) => 300 + 300 * b, q: 0.7, tau: 0.45, fenv: 0, amp: 0.5 },
    kick: { pitch: 0.95, sweep: 90, st: 0.04, dec: 0.22, drive: 1.5, amp: 0.6, len: 0.5, click: 0 },
    snare: { tone: 170, toneDec: 0.09, toneAmt: 0.5, nfc: 1800, nq: 0.7, nDec: 0.16, gate: 0, amp: 0.4 },
    hat: { fc: 6000, bright: 1500, vol: 0.07, volP: 0.05, openTau: 0.06, closedTau: 0.02 },
    arpProb: (st, d) => (even(st) ? 0.85 : 0.1 * d),
    bassPat: () => [[0, 3, 1], [6, 3, 0.8], [10, 3, 0.85]],
    drums(P) {
      if (P.mode === 'none') return;
      if (P.mode === 'full' || P.mode === 'build' || P.mode === 'light') {
        P.kick(0, 1);
        if (P.mode !== 'light' && !(P.mode === 'build' && P.frac < 0.5)) { if (P.rnd(0.6)) P.kick(7, 0.6); P.kick(10, 0.85); }
        if (!(P.mode === 'build' && P.frac < 0.25)) { P.snare(4, P.mode === 'light' ? 0.55 : 0.75); P.snare(12, P.mode === 'light' ? 0.55 : 0.75); }
        if (P.eps > -0.3 && P.rnd(0.3)) P.snare(15, 0.25);
      }
      for (let st = 0; st < 16; st += 2) P.hat(st, st % 4 === 0 ? 0.55 : 0.4, false, st % 4 === 0 ? -0.2 : 0.2);
      if (P.mode !== 'hats' && P.rnd(0.25)) P.hat(14, 0.5, true, 0.2);
    },
  },

  // ---------- gated, glossy, 80s ----------
  synthwave: {
    name: 'Synthwave', bpm: [95, 120], swingBias: -0.05, pump: 0.7, harp: 0.61,
    auto: { pulse: [0.7, 0.1], brightness: [0.65, 0.12], reverb: [0.5, 0.12], delay: [0.5, 0.12], swing: [0.05, 0.05] },
    cal: { pad: 0.93, arp: 0.69, lead: 1.25, bass: 1.6, perc: 1.04 },
    pad: { pre: 0.5, att: 0.5, rel: 1.8, vel: 0.13, fc: (b) => 900 + 3800 * b, q: 0.8, lfo: 0.3, jit: 2.5, pwm: true,
      osc: [{ w: 'pulse', c: -1, gl: 0.5, gr: 0.2 }, { w: 'pulse', c: 1, gl: 0.2, gr: 0.5 }, { w: 'saw', c: 0, gl: 0.3, gr: 0.3 }] },
    arp: { kind: 'pulse', pw: 0.3, tau: (b) => 0.11 + 0.05 * b, fc: (b) => 1400 + 5000 * b, amp: 0.3, len: 0.45 },
    lead: { A: 0.02, R: 0.35, vib: 0.003, vibDelay: 0.35, fc: (b) => 1000 + 4200 * b, fcEnv: 1.5, fcTau: 0.35, q: 0.9, amp: 0.26,
      osc: [{ w: 'pulse', c: -6, g: 0.35, pwm: true }, { w: 'pulse', c: 6, g: 0.35 }, { w: 'saw', c: 0, g: 0.2 }] },
    bass: { sine: 0.4, saw: 0.65, tri: 0, fc: (b) => 350 + 1100 * b, q: 1.0, tau: 0.2, fenv: 1.5, amp: 0.5 },
    kick: { pitch: 1, sweep: 140, st: 0.028, dec: 0.17, drive: 2.4, amp: 0.7, len: 0.45, click: 0.15 },
    snare: { tone: 180, toneDec: 0.12, toneAmt: 0.6, nfc: 3500, nq: 0.6, nDec: 0.35, gate: 0.2, amp: 0.6 },
    hat: { fc: 7500, bright: 1800, vol: 0.09, volP: 0.06, openTau: 0.05, closedTau: 0.014 },
    arpProb: (st, d) => (even(st) ? 0.95 : 0.55 + 0.3 * d),
    bassPat: (P) => [0, 2, 4, 6, 8, 10, 12, 14].map((st, i) => [st, 1.8, i % 4 === 0 ? 1 : 0.8, (i % 4 === 3 && P.intense) ? 12 : 0]),
    drums(P) {
      if (P.mode === 'full' || P.mode === 'build' || P.mode === 'light') {
        P.kick(0, 1);
        if (P.mode !== 'light') { P.kick(8, 0.95); if (P.rnd(0.4)) P.kick(10, 0.7); }
        if (!(P.mode === 'build' && P.frac < 0.25) && P.mode !== 'light') { P.snare(4, 0.9); P.snare(12, 0.9); }
        for (let st = 0; st < 16; st += 2) P.hat(st, st % 4 === 0 ? 0.6 : 0.4, false, st % 4 === 0 ? -0.25 : 0.25);
      } else if (P.mode === 'hats') {
        for (let st = 0; st < 16; st += 2) P.hat(st, 0.35, false, st % 4 === 0 ? -0.25 : 0.25);
      }
      if (P.fill) for (const [st, p] of [[12, 1.4], [13, 1.2], [14, 1.0], [15, 0.85]]) P.tom(st, 0.9, p);
    },
  },
};

// World styles (instrument kits for the cultural presets) sit after the original five.
Object.assign(STYLES, WORLD_STYLES);
export const STYLE_IDS = Object.keys(STYLES);
