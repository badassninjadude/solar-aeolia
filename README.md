# Solar Aeolia

A music maker that writes ethereal, synthetic, trance-adjacent ambient songs from a seed and a set of sliders. Every sound is made in code. There are no samples, loops or borrowed melodies.

## What is an aeolian harp, and why this name?

An aeolian harp is a string instrument that plays itself. You set it where the wind blows, and the wind makes the strings sing in soft, drifting harmonics. It is named after Aeolus, the keeper of the winds in Greek myth.

That is the sound I wanted: slow, airy and a little eerie. Then I added a pulse, a bass and an arpeggio, so it also leans toward trance and techno. "Solar" is for the solar wind, the stream of charged particles that blows out from the sun. It is a nod to the futuristic themes of techno and electronica. So Solar Aeolia is music for a harp played by two kinds of wind, one on Earth and one in space.

## Why I made it

I make a lot of things: 3D prints, time-lapse videos, and other creative projects. I needed music for them that I could use without worrying about licenses or royalties. So I built a generator that gives me creative freedom instead of a catalog. I choose the seed, the mood, the shape of the song and the length. It makes a new song that fits.

The same seed and settings always make the exact same song, byte for byte. A song can always be remade from its saved JSON file.

## Quick start

You need [Node.js](https://nodejs.org/). There is nothing to install: no packages and no build step.

**In the browser**

```
node serve.js
```

Then open http://localhost:8080/app/ . (It has to run from a server. Browsers will not run the worker from a `file://` page.) Press **Render**, then **Play**. **Download WAV** and **Download JSON** save the song and its settings side by side.

The first time you open the page, a short tutorial starts. **Quick start** is five steps (Render, Play, New song, a cultural preset, Download WAV), and **Tour the sections** is eight more, one for each section (Song, World, Style, Binaural, Melody, Feel, Mix, Shape). Each step highlights the control and says in a sentence or two what it is for and what you hear. Skip is always there, and the **Tutorial** button in the header brings it back and lets you start at either part. The tutorial only shows text: it never changes a setting or a song.

**From the terminal**

```
node cli.js --seed 7 --length 60
node cli.js --seed 7 --length 60 --preset celtic
node cli.js --help
node cli.js --list
```

Songs are 44.1 kHz, 16-bit stereo WAV files, written to `songs/`. A new file name is always chosen, so nothing is overwritten.

**Score a time-lapse** (needs `ffmpeg` and `ffprobe`)

```
node video.js --video lapse.mp4 --preset gamelan-slendro
```

This renders a song exactly as long as the video, copies the video as it is, adds the song with a 3 second fade-out, and writes a new `lapse-scored.mp4`. The original is never touched.

## What it can do

### Controls
- **Song:** seed (with a New song button), length (10 to 600 seconds, exact to the sample, reverb tail included), BPM, key, scale.
- **Melody:** density, range, variation, octave, motif (A main, B answer, C contrast).
- **Feel:** wind gusts, pulse, swing, brightness, reverb, delay, energy.
- **Binaural:** an optional tone with the left and right ears a few Hz apart. It needs headphones.
- **Mix:** level and mute for each layer: harp, pad, arpeggio, lead, bass, percussion, binaural.
- **Collapsible sections:** Style, Binaural, Melody, Feel, Mix and Shape start folded, with a heading to open each one. The page remembers what you leave open.
- **Auto, locks and Randomize:** a control left on "auto" is picked by the seed. Randomize changes every control that is not locked.
- **"?" help:** a small "?" beside every control says what it is, what you hear when you turn it, and which layers it changes.
- **Styles:** aeolian-drift (the default), classic trance, deep ambient, chillout and synthwave. A style changes the instruments, the drum sounds and patterns, and the tempo range. It is not just levels.

### Blocks, formulas and Build mode
A song is a list of **blocks**: intro, build, bloom, breakdown, peak, bridge, interlude, drift and outro. Each block is a small recipe for which layers play, the beat, and how the layers move.
- **Formulas** are ordered lists of blocks with relative lengths: Classic, Trance anthem, Slow ambient arc, Two peaks, Verse and chorus, and Loopable background. You can add, remove, repeat, reorder and drag blocks, and save a formula as a JSON file (see `formulas/`). The browser also remembers saved formulas.
- **Per-block controls:** each block can override the song's key, scale, tempo (and a tempo ramp), melody, feel, mix and style. A block follows the song setting until you change it. Changes are blended across block boundaries, and a key change gets a dominant chord just before it.
- **Build mode:** give every block an exact length in bars. The song length then follows from the blocks, plus a reverb tail.
- **Loop song:** a toggle that repeats the preview with no gap. The **Loopable background** formula is made so the WAV itself loops without a click.
- A song too short for every block drops the lowest-weight middle blocks, and the page says which ones.

### Scales, tunings and meters
- **68 scales** in groups: modes, minor family, pentatonic and blues, Japanese, Chinese, Arabic, Persian, Indian, Eastern European, Javanese gamelan, Spanish and Jewish, Nordic, Korean, West African and some symmetric ones.
- **Tunings:** equal, just, Pythagorean, meantone, and "scale's own tuning". The last one uses cents built into the scale: slendro, pelog and a Sahel pentatonic. Scales without their own tuning fall back to equal.
- **Meters:** 4/4, 2/4, 3/4, 6/8, 12/8, 5/4, 10/8, 7/8, 9/8, 11/8, a 12-count flamenco compás, a 12-count bell pattern and a 16-beat tabla cycle.
- **Also:** drones, chord movements, chord voicing, melody styles and ornaments, all separate controls.

### Cultural presets
17 presets: Japanese, Chinese, Persian, Arabic, Indian, Balkan, Celtic, Bluegrass, Flamenco, Klezmer, Andean, West African, Gamelan (slendro), Gamelan (pelog), Nordic, Korean and Delta blues.

**These are simplified styles, "inspired by" each tradition. They are not accurate recreations.** I am not an expert in these traditions. I read what I could, picked the scale, rhythm, tuning and instrument character that stood out, and built a version of it in code. Every instrument is synthesized, so none of them sound like the real thing. A preset only fills in the controls, so you can see and change every value. A value you set yourself always wins over the preset. Each preset has a note in `engine/presets.js` saying where it simplifies. For example, the Delta blues preset does not follow the 12-bar form, and has no voice or real slide guitar.

Sources I read (mostly Wikipedia, university pages and journal articles, so treat them as starting points):
- Japanese: [Hirajoshi](https://en.wikipedia.org/wiki/Hirajoshi_scale), [Iwato](https://en.wikipedia.org/wiki/Iwato_scale), [Japanese musical scales](https://en.wikipedia.org/wiki/Japanese_musical_scales)
- Chinese: [Pentatonic scale](https://en.wikipedia.org/wiki/Pentatonic_scale), [Guqin tunings](https://en.wikipedia.org/wiki/Guqin_tunings)
- Persian: [Dastgah](https://en.wikipedia.org/wiki/Dastgah), [Persian classical notation (LilyPond)](https://lilypond.org/doc/v2.24/Documentation/notation/persian-classical-music)
- Arabic: [Arab maqam](https://en.wikipedia.org/wiki/Arab_maqam), [Rast](https://en.wikipedia.org/wiki/Rast_(Arabic_maqam))
- Indian: [Thaat](https://en.wikipedia.org/wiki/That_(music)), [Purvi](https://en.wikipedia.org/wiki/Purvi), [Raag Bhairavi](https://en.wikipedia.org/wiki/Raag_Bhairavi), [Raga Jungle](https://ragajunglism.org/ragas/)
- Balkan: [Bulgarian dance rhythms](https://eliznik.org.uk/traditions-in-bulgaria/traditional-bulgarian-dancing/bulgarian-dance-rhythms/), [Balkan rhythm systems](https://chromatone.center/theory/rhythm/system/balkan/)
- Celtic: [Irish fiddle](https://en.wikipedia.org/wiki/Irish_Fiddle), [Irish traditional music](https://scalar.usc.edu/works/music-in-global-america/traditional-music-and-folk-music-of-ireland), [Ornamentation in Irish music](https://violinspiration.com/ornamentation-in-irish-music/)
- Bluegrass: [Scruggs style](https://en.wikipedia.org/wiki/Scruggs_Style), [Banjo roll](https://en.wikipedia.org/wiki/Banjo_roll)
- Flamenco: [Moore, The Flamenco Key](https://pages.ucsd.edu/~moore/solbul.pdf), [Bulerías](https://en.wikipedia.org/wiki/Buler%C3%ADas), [Soleá](https://en.wikipedia.org/wiki/Sole%C3%A1), [Siguiriyas](https://en.wikipedia.org/wiki/Siguiriyas)
- Klezmer: [Malin, Modes in Klezmer Music](https://mtosmt.org/issues/mto.25.31.3/mto.25.31.3.malin.php), [Klezmer Shack, klezmodes](https://www.klezmershack.com/articles/horowitz/horowitz.klezmodes.html)
- Andean: [Huayno](https://en.wikipedia.org/wiki/Huayno), [Andean music](https://en.wikipedia.org/wiki/Andean_music), [OSU Andean music teacher guide](https://clas.osu.edu/andean-music-teacher-guide)
- West African: [Bell pattern](https://en.wikipedia.org/wiki/Bell_pattern), Agawu, "Structural Analysis or Cultural Analysis?", Journal of the American Musicological Society 59(1), 2006 (no link: I could not open it), [Tuning the kora](https://www.thekoracafe.com/learn/tuning/)
- Gamelan: [Alves, gamelan tunings](https://pages.hmc.edu/alves/laras.html), [Alves, Pleng](https://pages.hmc.edu/alves/pleng.html), [Pelog](https://en.wikipedia.org/wiki/Pelog). The slendro cents are averages of measured sets, and real gamelans each have their own tuning. The pelog cents are round figures that I chose, not measurements.
- Nordic: [Polska](https://en.wikipedia.org/wiki/Polska_(dance)), [Nyckelharpa](https://en.wikipedia.org/wiki/Nyckelharpa), [Swedish Traditional Music](https://www.norbeck.nu/swedtrad/index.html)
- Korean: [Kim, MTO 24.30.4](https://www.mtosmt.org/issues/mto.24.30.4/mto.24.30.4.kim.php), [Lee, MTO 24.30.4](https://mtosmt.org/issues/mto.24.30.4/mto.24.30.4.lee.html), [Gugak](https://en.wikipedia.org/wiki/Gugak)
- Delta blues: [Smithsonian Folkways worksheet](https://folkways-media.si.edu/docs/folkways/lessons/SFLN041_WS01_delta_characteristics.pdf), [PBS, Delta style](https://www.pbs.org/theblues/roadtrip/deltastyle.html)

If you know one of these traditions and hear something wrong, please tell me (see Feedback).

### My presets
In the browser, under the preset row:
- **Save current…** saves all your settings under a name you choose. A name that is already taken gets `-2`, `-3` and so on. Nothing is overwritten.
- **Use** applies a saved preset. **Edit…** opens it as JSON. A new name makes a new preset.
- **Export** downloads it as a `.json` file. **Import…** loads one. They are kept in your browser's storage.
- On the command line, use an exported file with `--preset my-preset.json`. Anything you type on the command line wins over the file. The song is saved as `"preset": "custom"` with every value, so it can be remade from its own JSON.

### Exports
- WAV (44.1 kHz, 16-bit stereo), normalized so nothing clips.
- A JSON file beside it with the seed, the settings and the program version. Load it back in the app ("Load JSON") or with `node cli.js --from song.json` to remake the same song.
- Formulas and presets as JSON files.

## Make your own preset for a fantasy setting

A preset is a small JSON file. The easiest way is to set up a sound in the app, press **Save current…**, then **Export**. You can also write one by hand. Here is an example, saved as `presets/example-elven-court.json`:

```json
{
  "kind": "solar-aeolia-preset",
  "name": "Elven court",
  "desc": "A fantasy forest hall: floating Lydian tunes over a held drone, in a lilting 6/8.",
  "style": "world-celtic",
  "values": {
    "scale": "nordic-lydian",
    "tuning": "just",
    "meter": "6/8",
    "drone": "sustain",
    "chords": "celtic",
    "voicing": "open",
    "melody": "stepwise",
    "orn": 0.35,
    "bpm": 84
  }
}
```

Try it:

```
node cli.js --seed 3 --length 90 --preset presets/example-elven-court.json
```

Or open the app, press **Import…** and choose the file. How to bend it to your own world: pick a different `scale` (`node cli.js --list` shows all 68), a `meter`, a `drone` (`off`, `sustain` or `tanpura`), a `chords` movement, and a `style` for the instruments (`--list` shows the style names). Unknown or invalid values are ignored, so a typo cannot break a render.

## Song usage statement

Songs you make with Solar Aeolia are yours to use in any kind of work, including videos, games, podcasts, streams, apps and live performances, free or paid. Selling the tool itself, or offering it as a paid service, needs my permission.

I do not claim the songs are "copyright-free". That is a legal term I cannot promise. What I am giving you is permission to use them. If you rely on this for something important, check what applies where you live.

## License

The program is under the [PolyForm Noncommercial License 1.0.0](LICENSE). In plain words: you can use, study and share the program for noncommercial purposes. Commercial use of the tool itself needs my permission. The song statement above is separate and covers the songs you make with it. Because of the license terms, this is source-available software, not "open source" in the formal sense.

## Feedback

Feedback is welcome through GitHub Issues. Please don't send code changes for now.

## For developers

- `engine/` turns `{seed, settings}` into stereo samples, in the browser and in Node alike, and never uses `Math.random()`. There are two engines. v1 is frozen so old songs stay byte-identical. v2 does blocks, formulas, styles and the world features.
- Old songs must stay byte-identical, lengths exact to the sample, and the same seed and settings always give the same file. The browser and Node give the same audio: open `/app/?hash&job=<url-encoded saved JSON>` and the tab title shows the SHA-256 of the WAV, which equals `sha256sum` of the command-line render.
- Version history is in [CHANGELOG.md](CHANGELOG.md).
