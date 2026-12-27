// The running order: which batter, which fields, where they sit on the wall, and when each one goes dark.
// Everything here is a plain function of time, so the page can pause, jump and be tested.
import { reaches, play } from './codes.js';
import { CELL, LIGHTS_OUT } from './field.js';

const RATIO = CELL.w / CELL.h;
const THREE_OUTS = 3;
export const LAST = 27;

/** Rows from the season file, with the one fact the show needs: which batter ended it (null if nobody did). */
export function readSeason({ year, places, sides, notes = {} }) {
  const plays = new Map(), read = code => plays.get(code) ?? plays.set(code, play(code)).get(code); // the same code is the same play
  return {
    year,
    sides: sides.map(([date, game, city, pitching, batting, home, codes], i) => {
      const list = codes.split(' ');
      return { i, date, game, city: places[city], pitching: places[pitching], batting: places[batting], home: !!home, codes: list,
        plays: list.map(read), out: reaches(list.at(-1)) ? list.length : null, note: notes[i] };
    }),
  };
}
/** Perfect means 27 batters, none on base. A side whose game stopped earlier goes dark after its last batter. */
export const isPerfect = side => side.out === null && side.codes.length >= LAST;
const darkAfter = side => side.out ?? (isPerfect(side) ? Infinity : side.codes.length);

/** What the card may say, in the words of `T`. `known` comes from show.known(): a field that is still lit tells only what has happened so far. */
export function cardText(s, { over, outs }, T) {
  if (!over) return { end: T.cardOuts(outs) };
  const code = s.codes.at(-1), told = { code, note: s.note };
  if (isPerfect(s)) return { ...told, end: T.cardPerfect, words: T.cardLast(code) };
  return s.out === null ? { ...told, end: T.cardShort(s.codes.length) } : { ...told, end: T.cardFell(s.out), words: T.words(code) };
}

/** The hint beside a field. `over` as above: until then it says only that the light is on. */
export const hintText = (s, over, T) => (!over ? `${T.where(s)}. ${T.isLit}` : s.out ? T.fellAt(s) : `${T.where(s)}. ${isPerfect(s) ? T.isPerfect : T.isShort}`);

/** Where the address says to start: ?year=1988&at=60&guess=20. What makes no sense is left out; without a time the opening comes first. */
export function startFrom(query, years, guesses) {
  const number = name => (query.get(name)?.trim() && Number.isFinite(+query.get(name)) ? +query.get(name) : null), year = number('year'), guess = number('guess');
  return { year: years.includes(year) ? year : years[0], time: number('at'), guess: guesses.includes(guess) ? guess : null };
}

export const aliveAfter = (sides, batters) => sides.filter(s => darkAfter(s) > batters);

// ---- Places on the wall ----

/** Slots for n fields in a w by h box, as centre x, centre y and height. Many fields nest like fish scales; few sit in plain rows. */
export function slots(n, w, h) {
  const nested = n > 30, pitch = nested ? 0.78 : 1, stagger = nested ? 0.5 : 0;
  const ways = [];
  for (let rows = 1; rows <= n; rows++) {
    const cols = Math.ceil(n / rows);
    const size = Math.min(w / (cols + stagger) / RATIO, h / ((rows - 1) * pitch + 1));
    ways.push({ size, rows, cols, spare: rows * cols - n });
  }
  // Of the ways that make the fields nearly as big as they can be, take the one with the fullest last row.
  const biggest = Math.max(...ways.map(v => v.size));
  const { rows, cols, size } = ways.filter(v => v.size > biggest * (nested ? 0.95 : 0.999)).reduce((a, b) => (b.spare < a.spare ? b : a)), out = [];
  const stepX = Math.min(w / (cols + stagger), size * RATIO * 1.08), stepY = rows > 1 ? Math.min((h - size) / (rows - 1), size * pitch * 1.08) : 0;
  for (let row = 0, done = 0; row < rows; row++) {
    // Nested rows are full and the last one takes what is left, in the middle. Plain rows share evenly.
    const count = nested ? Math.min(cols, n - done) : Math.round(n * (row + 1) / rows) - done;
    const left = w / 2 - (nested ? (cols + stagger) / 2 - (row % 2) / 2 - Math.floor((cols - count) / 2) : count / 2) * stepX;
    for (let c = 0; c < count; c++) out.push([left + (c + 0.5) * stepX, h / 2 + (row - (rows - 1) / 2) * stepY, size * 0.96]);
    done += count;
  }
  return out;
}

const wall = (ids, places) => ({ ids, places, at: new Map(ids.map((id, k) => [id, places[k]])) });

/** The same wall after some have left: nobody travels far, because rows are refilled from the nearest fields. */
function closeRanks(before, ids, w, h) {
  const places = slots(ids.length, w, h);
  if (ids.length <= 16) return wall([...ids].sort((a, b) => a - b), places); // few enough to read as a calendar again
  const here = id => before.at.get(id);
  const byRow = [...ids].sort((a, b) => here(a)[1] - here(b)[1] || here(a)[0] - here(b)[0]);
  const ordered = [];
  for (let from = 0; from < byRow.length;) {
    let to = from; while (to < places.length && places[to][1] === places[from][1]) to++;
    ordered.push(...byRow.slice(from, to).sort((a, b) => here(a)[0] - here(b)[0]));
    from = to;
  }
  return wall(ordered, places);
}

/** One field large, the others beside it (wide screens) or under it (tall screens). */
function spotlight(ids, star, w, h) {
  const others = ids.filter(id => id !== star), n = others.length;
  const wide = w > h, big = wide ? Math.min(h, (n ? 0.68 : 1) * w / RATIO) : Math.min(w / RATIO, h * 0.62);
  const small = !n ? 0 : wide ? Math.min(h / Math.max(n, 2), (w - big * RATIO) / RATIO, big * 0.42) : Math.min(w / Math.max(n, 2) / RATIO, h - big);
  const at = new Map();
  if (wide) {
    const left = (w - big * RATIO - small * RATIO) / 2;
    at.set(star, [left + big * RATIO / 2, h / 2, big * 0.97]);
    others.forEach((id, k) => at.set(id, [left + big * RATIO + small * RATIO / 2, h / 2 + (k - (n - 1) / 2) * small, small * 0.92]));
  } else {
    const top = (h - big - small) / 2;
    at.set(star, [w / 2, top + big / 2, big * 0.97]);
    others.forEach((id, k) => at.set(id, [w / 2 + (k - (n - 1) / 2) * small * RATIO, top + big + small / 2, small * 0.92]));
  }
  return { ids, at };
}

// ---- What stands in front of the finished wall, as [left, top, right, bottom] ----

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const meets = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

/** The width of a line of text, estimated a little too wide, so that this file needs no canvas. `latin` is the width of one Latin letter, as a share of the type size. */
const wide = (string, px, latin) => [...string].reduce((sum, letter) => sum + px * (letter > '\u10ff' ? 0.9 : latin), 0);
/** A field with its label under it. */
export function frontBox(s, [x, y, size], T) {
  const half = Math.max(size * RATIO, wide(T.where(s), 15, 0.54) + 14) / 2 + 3;
  return [x - half, y - size / 2 - 3, x + half, y + size / 2 + 27];
}
/** Where a small field stands, and how big, while it is picked. */
export function rise([x, y, size], w, h) {
  const big = Math.max(size, Math.min(130, w * 0.3, h * 0.3));
  return [clamp(x, big * 0.68, w - big * 0.68), clamp(y, big * 0.55, h - big * 0.55), big];
}
/** A picked field with its hint, which sits above it, or below when there is no room. */
export function hintBox(s, place, w, h, T) {
  const [x, y, size] = rise(place, w, h), wants = wide(T.fellAt(s), 15.2, 0.45) + 23, across = Math.min(336, wants), tall = (wants > 336 ? 50 : 31) + 4;
  const above = y - size / 2 - tall >= 0, left = clamp(x - across / 2, 4, w - across - 4);
  return [Math.min(left, x - size * 0.68), above ? y - size / 2 - tall : y - size * 0.55, Math.max(left + across, x + size * 0.68), above ? y + size * 0.55 : y + size / 2 + tall];
}

// ---- The running order ----

/** Seconds for one batter, by how many fields are still lit: quick in the rush, slower as fields get big enough to watch. */
const pace = lit => (lit > 1000 ? 1.35 : lit > 100 ? 1.5 : lit > 5 ? 1.8 : 1.55);

export function makeShow(season, w, h, T) {
  const { sides } = season, acts = [], darkAt = new Float32Array(sides.length).fill(Infinity);
  let t = 0;
  const add = act => { acts.push({ from: t, move: 0, ...act }); t += act.lasts; return acts.at(-1); };
  const jitter = i => (Math.imul(i + 1, 2654435761) >>> 0) / 2 ** 32;

  const all = sides.map(s => s.i), whole = wall(all, slots(all.length, w, h));
  // Open close on one real field near the middle whose first batter hit a plain single.
  const lead = sides.filter(s => s.out === 1 && /^S[789]/.test(s.codes[0]))
    .reduce((a, b) => (off(a) < off(b) ? a : b));
  function off(s) { const [x, y] = whole.at.get(s.i); return Math.hypot(x - w / 2, y - h / 2); }
  add({ kind: 'open', batter: 1, layout: whole, lead: lead.i, playFrom: 0.2, playLasts: 1.7, pullFrom: 2.25, lasts: 3.65 });
  darkAt[lead.i] = 0.2 + 1.7 * LIGHTS_OUT;

  let layout = whole, lit = all;
  for (let batter = 1; batter <= LAST; batter++) {
    const up = lit.filter(i => sides[i].codes.length >= batter), next = lit.filter(i => darkAfter(sides[i]) > batter);
    const inning = Math.ceil(batter / THREE_OUTS);
    if (inning === 9 && lit.length <= 6) { // the last three batters, one field at a time, in calendar order
      for (const star of [...up].sort((a, b) => a - b)) {
        const final = batter === LAST, falls = darkAfter(sides[star]) === batter;
        const playLasts = final ? 2.3 : 1.5, wait = final && falls ? 1.5 : 0; // at the very end the lights hesitate
        add({ kind: 'spotlight', batter, star, layout: spotlight(lit, star, w, h), move: 0.45, playFrom: 0.5, playLasts,
          lasts: 0.5 + playLasts + wait + (final ? (falls ? 4.2 : 1) : falls ? 1.4 : 0.2) });
        if (falls) darkAt[star] = acts.at(-1).from + 0.5 + playLasts * LIGHTS_OUT + wait;
      }
    } else {
      const lasts = pace(lit.length), playLasts = lasts * 0.72, spread = lasts * 0.22;
      const act = add({ kind: 'batter', batter, layout, playFrom: 0, playLasts, lasts, late: new Float32Array(sides.length) }); // late: each field's own delay
      for (const i of up) {
        // Batter 1 runs outwards from the opening field; later ones start raggedly, as real ones would.
        const late = batter === 1 ? off2(i) : jitter(i * 31 + batter) * spread;
        act.late[i] = late;
        if (darkAfter(sides[i]) === batter && darkAt[i] === Infinity) darkAt[i] = act.from + late + playLasts * LIGHTS_OUT;
      }
      if (batter % THREE_OUTS === 0 && next.length && batter < LAST) {
        layout = closeRanks(layout, next, w, h);
        add({ kind: 'regroup', batter, layout, move: 1, lasts: 1.05 });
      }
    }
    lit = next;
  }
  function off2(i) { const [x, y] = whole.at.get(i), [lx, ly] = whole.at.get(lead.i); return Math.hypot(x - lx, y - ly) / Math.hypot(w, h) * 0.5; }

  if (lit.length) add({ kind: 'verdict', batter: LAST, layout: wall(lit, slots(lit.length, w, h)), move: 0.8, lasts: 3.2 });
  const home = { ids: all, at: new Map(whole.at) };
  // On the finished wall the ones that got far stay big enough to find: the finishers most, then those who fell in the last two innings.
  home.finishers = lit;
  home.near = sides.filter(s => s.out > 21).sort((a, b) => a.out - b.out).map(s => s.i);
  const front = [...lit, ...[...home.near].reverse()], stand = []; // stand: the room each one takes with its label
  const put = (i, place) => { home.at.set(i, place); stand.push(frontBox(sides[i], place, T)); };
  const big = (i, most) => most * (lit.includes(i) ? 1 : 0.6);
  if (w < 760) { // a phone has no room to spare: two by two in calendar order, with the foot of the wall left free for the tour
    const calendar = [...front].sort((a, b) => a - b), rows = Math.ceil(front.length / 2);
    const tall = (h - rise([0, 0, 0], w, h)[2] * 1.05 - 38) / rows, most = clamp(tall - 31, 24, Math.min(110, w * 0.2)); // never too small to see
    for (let row = 0; row < rows; row++) {
      const pair = calendar.slice(row * 2, row * 2 + 2), widths = pair.map(i => { const b = frontBox(sides[i], [0, 0, big(i, most)], T); return b[2] - b[0]; });
      const gap = (w - widths.reduce((a, b) => a + b)) / (pair.length + 1);
      pair.forEach((i, k) => put(i, [gap * (k + 1) + (k ? widths[0] : 0) + widths[k] / 2, tall * (row + 0.5) - 12, big(i, most)]));
    }
  } else for (const i of front) { // as close to its own place as it can stand without touching the others
    const [x0, y0] = whole.at.get(i), size = big(i, Math.min(110, h * 0.2));
    let best = [x0, y0, size], far = Infinity;
    for (let y = size / 2 + 3; y < h - size / 2 - 27; y += 4) for (let x = 0; x < w; x += 4) {
      const d = Math.hypot(x - x0, y - y0);
      if (d >= far) continue; // before the box: there are tens of thousands of places to try
      const box = frontBox(sides[i], [x, y, size], T);
      if (box[0] >= 0 && box[2] <= w && !stand.some(b => meets(b, box))) { far = d; best = [x, y, size]; }
    }
    put(i, best);
  }
  // The tour: tiny ones that got far, whose picture and hint touch none of the labelled ones.
  const clear = s => { const box = hintBox(s, whole.at.get(s.i), w, h, T); return !stand.some(b => meets(b, box)); };
  home.tour = sides.filter(s => s.out && s.out < 22 && clear(s)).sort((a, b) => b.out - a.out).slice(0, 12).map(s => s.i);
  add({ kind: 'end', batter: LAST, layout: home, move: 1.8, lasts: 1.8 });

  const order = [...darkAt].sort((a, b) => a - b);
  const firstTo = []; // for each batter number, the first field he put out
  for (const s of sides) if (s.out && !(darkAt[firstTo[s.out]] <= darkAt[s.i])) firstTo[s.out] = s.i;
  const actAt = time => acts.findLast(a => a.from <= time) ?? acts[0];
  /** The batter a lit field is facing at this moment, how far along that play is (0 to 1), and the outs so far. */
  const facing = (i, act, since) => {
    let batter = act.batter, k = 0;
    if (act.kind === 'batter') k = (since - act.late[i]) / act.playLasts;
    else if (act.kind === 'open') { if (i === act.lead) k = (since - act.playFrom) / act.playLasts; }
    else if (act.kind === 'spotlight') { if (i === act.star) k = (since - act.playFrom) / act.playLasts; else if (i < act.star) batter++; }
    else batter++;
    k = Math.min(1, Math.max(0, k));
    return { batter, k, outs: batter - 1 + (k >= LIGHTS_OUT && sides[i].out !== batter ? 1 : 0) };
  };
  return {
    acts, darkAt, firstTo, lasts: t, actAt, facing,
    /** What a visitor may know about field i at this moment: everything once it is dark or the show is over, else the outs so far. */
    known: (i, time) => ({ over: time >= t || darkAt[i] <= time, outs: facing(i, actAt(time), time - actAt(time).from).outs }),
    stillLit: time => { let lo = 0, hi = order.length; while (lo < hi) { const m = (lo + hi) >> 1; order[m] <= time ? lo = m + 1 : hi = m; } return order.length - lo; },
  };
}
