#!/usr/bin/env node
// Score a time-lapse with a song. Writes a NEW video; the original is never touched.
//
//   node video.js --video timelapse.mp4 [--seed 42 ...song options]
//       Renders a song exactly as long as the video, with the same shape
//       (intro, build, bloom, breakdown, peak, outro) squeezed or stretched to fit,
//       then adds it to the video.
//   node video.js --video timelapse.mp4 --song songs/solar-aeolia-11.wav
//       Uses an existing WAV: trimmed to the video, faded out at the end.
//       (A song shorter than the video is refused: render one at the video's length instead.)
//
// Video is copied as-is (no re-encode). Audio is AAC 192k. Any audio already in the video is replaced.
import { spawnSync } from 'node:child_process';
import { writeFileSync, existsSync } from 'node:fs';
import { basename, extname, dirname, join } from 'node:path';
import { renderToWav, VERSION } from './engine/index.js';
import { parseArgs, jobFromOptions, freeName, SONG_HELP } from './cli-common.js';

const HELP = `Solar Aeolia video helper
  --video <file>       the time-lapse (required)
  --song <file.wav>    use this song instead of rendering one
  --out <path>         new video path (default: next to the video, "<name>-scored.mp4")
  --fade <sec>         fade-out at the end, default 3 (always applied)
  --dry-run            print the ffmpeg command, change nothing
${SONG_HELP}`;

function fail(msg) { console.error('Error: ' + msg); process.exit(1); }
function run(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.error) fail(`could not run ${cmd}: ${r.error.message}`);
  return r;
}

let opt;
try { opt = parseArgs(process.argv.slice(2), ['dry-run']); } catch (e) { console.error(e.message + '\n' + HELP); process.exit(1); }
if (opt.help || !opt.video) { console.log(HELP); process.exit(opt.help ? 0 : 1); }
if (!existsSync(opt.video)) fail('video not found: ' + opt.video);

// Probe the video length.
const probe = run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', opt.video]);
const vidSec = parseFloat(probe.stdout);
if (probe.status !== 0 || !isFinite(vidSec) || vidSec <= 0) fail('ffprobe could not read the video length.\n' + probe.stderr);
console.log(`video: ${opt.video}, ${vidSec.toFixed(2)} s`);

const fade = opt.fade !== undefined ? Number(opt.fade) : 3;
const outBase = opt.out
  ? opt.out.replace(/\.[^./]+$/, '')
  : join(dirname(opt.video), basename(opt.video, extname(opt.video)) + '-scored');
const ext = opt.out && /\.[^./]+$/.test(opt.out) ? opt.out.match(/\.[^./]+$/)[0] : '.mp4';
const outName = freeName(outBase, [ext]);

let wavPath, trimmed = false;
if (opt.song) {
  if (!existsSync(opt.song)) fail('song not found: ' + opt.song);
  const sp = run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', opt.song]);
  const songSec = parseFloat(sp.stdout);
  if (songSec < vidSec - 0.05) fail(`the song is ${songSec.toFixed(1)} s, shorter than the video (${vidSec.toFixed(1)} s). Leave out --song to render one that fits.`);
  wavPath = opt.song; trimmed = songSec > vidSec + 0.05;
  console.log(`song: ${opt.song}, ${songSec.toFixed(1)} s${trimmed ? ' (will be trimmed)' : ''}`);
} else {
  if (vidSec < 10 || vidSec > 600) fail(`the video is ${vidSec.toFixed(1)} s; songs can be 10 to 600 s. Use --song with a WAV for other lengths.`);
  const job = jobFromOptions(opt);
  job.settings.length = Math.round(vidSec * 100) / 100;
  // Songs made for a video go in songs/ with the video's name, so they can be remade.
  const songName = freeName(`songs/${basename(opt.video, extname(opt.video))}-v${VERSION}-${job.seed}`, ['.wav', '.json']);
  if (opt['dry-run']) console.log(`would render ${job.settings.length} s song (seed ${job.seed}) to ${songName}.wav`);
  else {
    const r = renderToWav(job, { onProgress: ({ stage }) => process.stderr.write(`\r  ${stage}…            `) });
    process.stderr.write('\r');
    writeFileSync(songName + '.wav', r.wav);
    writeFileSync(songName + '.json', JSON.stringify(r.json, null, 2) + '\n');
    console.log(`song: seed ${job.seed}, ${r.json.settings.bpm} bpm, ${r.json.settings.scale}, ${r.info.bars} bars -> ${songName}.wav`);
  }
  wavPath = songName + '.wav';
}

const f = Math.min(fade, vidSec);
const filter = `[1:a]atrim=0:${vidSec.toFixed(3)},afade=t=out:st=${Math.max(0, vidSec - f).toFixed(3)}:d=${f.toFixed(3)}[a]`;
const args = ['-n', '-i', opt.video, '-i', wavPath, '-filter_complex', filter,
  '-map', '0:v:0', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', vidSec.toFixed(3), outName + ext];
if (opt['dry-run']) { console.log('ffmpeg ' + args.join(' ')); process.exit(0); }
const r = run('ffmpeg', args);
if (r.status !== 0) fail('ffmpeg failed:\n' + r.stderr.split('\n').slice(-12).join('\n'));
console.log('wrote ' + outName + ext);
