// Help pop-ups: a small "?" button beside each control. The text describes what the engine
// actually does (engine/plan2.js, voices.js, render2.js, styles.js). Nothing here touches audio.
//
// Entry fields: what (what it is), more (what you hear when it goes up), less (when it goes down),
// layers (which layers it changes), note (optional: limits, or little/no effect), block (optional:
// extra line shown when the control is a block override).

export const HELP = {
  seed: {
    title: 'Seed',
    what: 'A number that picks every random choice in the song: the tune, the chords, the drum details, and the key, BPM, scale and feel settings you left on auto. The same seed with the same settings always gives the identical song.',
    more: 'Not a loudness or intensity control. A different number gives a different song.',
    less: 'Same as above. Nearby numbers (5 and 6) are not related to each other.',
    layers: 'All layers.',
  },
  length: {
    title: 'Length (s)',
    what: 'How long the audio file is, in seconds, to the exact sample. The end of that time is the fade-out and reverb tail.',
    more: 'A longer song. The tempo stays the same, so there are more bars, and each block gets longer.',
    less: 'A shorter song. The tempo stays the same, so there are fewer bars. If it gets too short for every block, the lowest-weight middle blocks are left out (a note under the block strip says which).',
    layers: 'All layers (the shape of the song is squeezed or stretched).',
    note: 'The last part of the file is a tail with no new notes: 3 to 10 seconds depending on Reverb, but never more than 30% of the song. Loop formulas have no tail; it is folded onto the start.',
  },
  bpm: {
    title: 'BPM (tempo)',
    what: 'Beats per minute. With "auto" ticked, the seed picks a tempo inside the style\'s range (aeolian-drift 72 to 130, classic-trance 128 to 140, deep-ambient 60 to 82, chillout 75 to 100, synthwave 95 to 120).',
    more: 'Faster: the arpeggio, drums, bass and lead play quicker, chords change sooner, delay echoes come closer together, and more bars fit in the same length.',
    less: 'Slower: everything above is slower and more spread out.',
    layers: 'All layers.',
    block: 'This block plays at its own tempo. The change is a jump at the block boundary unless "Glide tempo" is ticked.',
  },
  key: {
    title: 'Key',
    what: 'The home note of the song (C, C#, D and so on). Chords, melody and bass are built from it.',
    more: 'Not a loudness control. A different key moves all notes up or down by some semitones and changes the song\'s colour a little; the tune and rhythm keep their shape.',
    less: 'Same as above.',
    layers: 'harp, pad, arp, lead, bass and the binaural tone (it follows the key). The drums are not tuned to the key.',
    block: 'The song changes to this key in this block. Before the boundary the last two bars use the dominant chord of the new key, so the change lands smoothly. If "Key shift" is also set, this Key wins.',
  },
  scale: {
    title: 'Scale',
    what: 'Which set of notes the song uses: minor (dark), dorian (minor with a brighter sixth note), lydian (major with a raised fourth, dreamy), major (plain and bright), pentatonic (five notes, open and simple melody, minor chords).',
    more: 'Not a loudness control. It changes the mood: minor and dorian sound darker; major and lydian sound brighter; pentatonic sounds plainer.',
    less: 'Same as above.',
    layers: 'harp, pad, arp and bass (chords and root notes); lead (melody notes).',
    note: 'Major and lydian also switch to a brighter set of chord progressions.',
    block: 'This block uses this scale. The last two bars before it use the dominant chord of the new scale\'s key so the change lands smoothly.',
  },
  style: {
    title: 'Style',
    what: 'The whole instrument set and rhythm feel: oscillators and envelopes of pad, arp, lead and bass; the kick, snare, hat and clap sounds; the drum, bass and arp patterns; the amount the kick pumps the other layers; the tempo range when BPM is auto. aeolian-drift is the default sound. classic-trance is fast, with a thick lead and a driving bass. deep-ambient is slow and dark, with a bell-like arp and a soft sine lead. chillout is warm, with soft tones and a loose swung beat. synthwave has gated pulse sounds, steady eighth-note bass and tom fills.',
    more: 'Not a scale. Pick the style by ear.',
    less: 'Same as above.',
    layers: 'harp (level only), pad, arp, lead, bass, perc.',
    note: 'Only with a formula (the new engine). The original engine always uses aeolian-drift.',
    block: 'The instruments change to this style from this block on.',
  },
  energy: {
    title: 'Energy',
    what: '0.5 (50) is neutral. It makes the active parts of the song stronger or weaker.',
    more: 'The arpeggio, lead, bass and drums get louder (up to 40% more at 100), the arp plays more notes, kick hits are slightly stronger, and extra quiet hi-hat notes appear more often.',
    less: 'Those layers get quieter (down to 60% at 0), the arp thins out, and below about 20 the extra quiet hi-hat notes stop in some styles.',
    layers: 'arp, lead, bass, perc. Not harp, pad or binaural.',
    note: 'Only with a formula (the new engine). The finished song is normalized, so more energy mainly changes the balance against harp and pad.',
  },
  octave: {
    title: 'Octave',
    what: 'Moves the lead melody up or down in octaves (12 semitones each step).',
    more: 'The lead plays higher and sounds thinner and more piercing.',
    less: 'The lead plays lower and sounds rounder.',
    layers: 'lead only.',
    note: 'No audible effect in blocks where the lead does not play (intro, build, drift) or when the lead is muted. The lowest note is limited to a fixed floor. Only with a formula (the new engine).',
  },
  motif: {
    title: 'Motif',
    what: 'Which tune the lead plays. A is the main tune. B is a related answer (A shifted by a step and varied). C is a contrasting tune. Auto uses A, uses B in the second half of some blocks, and uses C in bridge blocks.',
    more: 'Not a scale; it picks different notes.',
    less: 'Same as above.',
    layers: 'lead only.',
    note: 'No audible effect where the lead does not play or is muted. Only with a formula (the new engine).',
  },
  binaural: {
    title: 'Binaural amount',
    what: 'Adds a low two-tone drone with a slightly different pitch in each ear, and splits the pitch of the harp, pad, arp and lead between the ears by the same amount. Needs headphones. 0 is off.',
    more: 'The drone is louder, and the left-right pitch difference of the other layers grows up to the Beat (Hz) setting at 100. On headphones you hear a slow wobble or throb.',
    less: 'The drone fades, and the pitch difference shrinks. At 0 nothing is added and the other layers play normally.',
    layers: 'binaural drone, plus the pitch of harp, pad, arp and lead. Not bass or drums.',
    note: 'Muting the binaural layer (or setting its level to 0) also turns off the left-right pitch split.',
    block: 'The amount in this block only.',
  },
  binauralHz: {
    title: 'Binaural beat (Hz)',
    what: 'The pitch difference between the two ears, in cycles per second. It sets the speed of the wobble you hear on headphones.',
    more: 'A faster flutter or buzz.',
    less: 'A slower, gentler throb.',
    layers: 'The binaural drone, and the pitch split of harp, pad, arp and lead.',
    note: 'No audible effect while Binaural amount is 0. Little effect on speakers, because the beat only forms in your head with headphones.',
  },
  density: {
    title: 'Density',
    what: 'How busy the melody and rhythm are. Song-wide it sets how many notes the main tune has (3 to 10) and how often they fall off the beat, how many off-beat arpeggio notes play, and how many extra quiet hi-hats play.',
    more: 'A busier tune, more arpeggio notes between the main beats and more hi-hat ticks.',
    less: 'A sparser tune with longer notes, fewer arpeggio notes and fewer extra hi-hats.',
    layers: 'lead (notes), arp, perc (extra hi-hats).',
    note: 'The arp effect is small in classic-trance (off-beat notes play almost always) and chillout (they play almost never). deep-ambient, chillout and synthwave have no density-driven hi-hats.',
    block: 'Relative to the song value: below it, this block\'s lead thins out; above it, long lead notes are split in two. The arp and hi-hats follow this block\'s value directly.',
  },
  range: {
    title: 'Range',
    what: 'How far the melody can travel up and down the scale.',
    more: 'A tune that climbs higher and has wider jumps.',
    less: 'A tune that stays in a narrow band.',
    layers: 'lead only.',
    note: 'No audible effect where the lead does not play or is muted.',
    block: 'Stretches or squeezes the lead\'s intervals in this block relative to the song value.',
  },
  variation: {
    title: 'Variation',
    what: 'How much the lead changes the main tune each time it comes back.',
    more: 'Repeats drop, shift or split more notes, so the tune drifts away from the original.',
    less: 'Repeats stay close to the original tune.',
    layers: 'lead only.',
    note: 'No audible effect where the lead does not play (intro, build, drift) or is muted. The effect is subtle: it changes some notes, not the sound.',
  },
  gust: {
    title: 'Wind / gust',
    what: 'How strong and how often the wind swells are on the aeolian harp.',
    more: 'The harp tones rise and fall more, with louder swells that sweep along the strings, and gusts come more often (about every 6 to 14 seconds at the top, every 20 to 50 seconds at 0).',
    less: 'A steadier, quieter, flatter harp.',
    layers: 'harp only.',
    note: 'The harp is a quiet layer in blocks that also have drums, so the effect is easiest to hear in intro, drift and breakdown blocks.',
  },
  pulse: {
    title: 'Pulse',
    what: 'How strong the kick drum is, and how much each kick dips the volume of the other layers (the pumping feel).',
    more: 'Harder kick, snare, clap and hi-hats, and a deeper dip in the pad, harp, arp and lead on each kick.',
    less: 'Softer drums and little pumping.',
    layers: 'perc (kick, clap, snare, hi-hat) directly; pad (full amount), harp, arp and lead are dipped by the kick.',
    note: 'No audible effect in blocks with no beat (intro, breakdown, drift). In deep-ambient the pumping is very small even at the maximum.',
  },
  swing: {
    title: 'Swing',
    what: 'Delays every second sixteenth note a little, so rhythms feel looser and more bouncy.',
    more: 'Off-beat notes land later, up to one third of a sixteenth note (about 50 ms at 100 BPM).',
    less: 'Notes sit exactly on the grid.',
    layers: 'arp, lead, hi-hats and any drum or bass note on an off-beat sixteenth.',
    note: 'The effect is subtle. Kicks and most bass notes sit on even steps, so they barely move. chillout adds extra swing on top; classic-trance removes a little.',
  },
  brightness: {
    title: 'Brightness',
    what: 'How open the tone is. It sets the filter cutoff of the pad, arp, lead and bass (in aeolian-drift: pad 350 to 2950 Hz, arp 1200 to 6700 Hz, lead 800 to 4300 Hz, bass 220 to 720 Hz), the pitch above which hi-hats sound, the upper tones of the harp, and how much the reverb tail loses its high frequencies.',
    more: 'Sharper, airier, more buzzy synth tones; brighter hi-hats; a bright reverb tail.',
    less: 'Duller, rounder, warmer tones and a darker reverb tail.',
    layers: 'pad, arp, lead, bass, perc (hi-hats), harp, and the reverb.',
    note: 'In deep-ambient the lead uses a fixed filter, so Brightness does not change the lead there. The kick and the shimmer do not change.',
  },
  reverb: {
    title: 'Reverb',
    what: 'The amount and length of the room-like echo.',
    more: 'More of every layer goes into a long, soft tail, the song sounds farther away and washed out, and the end of the song gets a longer tail (up to 10 seconds).',
    less: 'A closer, drier sound and a shorter tail (3 seconds at 0).',
    layers: 'All layers, most for the shimmer, harp, pad and lead; very little for the bass and drums.',
    note: 'It never goes fully dry: at 0 a quarter of the normal reverb is still there.',
    block: 'Changes the reverb amount through this block. The reverb already sounding fades out naturally.',
  },
  delay: {
    title: 'Delay',
    what: 'Echoes that bounce between left and right. Each echo is half as loud as the last, and is a half, three-quarter or one beat after the note (picked by the seed). The echo time follows the tempo.',
    more: 'More and louder repeats behind the arpeggio and the lead.',
    less: 'A drier arp and lead. At 0 there are no echoes.',
    layers: 'arp and lead mainly; a little on the harp, pad and shimmer. Not bass, drums or the binaural tone.',
    note: 'The echoes also feed the reverb. No audible effect in blocks where neither the arp nor the lead plays (intro, drift).',
    block: 'Changes the delay amount through this block. Echoes already sounding fade out naturally.',
  },
  transpose: {
    title: 'Key shift',
    what: 'Moves this block up or down from the song key, in semitones (1 to 12 up, -1 to -12 down). 0 follows the song.',
    more: 'This block is higher in pitch. The last two bars before it use the dominant chord of the new key.',
    less: 'This block is lower in pitch, with the same lead-in.',
    layers: 'harp, pad, arp, lead, bass and the binaural tone.',
    note: 'If the block\'s Key is also set, Key wins and Key shift is ignored.',
  },
  ramp: {
    title: 'Glide tempo',
    what: 'Instead of jumping to this block\'s BPM at its start, the tempo glides in a straight line from the previous block\'s tempo to this block\'s tempo, over the whole block.',
    more: 'On: the tempo changes smoothly across the block. At the end of the block you reach its BPM.',
    less: 'Off: the tempo jumps at the block boundary (blended over a few beats).',
    layers: 'All layers (the tempo).',
    note: 'No audible effect if this block has no BPM override, or its tempo equals the previous block\'s.',
  },
  blockType: {
    title: 'Block type',
    what: 'The recipe for this part of the song: which layers play, the beat, how layer levels move, and the chords. intro: harp and pad, no beat, ends with a riser. build: beat and bass enter, arp opens up. bloom: full beat, arp and the main tune. breakdown: no beat, soft arp, partial lead, harp and pad. peak: everything, lead doubled an octave up, busiest. bridge: light beat, contrasting tune and chords. interlude: hi-hats, soft arp, lead in parts, no bass. drift: no beat, harp and pad only. outro: everything, then the layers leave one by one.',
    more: 'Not a scale; pick by the role you want.',
    less: 'Same as above.',
    layers: 'All layers (which of them play).',
  },
  weight: {
    title: 'Length weight',
    what: 'How much of the song this block gets compared with the other blocks (1 to 100). Blocks are made of whole phrases of 1, 2, 4 or 8 bars.',
    more: 'A longer block, so other blocks are shorter.',
    less: 'A shorter block (at least one phrase).',
    layers: 'No layer directly. It only changes how long each block lasts.',
    note: 'Only the ratio between blocks matters, not the number.',
  },
  loop: {
    title: 'Loops (wraps with no gap)',
    what: 'Makes the file repeatable without a gap or click. The engine nudges the tempo (a few percent at most) so whole bars fill the length exactly, plays a short lead-in before the start, and folds the reverb tail onto the start. There is no fade-in or fade-out.',
    more: 'On: the end flows into the start when the file repeats.',
    less: 'Off: the song has a fade-in and a tail that ends in silence.',
    layers: 'All layers (the timing and the end of the file).',
    note: 'Needs a formula (the new engine). With Loop song in the player you can repeat any song, but a song that is not marked as looping may not join smoothly.',
  },
  formula: {
    title: 'Formula',
    what: 'The list of blocks that give the song its shape. "Original engine (v1)" is the first fixed six-part song and has no blocks. Classic is the same shape with the new engine.',
    more: 'Not a scale; pick the shape by ear.',
    less: 'Same as above.',
    layers: 'All layers (which of them play, and when).',
  },
  loopSong: {
    title: 'Loop song (playback)',
    what: 'Repeats the rendered song in the player with no gap, until you switch it off or press Stop. You can turn it on or off while it plays. It does not change the audio file or what you download.',
    more: 'On: when the song reaches the end it starts again at once.',
    less: 'Off: the song plays to the end and stops.',
    layers: 'None. It is a player setting.',
    note: 'If the song is not a loop formula, the start and end may not join smoothly (the end fades and has a reverb tail, and the start fades in).',
  },
};

// Layer help: used for every level slider (song-wide and per block).
const LAYER = {
  harp: {
    what: 'The wind harp: six soft, breathy tones (resonant filtered noise with a sine tone) tuned to the current chord, rising and falling with the wind.',
    more: 'A louder wind-like wash.',
    less: 'A quieter harp. At 0, or muted, the harp is off.',
    layers: 'harp. Gust, Brightness, Reverb and Style change how it sounds.',
    note: 'It is naturally quiet in blocks that have drums. It plays in every block type.',
  },
  pad: {
    what: 'A slow, soft, sustained chord made of detuned synth oscillators (four chord notes and the root an octave higher). It fades in slowly.',
    more: 'A louder, thicker background chord.',
    less: 'A thinner background. At 0, or muted, the pad is off.',
    layers: 'pad. Brightness, Pulse (dips on kicks), Reverb and Style change how it sounds.',
    note: 'It plays in every block type.',
  },
  arp: {
    what: 'Short plucked notes that run up and down through the chord notes in sixteenth steps.',
    more: 'Louder, more present sparkle.',
    less: 'Quieter. At 0, or muted, the arpeggio is off.',
    layers: 'arp. Density, Energy, Swing, Brightness, Delay and Style change how it sounds.',
    note: 'Does not play in intro or drift blocks. It plays softly in breakdown, bridge and interlude blocks.',
  },
  lead: {
    what: 'The main melody, played by one synth voice (in aeolian-drift two detuned saw waves with a gentle vibrato and a filter that opens on each note).',
    more: 'A louder melody.',
    less: 'A quieter melody. At 0, or muted, there is no melody.',
    layers: 'lead. Octave, Motif, Density, Range, Variation, Energy, Brightness, Delay and Style change how it sounds.',
    note: 'Plays in bloom, breakdown, peak, bridge, interlude and outro blocks, not in intro, build or drift.',
  },
  bass: {
    what: 'A low note on the chord root, in a pattern set by the style.',
    more: 'A louder, deeper low end.',
    less: 'A lighter low end. At 0, or muted, there is no bass.',
    layers: 'bass. Brightness, Energy and Style change how it sounds.',
    note: 'Plays in build, bloom, peak, bridge and outro blocks. It is not in intro, breakdown, interlude or drift.',
  },
  perc: {
    what: 'The drums (kick, clap, snare, toms, hi-hats) and the shimmer, a soft swell of high, narrow-band noise that sounds like a glassy sparkle. Shimmer swells play every few bars, and there is a rising shimmer before the end of intro and breakdown blocks.',
    more: 'Louder drums and shimmer.',
    less: 'Quieter. At 0, or muted, there are no drums and no shimmer.',
    layers: 'perc. Pulse, Swing, Energy, Density, Brightness (hi-hats) and Style change how it sounds.',
    note: 'The beat itself only plays in blocks with a beat (not intro, breakdown, drift). Interlude blocks have hi-hats only.',
  },
  binaural: {
    what: 'The binaural drone: two low sine tones that follow the song key, a few Hz apart in each ear. Needs headphones.',
    more: 'A louder drone (and the pitch split of other layers stays at the Binaural amount).',
    less: 'A quieter drone. At 0, or muted, the drone is off and so is the pitch split of harp, pad, arp and lead.',
    layers: 'binaural drone; also the pitch split of harp, pad, arp and lead.',
    note: 'No audible effect while Binaural amount is 0.',
  },
};
const LAYER_COMMON = 'Level 0.8 is the default; the top is 1.5. The finished song is normalized (peak about -1 dBFS) and soft-limited, so raising one layer makes the others sound a little quieter, and raising all layers does not make the song louder. Each block type also moves this layer\'s level (for example the outro fades layers out one by one); this slider multiplies that.';
const LAYER_MUTE = 'Mute switches the layer off completely; it is not rendered.';

for (const [l, e] of Object.entries(LAYER)) {
  HELP['mix.' + l] = {
    title: l + ' level',
    what: e.what,
    more: e.more,
    less: e.less,
    layers: e.layers,
    note: [e.note, LAYER_COMMON, LAYER_MUTE].filter(Boolean).join(' '),
    block: 'The level or mute applies in this block only.',
  };
}

// ---- block types (shown beside the block Type and Add dropdowns and in the Build library) ----
// Facts come from engine/blocks.js and plan2.js. Suggestions are only suggestions: any order works.
const BLOCK_NOTE = 'Style and the block\'s own overrides (energy, key, tempo, layer levels and so on) change how it sounds. The layers listed are the usual ones before any layer is muted or turned down.';
const BLOCK_HELP = {
  intro: {
    sound: 'Slow and soft. Wind-harp tones and a slowly swelling pad, with no drums. A faint shimmer rises in the last bar.',
    layers: 'harp: breathy tones that grow louder. pad: slow chords that fade in. perc: only the shimmer at the end. Not playing: arp, lead, bass, drums.',
    feel: 'Low energy, no beat. Weight about 8 to 18, or 4 to 16 bars.',
    before: 'Nothing: it is made to open a song.',
    after: 'build, to bring the pulse in; or drift, to stay beatless a while longer.',
  },
  build: {
    sound: 'Rising tension. The beat starts partway through, the bass comes in, and the arpeggio opens up from a few notes to many. Ends with a drum fill.',
    layers: 'pad: chords. arp: starts sparse and gets busier. bass: root notes. perc: the kick enters halfway, the clap a quarter of the way in, plus hats and shimmer. harp: fades back a little. No lead.',
    feel: 'Medium and rising. Beat builds up. Weight about 10 to 20.',
    before: 'intro or drift, because the song is still beatless and the build brings the beat in gently.',
    after: 'bloom or peak, because the build sets up a payoff and they supply the tune.',
  },
  bloom: {
    sound: 'The first full, melodic part: steady beat, bass, a flowing arpeggio and the main tune on the lead. Drums and bass sit under the harp, which is kept lower.',
    layers: 'lead: the main tune, with some rests. arp: full pattern. bass: root notes. pad: full chords. perc: full beat. harp: lower than in the intro.',
    feel: 'Medium-high energy, full beat. Weight about 14 to 20. The second half of each phrase uses a different chord, which gives it a lift.',
    before: 'build, or intro for a quick start.',
    after: 'breakdown for a rest before the climax, or peak to keep the energy rising.',
  },
  breakdown: {
    sound: 'The beat drops out. Soft arpeggio, harp and pad, with a quiet, sparse lead on part of the block. A rising shimmer in the last bar leads into the next block.',
    layers: 'harp: loud again. pad: full. arp: soft, about half level. lead: quiet answer to the tune, only in two of the two-bar chunks. No bass and no drums (only shimmer).',
    feel: 'Low-medium energy, no beat. Uses a contrasting chord order. Weight about 12 to 15.',
    before: 'bloom or peak: a rest that makes the next loud part sound bigger.',
    after: 'peak or build, to bring the beat back.',
  },
  peak: {
    sound: 'The fullest part of the song: strong beat, full bass with occasional runs, busy arpeggio, and the lead playing the main tune with a second copy an octave higher. Shimmer on the first bar.',
    layers: 'lead: main tune, varied most, plus an octave-up copy at lower volume. arp: full. bass: root notes with extra runs (aeolian-drift). pad: full. perc: full beat with extra hat detail. harp: moderate.',
    feel: 'Highest energy, full beat. Weight about 16 to 26, usually the largest block.',
    before: 'build or breakdown, because both leave room for a peak to feel bigger.',
    after: 'outro to end, or breakdown or bridge for a second half.',
  },
  bridge: {
    sound: 'A change of colour in the middle of the song. Lighter beat (half the kicks, no clap), soft arpeggio and a lead playing the contrasting tune (motif C when Motif is auto), over a different chord order.',
    layers: 'lead: tune C, fairly strong. bass: present. arp: soft. pad: full. perc: light beat. harp: moderate.',
    feel: 'Medium energy, light beat. Short: weight about 8.',
    before: 'peak or bloom, to give them somewhere to go from.',
    after: 'build, then peak again; or bloom.',
  },
  interlude: {
    sound: 'A calm pause with a little movement. Only hi-hats for rhythm, a soft arpeggio and a quiet lead in part of the block. No kick or bass.',
    layers: 'harp: loud. pad: full. arp: soft. lead: quiet, in two of the four two-bar chunks. perc: hats only. No bass.',
    feel: 'Low energy, hats only. Weight about 10.',
    before: 'bloom or peak: a short rest after something louder.',
    after: 'build or bloom, to start rising again.',
  },
  drift: {
    sound: 'Beatless and floating. Just harp and pad, with long, slow shimmer. The calmest block.',
    layers: 'harp: full level, the main voice. pad: slightly lower. perc: shimmer only, every 8 bars. No arp, lead, bass or drums.',
    feel: 'Lowest energy, no beat. Weight about 14.',
    before: 'intro, or a quiet spot after any block, to slow the song down.',
    after: 'build, to bring in a beat; or outro for a quiet ending.',
  },
  outro: {
    sound: 'The ending. All layers start playing and leave one at a time, so the song thins out until only the harp is left, then the reverb tail runs on.',
    layers: 'perc leaves first, then bass, lead, arp, pad and finally harp. The lead plays a quiet, simple version of the tune.',
    feel: 'Falling energy, the beat leaves early. Weight about 10 to 24: a long one gives a slow fade.',
    before: 'peak or bloom. It continues their material.',
    after: 'Nothing: it is meant to be last.',
  },
};
for (const [t, e] of Object.entries(BLOCK_HELP)) HELP['block.' + t] = { title: t + ' block', kind: 'block', ...e, note: BLOCK_NOTE };
export const BLOCK_TYPES_HELPED = Object.keys(BLOCK_HELP);

HELP.bars = {
  title: 'Length in bars (build mode)',
  what: 'The exact length of this block in bars. A bar is 4 beats; its seconds depend on the BPM (shown next to the box). The song length is all the blocks added together plus a reverb tail.',
  more: 'A longer block that keeps its sound for more bars. The song gets longer.',
  less: 'A shorter block. The song gets shorter.',
  layers: 'None directly. Layers that change across the block (the arpeggio opening, the outro fading) stretch or shrink with its length.',
  note: 'Whole phrases (2, 4 or 8 bars) sound most natural, because chords change every 2 bars. The song length can not go over 600 s.',
};
HELP.buildMode = {
  title: 'Build mode',
  what: 'Lets you make the song shape yourself: pick blocks from a library, put them in any order, and give each its own length in bars. The song length is the total of all blocks plus a reverb tail.',
  more: 'On: the Length control is set from the blocks (and the BPM shown), and the formula picker is locked.',
  less: 'Off: the app works as before, with the formula and weights. Your build timeline and your formula are both kept when you switch.',
  layers: 'All layers, through the blocks you choose.',
  note: 'In build mode BPM auto is not used: the BPM shown is the one that sets the lengths. Save the timeline as a formula to render it from the command line.',
};

// ---- world controls (scales, tunings, meters, presets) ----
const W = (title, what, more, less, layers, note) => ({ title, what, more, less, layers, note });
HELP.scale.what = 'Which set of notes the song uses. The list is grouped: Modes (major, minor, dorian and so on), Minor and major variants, Pentatonic and blues, Middle Eastern and exotic, Symmetric, then the Japanese, Chinese, Arabic, Persian, Indian, Javanese gamelan, Spanish and Jewish, Nordic, Korean and West African scales. The line under the control describes the chosen scale.';
HELP.scale.note = 'Auto picks only from the original five (minor, dorian, lydian, major, pentatonic), so old seeds keep their songs. Choosing any other scale uses the v2 engine. Scales with half-flat notes (Arabic and Persian) use quarter tones.';
HELP.preset = W('Cultural preset',
  'One choice that fills in the scale, tuning, melody style, ornaments, drone, chord movement, meter, instrument sounds and tempo range of a tradition. Every value it sets appears in the controls and can be changed afterwards.',
  'Pick a preset, then adjust any control: your change wins.', 'None leaves your controls alone.',
  'All layers. The instruments are synthesized in code; there are no samples.',
  'Each preset is a simplified sketch, not a faithful reproduction. The line under the control says where. Loudness is levelled across presets.');
HELP.tuning = W('Tuning',
  'How the notes are tuned. Equal temperament splits the octave into 12 equal steps (the usual). Just intonation uses pure whole-number ratios (sweeter fifths and thirds). Pythagorean stacks pure fifths. Quarter-tone scales get their half-flat notes in any tuning. "The scale\'s own tuning" uses the cents a scale defines for itself (gamelan slendro and pelog, Sahel pentatonic); other scales stay equal.',
  'Not a level: it changes small pitch differences, up to about 20 cents.', 'Equal leaves the pitches exactly as before.',
  'harp, pad, arp, lead and bass. The drums and the binaural tone are not retuned.',
  'The tuning is measured from the song key, so it is just or Pythagorean relative to that key.');
HELP.meter = W('Meter (time signature)',
  'How many beats make a bar and how they group: 4/4, 2/4, 3/4, 6/8 (a jig), 12/8, 5/4, 7/8, 9/8, 11/8 and a 16-beat tabla-style cycle.',
  'Not a loudness control: it changes the rhythm.', 'Same as above.',
  'Drums, bass, arp and the lead tune all follow it.',
  'In 7/8, 9/8 and 11/8 one beat is an eighth note, so BPM counts eighths and runs higher (for example 200). The older styles fit other meters loosely; the world styles are built for them.');
HELP.drone = W('Drone',
  'A held note under the music. Sustain holds the key note and its fifth in the pad. Tanpura plucks the Indian drone pattern (fifth, key, key, low key) in place of the bass.',
  'Not a level: pick the one that fits.', 'Off has no drone.', 'pad (sustain) or bass (tanpura).', 'Tanpura replaces the normal bass line.');
HELP.chords = W('Chord movement',
  'The pattern the chords follow every two bars: automatic (picked by the seed), static, a two-chord vamp, tonic and fifth, folk (I-IV-V-I), Celtic, descending or slow steps.',
  'Not a level: it changes the harmony.', 'Automatic is the original behaviour.', 'pad, harp, arp, bass.', 'Block overrides for key and scale still apply.');
HELP.voicing = W('Chord voicing',
  'Tertian stacks thirds (the usual Western chords). Open uses only the root and fifth with their octaves: spare, modal, with no major or minor third.',
  'Open suits music that is not built on major and minor chords.', 'Tertian is the original sound.', 'pad, harp, arp.', 'Open chords hide the third, so the melody carries the scale colour.');
HELP.melody = W('Melody style',
  'The shape of the tune: stepwise, sparse, melismatic, raga phrases, dance, jig and reel, fiddle. Automatic is the original tune shape.',
  'Not a level: it changes how the notes move.', 'Automatic is the original.', 'lead.', 'It decides which ornaments are favoured when Ornaments is above 0.');
HELP.orn = W('Ornaments',
  'How often the lead decorates notes: grace notes, cuts, rolls, mordents, trills and slides, in the style of the melody setting.',
  'More ornaments, more often.', '0 is a plain melody (the original).', 'lead.', 'Needs a lead layer. Slides sound best with world instruments.');

// ---- the pop-up ----
let pop = null, openFor = null;

function fill(el, h, inBlock) {
  if (h.kind === 'block') {
    const brows = [['Sounds like', h.sound], ['Layers', h.layers], ['Energy, beat and length', h.feel], ['Often before it', h.before], ['Often after it', h.after], ['Good to know', h.note + ' Suggestions are only suggestions: any order works.']];
    fillRows(el, h, brows); return;
  }
  const rows = [['What it is', h.what], ['Turn it up', h.more], ['Turn it down', h.less], ['Layers', h.layers]];
  if (h.note) rows.push(['Good to know', h.note]);
  if (inBlock && h.block) rows.push(['In a block', h.block]);
  fillRows(el, h, rows);
}

function fillRows(el, h, rows) {
  el.innerHTML = '';
  const t = document.createElement('div'); t.className = 'help-title'; t.textContent = h.title;
  const x = document.createElement('button'); x.type = 'button'; x.className = 'help-close'; x.textContent = '×'; x.setAttribute('aria-label', 'Close help'); x.onclick = () => closeHelp(true);
  const head = document.createElement('div'); head.className = 'help-head'; head.append(t, x);
  el.append(head);
  for (const [k, v] of rows) {
    const p = document.createElement('p');
    const b = document.createElement('b'); b.textContent = k + ': ';
    p.append(b, v);
    el.append(p);
  }
}

function place(btn) {
  const r = btn.getBoundingClientRect(), w = Math.min(380, innerWidth - 16);
  pop.style.width = w + 'px';
  let left = Math.min(Math.max(8, r.left), innerWidth - w - 8);
  pop.style.left = left + 'px'; pop.style.top = '0px';
  const h = pop.offsetHeight;
  let top = r.bottom + 6;
  if (top + h > innerHeight - 8) top = Math.max(8, r.top - h - 6);
  pop.style.top = top + 'px';
}

export function closeHelp(refocus) {
  if (!pop) return;
  const b = openFor; pop.hidden = true; openFor = null;
  if (b) { b.setAttribute('aria-expanded', 'false'); if (refocus) b.focus(); }
}

function ensurePop() {
  if (pop) return;
  pop = document.createElement('div');
  pop.id = 'helpPop'; pop.className = 'helppop'; pop.setAttribute('role', 'dialog'); pop.tabIndex = -1; pop.hidden = true;
  document.body.append(pop);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && openFor) { e.preventDefault(); closeHelp(true); } });
  document.addEventListener('pointerdown', (e) => { if (openFor && !pop.contains(e.target) && e.target !== openFor) closeHelp(false); });
  addEventListener('resize', () => closeHelp(false));
  addEventListener('scroll', () => { if (openFor) place(openFor); }, true);
}

// A "?" button for the control named `key` (a HELP key). inBlock adds the block-specific line.
export function helpButton(key, inBlock = false) {
  const h = HELP[key];
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'helpbtn'; b.textContent = '?';
  b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-expanded', 'false');
  b.setAttribute('aria-label', 'Help: ' + (h ? h.title : key));
  b.title = 'What does this do?';
  if (!h) { b.hidden = true; return b; }
  b.onclick = (e) => {
    e.preventDefault(); e.stopPropagation();
    ensurePop();
    if (openFor === b) { closeHelp(true); return; }
    closeHelp(false);
    pop.id = 'helpPop'; pop.setAttribute('aria-label', h.title);
    fill(pop, h, inBlock);
    pop.hidden = false; openFor = b; b.setAttribute('aria-expanded', 'true');
    place(b);
    pop.focus({ preventScroll: true });
  };
  return b;
}

// The label and its "?" button, side by side in the first cell of a row.
export function labelWithHelp(labelEl, key, inBlock = false) {
  const w = document.createElement('span'); w.className = 'lab';
  w.append(labelEl, helpButton(key, inBlock));
  return w;
}
