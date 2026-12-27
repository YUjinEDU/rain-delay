// The board. The ball rests on the mound and runs along fixed wires: mound to plate, plate to a fielder, fielder to a base.
import { INK, TEAL, PAPER, RED, clamp, ease, mix } from './inks.js';
import { told } from './clock.js';

// Spots on the painted field, in units of the distance between bases. Home plate is (0,0).
const SPOT = { H: [0, 0], 1: [1, -1], 2: [0, -2], 3: [-1, -1] };
const MAN = [, [0, -.97], [0, .22], [1.08, -1.3], [.52, -1.92], [-1.08, -1.3], [-.52, -1.92], [-1.35, -2.62], [0, -3.02], [1.35, -2.62]];
const FIGURES = ['LeagueGothic, Impact, sans-serif', 1]; // the figures are the same in every language

// From the top: the score, one row for balls, strikes and outs, and the painted field. What must be read hangs above the hats.
export function boardLayout(x, y, w, h, T) {
  const head = clamp(h * .19, 62, 104), row = clamp(h * .068, 21, 36), field = h - head - row - h * .035;
  const d = Math.max(1, Math.min(w / 4.75, field / 2.98)), // never below 1, however small the window
    q = clamp(field / (d * 4.05), .7, .92); // q: how much the painted field is flattened
  const hy = y + h - h * .02 - d * q * .52;
  return { x, y, w, h, T, head, row, d, q, cx: x + w / 2, hy, lid: hy - 2.2 * d * q }; // lid: no hat flies higher than this
}
const at = (L, [dx, dy]) => [L.cx + dx * L.d, L.hy + dy * L.d * L.q];

function text(g, s, x, y, size, color, align = 'left', track = 0, [face, cut] = FIGURES) {
  g.font = `${size * cut}px ${face}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle';
  g.letterSpacing = `${track}px`; g.fillText(s, x, y); g.letterSpacing = '0px';
}

// The parts that change only when a play ends.
export function drawBoard(g, L, game, { b, names, scores }, lamps) {
  const { x, y, w, h, T, head, row, d } = L, u = w / 700, small = w < 500;
  g.fillStyle = INK; g.fillRect(x + 8 * u + 3, y + 10 * u + 3, w, h);       // its shadow on the wall
  g.fillStyle = PAPER; g.fillRect(x, y, w, h);
  // the painted field, with room for fouls and the catcher
  const p = (dx, dy) => at(L, [dx, dy]);
  g.fillStyle = TEAL; g.beginPath(); g.moveTo(...p(-.42, .4)); g.lineTo(...p(-2.28, -1.75)); g.quadraticCurveTo(...p(-2.1, -2.7), ...p(-1.5, -3.05));
  g.quadraticCurveTo(...p(0, -3.95), ...p(1.5, -3.05)); g.quadraticCurveTo(...p(2.1, -2.7), ...p(2.28, -1.75)); g.lineTo(...p(.42, .4)); g.quadraticCurveTo(...p(0, .62), ...p(-.42, .4)); g.fill();
  // the wires
  g.lineWidth = Math.max(1, d * .012); g.strokeStyle = INK; g.beginPath();
  for (let i = 3; i < 10; i++) { g.moveTo(...p(0, 0)); g.lineTo(...p(...MAN[i])); }
  g.stroke();
  g.lineWidth = Math.max(2, d * .035); g.strokeStyle = PAPER; g.lineJoin = 'miter'; g.beginPath();
  g.moveTo(...p(-1.9, -1.9)); g.lineTo(...p(0, 0)); g.lineTo(...p(1.9, -1.9)); g.moveTo(...p(1, -1)); g.lineTo(...p(0, -2)); g.lineTo(...p(-1, -1)); g.stroke();
  g.fillStyle = PAPER;
  for (const k of [1, 2, 3, 'H']) { const [bx, by] = p(...SPOT[k]), s = d * .1; g.beginPath(); g.moveTo(bx, by - s); g.lineTo(bx + s * 1.3, by); g.lineTo(bx, by + s); g.lineTo(bx - s * 1.3, by); g.fill(); }
  g.fillStyle = INK; g.beginPath(); g.ellipse(...p(0, -.9), d * .2, d * .12, 0, 0, 7); g.fill();

  // the score, inning by inning
  const m = small ? 6 : 12, rowH = (head - (small ? 16 : 24)) / 2, top = y + (small ? 16 : 24), n = Math.max(9, b.line[0].length, b.line[1].length);
  const name = small ? 88 : 158, tot = small ? 34 : 60, col = (w - m * 2 - name - tot) / n, fs = rowH * .82;
  for (let i = 0; i < n; i++) text(g, i + 1, x + m + name + col * (i + .5), y + (small ? 9 : 13), small ? 13 : 18, INK, 'center');
  text(g, T.board.runs, x + w - m - tot / 2, y + (small ? 9 : 13), small ? 13 : 18, INK, 'center', 0, T.face);
  [game.away, game.home].forEach((city, side) => {
    const ry = top + side * rowH, live = b.half === side && scores;
    g.fillStyle = side ? RED : INK; g.fillRect(x + m, ry, w - m * 2, rowH - 2);
    if (names <= side) return;
    text(g, T.city(city).toUpperCase(), x + m + (small ? 6 : 12), ry + rowH / 2, small ? fs * .84 : fs, PAPER, 'left', small ? .2 : 1, T.face);
    if (live) { const k = b.inning - 1; g.fillStyle = PAPER; g.fillRect(x + m + name + col * k + 1, ry + 2, col - 2, rowH - 6); }
    if (!scores) return;
    b.line[side].forEach((r, i) => text(g, r, x + m + name + col * (i + .5), ry + rowH / 2, fs, live && i === b.inning - 1 ? INK : PAPER, 'center'));
    g.fillStyle = PAPER; g.fillRect(x + w - m - tot + 2, ry + 2, tot - 4, rowH - 6);
    text(g, b.score[side], x + w - m - tot / 2, ry + rowH / 2, fs * 1.1, INK, 'center');
  });

  // balls, strikes and outs in one row, and the key: which mark is a runner
  if (scores) {
    const s = small ? 14 : clamp(row * .74, 16, 26), step = s * .98, cy = y + head + row * .5, gap = s * .55;
    const groups = [[T.board.balls, b.balls, 4], [T.board.strikes, b.strikes, 3], [T.board.outs, b.outs, 3]];
    g.font = `${s * T.face[1]}px ${T.face[0]}`;
    const wide = groups.map(([label, , max]) => g.measureText(label).width + gap + max * step), room = (w - m * 2 - 4 - wide.reduce((a, c) => a + c)) / 2;
    let gx = x + m + 2;
    groups.forEach(([label, v, max], i) => {
      text(g, label, gx, cy, s, INK, 'left', 0, T.face);
      const from = gx + wide[i] - max * step + step / 2; gx += wide[i] + room;
      if (v !== null) for (let k = 0; k < max; k++) { g.fillStyle = INK; g.beginPath(); g.arc(from + k * step, cy, k < v ? s * .42 : s * .13, 0, 7); g.fill(); }
    });
    const kx = x + m + 2 + s * .6, ky = y + head + row + s * .9;
    disc(g, [kx, ky], s * .56, PAPER); mark(g, [kx, ky], s * .56, b.half ? RED : INK); text(g, T.board.runner, kx + s, ky, s * .92, INK, 'left', 0, T.face);
  }
  // evening: a row of lamps along the top edge
  if (lamps) for (let k = 0, c = Math.round(w / 34); k <= c; k++) { g.fillStyle = PAPER; g.beginPath(); g.arc(x + (w * k) / c, y - 5, small ? 2.6 : 4, 0, 7); g.fill(); }
}

// X for a runner, O for a runner put out, as on the old boards.
function mark(g, [x, y], r, ink, out) {
  g.strokeStyle = ink; g.lineWidth = r * .42; g.beginPath();
  if (out) g.arc(x, y, r * .5, 0, 7); else { const s = r * .48; g.moveTo(x - s, y - s); g.lineTo(x + s, y + s); g.moveTo(x + s, y - s); g.lineTo(x - s, y + s); }
  g.stroke();
}

function tag(g, L, s, [x, y], size) {
  g.font = `${size * L.T.face[1]}px ${L.T.face[0]}`; const tw = g.measureText(s).width + size * .6, half = tw / 2;
  x = clamp(x, L.x + half + 4, L.x + L.w - half - 8); y = clamp(y, L.y + L.head + L.row + size * .6, L.y + L.h - size * 1.4);
  g.fillStyle = INK; g.fillRect(x - half + size * .1, y - size * .55 + size * .1, tw, size * 1.16);
  g.fillStyle = PAPER; g.fillRect(x - half, y - size * .55, tw, size * 1.16);
  text(g, s, x, y + size * .06, size, INK, 'center', 0, L.T.face);
}

const WORD = { strikeout: 'OUT', walk: 'WALK', 'intentional walk': 'WALK', 'hit by pitch': 'HIT HIM', homer: 'HOME RUN', single: 'HIT', double: 'HIT', triple: 'HIT', error: 'ERROR', 'foul error': 'ERROR', 'wild pitch': 'WILD', 'passed ball': 'MISSED', balk: 'BALK' };
const BESIDE_PLATE = [.98, .12], ABOVE = [0, -2.5], // the big news hangs above the hats
   PATH = ['B', '1', '2', '3', 'H'];

// Everything the board shows, s milliseconds into a beat. No drawing here: the tests read the same thing the visitor sees.
//   b the counts and score, names 0-2 cities hung, scores whether the figures are up, men which side is in the field,
//   runners, ball, and the word hung at `where`.
export function boardAt(beat, s, p, still) {
  const { type, before, after } = beat, B = { b: before, names: 2, scores: true, men: 1 - after.half, runners: [], ball: MAN[1], word: '', where: null };
  if (type === 'open') return { ...B, names: s < 900 ? 0 : s < 1900 ? 1 : 2, scores: s >= 2900, men: s < 3900 ? null : B.men, ball: s < 4900 ? null : MAN[1] };
  if (type === 'end') return { ...B, names: s < 11500 ? 2 : s < 13000 ? 1 : 0, scores: s < 10000, men: null, ball: null, word: s < 8500 ? 'FINAL' : '', where: ABOVE };
  if (type === 'side') return { ...B, b: s < 1700 ? before : after, men: s < 1700 ? after.half : s < 3000 ? null : B.men };
  const slide = (a, z, k) => { k = still ? +(k >= 1) : clamp(k); return [mix(a[0], z[0], k), mix(a[1], z[1], k)]; };
  const home = (from) => slide(from, MAN[1], (s - beat.dur + 380) / 320);
  if (type === 'pitch') {
    for (const k of before.bases) B.runners.push({ at: SPOT[k] });
    const over = s - beat.wire - beat.fly;
    B.ball = slide(MAN[1], [0, 0], (s - beat.wire) / beat.fly);
    if (over < 0 || !beat.call) return B;
    B.b = after; B.word = beat.call; B.where = BESIDE_PLATE;
    B.ball = beat.call === 'FOUL' ? slide([0, 0], [(beat.play + beat.pitch) % 2 ? .82 : -.82, -.22], over / 260) : slide([0, 0], MAN[2], over / 120);
    if (s > beat.dur - 380 && beat.dur - beat.wire > 1400) B.ball = home(B.ball);
    return B;
  }
  const known = told(beat, s), moves = p.m ? p.m.split(' ') : [], going = new Set(moves.map((m) => m[0])), catching = p.f && known;
  if (known === 2) B.b = after;
  // runners
  for (const k of before.bases) if (!going.has(k)) B.runners.push({ at: SPOT[k] });
  for (const [from, how, to] of moves) {
    const out = how === 'x', a = PATH.indexOf(from), z = Math.max(a, PATH.indexOf(to));
    if (out && from === 'B' && (to !== '1' || beat.legs.at(-1) !== 3 || p.f)) continue;    // he never got as far as a base
    const start = out && from === 'B' ? beat.go : beat.late && from !== 'B' ? beat.tell + 250 : beat.tell + beat.late;
    if (from === 'B' && s < start) continue;
    let k = clamp((s - start) / (beat.run + beat.late * .6)); k = still ? +(k > 0) : ease(k);
    const done = s > start + beat.run + 1100, along = k * (z - a), leg = Math.max(0, Math.min(z - a - 1, Math.floor(along)));
    const spot = (i) => SPOT[i <= 0 ? 'H' : PATH[Math.min(4, i)]];
    if (done && (out || to === 'H')) continue;
    B.runners.push({ at: z === a ? SPOT[from] : [0, 1].map((i) => mix(spot(a + leg)[i], spot(a + leg + 1)[i], along - leg)), out: out && s > start + beat.run });
  }
  // the ball
  if (s < beat.lead) B.ball = slide(MAN[1], [0, 0], (s - beat.wire) / (beat.lead - beat.wire));
  else if (beat.legs.length) {
    const spots = [/steal|pick/.test(p.k) ? MAN[1] : [0, 0], ...beat.legs.map((i) => MAN[i])];
    if (p.k === 'homer') spots[1] = [spots[1][0] * 1.18, spots[1][1] * 1.13];
    if (s < beat.go) B.ball = slide(spots[0], spots[1], (s - beat.lead) / (beat.go - beat.lead));
    else { const q = (s - beat.go - beat.hold) / 430, i = clamp(Math.floor(q), 0, spots.length - 2); B.ball = q < 0 ? spots[1] : slide(spots[i + 1], spots[Math.min(i + 2, spots.length - 1)], (q - i) * 1.5); }
    // the "quivering ball": it trembles while the street waits for the word
    if (!still && s > beat.go && !known) B.ball = [B.ball[0] + Math.sin(s * .09) * .014, B.ball[1]];
  } else B.ball = MAN[2];
  if (!known) return B;
  B.word = WORD[p.k] ?? (/x/.test(p.m) ? 'OUT' : 'SAFE');
  if (catching) B.word = p.k === 'error' ? 'MISSED' : 'CAUGHT';
  else if (/x/.test(p.m) && /steal|pick|pitch|ball|choice|foul/.test(p.k) && p.k !== 'hit by pitch') B.word = 'OUT';
  B.where = beat.legs.length ? [B.ball[0], B.ball[1] - .42] : BESIDE_PLATE;
  const runs = after.score[p.h] - before.score[p.h];
  if (runs && known === 2) { B.word = 'RUN'; B.runs = runs; B.where = ABOVE; }
  if (s > beat.dur - 380) B.ball = home(B.ball);
  return B;
}

// A peg, printed twice: dark ones get a light edge, or they would look like holes in the board.
function disc(g, [x, y], radius, color) {
  const k = color === INK ? -.26 : .3;
  g.fillStyle = color === INK ? PAPER : INK; g.beginPath(); g.arc(x + radius * k, y + radius * k, radius, 0, 7); g.fill();
  g.fillStyle = color; g.beginPath(); g.arc(x, y, radius, 0, 7); g.fill();
}

export function drawMoving(g, L, { men, runners, ball, word, runs, where }) {
  const r = Math.max(5, L.d * .075), size = L.w < 500 ? 23 : clamp(L.d * .28, 24, 40), br = Math.max(6.5, L.d * .092);
  if (men !== null) for (let i = 2; i < 10; i++) disc(g, at(L, MAN[i]), r, men ? RED : INK);
  for (const run of runners) { const spot = at(L, run.at); disc(g, spot, r * 1.55, PAPER); mark(g, spot, r * 1.55, men ? INK : RED, run.out); }
  if (ball) disc(g, at(L, ball), br, PAPER);
  if (word) tag(g, L, L.T.tag(word, runs), at(L, where), word === 'FINAL' ? size * 2 : size);
}
