// No network here, and no MLB data: these games are made up in the shape MLB's schedule uses.
import test from 'node:test';
import assert from 'node:assert/strict';
import { strings } from '../strings.js';
import { follow, stateOf, tonight, watch } from '../live.js';

const { en, ko } = strings;

const pa = (top, eventType, end = null) => ({ about: { isTopInning: top, isComplete: true }, result: { eventType }, runners: [{ movement: { start: null, end } }] });
const outs = (n, top = true) => Array.from({ length: n }, () => pa(top, 'field_out'));

test('counts outs until a batter reaches base, one side at a time', () => {
  assert.deepEqual(follow([...outs(4), pa(false, 'home_run', 'score'), ...outs(2), pa(true, 'walk', '1B'), ...outs(3)], true), { out: 6, by: 'walk', base: 1 });
  assert.deepEqual(follow([...outs(4), pa(false, 'home_run', 'score')], false), { out: 0, by: 'home_run', base: 'H' });
  assert.deepEqual(follow(outs(27), true), { out: 27, by: null, base: null });
});

test('a third strike that gets away puts the batter on base, and so does a hit on which he is then thrown out', () => {
  assert.deepEqual(follow([...outs(2), pa(true, 'strikeout', '1B')], true), { out: 2, by: 'strikeout', base: 1 });
  assert.deepEqual(follow([...outs(2), pa(true, 'single')], true), { out: 2, by: 'single', base: 1 });
});

test('a turn at bat that is not over yet changes nothing', () => {
  const now = pa(true, undefined); now.about.isComplete = false;
  assert.equal(follow([...outs(5), now], true).out, 5);
});

test('states', () => {
  const at = (game, out, by = null) => stateOf(game, { out, by });
  assert.deepEqual([at('Preview', 0), at('Live', 0), at('Live', 8, 'walk'), at('Final', 27), at('Final', 15)], ['waiting', 'lit', 'dark', 'perfect', 'short']);
});

const NOW = Date.parse('2027-04-10T01:00:00Z');
const game = (gamePk, sport, hours, state, detailedState = state) => ({ gamePk, gameDate: new Date(NOW + hours * 3600e3).toISOString(), status: { abstractGameState: state, detailedState },
  teams: { home: { team: { name: `Home ${gamePk}`, sport: { id: sport } } }, away: { team: { name: `Away ${gamePk}`, sport: { id: sport } } } }, venue: { location: { city: 'Somewhere' } } });
const server = (games, plays) => { const asked = []; return { asked, get: async (path) => { asked.push(path); return path.startsWith('schedule') ? { dates: [{ games }] } : { allPlays: plays[path.match(/\d+/)[0]] }; } }; };

test('two sides per game; a game whose sides are both dark, or that is over, is not asked about again', async () => {
  const s = server([game(1, 1, -1, 'Live'), game(2, 1, -2, 'Live'), game(3, 1, 2, 'Preview'), game(4, 1, -3, 'Final'), game(5, 1, -1, 'Final', 'Postponed'), game(6, 17, -1, 'Live')],
    { 1: outs(5), 2: [pa(true, 'single', '1B'), pa(false, 'walk', '1B')], 4: outs(27) }), seen = new Map();
  const r = await tonight(NOW, seen, s.get);
  assert.equal(r.league, 'mlb');
  assert.deepEqual(r.sides.map((x) => [x.id, x.state, x.out]), [['4-home', 'perfect', 27], ['4-away', 'short', 0], ['2-home', 'dark', 0], ['2-away', 'dark', 0], ['1-home', 'lit', 5], ['1-away', 'lit', 0], ['3-home', 'waiting', 0], ['3-away', 'waiting', 0]]);
  assert.equal(s.asked.length, 4);
  s.asked.length = 0; await tonight(NOW, seen, s.get);
  assert.deepEqual(s.asked.map((p) => p.split('?')[0]), ['schedule', 'game/1/playByPlay']);
});

test('winter leagues when there is no Major League game near, and the next game when there is none at all', async () => {
  assert.equal((await tonight(NOW, new Map(), server([game(6, 17, -1, 'Live')], { 6: [] }).get)).league, 'winter');
  const r = await tonight(NOW, new Map(), server([game(7, 1, 60, 'Preview'), game(8, 1, 50, 'Preview')], {}).get);
  assert.deepEqual([r.sides, r.next], [[], NOW + 50 * 3600e3]);
});

test('a second game with no hour yet is not given one', async () => {
  const later = (hours) => { const g = game(9, 1, hours, 'Preview'); g.status.startTimeTBD = true; return g; };
  assert.deepEqual((await tonight(NOW, new Map(), server([game(3, 1, 2, 'Preview'), later(3)], {}).get)).sides.map((x) => x.tbd), [false, false, true, true]);
  assert.equal((await tonight(NOW, new Map(), server([later(40), game(8, 1, 50, 'Preview')], {}).get)).next, NOW + 50 * 3600e3);
  for (const T of [en, ko]) assert.doesNotMatch(T.state.waiting({ tbd: true, at: NOW }), /\d/);
});

test('one game that cannot be read does not take the others with it', async () => {
  const noRunners = outs(3); delete noRunners[1].runners;
  const games = [game(1, 1, -1, 'Live'), game(2, 1, -1, 'Live')], ids = (r) => r.sides.map((x) => [x.id, x.out]), good = [['1-home', 5], ['1-away', 0]];
  for (const broken of [noRunners, undefined]) {
    const r = await tonight(NOW, new Map(), server(games, { 1: outs(5), 2: broken }).get);
    assert.deepEqual([ids(r), r.missing], [good, 1]);
  }
  const seen = new Map(), refuse = (s, no) => async (path) => { if (path.startsWith(`game/${no}/`)) throw new Error('MLB answered 500'); return s.get(path); };
  await tonight(NOW, seen, server(games, { 1: outs(5), 2: outs(7) }).get);
  const later = await tonight(NOW, seen, refuse(server(games, { 1: outs(6) }), 2));
  assert.deepEqual([ids(later), later.missing], [[['1-home', 6], ['1-away', 0], ['2-home', 7], ['2-away', 0]], 0]); // what was read last still stands
  const final = server([game(1, 1, -4, 'Final'), game(2, 1, -1, 'Live')], { 1: outs(27) }), kept = new Map();
  for (let turn = 0; turn < 3; turn++) { const r = await tonight(NOW, kept, refuse(final, 2)); assert.deepEqual([ids(r), r.missing], [[['1-home', 27], ['1-away', 0]], 1]); } // also when the others are over
  await assert.rejects(tonight(NOW, new Map(), refuse(server(games.slice(0, 1), {}), 1)), /500/);
});

test('a suspended game that is listed under two dates counts once, as the later one', async () => {
  const r = await tonight(NOW, new Map(), server([game(1, 1, -20, 'Live', 'Suspended'), game(2, 1, -1, 'Live'), game(1, 1, -2, 'Live')], { 1: outs(5), 2: outs(1) }).get);
  assert.deepEqual(r.sides.map((x) => [x.id, x.at]), [['1-home', NOW - 2 * 3600e3], ['1-away', NOW - 2 * 3600e3], ['2-home', NOW - 3600e3], ['2-away', NOW - 3600e3]]);
});

test('an hour that has passed is not given as the next one', async () => {
  const late = await tonight(NOW, new Map(), server([game(1, 1, -0.5, 'Preview'), game(2, 1, 2, 'Preview')], {}).get);
  assert.deepEqual(late.sides.map((x) => x.tbd), [true, true, false, false]);
  const undecided = game(3, 1, 40, 'Preview'); undecided.status.startTimeTBD = true;
  assert.equal((await tonight(NOW, new Map(), server([undecided], {}).get)).next, null);
  assert.equal((await tonight(NOW, new Map(), server([], {}).get)).next, undefined);
});

test('with no games on, the calendar is read once an hour', async () => {
  const s = server([game(8, 1, 50, 'Preview')], {}), seen = new Map(), calendars = () => s.asked.filter((p) => p.includes('endDate=2027-07')).length;
  for (let t = 0; t < 119; t++) await tonight(NOW + t * 30e3, seen, s.get);
  assert.equal(calendars(), 1);
  assert.equal((await tonight(NOW + 3600e3, seen, s.get)).next, NOW + 50 * 3600e3);
  assert.equal(calendars(), 2);
});

/** A page that can be hidden and shown again. */
const page = (t) => { globalThis.document = Object.assign(new EventTarget(), { hidden: false }); t.after(() => { delete globalThis.document; }); return () => document.dispatchEvent(new Event('visibilitychange')); };
const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });

test('opening it again does not ask for the calendar again', async (t) => {
  page(t); const asked = [];
  for (let n = 0; n < 5; n++) { const stop = watch(() => {}, assert.fail, async (path) => { asked.push(path); return { dates: [] }; }); await wait(5); stop(); }
  assert.equal(asked.length, 5 + 1);
});

test('closing it stops the asking, even halfway through', async (t) => {
  page(t);
  const s = server([1, 2, 3, 4].map((n) => game(n, 1, -1, 'Live')), { 1: [], 2: [], 3: [], 4: [] }), slow = async (path) => { await wait(20); return s.get(path); };
  const stop = watch(() => assert.fail('shown after closing'), () => assert.fail('failed after closing'), slow, 10);
  await wait(30); stop(); const asked = s.asked.length; await wait(150);
  assert.ok(asked <= 2 && s.asked.length <= asked + 1, `${asked}, then ${s.asked.length}`);
});

test('looking away and back does not shorten the wait after a failure', async (t) => {
  const turn = page(t); let asked = 0, failed = 0;
  const stop = watch(() => {}, () => { failed++; }, async () => { asked++; throw new Error('no'); }, 100);
  await wait(20); for (let i = 0; i < 10; i++) { turn(); await wait(5); }
  assert.deepEqual([asked, failed], [1, 1]);
  await wait(250); stop(); assert.equal(asked, 2);
});
