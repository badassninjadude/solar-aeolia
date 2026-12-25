// v2 theory: the long scale list, tunings, meters, chord movements and voicings.
// theory.js is untouched on purpose: its five scales (SCALE_NAMES) are what the seed's "auto" pick
// draws from, so old seeds keep their scale. Everything here is only reached by asking for it.
// Pitches are MIDI numbers in semitones; a quarter tone is a step of .5.
import { SCALES, degToSemis } from './theory.js';

const minorP = [0, 2, 3, 5, 7, 8, 10], majorP = [0, 2, 4, 5, 7, 9, 11], dorianP = [0, 2, 3, 5, 7, 9, 10];
const phrygP = [0, 1, 3, 5, 7, 8, 10], mixoP = [0, 2, 4, 5, 7, 9, 10];
const same = (a) => ({ melody: a, harmony: a });

export const SCALE_GROUPS = [
  'Modes', 'Minor family', 'Pentatonic and blues', 'Eastern European and exotic', 'Symmetric',
  'Japanese', 'Chinese', 'Arabic maqam (approximate)', 'Persian dastgah (approximate)', 'Indian raga (approximate)',
  'Javanese gamelan (own tuning)', 'Spanish and Jewish (flamenco, klezmer)', 'Nordic', 'Korean', 'West African',
];
// Cents offsets from equal temperament for scales that have their own tuning, written as {semitone: cents above the key note}.
const cents = (map) => Array.from({ length: 12 }, (_, pc) => (map[pc] !== undefined ? map[pc] - 100 * pc : 0));

// melody: notes the tune may use. harmony: a 7-note parent that chords are stacked from (thirds).
// major: true picks the brighter chord movements when chords is "auto".
const X = (group, label, desc, melody, harmony, extra = {}) => ({ group, label, desc, melody, harmony: harmony || melody, ...extra });

export const SCALES2 = {
  // ---- the five original scales (same arrays as theory.js) ----
  major:      X('Modes', 'Major (Ionian)', 'The bright, settled, "happy" scale. Steady and open.', SCALES.major.melody, SCALES.major.harmony, { major: true }),
  dorian:     X('Modes', 'Dorian', 'Minor with a lifted sixth: sad but hopeful, a little folky. Common in Celtic tunes.', SCALES.dorian.melody, SCALES.dorian.harmony),
  minor:      X('Modes', 'Minor (Aeolian)', 'The natural minor scale: dark, wistful, the usual ambient choice.', SCALES.minor.melody, SCALES.minor.harmony),
  lydian:     X('Modes', 'Lydian', 'Major with a raised fourth: floating, dreamy, bright without being square.', SCALES.lydian.melody, SCALES.lydian.harmony, { major: true }),
  pentatonic: X('Pentatonic and blues', 'Minor pentatonic', 'Five notes, no half steps: open and safe, hard to make clash. The original "pentatonic" of this program.', SCALES.pentatonic.melody, SCALES.pentatonic.harmony),
  // ---- more modes ----
  phrygian:   X('Modes', 'Phrygian', 'Minor with a lowered second: dark, tense, Spanish or Middle Eastern colour.', phrygP, phrygP),
  mixolydian: X('Modes', 'Mixolydian', 'Major with a lowered seventh: relaxed, folk and rock feel. Used in Celtic and bluegrass tunes.', mixoP, mixoP, { major: true }),
  locrian:    X('Modes', 'Locrian', 'Minor with lowered second and fifth: unstable and eerie. Rarely settles.', [0, 1, 3, 5, 6, 8, 10], [0, 1, 3, 5, 6, 8, 10]),
  // ---- minor family ----
  'harmonic-minor': X('Minor family', 'Harmonic minor', 'Minor with a raised seventh: a strong pull to the tonic and a gap (augmented second) that sounds classical or Middle Eastern.', [0, 2, 3, 5, 7, 8, 11], [0, 2, 3, 5, 7, 8, 11]),
  'melodic-minor':  X('Minor family', 'Melodic minor (rising)', 'Minor with raised sixth and seventh: smooth, jazzy, a little mysterious.', [0, 2, 3, 5, 7, 9, 11], [0, 2, 3, 5, 7, 9, 11]),
  'neapolitan-minor': X('Minor family', 'Neapolitan minor', 'Minor with a lowered second and raised seventh: dramatic and dark.', [0, 1, 3, 5, 7, 8, 11], [0, 1, 3, 5, 7, 8, 11]),
  'harmonic-major': X('Minor family', 'Harmonic major', 'Major with a lowered sixth: bright with a sudden shadow.', [0, 2, 4, 5, 7, 8, 11], [0, 2, 4, 5, 7, 8, 11], { major: true }),
  // ---- pentatonic and blues ----
  'major-pentatonic': X('Pentatonic and blues', 'Major pentatonic', 'Five bright notes with no half steps: sunny, simple, country and folk.', [0, 2, 4, 7, 9], majorP, { major: true }),
  blues:        X('Pentatonic and blues', 'Blues (minor)', 'Minor pentatonic plus the "blue note" (flat fifth): gritty and soulful.', [0, 3, 5, 6, 7, 10], dorianP),
  'major-blues': X('Pentatonic and blues', 'Major blues', 'Major pentatonic plus a minor third: the sweet-and-sour bluegrass and country sound.', [0, 2, 3, 4, 7, 9], mixoP, { major: true }),
  'suspended-pentatonic': X('Pentatonic and blues', 'Suspended pentatonic (Egyptian)', 'Five notes with neither a major nor a minor third: open, floating, unresolved.', [0, 2, 5, 7, 10], dorianP),
  // ---- Eastern European and exotic ----
  'phrygian-dominant': X('Eastern European and exotic', 'Phrygian dominant', 'Phrygian with a major third: the "snake charmer", klezmer (freygish) and flamenco scale. Dramatic.', [0, 1, 4, 5, 7, 8, 10], [0, 1, 4, 5, 7, 8, 10]),
  'double-harmonic':   X('Eastern European and exotic', 'Double harmonic (Byzantine)', 'Two augmented-second gaps: very Middle Eastern and Balkan. Also the Indian raga Bhairav.', [0, 1, 4, 5, 7, 8, 11], [0, 1, 4, 5, 7, 8, 11]),
  'hungarian-minor':   X('Eastern European and exotic', 'Hungarian minor', 'Harmonic minor with a raised fourth: dark and gypsy-like.', [0, 2, 3, 6, 7, 8, 11], [0, 2, 3, 6, 7, 8, 11]),
  'hungarian-major':   X('Eastern European and exotic', 'Hungarian major', 'A major-ish scale with a minor third and raised fourth: odd and lively.', [0, 3, 4, 6, 7, 9, 10], [0, 3, 4, 6, 7, 9, 10], { major: true }),
  'ukrainian-dorian':  X('Eastern European and exotic', 'Ukrainian dorian', 'Dorian with a raised fourth: klezmer and Balkan folk colour.', [0, 2, 3, 6, 7, 9, 10], [0, 2, 3, 6, 7, 9, 10]),
  persian:      X('Eastern European and exotic', 'Persian (Western name)', 'Phrygian-like with a major third and raised seventh. A Western name for a Middle Eastern sound; not a dastgah.', [0, 1, 4, 5, 6, 8, 11], [0, 1, 4, 5, 6, 8, 11]),
  'lydian-dominant': X('Eastern European and exotic', 'Lydian dominant', 'Lydian with a lowered seventh: bright, playful, slightly jazzy.', [0, 2, 4, 6, 7, 9, 10], [0, 2, 4, 6, 7, 9, 10], { major: true }),
  // ---- symmetric ----
  'whole-tone': X('Symmetric', 'Whole tone', 'Six notes all a whole step apart: no home note, dreamy and weightless.', [0, 2, 4, 6, 8, 10], [0, 2, 4, 6, 8, 9, 11]),
  diminished:   X('Symmetric', 'Diminished (whole-half)', 'Eight notes alternating whole and half steps: tense, filmic, unsettled.', [0, 2, 3, 5, 6, 8, 9, 11], [0, 2, 3, 5, 6, 8, 9]),
  prometheus:   X('Symmetric', 'Prometheus', 'Six notes, mystic-chord sound (Scriabin): floating and bright.', [0, 2, 4, 6, 9, 10], [0, 2, 4, 6, 7, 9, 10], { major: true }),
  // ---- Japanese ----
  hirajoshi: X('Japanese', 'Hirajoshi', 'A koto tuning: a dark, spare five-note scale with a plaintive feel. The classic "Japanese" sound.', [0, 2, 3, 7, 8], minorP),
  'in-sen':  X('Japanese', 'In sen', 'Five notes with a lowered second and lowered seventh: sombre, used for shakuhachi and koto.', [0, 1, 5, 7, 10], phrygP),
  iwato:     X('Japanese', 'Iwato', 'Five notes with lowered second and a tritone: tense and dark. A mode of hirajoshi.', [0, 1, 5, 6, 10], [0, 1, 3, 5, 6, 8, 10]),
  yo:        X('Japanese', 'Yo', 'Five notes without half steps: bright, open, folk-song feel (the counterpart of the "in" scale).', [0, 2, 5, 7, 9], dorianP),
  'miyako-bushi': X('Japanese', 'Miyako-bushi (In)', 'The classic "in" scale of koto and shamisen: lowered second and sixth, wistful.', [0, 1, 5, 7, 8], phrygP),
  kumoi:     X('Japanese', 'Kumoi', 'A koto tuning, minor-sounding with a major sixth: gentle and melancholy.', [0, 2, 3, 7, 9], dorianP),
  ryukyu:    X('Japanese', 'Ryukyu (Okinawan)', 'Five notes with a major third and a major seventh: sunny but unusual. Okinawan folk music.', [0, 4, 5, 7, 11], majorP, { major: true }),
  // ---- Chinese (the five pentatonic positions, named by the tonic note) ----
  'chinese-gong': X('Chinese', 'Gong mode', 'The major pentatonic: bright, stable, the "default" Chinese pentatonic sound.', [0, 2, 4, 7, 9], majorP, { major: true }),
  'chinese-shang': X('Chinese', 'Shang mode', 'Pentatonic starting on the second step: open, a little sad, no third.', [0, 2, 5, 7, 10], dorianP),
  'chinese-jue':  X('Chinese', 'Jue mode', 'Pentatonic starting on the third step: darker, with a minor third and minor sixth.', [0, 3, 5, 8, 10], minorP),
  'chinese-zhi':  X('Chinese', 'Zhi mode', 'Pentatonic starting on the fifth step: clear and lively, no third.', [0, 2, 5, 7, 9], majorP),
  'chinese-yu':   X('Chinese', 'Yu mode', 'The minor pentatonic: soft, melancholy, often used for lyrical solo pieces.', [0, 3, 5, 7, 10], minorP),
  // ---- Arabic maqam (12-TET with quarter tones; real intonation varies by region and player) ----
  rast:    X('Arabic maqam (approximate)', 'Maqam Rast', 'The "home" maqam: like major but with a neutral (quarter-flat) third and seventh. Warm, noble.', [0, 2, 3.5, 5, 7, 9, 10.5], [0, 2, 3.5, 5, 7, 9, 10.5]),
  bayati:  X('Arabic maqam (approximate)', 'Maqam Bayati', 'Quarter-flat second and minor third: tender, vocal, the most common maqam.', [0, 1.5, 3, 5, 7, 8, 10], [0, 1.5, 3, 5, 7, 8, 10]),
  saba:    X('Arabic maqam (approximate)', 'Maqam Saba', 'Quarter-flat second, a lowered fourth: sad, aching, heavy with longing.', [0, 1.5, 3, 4, 6, 8, 10], [0, 1.5, 3, 4, 6, 8, 10]),
  hijaz:   X('Arabic maqam (approximate)', 'Maqam Hijaz', 'A half step then an augmented second: the classic "desert" or Middle Eastern sound.', [0, 1, 4, 5, 7, 8, 10], [0, 1, 4, 5, 7, 8, 10]),
  nahawand: X('Arabic maqam (approximate)', 'Maqam Nahawand', 'Close to harmonic minor: familiar and emotional.', [0, 2, 3, 5, 7, 8, 11], [0, 2, 3, 5, 7, 8, 11]),
  // ---- Persian dastgah (approximate) ----
  shur:     X('Persian dastgah (approximate)', 'Dastgah Shur', 'The basic Persian mode: a quarter-flat second and a minor third. Tender, inward, song-like.', [0, 1.5, 3, 5, 7, 8, 10], [0, 1.5, 3, 5, 7, 8, 10]),
  homayun:  X('Persian dastgah (approximate)', 'Dastgah Homayun', 'Quarter-flat second and a major third: grave and ornate. Related to Shur.', [0, 1.5, 4, 5, 7, 8, 10], [0, 1.5, 4, 5, 7, 8, 10]),
  chahargah: X('Persian dastgah (approximate)', 'Dastgah Chahargah', 'Two augmented-second gaps: bold, heroic and exotic. Like the double harmonic scale.', [0, 1, 4, 5, 7, 8, 11], [0, 1, 4, 5, 7, 8, 11]),
  // ---- Indian raga (12-TET thaat-style scales, no gliding tones) ----
  'raga-bhairav': X('Indian raga (approximate)', 'Raga Bhairav', 'Lowered second and sixth with major third: solemn morning raga. Same notes as the double harmonic scale.', [0, 1, 4, 5, 7, 8, 11], [0, 1, 4, 5, 7, 8, 11]),
  'raga-todi':    X('Indian raga (approximate)', 'Raga Todi', 'Lowered second, third and sixth with a raised fourth: intense, heavy, a late-morning raga.', [0, 1, 3, 6, 7, 8, 11], [0, 1, 3, 6, 7, 8, 11]),
  'raga-purvi':   X('Indian raga (approximate)', 'Raga Purvi', 'Lowered second and sixth with a major third and raised fourth: quiet, serious, evening mood.', [0, 1, 4, 6, 7, 8, 11], [0, 1, 4, 6, 7, 8, 11]),
  'raga-malkauns': X('Indian raga (approximate)', 'Raga Malkauns', 'Five notes (minor pentatonic with a lowered sixth): deep, meditative, a late-night raga.', [0, 3, 5, 8, 10], minorP),
  'raga-kafi':    X('Indian raga (approximate)', 'Raga Kafi', 'The same notes as Dorian: soft, romantic and a little sad.', dorianP, dorianP),
  'raga-yaman':   X('Indian raga (approximate)', 'Raga Yaman', 'The same notes as Lydian: calm, devotional, an evening raga.', [0, 2, 4, 6, 7, 9, 11], [0, 2, 4, 6, 7, 9, 11], { major: true }),
  // ---- more scales (v0.12.0) ----
  slendro:  X('Javanese gamelan (own tuning)', 'Slendro (gamelan)', 'Five almost-equal steps of about 240 cents, so no interval matches a piano. Float, shimmer and drift; use the tuning "scale\'s own tuning" to hear it properly.', [0, 2, 5, 7, 10], dorianP,
    { dev: cents({ 0: 0, 2: 231, 5: 474, 7: 717, 10: 955 }), tuned: 'Averaged Central Javanese slendro: 0, 231, 474, 717, 955 cents (Surjodiningrat et al. 1972, as quoted by Sethares).' }),
  pelog:    X('Javanese gamelan (own tuning)', 'Pelog (gamelan)', 'Seven unequal notes: small steps next to large leaps, a dark, bell-like and uneven sound. Use the tuning "scale\'s own tuning" for its true intervals.', [0, 1, 3, 5, 7, 8, 10], [0, 1, 3, 5, 7, 8, 10],
    { dev: cents({ 0: 0, 1: 120, 3: 270, 5: 540, 7: 670, 8: 785, 10: 950 }), tuned: 'Typical pelog steps 0, 120, 270, 540, 670, 785, 950 cents. Real sets differ a lot; these are round, representative figures.' }),
  'pelog-bem': X('Javanese gamelan (own tuning)', 'Pelog bem (five notes)', 'The five-note pelog subset that avoids the two awkward notes (degrees 1, 2, 3, 5, 6): the most common pelog sound in pieces.', [0, 1, 3, 7, 8], [0, 1, 3, 5, 7, 8, 10],
    { dev: cents({ 0: 0, 1: 120, 3: 270, 5: 540, 7: 670, 8: 785, 10: 950 }), tuned: 'Same tuning as pelog.' }),
  flamenco: X('Spanish and Jewish (flamenco, klezmer)', 'Flamenco (Phrygian mode with passing thirds)', 'Phrygian with both the major and minor third in the melody: the sound of soleá, bulería and tangos. The chords use the major third.', [0, 1, 3, 4, 5, 7, 8, 10], [0, 1, 4, 5, 7, 8, 10]),
  freygish: X('Spanish and Jewish (flamenco, klezmer)', 'Freygish (Ahava Raba)', 'The klezmer "altered Phrygian" mode: a half step, then a wide augmented second, then a major third. Prayerful and dancing at once.', [0, 1, 4, 5, 7, 8, 10, 11], [0, 1, 4, 5, 7, 8, 10]),
  'mi-sheberach': X('Spanish and Jewish (flamenco, klezmer)', 'Mi Sheberach (Ukrainian Dorian)', 'Minor with a raised fourth and major sixth: a klezmer prayer mode, bittersweet and lifted. The same notes as the Ukrainian dorian.', [0, 2, 3, 6, 7, 9, 10], [0, 2, 3, 6, 7, 9, 10]),
  'nordic-neutral': X('Nordic', 'Nordic minor (neutral third)', 'A minor-like scale whose third sits halfway between minor and major, and a lifted sixth: the "blue" third of many Scandinavian fiddle tunes.', [0, 2, 3.5, 5, 7, 9, 10], dorianP),
  'nordic-lydian': X('Nordic', 'Nordic major (raised fourth)', 'Major with a slightly raised fourth and a flat seventh: bright, open and breezy, as in many polska tunes.', [0, 2, 4, 6, 7, 9, 10], [0, 2, 4, 6, 7, 9, 10], { major: true }),
  pyeongjo: X('Korean', 'Pyeongjo (Korean)', 'A pentatonic jo (G A C D F pattern): calm, open and serene. Real pyeongjo bends and leans on its notes; here they are fixed.', [0, 2, 5, 7, 10], dorianP),
  ujo:      X('Korean', 'Ujo (Korean)', 'A pentatonic jo (A C D E G pattern): clear and bright-sounding, with little bending. It has the same notes as the minor pentatonic.', [0, 3, 5, 7, 10], minorP),
  'kora-silaba': X('West African', 'Kora silaba (Mandinka)', 'The most common kora tuning: close to an ordinary major scale. Warm, flowing, harp-like.', majorP, majorP, { major: true }),
  'kora-sauta':  X('West African', 'Kora sauta (Mandinka)', 'Silaba with a raised fourth (like Lydian): bright and floating. A kora tuning.', [0, 2, 4, 6, 7, 9, 11], [0, 2, 4, 6, 7, 9, 11], { major: true }),
  'sahel-pentatonic': X('West African', 'Sahel pentatonic', 'A minor-pentatonic shape with the third and seventh tuned a little low, as often heard in Sahel music. Use the tuning "scale\'s own tuning".', [0, 3, 5, 7, 10], minorP,
    { dev: cents({ 0: 0, 3: 270, 5: 500, 7: 700, 10: 970 }), tuned: 'Third and seventh about 30 cents flat (an approximation: real tunings vary by instrument and region).' }),
  'delta-blues': X('Pentatonic and blues', 'Delta blues', 'Minor and major thirds, a flat fifth and a flat seventh all at once, over dominant-seventh chords: the sweet-and-sour Delta sound.', [0, 3, 4, 5, 6, 7, 9, 10], mixoP),
  enigmatic: X('Eastern European and exotic', 'Enigmatic (Verdi)', 'A strange rising scale of tight half steps and wide gaps: unsettled and film-like.', [0, 1, 4, 6, 8, 10, 11], [0, 1, 4, 6, 8, 10, 11]),
  augmented: X('Symmetric', 'Augmented (hexatonic)', 'Six notes built from two interlocking major triads: glassy and unresolved.', [0, 3, 4, 7, 8, 11], [0, 3, 4, 7, 8, 11]),
};
export const ALL_SCALE_NAMES = Object.keys(SCALES2);

// The group a scale sits in, in display order, with a note for scales that need quarter tones.
export const needsQuarterTones = (name) => !!SCALES2[name] && SCALES2[name].melody.some((x) => x % 1 !== 0);

// ---- chord building ----
// voicing "tertian": stacked thirds from the 7-note parent (the original). "open": root, fifth, octave, twelfth,
// which has no third and so suits modes where the third is a quarter tone or where a drone is wanted.
export function chordFor2(scale, deg, voicing = 'tertian') {
  const h = SCALES2[scale].harmony;
  const root = degToSemis(h, deg);
  let iv;
  if (voicing === 'open') {
    const fifth = degToSemis(h, deg + 4) - root;
    iv = [0, fifth, 12, 12 + fifth];
  } else iv = [0, 2, 4, 6].map((k) => degToSemis(h, deg + k) - root);
  return { deg, rootPc: ((root % 12) + 12) % 12, intervals: iv };
}
export const VOICINGS = {
  tertian: 'Stacked thirds, as built from the scale (the original sound).',
  open: 'Root, fifth and octave only: no third, so modal and drone music is not coloured as major or minor.',
};

// ---- chord movement: one degree per two bars, four per phrase ----
export const CHORD_MOVES = {
  auto:        { label: 'Automatic', desc: 'The seed picks a progression that suits the scale (the original behaviour).', prog: null },
  static:      { label: 'Static (one chord)', desc: 'The harmony never moves. All the interest is in the melody over a drone: modal music.', prog: [0, 0, 0, 0] },
  vamp:        { label: 'Two-chord vamp (i - bVII)', desc: 'Rocks between the tonic and the chord a step below. Open, modal, circular.', prog: [0, 6, 0, 6] },
  fifth:       { label: 'Tonic and fifth', desc: 'Moves between the home chord and the chord a fifth above: simple and strong.', prog: [0, 4, 0, 4] },
  folk:        { label: 'Folk (I - IV - V - I)', desc: 'The classic three-chord country and folk movement.', prog: [0, 3, 4, 0] },
  celtic:      { label: 'Celtic (I - bVII - IV - bVII)', desc: 'Mixolydian-style movement common in Irish and Scottish tunes.', prog: [0, 6, 3, 6] },
  descending:  { label: 'Descending (i - bVII - bVI - V)', desc: 'A falling line ending on the dominant: dramatic, Middle Eastern or flamenco colour.', prog: [0, 6, 5, 4] },
  blues:       { label: 'Blues turnaround (I - IV - I - V)', desc: 'A short cut of the 12-bar blues: home, up a fourth, home, then the dominant. The 8-bar phrase is not a true 12-bar form.', prog: [0, 3, 0, 4] },
  andalusian:  { label: 'Andalusian cadence (i - bVII - bVI - V)', desc: 'The falling four-chord flamenco cadence, here as four moves per phrase.', prog: [0, 6, 5, 4] },
  stepwise:    { label: 'Slow steps (I - II - III - II)', desc: 'Gentle rising and falling by step: spare, slow, suits pentatonic scales.', prog: [0, 1, 2, 1] },
};

// ---- tunings: cents away from equal temperament, per semitone above the key's tonic ----
const FIFTH_CHAIN = (fifth) => Array.from({ length: 12 }, (_, pc) => {
  let n = (pc * 7) % 12; if (n > 6) n -= 12;      // steps up the circle of fifths, flats on the left
  return ((n * fifth) % 1200 + 1200) % 1200 - 100 * pc;
});
const fromRatios = (r) => r.map((x, i) => 1200 * Math.log2(x) - 100 * i);
export const TUNINGS = {
  equal: { label: 'Equal temperament', desc: 'Twelve equal semitones: every key sounds the same, and the notes are as on a piano. Quarter-tone scale steps are exactly halfway between semitones.', dev: new Array(12).fill(0) },
  just: { label: 'Just intonation (5-limit)', desc: 'Intervals from simple whole-number ratios around the key note (thirds 5:4, fifths 3:2). Chords ring sweeter and purer; the major third is about 14 cents flatter than a piano.',
    dev: fromRatios([1, 16 / 15, 9 / 8, 6 / 5, 5 / 4, 4 / 3, 45 / 32, 3 / 2, 8 / 5, 5 / 3, 9 / 5, 15 / 8]) },
  pythagorean: { label: 'Pythagorean', desc: 'Every note is built from pure fifths (3:2). Fifths and fourths are perfectly pure, thirds are wide and bright. A medieval, harp-like and stringed-instrument tuning.', dev: FIFTH_CHAIN(1200 * Math.log2(3 / 2)) },
  meantone: { label: 'Quarter-comma meantone', desc: 'Fifths slightly narrow so that major thirds are pure. Warm and sweet in keys near the key note; the Renaissance and early Baroque keyboard tuning.', dev: FIFTH_CHAIN(1200 * Math.log2(Math.pow(5, 0.25))) },
};
TUNINGS.scale = { label: "The scale's own tuning", desc: 'Uses the cents the scale itself defines (gamelan slendro and pelog, Sahel pentatonic). Scales without their own tuning stay in equal temperament.', dev: new Array(12).fill(0) };
export const TUNING_NAMES = Object.keys(TUNINGS);

// MIDI number (maybe fractional) -> MIDI number in the tuning, relative to the key note.
export function tuneMidi(m, keyRoot, tuning, scale) {
  let T = TUNINGS[tuning];
  if (tuning === 'scale') T = SCALES2[scale] && SCALES2[scale].dev ? SCALES2[scale] : null;
  if (!T || tuning === 'equal') return m;
  const fl = Math.floor(m), fr = m - fl;
  const pc = (((fl - keyRoot) % 12) + 12) % 12;
  const d0 = T.dev[pc], d1 = T.dev[(pc + 1) % 12];
  return m + (d0 + (d1 - d0) * fr) / 100;
}

// ---- meters: bpb = beats per bar, spb = steps (sixteenth-ish grid cells) per beat. 4/4 is the original. ----
// "eighth" meters count an eighth note as one beat, so the BPM box counts eighth notes there.
export const METERS = {
  '4/4':  { groups: [2, 2, 2, 2], bpb: 4, spb: 4, label: '4/4', desc: 'Four beats a bar: the usual dance and pop count. The original meter.' },
  '2/4':  { groups: [2, 2], bpb: 2, spb: 4, label: '2/4', desc: 'Two beats a bar: marching, polka and bluegrass "boom-chick" feel.' },
  '3/4':  { groups: [2, 2, 2], bpb: 3, spb: 4, label: '3/4', desc: 'Three beats a bar: a waltz.' },
  '6/8':  { groups: [3, 3], bpb: 3, spb: 4, label: '6/8', desc: 'Two groups of three eighths: a rolling jig or lilting dance feel. One bar is two big beats.' },
  '12/8': { groups: [3, 3, 3, 3], bpb: 6, spb: 4, label: '12/8', desc: 'Four groups of three eighths: a slow, swaying shuffle.' },
  '5/4':  { groups: [3, 3, 2, 2], bpb: 5, spb: 4, label: '5/4', desc: 'Five beats a bar, felt as 3+2: lopsided and restless.' },
  '10/8': { groups: [3, 2, 2, 3], bpb: 5, spb: 4, label: '10/8', desc: 'Ten eighths: 3+2+2+3 or similar. A Balkan and Indian (jhaptal) cycle.' },
  '7/8':  { groups: [2, 2, 3], bpb: 7, spb: 2, eighth: true, label: '7/8', desc: 'Seven eighths, grouped 2+2+3 (rachenitsa): a limping Bulgarian dance. One beat is an eighth note.' },
  '9/8':  { groups: [2, 2, 2, 3], bpb: 9, spb: 2, eighth: true, label: '9/8', desc: 'Nine eighths, grouped 2+2+2+3 (daychovo) or 3+3+3. One beat is an eighth note.' },
  '11/8': { groups: [2, 2, 3, 2, 2], bpb: 11, spb: 2, eighth: true, label: '11/8', desc: 'Eleven eighths grouped 2+2+3+2+2 (kopanitsa). One beat is an eighth note.' },
  'compas': { groups: [3, 3, 2, 2, 2], bpb: 6, spb: 4, label: '12-beat compás (3+3+2+2+2)', desc: 'Twelve counts grouped 3+3+2+2+2, the flamenco soleá and bulería cycle. Each group is felt as a pulse of its own.' },
  'bell-12': { groups: [2, 2, 1, 2, 2, 2, 1], bpb: 6, spb: 4, label: '12 pulses, bell pattern (2+2+1+2+2+2+1)', desc: 'Twelve pulses grouped the way the standard West African bell pattern falls: 2+2+1+2+2+2+1.' },
  '16-beat': { groups: [4, 4, 4, 4], bpb: 8, spb: 4, label: '16 beats (teental)', desc: 'Sixteen counts in four groups of four (the Indian tala teental). Each count is two grid steps; one bar is eight beats.' },
};
export const METER_NAMES = Object.keys(METERS);

// ---- melody styles: how the tune moves, and which ornaments it uses ----
// moves: the step sizes (in scale degrees) the tune walks by. off: chance of notes between the main beats.
// orn: ornaments with weights (grace = quick note before; mordent = quick neighbour flick; slide = glide in from below;
// trill = quick alternation; roll = a repeated re-pluck for sustained strings; cut = very short high flick (Celtic)).
export const MELODY_STYLES = {
  auto:     { label: 'Automatic', desc: 'The original tune shape.', moves: null, off: null, orn: [] },
  stepwise: { label: 'Stepwise and singing', desc: 'Mostly small steps, like a voice.', moves: [-2, -1, -1, -1, 0, 1, 1, 1, 2], off: 0.25, orn: [['slide', 1]] },
  sparse:   { label: 'Sparse and spacious', desc: 'Few long notes, wide intervals, silence between: a Japanese or Chinese feel.', moves: [-3, -2, -1, 1, 2, 3, 4, -4], off: 0.0, orn: [['slide', 2], ['grace', 1]], len: 8 },
  melismatic: { label: 'Flowing and melismatic', desc: 'Many quick notes bending around the main ones, as in Arabic and Persian vocal style.', moves: [-2, -1, -1, 0, 1, 1, 2], off: 0.7, orn: [['mordent', 2], ['slide', 2], ['grace', 2]] },
  raga:     { label: 'Raga phrases', desc: 'Slow steps with glides between notes (meend) and quick turns.', moves: [-2, -1, -1, 1, 1, 2, 0], off: 0.4, orn: [['slide', 4], ['mordent', 1], ['grace', 1]] },
  dance:    { label: 'Dance tune', desc: 'Lively, mostly stepwise with small leaps and a steady eighth-note flow.', moves: [-2, -1, -1, 1, 1, 2, 3, -3], off: 0.5, orn: [['cut', 3], ['mordent', 1], ['roll', 1]] },
  jig:      { label: 'Jig and reel', desc: 'Notes fall on the steady eighth-note pulse, mostly stepwise with small leaps: a tune you could dance to.', moves: [-2, -1, -1, 1, 1, 2, 0, 3], off: 0.08, orn: [['cut', 2], ['roll', 1]] },
  flamenco: { label: 'Flamenco falseta', desc: 'Quick runs and repeated notes that cling to the home note, with slides and trills.', moves: [-2, -1, -1, 0, 0, 1, 1, 2], off: 0.55, orn: [['trill', 2], ['slide', 1], ['grace', 2], ['mordent', 1]] },
  klezmer:  { label: 'Klezmer krekhts', desc: 'Sighing slides into notes and quick turns around them, like a clarinet "sob".', moves: [-2, -1, -1, 1, 1, 2, -3], off: 0.5, orn: [['slide', 3], ['grace', 2], ['mordent', 2]] },
  bluesy:   { label: 'Blues call and answer', desc: 'Short phrases with space between, bending up to the blue notes.', moves: [-3, -2, -1, -1, 1, 2, 3], off: 0.2, orn: [['slide', 4], ['grace', 1]], len: 4 },
  fiddle:   { label: 'Fiddle tune', desc: 'Leaps over chord tones, bluesy slides and quick grace notes.', moves: [-3, -2, -2, -1, 1, 2, 2, 3], off: 0.5, orn: [['slide', 2], ['grace', 2], ['trill', 1]] },
};
export const MELODY_NAMES = Object.keys(MELODY_STYLES);
