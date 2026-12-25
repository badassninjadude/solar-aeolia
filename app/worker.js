// Renders in the background so the page stays responsive.
import { renderSong } from '../engine/index.js';

self.onmessage = (e) => {
  const { seed, settings } = e.data;
  try {
    const r = renderSong({ seed, settings }, { onProgress: (p) => self.postMessage({ type: 'progress', ...p }) });
    self.postMessage(
      { type: 'done', left: r.left, right: r.right, sampleRate: r.sampleRate, seed: r.seed, settings: r.settings, info: r.info, engine: r.engine },
      [r.left.buffer, r.right.buffer],
    );
  } catch (err) {
    self.postMessage({ type: 'error', message: String(err && err.message || err) });
  }
};
