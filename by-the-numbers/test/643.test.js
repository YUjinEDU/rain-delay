import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parsePlay } from '../../core/core.js';
import { direct } from '../direct.js';
import { project } from '../field.js';
import { picture } from '../picture.js';
import { Rally } from '../rally.js';
import { STRINGS } from '../strings.js';
import { CREDIT } from '../svg.js';
import { asDouble, facts, question, tell } from '../words.js';
import { characters } from '../fonts/characters.js';

const file = (f, as = 'utf8') => readFileSync(new URL('../' + f, import.meta.url), as);
const plays = JSON.parse(file('data/plays.json')), odds = JSON.parse(file('data/odds.json'));
/** The number the page shows for a code, or null if it shows none. */
const count = code => { const q = question(parsePlay(code)); return q && (odds.counts[q.key] ?? (q.sure ? 0 : null)); };
const CODES = [...plays.map(p => p.code), '6-4-3 DP', 'HR', 'K', 'BB', 'HBP', 'BK', 'E6', 'F8', '3U', '5-4-3 TP', 'CS2(26)', 'PO1(13)', 'WP.1-2', 'PB.3-H', 'SB2', 'FC6', 'S7.1-3', 'T9/F9LD.2-H', 'DGR', 'C/E2', 'K+WP.B-1', '7/SF.3-H', 'S', '9(B)4(2)3(1)/LTP/L9S', 'E8/F78D.B-2', 'S9/L89S.2-H;1XH(92642515);B-2', 'K+CS2(26)/DP', 'S8.BXH(8421)', 'PO1(E3).1-2', 'PO1(13).1-2', 'CS2(2E4).1-3', 'FLE2', 'IW', 'DI.1-2', 'OA.1X2(24)', 'SB3;SB2', '3(B)3(1)/LDP', 'E6/G.2-H(E6/TH);B-2(E3/TH)', 'HR/L7D/PASS.2-H;1X2(6)', 'E1/TH', '3E1/G34', 'FC/SH.1-2', 'T8.B-H(E8)', '99', '1/G',
  'NP', 'CS2', 'PO1', 'POCS2', 'CS2(1U34)', 'CS2(134U)', 'PO1(3)', 'PO1(23)', 'PO1(E1)', 'PO1(E2).1-2', 'POCS2(1E3).1-3', 'CSH(E2).3-3', '8/F/DP.1X1', '9(B)2(3)/DP', 'D5/L7LS', 'S5/G5S', 'S/89.1-3(E3/TH3);B-2(TH3)', 'S/G4S/BR.1X2(4)',
  'K+E2/TH1.B-2', 'E3/OBS', 'PO1(E3)/OBS.1-2', 'SBH;SB3;SB2', 'S1/BG', '13/SH.1-2', 'FC.1X2', '7/F7LDF', 'FLE9/F9LDF', 'HR/7L'];

test('says a play in plain words', () => {
  for (const [code, said] of [
    ['NP', 'No play: a new player comes in.'], ['CS2', 'Caught stealing. One out.'], ['PO1', 'Picked off. One out.'], ['8/F/DP.1X1', 'Center fielder catches it. The runner from first is out at first. Two out.'],
    ['D5/L7LS', 'Double to the third baseman.'], ['S5/G5S', 'Infield single to the third baseman.'], ['S6/F78S', 'Single to the shortstop.'], ['S/89.1-3(E3/TH3);B-2(TH3)', 'Single. The batter reaches second.'],
    ['POCS2(1E3).1-3', 'A pickoff throw, and the ball gets away. The runner from first moves up to third.'], ['CS2(2E4)', 'The runner goes, and the ball gets away. The runner from first moves up to second.'], ['K+E2/TH1.B-2', 'Strike three. But the ball gets away, and the batter reaches second.'],
    ['BK', 'Balk: an illegal move by the pitcher.'], ['E3/OBS', "First baseman is in the batter's way."], ['9(B)2(3)/DP', 'Right fielder catches it. Right fielder to the catcher: the runner from third is out at home. Two out.'],
    ['6-4-3 DP', 'Shortstop to second to first. Two out.'], ['F8', 'Center fielder catches it. One out.'], ['HR', 'Home run. Nobody on base, so one run.'], ['HR.1-H', 'Home run. Two runs.'], ['K', 'Strike three. One out.'],
    ['4/LTP.2X2(4);1X1(4)', 'Second baseman catches it. Three outs, one player.'], ['8-3 DP', 'Center fielder catches it. Center fielder to first, before the runner gets back. Two out.'], ['6-4-3 QQ', 'I can\'t read “QQ”. The rest says: Shortstop to second to first. One out.'],
  ]) assert.equal(tell(parsePlay(code)), said);
  assert.match(tell(parsePlay('hello')), /^I can't read “hello”/);
});

test('says the same play in Korean', () => {
  for (const [code, said] of [
    ['CS2', '도루 실패. 한 명 아웃.'], ['PO1', '견제 아웃. 한 명 아웃.'], ['BK', '보크. 투수의 반칙 동작이에요.'], ['E3/OBS', '1루수가 타자의 길을 막았어요.'], ['CS2(2E4)', '주자가 뛰는데 공이 빠져요. 1루 주자가 2루로 가요.'],
    ['6-4-3 DP', '유격수가 2루수에게, 2루수가 1루수에게 던져요. 병살, 두 명 아웃.'], ['F8', '중견수가 타구를 잡아요. 한 명 아웃.'], ['HR', '홈런. 주자가 없어서 한 점이에요.'], ['CS2(26)', '도루 실패. 포수가 유격수에게 던져요. 한 명 아웃.'],
    ['OA.3XH(21)', '주자가 틈을 타서 뛰어요. 포수가 투수에게 던져 3루 주자가 홈에서 아웃돼요. 한 명 아웃.'], ['PO1(E1).1-2', '견제구를 던졌는데 공이 빠져요. 1루 주자가 2루로 가요.'],
    ['6-4-3 QQ', '“QQ” 부분은 읽을 수 없어요. 나머지는 이래요: 유격수가 2루수에게, 2루수가 1루수에게 던져요. 한 명 아웃.'], ['DP', '“DP” 부분은 읽을 수 없어요. 누가 공을 잡았는지 나와 있지 않아요. 6-4-3 DP, F8, K, HR처럼 써 보세요.'],
  ]) assert.equal(tell(parsePlay(code), 'ko'), said);
});

/** Something that should have been in a sentence is missing. */
const HOLE = /undefined|null|NaN|^$|^[ .,:]|  |[.,:]\s*[.,:]|(^|[.:] )(던져|이어져)/;

/** The names of everything in a strings object, down to the last sentence. */
const names = (o, at = '') => Object.entries(o).flatMap(([k, v]) => v && typeof v === 'object' && !Array.isArray(v) ? names(v, `${at}${k}.`) : [at + k]);
test('both languages have every sentence, and neither leaks into the other', () => {
  const { en, ko } = STRINGS;
  assert.deepEqual(names(ko), names(en));
  const said = new Set();
  for (const code of CODES) {
    for (const [which] of facts(parsePlay(code))) said.add(which);
    const words = tell(parsePlay(code), 'ko');
    assert.doesNotMatch(words, /[a-z]/, `${code}: ${words}`);
    assert.doesNotMatch(tell(parsePlay(code)), /[가-힣]/, code);
    for (const text of [words, tell(parsePlay(code))]) assert.doesNotMatch(text, HOLE, `${code}: ${text}`);
  }
  assert.deepEqual(Object.keys(en.say).filter(k => !said.has(k)), [], 'sentences no example above uses');
  // Everything the reader can complain about has a Korean sentence.
  const reader = file('../core/core.js'), whys = [...reader.matchAll(/(?:why: |reject\([^']*?)(['`])((?:\\.|(?!\1).)+)\1/g)].map(m => m[2].replace(/\\'/g, "'").replace(/\$\{.*/, ''));
  assert.ok(whys.length > 15);
  for (const why of [...whys, 'there is no play here']) assert.ok(ko.why(why), why);
  for (const city of [...plays.map(p => p.city), ...Object.values(odds.rare).map(r => r[0])]) assert.match(ko.where(city, '1988-07-17'), /일, [가-힣]+$/, city);
  for (const p of plays) assert.ok(en.titles[p.code] && ko.titles[p.code], p.code);
  assert.equal(ko.where('New York', '1988-07-17'), '1988년 7월 17일, 뉴욕');
  assert.equal(en.where('New York', '1988-07-17'), 'New York, 17 July 1988');
});

test('the fonts can draw every character of the page', () => {
  const latin = characters(file('fonts/NationalPark.woff2', null)), korean = characters(file('fonts/Jua.woff2', null));
  const text = file('strings.js') + file('index.html') + file('data/odds.json') + file('data/plays.json') + JSON.stringify([...file('style.css').matchAll(/content: "(.*?)"/g)].map(m => m[1]));
  for (const c of new Set(text)) if (c !== '\n') assert.ok(latin.has(c) || korean.has(c), `no font has ${c}`);
  for (const c of new Set(text.match(/[가-힣]/g))) assert.ok(korean.has(c), `Jua lacks ${c}`);
});

test('a bare 4-6-3 stays one out, and the double play is offered beside it with its own count', () => {
  for (const [typed, double, code] of [['4-6-3', '4-6-3 DP', '46(1)3/GDP/G4'], ['643', '6-4-3 DP', '64(1)3/GDP/G6'], ['3 6 3', '3-6-3 DP', '36(1)3/GDP/G3'], ['5–4–3', '5-4-3 DP', '54(1)3/GDP/G5']]) {
    const read = parsePlay(typed), offer = asDouble(read);
    assert.deepEqual([read.outs.length, offer.code, offer.outs.length, offer.assumed], [1, double, 2, ['runner on first']]);
    assert.equal(count(double), count(code));
    assert.ok(count(double) > count(typed), typed);
  }
  for (const code of ['4-6-3 DP', '4-6-3 QQ', '6-4', '3-1', 'F8', '64(1)3/GDP', 'K23', 'hello']) assert.equal(asDouble(parsePlay(code)), null, code);
});

test('whatever is typed gets an answer and a picture', () => {
  const bits = ['/', '.', '+', ';', '(', ')', '-', 'X', 'E', 'H', 'B', '1', '2', '3', '6', 'U', ' DP', 'SB2', 'CS2', 'PO1', 'POCS3', 'TH', '/G', 'NP', 'K', 'W', 'S', 'FC', ' ', '#', 'C', '😀', '\ud83d'];
  let seed = 1;
  const pick = n => (seed = seed * 48271 % 2147483647) % n;
  for (let i = 0; i < 4000; i++) {
    let code = CODES[pick(CODES.length)];
    for (let k = pick(3); k >= 0; k--) { const at = pick(code.length + 1); code = code.slice(0, at) + (pick(2) ? bits[pick(bits.length)] + code.slice(at) : code.slice(at + 1)); }
    const read = parsePlay(code);
    for (const lang of ['en', 'ko']) assert.doesNotMatch(tell(read, lang).replace(/“.*?”/s, 'x'), HOLE, code);
    if (read.ok ? read : read.read) question(read.ok ? read : read.read);
    if (i % 40 === 0) assert.doesNotMatch(picture(code), /NaN|undefined/, code);
  }
});

test('every play can be drawn at every moment, by both cameras', () => {
  for (const code of CODES) for (const camera of ['wide', 'tall']) {
    const play = parsePlay(code), scene = direct(play, camera), ids = scene.frame(0).map(s => s.id).join();
    assert.ok(play.ok && scene.end > 1 && scene.end < 16, `${code}: ${scene.end}`);
    assert.equal(scene.touches.length, play.fielders.length, code);
    for (let t = 0; t < scene.end; t += 0.21) {
      const strokes = scene.frame(t);
      assert.equal(strokes.map(s => s.id).join(), ids, `${code} at ${t}`);
      for (const p of Object.values(scene.players)) assert.ok(Math.abs(project(scene.cam, p.at(t).spot)[0] - scene.cam.cx) < scene.cam.cx - 68, `${code} at ${t}: ${p.id} leaves the picture`);
      for (const s of strokes) assert.ok(!/NaN|undefined|Infinity/.test(s.d) && s.width > 0 && s.opacity >= 0 && s.opacity <= 1, `${code} at ${t}: ${s.id} ${s.d}`);
    }
  }
});

test('a pickoff starts with whoever throws it', () => {
  const holders = code => direct(parsePlay(code)).ball.filter(b => b.held).map(b => b.held.id).join('');
  assert.deepEqual(['PO1(13)', 'PO1(23)', 'POCS2(1E3).1-3', 'PO2(E4).2-3', 'CS2(134)', 'CS2(24)'].map(holders), ['13', '123', '13', '14', '134', '124']);
});

test('the window can change shape in the middle of a play', () => {
  const scene = direct(parsePlay('6-4-3 DP')), tall = direct(parsePlay('6-4-3 DP'), 'tall').frame(0).find(s => s.id === 'body8').d;
  assert.notEqual(scene.frame(0).find(s => s.id === 'body8').d, tall);
  scene.look('tall');
  assert.equal(scene.frame(0).find(s => s.id === 'body8').d, tall);
});

test('in 6-4-3 the ball is with 6, then 4, then 3, and the runners are too late', () => {
  const play = parsePlay('6-4-3 DP'), scene = direct(play);
  const holder = t => scene.ball.findLast(b => b.t0 <= t).held?.id;
  assert.deepEqual(scene.touches.map(t => holder(t + 0.01)), ['6', '4', '3']);
  assert.deepEqual(scene.marks.map(m => m.kind), ['X', 'X']);
});

test('a scene that follows another one ends the same as one that does not', () => {
  const old = direct(parsePlay('8-4-3')), end = s => s.frame(s.end).map(x => x.d).join();
  for (const code of CODES) {
    const play = parsePlay(code), alone = direct(play), after = direct(play);
    after.follow(old, old.end);
    assert.notEqual(after.frame(0.1).map(x => x.d).join(), alone.frame(0.1).map(x => x.d).join());
    assert.equal(end(after), end(alone), code);
  }
});

test('the exported picture needs nothing from outside and carries its credit', () => {
  for (const lang of ['en', 'ko']) for (const code of [...CODES, '<script>alert(1)</script>', '"&\'']) {
    const svg = picture(code, 'wide', lang);
    assert.ok(svg.includes(CREDIT) && svg.includes(STRINGS[lang].note) && svg.includes(`lang="${lang}"`), code);
    if (lang === 'ko') assert.match(svg, /<title id="t">[^<]*[가-힣]/, code);
    assert.doesNotMatch(svg, /<script|<foreignObject|<image|@font-face|@import|url\(|\son\w+=|href="[^#]|NaN|undefined/i, code);
    // Well-formed: every tag that opens, closes.
    const open = [];
    for (const [, end, name, self] of svg.matchAll(/<(\/?)(\w+)[^>]*?(\/?)>/g)) if (end) assert.equal(open.pop(), name, code); else if (!self) open.push(name);
    assert.deepEqual(open, [], code);
  }
});

/** Presses the numbers one after another, each "wait" seconds after the one before has the ball. */
const rally = (wait, ...numbers) => {
  const r = new Rally('wide');
  let t = 0.5;
  for (const n of numbers) { r.press(n, t); t = r.chain.at(-1).t + wait; }
  return r.code();
};
test('a live rally: quick hands get two, slow hands get one, no throw gets nobody', () => {
  assert.equal(rally(0.4, 6, 4, 3), '6-4-3 DP');
  assert.equal(rally(0.9, 6, 4, 3), '6-4 FO');
  assert.equal(rally(0.4, 6), 'S6');
  assert.equal(rally(0.2, 8, 3), '8-3 DP');
  assert.equal(rally(0.4, 9), 'F9');
});

test('whatever is pressed, the code it writes can be read back', () => {
  for (const wait of [0, 0.4, 0.8]) for (let a = 1; a < 10; a++) for (let b = 1; b < 10; b++) for (let c = 1; c < 10; c++) {
    const code = rally(wait, a, b, c), read = parsePlay(code);
    assert.ok(read.ok, `${a}${b}${c} after ${wait}: ${code}: ${read.why}`);
  }
});

test('a count is the number of plays of which the sentence is true', () => {
  // Added up from the columns of Retrosheet's plays.csv for the same six seasons, which this reader did not make. S7, E6, SF8 and the last three also ask how the event begins.
  for (const [code, n] of Object.entries({
    '1B': 159998, '2B': 44614, '3B': 5122, HR: 14360, K: 170336, BB: 86677, IBB: 6707, HBP: 7591, SB2: 15948, SB3: 2163, SBH: 104, WP: 8428, PB: 1917, BK: 1834,
    CS2: 7710, PO1: 2330,                                          // the marked columns, less 95 and 1014 where an error let the runner live
    S7: 40521, E6: 2902, SF8: 3136, FC6: 158, 'PO1(23)': 141, 'HR8/IPHR.3-H;2-H;1-H': 3,
  })) assert.equal(count(code), n, code);
  assert.equal(count('6-4-3 DP'), count('64(1)3/GDP/G6'));
  assert.ok(count('6-4-3 DP') > 5000);
  // The files mark these only in some seasons, or the sentence says more than was counted: no number, and never "not once".
  for (const code of ['K/C', 'DGR', 'S5/G5S', 'E6/TH', 'L6', 'NP', 'S7.2-H', 'WP.1-2', '99', 'S.BX2(74)', '8/F/DP.1X1']) assert.equal(count(code), null, code);
  for (const p of plays) assert.ok(p.date < '1950' ? count(p.code) === 0 : count(p.code) >= 1, p.code);
});

test('every play a visitor can make by pressing has a count, if only "never"', () => {
  for (const wait of [0.1, 0.4, 0.8, 1.3]) for (let a = 1; a < 10; a++) for (let b = 1; b < 10; b++) for (let c = 1; c < 10; c++) assert.notEqual(count(rally(wait, a, b, c)), null, rally(wait, a, b, c));
});
