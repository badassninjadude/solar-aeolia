export const KEY_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLATS = { Db: 1, Eb: 3, Gb: 6, Ab: 8, Bb: 10 };

export function keyToPc(k) {
  if (typeof k === 'number') return ((k % 12) + 12) % 12;
  const i = KEY_NAMES.indexOf(k);
  if (i >= 0) return i;
  if (k in FLATS) return FLATS[k];
  return null;
}

// melody: notes the tune may use. harmony: 7-note parent used to build chords.
export const SCALES = {
  minor:      { melody: [0, 2, 3, 5, 7, 8, 10], harmony: [0, 2, 3, 5, 7, 8, 10] },
  dorian:     { melody: [0, 2, 3, 5, 7, 9, 10], harmony: [0, 2, 3, 5, 7, 9, 10] },
  lydian:     { melody: [0, 2, 4, 6, 7, 9, 11], harmony: [0, 2, 4, 6, 7, 9, 11] },
  major:      { melody: [0, 2, 4, 5, 7, 9, 11], harmony: [0, 2, 4, 5, 7, 9, 11] },
  pentatonic: { melody: [0, 3, 5, 7, 10],       harmony: [0, 2, 3, 5, 7, 8, 10] },
};
export const SCALE_NAMES = Object.keys(SCALES);

export const PROGRESSIONS_MINOR = [[0, 5, 2, 6], [0, 3, 5, 4], [0, 2, 5, 6], [0, 5, 3, 4], [0, 6, 5, 3], [0, 3, 6, 2]];
export const PROGRESSIONS_MAJOR = [[0, 4, 5, 3], [0, 5, 3, 4], [0, 3, 4, 5], [0, 2, 5, 3], [0, 4, 3, 5]];

export const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

export function degToSemis(arr, deg) {
  const n = arr.length;
  const o = Math.floor(deg / n);
  return arr[((deg % n) + n) % n] + 12 * o;
}

export function chordFor(scale, deg) {
  const h = SCALES[scale].harmony;
  const root = degToSemis(h, deg);
  const iv = [0, 2, 4, 6].map((k) => degToSemis(h, deg + k) - root);
  return { deg, rootPc: ((root % 12) + 12) % 12, intervals: iv };
}
