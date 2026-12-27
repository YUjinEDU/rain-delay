// A made-up evening, in the shape MLB's schedule uses. No real games and no network here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { tonight } from '../live.js';
import { places, changes, inOrder, bestRun, isLit, headline } from '../tonight.js';
import { strings } from '../strings.js';

const NOW = Date.parse('2027-04-10T01:00:00Z');
const pa = (top, eventType, end = null) => ({ about: { isTopInning: top, isComplete: true }, result: { eventType }, runners: [{ movement: { start: null, end } }] });
const outs = (n, top) => Array.from({ length: n }, () => pa(top, 'field_out'));
const game = (gamePk, hours, state) => ({ gamePk, gameDate: new Date(NOW + hours * 3600e3).toISOString(), status: { abstractGameState: state, detailedState: state },
  teams: { home: { team: { name: `Harbor ${gamePk}`, sport: { id: 1 } } }, away: { team: { name: `Valley ${gamePk}`, sport: { id: 1 } } } }, venue: { location: { city: 'Somewhere' } } });
const evening = (plays, games) => async path => (path.startsWith('schedule') ? { dates: [{ games }] } : { allPlays: plays[path.match(/\d+/)[0]] });
const games = [game(1, -2, 'Live'), game(2, -1, 'Live'), game(3, 3, 'Preview')];

const seen = new Map();
const first = await tonight(NOW, seen, evening({ 1: [...outs(12, true), ...outs(4, false)], 2: [...outs(3, true), pa(false, 'walk', '1B')] }, games));
const then = await tonight(NOW + 30e3, seen, evening({ 1: [...outs(13, true), ...outs(4, false), pa(false, 'double', '2B')], 2: [...outs(3, true), pa(false, 'walk', '1B')] }, games));

test('lit first, the longest run at the front; then dark, then waiting', () => {
  assert.deepEqual(inOrder(first.sides).map(s => [s.id, s.out]), [['1-home', 12], ['1-away', 4], ['2-home', 3], ['2-away', 0], ['3-home', 0], ['3-away', 0]]);
  assert.equal(bestRun(then.sides).team, 'Harbor 1');
  assert.equal(bestRun(then.sides.filter(s => !isLit(s))), undefined);
});

test('between two updates: one more out, one that goes dark, and nothing for the rest', () => {
  assert.deepEqual([...changes(first.sides, then.sides)].map(([id, old]) => [id, old.out]), [['1-home', 12], ['1-away', 4]]);
  assert.equal(changes(first.sides, first.sides).size, 0);
  assert.equal(changes([], first.sides).size, 0);
});

test('nobody stands on anybody, the lit are the largest, and a small screen gets a taller wall instead of tiny fields', () => {
  for (const n of [1, 6, 10, 30]) for (const [w, h] of [[390, 345], [844, 300], [1440, 690]]) {
    const sides = Array.from({ length: n }, (_, i) => ({ ...first.sides[i % 6], id: `${i}` })), { at, height } = places(sides, w, h);
    const boxes = sides.map(s => { const [x, y, size] = at.get(s.id); return [x - size * 0.644, y - size / 2, x + size * 0.644, y + size / 2 + 38, size, isLit(s)]; });
    boxes.forEach((a, i) => {
      assert.ok(a[0] >= 0 && a[1] >= 0 && a[2] <= w && a[3] <= Math.max(h, height) && a[4] >= 48, `${n} sides, ${w}x${h}`);
      for (const b of boxes.slice(i + 1)) assert.ok(a[0] >= b[2] || b[0] >= a[2] || a[1] >= b[3] || b[1] >= a[3], `${n} sides, ${w}x${h}`);
    });
    const smallestLit = Math.min(...boxes.filter(b => b[5]).map(b => b[4])), biggestDark = Math.max(0, ...boxes.filter(b => !b[5]).map(b => b[4]));
    assert.ok(smallestLit > biggestDark);
  }
});

test('words for every state, in both languages, even for an event we do not know', () => {
  const extra = [{ ...first.sides[0], state: 'perfect', out: 27 }, { ...first.sides[0], state: 'short', out: 15 }, { ...first.sides[0], state: 'dark', out: 2, by: 'something_new', base: 1 }];
  for (const T of Object.values(strings)) for (const s of [...first.sides, ...then.sides, ...extra]) for (const line of [T.state[s.state](s), T.tell(s)]) assert.doesNotMatch(line, /undefined|null|Invalid|_/, line);
  assert.equal(strings.en.run(19, 'San Juan'), '19 in a row: San Juan');
  assert.match(strings.en.tell(extra[2]), /Lights out at batter 3: reached base\.$/);
});

test('27 in a row is a perfect game only when the game is over', () => {
  const side = (state, out) => ({ ...first.sides[0], state, out }), line = (s, T) => headline({ sides: [s], missing: 0 }, T);
  for (const T of Object.values(strings)) for (const n of [27, 28, 31]) {
    assert.doesNotMatch(line(side('lit', n), T), /perfect|퍼펙트/i);
    assert.match(line(side('perfect', n), T), /perfect game|퍼펙트게임/i);
  }
  assert.equal(strings.en.longest(27), 'Longest run: 27 of 27');
  for (const T of Object.values(strings)) assert.doesNotMatch(T.longest(29), /27/);
});

test('the line gives an hour only when there is one to give', () => {
  const dark = { ...first.sides[0], state: 'dark', by: 'walk' }, waiting = (at, tbd) => ({ ...first.sides[4], at, tbd }), { en, ko } = strings;
  const at = NOW + 3 * 3600e3, passed = waiting(NOW - 60e3, true);
  for (const T of [en, ko]) {
    assert.equal(headline({ sides: [dark, passed, waiting(at, false)], missing: 0 }, T), T.allDark(at));
    assert.equal(headline({ sides: [passed, waiting(at, false)], missing: 0 }, T), T.notYet(at));
    for (const sides of [[dark, passed], [passed], [dark]]) assert.doesNotMatch(headline({ sides, missing: 0 }, T), /\d/);
    for (const next of [null, undefined]) assert.doesNotMatch(headline({ sides: [], next, missing: 0 }, T), /\d/);
    assert.notEqual(headline({ sides: [dark, passed], missing: 0 }, T), headline({ sides: [dark], missing: 0 }, T)); // a game is still to come
    assert.equal(headline({ sides: [dark], missing: 1 }, T), T.failed); // the one we know nothing about may still be lit
  }
});
