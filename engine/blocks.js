// The block library. A block type is a recipe: which layers play, what the beat does,
// how each layer's level moves across the block, and which chords it uses.
//   beat:  none | build (kick enters halfway, clap a quarter in) | full | light (half the kicks, no clap) | hats (hats only)
//   arp:   false | open (opens up across the block) | full | soft
//   lead:  null | {fac: how much the motif is varied, vel, blocks: only these 2-bar chunks, dbl: octave double, rest: may skip chunk 2}
//   prog:  base | alt (second half-phrase uses the alternate chord) | rot (rotated, a contrast)
//   gains: per layer, a number, [start, end], or 'exit' (leave one by one, as the outro does)
export const BLOCK_TYPES = ['intro', 'build', 'bloom', 'breakdown', 'peak', 'bridge', 'interlude', 'drift', 'outro'];

export const BLOCKS = {
  intro: {
    beat: 'none', bass: false, arp: false, lead: null, prog: 'base', riser: true, shimmerEvery: 0,
    gains: { harp: [0.7, 1], pad: [0.4, 0.9], arp: 0, lead: 0, bass: 0, perc: 1 },
  },
  build: {
    beat: 'build', bass: true, arp: 'open', lead: null, prog: 'base', shimmerEvery: 4, fill: true,
    gains: { harp: [0.8, 0.6], pad: [0.9, 1], arp: [0.5, 1], lead: 0, bass: [0.7, 1], perc: 1 },
  },
  bloom: {
    beat: 'full', bass: true, arp: 'full', lead: { fac: 0.6, vel: 0.9, rest: true }, prog: 'alt', shimmerFirst: true, shimmerEvery: 4,
    gains: { harp: 0.6, pad: 1, arp: 1, lead: 1, bass: 1, perc: 1 },
  },
  breakdown: {
    beat: 'none', bass: false, arp: 'soft', lead: { fac: 0.4, vel: 0.55, blocks: [0, 2] }, prog: 'rot', riser: true, shimmerEvery: 4, fill: true,
    gains: { harp: [0.9, 1], pad: 1, arp: 0.45, lead: 0.8, bass: 0, perc: 1 },
  },
  peak: {
    beat: 'full', bass: true, bassRun: true, arp: 'full', lead: { fac: 1, vel: 1, dbl: true }, prog: 'alt', shimmerFirst: true, shimmerEvery: 4, intense: true,
    gains: { harp: 0.7, pad: 1, arp: 1, lead: 1, bass: 1, perc: 1 },
  },
  bridge: {
    beat: 'light', bass: true, arp: 'soft', lead: { fac: 0.8, vel: 0.8 }, motifAuto: 'C', prog: 'rot', shimmerEvery: 4, fill: true,
    gains: { harp: 0.8, pad: 1, arp: 0.7, lead: 0.9, bass: 0.7, perc: 0.8 },
  },
  interlude: {
    beat: 'hats', bass: false, arp: 'soft', lead: { fac: 0.3, vel: 0.6, blocks: [1, 3] }, prog: 'base', shimmerEvery: 4,
    gains: { harp: 0.9, pad: 1, arp: 0.55, lead: 0.6, bass: 0, perc: 0.8 },
  },
  drift: {
    beat: 'none', bass: false, arp: false, lead: null, prog: 'base', shimmerEvery: 8,
    gains: { harp: 1, pad: 0.9, arp: 0, lead: 0, bass: 0, perc: 1 },
  },
  outro: {
    beat: 'full', bass: true, arp: 'full', lead: { fac: 0.3, vel: 0.7, rest: true }, prog: 'base', shimmerEvery: 4,
    gains: { harp: 'exit', pad: 'exit', arp: 'exit', lead: 'exit', bass: 'exit', perc: 'exit' },
  },
};

const EXIT_ORDER = ['perc', 'bass', 'lead', 'arp', 'pad', 'harp'];
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

// Level (0..1) of a layer at position frac (0..1) through a block of this type.
export function arrangement(type, layer, frac) {
  const v = BLOCKS[type].gains[layer];
  if (v === 'exit') {
    const end = 0.25 + EXIT_ORDER.indexOf(layer) * 0.15;
    return 1 - clamp((frac - (end - 0.15)) / 0.15, 0, 1);
  }
  return Array.isArray(v) ? v[0] + (v[1] - v[0]) * frac : v;
}
