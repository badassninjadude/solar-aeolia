// {seed, settings} -> stereo samples. Pure code: same input, same output.
import { SR, pingPong, reverb } from './dsp.js';
import { resolveSettings, LAYERS } from './settings.js';
import { compose } from './compose.js';
import { encodeWav } from './wav.js';
import { renderHarp, renderPad, renderArp, renderLead, renderBass, renderPerc, renderBinaural } from './synth.js';

export { resolveSettings, LAYERS, SR };
export const ENGINE_VERSION = 1;

const RENDERERS = { harp: renderHarp, pad: renderPad, arp: renderArp, lead: renderLead, bass: renderBass, perc: renderPerc, binaural: renderBinaural };
// Loudness balance of each synth, found by measuring RMS so the Mix sliders start from a sensible blend.
const CAL = { harp: 0.19, pad: 1, arp: 3.8, lead: 1.7, bass: 1.3, perc: 1, binaural: 1 };
const TARGET_PEAK = 0.891; // -1 dBFS

export function renderSong(job, { onProgress } = {}) {
  const seed = job.seed;
  const s = resolveSettings(seed, job.settings);
  const plan = compose(seed, s);
  const tailSec = plan.tailSec;
  const N = Math.round(s.length * SR); // exactly the requested length
  const ctx = { N, seed, s, plan };
  const stats = {};

  // Kick pump: how far each sample is ducked (0..1) before per-stem and pulse scaling.
  const dip = new Float32Array(N);
  for (const k of plan.events.kick) {
    const i0 = Math.floor(k.t * SR), len = Math.floor(0.38 * SR);
    for (let j = 0; j < len && i0 + j < N; j++) {
      const x = 1 - j / len, d = x * x * k.vel;
      if (d > dip[i0 + j]) dip[i0 + j] = d;
    }
  }
  const duckDepth = 0.15 + 0.6 * s.pulse;

  const dryL = new Float32Array(N), dryR = new Float32Array(N);
  const revIn = new Float32Array(N), dlyIn = new Float32Array(N);
  const spb = SR * plan.beatSec;

  const active = LAYERS.filter((l) => !s.mix[l].mute && s.mix[l].level > 0 && (l !== 'binaural' || s.binaural > 0));
  active.forEach((layer, li) => {
    onProgress?.({ stage: layer, fraction: li / (active.length + 2) });
    const stems = RENDERERS[layer](ctx);
    const curve = plan.gains[layer];
    const level = s.mix[layer].level * CAL[layer];
    let sq = 0, peak = 0;
    for (const st of stems) {
      const R = st.R || st.L;
      const duckAmt = duckDepth * st.duck, lv = level * (st.cal || 1);
      for (let b = 0; ; b++) {
        const i0 = Math.floor(b * spb);
        if (i0 >= N) break;
        const i1 = Math.min(N, Math.floor((b + 1) * spb));
        const g0 = curve[Math.min(b, curve.length - 1)], g1 = curve[Math.min(b + 1, curve.length - 1)];
        const slope = (g1 - g0) / Math.max(1, i1 - i0);
        for (let i = i0; i < i1; i++) {
          const g = lv * (g0 + slope * (i - i0)) * (duckAmt ? 1 - duckAmt * dip[i] : 1);
          const l = st.L[i] * g, r = R[i] * g;
          dryL[i] += l; dryR[i] += r;
          const m = (l + r) * 0.5;
          revIn[i] += m * st.rev; dlyIn[i] += m * st.dly;
          sq += l * l; const a = Math.abs(l); if (a > peak) peak = a;
        }
      }
    }
    stats[layer] = { rms: Math.sqrt(sq / N), peak };
  });

  onProgress?.({ stage: 'delay', fraction: active.length / (active.length + 2) });
  const delayGain = s.delay * 1.2;
  const [dlL, dlR] = pingPong(dlyIn, N, plan.beatSec * plan.character.delayBeats * SR, 0.5, 3500);
  for (let i = 0; i < N; i++) revIn[i] += 0.4 * delayGain * 0.5 * (dlL[i] + dlR[i]);

  onProgress?.({ stage: 'reverb', fraction: (active.length + 1) / (active.length + 2) });
  const [rvL, rvR] = reverb(revIn, N, { feedback: 0.9 + 0.07 * s.reverb, damp: 0.2 + 0.4 * (1 - s.brightness) });
  const wet = 0.25 + 1.0 * s.reverb;
  for (let i = 0; i < N; i++) {
    dryL[i] += rvL[i] * wet + dlL[i] * delayGain;
    dryR[i] += rvR[i] * wet + dlR[i] * delayGain;
  }

  // Master: DC/rumble filter, soft saturation, normalize, fades.
  const L = dryL, R = dryR;
  for (const ch of [L, R]) {
    let x1 = 0, y1 = 0;
    for (let i = 0; i < N; i++) { const x = ch[i]; const y = x - x1 + 0.9965 * y1; x1 = x; y1 = y; ch[i] = y; }
  }
  let pk = 1e-9;
  for (let i = 0; i < N; i++) { const a = Math.max(Math.abs(L[i]), Math.abs(R[i])); if (a > pk) pk = a; }
  const drive = 1.4, norm = 1 / Math.tanh(drive);
  const fadeIn = Math.floor(0.03 * SR);
  const tailStart = Math.floor((plan.totalSec + tailSec * 0.5) * SR), tailLen = N - tailStart;
  let pk2 = 1e-9;
  for (let i = 0; i < N; i++) {
    let f = i < fadeIn ? i / fadeIn : 1;
    if (i > tailStart) f *= 0.5 + 0.5 * Math.cos(Math.PI * (i - tailStart) / tailLen);
    L[i] = Math.tanh(L[i] / pk * drive) * norm * f;
    R[i] = Math.tanh(R[i] / pk * drive) * norm * f;
    const a = Math.max(Math.abs(L[i]), Math.abs(R[i])); if (a > pk2) pk2 = a;
  }
  const k = TARGET_PEAK / pk2;
  for (let i = 0; i < N; i++) { L[i] *= k; R[i] *= k; }

  onProgress?.({ stage: 'done', fraction: 1 });
  return {
    left: L, right: R, sampleRate: SR, seed, settings: s, stats,
    info: {
      bpm: plan.bpm, bars: plan.bars, songSeconds: plan.totalSec, totalSeconds: N / SR,
      sections: plan.sections.map((x) => ({ name: x.name, startBar: x.startBar, bars: x.bars })),
    },
  };
}

export function renderToWav(job, opts) {
  const r = renderSong(job, opts);
  const wav = encodeWav(r.left, r.right, r.sampleRate);
  const json = { engine: ENGINE_VERSION, seed: r.seed, settings: r.settings };
  return { wav, json, info: r.info, stats: r.stats };
}
