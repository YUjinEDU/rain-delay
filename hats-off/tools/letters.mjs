// node tools/letters.mjs > letters.txt     Every letter the page can show in Korean. The two Korean fonts are cut down to these; see README.md.
import { readFileSync } from 'node:fs';
import { TEXT } from '../js/words.js';

const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
export const ASCII = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');
export const KOREAN = [...new Set([
  ...ASCII, ...read('../js/words.js').replace(/^\s*\/\/.*$/gm, ''), ...JSON.parse(read('../data/games.json')).flatMap((g) => g.plays.map((p) => p.ko)).join(''),
  ...TEXT.ko.time(0, 'UTC'), ...TEXT.ko.time(432e5, 'UTC'), // the clock writes its own words: midnight and noon
])].filter((c) => c >= ' ').sort().join('');

if (import.meta.main) process.stdout.write(KOREAN);
