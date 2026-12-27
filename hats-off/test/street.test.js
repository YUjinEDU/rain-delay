import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeSchedule, momentOf, tune, told, upNext } from '../js/clock.js';
import { TEXT, stakes, result, firstWord, count, series, josa, waitingFor } from '../js/words.js';
import { eventsAt, streetLayout, drawStill, drawWire, drawRain } from '../js/street.js';
import { boardAt, boardLayout, drawBoard, drawMoving } from '../js/board.js';

globalThis.Path2D = class {}; // the poses are tested here, not the drawing
const { poseOf, density, layout, lower, hasUmbrella, DOME_TOP } = await import('../js/crowd.js');
const games = JSON.parse(readFileSync(new URL('../data/games.json', import.meta.url)));
const schedule = makeSchedule(games), { en, ko } = TEXT;
const noon = Date.UTC(2027, 0, 15, 12);
const where = (now) => { const { n, play, pitch, s } = tune(now, schedule); return { n, play, pitch, s }; };

test('there are 65 games, and the final scores are the ones in the history books', () => {
  assert.equal(games.length, 65);
  const final = (id) => schedule.games.find((g) => g.id === id).beats.at(-1).after.score;
  assert.deepEqual(final('BOS191210160'), [2, 3]);   // https://sabr.org/gamesproj/game/october-16-1912-red-sox-take-advantage-of-snodgrasss-muff/
  assert.deepEqual(final('BOS191210090'), [6, 6]);   // a draw, stopped by darkness: https://en.wikipedia.org/wiki/1912_World_Series
});

test('the clock gives the same moment whatever the time zone', () => {
  const before = where(noon), zone = process.env.TZ;
  for (const tz of ['Asia/Seoul', 'America/New_York', 'Pacific/Kiritimati']) { process.env.TZ = tz; assert.deepEqual(where(noon), before); }
  if (zone === undefined) delete process.env.TZ; else process.env.TZ = zone;
  const [next] = upNext(noon, schedule);
  assert.notEqual(en.time(next.at, 'Asia/Seoul'), en.time(next.at, 'America/New_York')); // but the hour shown is the visitor's
  assert.equal(ko.time(0, 'UTC'), '오전 12:00');
});

test('the clock runs on without a jump over midnight, a summer-time change, the last game and a leap day', () => {
  const loop = Math.ceil(noon / schedule.total) * schedule.total;
  for (const edge of [Date.UTC(2027, 0, 16), Date.UTC(2027, 2, 14, 7), Date.UTC(2028, 1, 29), loop]) {
    for (let now = edge - 3000; now < edge + 3000; now += 7) {
      const a = tune(now, schedule), b = tune(now + 7, schedule);
      const step = b.game.start + b.t - a.game.start - a.t;
      assert.equal(step < 0 ? step + schedule.total : step, 7);
    }
  }
  assert.equal(tune(loop, schedule).n, 0);
  assert.equal(tune(loop - 1, schedule).n, 64);
  assert.equal(tune(-1, schedule).n, 64);
});

test('every beat follows the last one, and the board after a beat is the board before the next', () => {
  for (const g of schedule.games) for (let i = 1; i < g.beats.length; i++) {
    const a = g.beats[i - 1], b = g.beats[i];
    assert.equal(b.at, a.at + a.dur); assert.ok(b.dur > 0 && Number.isInteger(b.dur));
    if (b.type === 'pitch' || b.type === 'play') assert.deepEqual([b.before.score, b.before.outs, b.before.bases], a.type === 'side' || a.type === 'open' ? [b.before.score, 0, ''] : [a.after.score, a.after.outs, a.after.bases], g.id);
  }
});

test('whenever you arrive, something happens within 3 seconds and the board changes within 10', () => {
  // Reads what the page draws, five times a second, through the whole loop. Trembling and idle swaying do not count.
  let board = '', any = '', boardAtMs = 0, anyAt = 0, longest = 0, still = 0;
  for (let now = 0; now < schedule.total; now += 200) {
    const T = tune(now, schedule), { game, beat, s, t } = T, waits = beat.type === 'play' && s >= beat.go && !told(beat, s);
    const B = boardAt(beat, s, game.plays[beat.play], waits), wire = beat.type === 'pitch' ? beat.wire : beat.wire || 0;
    const look = JSON.stringify([B, game.id]), told_ = game.feels.findLast((f) => f.t <= t)?.t, more = [look, told_, wire && s < wire ? s : 0, Math.round(density(T) * 50)].join(); // one step in 50 is a few people walking in or out
    if (look !== board) { longest = Math.max(longest, now - boardAtMs); board = look; boardAtMs = now; }
    if (more !== any) { still = Math.max(still, now - anyAt); any = more; anyAt = now; }
  }
  assert.ok(longest <= 10000, `board still for ${longest}`);
  assert.ok(still <= 3000, `everything still for ${still}`);
});

test('a strikeout is told at once, and the ball does not wander', () => {
  let n = 0;
  for (const g of schedule.games) for (const b of g.beats) if (b.type === 'play' && g.plays[b.play].k === 'strikeout' && g.plays[b.play].m === 'Bx1' && b.legs.length < 2) { n++; assert.equal(b.legs.length, 0); assert.equal(b.tell, b.lead); }
  assert.ok(n > 450);
});

test('a run is never bad news for the side that scored it', () => {
  for (const g of schedule.games) for (const b of g.beats) if (b.type === 'play' && b.play < g.plays.length - 1) {
    const p = g.plays[b.play]; if (b.after.score[p.h] > b.before.score[p.h]) assert.equal(Math.sign(p.v), p.h ? 1 : -1, `${g.id} ${p.en}`);
  }
});

test('the same hour tomorrow is another game', () => {
  for (let day = 1; day <= 7; day++) assert.notEqual(tune(noon, schedule).n, tune(noon + day * 864e5, schedule).n);
});

test('1912: the dropped ball lifts Boston, the catch after it sinks Boston, the last fly wins it', () => {
  const g = schedule.games.find((x) => x.id === 'BOS191210160'), last = g.plays.filter((p) => p.i === 10 && p.h === 1);
  assert.deepEqual(last.map((p) => p.p), ['CBX', 'KBFX', 'BBBCB', 'FX', 'BBBI', 'BFBX']);
  assert.deepEqual(last.map((p) => Math.sign(p.v)), [1, -1, 1, 1, 1, 1]);
  const beat = g.beats.at(-2);
  assert.equal(told(beat, beat.tell - 1), 0); assert.equal(told(beat, beat.tell), 1); assert.equal(told(beat, beat.tell + beat.late + 600), 2);
  assert.equal(firstWord(g.plays.at(-1).en), 'Caught by the right fielder.'); // the win is not given away before the run is home
  assert.equal(firstWord(g.plays.at(-1).ko), '우익수가 잡았어요.');
});

test('good and bad change sides with the half-inning', () => {
  for (const g of games) for (const p of g.plays.slice(0, -1)) {
    if (p.k === 'single' && !p.m.includes('x')) assert.equal(Math.sign(p.v), p.h ? 1 : -1, `${g.id} ${p.en}`);
    if (p.k === 'strikeout' && p.m === 'Bx1') assert.equal(Math.sign(p.v), p.h ? -1 : 1, `${g.id} ${p.en}`);
  }
});

test('the words say what the street wants', () => {
  const g = { home: 'Boston', away: 'New York' }, b = { inning: 10, half: 1, outs: 0, score: [2, 1] };
  assert.equal(stakes(en, g, b), '10th inning. New York leads by 1. Boston has three outs left. The street wants a hit.');
  assert.equal(stakes(en, g, { ...b, half: 0, inning: 3, score: [0, 0] }), '3rd inning. No runs yet. New York bats. The street wants an out.');
  assert.equal(stakes(en, g, { ...b, half: 0, inning: 3, outs: 3, score: [0, 0] }), '3rd inning. No runs yet. The side is out.');
  assert.match(stakes(en, g, { ...b, inning: 11 }), /^11th/);
});

test('a pose depends only on the time and the news, and sinks for bad and rises for good', () => {
  const p = { id: 7, r: 10, x: 0, y: 0, rank: .5, bold: .2, slow: .5, near: .5 }, feel = { t: 100, tension: 0, mood: 0, still: false };
  const good = { ...feel, last: [{ t: 99, v: .9 }] }, bad = { ...feel, last: [{ t: 99, v: -.9 }] };
  assert.deepEqual(poseOf(p, good), poseOf(p, good));
  assert.ok(poseOf(p, good).arms > .9 && poseOf(p, good).hat); assert.ok(poseOf(p, bad).drop > .5 && poseOf(p, bad).up < 0);
  assert.ok(!poseOf(p, { ...good, still: true }).hat.a || Math.abs(poseOf(p, { ...good, still: true }).hat.a) < 1); // no flying hats with reduced motion
  assert.deepEqual(eventsAt(500, 5, () => true), eventsAt(500, 5, () => true));
});

test('the words keep up with the count, and the standing never tells a result early', () => {
  assert.equal(count(en, { balls: 0, strikes: 0 }), ''); assert.equal(count(en, { balls: null, strikes: null }), ''); // not in the record: not told
  assert.equal(count(en, { balls: 1, strikes: 2 }), 'One ball, two strikes.'); assert.equal(count(en, { balls: 0, strikes: 1 }), 'One strike.');
  const n = schedule.games.findIndex((g) => g.id === 'BOS191210160');
  assert.equal(series(en, schedule.games, n), 'Three games each in the World Series. Today decides it.');
  assert.equal(series(en, schedule.games, n, true), 'Boston has won the World Series, 4 to 3.');
  assert.equal(series(en, schedule.games, n - 7), 'The first game of the World Series.');
  assert.equal(series(en, schedule.games, n - 5), 'Boston leads the World Series, 1 to 0.'); // after the drawn game
});

test('Korean: the same moments, in whole sentences of their own', () => {
  const g = { home: 'Boston', away: 'New York' }, b = { inning: 10, half: 1, outs: 0, score: [2, 1], balls: 3, strikes: 2 };
  assert.equal(stakes(ko, g, b), '10회 말. 뉴욕이 1점 앞서 있어요. 보스턴은 아웃 셋이면 끝이에요. 거리에서는 안타를 기다려요.');
  assert.equal(stakes(ko, g, { ...b, half: 0, outs: 2, score: [1, 2] }), '10회 초. 보스턴이 1점 앞서 있어요. 보스턴은 아웃 하나만 더 잡으면 이겨요. 거리에서는 아웃을 기다려요.');
  assert.equal(stakes(ko, g, { ...b, half: 0, inning: 3, outs: 3, score: [0, 0] }), '3회 초. 아직 점수가 없어요. 공수 교대예요.');
  assert.equal(count(ko, b), '3볼 2스트라이크, 풀카운트'); assert.equal(count(ko, { balls: 0, strikes: 1 }), '1스트라이크'); assert.equal(count(ko, { balls: null, strikes: null }), '');
  assert.equal(result(ko, g, { ...b, score: [2, 3] }), '연장 10회까지 가서 3 대 2, 보스턴 승리예요.');
  const n = schedule.games.findIndex((x) => x.id === 'BOS191210160');
  assert.equal(series(ko, schedule.games, n), '월드시리즈 8차전, 3승 3패 동률이에요. 오늘 이기는 팀이 우승해요.');
  assert.equal(series(ko, schedule.games, n, true), '보스턴이 4승 3패로 월드시리즈에서 우승했어요!');
  assert.equal(series(ko, schedule.games, n - 5), '월드시리즈 3차전, 보스턴이 1승으로 앞서 있어요.');
});

test('Korean: every city takes the right particle, in every line the page can say', () => {
  assert.deepEqual(['보스턴', '시카고'].map((c) => josa(c, '이', '가')), ['보스턴이', '시카고가']);
  const said = new Set(games.flatMap((g) => g.plays.map((p) => p.ko)));
  schedule.games.forEach((g, n) => {
    for (const x of [...ko.opening(g), ko.toBat(g.away), series(ko, schedule.games, n), series(ko, schedule.games, n, true)]) said.add(x);
    for (const { after } of g.beats) { said.add(stakes(ko, g, after)); said.add(result(ko, g, after)); }
  });
  const closed = '보스턴|뉴욕|브루클린', open = '필라델피아|시카고|신시내티|클리블랜드', wrong = new RegExp(`(${closed})(가|는|를|와|예요)[ .]|(${open})(이|은|을|과|이에요)[ .]`);
  for (const line of said) { assert.doesNotMatch(line, wrong); assert.doesNotMatch(line, /undefined|null|NaN|  /); assert.match(line, /[.!]$/); }
  assert.ok(said.size > 1000, `${said.size}`);
});

test('only a moment we named has an address', () => {
  assert.equal(momentOf('#1912')[0], 'BOS191210160');
  for (const other of ['', '#', '#now', '#constructor', '#toString', '#__proto__']) assert.equal(momentOf(other), undefined, other);
});

test('a pickoff is a throw to a base, not a runner who goes', () => {
  const plays = games.flatMap((g) => g.plays), said = (k, T) => [...new Set(plays.filter((p) => p.k === k).map((p) => waitingFor(T, p)))].sort();
  assert.equal(plays.filter((p) => p.k === 'pickoff').length, 29);
  assert.deepEqual(said('pickoff', en), ['A throw to first...', 'A throw to second...', 'A throw to third...']);
  assert.deepEqual(said('pickoff', TEXT.ko), ['1루로 견제구를 던져요...', '2루로 견제구를 던져요...', '3루로 견제구를 던져요...']);
  assert.deepEqual(said('caught stealing', en), ['The runner goes...']);
});

test('a window of any size can be drawn', () => {
  // a canvas that refuses what a real one refuses
  const g = new Proxy({}, { set: () => true, get: (_, name) => (...a) => { if (['arc', 'ellipse'].includes(name)) assert.ok(!(a[2] < 0) && !(name === 'ellipse' && a[3] < 0), `${name} ${a}`); return { width: 10 }; } });
  const game = schedule.games[0], beat = game.beats.find((b) => b.type === 'play'), shown = boardAt(beat, beat.tell, game.plays[beat.play], false);
  for (const [W, H, head, textTop] of [[1000, 100, 80, -40], [100, 100, 200, 210], [1, 1, 9, 9], [320, 180, 110, 60], [1440, 900, 70, 765]]) {
    const S = streetLayout(W, H, head, textTop), B = boardLayout(...S.board, en);
    drawStill(g, S, '#fff', .9); drawWire(g, S, 5, .5, 1, false); drawBoard(g, B, game, shown, true); drawMoving(g, B, shown); drawRain(g, S, 5, textTop - 14, false);
    assert.ok(layout(W, S.top, textTop, S.phone).flat().every((p) => p.r > 0));
  }
});

test('rain: umbrellas go up on every screen, and none hides home plate', () => {
  for (const [W, H, head, textTop] of [[1920, 1080, 40, 950], [1440, 900, 40, 780], [844, 390, 80, 300], [390, 844, 50, 640], [320, 568, 50, 400]]) {
    const S = streetLayout(W, H, head, textTop), { board: [x, y, w, h], top, phone } = S, dry = layout(W, top, textTop - (phone ? 4 : 16), phone).flat().filter((p) => p.x > 0 && p.x < W && hasUmbrella(p, S));
    const b = boardLayout(x, y, w, h, en); // b.hy: home plate
    assert.ok(dry.length >= 2, `${dry.length} at ${W}x${H}`);
    for (const p of dry) assert.ok(p.x + 3.3 * p.r < x || p.x - 3.3 * p.r > x + w || p.y - DOME_TOP * p.r > b.hy + b.d * b.q * .2, `${p.y}`);
  }
});

test('rain ends where the words begin', () => {
  let low = 0; const g = new Proxy({}, { set: () => true, get: (_, name) => (...a) => { if (name === 'lineTo' || name === 'moveTo') low = Math.max(low, a[1]); } });
  for (let t = 0; t < 20; t += .1) drawRain(g, streetLayout(1440, 900, 40, 780), t, 766, false);
  assert.ok(low > 700 && low <= 766.01, `${low}`);
});

test('whoever arrives sees hats lifted within half a minute, even when the game is quiet', () => {
  for (const still of [false, true]) for (const w of [390, 1440]) {
    const people = layout(w, w < 500 ? 480 : 573, w < 500 ? 560 : 765, w < 500).flat().map((q) => lower(q, 200)), feel = { t: 100, tension: 0, mood: 0, still, last: [] };
    const up = (here) => people.filter((p) => poseOf(p, { ...feel, here }).hat).length;
    assert.ok(Math.max(...Array.from({ length: 60 }, (_, i) => up(i / 2))) >= 4, `${w} ${still}`);
    assert.equal(up(0), 0); assert.equal(up(12), 0); assert.equal(up(NaN), 0); // it ends, and it is left out at a moment with its own address
  }
});

test('no flying hat reaches the score, the count or the words in the sky', () => {
  for (const [x, y, w, h, bottom] of [[8, 148, 374, 355, 590], [8, 147, 374, 212, 455], [600, 135, 628, 436, 765]]) {
    const board = boardLayout(x, y, w, h, en); let top = Infinity;
    assert.ok(board.lid > y + board.head + board.row);
    for (const p of layout(w + 2 * x, y + h + 2, bottom, w < 500).flat().map((q) => lower(q, board.lid))) for (let s = 0; s < 9; s += .05) {
      const pose = poseOf(p, { t: 100, tension: 1, mood: 0, still: false, last: [{ t: 100 - s, v: 1 }] });
      if (pose.hat) top = Math.min(top, p.y + (pose.hat.y - pose.up - 2) * p.r);
    }
    assert.ok(top > y + board.head + board.row, `${top} on a board ${w} wide`);
  }
});
