import { languageSwitch, lang } from '../shared/lang.js';
import { drawPlay, drawGathering, startSpecks, ballSpeck, CELL, NIGHT, CREAM, BATTER, LIGHTS_OUT } from './field.js';
import { width, height, dpr, setView, calm, ease, clamp, ground, corner, darkField, text, plate, under } from './paint.js';
import { makeShow, readSeason, startFrom, cardText, hintText, aliveAfter, isPerfect, rise, LAST } from './show.js';
import { play } from './codes.js';
import { strings } from './strings.js';
import { watch } from './live.js';
import { places, changes, headline, drawTonight, isLit, bestRun, ACTS, MOVES } from './tonight.js';

const T = strings[lang], FACE = `${lang === 'ko' ? '"Korean Text", ' : ''}Jost, Futura, sans-serif`;
const YEARS = [2010, 1988, 2012], GUESSES = [0, 2, 20, 200]; // in the order they are offered
const $ = id => document.getElementById(id);
const canvas = $('wall'), ctx = canvas.getContext('2d', { alpha: false });
const toWall = () => canvas.focus({ preventScroll: true });
const seasons = Object.fromEntries(YEARS.map(y => [y, fetch(new URL(`data/${y}.json`, import.meta.url)).then(r => r.json()).catch(() => null)]));

let season, show, time = 0, playing = false;
let begun = false;      // the visitor has chosen a number, or just to watch
let guess = null;       // how many they said would stay lit
let live = null;        // tonight's wall, while it is on screen
let picked = null;      // { i, since, by }: the field under the pointer, the arrow keys or the idle tour
let seen = [];          // what is on the wall now: [i, x, y, size], for clicks and arrow keys
let finalWall = null;   // the finished wall as one picture
let base = {};          // the ground of the many small fields as one picture; only fields that change are painted again

// ---- Words ----

const TITLE = `${T.name} · Rain Delay`;

/** Sets a line of text with its two key words strong and unbroken: Safari would break 4,860 at its comma in Korean. */
const say = (el, line) => el.replaceChildren(...line.split(/(\d+,\d+|perfect games?|퍼펙트게임)/).map((part, i) => (i % 2 ? Object.assign(document.createElement('strong'), { textContent: part }) : part)));

/** From the third inning on one field speaks for each batter: the first to go dark. With few left it speaks only for its own batter. */
function speaker(act) {
  if (act.batter < 7 || (act.kind !== 'batter' && act.kind !== 'regroup')) return undefined;
  const from = show.stillLit(time) > 10 ? 6 : act.batter;
  return season.sides[show.firstTo.findLast((i, batter) => batter >= from && show.darkAt[i] <= time)];
}

/** The one line under the wall, for a moment of the show. */
function call(act, since) {
  const { sides } = season, lit = show.stillLit(time), k = (since - act.playFrom) / act.playLasts;
  switch (act.kind) {
    case 'open': return since > act.playFrom + act.playLasts * LIGHTS_OUT ? T.andOut(T.words(sides[act.lead].codes[0])) : T.firstUp;
    case 'spotlight': {
      const s = sides[act.star], falls = s.out === act.batter, last = act.batter === LAST, hit = T.words(s.codes[act.batter - 1]), note = T.notes[s.note?.name];
      if (k < LIGHTS_OUT) return T.before(s, 28 - act.batter);
      if (!falls) return last ? T.andAll(hit) : T.andLit(hit);
      const gone = time - show.darkAt[act.star];
      if (gone < 0) return note?.call ?? T.onBase;
      return gone > 1.8 && note ? note.short : last ? T.oneShort : T.andOut(hit);
    }
    case 'verdict': return T.verdict(lit);
    case 'end': return `${guess === null ? '' : `${T.guessed(guess, lit)}\n`}${T.open}`;
    default: {
      if (act.batter === 1) return T.sameMoment(sides.length);
      if (act.batter < 3 || (act.batter === 3 && act.kind === 'batter')) return T.yellow;
      if (act.batter < 5) return T.closer;
      if (act.batter < 7) return T.whole;
      const fell = speaker(act);
      return fell ? T.fell(fell) : T.left(lit, 28 - act.batter - (act.kind === 'regroup'));
    }
  }
}

// ---- Drawing ----

/** How a side ended, for darkField: the outs before it, and the base the last batter got to. */
const ending = s => (s.out === null ? { outs: s.codes.length } : { outs: s.out - 1, base: s.plays[s.out - 1].base });
/** City, date and, when there is room, the pitching side in the empty corner beside home plate. */
function label(c, s, x, y, size, right = '') {
  const px = clamp(size * 0.052, 12, 26), left = x - size * CELL.w / CELL.h / 2 + 2, base = y + size / 2;
  const lines = [T.city(s.city), T.day(s), ...(size > 260 ? [T.side(s)] : [])];
  lines.forEach((line, n) => text(c, line, left, base - px * (0.3 + 1.15 * (lines.length - 1 - n)), px, { weight: n ? 400 : 600 }));
  if (right) text(c, right, x + size * CELL.w / CELL.h / 2 - 2, base - px * 0.3, px * 1.25, { align: 'right' });
}

function draw() {
  if (live) {
    ctx.fillStyle = NIGHT; ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (live.sides.length) seen = drawTonight(ctx, live, (performance.now() - live.since) / 1000, T);
    else { seen = []; const size = Math.min(260, height * 0.7, width * 0.6); darkField(ctx, { outs: 0 }, width / 2, height / 2, size, 9, false); }
    if (picked) drawPicked();
    return;
  }
  const act = show.actAt(time), before = show.acts[show.acts.indexOf(act) - 1], since = time - act.from;
  const m = act.move ? ease(clamp(since / act.move, 0, 1)) : 1;
  ctx.fillStyle = NIGHT; ctx.fillRect(0, 0, canvas.width, canvas.height);
  seen = [];
  if (act.kind === 'end') drawEnd(act, before, m);
  else if (calm.matches && m < 1) { // no travel: the old wall fades into the new one
    ctx.globalAlpha = 1 - m; drawWall(before, before.lasts, null, 1);
    ctx.globalAlpha = m; seen = []; drawWall(act, since, null, 1);
    ctx.globalAlpha = 1;
  } else drawWall(act, since, before, m);
  if (picked) drawPicked();
}

/** Thousands of small fields at once, so this loop stays plain. */
function smallPlays(act, since) {
  const { ids, places } = act.layout, { darkAt } = show;
  seen = act.layout.seen ??= ids.map((i, n) => [i, ...places[n]]);
  if (act.kind !== 'batter') return;
  startSpecks(ctx);
  for (let n = 0; n < ids.length; n++) {
    const i = ids[n];
    if (darkAt[i] <= time) continue;
    let k = clamp((since - act.late[i]) / act.playLasts, 0, 1);
    if (calm.matches) k = k < 0.5 ? 0 : 1;
    const [x, y, size] = places[n], h = size * dpr;
    ballSpeck(ctx, x * dpr - h * CELL.w / CELL.h / 2, y * dpr - h / 2, h, season.sides[i].plays[act.batter - 1], k);
  }
}

const newLayer = () => Object.assign(document.createElement('canvas'), { width: canvas.width, height: canvas.height, dpr });
const isTiny = layout => layout.at.get(layout.ids[0])[2] <= 40 && layout.ids.length > 300;

/** The ground under a still wall of small fields, up to date for `time`. */
function smallGround(layout) {
  const { sides } = season;
  if (base.layout !== layout || base.time > time) {
    base = { layout, time: -1, canvas: newLayer() };
    const c = base.canvas.getContext('2d', { alpha: false });
    c.fillStyle = NIGHT; c.fillRect(0, 0, canvas.width, canvas.height);
    for (const i of layout.ids) if (show.darkAt[i] > time) ground(c, ...layout.at.get(i), true, 0, false);
  }
  const c = base.canvas.getContext('2d', { alpha: false });
  for (const i of layout.ids) if (show.darkAt[i] > base.time && show.darkAt[i] <= time) darkField(c, ending(sides[i]), ...layout.at.get(i), 9, false);
  base.time = time;
  return base.canvas;
}
/** Only the dark fields of a wall, so they can fade while the lit ones move off. */
function darkOnly(layout) {
  if (layout.dark) return layout.dark;
  const c = (layout.dark = newLayer()).getContext('2d');
  for (const i of layout.ids) if (show.darkAt[i] <= time) darkField(c, ending(season.sides[i]), ...layout.at.get(i), 9, false);
  return layout.dark;
}

function drawWall(act, since, before, m) {
  const { sides } = season, { at, ids } = act.layout, people = [];
  let camera = null;
  if (act.kind === 'open') camera = openingCamera(act, since);
  const still = isTiny(act.layout) && m === 1 && !camera;
  if (still) { ctx.drawImage(smallGround(act.layout), 0, 0); return smallPlays(act, since); }
  if (camera?.zoom < 2) { // far enough out to move one picture instead of thousands
    const [x, y] = camera(0, 0, 0);
    ctx.drawImage(smallGround(act.layout), x * dpr, y * dpr, canvas.width * camera.zoom, canvas.height * camera.zoom);
    return;
  }
  if (m < 1 && isTiny(before.layout)) {
    ctx.globalAlpha = Math.max(0, 1 - m * 2.5); ctx.drawImage(darkOnly(before.layout), 0, 0); ctx.globalAlpha = 1;
  } else if (m < 1) for (const i of before.layout.ids) if (!at.has(i)) { // leaving: dark fields shrink away where they stand
    const [x, y, size] = before.layout.at.get(i), left = size * (1 - Math.min(1, m * 2.5));
    if (left > 2) darkField(ctx, ending(sides[i]), x, y, left, 9, true);
  }
  for (const i of ids) {
    const s = sides[i];
    let [x, y, size] = at.get(i);
    if (m < 1) { const [x0, y0, s0] = before.layout.at.get(i) ?? [x, y, 0]; x = x0 + (x - x0) * m; y = y0 + (y - y0) * m; size = s0 + (size - s0) * m; }
    if (camera) {
      [x, y, size] = camera(x, y, size);
      if (x < -size || x > width + size || y < -size || y > height + size) continue;
    }
    const moving = m < 1 || (!!camera && since > act.pullFrom), ago = time - show.darkAt[i];
    seen.push([i, x, y, size]);
    if (ago >= 0) { darkField(ctx, ending(s), x, y, size, ago, moving); if (size > 170 && !camera) label(ctx, s, x, y, size); continue; }

    // Lit. Work out how far along this field is with the current batter.
    let { batter: up, k, outs } = show.facing(i, act, since);
    if (calm.matches) k = k < 0.5 ? 0 : 1;
    ground(ctx, x, y, size, true, outs, moving);
    const p = s.plays[up - 1], won = act.star === i && act.batter === LAST && s.out === null && k >= LIGHTS_OUT;
    if (won || !p) drawGathering(ctx, ...corner(x, y, size), won && !calm.matches ? ease(clamp((since - act.playFrom - act.playLasts * LIGHTS_OUT) / 1, 0, 1)) : 1);
    else if (size > 40) people.push([...corner(x, y, size), p, k]);
    if (size > 170 && !camera) label(ctx, s, x, y, size, act.kind === 'verdict' ? T.allLit : act.star !== i ? '' : T.toGo(28 - act.batter));
  }
  for (const p of people) drawPlay(ctx, ...p, calm.matches && p[4] === 1);
  const fell = speaker(act), spot = fell && seen.find(([i]) => i === fell.i);
  if (spot && spot[3] < 170) under(ctx, T.where(fell), spot[1], spot[2] - spot[3] * 0.25 - 12); // on its own dark outfield; bigger fields carry their own label
}

/** Close on the first field, then pulled back until the whole wall fits. */
function openingCamera(act, since) {
  const [lx, ly, ls] = act.layout.at.get(act.lead), close = Math.min(height * 0.8, width * 0.86 * CELL.h / CELL.w) / ls;
  let q = clamp((since - act.pullFrom) / (act.lasts - act.pullFrom), 0, 1);
  q = calm.matches ? +(q > 0) : ease(q);
  const zoom = close ** (1 - q), stay = (zoom - 1) / (close - 1);
  const cx = lx + (width / 2 - lx) * stay, cy = ly + (height / 2 - ly) * stay;
  return Object.assign((x, y, size) => [cx + (x - lx) * zoom, cy + (y - ly) * zoom, size * zoom], { zoom });
}

function drawEnd(act, before, m) {
  const { sides } = season, { at, finishers, near, ids } = act.layout;
  if (!finalWall) {
    finalWall = newLayer();
    const c = finalWall.getContext('2d');
    c.fillStyle = NIGHT; c.fillRect(0, 0, finalWall.width, finalWall.height);
    const big = new Set([...finishers, ...near]);
    for (const i of ids) if (!big.has(i)) darkField(c, ending(sides[i]), ...at.get(i), 9, false);
    for (const i of near) {
      const [x, y, size] = at.get(i);
      plate(c, x, y, size); darkField(c, ending(sides[i]), x, y, size, 9, false);
      under(c, T.where(sides[i]), x, y + size / 2);
    }
  }
  const grow = calm.matches ? 1 : 1.3 - 0.3 * m;
  ctx.globalAlpha = m;
  ctx.drawImage(finalWall, canvas.width / 2 * (1 - grow), canvas.height / 2 * (1 - grow), canvas.width * grow, canvas.height * grow);
  ctx.globalAlpha = 1;
  if (m === 1) seen = (act.layout.seen ??= ids.filter(i => !finishers.includes(i)).map(i => [i, ...at.get(i)])).slice();
  for (const i of finishers) {
    let [x, y, size] = at.get(i);
    const [x0, y0, s0] = before.layout.at.get(i), q = calm.matches ? 1 : m;
    x = x0 + (x - x0) * q; y = y0 + (y - y0) * q; size = s0 + (size - s0) * q;
    seen.push([i, x, y, size]);
    plate(ctx, x, y, size);
    ground(ctx, x, y, size, true, LAST, q < 1);
    drawGathering(ctx, ...corner(x, y, size), 1);
    if (m === 1) under(ctx, T.where(sides[i]), x, y + size / 2);
  }
}

/** The field under the pointer. On the finished wall it rises, lights up and shows its last batter again. */
function drawPicked() {
  const spot = seen.find(([i]) => i === picked.i);
  if (!spot) { pick(null); return; }
  let [i, x, y, size] = spot;
  const s = season.sides[i], ended = !live && show.actAt(time).kind === 'end';
  if (ended && !isPerfect(s)) {
    [x, y, size] = rise([x, y, size], width, height);
    const since = (performance.now() - picked.since) / 1000, k = calm.matches ? 1 : clamp((since - 0.15) / 1.5, 0, 1);
    plate(ctx, x, y, size);
    if (k < LIGHTS_OUT) { ground(ctx, x, y, size, true, s.out - 1, true); drawPlay(ctx, ...corner(x, y, size), s.plays.at(-1), k); }
    else darkField(ctx, ending(s), x, y, size, calm.matches ? 9 : since - 0.15 - 1.5 * LIGHTS_OUT, true);
  } else if (picked.by !== 'pointer') {
    const [l, t, h] = corner(x, y, size * 1.06);
    ctx.strokeStyle = CREAM; ctx.lineWidth = 3 * dpr; ctx.strokeRect(l, t, h * CELL.w / CELL.h, h);
  }
  const tip = $('tip');
  tip.style.transform = `translate(${clamp(x - tip.offsetWidth / 2, 4, width - tip.offsetWidth - 4)}px, ${y - size / 2 - tip.offsetHeight - 4 < 0 ? y + size / 2 + 4 : y - size / 2 - tip.offsetHeight - 4}px)`;
}

// ---- Picking a field ----

function pick(i, by = 'pointer') {
  if (i === null) { picked = null; $('tip').hidden = true; return wake(); }
  if (picked?.i === i) return;
  picked = { i, by, since: performance.now() };
  $('tip').hidden = false;
  $('tip').setAttribute('aria-live', by === 'keys' ? 'polite' : 'off');
  $('tip').textContent = live ? T.tell(live.sides[i]) : hintText(season.sides[i], show.known(i, time).over, T);
  wake();
}
function nearest(x, y) {
  let best = null, far = Infinity;
  for (const [i, fx, fy, size] of seen) {
    const d = Math.hypot(fx - x, fy - y) / Math.max(size, 12) * (size > 40 ? 0.5 : 1); // a big field covers the small ones behind it
    if (d < far) { far = d; best = i; }
  }
  return far < 0.95 ? best : null;
}
function step(dx, dy) {
  const from = seen.find(([i]) => i === picked?.i);
  if (!from) return pick(nearest(width / 2, height / 2) ?? seen[0][0], 'keys');
  let best = null, far = Infinity;
  for (const [i, x, y] of seen) {
    const along = (x - from[1]) * dx + (y - from[2]) * dy, aside = Math.abs((x - from[1]) * dy) + Math.abs((y - from[2]) * dx);
    if (along > 1 && along + aside * 3 < far) { far = along + aside * 3; best = i; }
  }
  if (best !== null) pick(best, 'keys');
}

// ---- The card ----

let cardSide = null, cardKnown = null, cardFrom = 0, cardFrame = 0, resume = false;
let held = false; // the arrow keys stopped the show, not the Pause button
function openCard(i) {
  const s = season.sides[i], card = $('card');
  if (!card.open) { resume = (playing || held) && time < show.lasts; setPlaying(false); card.showModal(); }
  cardSide = s; cardKnown = show.known(i, time); cardFrom = performance.now();
  const told = cardText(s, cardKnown, T), note = T.notes[told.note?.name];
  $('card-title').textContent = T.whereYear(s, season.year);
  $('card-who').textContent = T.who(s);
  $('card-end').textContent = told.end;
  $('card-words').textContent = told.words ?? '';
  $('card').querySelector('code').textContent = told.code ?? '';
  $('card-code').lastElementChild.href = `../by-the-numbers/#${told.code ?? ''}`;
  $('card-code').hidden = $('again').hidden = !told.code;
  $('card-note').hidden = !note;
  $('card-note').replaceChildren(...(note ? [`${note.text} `, Object.assign(document.createElement('a'), { href: told.note.url, textContent: note.source, rel: 'noreferrer' })] : []));
  $('earlier').disabled = i === 0; $('later').disabled = i === season.sides.length - 1;
  nextCardFrame();
}
function nextCardFrame() { cancelAnimationFrame(cardFrame); cardFrame = requestAnimationFrame(drawCard); }
/** Acts out the batter that ended it, on one large field. */
function drawCard() {
  if (!$('card').open) return;
  const c = $('play').firstElementChild, w = $('play').clientWidth, h = $('play').clientHeight, s = cardSide;
  if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) Object.assign(c, { width: Math.round(w * dpr), height: Math.round(h * dpr), dpr });
  const g = c.getContext('2d'), size = Math.min(h * 0.92, w * 0.96 * CELL.h / CELL.w), since = (performance.now() - cardFrom) / 1000 - 0.4;
  const p = s.plays.at(-1), k = calm.matches ? 1 : clamp(since / 2.2, 0, 1), falls = s.out !== null;
  g.fillStyle = NIGHT; g.fillRect(0, 0, c.width, c.height);
  if (!cardKnown.over) { // still lit: everyone waits for the pitch, and nothing of what comes next is drawn
    ground(g, w / 2, h / 2, size, true, cardKnown.outs, false);
    return drawPlay(g, ...corner(w / 2, h / 2, size), s.plays[0], 0);
  }
  if (falls && k >= LIGHTS_OUT) {
    darkField(g, ending(s), w / 2, h / 2, size, calm.matches ? 9 : since - 2.2 * LIGHTS_OUT, false);
  } else {
    ground(g, w / 2, h / 2, size, true, s.codes.length - (k < LIGHTS_OUT ? 1 : 0), false);
    drawPlay(g, ...corner(w / 2, h / 2, size), p, k, calm.matches);
  }
  if (since < 3) nextCardFrame();
}
addEventListener('resize', nextCardFrame);
$('card').addEventListener('close', () => { if (resume) setPlaying(true); toWall(); });
$('card').addEventListener('click', e => { if (e.target === $('card')) $('card').close(); });
$('close').onclick = () => $('card').close();
$('again').onclick = () => { cardFrom = performance.now(); nextCardFrame(); };
$('earlier').onclick = () => openCard(cardSide.i - 1);
$('later').onclick = () => openCard(cardSide.i + 1);
// Coming back from the other page, or changing the language, lands on the same moment of the show. Kept out of the address, so that a shared link still starts with the opening.
const keepMoment = () => { if (begun && season) history.replaceState({ year: season.year, time, guess }, ''); };
$('card-code').lastElementChild.onclick = keepMoment;

// ---- The opening ----

const DEMO = [play('63/G6'), play('S8')], DEMO_PLAY = 2.4, DEMO_REST = 1.8; // seconds
let demoFrom = 0;
function openIntro() {
  resume = playing || held;
  setPlaying(false);
  say($('rule'), T.rule); say($('scene'), live ? T.tonightScene : T.scene(season.year, season.sides.length));
  $('question').hidden = $('choices').hidden = $('just').hidden = begun || !!live;
  $('go-on').hidden = !begun && !live;
  $('intro').hidden = false; document.body.classList.add('asking');
  if ($('question').hidden) $('go-on').focus();
  demoFrom = performance.now(); requestAnimationFrame(drawDemo);
}
function closeIntro() {
  $('intro').hidden = true; document.body.classList.remove('asking');
  if (resume) setPlaying(true);
  toWall(); $('board').scrollIntoView({ block: 'end' }); // on a low screen the page is taller: the count matters more than the title
}
function begin(number) { guess = number; begun = true; time = 0; closeIntro(); setPlaying(true); }
/** One out, then one batter who reaches base, over and over, with the two words a stranger needs. */
function drawDemo(now) {
  if ($('intro').hidden) return;
  const [c, said] = $('demo').children, w = c.clientWidth, h = c.clientHeight, each = DEMO_PLAY + DEMO_REST;
  if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) Object.assign(c, { width: Math.round(w * dpr), height: Math.round(h * dpr), dpr });
  const g = c.getContext('2d'), size = Math.min(h * 0.98, w * 0.86 * CELL.h / CELL.w), u = size / CELL.h, px = clamp(size * 0.075, 14, 22), at = [w / 2, h / 2, size];
  const since = Math.max(0, now - demoFrom) / 1000 % (2 * each), n = Math.floor(since / each), k = clamp((since % each) / DEMO_PLAY, 0, 1), done = k >= LIGHTS_OUT;
  g.fillStyle = NIGHT; g.fillRect(0, 0, c.width, c.height);
  if (n && done) darkField(g, { outs: 1, base: 1 }, ...at, since - each - DEMO_PLAY * LIGHTS_OUT, false);
  else { ground(g, ...at, true, n + (done ? 1 : 0), false); drawPlay(g, ...corner(...at), DEMO[n], calm.matches ? +done : k); }
  text(g, T.batter, w / 2 - 27 * u, h / 2 + 54 * u, px, { align: 'right', colour: BATTER }); // in the colour of the dot it names
  text(g, T.base, w / 2 + 52 * u, h / 2 + 27 * u, px);
  g.fillStyle = CREAM; g.fillRect((w / 2 + 26 * u) * dpr, (h / 2 + 24.4 * u) * dpr, 23 * u * dpr, 1.5 * dpr); // from the word to the base
  const line = done ? (n ? T.demoOn : T.demoOut) : '\u00a0';
  if (said.textContent !== line) said.textContent = line;
  requestAnimationFrame(drawDemo);
}
$('choices').append(...GUESSES.map(n => Object.assign(document.createElement('button'), { textContent: T.choice(n), onclick: () => begin(n) })));
$('just').onclick = () => begin(null);
$('go-on').onclick = closeIntro;
$('explain').onclick = () => ($('intro').hidden ? openIntro() : begun || live ? closeIntro() : undefined);

// ---- Tonight ----

function openTonight() {
  stopTour(); if (picked) pick(null);
  const back = playing || held || (!$('intro').hidden && resume);
  setPlaying(false);
  live = { sides: [], places: places([], 1, 1), changed: new Map(), since: 0, call: T.asking, title: T.tonight, back };
  if (!$('intro').hidden) { resume = false; closeIntro(); }
  shown = {}; document.body.classList.add('live'); document.body.classList.remove('ended');
  $('about').textContent = ''; $('tonight').hidden = $('pause').hidden = $('next').hidden = true; $('scores').hidden = $('back').hidden = false;
  $('back').textContent = T.back(season.year); canvas.setAttribute('aria-label', T.tonightWall);
  layOut(); toWall();
  live.stop = watch(news, () => { live.call = T.failed; wake(); });
}
function closeTonight() {
  live.stop();
  const { back } = live;
  live = null; shown = {}; document.body.classList.remove('live', 'empty');
  if (picked) pick(null);
  document.title = TITLE; canvas.setAttribute('aria-label', T.wall); $('stage').style.minHeight = '';
  $('about').textContent = T.about(season.year); $('tonight').hidden = $('pause').hidden = false; $('scores').hidden = $('back').hidden = true;
  layOut();
  if (!begun) openIntro(); else if (back) setPlaying(true);
  $('tonight').focus({ preventScroll: true });
}
/** A new state of the evening has come in. */
function news(evening) {
  const { league, sides } = evening, best = bestRun(sides), chosen = picked && live.sides[picked.i].id;
  Object.assign(live, { before: live.sides.length ? live.places : undefined, changed: changes(live.sides, sides), sides, since: performance.now() });
  live.call = headline(evening, T);
  $('about').textContent = sides.length ? T.tonightAbout[league] : '';
  live.title = best ? T.run(best.out, best.team) : T.tonight;
  if (picked) { picked.i = sides.findIndex(s => s.id === chosen); if (picked.i < 0) pick(null); }
  layOut();
}
$('tonight').onclick = openTonight;
$('back').onclick = closeTonight;

// ---- Clock and board ----

for (let i = 0; i < LAST; i++) $('outs').append(document.createElement('li'));
let shown = {};
const put = (key, value, apply) => { if (shown[key] !== value) { shown[key] = value; apply(value); } };
function outs(n, now) { [...$('outs').children].forEach((li, i) => { li.className = i < n ? 'done' : now && i === n ? 'now' : ''; }); }
function board() {
  if (live) {
    if (live.changed.size && !calm.matches && performance.now() - live.since < ACTS * LIGHTS_OUT * 1000) return; // the wall tells it first
    const longest = Math.max(0, ...live.sides.map(s => s.out)), told = picked && T.tell(live.sides[picked.i]);
    if (told && $('tip').textContent !== told) $('tip').textContent = told;
    put('name', live.title, t => { document.title = t; });
    put('empty', !live.sides.length, e => { document.body.classList.toggle('empty', e); });
    put('lit', live.sides.filter(isLit).length, n => { $('lit').firstElementChild.textContent = n; });
    put('batter', longest, n => { $('batter').textContent = T.longest(n); outs(n, false); });
    return put('call', live.call, t => say($('call'), t));
  }
  const act = show.actAt(time), ended = act.kind === 'end';
  put('lit', show.stillLit(time), n => { $('lit').firstElementChild.textContent = n.toLocaleString('en-US'); });
  const up = act.kind === 'regroup' ? act.batter + 1 : act.kind === 'verdict' || ended ? LAST + 1 : act.batter;
  put('batter', up, b => { $('batter').textContent = T.batterOf(Math.min(b, LAST)); outs(b - 1, true); });
  put('call', call(act, time - act.from), t => say($('call'), t));
  put('ended', time >= show.lasts, e => {
    document.body.classList.toggle('ended', e);
    if (e) say($('batter'), T.tally(show.stillLit(time), season.sides.length));
    $('next').hidden = !e; $('pause').textContent = e ? T.again : playing ? T.pause : T.play;
  });
}

let ticking = false, stamp = 0, tour = 0;
function wake() {
  if (ticking || !show) return; // nothing to draw before the season has come in
  ticking = true; stamp = performance.now(); requestAnimationFrame(tick);
}
function tick(now) {
  const ended = time >= show.lasts;
  if (playing && !ended) time = Math.min(show.lasts, time + Math.min(0.1, (now - stamp) / 1000));
  stamp = now;
  draw(); board();
  if (time >= show.lasts && !ended) startTour();
  ticking = live ? now - live.since < (ACTS + MOVES) * 1000 + 100 : (playing && time < show.lasts) || (picked && now - picked.since < 2600 && time >= show.lasts);
  if (ticking) requestAnimationFrame(tick);
}
function setPlaying(on) {
  playing = on; held = false;
  if (on && picked) pick(null);
  $('pause').textContent = time >= show.lasts ? T.again : on ? T.pause : T.play;
  wake();
}

/** When the show is over and nobody has touched anything, the wall shows what a click would do: tiny ones that got far rise in turn, clear of the labels. */
function startTour() {
  const stops = show.acts.at(-1).layout.tour;
  let n = 0;
  clearInterval(tour);
  const next = () => (n < stops.length ? pick(stops[n++], 'tour') : stopTour());
  tour = setInterval(next, 3000);
  setTimeout(() => { if (tour && time >= show.lasts && !picked) next(); }, 900);
}
function stopTour() { if (tour) { clearInterval(tour); tour = 0; if (picked?.by === 'tour') pick(null); } }

function layOut() {
  const stage = $('stage');
  stage.style.minHeight = '';
  if (live) { // on a small screen a full evening is taller than the page, which then scrolls
    live.places = places(live.sides, stage.clientWidth, stage.clientHeight);
    stage.style.minHeight = `${Math.ceil(live.places.height)}px`;
  }
  setView(stage.clientWidth, stage.clientHeight, Math.min(devicePixelRatio || 1, stage.clientWidth < 760 ? 3 : 2), FACE);
  Object.assign(canvas, { width: Math.round(width * dpr), height: Math.round(height * dpr), dpr });
  finalWall = null; base = {};
  if (live) return wake();
  const share = show ? time / show.lasts : 0;
  show = makeShow(season, width, height, T);
  if (share === 1) time = show.lasts;
  if (time < 10) smallGround(show.acts[0].layout); // ready before the first frame, so pulling back does not stumble
  wake();
}
async function load(year) {
  stopTour(); picked = null; $('tip').hidden = true;
  const next = YEARS[(YEARS.indexOf(year) + 1) % YEARS.length], data = await seasons[year];
  if (!data) { $('call').textContent = T.broken; return false; }
  season = readSeason(data);
  show = null; shown = {}; time = 0; playing = begun;
  $('about').textContent = T.about(year);
  $('next').textContent = T.watch(next);
  seasons[next].then(after => {
    if (after && season.year === year) $('next').append(Object.assign(document.createElement('small'), { textContent: T.reachedLast(aliveAfter(readSeason(after).sides, LAST - 1).length) }));
  });
  layOut();
  return true;
}

canvas.addEventListener('pointermove', e => {
  stopTour();
  if (e.pointerType === 'touch' || (playing && !live && time < show.lasts)) return;
  pick(nearest(e.offsetX, e.offsetY));
});
canvas.addEventListener('pointerleave', () => { if (picked?.by === 'pointer') pick(null); });
canvas.addEventListener('click', e => { stopTour(); const i = nearest(e.offsetX, e.offsetY); if (live) pick(i, 'tap'); else if (i !== null) openCard(i); });
canvas.addEventListener('keydown', e => {
  if (!show) return; // the season has not come in yet
  const arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (arrow && !seen.length) return; // nothing on the wall to step to
  if (arrow) { stopTour(); if (playing && time < show.lasts) { setPlaying(false); held = true; } step(...arrow); }
  else if (live) return;
  else if (e.key === 'Enter' && picked) openCard(picked.i);
  else if (e.key === ' ') $('pause').click();
  else return;
  e.preventDefault();
});
$('pause').onclick = () => { stopTour(); if (time >= show.lasts) { time = 0; picked = null; $('tip').hidden = true; setPlaying(true); } else setPlaying(!playing); };
$('next').onclick = async () => { if (await load(YEARS[(YEARS.indexOf(season.year) + 1) % YEARS.length])) { guess = null; toWall(); } };

for (const el of document.querySelectorAll('[data-t]')) el.textContent = T[el.dataset.t];
for (const el of document.querySelectorAll('[data-label]')) el.setAttribute('aria-label', T[el.dataset.label]);
document.title = TITLE; canvas.setAttribute('aria-label', T.wall); canvas.setAttribute('aria-roledescription', T.wallKind);
$('lang').addEventListener('click', () => { keepMoment(); try { sessionStorage.setItem('moment', JSON.stringify(history.state)); } catch {} });
languageSwitch($('lang'));
let moment = null; try { moment = JSON.parse(sessionStorage.getItem('moment')); sessionStorage.removeItem('moment'); } catch {}

const from = moment ?? history.state ?? startFrom(new URLSearchParams(location.search), YEARS, GUESSES);
begun = from.time !== null;
if (await load(from.year)) {
  $('tonight').disabled = $('explain').disabled = $('pause').hidden = false;
  if (begun) { guess = from.guess; time = clamp(from.time, 0, show.lasts); wake(); } else openIntro();
  new ResizeObserver(() => { if ($('stage').clientWidth !== width || $('stage').clientHeight !== height) layOut(); }).observe($('stage'));
}
if (lang === 'ko') for (const weight of [400, 600]) document.fonts.load(`${weight} 16px "Korean Text"`, T.name); // for the canvas, which does not ask by itself
document.fonts.ready.then(() => { finalWall = null; wake(); });
