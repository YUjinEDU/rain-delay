import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, cpSync, mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { reaches, play, facts } from '../codes.js';
import { readSides, buildSeason } from '../build_season.mjs';
import { parsePlay } from '../../core/core.js';
import { readSeason, aliveAfter, isPerfect, makeShow, slots, cardText, hintText, startFrom, frontBox, hintBox, meets } from '../show.js';
import { pose, BASES } from '../field.js';
import { strings } from '../strings.js';

const raw = year => JSON.parse(readFileSync(new URL(`../data/${year}.json`, import.meta.url)));
const seasons = Object.fromEntries([1988, 2010, 2012].map(y => [y, readSeason(raw(y))]));
const name = s => `${s.city} ${s.date} batter ${s.out} ${s.codes.at(-1)}`;

const T = strings.en;

test('survivors after 3, 9, 15 ... batters', () => {
  const expected = {
    1988: { 0: 4200, 3: 1252, 9: 154, 15: 21, 18: 7, 21: 4, 24: 2, 27: 1 },
    2010: { 0: 4860, 3: 1436, 9: 159, 15: 13, 18: 6, 21: 4, 24: 4, 25: 3, 26: 3, 27: 2 },
    2012: { 0: 4860, 3: 1447, 9: 166, 15: 16, 18: 6, 21: 3, 24: 3, 27: 3 },
  };
  for (const [year, marks] of Object.entries(expected))
    for (const [batter, n] of Object.entries(marks)) assert.equal(aliveAfter(seasons[year].sides, +batter).length, n, `${year} after ${batter}`);
});

test('the last four of 2010', () => {
  assert.deepEqual(aliveAfter(seasons[2010].sides, 24).map(name), [
    'Oakland 509 batter null 63/G6', 'Miami 529 batter null 53/G56', 'Detroit 602 batter 27 S3/G34-/R1', 'Philadelphia 710 batter 25 D8/L78D+']);
  assert.deepEqual(seasons[2010].sides.filter(isPerfect).map(s => [s.city, s.date]), [['Oakland', 509], ['Miami', 529]]);
  assert.deepEqual(seasons[2010].sides.filter(s => s.note).map(s => [s.city, s.date, s.out]), [['Detroit', 602, 27]]);
});

test('no side in these seasons was still perfect when its game stopped early', () => {
  for (const { sides } of Object.values(seasons)) assert.equal(sides.filter(s => s.out === null && !isPerfect(s)).length, 0);
});

test('a side that is perfect through a shortened game goes dark, and is not perfect', () => {
  const file = ['id,X', 'info,date,2000/01/01', ...Array(15).fill('play,1,0,a,00,X,63/G6'), 'play,1,1,b,00,X,S8/L8'].join('\n');
  const [visitorsBat] = readSides(file);
  const season = readSeason({ year: 2000, places: ['A'], sides: [[101, 0, 0, 0, 0, 1, visitorsBat.codes.join(' ')]] });
  assert.equal(season.sides[0].out, null);
  assert.equal(isPerfect(season.sides[0]), false);
  assert.equal(aliveAfter(season.sides, 14).length, 1);
  assert.equal(aliveAfter(season.sides, 15).length, 0);
});

test('who reached base', () => {
  for (const c of ['S8/G4M', 'D7/F7LD+', 'DGR/F9LD+', 'T9/F89XD+', 'HR/F7D', 'W', 'IW', 'HP', 'E6/G6', '3E1/G34', 'K+WP.B-1', 'C/E2.B-1', 'S8.BX2(84)', 'S', 'E5/G.BX2(64)'])
    assert.equal(reaches(c), true, c);
  for (const c of ['63/G6M', '8!/F78XD+', 'K', 'K23', '43', '3/G3', 'E6/TH1/G6.BX1(3)']) assert.equal(reaches(c), false, c);
  for (const c of ['NP', 'SB2', 'CS2(26)', 'WP.1-2', 'FLE5/P5F', 'DI.1-2']) assert.equal(reaches(c), null, c);
  assert.throws(() => reaches('ZZ'));
});

test('the base in the drawing and in the words is the one the batter got to', () => {
  assert.equal(play('S8/G6MD.BX2(8E4)').base, 2); // thrown out only on paper: the throw was missed
  assert.equal(play('S8.BX2(84)').base, 1);
  assert.equal(play('K+PB.B-2(E2/TH1)').base, 2);
  assert.match(T.words('K+PB.B-2(E2/TH1)'), /second base/); assert.match(strings.ko.words('K+PB.B-2(E2/TH1)'), /2루/);
  const said = ['', 'first base', 'second base', 'third base', 'home'];
  for (const c of new Set(Object.values(seasons).flatMap(s => s.sides.map(x => x.codes.at(-1)))).values()) if (reaches(c)) {
    const move = parsePlay(c).moves.find(m => m.from === 'B'), { base, leavesPark } = play(c); // the scorebook's own reading, made apart from this one
    if (move && !move.out) assert.equal(base, move.to === 'H' ? 4 : +move.to, c);
    for (const b of said.slice(1)) if (T.words(c).includes(`batter got to ${b}`) || T.words(c).includes(`reached ${b}`)) assert.equal(b, said[base], c);
    assert.equal(leavesPark, /^HR?[/.]|^HR?$/.test(c) && !c.includes('IPHR'), c);
  }
});

test('a home run leaves the park, unless the batter ran all the way', () => {
  const far = c => Math.max(...[0.3, 0.45, 0.6, 0.75].map(k => Math.hypot(...pose(play(c), k).ball)));
  assert.ok(far('HR/F8') > 100); assert.ok(far('HR/IPHR/F8') < 100);
  assert.deepEqual(pose(play('HR/IPHR/F8'), 1).batter, BASES[4]);
});

test('the drawing agrees with the result', () => {
  for (const c of ['13/L13+', '43/BP4+']) assert.ok(pose(play(c), 0.6).ball[0] !== pose(play(c), 0.8).ball[0], `${c} shows the throw`);
  const codes = new Set(Object.values(seasons).flatMap(s => s.sides.flatMap(x => x.codes)));
  for (const c of codes) {
    const p = play(c), end = pose(p, 1);
    for (let k = 0; k <= 1; k += 0.1) assert.ok(pose(p, k).ball.every(Number.isFinite), c);
    if (reaches(c)) { assert.deepEqual(end.batter, BASES[p.base], c); assert.ok(facts(c).name, c); } else assert.equal(end.batter, null, c);
  }
});

test('the show: 60 to 90 seconds, calendar order at the end, everyone on the wall', () => {
  for (const [w, h] of [[1440, 740], [390, 590]]) for (const season of Object.values(seasons)) {
    const show = makeShow(season, w, h, T);
    assert.ok(show.lasts >= 60 && show.lasts <= 90, `${season.year} lasts ${show.lasts}`);
    for (const s of season.sides) assert.equal(show.darkAt[s.i] === Infinity, isPerfect(s), name(s));
    for (const act of show.acts) if (act.kind !== 'open') for (const i of act.layout.ids) {
      const [x, y, size] = act.layout.at.get(i);
      assert.ok(x > 0 && x < w && y - size / 2 > -1 && y + size / 2 < h + 1, `${season.year} ${act.kind} ${act.batter}`);
    }
    const last = show.acts.filter(a => a.kind === 'spotlight' && a.batter === 27).map(a => a.star);
    assert.deepEqual(last, [...last].sort((a, b) => a - b));
  }
});

test('the fields that stayed lit can be seen at the end, however low the screen', () => {
  for (const [w, h] of [[667, 60], [740, 45], [568, 20], [320, 200], [844, 180]]) {
    const { finishers, at } = makeShow(seasons[2010], w, h, T).acts.at(-1).layout;
    for (const i of finishers) assert.ok(at.get(i)[2] >= 24, `${at.get(i)[2]} at ${w}x${h}`);
  }
});

test('the address: a value that makes no sense is left out', () => {
  const from = query => startFrom(new URLSearchParams(query), [2010, 1988, 2012], [0, 2, 20, 200]);
  assert.deepEqual(from(''), { year: 2010, time: null, guess: null });
  assert.deepEqual(from('year=1988&at=60&guess=20'), { year: 1988, time: 60, guess: 20 });
  assert.deepEqual(from('at=0&guess=0'), { year: 2010, time: 0, guess: 0 });
  for (const query of ['year=abc&at=abc&guess=abc', 'year=1900&at=&guess=', 'at=%20&guess=7', 'at=Infinity']) assert.deepEqual(from(query), { year: 2010, time: null, guess: null }, query);
});

test('neither the card nor the hint tells the future of a field that is still lit', () => {
  for (const season of Object.values(seasons)) {
    const show = makeShow(season, 390, 590, T);
    for (let time = 0; time < show.lasts; time += 0.7) for (const s of season.sides) {
      const known = show.known(s.i, time), told = cardText(s, known, T);
      assert.equal(known.over, show.darkAt[s.i] <= time);
      if (known.over) { assert.equal(told.code, s.codes.at(-1)); continue; }
      assert.deepEqual(Object.keys(told), ['end'], 'no code, no words, no note');
      assert.equal(hintText(s, known.over, T), `${T.where(s)}. Still lit.`);
      assert.ok(told.end.endsWith('Still lit.') && known.outs < (s.out ?? 28) && known.outs <= show.actAt(time).batter, told.end);
    }
    for (const s of season.sides) assert.equal(cardText(s, show.known(s.i, show.lasts), T).code, s.codes.at(-1));
  }
  const show = makeShow(seasons[2010], 390, 590, T), philadelphia = seasons[2010].sides.find(s => s.out === 25);
  assert.deepEqual(cardText(philadelphia, show.known(philadelphia.i, 30), T), { end: '14 batters out in a row. Still lit.' });
});

test('fields on the full wall do not sit on top of each other', () => {
  const places = slots(4860, 1440, 740);
  assert.equal(places.length, 4860);
  assert.equal(new Set(places.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`)).size, 4860);
  // The labelled ones in front, with their labels, and the tour with its hint. About 345 and 525 are the wall's height on a phone screen of 664 and 844.
  for (const T of Object.values(strings)) for (const [w, h] of [[390, 345], [390, 525], [1440, 690]]) for (const season of Object.values(seasons)) {
    const { near, finishers, tour, at } = makeShow(season, w, h, T).acts.at(-1).layout, at0 = `${season.year} at ${w}x${h}`;
    const front = [...near, ...finishers].map(i => [T.where(season.sides[i]), frontBox(season.sides[i], at.get(i), T)]);
    assert.equal(front.length, aliveAfter(season.sides, 21).length);
    assert.equal(tour.length, 12, at0);
    front.forEach(([a, box], n) => {
      assert.ok(box[0] >= 0 && box[1] >= 0 && box[2] <= w && box[3] <= h, `${a} is cut off, ${at0}`);
      for (const [b, other] of front.slice(n + 1)) assert.ok(!meets(box, other), `${a} on ${b}, ${at0}`);
      for (const i of tour) assert.ok(!meets(box, hintBox(season.sides[i], at.get(i), w, h, T)), `${a} under the tour, ${at0}`);
    });
  }
});

test('the script runs in a folder with a space in its name', () => {
  const folder = join(mkdtempSync(join(tmpdir(), 'wall-')), 'my games');
  for (const file of ['build_season.mjs', 'codes.js', 'parks.csv', 'package.json']) cpSync(fileURLToPath(new URL(`../${file}`, import.meta.url)), join(folder, file));
  const { status, stderr } = spawnSync(process.execPath, [join(folder, 'build_season.mjs'), '1900'], { encoding: 'utf8' });
  rmSync(join(folder, '..'), { recursive: true });
  assert.equal(status, 1); assert.match(stderr, /1900eve\.zip/); // it looked for the file, instead of ending without a word
});

const zip = new URL('../../data/raw/2010eve.zip', import.meta.url);
test('data/2010.json is what the script makes from the Retrosheet file', { skip: !existsSync(zip) && 'data/raw/2010eve.zip is not here' }, () => {
  assert.deepEqual(JSON.parse(JSON.stringify(buildSeason(2010))), raw(2010));
});
