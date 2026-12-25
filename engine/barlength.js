// Build mode: blocks have an exact length in bars, so the song length follows from them.
// Mirrors the tempo map in plan2.js (a block's tempo is its own `bpm` or the song's; `ramp` glides
// from the previous block's tempo over the whole block).
export const hasBars = (blocks) => Array.isArray(blocks) && blocks.length > 0 && blocks.every((b) => b.bars > 0);

export function musicSeconds(blocks, songBpm, bpb = 4) {
  let prev = songBpm, total = 0;
  for (const b of blocks) {
    const target = b.bpm ?? songBpm, n = b.bars * bpb;
    for (let j = 0; j < n; j++) total += 60 / (b.ramp ? prev + (target - prev) * (j + 0.5) / n : target);
    prev = target;
  }
  return total;
}

export function totalBars(blocks) { return blocks.reduce((a, b) => a + b.bars, 0); }

// Song length in seconds: music plus a reverb tail (3 + 7 x reverb s, at least 1 s), rounded up to
// a whole second; loops are exactly the music. May be under 10 or over 600: the caller checks.
export function fixedLength(blocks, songBpm, reverb, loop, bpb = 4) {
  const m = musicSeconds(blocks, songBpm, bpb);
  if (loop) return Math.round(m * 100) / 100;
  return Math.ceil(m + Math.max(1, 3 + 7 * (reverb ?? 0.5)));
}
