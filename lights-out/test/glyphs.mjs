// The characters a WOFF2 font can draw: reads its table list and the character map, nothing else. https://www.w3.org/TR/WOFF2/
import { brotliDecompressSync } from 'node:zlib';
import { readFileSync } from 'node:fs';

export function glyphs(url) {
  const f = readFileSync(url), tables = f.readUInt16BE(12), packed = f.readUInt32BE(20);
  let at = 48, offset = 0, cmap;
  const length = () => { let n = 0, b; do { b = f[at++]; n = n * 128 + (b & 127); } while (b & 128); return n; };
  for (let i = 0; i < tables; i++) {
    const flags = f[at++], kind = flags & 63, version = flags >> 6;
    if (kind === 63) at += 4;
    const size = length(), reshaped = kind === 10 || kind === 11 ? version !== 3 : version !== 0; // glyf and loca are reshaped unless marked
    const stored = reshaped ? length() : size;
    if (kind === 0) cmap = offset;
    offset += stored;
  }
  const d = brotliDecompressSync(f.subarray(at, at + packed)).subarray(cmap), found = new Set();
  for (let i = 0; i < d.readUInt16BE(2); i++) {
    const t = d.subarray(d.readUInt32BE(8 + i * 8)), format = t.readUInt16BE(0);
    if (format === 12) for (let g = 0; g < t.readUInt32BE(12); g++) for (let c = t.readUInt32BE(16 + g * 12); c <= t.readUInt32BE(20 + g * 12); c++) found.add(c);
    if (format === 4) {
      const n = t.readUInt16BE(6), end = k => t.readUInt16BE(14 + k), start = k => t.readUInt16BE(16 + n + k), delta = k => t.readUInt16BE(16 + 2 * n + k), range = k => t.readUInt16BE(16 + 3 * n + k);
      for (let k = 0; k < n; k += 2) for (let c = start(k); c <= end(k) && c < 0xffff; c++) {
        const glyph = range(k) ? t.readUInt16BE(16 + 3 * n + k + range(k) + 2 * (c - start(k))) : c;
        if (glyph && (glyph + delta(k)) & 0xffff) found.add(c);
      }
    }
  }
  return found;
}
