// v2 sound generators. Each layer renders its events with the instrument of the event's style.
// Each returns stems: {L, R (null = mono), rev, dly, duck, cal}. Controls that change through the
// song (brightness, wind, binaural, pulse) are read from ctx.ctl at the time of each note.
import { makeRng, noiseGen } from './rng.js';
import { SR, Biquad, Wander, saw, pan } from './dsp.js';
import { tri, pulse } from './dsp2.js';
import { mtof } from './theory.js';
import { STYLES } from './styles.js';
import { WORLD_KINDS } from './world.js';

const TAU = Math.PI * 2;
const stereo = (N) => ({ L: new Float32Array(N), R: new Float32Array(N) });
const lerp = (a, b, t) => a + (b - a) * t;
const KIND = { saw: 0, tri: 1, sine: 2, pulse: 3, fm: 4 };

// Binaural: each pitched voice is played twice, one copy only in each ear, a few Hz apart.
const earsAt = (ctx, t) => {
  const d = ctx.s.binauralHz * ctx.ctl.at('binaural', t) / 100;
  return d > 0 ? [{ df: -d / 2, l: 1, r: 0 }, { df: d / 2, l: 0, r: 1 }] : [{ df: 0, l: 1, r: 1 }];
};

function osc(kind, ph, dt, pw, o) {
  switch (kind) {
    case 0: return saw(ph, dt);
    case 1: return tri(ph);
    case 2: return Math.sin(TAU * ph);
    case 3: return pulse(ph, dt, pw);
    default: return Math.sin(TAU * ph + o.idx * Math.sin(TAU * ph * o.r));
  }
}

// ---------- Aeolian harp (same instrument in every style, scaled by the style) ----------
export function renderHarp(ctx) {
  const { N, plan, seed, ctl } = ctx;
  const out = stereo(N);
  const CR = 64, ctrlRate = SR / CR;
  const rng = makeRng(seed, 'harp');
  const gusts = [];
  for (let t = plan.offset + rng.range(3, 8); t < plan.offset + plan.totalSec; t += rng.range(8, 20) / (0.4 + ctl.at('gust', t))) {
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
  for (const e of plan.events.harp) {
    const hg = STYLES[e.style].harp * STYLES[e.style].cal.pad;
    for (const ear of earsAt(ctx, e.t0)) {
      const f = mtof(e.midi) + ear.df;
      const bp = new Biquad().set('bp', f, Q);
      const noise = noiseGen(rng.seed32());
      const wa = new Wander(rng, 0.4, ctrlRate), wf = new Wander(rng, 0.25, ctrlRate);
      const [pl, pr] = pan(e.pan);
      const scale = Math.sqrt(Q * SR / (2 * f)) * 0.22 * hg;
      const tA = e.t0 - 1.0, tB = e.t0 + 1.5, tC = e.t1, tD = e.t1 + 3.5;
      const i0 = Math.max(0, Math.floor(tA * SR)), i1 = Math.min(N, Math.ceil(tD * SR));
      let x = 1, y = 0, aPrev = 0;
      for (let b = i0; b < i1; b += CR) {
        const t = b / SR;
        const gust = ctl.at('gust', t), bright = ctl.at('brightness', t);
        let env = t < tB ? Math.max(0, (t - tA) / (tB - tA)) : t > tC ? Math.max(0, 1 - (t - tC) / (tD - tC)) : 1;
        env = env * env * (3 - 2 * env);
        const breeze = 0.5 + 0.5 * wa.tick();
        const gb = bump(e.idx, t);
        const a = env * (0.25 + 0.75 * lerp(1, 2 * breeze * breeze, gust)) * (1 + 2.2 * gust * gb);
        const drift = 1 + 0.003 * wf.tick();
        const w = TAU * f * drift / SR, cw = Math.cos(w), sw = Math.sin(w);
        const mag = Math.hypot(x, y); x /= mag; y /= mag;
        const p2 = (0.08 + 0.3 * bright) * (0.5 + gb);
        const end = Math.min(N, b + CR);
        const da = (a - aPrev) / CR;
        let am = aPrev;
        for (let i = b; i < end; i++) {
          am += da;
          const nx = x * cw - y * sw; y = x * sw + y * cw; x = nx;
          const v = (bp.process(noise()) * scale + 0.22 * hg * y + p2 * 0.5 * hg * x * y) * am;
          out.L[i] += v * pl * ear.l; out.R[i] += v * pr * ear.r;
        }
        aPrev = a;
      }
    }
  }
  return [{ ...out, rev: 0.55, dly: 0.08, duck: 0.5 }];
}

// ---------- Pad ----------
export function renderPad(ctx) {
  const { N, plan, seed, ctl } = ctx;
  const out = stereo(N);
  const rng = makeRng(seed, 'pad');
  const dt = plan.character.padDetune;
  for (const e of plan.events.pad) {
    const ST = STYLES[e.style], P = ST.pad;
    for (const ear of earsAt(ctx, e.t0)) {
      const f = mtof(e.midi) + ear.df;
      const os = P.osc.map((o) => ({
        k: KIND[o.w], inc: f * Math.pow(2, (o.c * dt + rng.range(-P.jit, P.jit)) / 1200) / SR, ph: rng.next(), gl: o.gl, gr: o.gr,
      }));
      const bL = new Biquad(), bR = new Biquad();
      const lfoInc = rng.range(0.04, 0.1) * TAU / SR;
      let lfo = rng.range(0, TAU);
      const tStart = e.t0 - P.pre;
      const i0 = Math.max(0, Math.floor(tStart * SR)), i1 = Math.min(N, Math.ceil((e.t1 + P.rel) * SR));
      let fcBase = 1;
      const vel = e.vel * P.vel * ST.cal.pad;
      for (let i = i0; i < i1; i++) {
        const t = i / SR;
        if (((i - i0) & 63) === 0) {
          fcBase = P.fc(ctl.at('brightness', t));
          const fc = fcBase * (1 + 0.35 * Math.sin(lfo));
          bL.set('lp', fc, P.q); bR.set('lp', fc, P.q);
        }
        lfo += lfoInc;
        let up = Math.min(1, (t - tStart) / P.att); up = up * up * (3 - 2 * up);
        let dn = t > e.t1 ? Math.max(0, 1 - (t - e.t1) / P.rel) : 1; dn = dn * dn;
        const env = up * dn * vel;
        const pw = P.pwm ? 0.5 + 0.3 * Math.sin(lfo * 1.7) : 0.5;
        let sl = 0, sr = 0;
        for (const o of os) {
          const w = osc(o.k, o.ph, o.inc, pw);
          sl += w * o.gl; sr += w * o.gr;
          o.ph += o.inc; if (o.ph >= 1) o.ph -= 1;
        }
        out.L[i] += bL.process(sl) * env * ear.l; out.R[i] += bR.process(sr) * env * ear.r;
      }
    }
  }
  return [{ ...out, rev: 0.45, dly: 0.05, duck: 1 }];
}

// ---------- Arpeggio ----------
export function renderArp(ctx) {
  const { N, plan, ctl, seed } = ctx;
  const out = stereo(N);
  const wr = makeRng(seed, 'world-arp');
  const bq = new Biquad();
  for (const e of plan.events.arp) {
    const ST = STYLES[e.style], P = ST.arp;
    if (WORLD_KINDS[P.kind]) { // world instrument (plucked string and so on)
      const [pl, pr] = pan(e.pan);
      const nz = noiseGen(wr.seed32());
      for (const ear of earsAt(ctx, e.t)) {
        const f = mtof(e.midi) + ear.df;
        WORLD_KINDS[P.kind](out.L, out.R, N, Math.floor(e.t * SR), { f, fEnd: f, glide: 0, dur: P.dur ?? 0.3, amp: e.vel * P.amp * ST.cal.arp * (0.4 + 0.6 * e.open), l: ear.l, r: ear.r, gl: pl, gr: pr }, P, nz);
      }
      continue;
    }
    const bright = ctl.at('brightness', e.t);
    for (const ear of earsAt(ctx, e.t)) {
      const f = mtof(e.midi) + ear.df;
      const inc1 = f / SR, inc2 = f * 1.004 / SR;
      let p1 = 0.1, p2 = 0.6, pm = 0;
      const i0 = Math.floor(e.t * SR), len = Math.floor(P.len * SR);
      const [pl, pr] = pan(e.pan);
      const tau = P.tau(bright);
      const fc0 = P.fc(bright) * (0.35 + 0.65 * e.open) * (0.6 + 0.4 * e.vel);
      const amp = e.vel * P.amp * ST.cal.arp;
      bq.z1 = bq.z2 = 0;
      for (let k = 0; k < len && i0 + k < N; k++) {
        const t = k / SR;
        if ((k & 15) === 0) bq.set('lp', fc0 * (0.2 + 0.8 * Math.exp(-t / 0.12)), 0.9);
        let x;
        if (P.kind === 'saw2') x = saw(p1, inc1) * 0.5 + saw(p2, inc2) * 0.5;
        else if (P.kind === 'pulse') x = pulse(p1, inc1, P.pw) * 0.5 + pulse(p2, inc2, P.pw) * 0.5;
        else if (P.kind === 'tri') x = tri(p1) * 0.6 + Math.sin(TAU * p1 * 2) * 0.3 * Math.exp(-t / 0.08);
        else { pm += inc1 * 3.5; if (pm >= 1) pm -= 1; x = Math.sin(TAU * p1 + (2.2 * Math.exp(-t / 0.3) + 0.15) * Math.sin(TAU * pm)); }
        const v = bq.process(x) * Math.exp(-t / tau) * amp;
        p1 += inc1; if (p1 >= 1) p1 -= 1; p2 += inc2; if (p2 >= 1) p2 -= 1;
        out.L[i0 + k] += v * pl * ear.l; out.R[i0 + k] += v * pr * ear.r;
      }
    }
  }
  return [{ ...out, rev: 0.3, dly: 0.55, duck: 0.3 }];
}

// ---------- Lead ----------
export function renderLead(ctx) {
  const { N, plan, ctl, seed } = ctx;
  const out = stereo(N);
  const wr = makeRng(seed, 'world-lead');
  const bq = new Biquad();
  const ch = plan.character;
  for (const e of plan.events.lead) {
    const ST = STYLES[e.style], P = ST.lead;
    if (WORLD_KINDS[P.kind]) {
      const [pl, pr] = pan(e.pan);
      const nz = noiseGen(wr.seed32());
      for (const ear of earsAt(ctx, e.t)) {
        const f = mtof(e.midi) + ear.df;
        const f0 = e.from != null ? mtof(e.from) + ear.df : f;
        WORLD_KINDS[P.kind](out.L, out.R, N, Math.floor(e.t * SR), { f: f0, fEnd: f, glide: e.from != null ? e.glide : 0, dur: e.dur, vib: e.vib, amp: e.vel * P.amp * ST.cal.lead, l: ear.l, r: ear.r, gl: pl, gr: pr }, P, nz);
      }
      continue;
    }
    const bright = ctl.at('brightness', e.t);
    for (const ear of earsAt(ctx, e.t)) {
      const f = mtof(e.midi) + ear.df;
      const i0 = Math.floor(e.t * SR), len = Math.floor((e.dur + P.R) * SR);
      const [pl, pr] = pan(e.pan);
      const fcBase = P.fc(bright) * (0.6 + 0.4 * e.vel);
      const os = P.osc.map((o, n) => ({
        k: KIND[o.w], mul: o.mul || 1, cents: Math.pow(2, o.c / 1200), g: o.g === 'saw' ? ch.leadSaw * 2 : o.g, pwm: !!o.pwm, r: o.r, idx: o.idx, ph: (0.2 + 0.5 * n) % 1,
      }));
      let ps = 0, vib = 0;
      const amp = e.vel * P.amp * ST.cal.lead;
      bq.z1 = bq.z2 = 0;
      for (let k = 0; k < len && i0 + k < N; k++) {
        const t = k / SR;
        const vf = 1 + P.vib * Math.sin(vib) * Math.min(1, t / P.vibDelay);
        vib += TAU * 5.2 / SR;
        if ((k & 15) === 0) bq.set('lp', fcBase * (1 + P.fcEnv * Math.exp(-t / P.fcTau)), P.q);
        let env = t < P.A ? t / P.A : 1 - 0.25 * (1 - Math.exp(-(t - P.A) / 0.2));
        if (t > e.dur) env *= Math.max(0, 1 - (t - e.dur) / P.R);
        let x = 0;
        for (const o of os) {
          const inc = f * o.mul * vf * o.cents / SR;
          x += osc(o.k, o.ph, inc, o.pwm ? 0.5 + 0.25 * Math.sin(vib * 0.4) : 0.5, o) * o.g;
          o.ph += inc; if (o.ph >= 1) o.ph -= 1;
        }
        if (P.sub) { x += Math.sin(ps * TAU) * ch.leadSub * 1.5; ps += f * vf * 0.5 / SR; if (ps >= 1) ps -= 1; }
        const v = bq.process(x) * env * amp;
        out.L[i0 + k] += v * pl * ear.l; out.R[i0 + k] += v * pr * ear.r;
      }
    }
  }
  return [{ ...out, rev: 0.4, dly: 0.45, duck: 0.2 }];
}

// ---------- Bass ----------
export function renderBass(ctx) {
  const { N, plan, ctl, seed } = ctx;
  const wr = makeRng(seed, 'world-bass');
  const L = new Float32Array(N);
  const bq = new Biquad();
  for (const e of plan.events.bass) {
    const ST = STYLES[e.style], P = ST.bass;
    if (WORLD_KINDS[P.kind]) {
      const f = mtof(e.midi);
      WORLD_KINDS[P.kind](L, L, N, Math.floor(e.t * SR), { f, fEnd: f, glide: 0, dur: e.dur, amp: e.vel * P.amp * ST.cal.bass, l: 1, r: 0, gl: 1, gr: 1 }, P, noiseGen(wr.seed32()));
      continue;
    }
    const f = mtof(e.midi), inc = f / SR;
    let p = 0, ps = 0, pt = 0;
    const i0 = Math.floor(e.t * SR), len = Math.floor((e.dur + 0.06) * SR);
    const fc = P.fc(ctl.at('brightness', e.t));
    bq.z1 = bq.z2 = 0;
    bq.set('lp', fc, P.q);
    const amp = e.vel * P.amp * ST.cal.bass;
    for (let k = 0; k < len && i0 + k < N; k++) {
      const t = k / SR;
      if (P.fenv && (k & 15) === 0) bq.set('lp', fc * (1 + P.fenv * Math.exp(-t / 0.07)), P.q);
      let env = Math.min(1, t / 0.004) * Math.exp(-t / P.tau);
      if (t > e.dur) env *= Math.max(0, 1 - (t - e.dur) / 0.06);
      const x = Math.sin(ps * TAU) * P.sine + bq.process(saw(p, inc)) * P.saw + (P.tri ? tri(pt) * P.tri : 0);
      L[i0 + k] += x * env * amp;
      p += inc; if (p >= 1) p -= 1; ps += inc; if (ps >= 1) ps -= 1; pt += inc; if (pt >= 1) pt -= 1;
    }
  }
  return [{ L, R: null, rev: 0.02, dly: 0, duck: 0 }];
}

// ---------- Binaural tone: a drone that follows the key, left and right ears apart by the beat frequency ----------
export function renderBinaural(ctx) {
  const { N, s, ctl } = ctx;
  const out = stereo(N);
  const hz = s.binauralHz;
  const ratios = [[1, 1], [1.5, 0.4]];
  const ph = ratios.map(() => [0, 0]);
  const CR = 64;
  for (let b = 0; b < N; b += CR) {
    const t = b / SR;
    const amt = ctl.at('binaural', t) / 100;
    const base = mtof(ctl.at('keyRoot', t) + 12);
    const end = Math.min(N, b + CR);
    for (let r = 0; r < ratios.length; r++) {
      const [ratio, a] = ratios[r];
      const pl = TAU * (base * ratio - hz / 2) / SR, pr = TAU * (base * ratio + hz / 2) / SR;
      for (let i = b; i < end; i++) {
        const trem = 0.85 + 0.15 * Math.sin(TAU * 0.07 * i / SR);
        ph[r][0] += pl; ph[r][1] += pr;
        out.L[i] += Math.sin(ph[r][0]) * a * trem * amt * 0.2;
        out.R[i] += Math.sin(ph[r][1]) * a * trem * amt * 0.2;
      }
    }
  }
  return [{ ...out, rev: 0.05, dly: 0, duck: 0 }];
}

// ---------- Percussion: kick, clap, snare, toms, hats, shimmer ----------
export function renderPerc(ctx) {
  const { N, plan, seed, ctl } = ctx;
  const kick = stereo(N), hats = stereo(N), shim = stereo(N);
  const ch = plan.character, ev = plan.events;
  const nz = noiseGen(makeRng(seed, 'click').seed32());
  for (const e of ev.kick) {
    const ST = STYLES[e.style], K = ST.kick;
    const kv = (0.7 + 0.3 * ctl.at('pulse', e.t)) * ST.cal.perc;
    const kp = ch.kickPitch * K.pitch;
    const i0 = Math.floor(e.t * SR), len = Math.floor(K.len * SR);
    let ph = 0;
    for (let k = 0; k < len && i0 + k < N; k++) {
      const t = k / SR;
      ph += TAU * (kp + K.sweep * Math.exp(-t / K.st)) / SR;
      const body = Math.sin(ph) * Math.min(1, t / 0.0015) * (Math.exp(-t / K.dec) * 0.8 + 0.2 * Math.exp(-t / 0.06));
      const v = (Math.tanh(body * K.drive) * K.amp + (K.click ? nz() * K.click * Math.exp(-t / 0.003) : 0)) * e.vel * kv;
      kick.L[i0 + k] += v; kick.R[i0 + k] += v;
    }
  }
  const nc = noiseGen(makeRng(seed, 'clap').seed32());
  const cbp = new Biquad();
  for (const e of ev.clap) {
    const ST = STYLES[e.style];
    const i0 = Math.floor(e.t * SR), len = Math.floor(0.35 * SR);
    cbp.z1 = cbp.z2 = 0; cbp.set('bp', 1500, 0.9);
    const pv = 0.5 + 0.5 * ctl.at('pulse', e.t);
    for (let k = 0; k < len && i0 + k < N; k++) {
      const t = k / SR;
      const env = Math.exp(-(t % 0.011) / 0.004) * (t < 0.03 ? 1 : 0) + 0.8 * Math.exp(-t / 0.07);
      const v = cbp.process(nc()) * env * e.vel * 0.5 * pv * ST.cal.perc;
      kick.L[i0 + k] += v * 0.9; kick.R[i0 + k] += v;
    }
  }
  const ns = noiseGen(makeRng(seed, 'snare').seed32());
  const sbp = new Biquad();
  for (const e of ev.snare) {
    const ST = STYLES[e.style], S = ST.snare;
    const i0 = Math.floor(e.t * SR), dur = Math.min(0.9, Math.max(S.toneDec * 8, S.nDec * 6, S.gate + 0.03));
    const len = Math.floor(dur * SR);
    sbp.z1 = sbp.z2 = 0; sbp.set('bp', S.nfc, S.nq);
    const pv = 0.6 + 0.4 * ctl.at('pulse', e.t);
    let ph = 0;
    for (let k = 0; k < len && i0 + k < N; k++) {
      const t = k / SR;
      ph += TAU * S.tone * (1 + 0.6 * Math.exp(-t / 0.012)) / SR;
      let nEnv = Math.exp(-t / S.nDec);
      if (S.gate) nEnv *= t < S.gate ? 1 : Math.max(0, 1 - (t - S.gate) / 0.012);
      const v = (Math.sin(ph) * Math.exp(-t / S.toneDec) * S.toneAmt + sbp.process(ns()) * nEnv * 1.6) * S.amp * e.vel * pv * ST.cal.perc;
      kick.L[i0 + k] += v * 0.95; kick.R[i0 + k] += v;
    }
  }
  for (const e of ev.tom) {
    const i0 = Math.floor(e.t * SR), len = Math.floor(0.5 * SR);
    const f0 = 110 * e.pitch;
    let ph = 0;
    for (let k = 0; k < len && i0 + k < N; k++) {
      const t = k / SR;
      ph += TAU * f0 * (1 + 0.5 * Math.exp(-t / 0.04)) / SR;
      const v = Math.sin(ph) * Math.exp(-t / 0.16) * 0.45 * e.vel;
      kick.L[i0 + k] += v * 0.8; kick.R[i0 + k] += v * 0.9;
    }
  }
  const noise = noiseGen(makeRng(seed, 'perc').seed32());
  const hp = new Biquad();
  for (const e of ev.hat) {
    const ST = STYLES[e.style], H = ST.hat;
    const i0 = Math.floor(e.t * SR);
    const tau = e.open ? H.openTau : H.closedTau, len = Math.floor(tau * 8 * SR);
    const [pl, pr] = pan(e.pan);
    hp.z1 = hp.z2 = 0; hp.set('hp', H.fc + H.bright * ctl.at('brightness', e.t), 0.7);
    const amp = (H.vol + H.volP * ctl.at('pulse', e.t)) * e.vel * ST.cal.perc;
    for (let k = 0; k < len && i0 + k < N; k++) {
      const v = hp.process(noise()) * Math.exp(-(k / SR) / tau) * amp;
      hats.L[i0 + k] += v * pl; hats.R[i0 + k] += v * pr;
    }
  }
  // Shimmer: a soft swell of narrow, high filtered noise. Narrow bands read as a pitched sparkle.
  const nL = noiseGen(makeRng(seed, 'shimL').seed32()), nR = noiseGen(makeRng(seed, 'shimR').seed32());
  const b1L = new Biquad(), b2L = new Biquad(), b1R = new Biquad(), b2R = new Biquad();
  for (const e of ev.shimmer) {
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
