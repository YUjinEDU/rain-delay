import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { brotliDecompressSync } from 'node:zlib';
import { ASCII, KOREAN } from '../tools/letters.mjs';

// The letters a WOFF2 file can show, read from its cmap table (format 4): https://www.w3.org/TR/WOFF2/ and the OpenType specification.
function lettersIn(name) {
  const file = readFileSync(new URL(`../fonts/${name}.woff2`, import.meta.url));
  let at = 48, offset = 0, cmap;
  const number = () => { let n = 0, b; do { b = file[at++]; n = n * 128 + (b & 127); } while (b & 128); return n; };
  for (let i = file.readUInt16BE(12); i--;) {
    const flags = file[at++], tag = flags & 63, version = flags >> 6;
    if (tag === 63) at += 4;
    const plain = number(), size = (tag === 10 || tag === 11 ? version !== 3 : version !== 0) ? number() : plain; // glyf and loca are the odd ones
    if (tag === 0) cmap = offset;
    offset += size;
  }
  const t = brotliDecompressSync(file.subarray(at, at + file.readUInt32BE(20))).subarray(cmap), found = new Set();
  for (let i = 0; i < t.readUInt16BE(2); i++) {
    const s = t.subarray(t.readUInt32BE(8 + i * 8)); if (s.readUInt16BE(0) !== 4) continue;
    const n = s.readUInt16BE(6);
    for (let k = 0; k < n; k += 2) for (let c = s.readUInt16BE(16 + n + k); c <= s.readUInt16BE(14 + k) && c < 0xffff; c++) found.add(String.fromCharCode(c));
  }
  return found;
}

test('the fonts hold every letter the page can show', () => {
  for (const [name, text] of [['LeagueGothic', ASCII], ['LibreFranklin', `${ASCII}·`], ['DoHyeon', KOREAN], ['KoreanText', KOREAN]]) {
    const has = lettersIn(name);
    assert.ok(has.size > 90 && !has.has('힣'), name);
    assert.deepEqual([...text].filter((c) => !has.has(c)), [], `${name} lacks these: see README.md, "Change something"`);
  }
});
