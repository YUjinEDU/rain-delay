// Which characters a .woff2 can draw. The table "cmap" is stored as it is in the font, so Node's own brotli is enough to read it.
import { brotliDecompressSync } from 'node:zlib';

export function characters(file) {
  let p = 48, at = 0, cmap;
  const base128 = () => { let v = 0, b; do { b = file[p++]; v = v * 128 + (b & 127); } while (b & 128); return v; };
  for (let i = 0; i < file.readUInt16BE(12); i++) {
    const flags = file[p++], tag = flags & 63;
    if (tag === 63) p += 4;
    const original = base128(), packed = (tag === 10 || tag === 11) !== (flags >> 6 === 3), length = packed ? base128() : original;      // glyf and loca are packed by default
    if (tag === 0) cmap = [at, at + length];                       // 0 is "cmap" in the format's list of known tables
    at += length;
  }
  const data = brotliDecompressSync(file.subarray(p, p + file.readUInt32BE(20))), t = data.subarray(...cmap), found = new Set();
  for (let i = 0; i < t.readUInt16BE(2); i++) {
    const s = t.subarray(t.readUInt32BE(8 + i * 8));
    if (s.readUInt16BE(0) === 12) for (let g = 0; g < s.readUInt32BE(12); g++) for (let c = s.readUInt32BE(16 + g * 12); c <= s.readUInt32BE(20 + g * 12); c++) found.add(String.fromCodePoint(c));
    if (s.readUInt16BE(0) !== 4) continue;
    const n = s.readUInt16BE(6);
    for (let k = 0; k < n; k += 2) for (let c = s.readUInt16BE(16 + n + k); c <= s.readUInt16BE(14 + k) && c < 0xffff; c++) found.add(String.fromCodePoint(c));
  }
  return found;
}
