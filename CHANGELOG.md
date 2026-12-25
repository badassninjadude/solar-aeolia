# Changelog

Versions are below 1.0 while the program is still taking shape. Every published commit gets a new
version, a git tag `vX.Y.Z`, and an entry here. The version lives in `engine/version.js` and
`package.json` (a local check makes sure they match). It is shown on the web page, saved in the
`"version"` field of each new song's JSON, and put in new song file names
(`solar-aeolia-v0.5.0-<seed>`). Songs made before 0.5.0 keep their names and have no `"version"` field.

## 0.14.1: preset-only jobs, README
- Fix: a job that names a preset but leaves its values out (for example `{"preset":"klezmer"}` on its own) gave a different song in the app than on the command line. The app reset the world controls to their defaults, which then overrode the preset's tuning, meter and the rest. It now fills in the preset's values, as the engine does. Saved songs hold every value, so they were never affected, and the engine is untouched.
- README: added the tutorial and the collapsible sections. Removed the mention of the local test files from the README and `package.json` (they are not published; the local check still runs with `node test/check.js`).

## 0.14.0: first-time tutorial, collapsible sections
- Tutorial in two parts. Part 1, the quick start, has five steps, each highlighting one control (Render, Play, New song, a cultural preset, Download WAV); at its end you can press Done or "Tour the sections". Part 2 has eight steps, one for each section (Song, World, Style, Binaural, Melody, Feel, Mix, Shape including formulas and Build mode), each saying in a sentence or two what the section is for and what you hear. The Binaural step says it needs headphones.
- A section the tour opens (including Style, which is normally hidden until a song uses it) is put back the way you had it when the step is left or the tour closes.
- Progress ("Step n of N" and a bar), Back and Skip on every step. The Tutorial button in the header opens a chooser to start at either part. Part 1 opens on a first visit. Keyboard (Tab stays in the card, arrow keys, Escape) and phones (the card sits at the bottom, and the page gets room to scroll the section above it) work. It only shows text: it never changes a setting or a song. The "seen" flag is `aeolian.tutorial.v1`.
- Sections: Style, Binaural, Melody, Feel, Mix and Shape are collapsed by default, with clear headings (a triangle and the name) to open them. Song and World stay open. What you leave open is remembered (`aeolian.ui.v1`). Hidden controls still count: collapsing changes nothing about a song.
- No engine change: songs are byte-identical.

## 0.13.0: license, README, example preset
- LICENSE: PolyForm Noncommercial 1.0.0 (official text, unchanged) with a Required Notice line.
- README: what an aeolian harp is and the name, why it exists, every feature, how to make your own preset (with `presets/example-elven-court.json`), quick start, the song usage statement, license and feedback. Cultural presets are described as simplified "inspired by" styles with source links. The links were opened and checked; one (Agawu 2006, West African rhythm) could not be opened and is cited without a link.
- CLI help: removed the stale five-scale list on the `--scale` line (the line below lists all 68).
- No engine change: songs are byte-identical.

## 0.12.0: more scales and presets, "My presets"
- 16 new scales (68 in all) in five new groups: Javanese gamelan (slendro, pelog, pelog bem), Spanish and Jewish (flamenco, freygish, mi-sheberach), Nordic (neutral, Lydian), Korean (pyeongjo, ujo), West African (kora silaba, kora sauta, Sahel pentatonic), plus Delta blues, enigmatic and augmented.
- New tuning "scale's own tuning": slendro, pelog and the Sahel pentatonic carry their own cents (averaged or representative figures, not a specific instrument). Scales without one fall back to equal. Default is still equal.
- New meters `compas` (3+3+2+2+2) and `bell-12`; chord moves `blues` and `andalusian`; melody styles `flamenco`, `klezmer` and `bluesy`; instruments `metal` (gamelan, with a detuned twin for the shimmer) and `reed`.
- 9 new presets (17 in all), simplified "inspired by" styles: Flamenco, Klezmer, Andean, West African, Gamelan (slendro), Gamelan (pelog), Nordic, Korean, Delta blues. Each preset's note says where it simplifies. Delta blues uses open chords so the blue notes do not clash.
- "My presets" in the app: save the current settings under your own name, use, edit (JSON), export and import. A name already taken gets -2, -3 and so on; edits under a new name make a new preset. Stored in the browser (`aeolian.presets.v1`).
- CLI: `--preset my-preset.json` uses an exported file (command-line values win). Such songs save `"preset": "custom"` with every value, so they remake from the song JSON alone.
- Old songs are unchanged (v1 goldens, v2 references and saved songs all match). A local check covers the new features.

## 0.11.0: more scales, tunings, meters and cultural presets
- New World section in the app (below Song): Preset, Tuning, Meter, Drone, Chords, Voicing, Melody style and Ornaments, each with a "?" and a one-line description. The Scale list is now grouped (Modes, Minor family, Pentatonic and blues, Eastern European and exotic, Symmetric, Japanese, Chinese, Arabic, Persian, Indian), 52 scales in all, with a description under the control. The Shape section moved to the bottom of the page.
- Presets: Japanese, Chinese, Persian, Arabic, Indian, Balkan folk, Celtic, Bluegrass. A preset fills in the scale, tuning, melody style, ornaments, drone, chord movement, meter, instrument style and tempo range. Every value shows in the controls and stays editable; an explicit value always beats the preset. Instruments (plucked strings, bowed strings, flutes, hand drums) are synthesized in code (`engine/world.js`, `engine/worldstyles.js`). Presets are levelled by loudness so they sit at a similar volume. Each preset's own description says where it simplifies. Sources are listed in the release notes in the conversation, not in the program.
- Tunings: equal, just (5-limit), Pythagorean, quarter-comma meantone. Scales with half-flat notes use quarter tones.
- Meters: 4/4, 2/4, 3/4, 6/8, 12/8, 5/4, 10/8, 7/8, 9/8, 11/8 and a 16-beat tabla cycle. In 7/8, 9/8 and 11/8 one beat is an eighth note, so BPM counts eighths and goes up to 320.
- CLI: `--preset`, `--scale` (any of the scales), `--tuning`, `--meter`, `--drone`, `--chords`, `--voicing`, `--melody`, `--orn`; `--list` shows presets and scales.
- Old songs, seeds, formulas and JSON are byte-identical (v1 goldens, six v2 reference songs, the saved songs). Auto scale still picks from the original five. Choosing a new scale or any world setting uses the v2 engine; the app switches it on for you. A new fast local check covers them.
- Saved JSON of v2 songs now also holds `preset`, `tuning`, `meter`, `drone`, `chords`, `voicing`, `melody` and `orn`.

## 0.10.0: block descriptions, build mode
- A "?" beside the block Type and Add dropdowns and on each block in the library: what the block sounds like, which layers play and what they do, its usual energy, beat and length, and blocks that often come before and after it (suggestions only).
- Build mode (checkbox in the Shape panel): a library of all nine block types (drag into the timeline, or click or press Enter to add), starting empty or with a copy of Classic. Each block has an exact length in bars with its seconds shown; the song length is the total plus a reverb tail, with a warning over 600 s. Reorder (drag), duplicate, remove with "Undo remove", per-block controls, locks and Loop song all work. Switching modes keeps both the build timeline and the formula. Save formula and Export JSON keep the bars.
- Engine: a block may carry `bars` (1 to 300). When every block has it, the layout uses them exactly (nothing is dropped, no phrase rounding) and, if no length is given, the length follows from the blocks (`engine/barlength.js`). An explicit length that is too short is refused with a message. Formulas without `bars` work exactly as before. The CLI renders such formulas: `node cli.js --formula formulas/example-build-mode.json` (new file; see it for the format).
- Fixed: after editing the block list the strip no longer marks blocks as left out using an old render.
- Known, not new: a song with a tempo ramp can differ at the sample level between Firefox and the CLI for some lengths (seen with a 54 s ramp song). Not investigated yet.

## 0.9.0: help pop-ups, loop preview
- A small "?" button beside every control, including block controls, layer levels, block type, length weight, the loop switch, the formula picker and Loop song. The pop-up says what the control is, what you hear turning it up and down, and which layers it changes, and flags controls with little or no audible effect. Works with click, tap, Enter or Space; Escape or a click outside closes it. The text is in `app/help.js`.
- "Loop song" toggle beside Play and Stop: repeats the rendered song with no gap, can be switched during playback, and the playhead and timeline stay correct after wrapping. A note appears when the formula is not a loop formula (start and end may not join smoothly).
- No engine change: songs are byte-identical.

## 0.8.0: simpler block controls, drag to reorder
- Block controls: no enable checkboxes. Touching a control overrides the song value. Overridden rows are highlighted and have a "↺ Song value" button that hands just that setting back; "Reset block" resets every unlocked row.
- Each row has a labelled Lock toggle (open padlock when free, closed when locked). A locked row can't be edited or cleared and survives "Reset block". Locks live in the page only, not in the saved song or formula.
- Drag a block along the strip to reorder it; the others slide aside and it snaps into the nearest slot. The ◀ ▶ buttons and arrow keys still work.
- Saved formulas and song JSON are unchanged and load the same way. Engine and songs unchanged.

## 0.7.1: say why blocks are dropped
- When a song is too short for every block, a note under the block strip names the dropped blocks and the shortest length that fits them all at the song's BPM. Engine and songs unchanged.

## 0.7.0: block timeline in the browser app (stage 2)
- New Shape panel: pick a formula (or the original v1 engine), see its blocks as a strip sized by weight, click a block to open its controls. Every per-block control follows the song until its box is ticked; "Reset block" drops all overrides.
- Add, duplicate, remove and reorder blocks; change a block's type and length weight; loop switch.
- Save your own formulas in the browser (never overwrites a saved name), export and import formula JSON files. `formulas/` holds files for the command line; one example added.
- Song-wide Style, Energy, Octave and Motif controls. The timeline shows every block type, and blocks left out of a short song are dimmed.
- `video.js` takes the same `--formula`, `--style`, `--blocks` options as `cli.js`; the song is squeezed to the video's length.
- Fix: songs rendered with the original engine in the browser were saved with `"engine": 2`; they now say 1.
- Rendered blocks report which formula block they came from (`idx`).

## 0.6.0: version label and number boxes
- The web page shows the version. Length and BPM have type-in number boxes synced with their sliders (BPM's auto still works).
- `CLAUDE.md` records the versioning rules.

## 0.5.0: blocks, formulas and styles (engine and CLI)
- Second engine (v2): song blocks (intro, build, bloom, breakdown, peak, bridge, interlude, drift, outro), six formulas (classic, trance anthem, slow ambient arc, two peaks, verse and chorus, loopable background), five styles (aeolian drift, classic trance, deep ambient, chillout, synthwave).
- Key, scale and tempo changes (with gradual ramps), and per-block melody, feel and mix controls, blended smoothly across block boundaries. Loopable songs wrap without a click.
- The v1 engine is frozen (`engine/render1.js`); jobs that use no v2 setting still give byte-identical songs. `test/golden-v1.json` holds the proof.
- CLI: `--formula`, `--style`, `--energy`, `--octave`, `--motif`, `--blocks`, `--list`.
- Version numbers, this changelog, version in song JSON and file names.
- Browser app: not updated for blocks yet (stage 2).

## 0.4.0: rename (534c9d4)
- Project renamed to Solar Aeolia.

## 0.3.0: video helper (f17657a)
- `video.js` scores a time-lapse with a song of the same length. App: seed dice and saved controls.

## 0.2.0: browser app (37e700c)
- Browser interface with all controls, preview and export.

## 0.1.1: lead fix (48fe604)
- Lighter motif B; the lead keeps motif A's opening notes in every block.

## 0.1.0: first engine (90722fa)
- Engine, CLI, binaural layer, exact length.
