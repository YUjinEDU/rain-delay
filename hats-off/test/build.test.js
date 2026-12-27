import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { parseFile } from '../../core/core.js';
import { rowsOf, pack, build } from '../tools/build.mjs';

const file = (plays) => ['id,BOS191210160', 'info,visteam,NY1', 'info,hometeam,BOS', ...plays.map((p) => `play,${p}`)].join('\n');
const odds = { win: () => .5, swing: () => .1 };
const words = (plays) => { const [g] = parseFile(file(plays)); return pack(g, rowsOf(g), odds).plays; };

test('a play carries only its own pitches, and none when the file has none', () => {
  const [, a, b, c] = words(['1,0,w,00,X,S8', '1,0,x,01,FK,CS2(2E6)', '1,0,x,02,FK.X,53', '1,0,y,30,,W']);
  assert.deepEqual([a.p, b.p, c.p, c.c], ['FK', 'X', '', '30']);
});

test('sentences say no more than the code', () => {
  const t = words(['1,0,a,00,X,E8/F78D.B-2', '1,0,b,00,X,65(2)3/GDP', '1,0,c,00,X,6', '1,1,d,00,X,HR/7', '1,1,e,00,X,8/F8D']);
  assert.deepEqual(t.map((p) => p.en), ['The center fielder misses the catch! The batter is on second.', 'Two out on one ball.', 'The shortstop gets him. Out.', 'Home run! Boston scores.', 'Caught by the center fielder. Boston wins!']);
  assert.deepEqual(t.map((p) => p.ko), ['중견수가 공을 놓쳤어요! 타자는 2루까지 갔어요.', '공 하나에 아웃 둘, 병살이에요.', '유격수가 타자를 직접 아웃시켰어요.', '홈런이에요! 보스턴이 1점을 냈어요.', '중견수가 잡았어요. 아웃이에요. 보스턴이 이겼어요!']);
});

test('a runner is safe for the reason the code gives, or for none', () => {
  const t = (code, first = 'S8') => words([`1,0,a,00,X,${first}`, `1,0,b,00,X,${code}`, '1,0,c,00,X,8/F8'])[1];
  assert.equal(t('FC5.1X2(5E4);B-1').en, 'They go for the runner. An error! Everybody is safe.');
  assert.equal(t('FC5.1X2(5E4);B-1').ko, '앞 주자를 노리다 실책이 나왔어요! 모두 살았어요.');
  assert.equal(t('FC6.1-2;B-1').en, 'They go for the runner and get nobody. Everybody is safe.');
  assert.equal(t('FC6.1-2;B-1').ko, '앞 주자를 노렸지만 아웃을 못 잡았어요. 모두 살았어요.');
  assert.equal(t('PO1(13E6).1-1').en, 'A throw to first. An error! The runner is safe.');
  assert.equal(t('PO1(13E6).1-1').ko, '1루 견제에서 실책이 나왔어요! 주자는 살았어요.');
  assert.equal(t('PO1(E1).1-3').ko, '1루 견제에서 실책이 나왔어요! 그 틈에 주자가 3루까지 갔어요.');
  assert.equal(t('E6/L6.1-2;B-1').en, 'An error! The batter is safe at first.'); // the code does not say that he dropped it
});

const raw = new URL('../../data/raw/ws/1920WS.EVE', import.meta.url);
test('data/games.json is what the tools make from the event files', { skip: !existsSync(raw) && 'NOT CHECKED: data/raw/ws is not here; see core/check/fetch.sh' }, () => {
  assert.equal(readFileSync(new URL('../data/games.json', import.meta.url), 'utf8'), JSON.stringify(build()));
});
