// The clock picks the pitch. Everything here is a pure function of the time and the list of games, in whole milliseconds,
// so every visitor in every time zone sees the same pitch.
const BALL = 'BIPV', STRIKE = 'CSKMQAT', FOUL = 'FLOR';
const STAYS = ['steal', 'caught stealing', 'picked off stealing', 'pickoff', 'wild pitch', 'passed ball', 'balk', 'other advance', 'indifference', 'foul error']; // the same batter goes on
const NO_HIT = [...STAYS.slice(0, -1), 'strikeout', 'walk', 'intentional walk', 'hit by pitch', 'interference'];
const OPEN = 7000, SIDE = 4600, END = 15000;
const ms = Math.round;

// Replays one game into beats: open, side, pitch, play, end. Each knows the board before it and after it.
export function beatsOf(game) {
  const beats = [], feels = [];
  let at = 0, bases = '', outs = 0, line = [[], []], score = [0, 0], half = '';
  const board = (p, more) => ({ inning: p.i, half: p.h, balls: 0, strikes: 0, outs, bases, line: line.map((l) => [...l]), score: [...score], ...more });
  const add = (beat) => { beats.push({ at, ...beat }); at += beat.dur; };
  const feel = (t, v) => feels.push({ t, v });

  add({ type: 'open', dur: OPEN, before: board({ i: 1, h: 0 }), after: board({ i: 1, h: 0 }), play: 0 });
  game.plays.forEach((p, play) => {
    const key = p.i * 2 + p.h, prev = beats.at(-1).after;
    if (key !== half) {
      half = key; bases = ''; outs = 0;
      if (play) add({ type: 'side', dur: SIDE, before: prev, after: board(p, { line: line.map((l) => [...l]) }), play });
      line[p.h][p.i - 1] = 0;
    }
    // A slow wire when much hangs on the pitch, a quick one when little does.
    const wire = ms(600 + 500 * p.u), fly = 480, rest = ms(1200 + 1900 * p.u), ours = p.h ? 1 : -1;
    // The count as recorded, or nulls where the file is silent. It is never guessed.
    let [balls, strikes] = p.c ? [...p.c].map(Number) : [null, null], now = board(p, { balls, strikes });
    [...p.p].forEach((code, pitch) => {
      const ends = pitch === p.p.length - 1 && !STAYS.includes(p.k);
      if (code === 'U') balls = strikes = null;
      else if (balls === null) { /* still unknown */ } else if (BALL.includes(code)) balls++;
      else if (STRIKE.includes(code) || (FOUL.includes(code) && strikes < 2)) strikes++;
      const after = board(p, { balls, strikes });
      const call = BALL.includes(code) ? 'BALL' : FOUL.includes(code) ? 'FOUL' : STRIKE.includes(code) ? 'STRIKE' : code === 'H' ? 'HIT HIM' : '';
      if (call && !ends) feel(at + wire + fly, (call === 'BALL' ? 1 : -1) * ours * (.05 + .1 * p.u));
      add({ type: 'pitch', dur: wire + fly + (ends ? (call ? 260 : 0) : rest), wire, fly, call, code, before: now, after, play, pitch, u: p.u });
      now = after;
    });
    // The play itself. When the pitches are missing from the record, the ball goes out with no count shown.
    const lead = p.p ? 0 : wire + fly, hit = !NO_HIT.includes(p.k);
    const legs = [...p.w].map(Number), before = now;
    const go = lead + (legs.length ? 650 : 0), hold = legs.length ? ms((p.f || !hit ? 700 : 350) + 1300 * p.u) : 0;
    const tell = go + hold + Math.max(0, legs.length - 1) * 430;
    let on = bases, ran = 0;
    for (const m of p.m.split(' ').filter(Boolean)) {
      const [from, how, to] = m;
      on = on.replace(from, '');
      if (how === 'x') outs++; else if (to === 'H') { score[p.h]++; line[p.h][p.i - 1]++; ran++; } else on += to;
    }
    bases = [...on].sort().join('');
    // A run after a catch is news on its own: the street waits for it.
    const late = ran && p.f ? 900 + ms(700 * p.u) : 0, run = 900, moving = /-|[123]x/.test(p.m) ? run : 0; // nobody to wait for when only the batter is out
    const news = late ? late + 600 : moving && !p.m.includes('x') ? run : 0; // from the first word to the whole of it: the runners must get there
    const after = board(p, STAYS.includes(p.k) && outs < 3 ? { balls, strikes } : {});
    feel(at + tell + late + (late ? 600 : 0), p.v);
    add({ type: 'play', dur: tell + late + moving + ms(1300 + 1800 * Math.abs(p.v)), lead, wire: lead && wire, go, hold, tell, late, news, run, legs, before, after, play, u: p.u });
  });
  const done = beats.at(-1).after, v = feels.at(-1).v;
  feel(at + 1500, v * .9); if (v > 0) { feel(at + 4500, v * .8); feel(at + 7500, v * .6); }
  add({ type: 'end', dur: END, before: done, after: done, play: game.plays.length - 1 });
  return { beats, feels, length: at };
}

// Moments with their own address, #1912: the game's id, the inning, 0 for the top or 1 for the bottom.
const MOMENTS = { 1912: ['BOS191210160', 10, 1] };
export const momentOf = (hash) => (Object.hasOwn(MOMENTS, hash.slice(1)) ? MOMENTS[hash.slice(1)] : undefined);

export function makeSchedule(games) {
  let start = 0;
  const list = games.map((g) => { const b = beatsOf(g), row = { ...g, ...b, start }; start += b.length; return row; });
  return { games: list, total: start };
}

// The last item whose `by` is not after x.
function find(list, by, x) {
  let lo = 0, hi = list.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (list[mid][by] <= x) lo = mid; else hi = mid - 1; }
  return lo;
}

// now: milliseconds since 1970 (Date.now()). Returns the game, play and pitch for that moment.
export function tune(now, schedule) {
  const x = ((Math.floor(now) % schedule.total) + schedule.total) % schedule.total;
  const n = find(schedule.games, 'start', x), game = schedule.games[n], t = x - game.start;
  const b = find(game.beats, 'at', t), beat = game.beats[b];
  return { n, game, t, b, beat, s: t - beat.at, play: beat.play, pitch: beat.pitch ?? null };
}

// How much of the play on the board has been told: 0 nothing yet, 1 the first word, 2 all of it.
export function told(beat, s) {
  if (beat.type !== 'play') return 0;
  return s < beat.tell ? 0 : s < beat.tell + beat.news ? 1 : 2;
}

export function upNext(now, schedule, count = 1) {
  const here = tune(now, schedule), list = [];
  let at = Math.floor(now) - here.t + here.game.length;
  for (let i = 1; i <= count; i++) { const game = schedule.games[(here.n + i) % schedule.games.length]; list.push({ game, at }); at += game.length; }
  return list;
}
