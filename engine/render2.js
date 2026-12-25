// v2 renderer: {seed, settings} -> stereo samples, with blocks, per-block controls and styles.
import { SR, reverb } from './dsp.js';
import { pingPongVar } from './dsp2.js';
import { LAYERS } from './settings.js';
import { compose2 } from './plan2.js';
import { renderHarp, renderPad, renderArp, renderLead, renderBass, renderPerc, renderBinaural } from './voices.js';

const RENDERERS = { harp: renderHarp, pad: renderPad, arp: renderArp, lead: renderLead, bass: renderBass, perc: renderPerc, binaural: renderBinaural };
// Loudness balance of each layer (same table as v1; styles trim further with their own `cal`).
const CAL = { harp: 0.19, pad: 1, arp: 3.8, lead: 1.7, bass: 1.3, perc: 1, binaural: 1 };
const TARGET_PEAK = 0.891; // -1 dBFS
const POST = 8; // seconds rendered after a loop's end, folded back onto its start

// Per-sample version of a per-beat curve (linear between beats; first segment from sample 0, last to N).
function perSample(curve, bt, N, out = new Float32Array(N)) {
  const nb = bt.length - 1;
  for (let b = 0; b < nb; b++) {
    const i0 = b === 0 ? 0 : Math.floor(bt[b] * SR);
    const i1 = b === nb - 1 ? N : Math.min(N, Math.floor(bt[b + 1] * SR));
    if (i0 >= N) break;
    const g0 = curve[b], g1 = curve[Math.min(b + 1, curve.length - 1)];
    const slope = (g1 - g0) / Math.max(1, i1 - i0);
    for (let i = i0; i < i1; i++) out[i] = g0 + slope * (i - i0);
  }
  return out;
}

export function renderSong2(job, s, { onProgress } = {}) {
  const seed = job.seed;
  const plan = compose2(seed, s);
  const Nm = Math.round(s.length * SR); // exactly the requested length
  const loop = plan.loop;
  const preS = Math.round(plan.offset * SR);
  const N = loop ? preS + Nm + POST * SR : Nm;
  const ctx = { N, seed, s, plan, ctl: plan.ctl };
  const stats = {};
  const bt = plan.beatTime;

  const dip = new Float32Array(N);
  for (const k of plan.events.kick) {
    const i0 = Math.floor(k.t * SR), len = Math.floor(0.38 * SR);
    for (let j = 0; j < len && i0 + j < N; j++) {
      const x = 1 - j / len, d = x * x * k.vel;
      if (d > dip[i0 + j]) dip[i0 + j] = d;
    }
  }
  const duckC = perSample(plan.curves.duck, bt, N);
  const revS = perSample(plan.curves.reverb, bt, N);
  const dlyS = perSample(plan.curves.delay, bt, N);
  for (let i = 0; i < N; i++) { revS[i] = 0.25 + 1.0 * revS[i]; dlyS[i] = 1.2 * dlyS[i]; }

  const dryL = new Float32Array(N), dryR = new Float32Array(N);
  const revIn = new Float32Array(N), dlyIn = new Float32Array(N);
  const active = LAYERS.filter((l) => !s.mix[l].mute && s.mix[l].level > 0 && (l !== 'binaural' || s.binaural > 0));
  active.forEach((layer, li) => {
    onProgress?.({ stage: layer, fraction: li / (active.length + 2) });
    const stems = RENDERERS[layer](ctx);
    const gain = perSample(plan.gains[layer], bt, N);
    const level = CAL[layer]; // mix level is already inside the gain curve
    let sq = 0, peak = 0;
    for (const st of stems) {
      const R = st.R || st.L;
      const lv = level * (st.cal || 1);
      for (let i = 0; i < N; i++) {
        const g = lv * gain[i] * (st.duck ? 1 - duckC[i] * st.duck * dip[i] : 1);
        const l = st.L[i] * g, r = R[i] * g;
        dryL[i] += l; dryR[i] += r;
        const m = (l + r) * 0.5;
        revIn[i] += m * st.rev; dlyIn[i] += m * st.dly;
        sq += l * l; const a = Math.abs(l); if (a > peak) peak = a;
      }
    }
    stats[layer] = { rms: Math.sqrt(sq / Nm), peak };
  });

  onProgress?.({ stage: 'delay', fraction: active.length / (active.length + 2) });
  for (let i = 0; i < N; i++) { dlyIn[i] *= dlyS[i]; revIn[i] *= revS[i]; }
  const [dlL, dlR] = pingPongVar(dlyIn, N, bt, plan.delaySec, 0.5, 3500);
  for (let i = 0; i < N; i++) revIn[i] += 0.2 * revS[i] * (dlL[i] + dlR[i]);
  let mr = 0, mb = 0;
  for (let k = 0; k <= plan.totalBeats; k++) { mr += plan.curves.reverb[k]; mb += plan.curves.brightness[k]; }
  mr /= plan.totalBeats + 1; mb /= plan.totalBeats + 1;

  onProgress?.({ stage: 'reverb', fraction: (active.length + 1) / (active.length + 2) });
  const [rvL, rvR] = reverb(revIn, N, { feedback: 0.9 + 0.07 * mr, damp: 0.2 + 0.4 * (1 - mb) });
  for (let i = 0; i < N; i++) { dryL[i] += rvL[i] + dlL[i]; dryR[i] += rvR[i] + dlR[i]; }

  // Loop: fold the lead-in and tail circularly onto the loop so the end flows into the start.
  let L = dryL, R = dryR;
  if (loop) {
    L = new Float32Array(Nm); R = new Float32Array(Nm);
    for (let i = 0; i < N; i++) {
      const j = (((i - preS) % Nm) + Nm) % Nm;
      L[j] += dryL[i]; R[j] += dryR[i];
    }
  }
  const n = L.length;
  for (const ch of [L, R]) {
    let x1 = 0, y1 = 0;
    for (let i = 0; i < n; i++) { const x = ch[i]; const y = x - x1 + 0.9965 * y1; x1 = x; y1 = y; ch[i] = y; }
  }
  let pk = 1e-9;
  for (let i = 0; i < n; i++) { const a = Math.max(Math.abs(L[i]), Math.abs(R[i])); if (a > pk) pk = a; }
  // Cultural presets are levelled by loudness (RMS) rather than by their loudest hit, so the eight
  // presets sit at a similar volume. Other songs keep the original peak-based level.
  if (s.preset && s.preset !== 'none') {
    let sq = 0; for (let i = 0; i < n; i++) sq += L[i] * L[i] + R[i] * R[i];
    pk = 6 * Math.sqrt(sq / (2 * n)) || pk;
  }
  const drive = 1.4, norm = 1 / Math.tanh(drive);
  const fadeIn = loop ? 0 : Math.floor(0.03 * SR);
  const tailStart = loop ? n : Math.floor((plan.totalSec + plan.tailSec * 0.5) * SR), tailLen = n - tailStart;
  let pk2 = 1e-9;
  for (let i = 0; i < n; i++) {
    let f = i < fadeIn ? i / fadeIn : 1;
    if (i > tailStart) f *= 0.5 + 0.5 * Math.cos(Math.PI * (i - tailStart) / tailLen);
    L[i] = Math.tanh(L[i] / pk * drive) * norm * f;
    R[i] = Math.tanh(R[i] / pk * drive) * norm * f;
    const a = Math.max(Math.abs(L[i]), Math.abs(R[i])); if (a > pk2) pk2 = a;
  }
  const k = TARGET_PEAK / pk2;
  for (let i = 0; i < n; i++) { L[i] *= k; R[i] *= k; }

  onProgress?.({ stage: 'done', fraction: 1 });
  return {
    left: L, right: R, sampleRate: SR, seed, settings: s, stats,
    info: {
      bpm: plan.bpm, bars: plan.bars, songSeconds: plan.totalSec, totalSeconds: n / SR, loop,
      blocks: plan.blocks,
      sections: plan.blocks.map((x) => ({ name: x.type, startBar: x.startBar, bars: x.bars })),
    },
  };
}
