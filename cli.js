#!/usr/bin/env node
// Render a song from the terminal.
//   node cli.js --seed 42 --length 180 --scale dorian --out songs/mysong
//   node cli.js --from songs/mysong.json            (remake a saved song)
// Never overwrites: if the name is taken it adds -2, -3, ...
import { writeFileSync } from 'node:fs';
import { KEY_NAMES } from './engine/theory.js';
import { renderToWav, VERSION } from './engine/index.js';
import { parseArgs, jobFromOptions, freeName, listText, SONG_HELP } from './cli-common.js';

const HELP = `Solar Aeolia renderer
  --out <path>         output name without extension (default songs/solar-aeolia-<seed>)
  --length <sec>       exact length of the WAV, tail included (10-600)
${SONG_HELP}
  --stats              print per-layer loudness`;

let opt;
try { opt = parseArgs(process.argv.slice(2), ['stats', 'list']); } catch (e) { console.error(e.message + '\n' + HELP); process.exit(1); }
if (opt.help) { console.log(HELP); process.exit(0); }

if (opt.list) { console.log(listText()); process.exit(0); }
const job = jobFromOptions(opt);
if (opt.length !== undefined) job.settings.length = Number(opt.length);
const name = freeName(opt.out || `songs/solar-aeolia-v${VERSION}-${job.seed}`, ['.wav', '.json']);

const t0 = Date.now();
const { wav, json, info, stats } = renderToWav(job, {
  onProgress: ({ stage }) => process.stderr.write(`\r  ${stage}…            `),
});
process.stderr.write('\r');
writeFileSync(name + '.wav', wav);
writeFileSync(name + '.json', JSON.stringify(json, null, 2) + '\n');

console.log(`seed ${job.seed}: ${json.settings.bpm} bpm, key ${KEY_NAMES[json.settings.key] ?? json.settings.key}, ${json.settings.scale}`);
console.log(`${info.bars} bars, ${info.songSeconds.toFixed(1)} s + ${(info.totalSeconds - info.songSeconds).toFixed(1)} s tail = ${info.totalSeconds.toFixed(1)} s, rendered in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
if (info.blocks) {
  console.log(`formula ${json.settings.formula}, style ${json.settings.style}${info.loop ? ', loops' : ''}`);
  for (const b of info.blocks) console.log(`  ${b.type.padEnd(9)} ${String(b.bars).padStart(2)} bars  ${Math.round(b.bpm0)}${Math.round(b.bpm0) === Math.round(b.bpm1) ? '' : '→' + Math.round(b.bpm1)} bpm  key ${KEY_NAMES[b.key]} ${b.scale}  ${b.style}`);
} else console.log(info.sections.map((s) => `${s.name} ${s.bars}`).join(' | ') + ' (bars)');
if (opt.stats) for (const [l, s] of Object.entries(stats)) console.log(`  ${l.padEnd(5)} rms ${s.rms.toFixed(4)} peak ${s.peak.toFixed(3)}`);
console.log(name + '.wav\n' + name + '.json');
