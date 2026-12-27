// The crowd: every pose is worked out from the clock, so nothing piles up while a tab sleeps.
import { INK, TEAL, PAPER, hash, clamp, ease, mix } from './inks.js';

// One figure, in units of its own head radius. (0,0) is the middle of the head.
const P = (d) => new Path2D(d);
const COAT = P('M-.5 1.3C-.9 2-3.1 1.9-3.35 4L-3.7 14H3.7L3.35 4C3.1 1.9 .9 2 .5 1.3z');
const FACE = P('M-.96-.5C-1 .8-.6 1.3-.5 1.7H.5C.6 1.3 1 .8.96-.5C.9-1.5-.9-1.5-.96-.5z');
const NAPE = P('M-.5.6L-.62 1.75H.62L.5.6zM-1.12-.1a.2.32 0 1 0 .4 0a.2.32 0 1 0-.4 0zM.72-.1a.2.32 0 1 0 .4 0a.2.32 0 1 0-.4 0z');
const HAIR = P('M-.94-.4C-.96.5-.78 1 0 1S.96.5.94-.4C.9-1.5-.9-1.5-.94-.4z');
const CROWN = P('M-.94-.4C-.6.25.6.25.94-.4C.9-1.5-.9-1.5-.94-.4z');
const MOUSTACHE = P('M0 .28C.3.1.75.3.85.55C.5.62.2.6 0 .5C-.2.6-.5.62-.85.55C-.75.3-.3.1 0 .28z');
const HAIRLINE = P('M-1.02-.35C-.7-.35-.75-.8-.3-.8C.2-.8.6-.7 1.02-.3C1.1-1.7-1.1-1.75-1.02-.35z');
const TIE = P('M-.5 1.5Q0 1.95.5 1.5L.5 1.62Q.2 1.9.16 2L.1 3.2L0 3.6L-.1 3.2L-.16 2Q-.2 1.9-.5 1.62z');
const SHIRT = P('M-.62 1.5L0 3.6L.62 1.5z');
const HATS = [
  { d: P('M-1.75-.2Q-1.8.1-1.3.2Q0 .42 1.3.2Q1.8.1 1.75-.2Q1.4-.02 1.1-.04C1.16-1 .8-1.62 0-1.62S-1.16-1-1.1-.04Q-1.4-.02-1.75-.2z'), band: P('M-1.12-.34Q0-.16 1.12-.34L1.1-.02Q0 .16-1.1-.02z') },
  { d: P('M-2.05.02Q-1.5.34 0 .34T2.05.02Q1.5-.1 1.12-.1L.96-1.2Q.82-1.62.42-1.5Q0-1.24-.42-1.5Q-.82-1.62-.96-1.2L-1.12-.1Q-1.5-.1-2.05.02z'), band: P('M-1.08-.46Q0-.28 1.08-.46L1.12-.06Q0 .1-1.12-.06z') },
  { d: P('M-1.2.2Q-1.85-.35-1.2-.8Q-.6-1.15.1-1.12Q1-1.1 1.35-.72Q1.75-.25 1.2.2Q0 .42-1.2.2z') },
  { d: P('M-2.9.1Q-2.7.55 0 .5T2.9.1Q2.4-.3 1.35-.38C1.3-1.1.6-1.35 0-1.3S-1.3-1.1-1.35-.38Q-2.4-.3-2.9.1z'), bow: P('M.5-.5Q1-1.7 2-1.5Q1.8-.7 1.1-.35Q1.9-.2 1.8.1Q.9.2.5-.5z') },
];
const kindOf = (u) => (u < .5 ? 0 : u < .74 ? 1 : u < .91 ? 2 : 3);

// Rows from the board (top) to the text (bottom), each larger than the last by the same step, chosen so that they fit.
function fit(top, bottom, r0) {
  for (let n = 7; ; n--) for (let grow = 1.75; grow >= 1.34; grow -= .01) {
    const rows = [[r0, top + r0 * .6]];
    while (rows.length < n) { const [r, y] = rows.at(-1); rows.push([r * grow, y + r * .85 + r * grow * 1.45]); }
    const [r, y] = rows.at(-1);
    if (y + r * 2.5 <= bottom || n === 2) return rows;
  }
}

// Nobody throws a hat higher than the lid, so that the score, the count and the words in the sky can always be read.
// 6.5: the hand, the jump and half a turning hat, in head radii. 23.85: the highest throw there is.
export const lower = (p, lid) => ({ ...p, low: clamp(((p.y - lid) / p.r - 6.5) / (23.85 * (1.15 - p.near * .55)), .1) });

// The last row's coats are all ink and close together: the words stand on them.
export function layout(w, top, bottom, small) {
  const rows = fit(top, bottom, small ? 7.5 : 9.5);
  return rows.map(([r, y], row) => {
    const people = [], front = row === rows.length - 1, gap = r * (front ? 4.1 : 4.7), n = Math.ceil(w / gap) + 2;
    for (let i = 0; i < n; i++) {
      const id = row * 1000 + i, u = hash(id, 1);
      const x = (i - .5 + (row % 2) * .5 + (u - .5) * (front ? .15 : .5)) * gap;
      people.push({
        id, r: r * mix(.94, 1.07, hash(id, 2)), x, y: y + (hash(id, 3) - .5) * r * (front ? .3 : .7), kind: kindOf(hash(id, 4)),
        coat: front || hash(id, 5) < .22 ? INK : TEAL, rank: front ? 0 : hash(id, 6), bold: hash(id, 7), slow: hash(id, 8), bald: hash(id, 9) < .3,
        side: x < w / 2 ? -1 : 1, near: row / (rows.length - 1),
      });
    }
    return people;
  });
}

// How full the street is, 0 to 1: more people late in a close game, fewer when it is lost or won early.
const filled = (p, b) => { const gap = Math.abs(b.score[0] - b.score[1]); return clamp(.5 + .06 * p.i + .3 * p.u - .09 * Math.max(0, gap - 3) * (p.i / 5), .22, 1); };
export function density({ game, beat, s }) {
  game.full ??= game.beats.filter((b) => b.type === 'play').map((b) => filled(game.plays[b.play], b.after));
  if (beat.type === 'open') return mix(.12, game.full[0], ease(s / beat.dur));
  if (beat.type === 'end') { const wait = beat.after.score[1] > beat.after.score[0] ? 6000 : 1800; return mix(game.full.at(-1), .12, ease((s - wait) / (beat.dur - wait))); } // a losing street does not stay
  return mix(game.full[Math.max(0, beat.play - 1)], game.full[beat.play], ease(s / 3000));
}

// Umbrellas. Whoever holds one stands beside the board, or low enough before it to reach only its empty lower edge.
const DOME = P('M-3.3 0C-3.1-3.1 3.1-3.1 3.3 0Q2.75-.75 2.2 0Q1.1-.85 0 0Q-1.1-.85-2.2 0Q-2.75-.75-3.3 0z'), RIBS = P('M0-2.32C-1.5-2.1-2.1-1.2-2.2 0M0-2.7V0M0-2.32C1.5-2.1 2.1-1.2 2.2 0');
export const DOME_TOP = 4.6; // from the middle of the head to the tip, in head radii
export const hasUmbrella = (p, { phone, board: [x, y, w, h] }) => (phone || p.near < 1) && hash(p.id, 50) < (phone ? .55 : .32) && (p.x + 3.4 * p.r < x || p.x - 3.4 * p.r > x + w || p.y - DOME_TOP * p.r > y + h * .965);
export function umbrella(g, p, pose, open) {
  const u = hash(p.id, 51), [cloth, rib] = u < .45 ? [INK, TEAL] : u < .8 ? [TEAL, INK] : [PAPER, INK];
  g.save(); g.translate(p.x + pose.dx * p.r, p.y - pose.up * p.r); g.scale(p.r, p.r); g.rotate((p.slow - .5) * .3 + pose.tilt * .5); g.translate(0, -1.9 + pose.drop); g.scale(open, .4 + .6 * open);
  g.fillStyle = cloth; g.fill(DOME); g.strokeStyle = rib; g.lineWidth = .09; g.stroke(RIBS);
  g.restore();
}

const print = (g, path, dark, lit, d) => {
  if (lit) { g.fillStyle = lit; g.fill(path); g.translate(d, d * .3); }
  g.fillStyle = dark; g.fill(path);
  if (lit) g.translate(-d, -d * .3);
};

function drawHat(g, p, lit, d) {
  const h = HATS[p.kind];
  print(g, h.d, INK, lit, d);
  if (h.band) { g.fillStyle = TEAL; g.fill(h.band); }
  if (h.bow) { g.fillStyle = PAPER; g.fill(h.bow); }
}

function arm(g, sx, hx, hy, coat, lit, d) {
  g.lineCap = 'butt'; g.lineWidth = 1; g.lineJoin = 'round';
  const line = (c, o) => { g.strokeStyle = c; g.beginPath(); g.moveTo(sx + o, 4); g.lineTo(sx + (hx - sx) * 1.5 + o, mix(2.6, hy, .45)); g.lineTo(hx + o, hy + .55); g.stroke(); };
  if (lit) line(lit, 0);
  line(coat, lit ? d : 0);
  g.fillStyle = PAPER; g.beginPath(); g.arc(hx, hy + .1, .46, 0, 7); g.fill();
}

// pose: up (whole body), drop (head forward and down), turn (-1..1), arms (0..1), hat {x,y,a} in flight or null, face (to us)
export function figure(g, p, pose, lit) {
  const d = Math.max(.26, 1.5 / p.r), drop = pose.drop;
  g.save();
  g.translate(p.x + pose.dx * p.r, p.y - pose.up * p.r); g.scale(p.r, p.r);
  g.save(); g.translate(0, drop * .75); g.scale(1, 1 - drop * .06);
  print(g, COAT, p.coat, lit, d);
  g.restore();
  if (pose.arms > .3) for (const s of [-1, 1]) if (pose.hat && s > 0 || (!pose.tip && hash(p.id, 40 + s) < .55)) arm(g, s * 2.6, s * (2 + hash(p.id, 20 + s) * 1.5), mix(4, -1.6 - 1.5 * hash(p.id, 30 + s), pose.arms), p.coat, lit, d);
  g.save();
  g.translate(pose.turn * .3, drop * 2.1); g.rotate(pose.tilt);
  g.fillStyle = PAPER;
  if (pose.face) { g.fill(FACE); g.fill(SHIRT); g.fillStyle = INK; if (p.kind < 3) { g.fill(MOUSTACHE); g.fill(TIE); } if (pose.hat || p.kind === 3) g.fill(HAIRLINE); }
  else {
    g.fill(NAPE); g.fillStyle = INK; g.fill(HAIR);
    if (pose.hat && p.bald) { g.fillStyle = PAPER; g.fill(CROWN); }
  }
  if (!pose.hat) { g.translate(pose.turn * .12, -.3 + drop * .1); drawHat(g, p, lit, d); }
  g.restore();
  if (pose.hat) { g.save(); g.translate(pose.hat.x, pose.hat.y); g.rotate(pose.hat.a); drawHat(g, p, lit, d); g.restore(); }
  g.restore();
}

// What one person does. feel: {t, last: [{t, v}], tension, mood, still}
//   v from -1 (disaster) to 1 (triumph); t in seconds. here: seconds since this visitor came, or nothing.
export function poseOf(p, feel) {
  const { t, tension, mood, still } = feel;
  const calm = 1 - tension;
  // small, slow life: a shift of weight, a look at a neighbour
  const look = still ? 0 : Math.sin(t * (.23 + p.slow * .2) + p.bold * 40), turned = clamp((Math.abs(look) - .8) * 6) * Math.sign(look) * calm;
  const pose = {
    dx: still ? 0 : Math.sin(t * (.5 + p.slow * .5) + p.rank * 30) * .1 * calm, up: tension * .35 * p.bold, turn: turned, tilt: turned * .1,
    drop: clamp(-mood * .55 * (.4 + p.slow)), arms: 0, hat: null, face: false,
  };
  for (const { t: at, v } of feel.last) {
    const s = t - at - p.slow * .28 - p.near * .12;
    if (s < 0) continue;
    if (v > 0) joy(p, pose, s, v, still); else sorrow(p, pose, s, -v);
  }
  if (p.near === 1) { pose.drop *= .45; pose.face = false; } // the front row keeps its heads above the words
  if (!pose.hat) greet(p, pose, feel.here - 3, still);
  return pose;
}

// The people near you turn round and lift their hats when you join them. This is not news from the board, so no hat leaves a hand.
function greet(p, pose, s, still) {
  if (p.near < .5 || p.bold > .8) return;
  if (!still) s -= p.slow * 3;
  const up = still ? +(s > 0 && s < 5) : ease(s / .4) * ease((3 - s) / .4);
  if (!(up > 0)) return;
  pose.arms = up; pose.tip = true; pose.face = up > .4; pose.drop = 0;
  pose.hat = { x: mix(0, 2 + hash(p.id, 21) * 1.5, up), y: mix(-.3, -2.1 - 1.5 * hash(p.id, 31), up), a: -.3 * up };
}

function joy(p, pose, s, v, still) {
  const long = 1 + v * 6.5, gone = 1 - ease((s - long * .55) / (long * .45));
  if (gone <= 0) return;
  const rise = ease(s / .22) * gone;
  pose.drop *= 1 - rise;
  const hop = still ? .5 : Math.abs(Math.sin(s * (4.2 + p.slow * 1.6)));
  pose.up += rise * v * (.4 + 1.7 * hop);
  if (p.bold < v * 1.15) pose.arms = Math.max(pose.arms, rise);
  if (p.bold < v * .95) {
    const T = .7 + v * (.7 + p.slow * .5), n = still ? 0 : (s - .12) / T; // one throw takes T seconds, up and back to the hand
    const throws = p.holds ? 0 : v > .7 ? 3 : v > .35 ? 2 : 1;
    if (n >= 0 && n < throws && gone > .3) {
      const k = n % 1, high = (5 + v * 13 * (.45 + p.rank)) * (1.15 - p.near * .55) * (p.low ?? 1) * 4 * k * (1 - k);
      pose.hat = { x: (p.slow - .5) * 5 * Math.sin(k * Math.PI) + 1.8, y: -2.4 - high, a: (p.slow > .5 ? 1 : -1) * k * Math.PI * 2 };
    } else if (rise > .5) pose.hat = { x: 2 + hash(p.id, 21) * 1.5, y: -2.1 - 1.5 * hash(p.id, 31), a: -.3 };
  }
}

function sorrow(p, pose, s, v) {
  const long = 1.6 + v * 6, gone = 1 - ease((s - long * .5) / (long * .5));
  if (gone <= 0) return;
  const fall = ease(s / .55) * gone;
  pose.drop = Math.max(pose.drop, fall * clamp(v * 1.5 + .25) * (.65 + p.slow * .35));
  pose.up -= fall * v * .9; pose.arms = 0;
  pose.tilt += fall * v * (p.slow - .5) * .5;
  if (v > .3 && p.bold < v * .35) pose.face = fall > .5;         // some turn away from the board
  else if (v > .45 && p.bold > 1 - v * .4 && fall > .4) pose.hat = { x: 2.9, y: 5, a: 1.2 }; // and some take the hat off
}
