// Formulas: ordered lists of blocks with relative lengths (weights).
// A block may carry overrides for any per-block control (see settings2.js).
export const FORMULAS = {
  classic: {
    name: 'Classic',
    blocks: [
      { type: 'intro', weight: 15 }, { type: 'build', weight: 20 }, { type: 'bloom', weight: 20 },
      { type: 'breakdown', weight: 15 }, { type: 'peak', weight: 20 }, { type: 'outro', weight: 10 },
    ],
  },
  'trance-anthem': {
    name: 'Trance anthem',
    blocks: [
      { type: 'intro', weight: 10 }, { type: 'build', weight: 12 }, { type: 'bloom', weight: 14 },
      { type: 'breakdown', weight: 14 }, { type: 'build', weight: 10, energy: 0.7 }, { type: 'peak', weight: 26 },
      { type: 'outro', weight: 14 },
    ],
  },
  'slow-ambient-arc': {
    name: 'Slow ambient arc',
    blocks: [
      { type: 'intro', weight: 18 }, { type: 'drift', weight: 14 }, { type: 'build', weight: 14, energy: 0.3 },
      { type: 'bloom', weight: 20, energy: 0.35, pulse: 0.3 }, { type: 'interlude', weight: 10 }, { type: 'outro', weight: 24 },
    ],
  },
  'two-peaks': {
    name: 'Two peaks',
    blocks: [
      { type: 'intro', weight: 8 }, { type: 'build', weight: 10 }, { type: 'peak', weight: 16 },
      { type: 'breakdown', weight: 12 }, { type: 'bridge', weight: 8 }, { type: 'build', weight: 8 },
      { type: 'peak', weight: 22, energy: 0.65 }, { type: 'outro', weight: 16 },
    ],
  },
  'verse-chorus': {
    name: 'Verse and chorus',
    blocks: [
      { type: 'intro', weight: 8 }, { type: 'bloom', weight: 16, energy: 0.4 }, { type: 'peak', weight: 16 },
      { type: 'bloom', weight: 14, energy: 0.4 }, { type: 'peak', weight: 16 }, { type: 'bridge', weight: 8 },
      { type: 'peak', weight: 14, energy: 0.65 }, { type: 'outro', weight: 8 },
    ],
  },
  'loopable-background': {
    name: 'Loopable background',
    loop: true,
    blocks: [
      { type: 'drift', weight: 24 }, { type: 'interlude', weight: 18 }, { type: 'bloom', weight: 16, energy: 0.3, pulse: 0.3 },
      { type: 'interlude', weight: 18 }, { type: 'drift', weight: 24 },
    ],
  },
};
export const FORMULA_IDS = Object.keys(FORMULAS);
