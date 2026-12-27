import { lang, languageSwitch } from '../../shared/lang.js';
import { makeSchedule, momentOf, tune, told, upNext } from './clock.js';
import { INK, TEAL, clamp, ease, mix, light } from './inks.js';
import { boardLayout, boardAt, drawBoard, drawMoving } from './board.js';
import { layout, lower, density, figure, poseOf, hasUmbrella, umbrella } from './crowd.js';
import { streetLayout, drawStill, drawWire, drawCar, drawRain, eventsAt, sheet } from './street.js';
import * as sound from './sound.js';
import { TEXT, stakes, result, firstWord, count, waitingFor, series } from './words.js';

const $ = (id) => document.getElementById(id), still = matchMedia('(prefers-reduced-motion: reduce)');
const back = $('back').getContext('2d', { alpha: false }), front = $('front').getContext('2d');

const put = (id, text) => { const el = $(id); if (el.textContent !== text) el.textContent = text; };

// the words that never change
const T = TEXT[lang];
document.title = `${T.title} · Rain Delay`; put('title', T.title); languageSwitch($('lang'));
put('note', T.note); put('sound', T.sound(false)); for (const id of ['stay', 'full', 'leave']) put(id, T[id]); $('sound').ariaLabel = T.soundName; $('links').ariaLabel = T.linksName;
for (const [id, name] of Object.entries(T.links)) put(id, name);

const games = await fetch('data/games.json').then((r) => r.json()).catch((e) => { put('call', T.failed); throw e; });
await Promise.allSettled([document.fonts.load('30px LeagueGothic'), document.fonts.load(`30px ${T.face[0]}`, T.board.outs)]); // without them the board uses the system's letters
const schedule = makeSchedule(games);

// #1912 shifts this visitor's clock to one half-inning. Everything after that runs as usual.
let moment, shift, came; // came: when this visitor walked into this street
function aim() {
  moment = momentOf(location.hash); shift = 0; came = performance.now();
  if (moment) {
    const g = schedule.games.find((x) => x.id === moment[0]);
    const first = g.beats.find((b) => b.type === 'pitch' && g.plays[b.play].i === moment[1] && g.plays[b.play].h === moment[2]);
    shift = tune(0, schedule).t + g.start + first.at - Date.now();
  }
  if (location.hash === '#on') stay(true);
  $('other').href = moment ? '#now' : '#1912'; put('other', moment ? T.toNow : T.to1912);
}

// Left on: the street, the board and the last words, in the rain. The buttons leave when nobody touches anything. #on in the address opens the page like this.
let on = false, loud = false, wet = false, wetSince = -1e6, before = false, lock, asking = false, idle;
const full = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {}); };
const press = (id, is) => { $(id).setAttribute('aria-pressed', is); put(id, T[id](is)); };
function setSound(is) { if (is === loud) return; loud = is; press('sound', is); if (is) sound.start(clock, schedule); else sound.stop(); }
function setRain(is) { if (is !== wet) wetSince = performance.now(); wet = is; press('rain', is); sound.mix(on, wet); }
function stay(is) {
  if (is === on) return;
  on = is; document.body.classList.toggle('on', on); setRain(on); awake(); touched();
  if (on) { before = loud; put('tap', T.tap(document.fullscreenEnabled)); return; }
  if (document.fullscreenElement) document.exitFullscreen();
  if (!before) setSound(false);
  if (location.hash === '#on') history.replaceState(null, '', location.pathname + location.search);
}
// The screen must not go dark. The browser drops the lock whenever the page is hidden, and may refuse one before the first press, so every press asks again.
async function awake() {
  if (on && !document.hidden && !asking && (!lock || lock.released)) { asking = true; lock = await navigator.wakeLock?.request('screen').catch(() => null); asking = false; }
  if (!on) lock?.release();
}
// A finger brings the buttons back with a whole tap, not on its way down: otherwise it would press a button that nobody could see.
function touched(e) { if (e?.type === 'pointermove' && e.pointerType !== 'mouse') return; clearTimeout(idle); document.body.classList.remove('idle'); if (on) idle = setTimeout(() => document.body.classList.add('idle'), loud ? 3000 : 8000); }
const begin = () => { put('tap', ''); setSound(true); full(); touched(); };
$('stay').addEventListener('click', () => { stay(true); begin(); });
$('sound').addEventListener('click', () => { put('tap', ''); setSound(!loud); });
$('rain').addEventListener('click', () => setRain(!wet));
$('full').addEventListener('click', full); $('full').hidden = !document.fullscreenEnabled;
$('leave').addEventListener('click', () => stay(false));
addEventListener('click', (e) => { if (on && !loud && $('tap').textContent && !e.target.closest('#controls')) begin(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') stay(false); });
for (const type of ['pointermove', 'keydown']) addEventListener(type, touched);
for (const e of document.body.children) e.addEventListener('click', touched); // not on the window: Safari on a phone makes no click of a tap unless the thing under the finger listens for one
addEventListener('click', awake); document.addEventListener('visibilitychange', awake);

addEventListener('hashchange', aim); aim();
const clock = () => Date.now() + shift;

let S, B, rows, last, textTop, key = '';
function resize() {
  const { clientWidth: W, clientHeight: H } = $('back'), dpr = Math.min(devicePixelRatio || 1, 2), box = (el) => document.querySelector(el).getBoundingClientRect();
  for (const c of [back, front]) { c.canvas.width = W * dpr; c.canvas.height = H * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0); }
  textTop = box('main').top - box('body').top; key = '';
  S = streetLayout(W, H, box('header').height, textTop); B = boardLayout(...S.board, T);
  document.body.style.setProperty('--wall', `${S.wall}px`); document.body.style.setProperty('--roof', `${S.roof}px`);
  rows = layout(W, S.top, textTop - (S.phone ? 4 : 16), S.phone).map((people) => people.map((p) => ({ ...lower(p, B.lid), umbrella: hasUmbrella(p, S) }))); last = rows.length - 1;
  if (!S.phone && W > 1260) rows.push([{ ...rows[last][0], id: 9001, r: H * .057, x: W * .788, y: textTop - H * .014, kind: 0, coat: TEAL, holds: true, bold: .3, slow: .4, bald: false }]);
}

function draw() {
  const now = clock(), at = tune(now, schedule), { game, beat, s, t } = at, sec = now / 1000 % 1e5, calm = still.matches;
  const shown = boardAt(beat, s, game.plays[beat.play], calm), { b } = shown, known = told(beat, s), waits = beat.type === 'play' && !known && beat.legs.length > 0 && s >= beat.go;
  // the light follows the innings; after the last out the sky goes back to noon for the next street
  const day = (b.inning - 1 + (b.half + b.outs / 3) / 2) / 9, dusk = beat.type === 'open' ? 0 : beat.type === 'end' ? mix(day, 0, ease((s - 9000) / 6000)) : day;
  const ink = light(dusk), lit = Math.floor(Math.max(0, dusk - .72) * 24);
  const k = [game.id, ink, lit, shown.names, shown.scores, JSON.stringify(b), known, beat.type === 'side' && b === beat.after, waits].join();
  if (k !== key) { key = k; drawStill(back, S, ink, dusk); drawBoard(back, B, game, shown, dusk > .85); words(at, b, known, waits); }

  front.clearRect(0, 0, S.W, S.H);
  const last = game.feels.filter((f) => f.t <= t && f.t > t - 9000).map((f) => ({ t: sec - (t - f.t) / 1000, v: f.v }));
  // birds: seconds since the last roar, which may have been the end of the game before
  const loud = game.feels.findLast((f) => f.t <= t && Math.abs(f.v) >= .5), wire = beat.type === 'pitch' ? beat.wire : beat.wire || 0;
  drawWire(front, S, sec, wire && s < wire + 200 ? s / wire : null, (loud ? t - loud.t : t + 7500) / 1000, calm);
  if (!calm) drawCar(front, S, sec);
  drawMoving(front, B, shown);

  const u = beat.u ?? 0, waiting = beat.type === 'play' && s < beat.tell ? 1 : 0;
  const feel = { t: sec, last, still: calm, here: moment ? NaN : (performance.now() - came) / 1000, tension: mix(clamp(u * 1.3), 1, waiting * ease(s / 500)), mood: clamp((b.score[1] - b.score[0]) / 5, -1, .5) * clamp(dusk) };
  crowd(feel, density(at), ink, dusk, sec, now);
  if (wet) drawRain(front, S, sec, textTop - 14, calm);
}

function crowd(feel, full, ink, dusk, sec, now) {
  const shade = S.W * mix(1.5, -.35, clamp(dusk * 1.02)); // where the shadow of the houses ends
  const events = eventsAt(sec, last + 1, (at) => (tune(now - (sec - at) * 1000, schedule).beat.u ?? 0) < .5);
  const change = (performance.now() - wetSince) / 1000, open = (p) => { const k = feel.still ? 1 : ease((change - p.slow * 5) / .5); return wet ? k : 1 - k; };
  rows.forEach((people, row) => {
    const dry = [];
    if (row > last) { front.fillStyle = INK; front.fillRect(0, textTop - 14, S.W, S.H); } // the words stand on this; the giant stands before it
    for (const p of people) {
      const gone = feel.still ? +(p.rank > full) : ease((p.rank - full) / .05); // 0 here, 1 gone home
      if (gone >= 1) continue;
      const pose = poseOf(p, feel), q = gone ? { ...p, x: p.x + p.side * gone * S.W * .6 } : p;
      if (gone) { pose.up += Math.abs(Math.sin(sec * 7 + p.bold * 9)) * .3; pose.turn = p.side; }
      const k = p.umbrella ? open(p) : 0;
      if (k) { pose.hat = null; pose.arms = 0; dry.push([q, pose, k]); }
      figure(front, q, pose, q.x + (q.y - S.top) * .9 < shade ? ink : null);
      const reads = events.find((e) => e.kind === 'paper' && e.row === row && Math.abs(p.x - e.u * S.W) < p.r * 2.4);
      if (reads) { const o = feel.still ? 1 : ease(reads.s / .6) * ease((reads.dur - reads.s) / .6); if (o) sheet(front, q.x + p.r * 2.9, q.y + p.r * 1.2, p.r * 3.4 * o, p.r * 3.2, .06); }
    }
    for (const a of dry) umbrella(front, ...a);
    for (const e of events) if (e.row === row) happen(e, people, feel, ink, shade);
  });
  if (rows.length === last + 1) { front.fillStyle = INK; front.fillRect(0, textTop - 14, S.W, S.H); }
}

function happen(e, line, feel, ink, shade) {
  if (feel.still && e.kind !== 'boy') return;
  const r = line[0].r, k = e.s / e.dur, x = e.dir > 0 ? mix(-60, S.W + 60, k) : mix(S.W + 60, -60, k), y = line[0].y + r * .8, lit = x < shade ? ink : null;
  const who = { id: e.slot, r: r * .92, x, y, kind: e.kind === 'late' ? 0 : 2, coat: INK, slow: e.u, bold: .5, rank: .5, bald: false, near: 0 };
  const pose = { dx: 0, up: Math.abs(Math.sin(e.s * 6)) * .35, drop: 0, turn: e.dir, tilt: e.dir * .06, arms: 0, hat: null, face: false };
  if (e.kind === 'late') figure(front, who, pose, lit);
  if (e.kind === 'newsboy') { figure(front, who, pose, lit); sheet(front, x + r * 1.9, y - r * (3.1 + pose.up + Math.sin(e.s * 3) * .3), r * 2.6, r * 2.1, Math.sin(e.s * 3) * .16); }
  if (e.kind === 'boy') { const p = line[Math.floor(e.u * line.length)], up = feel.still ? 1 : ease(e.s / 1.2) * ease((e.dur - e.s) / 1.2), boy = { ...who, x: p.x, y: p.y + p.r * mix(3, -3.4, up), r: p.r * .74, id: p.id + 7 }; figure(front, boy, poseOf({ ...boy, slow: .5, bold: .05 }, feel), lit); }
  if (e.kind === 'hat') { const hop = Math.abs(Math.sin(e.s * 2.4)) * r * 2.4; figure(front, { ...who, r: r * .9, kind: 1 }, { ...pose, up: -9, hat: { x: 0, y: -11 - hop / r, a: e.s * 2.2 * e.dir } }, lit); }
}

function words({ n, game, beat }, b, known, waits) {
  const { type, play } = beat, p = game.plays[play], prev = game.plays[play - 1], year = game.date.slice(0, 4);
  const over = type === 'end' || (known === 2 && play === game.plays.length - 1);
  put('place', T.place(game.home, game.date)); put('scene', T.scene(year)); put('replay', T.replay(year)); put('series', series(T, schedule.games, n, over));
  if (type === 'open') { const [call, whose] = T.opening(game); put('call', call); put('stakes', whose); }
  else if (type === 'end') { put('call', p[lang]); put('stakes', result(T, game, b)); }
  else {
    // the last thing told: this play, or the one before it in the same half-inning, or who comes to bat
    const same = prev && prev.i === p.i && prev.h === p.h;
    const before = (type === 'side' && b === beat.before) || same ? prev[lang] : T.toBat(b.half ? game.home : game.away);
    put('call', known === 1 ? firstWord(p[lang]) : known ? p[lang] : waits ? waitingFor(T, p) : (type !== 'side' && count(T, b)) || before);
    if (known === 2) put('said', p[lang]); // read aloud: the plays, not every pitch
    put('stakes', over ? result(T, game, b) : stakes(T, game, b));
  }
  const [soon] = upNext(clock(), schedule);
  put('soon', moment ? '' : T.next(soon.at, soon.game.home, soon.game.date));
}

let drawn = 0;
function frame(t) { // the next one first: a frame that fails must not stop the rest
  requestAnimationFrame(frame);
  if (on && t - drawn < 30) return; // thirty pictures a second are enough for a page that stays on all day
  drawn = t; draw();
}
resize(); frame(0);
requestAnimationFrame(() => { came = performance.now(); }); // a tab opened in the background is entered when it is first seen
// the words decide how much room the picture has: measure again whenever they or the window change size
const watch = new ResizeObserver(() => { resize(); draw(); });
for (const el of [document.body, document.querySelector('header'), document.querySelector('main')]) watch.observe(el);
window.street = { schedule, tune, clock }; // for a look in the console
