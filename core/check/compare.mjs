// Compares this reader with Retrosheet's own parsed files, play by play.
//   node check/compare.mjs [year ...]
// Event files: data/raw/<year>eve.zip and data/raw/ws/<year>WS.EVE.
// Expected results: gameinfo.csv and plays.csv from retrosheet.org/downloads (data/raw/csv/).
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { parseFile, replay } from '../core.js';

const RAW = fileURLToPath(new URL('../../data/raw/', import.meta.url));
export const SEASONS = [1981, 1988, 1998, 1999, 2010, 2012];
export const SERIES = Array.from({ length: 11 }, (_, i) => 1910 + i);

export const sources = {
  ...Object.fromEntries(SEASONS.map(y => [y, { events: [`${RAW}${y}eve.zip`], csv: `${RAW}csv/${y}csvs.zip`, prefix: y }])),
  ws: { events: SERIES.map(y => `${RAW}ws/${y}WS.EVE`), csv: `${RAW}csv/postseason.zip`, prefix: '' },
};
export const missing = name => [...sources[name].events, sources[name].csv].filter(f => !existsSync(f));

const unzip = (...args) => execFileSync('unzip', ['-p', ...args], { maxBuffer: 1 << 30, encoding: 'latin1' });

/** Rows of a CSV inside a zip, as objects. These files have no quoted commas except in names, which are not used. */
async function* rows(zip, file) {
  const child = spawn('unzip', ['-p', zip, file], { stdio: ['ignore', 'pipe', 'inherit'] });
  let names;
  for await (const line of createInterface({ input: child.stdout })) {
    const cells = line.split(',');
    if (!names) names = cells;
    else yield (name => cells[names.indexOf(name)]);
  }
}

export async function compare(name) {
  const { events, csv, prefix } = sources[name];
  const text = events.map(f => f.endsWith('.zip') ? unzip(f, '*.EV?') : readFileSync(f, 'latin1')).join('');
  const games = new Map(parseFile(text).map(g => [g.id, g]));
  const r = { name, games: games.size, plays: 0, unread: [], stopped: [], short: [], early: [], walkoffs: 0, threeOuts: 0,
    scores: 0, scoreMismatch: [], notInCsv: [], notInEvents: [], compared: 0, drift: 0, differ: {}, examples: {}, counts: 0 };

  const mine = new Map();
  for (const g of games.values()) {
    for (const p of g.plays) {
      if (p.play.kind !== 'no play') r.plays++;
      if (!p.play.ok) r.unread.push(`${g.id} line ${p.line}: ${p.play.code} [${p.play.part}] ${p.play.why}`);
    }
    try {
      const played = replay(g);
      mine.set(g.id, played);
      for (const h of played.halves) {
        if (h.end === 'three outs') r.threeOuts++;
        else if (h.end === 'home team won') r.walkoffs++;
        else r[h.end === 'short' ? 'short' : 'early'].push(`${g.id} ${h.half} ${h.inning}, ${h.outs} out: ${g.closing.join("; ")}`);
      }
    } catch (e) { r.stopped.push(e.message); }
  }

  const wanted = name === 'ws' ? id => id.slice(3, 7) >= 1910 && id.slice(3, 7) <= 1920 : () => true;
  const seen = new Set();
  for await (const row of rows(csv, `${prefix}gameinfo.csv`)) {
    const id = row('gid');
    if (!wanted(id) || (name !== 'ws' && !['regular', 'playoff'].includes(row('gametype')))) continue;
    if (name === 'ws' && row('gametype') !== 'worldseries') continue;
    seen.add(id);
    if (!games.has(id)) { r.notInEvents.push(id); continue; }
    const played = mine.get(id);
    if (!played) continue;
    r.scores++;
    if (played.score.away !== +row('vruns') || played.score.home !== +row('hruns'))
      r.scoreMismatch.push(`${id}: ${played.score.away}-${played.score.home}, Retrosheet ${row('vruns')}-${row('hruns')}`);
  }
  for (const id of games.keys()) if (!seen.has(id)) r.notInCsv.push(id);

  const pitchBefore = new Map();
  for (const { steps } of mine.values()) steps.forEach((s, i) => { if (s.pitch === null && i && steps[i - 1].pitch) pitchBefore.set(s, steps[i - 1].before); });

  let id, at, steps;
  const differ = (what, a, b, code) => { if (a !== b) { r.differ[what] = (r.differ[what] ?? 0) + 1; (r.examples[what] ??= []).length < 12 && r.examples[what].push(`${id} ${code}: ${a} | ${b}`); } };
  for await (const row of rows(csv, `${prefix}plays.csv`)) {
    if (row('gid') !== id) { id = row('gid'); at = 0; steps = mine.get(id)?.steps.filter(s => s.pitch === null && games.get(id).plays[s.play].play.kind !== 'no play'); }
    if (!steps || row('event').startsWith('NP')) continue;
    const step = steps[at++], play = step && games.get(id).plays[step.play].play, code = row('event');
    if (!step || play.code.replace(/[#!?]/g, '') !== code.replace(/[#!?]/g, '')) { r.drift++; (r.examples.drift ??= []).length < 12 && r.examples.drift.push(`${id} ${play?.code} | ${code}`); continue; }
    r.compared++;
    const filled = b => +(b !== ''), { before, after } = step;
    differ('outs', `${before.outs}>${after.outs}`, `${row('outs_pre')}>${row('outs_post')}`, code);
    differ('bases before', before.bases.map(Number).join(''), [1, 2, 3].map(b => filled(row(`br${b}_pre`))).join(''), code);
    // Their file empties the bases when an inning or the game is over.
    if (after.outs < 3 && at < steps.length) differ('bases after', after.bases.map(Number).join(''), [1, 2, 3].map(b => filled(row(`br${b}_post`))).join(''), code);
    differ('score', `${before.score.away}-${before.score.home}`, `${row('score_v')}-${row('score_h')}`, code);
    differ('runs', after.score.away + after.score.home - before.score.away - before.score.home, +row('runs'), code);
    for (let f = 1; f < 10; f++) {
      differ('errors', play.errors.filter(e => e.by === f).length, +row(`e${f}`), `${code} e${f}`);
      differ('putouts', play.outs.filter(o => o.by.at(-1) === f).length, +row(`po${f}`), `${code} po${f}`);
    }
    // Their file also guesses a type and a zone where the code gives none; compare only what the code gives.
    if (play.hit) differ('hit type', (play.bunt ? 'B' : '') + { ground: 'G', line: 'L', fly: 'F', pop: 'P' }[play.hit], row('hittype'), code);
    if (play.zone) differ('zone', play.zone.replace('W', ''), row('loc').replace(/[-+]$/, ''), code);
    // The count we build pitch by pitch must be the one the scorer wrote beside the last pitch.
    const { count, pitches } = games.get(id).plays[step.play], last = pitchBefore.get(step);
    if (count && last?.count && play.endsTurn && !/U/.test(pitches)) {
      r.counts++;
      differ('count', `${last.count.balls}-${last.count.strikes}`, `${count.balls}-${count.strikes}`, `${code} ${pitches}`);
    }
  }
  return r;
}

if (import.meta.main) {
  for (const name of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(sources)) console.dir(await compare(name), { depth: 3, maxArrayLength: 40, maxStringLength: 200 });
}
