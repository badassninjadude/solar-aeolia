// World-instrument models, all synthesized in code (no samples).
//   pluck : a Karplus-Strong string with a moving delay line (so notes can glide or bend), a pick position,
//           optional bridge buzz (sitar, tanpura), and a few body resonances. Koto, oud, sitar, banjo, harp, tar...
//   bowed : band-limited saw waves through body formants, bow noise, vibrato and glides. Fiddle, erhu, gadulka...
//   flute : breathy sine-plus-harmonics with noise, chiff and vibrato. Shakuhachi, ney, whistle...
// Each function adds one note into the output arrays. f and fEnd are Hz; the note glides from f to fEnd over `glide` s.
import { SR, Biquad, saw } from './dsp.js';

const TAU = Math.PI * 2;
const BUF = 8192;
const lerp = (a, b, t) => a + (b - a) * t;

// p: style parameters; n: {f, fEnd, glide, dur, amp, vib (extra vibrato scale), l, r}; nz: noise fn
export function pluck(outL, outR, N, i0, n, p, nz) {
  const decay = p.decay, len = Math.min(Math.floor(Math.min(decay, (n.dur || 0) * (p.ring || 1e9) + 0.25) * SR * 1.05), Math.floor(8 * SR));
  const buf = new Float32Array(BUF);
  const L0 = SR / n.f;
  const m = Math.min(BUF - 4, Math.round(L0));
  // Excitation: filtered noise, shaped by the pick position (a comb that removes harmonics near the pick point).
  const ex = new Float32Array(m);
  let lp = 0;
  const exc = p.exc ?? 0.6;
  for (let k = 0; k < m; k++) { lp += (nz() - lp) * exc; ex[k] = lp; }
  const pm = Math.max(1, Math.round((p.pick ?? 0.2) * m));
  let dc = 0;
  for (let k = m - 1; k >= 0; k--) { buf[k] = ex[k] - (k >= pm ? ex[k - pm] : 0); dc += buf[k]; }
  dc /= m; for (let k = 0; k < m; k++) buf[k] -= dc;
  let w = m, prev = 0;
  const body = (p.body || []).map(([fc, q, g]) => ({ b: new Biquad().set('bp', fc, q), g }));
  const damp = p.damp ?? 0.3;
  const fade = Math.floor(0.03 * SR);
  const tfade = n.dur && p.ring ? Math.floor((n.dur * p.ring + 0.25) * SR) : -1;
  let vph = 0, mean = 0;
  for (let k = 0; k < len && i0 + k < N; k++) {
    const t = k / SR;
    let f = n.glide > 0 && t < n.glide ? lerp(n.f, n.fEnd, Math.sin(Math.PI / 2 * t / n.glide)) : n.fEnd;
    if (p.vib && t > (p.vibDelay || 0.2)) { vph += TAU * (p.vibHz || 5) / SR; f *= 1 + p.vib * (n.vib ?? 1) * Math.sin(vph) * Math.min(1, (t - (p.vibDelay || 0.2)) / 0.4); }
    const rho = Math.pow(0.001, 1 / (decay * f));
    const D = Math.max(2, SR / f - damp);
    let rp = w - D; while (rp < 0) rp += BUF;
    const i = Math.floor(rp), fr = rp - i;
    const y = buf[i & (BUF - 1)] * (1 - fr) + buf[(i + 1) & (BUF - 1)] * fr;
    const yl = (1 - damp) * y + damp * prev; prev = y;
    buf[w & (BUF - 1)] = yl * rho;
    w++;
    mean += (y - mean) * 0.001; // keep the loop free of drift
    let o = y - mean;
    if (p.buzz) { const g = 1 + p.buzz * (0.3 + 3 * Math.min(1, t / (decay * 0.5))); o = Math.tanh(o * g) / Math.sqrt(g); }
    let s = o;
    for (const bq of body) s += bq.b.process(o) * bq.g;
    let env = Math.min(1, k / 12) * Math.min(1, (len - k) / fade);
    if (tfade > 0 && k > tfade) env *= Math.max(0, 1 - (k - tfade) / (0.25 * SR));
    const v = s * env * n.amp;
    outL[i0 + k] += v * n.l * n.gl; outR[i0 + k] += v * n.r * n.gr;
  }
}

export function bowed(outL, outR, N, i0, n, p, nz) {
  const A = p.att ?? 0.08, R = p.rel ?? 0.2;
  const dur = n.dur;
  const len = Math.floor((dur + R) * SR);
  const bq = new Biquad(), nb = new Biquad().set('bp', p.noiseFc || 3000, 0.8);
  const fm = (p.formants || []).map(([fc, q, g]) => ({ b: new Biquad().set('bp', fc, q), g }));
  let p1 = 0.1, p2 = 0.5, vph = 0, lfo = 0;
  for (let k = 0; k < len && i0 + k < N; k++) {
    const t = k / SR;
    let f = n.glide > 0 && t < n.glide ? lerp(n.f, n.fEnd, Math.sin(Math.PI / 2 * t / n.glide)) : n.fEnd;
    vph += TAU * (p.vibHz || 5.5) / SR;
    const vd = (p.vibCents || 18) * (n.vib ?? 1) * Math.min(1, Math.max(0, (t - (p.vibDelay || 0.25)) / 0.35));
    f *= Math.pow(2, vd * Math.sin(vph) / 1200);
    const inc = f / SR;
    if ((k & 31) === 0) bq.set('lp', Math.min(f * (p.harm || 6), 9000), 0.7);
    lfo += TAU * 0.35 / SR;
    const x = saw(p1, inc) * 0.6 + saw(p2, inc * 1.0035) * 0.4;
    p1 += inc; if (p1 >= 1) p1 -= 1; p2 += inc * 1.0035; if (p2 >= 1) p2 -= 1;
    let s = bq.process(x) * (p.body ?? 0.6);
    for (const q of fm) s += q.b.process(x) * q.g;
    s += nb.process(nz()) * (p.noise ?? 0.05) * Math.min(1, t / A + 0.3);
    let env = t < A ? t / A : 1;
    env = env * env * (3 - 2 * Math.min(1, env));
    env *= 1 + 0.06 * Math.sin(lfo);
    if (t > dur) env *= Math.max(0, 1 - (t - dur) / R);
    const v = s * env * n.amp;
    outL[i0 + k] += v * n.l * n.gl; outR[i0 + k] += v * n.r * n.gr;
  }
}

export function flute(outL, outR, N, i0, n, p, nz) {
  const A = p.att ?? 0.06, R = p.rel ?? 0.15;
  const dur = n.dur;
  const len = Math.floor((dur + R) * SR);
  const b1 = new Biquad(), b2 = new Biquad(), lp = new Biquad();
  let ph = 0, vph = 0;
  for (let k = 0; k < len && i0 + k < N; k++) {
    const t = k / SR;
    let f = n.glide > 0 && t < n.glide ? lerp(n.f, n.fEnd, Math.sin(Math.PI / 2 * t / n.glide)) : n.fEnd;
    vph += TAU * (p.vibHz || 5) / SR;
    const vd = (p.vibCents || 12) * (n.vib ?? 1) * Math.min(1, Math.max(0, (t - (p.vibDelay || 0.3)) / 0.5));
    f *= Math.pow(2, vd * Math.sin(vph) / 1200);
    if ((k & 31) === 0) { b1.set('bp', f, p.noiseQ || 2.5); b2.set('bp', f * 2, p.noiseQ || 2.5); lp.set('lp', Math.min(f * (p.harm || 5), 9000), 0.7); }
    ph += f / SR; if (ph >= 1) ph -= 1;
    const th = TAU * ph;
    const tone = Math.sin(th) + (p.h2 ?? 0.25) * Math.sin(2 * th) + (p.h3 ?? 0.08) * Math.sin(3 * th);
    const breath = (p.breath ?? 0.2) * (1 + (p.chiff ?? 1.5) * Math.exp(-t / 0.06));
    const nzv = nz();
    let s = lp.process(tone) * (1 - 0.5 * Math.min(1, breath)) + (b1.process(nzv) + 0.5 * b2.process(nzv)) * breath;
    let env = t < A ? t / A : 1;
    env = env * env * (3 - 2 * Math.min(1, env));
    env *= 1 + (p.trem ?? 0.05) * Math.sin(vph * 0.9);
    if (t > dur) env *= Math.max(0, 1 - (t - dur) / R);
    const v = s * env * n.amp;
    outL[i0 + k] += v * n.l * n.gl; outR[i0 + k] += v * n.r * n.gr;
  }
}

// metal: struck bars, gongs and tines by modal synthesis: a few decaying sine partials at fixed ratios.
//   p.partials [[ratio, gain, decayMultiplier], ...]; p.decay seconds; p.beat Hz of a detuned twin (the gamelan "ombak" shimmer);
//   p.hit a short click on the strike. Gamelan bars (1, 2.76, 5.4), kalimba and mbira tines (1, 6.27, 17.5), gongs...
export function metal(outL, outR, N, i0, n, p, nz) {
  const decay = p.decay ?? 2, len = Math.min(Math.floor(decay * 1.2 * SR), Math.floor(8 * SR));
  const parts = p.partials || [[1, 1, 1], [2.76, 0.4, 0.5], [5.4, 0.15, 0.3]];
  const fade = Math.floor(0.04 * SR), beat = p.beat || 0;
  const ph = parts.map(() => [0, 0]);
  const hit = new Biquad().set('bp', p.hitFc || 3500, 1);
  const A = Math.floor((p.att ?? 0.002) * SR) + 1;
  for (let k = 0; k < len && i0 + k < N; k++) {
    const t = k / SR;
    let f = n.glide > 0 && t < n.glide ? lerp(n.f, n.fEnd, Math.sin(Math.PI / 2 * t / n.glide)) : n.fEnd;
    let s = 0;
    for (let j = 0; j < parts.length; j++) {
      const [r, g, dm] = parts[j];
      const fj = f * r;
      if (fj > 14000) continue;
      const e = Math.exp(-6.9 * t / (decay * dm));
      ph[j][0] += TAU * fj / SR; s += Math.sin(ph[j][0]) * g * e * (beat ? 0.5 : 1);
      if (beat) { ph[j][1] += TAU * (fj + beat * r) / SR; s += Math.sin(ph[j][1]) * g * e * 0.5; }
    }
    if (p.hit) s += hit.process(nz()) * p.hit * Math.exp(-t / 0.012);
    const env = Math.min(1, (k + 1) / A) * Math.min(1, (len - k) / fade);
    const v = s * env * n.amp;
    outL[i0 + k] += v * n.l * n.gl; outR[i0 + k] += v * n.r * n.gr;
  }
}

// reed: a clarinet, accordion or harmonica-like reed voice: a stack of harmonics with their own gains (p.harmonics),
// a low-pass, vibrato, glides and a little breath noise.
export function reed(outL, outR, N, i0, n, p, nz) {
  const A = p.att ?? 0.04, R = p.rel ?? 0.12;
  const dur = n.dur, len = Math.floor((dur + R) * SR);
  const H = p.harmonics || [1, 0.04, 0.5, 0.03, 0.3, 0.02, 0.18];
  const lp = new Biquad(), nb = new Biquad().set('bp', 2500, 1);
  let ph = 0, vph = 0;
  for (let k = 0; k < len && i0 + k < N; k++) {
    const t = k / SR;
    let f = n.glide > 0 && t < n.glide ? lerp(n.f, n.fEnd, Math.sin(Math.PI / 2 * t / n.glide)) : n.fEnd;
    vph += TAU * (p.vibHz || 5.2) / SR;
    const vd = (p.vibCents || 12) * (n.vib ?? 1) * Math.min(1, Math.max(0, (t - (p.vibDelay || 0.25)) / 0.4));
    f *= Math.pow(2, vd * Math.sin(vph) / 1200);
    if ((k & 31) === 0) lp.set('lp', Math.min(f * (p.harm || 8), 9000), 0.7);
    ph += f / SR; if (ph >= 1) ph -= 1;
    let x = 0;
    for (let h = 0; h < H.length; h++) if (f * (h + 1) < 12000) x += H[h] * Math.sin(TAU * ph * (h + 1));
    let s = lp.process(x) + nb.process(nz()) * (p.breath ?? 0.03) * (1 + Math.exp(-t / 0.05));
    let env = t < A ? t / A : 1;
    env = env * env * (3 - 2 * Math.min(1, env));
    if (t > dur) env *= Math.max(0, 1 - (t - dur) / R);
    const v = s * env * n.amp;
    outL[i0 + k] += v * n.l * n.gl; outR[i0 + k] += v * n.r * n.gr;
  }
}

export const WORLD_KINDS = { pluck, bowed, flute, metal, reed };
