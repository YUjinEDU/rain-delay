// Counts the plays of six seasons and writes data/*.json. Needs the season files in data/raw: see core/check/fetch.sh.
//   node build.mjs
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseFile, parsePlay } from '../core/core.js';
import { examples, question } from './words.js';

const here = f => fileURLToPath(new URL(f, import.meta.url));
const SEASONS = [1981, 1988, 1998, 1999, 2010, 2012];
// Real plays offered on the page; their titles are in strings.js. Each must be in the files exactly as written, or the build stops.
const SHOWN = [
  ['NYA198807170', 'POCS2(13634136)'],
  ['CLE192010100', '4/LTP.2X2(4);1X1(4)'],
  ['SEA199805030', 'HR8/L8LXD/IPHR.3-H;2-H;1-H'],
  ['NYA198807270', 'E1/G.1-H(E1/TH);B-H(E1/TH)(UR)'],
  ['LAN201204150', '25(2)6(1)3/GTP/G2L-'],
];
// Retrosheet's park codes, from https://www.retrosheet.org/parkcode.txt
const CITY = { ...Object.fromEntries(readFileSync(here('../lights-out/parks.csv'), 'utf8').trim().split('\n').map(l => l.split(','))), CLE06: 'Cleveland', MIN02: 'Bloomington', MNT01: 'Monterrey' };
const place = game => {
  if (!CITY[game.info.site]) throw new Error(`${game.id}: no city for ${game.info.site}`);
  return [CITY[game.info.site], game.date];
};

const counts = {}, last = {}, found = new Map(), shownKeys = new Set(SHOWN.map(([, code]) => question(parsePlay(code)).key));
let games = 0;
const look = (game, play) => {
  const shown = SHOWN.find(s => s[0] === game.id && s[1] === play.code);
  if (shown) { const [city, date] = place(game); found.set(shown, { code: play.code, city, date }); }
};

for (const year of SEASONS) for (const game of parseFile(execFileSync('unzip', ['-p', here(`../data/raw/${year}eve.zip`), '*.EV?'], { maxBuffer: 1 << 30, encoding: 'latin1' }))) {
  games++;
  for (const { play } of game.plays) {
    if (!play.ok) throw new Error(`${game.id}: ${play.code}`);
    if (play.kind === 'no play') continue;
    const keys = examples(play), key = question(play)?.key;
    if (shownKeys.has(key)) keys.add(key);                         // a play in the list is counted as it stands, with all that came of it
    for (const k of keys) {
      counts[k] = (counts[k] ?? 0) + 1;
      if (!last[k] || last[k][1] < game.date) last[k] = place(game);
    }
    look(game, play);
  }
}
for (const game of parseFile(readFileSync(here('../data/raw/ws/1920WS.EVE'), 'latin1'))) for (const { play } of game.plays) look(game, play);
const lost = SHOWN.filter(s => !found.has(s));
if (lost.length) throw new Error('not in the files: ' + lost.map(s => s.join(' ')).join('; '));

const rare = Object.fromEntries(Object.entries(last).filter(([k]) => counts[k] <= 3));
writeFileSync(here('data/odds.json'), JSON.stringify({ seasons: SEASONS, games, counts, rare }));
writeFileSync(here('data/plays.json'), JSON.stringify(SHOWN.map(s => found.get(s)), null, 1) + '\n');
console.log(games, 'games,', Object.keys(counts).length, 'things to count');
