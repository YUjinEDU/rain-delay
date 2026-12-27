import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { strings, josa } from '../strings.js';
import { readSeason, cardText, isPerfect, aliveAfter } from '../show.js';
import { glyphs } from './glyphs.mjs';

const { en, ko } = strings, here = path => new URL(path, import.meta.url);
const seasons = [1988, 2010, 2012].map(y => readSeason(JSON.parse(readFileSync(here(`../data/${y}.json`)))));

test('both languages have the same words, of the same kind', () => {
  const shape = o => Object.fromEntries(Object.keys(o).sort().map(k => [k, typeof o[k] === 'object' ? shape(o[k]) : typeof o[k]]));
  assert.deepEqual(shape(ko), shape(en));
});

test('every word the page asks for exists', () => {
  const page = readFileSync(here('../index.html'), 'utf8'), code = ['main.js', 'show.js', 'tonight.js'].map(f => readFileSync(here(`../${f}`), 'utf8')).join('\n');
  const asked = [...page.matchAll(/data-(?:t|label)="(\w+)"/g), ...code.matchAll(/\bT\.(\w+)/g)].map(m => m[1]);
  assert.ok(asked.length > 60);
  for (const name of asked) assert.ok(name in en, name);
});

test('the fonts can draw every character', () => {
  const front = readFileSync(here('../../index.html'), 'utf8'), words = [...new Set(readFileSync(here('../strings.js'), 'utf8') + front)].filter(c => c >= ' '), hangul = c => c >= '\uac00' && c <= '\ud7a3', font = name => glyphs(here(`../fonts/${name}.woff2`));
  const accents = Array.from({ length: 0x40 }, (_, i) => String.fromCharCode(0xc0 + i)); // team names in the live feed: Águilas, Cañeros
  for (const [name, needs] of [
    ['korean-400', words.filter(hangul)], ['korean-600', words.filter(hangul)], ['jost', [...words.filter(c => !hangul(c)), ...accents]],
    ['dohyeon', [...[...front.matchAll(/<h[12]>.*?<span lang="ko">(.*?)<\/span>/g)].map(m => m[1]).join('').replaceAll(' ', ''), ...ko.name, ...ko.question, ...ko.choice(1234567890).replaceAll(',', '')]],
  ]) { const has = font(name); assert.deepEqual(needs.filter(c => !has.has(c.codePointAt(0))), [], `${name}: run fonts/cut.sh again`); }
});

test('Korean: names, particles, and no English left in a sentence', () => {
  assert.equal(josa('뉴욕', '이', '가') + josa('디트로이트', '이', '가') + josa('뉴욕', '을', '를') + josa('시애틀', '을', '를'), '이가을을');
  const detroit = seasons[1].sides.find(s => s.note);
  assert.equal(ko.who(detroit), '디트로이트(홈팀)가 클리블랜드를 상대로 던졌어요');
  assert.equal(ko.whereYear(detroit, 2010), '디트로이트, 2010년 6월 2일');
  assert.equal(ko.words('S3/G34-/R1'), '1루수 쪽 안타. 타자가 1루까지 갔어요.');
  assert.equal(ko.words('63/G6M'), '유격수 쪽 땅볼. 1루에서 아웃.');
  assert.equal(ko.words('D8/L78D+'), '가운데 외야로 간 2루타. 타자가 2루까지 갔어요.');
  for (const { sides } of seasons) for (const s of sides) {
    const { end, words } = cardText(s, { over: true }, ko);
    for (const line of [ko.where(s), ko.who(s), end, words, s.out && ko.fell(s)]) assert.doesNotMatch(line || '', /undefined|[A-Za-z]/, line);
  }
});

test('Korean: the particle after a direction, a fielder or a team fits the last letter', () => {
  assert.deepEqual(['HR/F7', 'HR/F8', 'HR/F9'].map(ko.words), ['왼쪽으로 친 홈런.', '가운데로 친 홈런.', '오른쪽으로 친 홈런.']);
  const lines = new Set(seasons.flatMap(({ sides }) => sides.flatMap(s => [ko.who(s), ...s.codes.map(ko.words)])));
  for (const line of lines) for (const [, last, particle] of line.matchAll(/([가-힣])(으로|로|이|가|을|를)(?= )/g)) {
    const end = (last.charCodeAt(0) - 0xac00) % 28, open = !end || (end === 8 && particle.endsWith('로'));
    if (/[으로를을]/.test(particle) || line.includes(`팀)${particle}`)) assert.equal(/^(로|가|를)$/.test(particle), open, line);
  }
  for (const { sides } of seasons) for (const s of sides) assert.match(ko.who(s), (ko.city(s.pitching).at(-1).charCodeAt(0) - 0xac00) % 28 ? /팀\)이 / : /팀\)가 /);
});

test('one city against itself is two teams', () => {
  const same = seasons.flatMap(s => s.sides).filter(s => s.pitching === s.batting);
  assert.ok(same.length > 0);
  for (const s of same) { assert.match(en.who(s), /pitching to the other [A-Z].* team/); assert.match(ko.who(s), /의 다른 팀을 상대로/); }
});

test('English sentences about plays', () => {
  assert.equal(en.words('S3/G34-/R1'), 'A single fielded by the first baseman. The batter got to first base.');
  assert.equal(en.words('63/G6M'), 'Ground ball to the shortstop. Out at first.');
  assert.equal(en.words('13/L13+'), 'Out, pitcher to first baseman.');
  assert.equal(en.words('D8/L78D+'), 'A double to center field. The batter got to second base.');
  for (const { sides } of seasons) for (const code of new Set(sides.flatMap(s => s.codes))) assert.doesNotMatch(en.words(code), /undefined/, code);
});

test('the opening is short, names the thing, and does not give the answer away', () => {
  const told = `${en.rule} ${en.scene(2010, 4860)}`;
  assert.ok(told.split(' ').length <= 45, `${told.split(' ').length} words`);
  assert.match(told, /perfect game/); assert.match(ko.rule, /퍼펙트게임/);
  assert.doesNotMatch(told, /rare|\b2\b|two/i);
  assert.equal(aliveAfter(seasons[1].sides, 26).filter(s => isPerfect(s)).length, 2);
});

test('the rule is true of every game: it does not say that a team needs 27 outs to finish one', () => {
  assert.equal(en.rule, 'In a full game a team puts out 27 batters. If nobody reaches base, that is a perfect game.');
  assert.match(ko.rule, /꽉 채우면/);
  for (const line of [en.whole, ko.whole]) assert.doesNotMatch(line, /game|경기/);
});

test('a season with no perfect game, one, and more', () => {
  assert.deepEqual([0, 1, 3].map(n => en.tally(n, 4860)), ['No perfect game in 4,860 tries', 'One perfect game in 4,860 tries', 'Three perfect games in 4,860 tries']);
  assert.equal(ko.tally(0, 4860), '4,860번 중 퍼펙트게임 0번');
});

test('the end says what was guessed and what happened', () => {
  assert.equal(en.guessed(20, 2), 'You guessed 20. It was 2.');
  assert.equal(en.guessed(2, 2), 'You guessed 2, and you were right!');
  assert.equal(ko.guessed(200, 2), '200개라고 하셨죠. 실제로는 2개였어요.');
});
