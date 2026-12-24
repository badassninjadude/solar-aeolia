// 16-bit stereo PCM WAV from two Float32Arrays in [-1, 1].
export function encodeWav(left, right, sampleRate) {
  const n = left.length;
  const bytes = new Uint8Array(44 + n * 4);
  const v = new DataView(bytes.buffer);
  const tag = (o, s) => { for (let i = 0; i < 4; i++) bytes[o + i] = s.charCodeAt(i); };
  tag(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); tag(8, 'WAVE');
  tag(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
  v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * 4, true);
  v.setUint16(32, 4, true); v.setUint16(34, 16, true);
  tag(36, 'data'); v.setUint32(40, n * 4, true);
  const q = (x) => Math.max(-32767, Math.min(32767, Math.round(x * 32767)));
  let o = 44;
  for (let i = 0; i < n; i++) { v.setInt16(o, q(left[i]), true); v.setInt16(o + 2, q(right[i]), true); o += 4; }
  return bytes;
}
