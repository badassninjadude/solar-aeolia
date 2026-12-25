// {seed, settings} -> stereo samples. Picks the engine: a job that uses any v2 setting runs v2,
// everything else runs the frozen v1 renderer (render1.js), so old songs stay byte-identical.
import * as v1 from './render1.js';
import { SR } from './dsp.js';
import { LAYERS } from './settings.js';
import { needsV2, resolveSettings2 } from './settings2.js';
import { renderSong2 } from './render2.js';
import { encodeWav } from './wav.js';
import { VERSION } from './version.js';

export { LAYERS, SR };
export { VERSION };
export const ENGINE_VERSION = 2; // newest engine; a job's own engine is in its saved JSON

export function resolveSettings(seed, input) {
  return needsV2(input) ? resolveSettings2(seed, input) : v1.resolveSettings(seed, input);
}

export function renderSong(job, opts) {
  if (!needsV2(job.settings)) return { ...v1.renderSong(job, opts), engine: 1 };
  const s = resolveSettings2(job.seed, job.settings);
  return { ...renderSong2(job, s, opts), engine: 2 };
}

export function renderToWav(job, opts) {
  const r = renderSong(job, opts);
  const wav = encodeWav(r.left, r.right, r.sampleRate);
  const json = { version: VERSION, engine: r.engine, seed: r.seed, settings: r.settings };
  return { wav, json, info: r.info, stats: r.stats };
}
