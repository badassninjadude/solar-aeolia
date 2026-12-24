export const SR = 44100;

export class Biquad {
  constructor() { this.b0 = 1; this.b1 = 0; this.b2 = 0; this.a1 = 0; this.a2 = 0; this.z1 = 0; this.z2 = 0; }
  set(type, f, q) {
    f = Math.max(10, Math.min(f, SR * 0.45));
    const w = 2 * Math.PI * f / SR, c = Math.cos(w), sn = Math.sin(w), al = sn / (2 * q);
    let b0, b1, b2;
    if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; }
    else if (type === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; }
    else { b0 = al; b1 = 0; b2 = -al; } // bandpass, constant 0 dB peak
    const a0 = 1 + al;
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0;
    this.a1 = -2 * c / a0; this.a2 = (1 - al) / a0;
    return this;
  }
  process(x) {
    const y = this.b0 * x + this.z1;
    this.z1 = this.b1 * x - this.a1 * y + this.z2;
    this.z2 = this.b2 * x - this.a2 * y;
    return y;
  }
}

// Slow random drift. tick() once per control step; moves smoothly toward random targets.
export class Wander {
  constructor(rng, changesPerSec, ticksPerSec) {
    this.rng = rng;
    this.period = Math.max(1, Math.round(ticksPerSec / changesPerSec));
    this.k = Math.min(1, 2.5 / this.period);
    this.cnt = 0; this.v = rng.range(-1, 1); this.t = this.v;
  }
  tick() {
    if (++this.cnt >= this.period) { this.cnt = 0; this.t = this.rng.range(-1, 1); }
    this.v += (this.t - this.v) * this.k;
    return this.v;
  }
}

// Band-limited saw (polyBLEP). ph in [0,1), dt = frequency / sample rate.
export function saw(ph, dt) {
  let v = 2 * ph - 1;
  if (ph < dt) { const t = ph / dt; v -= t + t - t * t - 1; }
  else if (ph > 1 - dt) { const t = (ph - 1) / dt; v -= t * t + t + t + 1; }
  return v;
}

export function pan(p) { // equal power, p in -1..1
  const a = (p + 1) * Math.PI / 4;
  return [Math.cos(a), Math.sin(a)];
}

// Stereo ping-pong delay. Input mono. Returns [L, R].
export function pingPong(inp, N, delaySamples, feedback, lpHz) {
  const D = Math.max(1, Math.round(delaySamples));
  const bl = new Float32Array(D), br = new Float32Array(D);
  const outL = new Float32Array(N), outR = new Float32Array(N);
  const k = 1 - Math.exp(-2 * Math.PI * lpHz / SR);
  let lpl = 0, lpr = 0, idx = 0;
  for (let n = 0; n < N; n++) {
    const yl = bl[idx], yr = br[idx];
    outL[n] = yl; outR[n] = yr;
    lpl += (yl - lpl) * k; lpr += (yr - lpr) * k;
    bl[idx] = inp[n] + feedback * lpr;
    br[idx] = feedback * lpl;
    if (++idx === D) idx = 0;
  }
  return [outL, outR];
}

// Freeverb-style reverb with longer lines. Input mono. Returns [L, R] (wet only).
export function reverb(inp, N, { feedback, damp, preDelaySec = 0.025 }) {
  const CT = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617];
  const AT = [556, 441, 341, 225];
  const SCALE = 1.5;
  const build = (spread) => ({
    combs: CT.map((t) => ({ buf: new Float32Array(Math.round((t + spread) * SCALE)), i: 0, lp: 0 })),
    aps: AT.map((t) => ({ buf: new Float32Array(Math.round((t + spread) * SCALE)), i: 0 })),
  });
  const run = (bank, spreadOffset) => {
    const out = new Float32Array(N);
    const pd = Math.round(preDelaySec * SR) + spreadOffset;
    for (let n = 0; n < N; n++) {
      const x = (n >= pd ? inp[n - pd] : 0) * 0.1;
      let sum = 0;
      for (let c = 0; c < 8; c++) {
        const cb = bank.combs[c];
        const y = cb.buf[cb.i];
        cb.lp = y * (1 - damp) + cb.lp * damp;
        cb.buf[cb.i] = x + cb.lp * feedback;
        if (++cb.i === cb.buf.length) cb.i = 0;
        sum += y;
      }
      for (let a = 0; a < 4; a++) {
        const ap = bank.aps[a];
        const b = ap.buf[ap.i];
        const o = -sum + b;
        ap.buf[ap.i] = sum + b * 0.5;
        if (++ap.i === ap.buf.length) ap.i = 0;
        sum = o;
      }
      out[n] = sum;
    }
    return out;
  };
  return [run(build(0), 0), run(build(23), 17)];
}
