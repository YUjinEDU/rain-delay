// Whole files. One World Series is in test/1912. The rest needs data/raw, which is not in the repository: see check/fetch.sh.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseFile, replay } from '../core.js';
import { compare, missing, sources } from '../check/compare.mjs';

test('the World Series of 1912: every play is read, and every game ends with the score Retrosheet gives in another file', () => {
  const file = f => readFileSync(new URL('1912/' + f, import.meta.url), 'utf8');
  const [, ...expected] = file('scores.csv').trim().split('\n'), games = parseFile(file('1912WS.EVE'));
  assert.equal(games.flatMap(g => g.plays).filter(p => p.play.ok).length, file('1912WS.EVE').match(/^play,/gm).length);
  assert.deepEqual(games.map(g => { const { score } = replay(g); return [g.id, g.away, g.home, score.away, score.home].join(); }).sort(), expected.sort());
  for (const g of games) for (const h of replay(g).halves) assert.ok(h.outs === 3 || h.end === 'home team won', `${g.id}: ${h.half} ${h.inning}`);
});

const GAMES = { 1981: 1394, 1988: 2100, 1998: 2432, 1999: 2428, 2010: 2430, 2012: 2430, ws: 65 };

for (const name of Object.keys(sources)) {
  const absent = missing(name);
  test(`${name}: every play, every half-inning, every score`, { skip: absent.length > 0 && `NOT CHECKED, run check/fetch.sh first. Missing: ${absent.join(', ')}` }, async () => {
    const r = await compare(name);
    assert.deepEqual([r.unread, r.stopped, r.short, r.scoreMismatch, r.notInCsv, r.notInEvents, r.drift], [[], [], [], [], [], [], 0]);
    assert.deepEqual([r.games, r.scores, r.compared], [GAMES[name], GAMES[name], r.plays]);
    for (const what of ['outs', 'bases before', 'bases after', 'score', 'runs', 'errors']) assert.equal(r.differ[what] ?? 0, 0, `${what}: ${r.examples[what]}`);
    for (const game of r.early) assert.match(game, /rain/i, 'a game that stopped early must say why');
  });
}
