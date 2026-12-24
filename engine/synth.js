// Sound generators. Each returns stems: {L, R (null = mono), rev, dly, duck}
// rev/dly: send amounts, duck: how much the kick pump affects this stem.
import { makeRng, noiseGen } from './rng.js';
import { SR, Biquad, Wander, saw, pan } from './dsp.js';
import { mtof } from './theory.js';

const TAU = Math.PI * 2;
const stereo = (N) => ({ L: new Float32Array(N), R: new Float32Array(N) });
const lerp = (a, b, t) => a + (b - a) * t;

// Binaural: each pitched voice is played twice, one copy only in the left ear
// and one only in the right, a few Hz apart. Without binaural it is one centred copy.
function ears(s) {
  const d = s.binauralHz * s.binaural / 100;
  return d > 0 ? [{ df: -d / 2, l: 1, r: 0 }, { df: d / 2, l: 0, r: 1 }] : [{ df: 0, l: 1, r: 1 }];
}

// ---------- Aeolian harp ----------
export function renderHarp(ctx) {
  const { N, plan, s, seed } = ctx;
  const out = stereo(N);
  const CR = 64, ctrlRate = SR / CR;
  const rng = makeRng(seed, 'harp');
  // Gusts sweep up or down the strings.
  const gusts = [];
  for (let t = rng.range(3, 8); t < plan.totalSec; t += rng.range(8, 20) / (0.4 + s.gust)) {
    gusts.push({ t, dur: rng.range(3, 7), amt: rng.range(0.6, 1), dir: rng.chance(0.5) ? 1 : -1 });
  }
  const bump = (idx, t) => {
    let b = 0;
    for (const g of gusts) {
      const x = (t - (g.t + (g.dir > 0 ? idx : 5 - idx) * 0.35)) / g.dur;
      if (x > 0 && x < 1) { const h = Math.sin(Math.PI * x); b += g.amt * h * h; }
    }
    return b;
  };
  const Q = 70;
  const EARS = ears(s);
  for (const ear of EARS) plan.events.harp.forEach((e) => {
    const f = mtof(e.midi) + ear.df;
    const bp = new Biquad().set('bp', f, Q);
    const noise = noiseGen(rng.seed32());
    const wa = new Wander(rng, 0.4, ctrlRate), wf = new Wander(rng, 0.25, ctrlRate);
    const [pl, pr] = pan(e.pan);
    const scale = Math.sqrt(Q * SR / (2 * f)) * 0.22;
    const tA = e.t0 - 1.0, tB = e.t0 + 1.5, tC = e.t1, tD = e.t1 + 3.5;
    const i0 = Math.max(0, Math.floor(tA * SR)), i1 = Math.min(N, Math.ceil(tD * SR));
    let x = 1, y = 0, aPrev = 0;
    for (let b = i0; b < i1; b += CR) {
      const t = b / SR;
      let env = t < tB ? Math.max(0, (t - tA) / (tB - tA)) : t > tC ? Math.max(0, 1 - (t - tC) / (tD - tC)) : 1;
      env = env * env * (3 - 2 * env);
      const breeze = 0.5 + 0.5 * wa.tick();
      const gb = bump(e.idx, t);
      const a = env * (0.25 + 0.75 * lerp(1, 2 * breeze * breeze, s.gust)) * (1 + 2.2 * s.gust * gb);
      const drift = 1 + 0.003 * wf.tick();
      const w = TAU * f * drift / SR, cw = Math.cos(w), sw = Math.sin(w);
      const mag = Math.hypot(x, y); x /= mag; y /= mag;
      const p2 = (0.08 + 0.3 * s.brightness) * (0.5 + gb);
      const end = Math.min(N, b + CR);
      const da = (a - aPrev) / CR;
      let am = aPrev;
      for (let i = b; i < end; i++) {
        am += da;
        const nx = x * cw - y * sw; y = x * sw + y * cw; x = nx;
        const v = (bp.process(noise()) * scale + 0.22 * y + p2 * 0.5 * x * y) * am;
        out.L[i] += v * pl * ear.l; out.R[i] += v * pr * ear.r;
      }
      aPrev = a;
    }
  });
  return [{ ...out, rev: 0.55, dly: 0.08, duck: 0.5 }];
}

// ---------- Pad ----------
export function renderPad(ctx) {
  const { N, plan, s, seed } = ctx;
  const out = stereo(N);
  const rng = makeRng(seed, 'pad');
  const REL = 2.8;
  const dt = plan.character.padDetune;
  for (const ear of ears(s)) for (const e of plan.events.pad) {
    const f = mtof(e.midi) + ear.df;
    const cents = [-dt + rng.range(-3, 3), rng.range(-2, 2), dt + rng.range(-3, 3)];
    const inc = cents.map((c) => f * Math.pow(2, c / 1200) / SR);
    const ph = [rng.next(), rng.next(), rng.next()];
    const bL = new Biquad(), bR = new Biquad();
    const lfoInc = rng.range(0.04, 0.1) * TAU / SR;
    let lfo = rng.range(0, TAU);
    const tStart = e.t0 - 0.9;
    const i0 = Math.max(0, Math.floor(tStart * SR)), i1 = Math.min(N, Math.ceil((e.t1 + REL) * SR));
    const fcBase = 350 + s.brightness * 2600;
    const vel = e.vel * 0.16;
    for (let i = i0; i < i1; i++) {
      const t = i / SR;
      if (((i - i0) & 63) === 0) {
        const fc = fcBase * (1 + 0.35 * Math.sin(lfo));
        bL.set('lp', fc, 0.6); bR.set('lp', fc, 0.6);
      }
      lfo += lfoInc;
      let up = Math.min(1, (t - tStart) / 1.8); up = up * up * (3 - 2 * up);
      let dn = t > e.t1 ? Math.max(0, 1 - (t - e.t1) / REL) : 1; dn = dn * dn;
      const env = up * dn * vel;
      const a = saw(ph[0], inc[0]), b = saw(ph[1], inc[1]), c = saw(ph[2], inc[2]);
      for (let k = 0; k < 3; k++) { ph[k] += inc[k]; if (ph[k] >= 1) ph[k] -= 1; }
      const yl = bL.process(a * 0.6 + b * 0.35 + c * 0.15) * env, yr = bR.process(c * 0.6 + b * 0.35 + a * 0.15) * env;
      out.L[i] += yl * ear.l; out.R[i] += yr * ear.r;
    }
  }
  return [{ ...out, rev: 0.45, dly: 0.05, duck: 1 }];
}

// ---------- Arpeggio ----------
export function renderArp(ctx) {
  const { N, plan, s } = ctx;
  const out = stereo(N);
  const bq = new Biquad();
  for (const ear of ears(s)) for (const e of plan.events.arp) {
    const f = mtof(e.midi) + ear.df;
    const inc1 = f / SR, inc2 = f * 1.004 / SR;
    let p1 = 0.1, p2 = 0.6;
    const i0 = Math.floor(e.t * SR), len = Math.floor(0.6 * SR);
    const [pl, pr] = pan(e.pan);
    const tau = 0.14 + 0.1 * s.brightness;
    const fc0 = (1200 + 5500 * s.brightness) * (0.35 + 0.65 * e.open) * (0.6 + 0.4 * e.vel);
    bq.z1 = bq.z2 = 0;
    for (let k = 0; k < len && i0 + k < N; k++) {
      const t = k / SR;
      if ((k & 15) === 0) bq.set('lp', fc0 * (0.2 + 0.8 * Math.exp(-t / 0.12)), 0.9);
      const v = bq.process(saw(p1, inc1) * 0.5 + saw(p2, inc2) * 0.5) * Math.exp(-t / tau) * e.vel * 0.3;
      p1 += inc1; if (p1 >= 1) p1 -= 1; p2 += inc2; if (p2 >= 1) p2 -= 1;
      out.L[i0 + k] += v * pl * ear.l; out.R[i0 + k] += v * pr * ear.r;
    }
  }
  return [{ ...out, rev: 0.3, dly: 0.55, duck: 0.3 }];
}

// ---------- Lead ----------
export function renderLead(ctx) {
  const { N, plan, s } = ctx;
  const out = stereo(N);
  const bq = new Biquad();
  const A = 0.03, R = 0.5;
  const ch = plan.character;
  for (const ear of ears(s)) for (const e of plan.events.lead) {
    const f = mtof(e.midi) + ear.df;
    const i0 = Math.floor(e.t * SR), len = Math.floor((e.dur + R) * SR);
    const [pl, pr] = pan(e.pan);
    const fcBase = (800 + 3500 * s.brightness) * (0.6 + 0.4 * e.vel);
    let p1 = 0.2, p2 = 0.7, ps = 0, vib = 0;
    bq.z1 = bq.z2 = 0;
    for (let k = 0; k < len && i0 + k < N; k++) {
      const t = k / SR;
      const vf = 1 + 0.002 * Math.sin(vib) * Math.min(1, t / 0.4);
      vib += TAU * 5.2 / SR;
      const i1 = f * vf * 0.997 / SR, i2 = f * vf * 1.003 / SR, is = f * vf * 0.5 / SR;
      if ((k & 15) === 0) bq.set('lp', fcBase * (1 + 1.2 * Math.exp(-t / 0.25)), 0.8);
      let env = t < A ? t / A : 1 - 0.25 * (1 - Math.exp(-(t - A) / 0.2));
      if (t > e.dur) env *= Math.max(0, 1 - (t - e.dur) / R);
      const v = bq.process(saw(p1, i1) * ch.leadSaw + saw(p2, i2) * ch.leadSaw + Math.sin(ps * TAU) * ch.leadSub * 1.5) * env * e.vel * 0.3;
      p1 += i1; if (p1 >= 1) p1 -= 1; p2 += i2; if (p2 >= 1) p2 -= 1; ps += is; if (ps >= 1) ps -= 1;
      out.L[i0 + k] += v * pl * ear.l; out.R[i0 + k] += v * pr * ear.r;
    }
  }
  return [{ ...out, rev: 0.4, dly: 0.45, duck: 0.2 }];
}

// ---------- Bass ----------
export function renderBass(ctx) {
  const { N, plan, s } = ctx;
  const L = new Float32Array(N);
  const bq = new Biquad();
  for (const e of plan.events.bass) {
    const f = mtof(e.midi);
    const inc = f / SR;
    let p = 0, ps = 0;
    const i0 = Math.floor(e.t * SR), len = Math.floor((e.dur + 0.06) * SR);
    bq.z1 = bq.z2 = 0;
    bq.set('lp', 220 + 500 * s.brightness, 0.9);
    for (let k = 0; k < len && i0 + k < N; k++) {
      const t = k / SR;
      let env = Math.min(1, t / 0.004) * Math.exp(-t / 0.4);
      if (t > e.dur) env *= Math.max(0, 1 - (t - e.dur) / 0.06);
      L[i0 + k] += (Math.sin(ps * TAU) * 0.8 + bq.process(saw(p, inc)) * 0.4) * env * e.vel * 0.5;
      p += inc; if (p >= 1) p -= 1; ps += inc; if (ps >= 1) ps -= 1;
    }
  }
  return [{ L, R: null, rev: 0.02, dly: 0, duck: 0 }];
}

// ---------- Binaural tone ----------
export function renderBinaural(ctx) {
  const { N, plan, s } = ctx;
  const out = stereo(N);
  const amt = s.binaural / 100, hz = s.binauralHz;
  const base = mtof(plan.keyRoot + 12);
  const partials = [[base, 1], [base * 1.5, 0.4]];
  for (const [f, a] of partials) {
    const pl = TAU * (f - hz / 2) / SR, pr = TAU * (f + hz / 2) / SR;
    for (let i = 0; i < N; i++) {
      const trem = 0.85 + 0.15 * Math.sin(TAU * 0.07 * i / SR);
      out.L[i] += Math.sin(pl * i) * a * trem * amt * 0.2;
      out.R[i] += Math.sin(pr * i) * a * trem * amt * 0.2;
    }
  }
  return [{ ...out, rev: 0.05, dly: 0, duck: 0 }];
}

// ---------- Percussion: kick, clap, soft hats, shimmer ----------
export function renderPerc(ctx) {
  const { N, plan, s, seed } = ctx;
  const kick = stereo(N), hats = stereo(N), shim = stereo(N);
  const kv = 0.7 + 0.3 * s.pulse;
  const kp = plan.character.kickPitch;
  for (const e of plan.events.kick) {
    const i0 = Math.floor(e.t * SR), len = Math.floor(0.55 * SR);
    let ph = 0;
    for (let k = 0; k < len && i0 + k < N; k++) {
      const t = k / SR;
      ph += TAU * (kp + 120 * Math.exp(-t / 0.03)) / SR;
      const body = Math.sin(ph) * Math.min(1, t / 0.0015) * (Math.exp(-t / 0.2) * 0.8 + 0.2 * Math.exp(-t / 0.06));
      const v = Math.tanh(body * 1.8) * 0.7 * e.vel * kv;
      kick.L[i0 + k] += v; kick.R[i0 + k] += v;
    }
  }
  const nc = noiseGen(makeRng(seed, 'clap').seed32());
  const cbp = new Biquad();
  for (const e of plan.events.clap) {
    const i0 = Math.floor(e.t * SR), len = Math.floor(0.35 * SR);
    cbp.z1 = cbp.z2 = 0; cbp.set('bp', 1500, 0.9);
    for (let k = 0; k < len && i0 + k < N; k++) {
      const t = k / SR;
      // three quick taps then a tail
      const env = Math.exp(-(t % 0.011) / 0.004) * (t < 0.03 ? 1 : 0) + 0.8 * Math.exp(-t / 0.07);
      const v = cbp.process(nc()) * env * e.vel * 0.5 * (0.5 + 0.5 * s.pulse);
      kick.L[i0 + k] += v * 0.9; kick.R[i0 + k] += v;
    }
  }
  const noise = noiseGen(makeRng(seed, 'perc').seed32());
  const hp = new Biquad();
  for (const e of plan.events.hat) {
    const i0 = Math.floor(e.t * SR);
    const tau = e.open ? 0.045 : 0.015, len = Math.floor(tau * 8 * SR);
    const [pl, pr] = pan(e.pan);
    hp.z1 = hp.z2 = 0; hp.set('hp', 7000 + 2000 * s.brightness, 0.7);
    for (let k = 0; k < len && i0 + k < N; k++) {
      const v = hp.process(noise()) * Math.exp(-(k / SR) / tau) * e.vel * (0.08 + 0.08 * s.pulse);
      hats.L[i0 + k] += v * pl; hats.R[i0 + k] += v * pr;
    }
  }
  // Shimmer: a soft swell of narrow, high filtered noise. Narrow bands read as
  // a pitched sparkle rather than broadband hiss.
  const nL = noiseGen(makeRng(seed, 'shimL').seed32()), nR = noiseGen(makeRng(seed, 'shimR').seed32());
  const b1L = new Biquad(), b2L = new Biquad(), b1R = new Biquad(), b2R = new Biquad();
  for (const e of plan.events.shimmer) {
    const i0 = Math.floor(e.t * SR), D = 5, len = Math.floor(D * SR);
    const fc = Math.min(5200, Math.max(2200, e.fc));
    for (const b of [b1L, b2L, b1R, b2R]) b.z1 = b.z2 = 0;
    b1L.set('bp', fc, 14); b2L.set('bp', fc * 1.5, 14); b1R.set('bp', fc * 1.01, 14); b2R.set('bp', fc * 1.49, 14);
    for (let k = 0; k < len && i0 + k < N; k++) {
      const x = k / (D * SR);
      const env = x < 0.3 ? Math.pow(Math.sin(x / 0.3 * Math.PI / 2), 2) : Math.pow(1 - (x - 0.3) / 0.7, 2);
      const g = env * e.vel * 6;
      shim.L[i0 + k] += (b1L.process(nL()) + b2L.process(nL()) * 0.6) * g;
      shim.R[i0 + k] += (b1R.process(nR()) + b2R.process(nR()) * 0.6) * g;
    }
  }
  return [
    { ...kick, rev: 0.05, dly: 0, duck: 0, cal: 1.3 },
    { ...hats, rev: 0.05, dly: 0, duck: 0, cal: 0.5 },
    { ...shim, rev: 0.7, dly: 0.05, duck: 0, cal: 0.12 },
  ];
}
