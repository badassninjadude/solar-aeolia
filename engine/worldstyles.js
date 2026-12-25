// World styles: instrument kits and rhythm patterns for the cultural presets (see presets.js).
// Same shape as styles.js, but arp / lead / bass may use a world instrument model from world.js:
//   kind 'pluck' (string), 'bowed' (fiddle family), 'flute' (breath).
// Patterns receive the meter: P.steps (grid cells per bar), P.groups (eighth notes per group, e.g. [2,2,3]),
// where one eighth note is two grid cells in every meter.
const even = (st) => st % 2 === 0;
const lvlOf = (P) => ({ full: 2, build: 1.5, light: 1, hats: 0.5, none: 0 }[P.mode] ?? 0);
const starts = (groups) => { let s = 0; return groups.map((g) => { const x = s * 2; s += g; return { st: x, len: g * 2 }; }); };

// Generic hand-drum bar from the meter's groups: low drum on each group start, high tap on the group's last eighth.
function groupDrums(P, o) {
  const lvl = lvlOf(P); if (!lvl) return;
  starts(P.groups).forEach((g, i) => {
    P.kick(g.st, (i === 0 ? 1 : 0.75) * (o.kick ?? 1));
    if (lvl >= 1.5 && g.len >= 4) P.snare(g.st + g.len - 2, (o.tap ?? 0.5) * (lvl >= 2 ? 1 : 0.7));
    if (lvl >= 2 && o.mid && g.len >= 6) P.snare(g.st + 2, o.mid);
  });
  if (o.hat && lvl >= 1) for (let st = 0; st < P.steps; st += 2) P.hat(st, o.hat * (st % 4 ? 0.7 : 1), false, st % 4 ? 0.3 : -0.3);
}

const kick = (pitch, sweep, dec, len, drive = 1.2, amp = 0.7) => ({ pitch, sweep, st: 0.03, dec, drive, amp, len, click: 0 });
const baseCal = { pad: 1, arp: 1, lead: 1, bass: 1, perc: 1 };

export const WORLD_STYLES = {
  // ---------- Japanese: shakuhachi, koto, taiko ----------
  'world-japanese': {
    name: 'Japanese (shakuhachi, koto, taiko)', bpm: [60, 84], swingBias: 0, pump: 0, harp: 0.5,
    auto: { pulse: [0.35, 0.1], brightness: [0.45, 0.1], reverb: [0.6, 0.12], delay: [0.25, 0.1], swing: [0, 0], gust: [0.45, 0.15] },
    cal: { ...baseCal, pad: 0.9, arp: 1.4, lead: 2.2, bass: 1, perc: 1.2 },
    pad: { pre: 1.2, att: 2.4, rel: 3, vel: 0.12, fc: (b) => 500 + 1800 * b, q: 1.2, lfo: 0.2, jit: 4,
      osc: [{ w: 'pulse', c: -1, gl: 0.5, gr: 0.2 }, { w: 'pulse', c: 1, gl: 0.2, gr: 0.5 }, { w: 'tri', c: 0, gl: 0.4, gr: 0.4 }] }, // sho-like reeds
    arp: { kind: 'pluck', decay: 3.2, damp: 0.22, pick: 0.14, exc: 0.7, amp: 0.55, dur: 0.4, body: [[180, 3, 0.25], [900, 4, 0.1]] }, // koto
    lead: { kind: 'flute', amp: 0.5, att: 0.12, rel: 0.3, breath: 0.42, chiff: 1.2, h2: 0.12, h3: 0.03, vibHz: 4.6, vibCents: 22, vibDelay: 0.5, noiseQ: 1.6, harm: 3.5 }, // shakuhachi
    bass: { kind: 'pluck', decay: 3, damp: 0.3, pick: 0.2, exc: 0.45, amp: 0.7, ring: 3, body: [[110, 2, 0.5]] }, // koto bass string
    kick: kick(0.85, 40, 0.5, 1.2, 1.6, 0.8), // taiko
    snare: { tone: 330, toneDec: 0.05, toneAmt: 0.5, nfc: 1800, nq: 0.8, nDec: 0.05, gate: 0, amp: 0.4 }, // rim click
    hat: { fc: 5500, bright: 1500, vol: 0.05, volP: 0.03, openTau: 0.2, closedTau: 0.03 },
    arpProb: (st, d, M) => (st % 4 === 0 ? 0.3 + 0.35 * d : st % 2 === 0 ? 0.08 + 0.12 * d : 0.01),
    bassPat: (P) => [[0, P.steps * 0.9, 1]],
    drums(P) {
      const lvl = lvlOf(P); if (!lvl) return;
      if (lvl >= 1) P.kick(0, 0.9);
      if (lvl >= 1.5) P.kick(Math.round(P.steps * 0.62) & ~1, 0.55);
      if (lvl >= 2) { P.snare(Math.round(P.steps * 0.75) & ~1, 0.45); if (P.rnd(0.4)) P.snare(Math.round(P.steps * 0.9) & ~1, 0.3); }
      if (lvl <= 0.5 && P.rnd(0.5)) P.hat(Math.round(P.steps / 2), 0.4, true, 0);
    },
  },

  // ---------- Chinese: erhu, guzheng, low drum ----------
  'world-chinese': {
    name: 'Chinese (erhu, guzheng, drum)', bpm: [66, 96], swingBias: 0, pump: 0, harp: 0.4,
    auto: { pulse: [0.4, 0.1], brightness: [0.55, 0.1], reverb: [0.5, 0.12], delay: [0.25, 0.1], swing: [0, 0], gust: [0.3, 0.1] },
    cal: { ...baseCal, pad: 0.85, arp: 1.4, lead: 1.8, bass: 1, perc: 1.1 },
    pad: { pre: 0.8, att: 1.6, rel: 2.4, vel: 0.11, fc: (b) => 700 + 2200 * b, q: 1.5, lfo: 0.25, jit: 3,
      osc: [{ w: 'pulse', c: -1, gl: 0.5, gr: 0.2 }, { w: 'pulse', c: 1, gl: 0.2, gr: 0.5 }, { w: 'saw', c: 0, gl: 0.15, gr: 0.15 }] }, // sheng-like
    arp: { kind: 'pluck', decay: 2.6, damp: 0.15, pick: 0.1, exc: 0.85, amp: 0.55, dur: 0.35, body: [[250, 3, 0.2], [1400, 3, 0.15]] }, // guzheng
    lead: { kind: 'bowed', amp: 0.45, att: 0.1, rel: 0.25, vibHz: 5.6, vibCents: 38, vibDelay: 0.2, harm: 7, body: 0.45, noise: 0.03,
      formants: [[1250, 4, 0.55], [2600, 5, 0.25], [500, 3, 0.2]] }, // erhu: nasal, deep vibrato
    bass: { kind: 'pluck', decay: 2.4, damp: 0.35, pick: 0.25, exc: 0.4, amp: 0.7, ring: 2, body: [[100, 2, 0.6]] }, // guqin-like
    kick: kick(0.95, 50, 0.3, 0.7, 1.4, 0.8),
    snare: { tone: 700, toneDec: 0.03, toneAmt: 0.4, nfc: 2600, nq: 1.2, nDec: 0.04, gate: 0, amp: 0.4 }, // wood clapper
    hat: { fc: 6500, bright: 1500, vol: 0.05, volP: 0.03, openTau: 0.25, closedTau: 0.03 }, // small cymbal
    arpProb: (st, d) => (st % 2 === 0 ? 0.35 + 0.4 * d : 0.04),
    bassPat: (P) => [[0, P.steps / 2, 1], [P.steps / 2, P.steps / 2, 0.7]],
    drums(P) {
      const lvl = lvlOf(P); if (!lvl) return;
      P.kick(0, 0.9);
      if (lvl >= 1.5) { P.snare(P.steps / 2, 0.55); }
      if (lvl >= 2) { P.kick(Math.round(P.steps * 0.75) & ~1, 0.5); P.snare(Math.round(P.steps * 0.375) & ~1, 0.3); P.hat(P.steps - 2, 0.5, true, 0.2); }
    },
  },

  // ---------- Persian: ney, tar/santur, zarb ----------
  'world-persian': {
    name: 'Persian (ney, tar, zarb)', bpm: [96, 128], swingBias: 0, pump: 0, harp: 0.45,
    auto: { pulse: [0.45, 0.1], brightness: [0.5, 0.1], reverb: [0.5, 0.12], delay: [0.3, 0.1], swing: [0, 0], gust: [0.3, 0.1] },
    cal: { ...baseCal, pad: 0.9, arp: 1.4, lead: 2, bass: 1, perc: 1.2 },
    pad: { pre: 1, att: 2, rel: 3, vel: 0.12, fc: (b) => 450 + 1800 * b, q: 0.9, lfo: 0.2, jit: 3,
      osc: [{ w: 'saw', c: -1, gl: 0.4, gr: 0.15 }, { w: 'tri', c: 0, gl: 0.4, gr: 0.4 }, { w: 'saw', c: 1, gl: 0.15, gr: 0.4 }] },
    arp: { kind: 'pluck', decay: 1.6, damp: 0.12, pick: 0.12, exc: 0.9, amp: 0.55, dur: 0.3, body: [[300, 3, 0.2], [2200, 4, 0.12]] }, // tar / santur
    lead: { kind: 'flute', amp: 0.5, att: 0.1, rel: 0.25, breath: 0.34, chiff: 0.8, h2: 0.2, h3: 0.05, vibHz: 5, vibCents: 30, vibDelay: 0.4, noiseQ: 2, harm: 4 }, // ney
    bass: { kind: 'pluck', decay: 1.8, damp: 0.3, pick: 0.2, exc: 0.5, amp: 0.7, ring: 2, body: [[120, 2, 0.5]] },
    kick: kick(1.4, 60, 0.12, 0.35, 1.3, 0.75), // zarb "dom"
    snare: { tone: 520, toneDec: 0.03, toneAmt: 0.45, nfc: 3200, nq: 1, nDec: 0.04, gate: 0, amp: 0.45 }, // zarb "tak"
    hat: { fc: 7000, bright: 1500, vol: 0.05, volP: 0.03, openTau: 0.1, closedTau: 0.02 },
    arpProb: (st, d) => (st % 2 === 0 ? 0.5 + 0.35 * d : 0.08),
    bassPat: (P) => [[0, P.steps * 0.95, 1]],
    drums(P) {
      const lvl = lvlOf(P); if (!lvl) return;
      groupDrums(P, { kick: 0.95, tap: 0.55, mid: 0.4, hat: lvl >= 2 ? 0.45 : 0 });
    },
  },

  // ---------- Arabic: oud, qanun, darbuka ----------
  'world-arabic': {
    name: 'Arabic (oud, qanun, darbuka)', bpm: [84, 112], swingBias: 0, pump: 0, harp: 0.4,
    auto: { pulse: [0.55, 0.1], brightness: [0.55, 0.1], reverb: [0.45, 0.12], delay: [0.3, 0.1], swing: [0, 0], gust: [0.25, 0.1] },
    cal: { ...baseCal, pad: 0.85, arp: 1.3, lead: 1.8, bass: 1, perc: 1.2 },
    pad: { pre: 0.8, att: 1.4, rel: 2.4, vel: 0.12, fc: (b) => 600 + 2000 * b, q: 1, lfo: 0.2, jit: 3,
      osc: [{ w: 'pulse', c: -1.2, gl: 0.5, gr: 0.2 }, { w: 'pulse', c: 1.2, gl: 0.2, gr: 0.5 }, { w: 'saw', c: 0, gl: 0.2, gr: 0.2 }] }, // accordion-like reeds
    arp: { kind: 'pluck', decay: 1.5, damp: 0.1, pick: 0.1, exc: 0.95, amp: 0.55, dur: 0.25, body: [[350, 3, 0.2], [2600, 3, 0.15]] }, // qanun
    lead: { kind: 'pluck', decay: 1.3, damp: 0.2, pick: 0.17, exc: 0.5, amp: 0.8, ring: 1.15, vib: 0.002, vibHz: 6, body: [[200, 2.5, 0.5], [800, 3, 0.2]] }, // oud
    bass: { kind: 'pluck', decay: 1.6, damp: 0.35, pick: 0.2, exc: 0.4, amp: 0.7, ring: 1.5, body: [[90, 2, 0.6]] },
    kick: kick(1.8, 50, 0.1, 0.3, 1.2, 0.8), // darbuka dum
    snare: { tone: 620, toneDec: 0.025, toneAmt: 0.4, nfc: 3500, nq: 1, nDec: 0.035, gate: 0, amp: 0.5 }, // tek
    hat: { fc: 7500, bright: 1500, vol: 0.06, volP: 0.03, openTau: 0.12, closedTau: 0.025 }, // riq jingles
    arpProb: (st, d) => (st % 2 === 0 ? 0.55 + 0.3 * d : 0.1),
    bassPat: (P) => [[0, P.steps * 0.5, 1], [P.steps * 0.5, P.steps * 0.5, 0.7]],
    drums(P) {
      const lvl = lvlOf(P); if (!lvl) return;
      if (P.steps === 16) { // maqsum: dum tek _ tek dum _ tek _
        P.kick(0, 1); if (lvl >= 1) P.kick(8, 0.85);
        if (lvl >= 1.5) for (const st of [2, 6, 12]) P.snare(st, 0.55);
        if (lvl >= 2) for (let st = 0; st < 16; st += 2) P.hat(st, st % 4 ? 0.35 : 0.55, false, st % 4 ? 0.3 : -0.3);
      } else groupDrums(P, { kick: 1, tap: 0.55, mid: 0.4, hat: lvl >= 2 ? 0.45 : 0 });
    },
  },

  // ---------- Indian: sitar, tanpura, harmonium, tabla ----------
  'world-indian': {
    name: 'Indian (sitar, tanpura, tabla)', bpm: [58, 84], swingBias: 0, pump: 0, harp: 0.4,
    auto: { pulse: [0.45, 0.1], brightness: [0.6, 0.1], reverb: [0.5, 0.12], delay: [0.3, 0.1], swing: [0, 0], gust: [0.25, 0.1] },
    cal: { ...baseCal, pad: 0.9, arp: 1.3, lead: 1.8, bass: 1.1, perc: 1.2 },
    pad: { pre: 1, att: 1.8, rel: 2.6, vel: 0.12, fc: (b) => 500 + 2200 * b, q: 1.1, lfo: 0.2, jit: 2.5,
      osc: [{ w: 'pulse', c: -1.5, gl: 0.5, gr: 0.2 }, { w: 'pulse', c: 1.5, gl: 0.2, gr: 0.5 }, { w: 'saw', c: 0, gl: 0.25, gr: 0.25 }] }, // harmonium
    arp: { kind: 'pluck', decay: 1.8, damp: 0.1, pick: 0.09, exc: 0.95, amp: 0.5, dur: 0.25, buzz: 1.2, body: [[400, 4, 0.2], [2800, 4, 0.12]] }, // sarod / jhala strings
    lead: { kind: 'pluck', decay: 2.6, damp: 0.12, pick: 0.1, exc: 0.8, amp: 0.7, ring: 2, buzz: 3, vib: 0.0015, vibHz: 5, body: [[260, 3, 0.35], [1500, 3, 0.22]] }, // sitar
    bass: { kind: 'pluck', decay: 5, damp: 0.2, pick: 0.07, exc: 0.8, amp: 0.7, ring: 1e9, buzz: 4, body: [[140, 2, 0.45], [700, 3, 0.2]] }, // tanpura
    kick: kick(1.5, 25, 0.35, 0.8, 1.1, 0.8), // bayan
    snare: { tone: 430, toneDec: 0.07, toneAmt: 0.5, nfc: 3000, nq: 1.2, nDec: 0.03, gate: 0, amp: 0.45 }, // dayan
    hat: { fc: 8000, bright: 1500, vol: 0.05, volP: 0.03, openTau: 0.1, closedTau: 0.02 }, // ghungroo
    arpProb: (st, d) => (st % 2 === 0 ? 0.3 + 0.4 * d : 0.05),
    bassPat: (P) => [[0, P.steps * 0.95, 1]],
    drums(P) {
      const lvl = lvlOf(P); if (!lvl) return;
      if (P.steps === 32) { // teental theka: dha dhin dhin dha | dha dhin dhin dha | dha tin tin ta | ta dhin dhin dha
        const theka = ['D', 'N', 'N', 'D', 'D', 'N', 'N', 'D', 'D', 't', 't', 'a', 'a', 'N', 'N', 'D'];
        const gap = lvl >= 2 ? 1 : 2;
        theka.forEach((b, m) => {
          if (m % gap) return;
          const st = m * 2, v = m % 4 === 0 ? 1 : 0.7;
          if (b === 'D') { P.kick(st, 0.8 * v); P.snare(st, 0.5 * v); }
          else if (b === 'N') { P.kick(st, 0.5 * v); P.snare(st, 0.35 * v); }
          else P.snare(st, 0.5 * v);
        });
      } else groupDrums(P, { kick: 0.9, tap: 0.6, mid: 0.4, hat: 0 });
    },
  },

  // ---------- Balkan folk: gadulka fiddle, tamburitza, gaida drone, tapan ----------
  'world-balkan': {
    name: 'Balkan folk (fiddle, tambura, tapan)', bpm: [170, 240], swingBias: 0, pump: 0, harp: 0.3,
    auto: { pulse: [0.7, 0.1], brightness: [0.6, 0.1], reverb: [0.35, 0.1], delay: [0.2, 0.1], swing: [0, 0], gust: [0.2, 0.1] },
    cal: { ...baseCal, pad: 0.9, arp: 1.3, lead: 1.8, bass: 1, perc: 1.2 },
    pad: { pre: 0.5, att: 0.8, rel: 1.6, vel: 0.12, fc: (b) => 700 + 2400 * b, q: 1.3, lfo: 0.3, jit: 5,
      osc: [{ w: 'saw', c: -2, gl: 0.45, gr: 0.15 }, { w: 'pulse', c: 0, gl: 0.3, gr: 0.3 }, { w: 'saw', c: 2, gl: 0.15, gr: 0.45 }] }, // gaida / accordion reeds
    arp: { kind: 'pluck', decay: 0.9, damp: 0.12, pick: 0.12, exc: 0.95, amp: 0.55, dur: 0.2, body: [[320, 3, 0.2], [2400, 3, 0.15]] }, // tambura
    lead: { kind: 'bowed', amp: 0.45, att: 0.04, rel: 0.1, vibHz: 6, vibCents: 24, vibDelay: 0.15, harm: 8, body: 0.5, noise: 0.07,
      formants: [[700, 3, 0.3], [1600, 4, 0.35], [3000, 4, 0.18]] }, // gadulka / violin
    bass: { kind: 'pluck', decay: 0.8, damp: 0.35, pick: 0.2, exc: 0.4, amp: 0.7, ring: 1.2, body: [[100, 2, 0.6]] },
    kick: kick(1.1, 70, 0.14, 0.4, 1.8, 0.85), // tapan
    snare: { tone: 520, toneDec: 0.03, toneAmt: 0.4, nfc: 2800, nq: 0.9, nDec: 0.05, gate: 0, amp: 0.45 }, // stick on the rim
    hat: { fc: 6500, bright: 1500, vol: 0.05, volP: 0.03, openTau: 0.05, closedTau: 0.02 },
    arpProb: (st, d) => (st % 2 === 0 ? 0.65 + 0.3 * d : 0.12),
    bassPat: (P) => starts(P.groups).map((g, i) => [g.st, g.len * 0.9, i === 0 ? 1 : 0.7]),
    drums(P) {
      const lvl = lvlOf(P); if (!lvl) return;
      groupDrums(P, { kick: 1, tap: 0.6, mid: 0.4, hat: lvl >= 2 ? 0.4 : 0 });
    },
  },

  // ---------- Celtic: whistle, harp, bouzouki, bodhran ----------
  'world-celtic': {
    name: 'Celtic (whistle, harp, bodhran)', bpm: [96, 128], swingBias: 0, pump: 0, harp: 0.5,
    auto: { pulse: [0.55, 0.1], brightness: [0.55, 0.1], reverb: [0.45, 0.12], delay: [0.3, 0.1], swing: [0, 0], gust: [0.35, 0.1] },
    cal: { ...baseCal, pad: 0.85, arp: 1.3, lead: 1.8, bass: 1, perc: 1.2 },
    pad: { pre: 0.6, att: 1, rel: 2, vel: 0.1, fc: (b) => 600 + 2000 * b, q: 0.9, lfo: 0.25, jit: 4,
      osc: [{ w: 'saw', c: -1, gl: 0.4, gr: 0.15 }, { w: 'saw', c: 0, gl: 0.3, gr: 0.3 }, { w: 'saw', c: 1, gl: 0.15, gr: 0.4 }] }, // drone (pipes or fiddle)
    arp: { kind: 'pluck', decay: 2.2, damp: 0.18, pick: 0.2, exc: 0.6, amp: 0.55, dur: 0.3, body: [[220, 3, 0.2], [1200, 3, 0.12]] }, // harp
    lead: { kind: 'flute', amp: 0.5, att: 0.03, rel: 0.1, breath: 0.15, chiff: 1.6, h2: 0.3, h3: 0.1, vibHz: 5, vibCents: 8, vibDelay: 0.5, noiseQ: 3, harm: 6, trem: 0.02 }, // tin whistle
    bass: { kind: 'pluck', decay: 1.2, damp: 0.3, pick: 0.15, exc: 0.5, amp: 0.7, ring: 1.4, body: [[110, 2, 0.5], [500, 3, 0.15]] }, // bouzouki / guitar
    kick: kick(1.05, 40, 0.18, 0.5, 1.4, 0.8), // bodhran
    snare: { tone: 260, toneDec: 0.04, toneAmt: 0.5, nfc: 2000, nq: 0.7, nDec: 0.06, gate: 0, amp: 0.4 },
    hat: { fc: 5500, bright: 1500, vol: 0.04, volP: 0.03, openTau: 0.05, closedTau: 0.02 },
    // harp rolls the chord on every eighth, strongest on the first eighth of each group of three
    arpProb: (st, d, M) => (st % 2 ? 0 : (M && M.groups ? starts(M.groups).some((g) => g.st === st) : st % 6 === 0) ? 0.95 : 0.55 + 0.25 * d),
    bassPat: (P) => starts(P.groups).map((g, i) => [g.st, g.len * 0.9, i === 0 ? 1 : 0.7]),
    drums(P) {
      const lvl = lvlOf(P); if (!lvl) return;
      groupDrums(P, { kick: 0.95, tap: 0.5, mid: 0.35, hat: 0 });
    },
  },

  // ---------- Bluegrass: fiddle, banjo, upright bass, mandolin chop ----------
  'world-bluegrass': {
    name: 'Bluegrass (fiddle, banjo, bass)', bpm: [100, 140], swingBias: 0, pump: 0, harp: 0.25,
    auto: { pulse: [0.6, 0.1], brightness: [0.65, 0.1], reverb: [0.3, 0.1], delay: [0.15, 0.08], swing: [0.05, 0.03], gust: [0.15, 0.05] },
    cal: { ...baseCal, pad: 0.7, arp: 1.3, lead: 1.8, bass: 1, perc: 1.1 },
    pad: { pre: 0.4, att: 0.7, rel: 1.4, vel: 0.07, fc: (b) => 700 + 1800 * b, q: 0.8, lfo: 0.2, jit: 5,
      osc: [{ w: 'saw', c: -1, gl: 0.4, gr: 0.15 }, { w: 'saw', c: 1, gl: 0.15, gr: 0.4 }] }, // soft fiddle backing
    arp: { kind: 'pluck', decay: 0.55, damp: 0.1, pick: 0.1, exc: 0.95, amp: 0.65, dur: 0.15, body: [[500, 3, 0.25], [2500, 3, 0.2]] }, // 5-string banjo
    lead: { kind: 'bowed', amp: 0.45, att: 0.03, rel: 0.1, vibHz: 5.5, vibCents: 14, vibDelay: 0.3, harm: 8, body: 0.5, noise: 0.06,
      formants: [[600, 3, 0.3], [1300, 4, 0.3], [2800, 4, 0.2]] }, // fiddle
    bass: { kind: 'pluck', decay: 0.6, damp: 0.4, pick: 0.3, exc: 0.35, amp: 0.8, ring: 0.9, body: [[90, 2, 0.7]] }, // upright bass
    kick: kick(0.8, 30, 0.1, 0.2, 1.1, 0.0), // no kick drum in bluegrass (silent)
    snare: { tone: 300, toneDec: 0.02, toneAmt: 0, nfc: 3200, nq: 1.3, nDec: 0.03, gate: 0, amp: 0.3 }, // mandolin chop (noise)
    hat: { fc: 3500, bright: 800, vol: 0.05, volP: 0.02, openTau: 0.03, closedTau: 0.02 },
    arpProb: (st, d) => ([0, 3, 6, 8, 11, 14].includes(st) ? 0.9 : 0.05), // forward roll: 3+3+2
    bassPat: (P) => (P.steps >= 16 ? [[0, 3, 1, 0], [8, 3, 0.9, 0]] : [[0, 3, 1, 0]]),
    drums(P) {
      const lvl = lvlOf(P); if (lvl < 1) return;
      for (const st of P.steps >= 16 ? [4, 12] : [4]) P.snare(st, 0.5 * (lvl >= 2 ? 1 : 0.7)); // the "chick" on the off beats
    },
  },

  // ================= v0.12.0 =================

  // ---------- Flamenco: guitar, cajon, palmas (hand claps) ----------
  'world-flamenco': {
    name: 'Flamenco (guitar, cajón, palmas)', bpm: [96, 126], swingBias: 0, pump: 0, harp: 0.25,
    auto: { pulse: [0.65, 0.1], brightness: [0.65, 0.1], reverb: [0.3, 0.1], delay: [0.15, 0.08], swing: [0, 0], gust: [0.15, 0.05] },
    cal: { ...baseCal, pad: 0.6, arp: 1.4, lead: 1.8, bass: 1, perc: 1.1 },
    pad: { pre: 0.5, att: 1.2, rel: 1.8, vel: 0.07, fc: (b) => 500 + 1600 * b, q: 0.9, lfo: 0.2, jit: 4,
      osc: [{ w: 'saw', c: -1, gl: 0.4, gr: 0.15 }, { w: 'saw', c: 1, gl: 0.15, gr: 0.4 }] }, // soft strings under the guitar
    arp: { kind: 'pluck', decay: 1.1, damp: 0.1, pick: 0.12, exc: 0.95, amp: 0.65, dur: 0.18, body: [[200, 3, 0.35], [1100, 3, 0.2], [2800, 3, 0.1]] }, // rasgueado-like nylon strings
    lead: { kind: 'pluck', decay: 1.6, damp: 0.1, pick: 0.15, exc: 0.9, amp: 0.8, ring: 1.2, vib: 0.002, vibHz: 5.5, body: [[220, 3, 0.4], [1200, 3, 0.2], [3000, 3, 0.08]] }, // picado falseta
    bass: { kind: 'pluck', decay: 1.2, damp: 0.3, pick: 0.22, exc: 0.5, amp: 0.8, ring: 1.2, body: [[100, 2, 0.6]] },
    kick: kick(0.9, 40, 0.14, 0.3, 1.2, 0.8), // cajón bass
    snare: { tone: 0, toneDec: 0.02, toneAmt: 0, nfc: 2600, nq: 0.7, nDec: 0.07, gate: 0, amp: 0.55 }, // palmas (clapped)
    hat: { fc: 6000, bright: 1500, vol: 0.04, volP: 0.02, openTau: 0.04, closedTau: 0.02 },
    // the strum lands on the accents of the 12-count (counts 3, 6, 8, 10, 12)
    arpProb: (st, d, M) => ([4, 10, 14, 18, 22, 0].includes(st) ? 0.92 : st % 2 === 0 ? 0.12 + 0.3 * d : 0.03),
    bassPat: (P) => (P.steps === 24 ? [[0, 6, 1], [12, 4, 0.8], [18, 4, 0.7]] : starts(P.groups).map((g, i) => [g.st, g.len * 0.9, i === 0 ? 1 : 0.7])),
    drums(P) {
      const lvl = lvlOf(P); if (!lvl) return;
      const acc = P.steps === 24 ? [4, 10, 14, 18, 22] : starts(P.groups).map((g) => g.st);
      P.kick(0, 0.9);
      if (lvl >= 1) P.snare(acc[0], 0.4);
      if (lvl >= 1.5) for (const st of acc.slice(1)) P.snare(st, 0.5);
      if (lvl >= 2 && P.steps === 24) P.kick(12, 0.6);
    },
  },

  // ---------- Klezmer: clarinet, accordion, cimbalom-like strings, drum ----------
  'world-klezmer': {
    name: 'Klezmer (clarinet, accordion, bass drum)', bpm: [120, 150], swingBias: 0, pump: 0, harp: 0.25,
    auto: { pulse: [0.65, 0.1], brightness: [0.6, 0.1], reverb: [0.35, 0.1], delay: [0.2, 0.08], swing: [0.05, 0.03], gust: [0.15, 0.05] },
    cal: { ...baseCal, pad: 0.9, arp: 1.3, lead: 1.7, bass: 1, perc: 1.1 },
    pad: { pre: 0.5, att: 0.5, rel: 1, vel: 0.1, fc: (b) => 700 + 2200 * b, q: 1.1, lfo: 0.3, jit: 3,
      osc: [{ w: 'pulse', c: -1.5, gl: 0.45, gr: 0.2 }, { w: 'pulse', c: 1.5, gl: 0.2, gr: 0.45 }, { w: 'saw', c: 0, gl: 0.2, gr: 0.2 }] }, // accordion
    arp: { kind: 'pluck', decay: 0.7, damp: 0.1, pick: 0.1, exc: 0.95, amp: 0.55, dur: 0.15, body: [[400, 3, 0.2], [2600, 3, 0.2]] }, // tsimbl (cimbalom)-like strings
    lead: { kind: 'reed', amp: 0.5, att: 0.03, rel: 0.1, vibHz: 5.6, vibCents: 20, vibDelay: 0.2, harm: 7, breath: 0.035, harmonics: [1, 0.05, 0.55, 0.04, 0.32, 0.03, 0.18, 0.02, 0.1] }, // clarinet (odd harmonics)
    bass: { kind: 'pluck', decay: 0.7, damp: 0.4, pick: 0.3, exc: 0.35, amp: 0.8, ring: 0.9, body: [[90, 2, 0.7]] }, // tuba / double bass
    kick: kick(0.9, 40, 0.16, 0.3, 1.3, 0.8), // bass drum
    snare: { tone: 330, toneDec: 0.03, toneAmt: 0.4, nfc: 3000, nq: 0.9, nDec: 0.05, gate: 0, amp: 0.45 },
    hat: { fc: 7000, bright: 1500, vol: 0.05, volP: 0.03, openTau: 0.06, closedTau: 0.02 }, // cymbal
    arpProb: (st, d) => (st % 4 === 2 ? 0.8 : st % 4 === 0 ? 0.15 : st % 2 === 0 ? 0.3 * d : 0.04), // the off-beat "pah"
    bassPat: (P) => (P.steps >= 16 ? [[0, 3, 1, 0], [8, 3, 0.9, 0]] : [[0, 3, 1, 0]]), // oom ... oom
    drums(P) {
      const lvl = lvlOf(P); if (!lvl) return;
      const t = P.steps >= 16 ? [0, 6, 12] : [0, 4]; // a 3+3+2 drum figure against the duple bass
      t.forEach((st) => P.kick(st, st === 0 ? 1 : 0.75));
      if (lvl >= 1.5) for (const st of P.steps >= 16 ? [4, 10, 14] : [2, 6]) P.snare(st, 0.4);
      if (lvl >= 2) for (let st = 0; st < P.steps; st += 4) P.hat(st + 2, 0.4, false, 0.25);
    },
  },

  // ---------- Andean: quena, charango, zampoña, bombo ----------
  'world-andean': {
    name: 'Andean (quena, charango, bombo)', bpm: [88, 112], swingBias: 0, pump: 0, harp: 0.4,
    auto: { pulse: [0.5, 0.1], brightness: [0.6, 0.1], reverb: [0.5, 0.12], delay: [0.3, 0.1], swing: [0, 0], gust: [0.45, 0.15] },
    cal: { ...baseCal, pad: 1, arp: 1.3, lead: 2, bass: 1, perc: 1.2 },
    pad: { pre: 1, att: 1.4, rel: 2.4, vel: 0.12, fc: (b) => 500 + 1500 * b, q: 0.8, lfo: 0.3, jit: 6,
      osc: [{ w: 'tri', c: -1, gl: 0.4, gr: 0.2 }, { w: 'tri', c: 1, gl: 0.2, gr: 0.4 }, { w: 'tri', c: 0, gl: 0.3, gr: 0.3 }] }, // zampoña (panpipe) chorus
    arp: { kind: 'pluck', decay: 0.6, damp: 0.08, pick: 0.1, exc: 0.97, amp: 0.55, dur: 0.14, buzz: 0.6, body: [[600, 3, 0.2], [3200, 3, 0.2]] }, // charango
    lead: { kind: 'flute', amp: 0.55, att: 0.08, rel: 0.2, breath: 0.4, chiff: 1.2, h2: 0.15, h3: 0.04, vibHz: 5, vibCents: 14, vibDelay: 0.4, noiseQ: 1.8, harm: 4 }, // quena
    bass: { kind: 'pluck', decay: 0.7, damp: 0.35, pick: 0.25, exc: 0.4, amp: 0.75, ring: 1, body: [[100, 2, 0.6]] },
    kick: kick(0.7, 30, 0.35, 0.6, 1.6, 0.85), // bombo legüero
    snare: { tone: 450, toneDec: 0.03, toneAmt: 0.4, nfc: 2600, nq: 1, nDec: 0.05, gate: 0, amp: 0.4 }, // rim
    hat: { fc: 6000, bright: 1500, vol: 0.05, volP: 0.03, openTau: 0.05, closedTau: 0.02 }, // chajchas (seed rattle)
    arpProb: (st, d) => ((st % 8) % 8 === 0 || (st % 8) === 4 || (st % 8) === 6 ? 0.9 : 0.06), // long-short-short: beat, then two eighths
    bassPat: (P) => [[0, 3, 1], [4, 1.5, 0.7], [6, 1.5, 0.7]].filter(([s]) => s < P.steps),
    drums(P) {
      const lvl = lvlOf(P); if (!lvl) return;
      for (let b = 0; b < P.steps; b += 8) { P.kick(b, 1); if (lvl >= 1.5) { P.kick(b + 4, 0.55); P.kick(b + 6, 0.55); } if (lvl >= 2) P.snare(b + 4, 0.35); }
      if (lvl >= 2) for (let st = 2; st < P.steps; st += 4) P.hat(st, 0.35, false, 0.3);
    },
  },

  // ---------- West African: kora, mbira, balafon-like bars, bell and drums ----------
  'world-westafrican': {
    name: 'West African (kora, mbira, bell, drums)', bpm: [96, 126], swingBias: 0, pump: 0, harp: 0.4,
    auto: { pulse: [0.65, 0.1], brightness: [0.6, 0.1], reverb: [0.35, 0.1], delay: [0.2, 0.08], swing: [0, 0], gust: [0.2, 0.08] },
    cal: { ...baseCal, pad: 0.7, arp: 1.6, lead: 1.5, bass: 1, perc: 1.2 },
    pad: { pre: 0.8, att: 1.6, rel: 2.2, vel: 0.07, fc: (b) => 600 + 1400 * b, q: 0.8, lfo: 0.25, jit: 3,
      osc: [{ w: 'tri', c: -1, gl: 0.4, gr: 0.2 }, { w: 'tri', c: 1, gl: 0.2, gr: 0.4 }] },
    arp: { kind: 'metal', decay: 1.0, att: 0.002, partials: [[1, 1, 1], [6.27, 0.35, 0.25], [17.55, 0.1, 0.1]], hit: 0.25, hitFc: 4200, amp: 0.5, dur: 0.3 }, // mbira / kalimba tines
    lead: { kind: 'pluck', decay: 1.6, damp: 0.12, pick: 0.2, exc: 0.7, amp: 0.8, ring: 1.3, buzz: 0.5, body: [[300, 3, 0.3], [1500, 3, 0.2]] }, // kora (harp-lute with a gourd body)
    bass: { kind: 'pluck', decay: 0.9, damp: 0.35, pick: 0.25, exc: 0.4, amp: 0.8, ring: 1, body: [[100, 2, 0.6]] },
    kick: kick(0.9, 45, 0.22, 0.4, 1.4, 0.85), // low drum
    snare: { tone: 420, toneDec: 0.04, toneAmt: 0.5, nfc: 2400, nq: 1, nDec: 0.05, gate: 0, amp: 0.45 }, // high drum
    hat: { fc: 4800, bright: 2500, vol: 0.09, volP: 0.05, openTau: 0.12, closedTau: 0.05 }, // bell (gankogui-like)
    // mbira tines interlock on and between the bell strokes
    arpProb: (st, d, M) => (st % 2 ? 0 : (M && M.groups ? starts(M.groups).some((g) => g.st === st) : st % 6 === 0) ? 0.85 : 0.35 + 0.3 * d),
    bassPat: (P) => [[0, 5, 1], [12, 4, 0.8]].filter(([s]) => s < P.steps),
    drums(P) {
      const lvl = lvlOf(P); if (!lvl) return;
      const bell = starts(P.groups).map((g) => g.st); // the standard bell pattern when the meter is the bell meter
      if (lvl >= 1) for (const st of bell) P.hat(st, 0.5, false, 0.35);
      P.kick(0, 0.9); if (lvl >= 1.5) P.kick(P.steps / 2, 0.7);
      if (lvl >= 2) for (const st of [4, 10, 18]) if (st < P.steps) P.snare(st, 0.4);
    },
  },

  // ---------- Gamelan (Javanese): saron, gender, gong, kendang ----------
  'world-gamelan': {
    name: 'Gamelan (saron, gender, gong, kendang)', bpm: [60, 84], swingBias: 0, pump: 0, harp: 0.35,
    auto: { pulse: [0.4, 0.1], brightness: [0.55, 0.1], reverb: [0.5, 0.12], delay: [0.2, 0.08], swing: [0, 0], gust: [0.25, 0.1] },
    cal: { ...baseCal, pad: 0.7, arp: 1.6, lead: 1.8, bass: 1.4, perc: 1 },
    pad: { pre: 1, att: 2.2, rel: 3, vel: 0.08, fc: (b) => 500 + 1000 * b, q: 0.7, lfo: 0.2, jit: 2,
      osc: [{ w: 'tri', c: -1, gl: 0.4, gr: 0.2 }, { w: 'tri', c: 1, gl: 0.2, gr: 0.4 }] }, // suling-like hum
    arp: { kind: 'metal', decay: 1.6, att: 0.002, beat: 5, partials: [[1, 1, 1], [2.76, 0.3, 0.4], [5.4, 0.1, 0.2]], hit: 0.3, hitFc: 3200, amp: 0.55, dur: 0.4 }, // saron / peking (paired, slightly detuned: "ombak")
    lead: { kind: 'metal', decay: 3.4, att: 0.004, beat: 5.5, partials: [[1, 1, 1], [2.0, 0.25, 0.55], [2.76, 0.45, 0.4], [5.4, 0.12, 0.2]], hit: 0.15, hitFc: 2200, amp: 0.55 }, // gender (resonated bars)
    bass: { kind: 'metal', decay: 7, att: 0.01, partials: [[1, 1, 1], [1.5, 0.3, 0.7], [2.0, 0.5, 0.5], [2.6, 0.2, 0.3]], hit: 0.12, hitFc: 600, amp: 0.7, dur: 4 }, // gong / kempul
    kick: kick(1.1, 30, 0.2, 0.4, 1.2, 0.7), // kendang dhe/dung
    snare: { tone: 520, toneDec: 0.03, toneAmt: 0.4, nfc: 2600, nq: 1, nDec: 0.04, gate: 0, amp: 0.35 }, // kendang tak
    hat: { fc: 4000, bright: 2000, vol: 0.07, volP: 0.04, openTau: 0.2, closedTau: 0.1 }, // kenong/kethuk
    arpProb: (st, d) => (st % 4 === 0 ? 0.7 : st % 2 === 0 ? 0.3 + 0.2 * d : 0.02), // the saron plays the beat
    bassPat: (P) => [[0, P.steps, 1]], // gong ageng once per bar
    drums(P) {
      const lvl = lvlOf(P); if (!lvl) return;
      if (lvl >= 1) P.kick(0, 0.6);
      if (lvl >= 1.5) { P.snare(Math.round(P.steps * 0.5) & ~1, 0.4); P.hat(Math.round(P.steps * 0.25) & ~1, 0.5, true, 0.3); P.hat(Math.round(P.steps * 0.75) & ~1, 0.5, true, -0.3); }
      if (lvl >= 2) P.kick(Math.round(P.steps * 0.75) & ~1, 0.5);
    },
  },

  // ---------- Nordic: nyckelharpa / fiddle, kantele, stomp ----------
  'world-nordic': {
    name: 'Nordic (nyckelharpa, kantele, stomp)', bpm: [88, 116], swingBias: 0, pump: 0, harp: 0.5,
    auto: { pulse: [0.4, 0.1], brightness: [0.5, 0.1], reverb: [0.5, 0.12], delay: [0.25, 0.1], swing: [0, 0], gust: [0.35, 0.1] },
    cal: { ...baseCal, pad: 1, arp: 1.3, lead: 1.8, bass: 1, perc: 1.1 },
    pad: { pre: 0.8, att: 1.4, rel: 2.4, vel: 0.12, fc: (b) => 500 + 1500 * b, q: 1, lfo: 0.25, jit: 5,
      osc: [{ w: 'saw', c: -1, gl: 0.4, gr: 0.15 }, { w: 'saw', c: 0, gl: 0.3, gr: 0.3 }, { w: 'saw', c: 1, gl: 0.15, gr: 0.4 }] }, // sympathetic drone strings
    arp: { kind: 'pluck', decay: 3, damp: 0.12, pick: 0.15, exc: 0.8, amp: 0.55, dur: 0.35, body: [[260, 3, 0.2], [1800, 3, 0.15]] }, // kantele-like zither
    lead: { kind: 'bowed', amp: 0.45, att: 0.12, rel: 0.25, vibHz: 4.8, vibCents: 12, vibDelay: 0.3, harm: 5, body: 0.5, noise: 0.05,
      formants: [[500, 4, 0.4], [1200, 4, 0.3], [2400, 4, 0.2]] }, // nyckelharpa (keys, reedy and resonant)
    bass: { kind: 'pluck', decay: 1.6, damp: 0.3, pick: 0.2, exc: 0.5, amp: 0.7, ring: 1.4, body: [[100, 2, 0.6]] },
    kick: kick(0.85, 30, 0.12, 0.2, 1.1, 0.5), // a foot stamp
    snare: { tone: 300, toneDec: 0.02, toneAmt: 0.3, nfc: 2000, nq: 0.8, nDec: 0.04, gate: 0, amp: 0.25 },
    hat: { fc: 5000, bright: 1200, vol: 0.03, volP: 0.02, openTau: 0.05, closedTau: 0.02 },
    // the polska stresses the first and third beats
    arpProb: (st, d, M) => (st % 2 ? 0 : st % 8 === 0 ? 0.9 : st % 4 === 0 ? 0.5 + 0.2 * d : 0.2 + 0.2 * d),
    bassPat: (P) => (P.steps === 12 ? [[0, 4, 1], [8, 4, 0.75]] : [[0, P.steps / 2, 1], [P.steps / 2, P.steps / 2, 0.7]]),
    drums(P) {
      const lvl = lvlOf(P); if (!lvl) return;
      P.kick(0, 0.8);
      if (lvl >= 1.5) P.kick(P.steps === 12 ? 8 : P.steps / 2, 0.5);
      if (lvl >= 2 && P.steps === 12) P.snare(4, 0.25);
    },
  },

  // ---------- Korean: gayageum, daegeum, geomungo, janggu ----------
  'world-korean': {
    name: 'Korean (gayageum, daegeum, janggu)', bpm: [60, 84], swingBias: 0, pump: 0, harp: 0.4,
    auto: { pulse: [0.4, 0.1], brightness: [0.5, 0.1], reverb: [0.5, 0.12], delay: [0.2, 0.08], swing: [0, 0], gust: [0.35, 0.1] },
    cal: { ...baseCal, pad: 0.85, arp: 1.4, lead: 2.2, bass: 1, perc: 1.1 },
    pad: { pre: 1, att: 2, rel: 2.8, vel: 0.1, fc: (b) => 500 + 1500 * b, q: 1, lfo: 0.2, jit: 3,
      osc: [{ w: 'pulse', c: -1, gl: 0.45, gr: 0.2 }, { w: 'pulse', c: 1, gl: 0.2, gr: 0.45 }, { w: 'tri', c: 0, gl: 0.3, gr: 0.3 }] }, // piri / saenghwang-like reeds
    arp: { kind: 'pluck', decay: 2.4, damp: 0.14, pick: 0.12, exc: 0.8, amp: 0.55, dur: 0.35, vib: 0.0035, vibHz: 5.5, vibDelay: 0.3, body: [[260, 3, 0.25], [1500, 3, 0.15]] }, // gayageum (silk strings, deep vibrato)
    lead: { kind: 'flute', amp: 0.5, att: 0.1, rel: 0.25, breath: 0.45, chiff: 0.8, h2: 0.35, h3: 0.15, vibHz: 5.2, vibCents: 30, vibDelay: 0.3, noiseQ: 1.2, harm: 6 }, // daegeum (buzzing membrane suggested by noise and harmonics)
    bass: { kind: 'pluck', decay: 2.2, damp: 0.35, pick: 0.2, exc: 0.35, amp: 0.75, ring: 2, body: [[80, 2, 0.7]] }, // geomungo (struck low string)
    kick: kick(1, 45, 0.25, 0.5, 1.3, 0.8), // janggu left head (low)
    snare: { tone: 520, toneDec: 0.04, toneAmt: 0.45, nfc: 3000, nq: 1, nDec: 0.04, gate: 0, amp: 0.4 }, // janggu right head
    hat: { fc: 5500, bright: 1500, vol: 0.04, volP: 0.02, openTau: 0.1, closedTau: 0.03 },
    arpProb: (st, d, M) => (st % 2 ? 0 : (M && M.groups ? starts(M.groups).some((g) => g.st === st) : st % 6 === 0) ? 0.75 : 0.15 + 0.2 * d),
    bassPat: (P) => starts(P.groups).map((g, i) => [g.st, g.len * 0.95, i === 0 ? 1 : 0.65]),
    drums(P) {
      const lvl = lvlOf(P); if (!lvl) return;
      groupDrums(P, { kick: 0.9, tap: 0.5, mid: 0.35, hat: 0 });
    },
  },

  // ---------- Delta blues: slide guitar, fingerpicked guitar, harmonica, foot stomp ----------
  'world-delta': {
    name: 'Delta blues (slide guitar, harmonica, stomp)', bpm: [64, 86], swingBias: 0, pump: 0, harp: 0.2,
    auto: { pulse: [0.5, 0.1], brightness: [0.5, 0.1], reverb: [0.3, 0.1], delay: [0.15, 0.08], swing: [0, 0], gust: [0.15, 0.05] },
    cal: { ...baseCal, pad: 0.7, arp: 1.3, lead: 1.8, bass: 1.1, perc: 1.1 },
    pad: { pre: 0.5, att: 0.8, rel: 1.4, vel: 0.07, fc: (b) => 600 + 1600 * b, q: 1.4, lfo: 0.3, jit: 4,
      osc: [{ w: 'pulse', c: -1.5, gl: 0.45, gr: 0.2 }, { w: 'saw', c: 1, gl: 0.2, gr: 0.4 }] }, // harmonica-like reeds
    arp: { kind: 'pluck', decay: 1, damp: 0.2, pick: 0.2, exc: 0.7, amp: 0.6, dur: 0.2, buzz: 0.3, body: [[240, 3, 0.4], [1300, 3, 0.2]] }, // fingerpicked resonator guitar
    lead: { kind: 'pluck', decay: 2.2, damp: 0.15, pick: 0.18, exc: 0.6, amp: 0.85, ring: 1.6, buzz: 0.9, vib: 0.0035, vibHz: 5.2, body: [[300, 3, 0.4], [1400, 3, 0.3], [3000, 3, 0.1]] }, // bottleneck slide
    bass: { kind: 'pluck', decay: 0.8, damp: 0.4, pick: 0.3, exc: 0.35, amp: 0.85, ring: 0.9, body: [[90, 2, 0.8]] }, // thumb bass
    kick: kick(0.8, 25, 0.1, 0.2, 1.3, 0.8), // boot stomp
    snare: { tone: 260, toneDec: 0.03, toneAmt: 0.3, nfc: 1500, nq: 0.7, nDec: 0.05, gate: 0, amp: 0.3 }, // slap on the guitar body
    hat: { fc: 3500, bright: 800, vol: 0.04, volP: 0.02, openTau: 0.04, closedTau: 0.02 },
    // thumb on the beat, fingers on the last third of the beat: a shuffle
    arpProb: (st, d) => (st % 6 === 4 ? 0.8 : st % 6 === 0 ? 0.45 : 0.02),
    bassPat: (P) => (P.steps === 24 ? [[0, 5, 1], [6, 5, 0.7], [12, 5, 0.9], [18, 5, 0.7]] : starts(P.groups).map((g, i) => [g.st, g.len * 0.9, i === 0 ? 1 : 0.7])),
    drums(P) {
      const lvl = lvlOf(P); if (!lvl) return;
      const beat = P.steps === 24 ? 6 : 8;
      for (let st = 0; st < P.steps; st += beat) P.kick(st, st % (2 * beat) ? 0.6 : 0.85);
      if (lvl >= 1.5) for (let st = beat; st < P.steps; st += 2 * beat) P.snare(st, 0.4);
    },
  },
};
