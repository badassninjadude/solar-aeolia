// Extra DSP for the v2 engine. dsp.js is shared with v1 and must not change; new pieces go here.
import { SR, saw } from './dsp.js';

export const smooth = (x) => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
export const tri = (ph) => 4 * Math.abs(ph - 0.5) - 1;
// Band-limited pulse wave, pw = duty cycle (0.5 = square). Level is about +-1.
export function pulse(ph, dt, pw) {
  let p2 = ph + pw; if (p2 >= 1) p2 -= 1;
  return saw(ph, dt) - saw(p2, dt);
}

// Stereo ping-pong delay whose time follows the tempo.
//   bt: start time (s) of each beat, dsec: delay length (s) at each of those times.
export function pingPongVar(inp, N, bt, dsec, feedback, lpHz) {
  let maxD = 1;
  for (const d of dsec) maxD = Math.max(maxD, d);
  maxD = Math.ceil(maxD * SR) + 4;
  const bl = new Float32Array(maxD), br = new Float32Array(maxD);
  const outL = new Float32Array(N), outR = new Float32Array(N);
  const k = 1 - Math.exp(-2 * Math.PI * lpHz / SR);
  let lpl = 0, lpr = 0, w = 0, bi = 0;
  const last = bt.length - 2;
  for (let n = 0; n < N; n++) {
    const t = n / SR;
    while (bi < last && t >= bt[bi + 1]) bi++;
    let u = (t - bt[bi]) / (bt[bi + 1] - bt[bi]); u = u < 0 ? 0 : u > 1 ? 1 : u;
    let rp = w - (dsec[bi] + (dsec[bi + 1] - dsec[bi]) * u) * SR;
    if (rp < 0) rp += maxD;
    const i0 = Math.floor(rp), fr = rp - i0, i1 = i0 + 1 === maxD ? 0 : i0 + 1;
    const yl = bl[i0] * (1 - fr) + bl[i1] * fr, yr = br[i0] * (1 - fr) + br[i1] * fr;
    outL[n] = yl; outR[n] = yr;
    lpl += (yl - lpl) * k; lpr += (yr - lpr) * k;
    bl[w] = inp[n] + feedback * lpr;
    br[w] = feedback * lpl;
    if (++w === maxD) w = 0;
  }
  return [outL, outR];
}
