// The director: turns one play from the reader into a scene. All times and paths here are drawn, not measured.
import { BASES, SPOTS, Scene, far } from './scene.js';
import { CAMERAS, project, zoneSpot } from './field.js';

export const CONTACT = 1.15;                       // seconds from the start until bat meets ball
const RUN = { B: 2.75, other: 2.35 };              // seconds for one base, batter and others
const PLATE = [0.8, 1.6];
const BOX = { wide: [-19, 2], tall: [-24, 3] };                              // everything is drawn wide of its true place, so that nobody hides anybody
const LEAD = { 1: [53, 82], 2: [-14, 114], 3: [-66, 52] };
const order = ['B', 1, 2, 3, 'H'];
const AT = { 1: 1, 2: 'H', 3: 1, 4: 2, 5: 3, 6: 2 };          // the base each infielder looks after
const beside = (base, dx, dy) => [BASES[base][0] + dx, BASES[base][1] + dy];
const bagSpot = base => base === 'H' ? beside('H', 10, -5) : beside(base, base === 2 ? -9 : -10, 4);   // the fielder on one side of the bag,
const runSpot = base => base === 'H' ? beside('H', -9, 1) : beside(base, base === 2 ? 9 : 9, -3);      // the runner on the other
export const id = r => r === 'B' ? 'B' : 'r' + r;

/** Screen direction from a to b, length 1. */
function toward(s, a, b) {
  const p = project(s.cam, a), q = project(s.cam, b), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
  return [(q[0] - p[0]) / l, (p[1] - q[1]) / l];
}

// ------------------------------------------------------------------ gestures

/** Batter up, runners on, everyone breathing. */
export function setUp(s, needs = []) {
  const b = s.runner('B', s.cam === CAMERAS.tall ? BOX.tall : BOX.wide);
  s.bats.push({ by: b, swing: Infinity, drop: Infinity });
  b.pose(-9, -8.9, { tall: 0.95, bend: 0.12 });
  for (const r of needs) s.runner(id(r), LEAD[r]);
}
/** Everyone in the field bends a little as the pitch comes. */
export function ready(s, t0, t1) {
  for (const n of [3, 4, 5, 6, 7, 8, 9]) s.players[n].pose(t0 + n % 3 * 0.03, t1, { tall: 0.84, bend: 0.12 });
}
export function pitch(s, release, arrive, to = PLATE) {
  const p = s.players[1], quick = release < 0.3 ? 0 : 1;
  if (quick) p.pose(release - 0.62, release - 0.2, { lean: -0.34, bend: -0.45, tall: 1.12, ry: 0.12 });
  p.pose(release - 0.2, release + 0.04, { lean: 0.3, bend: 0.95, tall: 0.92, rx: 0.05, ry: -0.14 }, 'in').pose(release + 0.12, release + 0.5, { lean: 0, bend: 0, tall: 0.94, rx: 0, ry: 0 });
  s.fly(release, arrive, to, { trail: false, high: 3, arc: 1 });
}
export function swing(s, contact) {
  const b = s.players.B, bat = s.bats[0];
  bat.swing = contact - 0.14;
  b.pose(contact - 0.42, contact - 0.14, { lean: -0.16, bend: -0.2 }).pose(contact - 0.14, contact + 0.04, { lean: 0.2, bend: 0.35, tall: 1 }, 'in').pose(contact + 0.1, contact + 0.35, { lean: 0, bend: 0 });
}
/** Wind up away from the target, sling toward it. Returns nothing; the ball leaves at t. */
export function sling(s, p, t, target) {
  const [dx, dy] = toward(s, p.at(t).spot, target);
  p.pose(t - 0.26, t - 0.1, { lean: -0.34 * dx, bend: -0.5 * dx, tall: dy > 0.3 ? 0.84 : 1.04, rx: -0.12 * dx, ry: -0.08 * dy }, 'out')
    .pose(t - 0.1, t + 0.03, { lean: 0.42 * dx, bend: 0.55 * dx, tall: 1.1, rx: 0.2 * dx, ry: 0.2 * dy }, 'in')
    .pose(t + 0.1, t + 0.42, { lean: 0, bend: 0, tall: 1, rx: 0, ry: 0 });
}
/** Reach for a ball coming from "source" and give with it. */
export function take(s, p, t, source, how = 'throw') {
  const [dx, dy] = toward(s, p.at(t).spot, source);
  const reach = how === 'ground' ? { tall: 0.68, bend: 0.3 * dx, lean: 0.12 * dx, rx: 0.1 * dx, ry: -0.06 }
    : how === 'fly' ? { tall: 1.14, ry: 0.16, rx: 0.02, lean: 0, bend: 0 }
      : { lean: 0.36 * dx, bend: 0.4 * dx, tall: 1.06, rx: 0.2 * dx, ry: 0.12 * dy };
  p.pose(t - 0.3, t - 0.03, reach).pose(t, t + 0.09, { ...reach, tall: how === 'ground' ? 0.62 : 0.82, lean: (reach.lean ?? 0) * 0.4, rx: 0, ry: -0.05 }, 'out').rest(t + 0.1, t + 0.36);
}
/** Out: the X lands on the runner, who drops and fades. */
export function retire(s, r, t) {
  const p = s.players[r], spot = p.at(t).spot;
  p.go(t, t + 0.18, [spot[0] + (p.at(t).move.to[0] - spot[0]) * 0.06, spot[1] + (p.at(t).move.to[1] - spot[1]) * 0.06]);
  s.mark(t, 'X', p.at(t + 0.2).spot);
  const away = spot[1] < 20 ? -1 : 1;                             // he falls away from the fielder
  p.pose(t, t + 0.3, { lean: 0.55 * away, tall: 0.62, bend: 0.5 * away }, 'out').fade(t + 0.1, t + 0.7, 0.32);
  s.until(t + 0.9);
}
export function safe(s, r, t) { s.players[r].jump(t + 0.1, 0.24, 0.3); s.until(t + 0.6); }

export const throwTime = (a, b) => 0.24 + far(a, b) / 250;
export function hitTime(type, spot) {
  const d = far([0, 0], spot);
  return type === 'line' ? 0.2 + d / 330 : type === 'fly' ? 1.0 + d / 480 : type === 'pop' ? 1.35 + d / 700 : 0.28 + d / 215;
}
export const hitArc = (type, spot) => type === 'line' ? 9 : type === 'fly' ? 70 + far([0, 0], spot) / 7 : type === 'pop' ? 95 : 0;

/** Run through bases in turn. arrive: when to reach the last one. */
export function run(s, r, start, arrive, from, to) {
  const p = s.players[r], stops = [];
  for (let i = order.indexOf(from) + 1; i <= order.indexOf(to); i++) stops.push(order[i]);
  let t = start, at = p.at(start).spot;
  const whole = stops.reduce((sum, b, i) => sum + far(i ? runSpot(stops[i - 1]) : at, runSpot(b)), 0);
  for (const b of stops) {
    const next = t + (arrive - start) * far(at, runSpot(b)) / whole;
    p.go(t, next, runSpot(b));
    [t, at] = [next, runSpot(b)];
  }
}
export const running = (from, to) => Array.from({ length: Math.max(0, order.indexOf(to) - order.indexOf(from)) }, (_, i) => from === 'B' && i === 0 ? RUN.B : RUN.other).reduce((a, b) => a + b, 0);

// ------------------------------------------------------------------ a whole play

const IN_PLAY = new Set(['single', 'double', 'triple', 'homer', 'out', 'error', 'fielders choice', 'foul error']);
const STEALING = new Set(['steal', 'caught stealing', 'indifference']);

/** Where the ball is first touched, if the code does not give a zone. A step or two off, so that the fielder has to move. */
function landing(play, fielder) {
  const [x, y] = SPOTS[fielder] ?? [0, 200];
  if (play.bunt) return fielder === 5 ? [-24, 34] : fielder === 3 ? [24, 34] : [x * 0.3 - 7, 26];
  if (fielder === 2) return [9, 8];
  if (['single', 'double', 'triple'].includes(play.kind)) return fielder >= 7 ? [x * 0.94, y * 0.94] : [x + 10, y - 6];
  return fielder >= 7 ? [x + 22, y - 12] : fielder === 1 ? [6, 52] : [x + (x < 0 ? 13 : -13) * (fielder === 4 || fielder === 6 ? -0.7 : 1), y - 9];   // 4 and 6 step away from second, to leave room for whoever covers it
}

export function direct(play, camera = 'wide') {
  const s = new Scene(camera), touches = [];                    // touches: when each fielder has the ball, for the page to light the code
  setUp(s, play.needs);
  const batted = IN_PLAY.has(play.kind), first = play.fielders[0], picked = play.kind === 'pickoff' || play.kind === 'picked off stealing';
  const pickoff = picked ? first !== 2 : play.kind === 'caught stealing' && first === 1;     // the pitcher throws to a base and not to the plate; the catcher's pickoff comes after a pitch
  const type = play.hit ?? (batted && first >= 7 && play.kind === 'out' ? 'fly' : batted && first >= 7 || play.kind === 'homer' ? 'line' : 'ground');
  const T = pickoff ? 0.7 : CONTACT;
  s.until(T + 0.8);

  // 1. The pitch, and what the batter does with it.
  const catcher = s.players[2];
  if (!pickoff && play.kind !== 'balk' && play.kind !== 'no play') {
    ready(s, 0.35, 0.85);
    const wild = ['wild pitch', 'passed ball'].includes(play.kind) || play.also.some(a => ['wild pitch', 'passed ball'].includes(a.kind));
    if (batted) { pitch(s, T - 0.36, T); swing(s, T); }
    else if (play.kind === 'hit by pitch') { pitch(s, T - 0.36, T, [-12, 1]); s.players.B.pose(T, T + 0.12, { lean: -0.5, bend: -0.6, tall: 0.86 }, 'out').rest(T + 0.4, T + 0.8); s.fly(T, T + 0.5, [2, -4], { arc: 5, trail: false }); }
    else if (wild) {
      pitch(s, T - 0.36, T, [play.kind === 'passed ball' ? 4 : 14, 0]);
      s.fly(T, T + 0.7, [22, -14], { bounces: 3, trail: true });
      catcher.pose(T - 0.1, T + 0.05, { lean: 0.6, bend: 0.4, tall: 0.8, rx: 0.2 }).go(T + 0.25, T + 1.0, [20, -15]).pose(T + 0.9, T + 1.05, { tall: 0.7, lean: 0.1, bend: 0.1, rx: 0 });
    } else {
      pitch(s, T - 0.36, T + 0.1, catcher);
      if (play.kind.includes('walk')) catcher.pose(T - 0.35, T + 0.05, { lean: 0.32, rx: 0.12, tall: 0.95 }).rest(T + 0.4);
      else take(s, catcher, T + 0.1, SPOTS[1]);
    }
    if (play.kind === 'strikeout' && !play.flags.includes('C')) swing(s, T);
  } else if (play.kind === 'balk') {
    s.players[1].pose(0.4, 0.75, { lean: -0.3, bend: -0.4, tall: 1.08 }).pose(0.8, 0.95, { lean: 0.35, bend: 0.1, tall: 0.9 }, 'out').rest(1.4, 1.7);
  }

  // Somebody covers every bag a runner is going to.
  const wanted = new Set([...play.outs.map(o => o.at), ...play.moves.map(m => m.to)]);
  for (const o of play.outs) if (o.by.length === 1) wanted.delete(o.at);          // he goes there himself
  const left = (SPOTS[first]?.[0] ?? 0) < 0;
  if (batted) for (const [base, n] of [[1, 3], [3, 5], [2, left ? 4 : 6]]) if (wanted.has(base) && n !== first) s.players[n].go(T + 0.15, T + 1.05, bagSpot(base));

  // 2. The ball goes from hand to hand. Runners are timed afterwards against these moments.
  const outAt = new Map(), bagTouched = {};                      // runner -> time; base -> times the ball was there
  let t = pickoff ? 0.45 : T, last = pickoff ? SPOTS[1] : PLATE, side = null;
  const rundown = play.outs.find(o => o.how === 'base' && o.by.length >= 4 && o.at !== 1 && !o.by.includes(0));
  const caught = play.outs.find(o => o.how === 'caught');
  const erred = {}, chased = [], standing = {};                               // in a rundown: who already stands at each end
  for (const [i, f] of play.fielders.entries()) {
    const p = s.players[f];
    const outs = play.outs.filter(o => o.touch === i), wrong = play.errors.filter(e => e.touch === i);
    if (!p) { t += 0.5; touches.push(t); continue; }              // fielder 0: the scorer did not know
    let spot, how = 'throw';
    const inRundown = rundown && i > rundown.touch - rundown.by.length + 1 && i <= rundown.touch;
    if (i === 0 && batted) {
      how = type === 'fly' || type === 'pop' || type === 'line' ? 'fly' : 'ground';
      spot = zoneSpot(play.zone);
      const through = spot && f >= 7 && far([0, 0], spot) < 200;   // "S7/G56": the zone is where it went through the infield
      if (!spot || through) spot = through ? [spot[0] * 1.55, spot[1] * 1.55] : landing(play, f);
      const landed = !caught && how === 'fly' && f >= 7 || through;
      if (caught || !landed) {
        t += hitTime(type, spot);
        s.fly(T, t, p, { arc: hitArc(type, spot), bounces: type === 'ground' ? 5 : 0 });
      } else {
        const near = play.kind === 'homer' ? 0.7 : 0.86, drop = [spot[0] * near, spot[1] * near], t1 = T + hitTime(type, drop) * 0.92;
        s.fly(T, t1, drop, { arc: hitArc(type, drop) * 0.7, bounces: type === 'ground' ? 6 : 0 });
        const roll = { triple: 1.1, homer: 2.6 }[play.kind] ?? 0.55;    // a long way for the runners: the ball rolls on and on
        t = t1 + roll;
        s.fly(t1, t, p, { bounces: Math.round(roll * 3) });
        how = 'ground';
      }
      p.go(T + 0.12, Math.max(t - 0.06, T + 0.3), spot);
    } else if (pickoff && i === 0 && f === 1) { t = 0.45; spot = SPOTS[1]; how = null; }
    else if (!batted && i === 0 && play.kind === 'strikeout') { t = T + 0.1; spot = SPOTS[2]; how = null; }
    else if (!batted && i === 0 && f === 2) { t = T + 0.1; spot = SPOTS[2]; how = null; }
    else {
      const o = outs.find(o => o.how === 'base');
      if (inRundown) {
        const a = order[order.indexOf(rundown.at) - 1], own = AT[f];
        side = own === rundown.at ? rundown.at : own === a ? a : side === rundown.at ? a : rundown.at;
        spot = bagSpot(side === 'B' ? 'H' : side);
        const there = standing[side] ??= [];
        if (!there.includes(f)) there.push(f);
        const [ox, oy] = { 1: [-17, -14], H: [17, 6], B: [17, 6] }[side] ?? [-17, 12], n = there.indexOf(f);
        spot = [spot[0] + ox * n, spot[1] + oy * n];
      } else if (o) spot = bagSpot(o.at);
      else if (f >= 7 || f === 1) spot = f === 1 && last[1] > 100 ? [0, 28] : SPOTS[f];
      else {
        const target = play.outs.find(o => o.touch > i)?.at ?? play.moves.at(-1)?.to;
        spot = last[1] > 180 && AT[f] !== target ? [SPOTS[f][0] * 0.9 + last[0] * 0.2, 150] : bagSpot(AT[f]);
      }
      const leave = t + 0.36, arrive = leave + throwTime(last, spot), from = s.players[i ? play.fielders[i - 1] : pickoff ? 1 : 2];
      if (from) sling(s, from, leave, spot);
      if (inRundown && !play.fielders.includes(play.fielders[i - 1], i)) from.go(leave + 0.15, leave + 1, SPOTS[play.fielders[i - 1]]);   // done: out of the way
      p.go(Math.max(T, Math.min(leave - 0.5, arrive - 0.35 - far(p.at(leave).spot, spot) / 90)), arrive - 0.1, spot);
      s.fly(leave, arrive, p, { arc: 3 + far(last, spot) / 24 });
      t = arrive;
      if (o?.at === 1 && !inRundown) p.pose(t - 0.32, t - 0.02, { lean: -0.05, bend: 0, tall: 1 });
    }
    if (how) take(s, p, t, i === 0 ? [0, 0] : last, how);
    touches.push(t);
    last = spot;
    const here = side && inRundown ? side : Object.keys(BASES).find(b => far(bagSpot(b === 'H' ? 'H' : Number(b)), spot) < 3);
    if (here) (bagTouched[here] ??= []).push(t);
    if (inRundown) chased.push({ t, side });

    for (const o of outs) {
      if (o.how === 'caught' || o.how === 'strikes' && o.at === null) { outAt.set(o.runner, t + 0.04); continue; }
      if (o.how === null) {                                       // the code does not say: he takes it and the batter is out
        outAt.set(o.runner, t + 0.2);
        continue;
      }
      if (o === rundown) { t += 0.42; outAt.set(o.runner, t); continue; }
      const bag = bagSpot(o.at);
      if (far(spot, bag) > 6) {                                   // he has it already: he carries it to the bag himself
        const go = t + 0.12, there = go + Math.max(0.4, far(spot, bag) / 62);
        p.go(go, there, bag);
        p.jump(there - 0.02, 0.1, 0.16);
        t = there; spot = last = bag;
      }
      outAt.set(o.runner, t + 0.08);
    }
    for (const e of wrong) {
      s.mark(t + 0.1, 'E', erred[f] ??= p.at(t).spot, 0.72);
      const [dx] = toward(s, spot, SPOTS[1]), more = i < play.fielders.length - 1 || e !== wrong.at(-1);
      if (e.how === 'throw' || i === 0 && f < 3 && (picked || play.kind === 'caught stealing')) {
        const aim = picked && play.kind !== 'pickoff' ? order[order.indexOf(play.base) - 1] : play.base ?? Object.values(play.moves).map(m => m.to).sort((a, b) => order.indexOf(a) - order.indexOf(b))[0] ?? 1;
        const target = bagSpot(aim === 'H' && f !== 2 ? 'H' : aim), away = [target[0] + (target[0] - spot[0]) * 0.45, target[1] + (target[1] - spot[1]) * 0.45 + 6];
        const leave = t + 0.36, jumper = [3, 4, 5, 2].find(n => n !== f && AT[n] === aim);
        sling(s, p, leave, target);
        s.fly(leave, leave + throwTime(spot, away) + 0.1, away, { arc: 16 });
        if (jumper) { const j = s.players[jumper], when = leave + throwTime(spot, target) * 0.85; j.go(Math.max(T, when - 0.8), when - 0.1, target); j.pose(when - 0.2, when, { tall: 1.24, ry: 0.2 }).jump(when - 0.08, 0.3, 0.34).rest(when + 0.4); }
        t = leave + throwTime(spot, away) + 0.1;
        s.fly(t, t + 0.6, [away[0] * 1.12 + 6, away[1] * 1.05], { bounces: 2 });
        s.until(t + 0.9);
        if (more) { t += 0.7; s.fly(t, t + 0.55, p, { arc: 12 }); t += 0.55; take(s, p, t, away); }
      } else {
        const loose = [spot[0] + (dx >= 0 ? 11 : -11), spot[1] - 7];
        s.fly(t + 0.05, t + 0.42, loose, { arc: 8 });
        p.pose(t + 0.05, t + 0.2, { lean: -0.3 * Math.sign(dx || 1), tall: 1.12, bend: -0.3 }, 'out').pose(t + 0.35, t + 0.6, { lean: 0.2 * Math.sign(dx || 1), bend: 0.4, tall: 0.8 });
        t += 0.62;
        if (more) { p.go(t - 0.2, t + 0.18, loose); s.hold(t + 0.2, p); t += 0.2; last = spot = loose; }
        p.rest(t + 0.1);
      }
    }
    s.until(t + 0.7);
  }

  // No fielder named: a home run, a ground-rule double, a hit with nobody credited.
  if (batted && !play.fielders.length) {
    const spot = zoneSpot(play.zone) ?? (play.kind === 'homer' ? [-105, 300] : play.kind === 'double' ? [118, 285] : [-70, 225]);
    const out = play.kind === 'homer' ? [spot[0] * 440 / far([0, 0], spot), spot[1] * 440 / far([0, 0], spot)] : spot;
    const chaser = [7, 8, 9].sort((a, b) => far(SPOTS[a], spot) - far(SPOTS[b], spot))[0], p = s.players[chaser], land = T + (play.kind === 'homer' ? 1.75 : hitTime('fly', out) * 0.9);
    s.fly(T, land, out, { arc: play.kind === 'homer' ? 135 : 60, leaves: play.kind === 'homer' });
    if (play.kind === 'homer') s.gone = land;
    const wall = 0.9 * 360 / far([0, 0], out);
    p.go(T + 0.15, land - 0.2, play.kind === 'homer' ? [out[0] * wall, out[1] * wall] : [out[0] * 0.95, out[1] * 0.95]).pose(land - 0.3, land - 0.05, { tall: 1.2, ry: 0.2 });
    if (play.kind === 'homer') p.jump(land - 0.25, 0.4, 0.4);
    p.pose(land + 0.3, land + 0.8, { tall: 0.86, bend: 0.5, ry: 0, lean: 0.1 });
    t = land;
  }

  // 3. The runners: just too late if out, just in time if safe.
  const home = [], bat = s.bats[0], start0 = pickoff ? 0.55 : STEALING.has(play.kind) || play.also.some(a => STEALING.has(a.kind)) ? T - 0.32 : T + 0.08;
  for (const r of ['B', ...play.needs]) {
    const who = id(r), p = s.players[who], out = play.outs.find(o => o.runner === r), move = play.moves.find(m => m.from === r);
    let start = r === 'B' ? T + 0.3 : start0;
    if (r === 'B' && (out && !(out.how === 'strikes' && out.at === null) || move)) bat.drop = play.kind.includes('walk') ? T + 0.5 : T + 0.24;
    if (r === 'B' && play.kind.includes('walk')) start = T + 0.7;
    if (r === 'B' && play.kind === 'hit by pitch') start = T + 0.9;
    if (caught && r !== 'B') {                                    // on a caught ball: wait near the base, then go or get back
      const c = outAt.get(caught.runner), fly = c - T > 0.6;
      if (fly) { p.go(T + 0.1, T + 0.7, runSpot(r)); start = c + 0.05; } else if (out && out.at === r) { const [a, b] = [runSpot(r), runSpot(order[order.indexOf(r) + 1])]; p.go(T, c + 0.15, [a[0] + (b[0] - a[0]) * 0.38, a[1] + (b[1] - a[1]) * 0.38]); start = c + 0.22; } else start = c + 0.1;
    }
    if (out) {
      const when = outAt.get(r) ?? t;
      if (out.how === 'caught') { run(s, who, start, Math.max(when + 0.6, T + RUN.B * 1.3), 'B', 1); retire(s, who, Math.max(when, start + 0.15)); }
      else if (out.how === 'strikes' && out.at === null) { p.pose(when, when + 0.2, { lean: 0.25, bend: 0.5, tall: 0.9 }); bat.drop = when + 0.3; retire(s, who, when + 0.12); }
      else if (out === rundown) {
        const a = runSpot(order[order.indexOf(out.at) - 1] === 'B' ? 'H' : order[order.indexOf(out.at) - 1]), b = runSpot(out.at), at = u => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
        const begin = r === 'B' ? T + 0.3 : start;
        if (order.indexOf(r) < order.indexOf(out.at) - 1) run(s, who, begin, Math.max(begin + 0.5, (chased[0]?.t ?? when) - 0.5), r, order[order.indexOf(out.at) - 1]);
        let clock = Math.max(p.moves.at(-1).t1, begin), u = 0.62;
        for (const [k, c] of chased.entries()) {                  // he runs away from whoever has the ball
          const turn = k === chased.length - 1 ? 0.5 : c.side === out.at ? 0.3 + k * 0.02 : 0.7 - k * 0.02;
          if (c.t + 0.1 <= clock) { clock = Math.max(clock, c.t + 0.1); }
          p.go(clock, c.t + 0.12, at(u));
          clock = c.t + 0.12; u = turn;
        }
        p.go(clock, when, at(0.5));
        const tagger = s.players[out.by.at(-1)], from = tagger.at(when - 0.4).spot, d = far(from, at(0.5)), reach = Math.max(0, 1 - 15 / d);
        tagger.go(when - 0.4, when - 0.02, [from[0] + (at(0.5)[0] - from[0]) * reach, from[1] + (at(0.5)[1] - from[1]) * reach]);
        tagger.pose(when - 0.15, when, { tall: 0.8, bend: -0.4, ry: -0.15 }).rest(when + 0.3);
        retire(s, who, when);
      } else {
        const from = r, base = out.at ?? 1, back = base === r, natural = back ? 0.8 : running(from, base);
        const arrive = Math.max(when + 0.12, start + natural / 1.35);
        if (back) p.go(start, Math.max(when + 0.12, start + 0.3), runSpot(base)); else run(s, who, start, arrive, from, base);
        if (arrive - when < 0.4) { p.pose(arrive - 0.4, arrive - 0.12, { lean: -0.75 * (Math.sign(project(s.cam, runSpot(base))[0] - project(s.cam, p.at(start).spot)[0]) || 1), tall: 0.8 }); s.puff(arrive - 0.12, runSpot(base)); }
        retire(s, who, when + 0.06);
      }
    } else if (move) {
      const slow = play.kind.includes('walk') || play.kind === 'hit by pitch' || play.kind === 'balk' || play.kind === 'interference' ? 1.15 : play.kind === 'homer' ? 0.62 : 1;
      let arrive = start + running(r, move.to) * slow * (move.to === 'H' || order.indexOf(move.to) - order.indexOf(r) > 1 ? 0.82 : 1);
      const beaten = bagTouched[move.to]?.filter(x => x > start + 0.6).at(-1);
      if (beaten && arrive > beaten - 0.1) arrive = Math.max(start + 0.7, beaten - 0.1);
      run(s, who, start, arrive, r, move.to);
      safe(s, who, arrive);
      if (move.to === 'H') home.push({ p, arrive });
    } else if (r !== 'B') p.go(T + 0.1, T + 0.6, runSpot(r));
  }
  // Runs: each leaves the plate for the next one, the last one stays to be seen.
  home.sort((a, b) => a.arrive - b.arrive).forEach(({ p, arrive }, i) => p.fade(arrive + 0.35, arrive + 0.75, i < home.length - 1 ? 0 : 0.45));
  // Whoever has nothing to do still moves toward the play.
  if (batted) for (const n of [7, 8, 9]) if (!play.fielders.includes(n) && s.players[n].moves.length === 1) {
    const to = SPOTS[play.fielders[0]] ?? [0, 250], from = SPOTS[n];
    s.players[n].go(T + 0.25, T + 1.5, [from[0] + (to[0] - from[0]) * 0.16, from[1] + (to[1] - from[1]) * 0.16]);
  }
  // A turned double play is worth a hop.
  if (play.outs.length > 1) for (const f of new Set(play.fielders)) s.players[f]?.jump(s.end - 0.55 + f * 0.02, 0.22, 0.34);
  s.touches = touches;
  s.contact = T;
  s.until(s.end + 0.5);
  return s;
}
