// Tonight's wall: where each side stands, and the small moments between two updates. The data come from live.js; the words from strings.js.
import { CELL, LIGHTS_OUT, drawPlay, drawGathering } from './field.js';
import { play } from './codes.js';
import { calm, ground, corner, darkField, text, plate, ease, clamp } from './paint.js';

const RATIO = CELL.w / CELL.h, SOFT = '#b9c8dc';
export const isLit = s => s.state === 'lit' || s.state === 'perfect';
/** Lit sides first, the longest run at the front; then the dark ones, the furthest first; then the ones that have not begun, by the clock. */
export const inOrder = sides => [...sides].sort((a, b) => isLit(b) - isLit(a) || (a.state === 'waiting') - (b.state === 'waiting') || (isLit(a) || a.state !== 'waiting' ? b.out - a.out : a.at - b.at));
export const bestRun = sides => inOrder(sides).find(s => isLit(s) && s.out > 0);

/** The line under tonight's wall. Only a finished game is a perfect one: at 0-0 the 28th batter comes up. An hour is given only if there is one to give. */
export function headline({ sides, next, missing }, T) {
  const best = bestRun(sides), perfect = sides.find(s => s.state === 'perfect'), waiting = sides.filter(s => s.state === 'waiting');
  const hours = waiting.filter(s => !s.tbd).map(s => s.at), soon = hours.length ? Math.min(...hours) : waiting.length ? null : undefined;
  if (!sides.length) return T.noGames(next);
  if (perfect) return T.didIt(perfect.team);
  if (best) return T.best(best.team, best.out);
  if (sides.some(isLit)) return T.noneOut;
  if (missing) return T.failed; // a game we know nothing about may still be lit
  return waiting.length === sides.length ? T.notYet(soon) : T.allDark(soon);
}

/** Places in a wall w wide: Map of id to [x, y, size]. Fields are as big as h allows; when they would be too small to read, the wall gets taller instead. */
export function places(sides, w, h) {
  const list = inOrder(sides), lit = list.filter(isLit), rest = list.filter(s => !isLit(s)), narrow = w < 760;
  const plan = size => {
    const at = new Map(); let y = 10;
    for (const [group, big, room] of [[lit, size, narrow ? 172 : 190], [rest, lit.length ? Math.max(48, size * 0.6) : Math.min(size, 130), narrow ? 122 : 160]]) {
      const cols = Math.max(1, Math.min(group.length, Math.floor(w / Math.max(big * RATIO + 12, room)))), tall = big + 48;
      group.forEach((s, n) => {
        const row = Math.floor(n / cols), inRow = Math.min(cols, group.length - row * cols), step = w / cols;
        at.set(s.id, [w / 2 + (n % cols - (inRow - 1) / 2) * step, y + row * tall + big / 2, big]);
      });
      y += Math.ceil(group.length / cols) * tall;
    }
    return { at, height: y };
  };
  let size = Math.min(300, h - 60), best = plan(size);
  while (best.height > h && size > (narrow ? 84 : 72)) best = plan(size -= 4);
  const spare = Math.max(0, h - best.height) / 2;
  for (const p of best.at.values()) p[1] += spare;
  return best;
}

/** What happened to whom since the last update: Map of id to the outs before. A side counts if it was lit and has more outs now, or has gone dark. */
export function changes(before, after) {
  const was = new Map(before.map(s => [s.id, s]));
  return new Map(after.filter(s => { const old = was.get(s.id); return old?.state === 'lit' && (s.out > old.out || s.state === 'dark'); }).map(s => [s.id, was.get(s.id)]));
}

// MLB says what happened, not where the ball went. These stand in for it, as the page says: the movement is our drawing.
const ACT = { single: 'S8', double: 'D7', triple: 'T9', home_run: 'HR/F8', walk: 'W', intent_walk: 'IW', hit_by_pitch: 'HP', field_error: 'E6', catcher_interf: 'C/E2.B-1', strikeout: 'K.B-1' };
const OUT = play('63/G6'), plays = new Map();
const actOf = by => { const code = ACT[by] ?? 'S8'; return plays.get(code) ?? plays.set(code, play(code)).get(code); };
const baseOf = s => (s.base === 'H' ? 4 : s.base);

export const ACTS = 2.8, MOVES = 1; // seconds: first the changes are acted out where everyone stands, then the wall is put in order

/** Draws the wall `since` seconds after an update. `wall` is { sides, places, before, changed }; `before` holds the old places. Returns what is where, for clicks and keys. */
export function drawTonight(c, wall, since, T) {
  const { sides, changed } = wall, act = changed.size && !calm.matches ? ACTS : 0, m = calm.matches ? 1 : ease(clamp((since - act) / MOVES, 0, 1));
  const seen = [];
  sides.forEach((s, i) => {
    const to = wall.places.at.get(s.id), from = wall.before?.at.get(s.id) ?? [to[0], to[1], 0], old = changed.get(s.id);
    const [x, y, size] = to.map((v, n) => from[n] + (v - from[n]) * m), moving = m < 1 && (from[0] !== to[0] || from[1] !== to[1] || from[2] !== to[2]);
    if (size < 2) return;
    const k = old && since < act ? since / act : 1, known = k >= LIGHTS_OUT, now = known ? s : old, at = corner(x, y, size);
    seen.push([i, x, y, size]);
    plate(c, x, y, size);
    if (isLit(now)) {
      const outs = known ? s.out : old.out + Math.floor((s.out - old.out - (s.by ? 0 : 1)) * Math.min(1, k * 2));
      ground(c, x, y, size, true, outs, moving);
      if (s.state === 'perfect') drawGathering(c, ...at, 1); else drawPlay(c, ...at, known ? OUT : s.by ? actOf(s.by) : OUT, known ? 0 : k);
    } else darkField(c, { outs: s.out, base: baseOf(s) }, x, y, size, old ? since - act * LIGHTS_OUT : 9, moving);
    const lit = isLit(now), px = lit ? 16 : 14, room = lit ? Math.max(size * RATIO, 168) : Math.max(size * RATIO, 118);
    text(c, s.team, x, y + size / 2 + px * 1.05, px, { align: 'center', room, colour: lit ? undefined : SOFT });
    text(c, T.state[now.state](now), x, y + size / 2 + px * 2.25, px, { align: 'center', room, weight: 400, colour: lit ? undefined : SOFT });
  });
  return seen;
}
