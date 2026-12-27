// Makes data/<year>.json from a Retrosheet season file: node build_season.mjs 1988 2010 2012
// One row per pitching side: [month*100+day, game of the day, city, pitching, batting, 1 if the home side pitches, codes]
// `codes` is every batter's event code, as Retrosheet wrote it, up to and including the first batter who reached base.
import { execFileSync } from 'node:child_process';
import { writeFileSync, readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { reaches } from './codes.js';

const RAW = fileURLToPath(new URL('../data/raw/', import.meta.url));
const unzip = (zip, pattern) => execFileSync('unzip', ['-p', zip, pattern], { encoding: 'latin1', maxBuffer: 1e8 });

// Sides about which more is known than their codes. Key: game id and 0 (visitors bat) or 1 (home side bats). The words are in strings.js, by name.
const NOTES = {
  'DET201006020/0': { name: 'detroit2010', url: 'https://sabr.org/gamesproj/game/june-2-2010-blown-call-costs-tigers-armando-galarraga-a-perfect-game/' },
};

/** The unbroken run of outs that opens each side's game, plus the batter who ended it. */
export function readSides(text) {
  const games = [];
  let game;
  for (const line of text.split(/\r?\n/)) {
    const f = line.split(',');
    if (f[0] === 'id') games.push(game = { id: f[1], info: {}, runs: [[], []], over: [false, false] });
    else if (f[0] === 'info') game.info[f[1]] = f[2];
    else if (f[0] === 'play') {
      const batting = +f[2], code = f.slice(6).join(','), reached = reaches(code);
      if (reached === null || game.over[batting]) continue;
      game.runs[batting].push(code);
      game.over[batting] = reached;
    }
  }
  return games.flatMap(g => [0, 1].map(batting => ({ id: g.id, info: g.info, batting, codes: g.runs[batting] })));
}

export function buildSeason(year) {
  const zip = `${RAW}${year}eve.zip`;
  const teams = Object.fromEntries(unzip(zip, `TEAM${year}`).trim().split(/\r?\n/).map(l => l.split(',')).map(([id, , place]) => [id, place]));
  const parks = Object.fromEntries(readFileSync(new URL('parks.csv', import.meta.url), 'utf8').trim().split('\n').map(l => l.split(',')));
  const places = [];
  const place = name => { if (!name) throw new Error('place missing'); const i = places.indexOf(name); return i < 0 ? places.push(name) - 1 : i; };
  const notes = {};
  const sides = readSides(unzip(zip, '*.EV?'))
    .sort((a, b) => a.info.date.localeCompare(b.info.date) || a.id.localeCompare(b.id) || a.batting - b.batting)
    .map(({ id, info, batting, codes }, i) => {
      if (NOTES[`${id}/${batting}`]) notes[i] = NOTES[`${id}/${batting}`];
      const [, month, day] = info.date.split('/').map(Number);
      const [away, home] = [info.visteam, info.hometeam].map(t => place(teams[t]));
      return [month * 100 + day, +info.number, place(parks[info.site]), batting ? away : home, batting ? home : away, batting ? 0 : 1, codes.join(' ')];
    });
  return { year, places, notes, sides };
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const year of process.argv.slice(2)) {
    const season = buildSeason(+year);
    writeFileSync(new URL(`data/${year}.json`, import.meta.url), JSON.stringify(season).replaceAll('],[', '],\n['));
    console.log(year, season.sides.length, 'sides');
  }
}
