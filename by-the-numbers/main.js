import { parsePlay } from '../core/core.js';
import { lang, languageSwitch } from '../shared/lang.js';
import { direct } from './direct.js';
import { Drawing } from './draw.js';
import { CAMERAS, SPOTS, project, sizeAt } from './field.js';
import { picture } from './picture.js';
import { Rally } from './rally.js';
import { far } from './scene.js';
import { STRINGS } from './strings.js';
import { escape } from './svg.js';
import { asDouble, question, tell } from './words.js';

const $ = id => document.getElementById(id), T = STRINGS[lang];
document.title = `${T.name} · Rain Delay`;
for (const e of document.querySelectorAll('[data-t]')) { const [key, attribute] = e.dataset.t.split(':'); if (attribute) e.setAttribute(attribute, T[key]); else e.textContent = T[key]; }
$('about').innerHTML = T.about.replace('6-4-3', '<button type="button">$&</button>');       // press it to see it again
languageSwitch($('lang'));
for (const a of document.querySelectorAll('a[href^="."]')) a.search = location.search;     // a language chosen in the address goes along
const [odds, plays] = await Promise.all(['odds', 'plays'].map(f => fetch(`data/${f}.json`).then(r => r.json()).catch(() => null)));     // without them the plays are still acted out

const narrow = matchMedia('(max-width: 1100px), (max-aspect-ratio: 5/4)'), still = matchMedia('(prefers-reduced-motion: reduce)');
const coarse = matchMedia('(pointer: coarse)').matches, hand = matchMedia('(any-pointer: coarse)').matches ? 'touch' : 'mouse';
const camera = () => narrow.matches ? 'tall' : 'wide';
$('counted').textContent = odds ? T.counted(odds.seasons) : T.noCounts;
await document.fonts.ready;
const drawing = new Drawing($('field'), camera());

let scene, rally = null, start = 0, beats = [], play = null, invited = false, acted = false, shown = 0;
const now = () => (performance.now() - start) / 1000;

// ------------------------------------------------------------------ the text

/** Which characters of the code stand for which touch of the ball. */
function touchesIn(code, { fielders }) {
  const at = fielders.map(() => []);
  let k = -1, depth = 0, part = 'play';
  for (let i = 0; i < code.length && k < fielders.length; i++) {
    const c = code[i];
    if (c === '(') depth++; else if (c === ')') depth--;
    else if (depth === 0 && c === '/') part = 'more'; else if (depth === 0 && c === '.') part = 'runners';
    else if (/[1-9]/.test(c) && (part === 'play' ? depth === 0 || /^(CS|PO)/.test(code) : part === 'runners' && depth > 0) && !/TH/.test(code.slice(Math.max(0, i - 2), i))) {
      if (fielders[k] !== +c) { if (fielders[k + 1] === +c) k++; else continue; }
      at[k].push(i);
    }
  }
  return at;
}

function showCode(code, state = () => 'on') {
  $('lit').innerHTML = [...code].map((c, i) => `<span class="${state(i)}">${escape(c)}</span>`).join('');
  $('code').style.setProperty('--long', Math.max(9, code.length));
  $('lit').style.setProperty('--long', Math.max(9, code.length));
}
function showWords(text) { $('words').innerHTML = text.split(' ').map(w => `<span>${escape(w)}</span>`).join(' '); }
const reveal = share => { const all = $('words').children; for (let i = 0; i < all.length; i++) all[i].className = i < all.length * share ? 'on' : ''; };

const BASE = { 'runner on first': 1, 'runner on second': 2, 'runner on third': 3 };
const needs = p => p.assumed.map(a => BASE[a]).filter(Boolean);
/** How often the play is in the files, or null if that was not counted. */
function count(p) { const q = question(p); return odds && q ? odds.counts[q.key] ?? (q.sure ? 0 : null) : null; }
function howOften(p, real) {
  if (!odds) return T.noCounts;
  const n = count(p), rare = odds.rare[question(p)?.key];
  return n === null ? '' : n === 0 ? T.odds[real ? 'neverAgain' : 'never'](odds.games) : n === 1 ? T.odds.once(odds.games, ...rare) : rare ? T.odds.rare(odds.games, n, ...rare) : T.odds.often(odds.games, n, p.outs.length);
}

// ------------------------------------------------------------------ playing a code

let timeline = [], typing;                                       // [time, what to do], in order

function begin(next) {
  clearTimeout(typing);                                            // whatever starts now replaces what was being typed
  if (scene) next.follow(scene, now());
  scene = next;
  start = performance.now();
}

function playCode(code, { from = null, first = false } = {}) {
  code = code.replace(/\p{Surrogate}/gu, '');                       // half an emoji cannot stand in an address
  const read = parsePlay(code);
  $('code').value = code;
  history.replaceState(null, '', '#' + encodeURIComponent(code));
  current(from);
  rally = null;
  $('prompt').textContent = from?.dataset.say ?? '';
  $('odds').textContent = '';
  $('take').hidden = true;
  play = read.ok ? read : read.read;
  const bad = i => !read.ok && i >= read.at && i < read.at + read.part.length;
  if (!play) {
    showCode(code, i => bad(i) || !code.trim() ? 'bad' : '');
    showWords(tell(read, lang));
    reveal(1);
    $('take').hidden = true;
    begin(new Rally(camera()).scene);
    timeline = [];
    return;
  }
  const s = direct(play, camera()), where = touchesIn(code, play), lit = new Set();
  begin(s);
  if (first) start += 3000;                                        // time to read what this is
  beats = [0.6, s.contact, ...s.touches.map(t => t + 0.1), s.end];
  showWords(tell(read, lang));
  const paint = () => showCode(code, i => bad(i) ? 'bad' : lit.has(i) ? 'on up' : '');
  paint();
  const finish = s.end - 0.75;
  timeline = [
    ...s.touches.flatMap((t, i) => where[i]?.length ? [[t, () => { where[i].forEach(c => lit.add(c)); paint(); }]] : []),
    ...Array.from({ length: 12 }, (_, i) => { const t = s.contact + (finish - s.contact) * (i + 1) / 12; return [t, () => reveal((i + 1) / 12)]; }),
    [finish, () => {
      $('take').hidden = false;
      const long = /[/(.]/.test(code);                             // in a long code only the players' numbers stay dark
      showCode(code, i => bad(i) ? 'bad' : !long || lit.has(i) ? 'on' : '');
      $('odds').textContent = read.ok ? [howOften(play, from), needs(play).length ? T.odds.needs(needs(play)) : ''].join(' ').trim() : '';
      const double = asDouble(read);
      if (double) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = T.odds.asDouble(double.code, count(double), needs(double));
        b.addEventListener('click', () => choose(double.code));
        $('odds').append(b);
      }
    }],
    first ? [s.end + 1.8, ready] : [s.end + 0.6, () => { if (document.activeElement === $('code')) $('code').blur();      // so that the number keys play again
      if ($('prompt').textContent === (from?.dataset.say ?? '')) say(invited ? T.again : T.tryIt[hand]); showNext(); }],
  ].sort((a, b) => a[0] - b[0]);
}

// ------------------------------------------------------------------ your turn

function ready() {
  timeline = [];
  play = null;
  const next = new Rally(camera());
  begin(next.scene);
  rally = next;
  beats = [0.6];
  $('code').value = '';
  showCode('');
  showWords(T.inks);
  reveal(1);
  $('odds').textContent = '';
  $('take').hidden = true;
  $('prompt').textContent = T.turn[hand];
  wave(0.6);
  showNext();
}
/** Nobody there? Show three of the real plays, then wait quietly. */
function showNext() {
  if (shown < 3 && !acted && !still.matches) timeline.push([now() + 11, () => {
    const next = $('plays').querySelectorAll('button')[shown++];
    if (next && !acted && !document.hidden) playCode(next.dataset.code, { from: next });
  }]);
}
/** The numerals hop one after another: here, press one of us. */
function wave(t) { for (const n in SPOTS) rally?.scene.players[n].jump(t + n * 0.075, 0.26, 0.34); }

function press(n) {
  let t = now();
  if (!rally || rally.done) { rally = new Rally(camera()); begin(rally.scene); t = 0.45; }   // everyone hurries back first
  const first = !rally.started;
  if (!rally.press(n, t)) return;
  invited = true;
  const { chain } = rally, code = chain.map(c => c.by).join('-');
  if (first) { $('odds').textContent = ''; $('take').hidden = true; showWords(''); current(null); }
  $('prompt').textContent = first ? T[n >= 7 ? 'caughtNow' : 'throwNow'] : '';
  $('code').value = code;
  beats = [...rally.beats, rally.over];
  const got = chain.length - 1, paint = k => showCode(code, i => i <= k * 2 ? i % 2 ? 'on' : 'on up' : '');
  paint(got - 1);
  timeline = [[chain[got].t, () => paint(got)], [rally.over, settled]];
}

function settled() {
  const code = rally.code(), read = parsePlay(code);
  rally.done = true;
  play = read;
  $('code').value = code;
  history.replaceState(null, '', '#' + encodeURIComponent(code));
  showCode(code);
  showWords(tell(read, lang));
  reveal(1);
  const n = count(read);
  $('odds').textContent = howOften(read);
  $('prompt').textContent = T.result[n === 0 ? 'never' : ['none', 'one', 'two'][read.outs.length]];
  if (n !== null && n < rarest.n) rarest = { n, code };
  if (++made > 1 && rarest.code && rarest.code !== code) $('odds').textContent += ' ' + T.rarest(rarest.code, rarest.n);
  if (made === 2) showNames(false);
  $('take').hidden = false;
  timeline = [];
}
let rarest = { n: Infinity }, made = 0;

// ------------------------------------------------------------------ keys, one over each numeral

const keys = Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => {
  const b = document.createElement('button');
  b.type = 'button';
  b.setAttribute('aria-label', T.key(n));
  b.innerHTML = `<span>${T.position[n]}</span>`;
  b.addEventListener('click', e => { if (e.detail === 0) press(n); });              // Enter and Space
  b.addEventListener('pointerenter', () => near = n);
  b.addEventListener('pointerleave', () => { if (near === n) near = null; });
  $('keys').append(b);
  return [n, b];
}));
// Numerals crowd together near second base, so a press goes to the one whose middle is nearest, not to the button on top.
$('keys').addEventListener('pointerdown', e => {
  if (!e.target.closest('button')) return;
  e.preventDefault();
  const named = e.target.closest('span')?.parentElement;
  const off = b => { const r = b.getBoundingClientRect(); return Math.hypot(e.clientX - r.x - r.width / 2, e.clientY - r.y - r.height / 2); };
  const n = Object.keys(keys).reduce((a, k) => keys[k] === named || keys[a] !== named && off(keys[k]) < off(keys[a]) ? k : a);
  keys[n].focus({ focusVisible: false });
  press(+n);
});
let near = null;
/** The names of the positions stand under the numerals until two plays are made; then a button brings them back. */
function showNames(on) {
  $('keys').classList.toggle('quiet', !on);
  $('names').hidden = false;
  $('names').textContent = on ? T.noNames : T.names;
}
$('names').addEventListener('click', () => showNames($('keys').classList.contains('quiet')));
/** The keys follow the numerals while they move. */
function placeKeys(t) {
  const cam = CAMERAS[drawing.camera];
  $('keys').classList.toggle('home', [4, 6].every(n => far(scene.players[n].at(t).spot, SPOTS[n]) < 9));
  for (const n in keys) {
    const { spot } = scene.players[n].at(t), [x, y] = project(cam, spot), size = sizeAt(cam, spot), wide = Math.max(size * 0.95, cam.w * 0.115);
    Object.assign(keys[n].style, { left: `${(x / cam.w * 100).toFixed(1)}%`, top: `${((y - size * 0.48) / cam.h * 100).toFixed(1)}%`, width: `${(wide / cam.w * 100).toFixed(1)}%`, height: `${(Math.max(size * 1.05, wide) / cam.h * 100).toFixed(1)}%` });
    keys[n].style.setProperty('--feet', `${(50 + size * 48 / Math.max(size * 1.05, wide)).toFixed(0)}%`);
  }
}

for (const kind of ['pointerdown', 'keydown']) addEventListener(kind, () => acted = true, { capture: true });
addEventListener('keydown', e => {
  if (e.target === $('code') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (/^[1-9]$/.test(e.key)) press(+e.key);
});

// ------------------------------------------------------------------ typing, choosing, taking it away

$('code').addEventListener('input', () => {
  const code = $('code').value;
  rally = null;
  timeline = [];
  showCode(code);
  showWords('');                                                   // these were about another play
  $('odds').textContent = $('prompt').textContent = '';
  $('take').hidden = true;
  current(null);
  clearTimeout(typing);
  if (parsePlay(code).ok) typing = setTimeout(() => playCode(code), 700);
});
$('form').addEventListener('submit', e => { e.preventDefault(); playCode($('code').value); $('code')[coarse ? 'blur' : 'select'](); });
$('form').addEventListener('click', () => $('code').focus());
$('about').firstChild.addEventListener('click', () => choose('6-4-3 DP'));
$('code').addEventListener('focus', () => $('code').select());

function choose(code, options) {
  playCode(code, options);
  if (narrow.matches) scrollTo({ top: 0, behavior: still.matches ? 'auto' : 'smooth' });
}
/** The play in the list that is being shown, or null. */
function current(button) { for (const b of $('plays').querySelectorAll('button')) if (b === button) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }
if (!plays) $('plays').textContent = T.noList;
$('plays').append(...(plays ?? []).map(({ code, city, date }) => {
  const li = document.createElement('li'), title = T.titles[code];
  li.innerHTML = `<button type="button" data-code="${escape(code)}" data-say="${escape(T.realPlay(title, city, date))}"><b>${escape(title)}</b><span>${escape(T.where(city, date))}</span></button>`;
  li.firstChild.addEventListener('click', () => choose(code, { from: li.firstChild }));
  return li;
}));

const say = text => { $('prompt').textContent = text; };
$('save').addEventListener('click', () => {
  const file = $('code').value.replace(/[^\w-]+/g, '_').replace(/^_|_$/g, '') + '.svg', a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([picture($('code').value, 'wide', lang)], { type: 'image/svg+xml' }));
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  copy(`![${$('code').value}](${file})`, T.savedAndCopied(file), T.saved(file));
});
const copy = async (text, done, instead = T.refused) => { try { await navigator.clipboard.writeText(text); say(done); } catch { say(instead); } };
$('link').addEventListener('click', () => copy(location.href, T.linkCopied));
$('tag').addEventListener('click', () => copy(`<script type="module" src="${new URL('ball-play.js', import.meta.url)}"></script>\n<ball-play code="${escape($('code').value)}" lang="${lang}"></ball-play>`, T.tagCopied));

// Whoever came from the wall of lights gets a way back to the same place on it, also after changing the language here.
const page = url => url.split(/[?#]/)[0].replace(/index\.html$/, ''), from = page(document.referrer), wall = page($('back').href);
try {
  if (from === wall) sessionStorage.setItem('wall', 1); else if (from !== page(location.href)) sessionStorage.removeItem('wall');
  $('back').hidden = !sessionStorage.getItem('wall');
} catch {}
if (from === wall && history.length > 1) $('back').addEventListener('click', e => { e.preventDefault(); history.back(); });

// ------------------------------------------------------------------ every frame

function frame() {
  let t = now();
  while (timeline.length && timeline[0][0] <= t) { timeline.shift()[1](); t = now(); }
  for (const n in keys) { const p = scene.players[n], to = near === +n && rally ? 1 : 0; p.perk = (p.perk ?? 0) + (to - (p.perk ?? 0)) * 0.25; }
  const shown = still.matches ? beats.findLast(b => b <= t) ?? 0 : t;
  drawing.show(scene.frame(shown));
  placeKeys(shown);
  requestAnimationFrame(frame);
}
narrow.addEventListener('change', () => { drawing.setCamera(camera()); scene.look(camera()); });

/** The code in the address. Unlike decodeURIComponent, this never throws. */
const asked = () => new URLSearchParams('c=' + location.hash.slice(1).replace(/\+/g, '%2B')).get('c').slice(0, 200);
addEventListener('hashchange', () => playCode(asked() || '6-4-3 DP'));
playCode(asked() || '6-4-3 DP', { first: !asked() });
frame();
