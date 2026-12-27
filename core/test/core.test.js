import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseFile, parsePlay, replay } from '../core.js';
import { built } from '../build.mjs';

/** One line per play: who touched it; who was out, where, by whom; who moved. */
const brief = code => {
  const p = parsePlay(code);
  assert.ok(p.ok, `${code}: ${p.part} ${p.why}`);
  return [p.kind, p.fielders.join(''), p.outs.map(o => `${o.runner}x${o.at ?? o.how ?? '?'}:${o.by.join('')}`).join(' '),
    p.moves.map(m => `${m.from}-${m.to}`).join(' ')].join(' | ');
};

test('core.js is the build of src/core.ts', () => {
  assert.equal(readFileSync(new URL('../core.js', import.meta.url), 'utf8'), built());
});

test('reads who touched it, who was out and who moved', () => {
  for (const [code, want] of Object.entries({
    '64(1)3/GDP/G6': 'out | 643 | 1x2:64 Bx1:43 | ',
    '8/F78': 'out | 8 | Bxcaught:8 | ',
    '3/G.2-3': 'out | 3 | Bx1:3 | 2-3',
    '6': 'out | 6 | Bx?:6 | ',                                                  // caught or run to first: the code does not say
    '143/G1': 'out | 143 | Bx1:143 | ',
    '54(1)/FO/G5.3-H;B-1': 'out | 54 | 1x2:54 | 3-H B-1',
    '5(2)/FO/G5': 'out | 5 | 2x3:5 | B-1 1-2',                                  // the forced runner is not written out
    '54(1)2(3)/DP/G56S.B-1': 'out | 542 | 1x2:54 3xH:42 | B-1',
    '8(B)84(2)/LDP/L8': 'out | 84 | Bxcaught:8 2x2:84 | ',                      // doubled off the base he left
    '9(B)2(3)/DP': 'out | 92 | Bxcaught:9 3xH:92 | ',                           // the catcher waits at home, not at third
    '7(B)5(2)/SF/DP.3-H': 'out | 75 | Bxcaught:7 2x3:75 | 3-H',
    '1(B)16(2)63(1)/LTP/L1': 'out | 163 | Bxcaught:1 2x2:16 1x1:63 | ',
    'S8/L.2-H;1-3': 'single | 8 |  | 2-H 1-3 B-1',
    'S7/L7LD.3-H;2-H;BX2(7E4)': 'single | 74 |  | 3-H 2-H B-2',                 // an error undoes the out
    'S8/L8+.BX3(865)(E8)': 'single | 865 | Bx3:865 | ',                         // unless it stands apart
    'S8/L78.BX2(8434)': 'single | 8434 | Bx2:8434 | ',
    'E8/F78D.B-2': 'error | 8 |  | B-2',
    'FC5/G5.3XH(52)': 'fielders choice | 52 | 3xH:52 | B-1',
    'HR/F78XD.2-H;1-H': 'homer |  |  | 2-H 1-H B-H',
    'K': 'strikeout | 2 | Bxstrikes:2 | ',
    'K23': 'strikeout | 23 | Bx1:23 | ',
    'K+WP.B-1': 'strikeout |  |  | B-1',
    'K+CS2(26)/DP': 'strikeout | 26 | Bxstrikes:2 1x2:26 | ',
    'K/DP.1X2(26)': 'strikeout | 26 | Bxstrikes:2 1x2:26 | ',
    'W.1X3(CS3(15))': 'walk | 15 | 1x3:15 | B-1',
    'POCS2(1361)': 'picked off stealing | 1361 | 1x2:1361 | ',
    'PO1(E3).1-2': 'pickoff | 3 |  | 1-2',
    'CS2(2E4).1-3': 'caught stealing | 24 |  | 1-3',
    'CS2(2E4)': 'caught stealing | 24 |  | 1-2',
    'SB3;SB2': 'steal |  |  | 2-3 1-2',
    'C/E2.1-2': 'interference |  |  | 1-2 B-1',
    'FLE5/P5F': 'foul error | 5 |  | ',
    'WP.3-H(NR)(UR)#': 'wild pitch |  |  | 3-H',
  })) assert.equal(brief(code), want, code);
});

test('reads hit type, zone, bunt, errors and what the play needs', () => {
  const p = parsePlay('S4/BG34S-.2-H(E4/TH)(UR)(NR);1-3;B-2');
  assert.deepEqual([p.hit, p.bunt, p.zone, p.needs], ['ground', true, '34S', [1, 2]]);
  assert.deepEqual(p.errors, [{ by: 4, how: 'throw', touch: 0 }]);
  assert.deepEqual(p.moves[0], { from: 2, to: 'H', unearned: true, rbi: false });
});

test('reads every example on Retrosheet\'s format page', () => {
  const page = `1(B)16(2)63(1)/LTP/L1 143/G1 2/FL.1-2(SB2) 23/SH.1-2 3(B)3(1)/LDP 3/G.2-3 4(1)3/G4/GDP 54(1)/FO/G5.3-H;B-1
    54(B)/BG25/SH.1-2 63/G6M 64(1)3/GDP/G6 8(B)84(2)/LDP/L8 8/F78 9/F9LS/FDP.3XH(92) 9/SF.3-H BK.3-H;1-2 C/E2.1-2 C/E4/SHIFT
    CS2(24).2-3 CS2(2E4).1-3 CSH(12) D7/G5.3-H;2-H;1-H DGR/L9LS.2-H DI.1-2 E1/TH/BG15.1-3 E3.1-2;B-1 E6/G6.3-H(RBI);2-3;B-1
    FC3/G3S.3-H;1-2 FC5/G5.3XH(52) FLE5/P5F H/L7D HP.1-2 HR/F78XD.2-H;1-H HR9/F9LS/IPHR.3-H;1-H IW K K+PB.1-2 K+WP.B-1
    K.1-2(WP) K/DP.1X2(26) K23 K23+WP.2-3 NP OA.2X3(25) PB.2-3 PB.2-3# PO1(E3).1-2 PO2(14) POCS2(1361)
    S/L9S.3-H;2X3(5/INT);1-2 S4/G34.2-H(E4/TH)(UR)(NR);1-3;B-2 S5/G5.1-3(E5/TH) S7 S7/F7S.2-H;B-2 S7/G6.3-H;2-H;BX2(7643)
    S7/L7LD.3-H;2-H;BX2(7E4) S8.2-H;BX2(8U3) S8.3-H;1-2 S8/L78.BX2(8434) S8/L8+.BX3(865)(E8) S9.3-H(TUR);2-H(TUR);1-3;BX2(93)
    SB2 SB3;SB2 SBH;SB2 T9/F9LD.2-H W+PB.3-H(NR);1-3 W+WP.2-3 W.1-2 W.1X3(CS3(15)) W.2-3;1-2 WP.2-3;1-2`;
  for (const code of page.split(/\s+/)) assert.ok(parsePlay(code).ok, code);
});

test('reads the way fans write it, and says what it filled in', () => {
  for (const [typed, code, assumed] of [
    ['6-4-3 DP', '64(1)3/GDP', ['runner on first']], ['6–4–3 dp', '64(1)3/GDP', ['runner on first']],
    ['4-3 DP', '4(1)3/GDP', ['runner on first']], ['5-2-3 DP', '52(3)3/GDP.2-3;1-2', ['runner on first', 'runner on second', 'runner on third']],
    ['1-2-3 DP', '12(3)3/GDP.2-3;1-2', ['runner on first', 'runner on second', 'runner on third']], ['4-2', '42(3)/FO', ['runner on first', 'runner on second', 'runner on third']],
    ['5-3 DP', '5(2)3/GDP.1-2', ['runner on first', 'runner on second']], ['6-5', '65(2)/FO', ['runner on first', 'runner on second']],
    ['5-4-3 TP', '5(2)4(1)3/GTP', ['runner on first', 'runner on second']],
    ['6-3', '63', []], ['6-4-3', '643', []], ['6 4 3', '643', []], ['6, 4, 3 DP', '64(1)3/GDP', ['runner on first']], ['6-4', '64(1)/FO', ['runner on first']],
    ['F8', '8/F', []], ['L6', '6/L', []], ['3U', '3/G', []], ['G4-3', '43/G', []], ['8-4 DP', '8(B)84(2)/FDP/F', ['runner on second']],
    ['F9-2 DP', '9/FDP/F.3XH(92)', ['runner on third']], ['SF8', '8/SF.3-H', ['runner on third']], ['SAC 1-3', '13/SH.1-2', ['runner on first']],
    ['K', 'K', []], ['kc', 'K/C', []], ['ꓘ', 'K/C', []], ['K2-3', 'K23', []], ['BB', 'W', []], ['HBP', 'HP', []], ['HR', 'HR', []], ['2B', 'D', []],
    ['E6', 'E6', []], ['e-6', 'E6', []], ['CS 2-6', 'CS2(26)', ['out at second']], ['PO 1-3', 'PO1(13)', ['out at first']],
  ]) {
    const p = parsePlay(typed);
    assert.ok(p.ok, `${typed}: ${p.why}`);
    assert.deepEqual([p.code, p.retrosheet, p.assumed], [typed, code, assumed]);
  }
});

test('any run of fielders separated by dashes can be read', () => {
  for (let a = 1; a < 10; a++) for (let b = 1; b < 10; b++) if (a !== b) {
    assert.ok(parsePlay(`${a}-${b}`).ok, `${a}-${b}`);
    for (let c = 1; c < 10; c++) if (c !== b) assert.ok(parsePlay(`${a}-${b}-${c}`).ok, `${a}-${b}-${c}`);
  }
});

test('names the part it cannot read, and keeps the rest', () => {
  for (const [code, part, at, read] of [
    ['64(1)3/GDQ', 'GDQ', 7, 'out'], ['S8/L.2-H;1-9', '1-9', 9, 'single'], ['S8.1-3(E8', '1-3(E8', 3, 'single'], ['Q7', 'Q7', 0, null],
    ['', '', 0, null], ['S8.1-2;1-3', '1-3', 7, 'single'], ['K+XY', 'XY', 2, 'strikeout'], ['6-4 DP', '6-4 DP', 0, null], ['toString', 'toString', 0, null],
    ['64(4)3', '64(4)3', 0, null], ['6-4-3 QQ', 'QQ', 6, 'out'], ['6-4-3 DPX', 'DPX', 6, 'out'], ['6-4-3 dp. Wow', '. Wow', 8, 'out'], ['double play', 'double play', 0, null], ['DP', 'DP', 0, null], ['6-4 DP hm', '6-4 DP hm', 0, null], ['CS1(23)', 'CS1(23)', 0, 'caught stealing'],
  ]) {
    const p = parsePlay(code);
    assert.equal(p.ok, false, code);
    assert.deepEqual([p.part, p.at], [part, at], code);
    if (read !== 'caught stealing') assert.equal(p.read?.kind ?? null, read, code);
  }
});

test('answers at once, whatever it is given', () => {
  const start = performance.now();
  for (const [bit, end] of [['1', 'x'], ['1', '(B'], ['1-', 'x'], ['1(B)', 'x'], ['K1', '-'], ['(', ''], ['/', 'x'], ['.1-2;', 'x'], ['-', 'x'], [' ', 'x'], ['F8 ', '!'], ['+', 'E'], ['S8/', '('], ['1, ', '']]) parsePlay(bit.repeat(200) + end);
  assert.ok(performance.now() - start < 2000, `${performance.now() - start} ms`);
});

const file = (...plays) => ['id,XXX202001010', 'info,visteam,AAA', 'info,hometeam,XXX', ...plays].join('\r\n');

test('replays pitches and plays, with the count, bases and score', () => {
  const [game] = parseFile(file('play,1,0,a,11,B1C,SB2', 'play,1,0,b,00,X,HR.2-H'));
  assert.throws(() => replay(game), /XXX202001010 line 4, SB2: there is no runner on first/);
  const [ok] = parseFile(file('play,1,0,a,00,X,S8', 'play,1,0,b,00,,NP', 'sub,z,"Z",1,0,1', 'play,1,0,b,01,.CB,SB2', 'play,1,0,b,11,.CB.X,HR.2-H'));
  const { steps, score } = replay(ok);
  assert.deepEqual(steps.map(s => s.pitch ?? ok.plays[s.play].play.code), ['X', 'S8', 'NP', 'C', 'B', 'SB2', 'X', 'HR.2-H']);
  assert.deepEqual(steps.at(-2).before.count, { balls: 1, strikes: 1 });
  assert.deepEqual(steps.at(-2).before.bases, [false, true, false]);
  assert.deepEqual(score, { away: 2, home: 0 });
});

test('knows a home team that bats first, a placed runner, and a walk-off', () => {
  const [first] = parseFile(file('info,htbf,true', 'play,1,1,a,??,,HR'));
  assert.deepEqual([first.plays[0].half, replay(first).score], ['top', { away: 0, home: 1 }]);
  const [extra] = parseFile(file('play,10,0,a,00,,K', 'play,10,0,b,00,,K', 'play,10,0,c,00,,K', 'radj,runner,2', 'play,10,1,d,00,X,S8.2-H'));
  assert.deepEqual(replay(extra).halves.map(h => h.end), ['three outs', 'home team won']);
});

test('refuses to go on after a play it cannot read, and refuses a file that is not one', () => {
  const [game] = parseFile(file('play,1,0,a,00,X,S8/QQ'));
  assert.throws(() => replay(game), /cannot read "QQ"/);
  assert.throws(() => parseFile('hello\nworld'), /line 1: expected an id record/);
  assert.throws(() => parseFile(file('banana,1,2')), /line 4: unknown record "banana"/);
});
