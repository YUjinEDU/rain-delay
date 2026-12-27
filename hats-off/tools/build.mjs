// node tools/build.mjs     (run from anywhere; reads data/raw/ws/1910WS.EVE ... 1920WS.EVE at the top of the repository)
// Reads the 65 World Series games of 1910-1920 with core/ and writes data/games.json, all the page needs.
import { readFileSync, writeFileSync } from 'node:fs';
import { parseFile, replay } from '../../core/core.js';
import { say, dropped } from './say.mjs';
import { oddsFrom } from './odds.mjs';

const CITY = { NY1: 'New York', BOS: 'Boston', BSN: 'Boston', PHA: 'Philadelphia', PHI: 'Philadelphia', CHN: 'Chicago', CHA: 'Chicago', BRO: 'Brooklyn', CIN: 'Cincinnati', CLE: 'Cleveland' };
const NEXT = { B: 1, 1: 2, 2: 3, 3: 'H' };

// One row per play: what was thrown first, the board before it and after it.
export function rowsOf(game) {
  const rows = [];
  let pitches = '', before = null;
  for (const { pitch, play: n, before: b, after } of replay(game).steps) {
    before ??= b;
    if (pitch) { pitches += pitch; continue; }
    const { play } = game.plays[n];
    if (play.kind !== 'no play') { rows.push({ play, pitches, before, after, half: +(b.half === 'bottom') }); }
    if (play.kind !== 'no play' || !pitches) { pitches = ''; before = null; }
  }
  return rows;
}

// The crowd's feeling about a play, -1 to 1, for the home side. The odds give its size; common sense gives its sign.
export function feeling(row, delta, over) {
  const { away: a, home: h } = row.after.score, runs = runsOf(row), outs = row.play.outs.length;
  if (over) return h > a ? 1 : h < a ? -1 : -.3;
  const batting = row.half ? 1 : -1;
  let size = Math.min(1, (Math.abs(delta) / .3) ** .6), good = Math.sign(delta) || 1;
  if (runs) { good = batting; size = Math.max(size, outs ? .4 : .5); } // a run is good news, whatever it cost
  else if (!outs && row.play.moves.length) { good = batting; size = Math.max(size, ['single', 'double', 'triple'].includes(row.play.kind) ? .36 : .26); }
  else if (outs) { good = -batting; size = Math.max(size, row.after.outs === 3 ? .34 : .22); }
  return good * size;
}
export const runsOf = ({ before: b, after: a }) => a.score.away + a.score.home - b.score.away - b.score.home;

export function pack(game, rows, odds) {
  const home = CITY[game.home], away = CITY[game.away];
  if (!home || !away) throw new Error(`${game.id}: unknown team`);
  return { id: game.id, date: game.date, home, away, plays: rows.map((r, i) => {
    const over = i === rows.length - 1, { play, before, after, half } = r, { away: a, home: h } = after.score;
    const now = over ? (h > a ? 1 : h < a ? 0 : .5) : odds.win(after);
    const fly = play.outs.some((o) => o.runner === 'B' && o.how === 'caught') || dropped(play);
    // On a plain strikeout the catcher just keeps the ball: it does not travel.
    const path = play.kind === 'strikeout' && play.fielders.length < 2 ? [] : play.fielders.filter(Boolean);
    return {
      i: before.inning, h: half, k: play.kind, ...(play.kind === 'pickoff' && { b: play.base }),
      p: r.pitches, c: before.count ? `${before.count.balls}${before.count.strikes}` : '',
      w: path.join('') || (play.zone?.match(/[1-9]/)?.[0] ?? ''),
      m: [...play.outs.map((o) => `${o.runner}x${o.at ?? NEXT[o.runner]}`), ...play.moves.map((m) => `${m.from}-${m.to}`)].join(' '),
      f: +fly, ...say(r, over, half ? home : away, home, away),
      u: +Math.min(1, odds.swing(before) / .4).toFixed(2), v: +feeling(r, now - odds.win(before), over).toFixed(2),
    };
  }) };
}

export function build() {
  const games = [];
  for (let y = 1910; y <= 1920; y++) games.push(...parseFile(readFileSync(new URL(`../../data/raw/ws/${y}WS.EVE`, import.meta.url), 'latin1')));
  const all = games.map(rowsOf), odds = oddsFrom(all);
  return games.map((g, i) => pack(g, all[i], odds));
}

if (import.meta.main) {
  const games = build(), plays = games.flatMap((g) => g.plays);
  writeFileSync(new URL('../data/games.json', import.meta.url), JSON.stringify(games));
  console.log(`${games.length} games, ${plays.length} plays, ${plays.reduce((n, p) => n + p.p.length, 0)} pitches. ${plays.filter((p) => !p.p).length} plays have no pitches of their own in the file.`);
}
