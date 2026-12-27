// Draws one ball field as cut paper seen from straight above.
// The rule, kept in every frame: flat shapes only; a field is floodlit or moonlit; white is only the ball; yellow is only the batter.
//
// Field units: home plate is (0, 0), up is the outfield, the fence is 100 away. Base paths are drawn long (36) so the race to first can be seen.
// A field sits in a cell 170 units wide and 132 high, with home plate 85 from the left and 116 from the top.

export const CELL = { w: 170, h: 132 };
const HOME = { x: 85, y: 116 };
export const BASES = [[0, 0], [25.5, 25.5], [0, 51], [-25.5, 25.5], [0, 0]];
const SPOTS = [, [0, 25], [0, -9], [25, 34], [13, 47], [-25, 34], [-13, 47], [-43, 64], [0, 82], [43, 64]];

const INK = '#13233b', BALL = '#ffffff';
export const CREAM = '#f7ecd2', BATTER = '#ffd400', NIGHT = '#1c3150';
const FIELDER = '#2b4d86';
const LIT = { stands: '#5277ad', grass: '#4f9e58', mown: '#5cab62', clay: '#dc9f6b', line: CREAM, panel: '#2f6b45', done: CREAM, lamp: CREAM, tiny: '#57ab60' };
const DARK = { stands: '#21395c', grass: '#294a68', mown: '#2b4d6c', clay: '#3a5978', line: '#4c6b89', panel: '#223f5c', done: '#6f8ba6', lamp: '#30496b', tiny: '#2f5274' };
const CROWD = ['#c9d7ee', '#e8b49c', '#9db9e0', '#34507f'];

const EDGE = Math.PI / 4; // the foul lines run at 45 degrees
/** A fan opening upwards from home plate, `r` deep, spread a little past the foul lines by `past`. */
function fan(ctx, r, back, past = 0) {
  ctx.beginPath();
  ctx.arc(0, 0, r, -Math.PI + EDGE - past, -EDGE + past);
  ctx.arc(0, 0, back, EDGE * 0.9, Math.PI - EDGE * 0.9);
  ctx.closePath();
}
function disc(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, -y, r, 0, 7); ctx.fill(); }
function diamond(ctx, x, y, r) { ctx.beginPath(); ctx.moveTo(x, -y - r); ctx.lineTo(x + r, -y); ctx.lineTo(x, -y + r); ctx.lineTo(x - r, -y); ctx.fill(); }

/** Put the field's own units on the canvas: cell corner at (x, y), cell height `h` pixels. */
function enter(ctx, x, y, h) {
  const u = h / CELL.h;
  ctx.save();
  ctx.translate(x + HOME.x * u, y + HOME.y * u);
  ctx.scale(u, u);
}

/** The ground: `outs` of the 27 fence panels are painted. Detail follows the size in device pixels. */
export function drawField(ctx, x, y, h, lit, outs) {
  const c = lit ? LIT : DARK;
  enter(ctx, x, y, h);
  if (h > 40) {
    ctx.fillStyle = '#152744'; ctx.save(); ctx.translate(1.6, 2.2); fan(ctx, 111, 15, 0.03); ctx.fill(); ctx.restore();
    ctx.fillStyle = c.stands; fan(ctx, 111, 15, 0.03); ctx.fill();
    if (lit && h > 150) crowd(ctx);
    lamps(ctx, c);
  }
  // Tiny fields get a fence of plain green out to the edge, so the fan shape survives at 14 pixels.
  ctx.fillStyle = h > 40 ? c.grass : c.tiny; fan(ctx, h > 40 ? 100 : 111, h > 40 ? 9 : 14); ctx.fill();
  ctx.save(); ctx.clip();
  if (h > 90) {
    ctx.fillStyle = c.mown;
    ctx.save(); ctx.rotate(-EDGE); for (let i = 0; i < 8; i += 2) ctx.fillRect(i * 14, -112, 14, 124); ctx.restore();
  }
  ctx.fillStyle = c.clay;
  if (h > 40) {
    ctx.lineWidth = 5; ctx.strokeStyle = c.clay; ctx.beginPath(); ctx.arc(0, 0, 94, -Math.PI, 0); ctx.stroke();
    disc(ctx, 0, 27, 37);
    ctx.fillStyle = c.grass; diamond(ctx, 0, 25.5, 21);
    ctx.fillStyle = c.clay; disc(ctx, 0, 25, 4.5); disc(ctx, 0, 0, 8);
  } else {
    diamond(ctx, 0, 27, 33);
    ctx.fillStyle = c.tiny; diamond(ctx, 0, 27, 15);
  }
  ctx.restore();
  if (h > 40) {
    ctx.strokeStyle = c.line; ctx.lineWidth = Math.max(0.9, 100 / h);
    ctx.beginPath(); ctx.moveTo(-68, -68); ctx.lineTo(0, 0); ctx.lineTo(68, -68); ctx.stroke();
    ctx.fillStyle = c.line;
    for (const [bx, by] of BASES.slice(1)) diamond(ctx, bx, by, by ? 3 : 2.6);
    fence(ctx, c, outs);
  }
  ctx.restore();
}

/** 27 panels, nine groups of three, painted left to right as batters go down. */
function fence(ctx, c, outs) {
  const step = (Math.PI / 2) / 27;
  ctx.lineWidth = 5;
  for (let i = 0; i < 27; i++) {
    const from = -Math.PI + EDGE + i * step + (i % 3 === 0 ? 0.012 : 0.004);
    ctx.strokeStyle = i < outs ? c.done : c.panel;
    ctx.beginPath(); ctx.arc(0, 0, 100, from, from + step - (i % 3 === 2 ? 0.012 : 0.004) - (i % 3 === 0 ? 0.012 : 0.004)); ctx.stroke();
  }
}

function lamps(ctx, c) {
  ctx.fillStyle = c.lamp;
  for (const a of [-1.02, -0.62, -0.21, 0.21, 0.62, 1.02]) {
    ctx.save(); ctx.rotate(a * 0.77); ctx.fillRect(-6, -115, 12, 4.5); ctx.restore();
  }
}

function crowd(ctx) {
  let seed = 7;
  for (let row = 0; row < 3; row++) for (let i = 0; i < 84; i++) {
    seed = seed * 16807 % 2147483647;
    if (seed % 5 === 0) continue;
    const a = -Math.PI + EDGE + (i + 0.5) / 84 * Math.PI / 2, r = 103.8 + row * 2.4;
    ctx.fillStyle = CROWD[seed % CROWD.length];
    ctx.fillRect(Math.cos(a) * r - 0.7, Math.sin(a) * r - 0.7, 1.4, 1.4);
  }
}

/** A patch of night in the shape of a field, to set one field in front of others. */
export function drawBacking(ctx, x, y, h) { enter(ctx, x, y, h); ctx.fillStyle = NIGHT; fan(ctx, 122, 25, 0.06); ctx.fill(); ctx.restore(); }

/** Lights going out bank by bank: the part of the field to the right of `gone` (0 to 1) is still lit. */
export function clipLit(ctx, x, y, h, gone) {
  enter(ctx, x, y, h);
  ctx.beginPath(); ctx.moveTo(0, 20); ctx.arc(0, 20, 170, -Math.PI + gone * Math.PI, 0); ctx.closePath();
  ctx.restore();
  ctx.clip();
}

/** A player from above: a cap with a hard shadow. */
function player(ctx, x, y, colour, r) {
  ctx.fillStyle = 'rgba(19,35,59,.45)'; disc(ctx, x + r * 0.7, y - r * 0.8, r);
  ctx.fillStyle = INK; disc(ctx, x, y, r * 1.25);
  ctx.fillStyle = colour; disc(ctx, x, y, r * 0.95);
}

// ---- One play, acted out ----

const toward = ([ax, ay], [bx, by], k) => [ax + (bx - ax) * k, ay + (by - ay) * k];
const during = (k, from, to) => Math.min(1, Math.max(0, (k - from) / (to - from)));
export const LIGHTS_OUT = 0.9; // the share of a play after which its result is known

/** Where the batted ball comes down, from the location in the code. */
function landing(p) {
  const first = p.fielders[0] || +p.zone[0] || 8;
  const useZone = p.zone && !(first >= 7 && !/[789]/.test(p.zone));
  const digits = useZone ? [...p.zone].map(Number) : [first];
  let [x, y] = [0, 1].map(i => digits.reduce((sum, d) => sum + SPOTS[d][i], 0) / digits.length);
  if (p.leavesPark) { const r = 108 / Math.hypot(x, y); return [x * r, y * r]; }
  const deep = useZone ? (/D/.test(p.depth) ? (/X/.test(p.depth) ? 1.15 : 1.08) : /S/.test(p.depth) ? 0.86 : 1) : 1;
  const inFront = p.how === 'hit' && first >= 7 && p.base === 1 ? 0.84 : p.base > 1 ? 1.14 : 1;
  const r = Math.min(deep * inFront, 92 / Math.hypot(x, y));
  return [x * r, y * r];
}

const BESIDE_FIRST = [BASES[1][0] - 5, BASES[1][1] + 5]; // where the fielder takes the throw, clear of the runner

/** The ball's stops after contact, in order. */
export function route(p) {
  const stops = [landing(p)];
  if (p.how === 'ground') { for (const f of p.fielders.slice(1, -1)) stops.push(SPOTS[f]); stops.push(BESIDE_FIRST); }
  else if (p.how === 'hit' && p.coveredBy && p.fielders[0] < 7) stops.push(BESIDE_FIRST);
  else if (p.how === 'hit' && !p.leavesPark) stops.push(BASES[p.base === 4 ? 4 : 2]);
  else if (p.how === 'error') stops.push(stops[0].map(v => v * 1.25));
  return stops;
}

/** Everyone's place at moment k (0 to 1) of a play. `batter` is null once he is out. Heights are drawn as shadow distance. */
export function pose(p, k) {
  const start = [-6.5, 1], mound = SPOTS[1], plate = [0, 0];
  const out = { ball: mound, height: 0, batter: start, moved: {} };
  const run = (from, to, bases) => {
    const at = during(k, from, to) * bases;
    if (at > 0) out.batter = at >= bases ? BASES[bases] : toward(at < 1 ? start : BASES[Math.floor(at)], BASES[Math.floor(at) + 1], at % 1);
  };
  const stay = p.reached ? p.base : 0;
  if (p.how === 'strikeout' || p.how === 'walk') {
    const pitches = p.how === 'walk' ? 4 : 3, each = 0.62 / pitches, n = Math.min(pitches - 1, Math.floor(k / each));
    const wide = p.how === 'walk' ? [7, -4, 6, 8][n] : 0;
    out.ball = toward(mound, [wide, -7], during(k, n * each, (n + 0.75) * each));
    if (stay) { if (p.how === 'strikeout') out.ball = toward(out.ball, [9, -11], during(k, 0.62, 0.7)); run(0.64, 0.88, stay); }
    else if (k > 0.7) out.batter = null;
    return out;
  }
  if (k < 0.1) { out.ball = toward(mound, plate, k / 0.1); return out; }
  if (p.how === 'hitBatter' || p.how === 'interference') {
    out.ball = toward(p.how === 'hitBatter' ? start : plate, [-13, 9], during(k, 0.1, 0.25));
    run(0.35, 0.88, stay);
    return out;
  }
  const stops = p.stops ??= route(p), spot = stops[0], who = p.fielders[0];
  const flies = p.how === 'air' || /[FLP]/.test(p.travel) || p.leavesPark;
  const lands = p.how === 'air' ? (p.travel === 'L' ? 0.42 : 0.7) : p.leavesPark ? 0.6 : 0.42;
  const flight = during(k, 0.1, lands);
  out.ball = toward(plate, spot, flight);
  if (flies) out.height = Math.sin(flight * Math.PI) * (/L/.test(p.travel) ? 5 : 16);
  if (who && !p.leavesPark) out.moved[who] = toward(SPOTS[who], spot, during(k, 0.14, lands));
  if (p.how === 'ground' && p.fielders.length < 2) { // he takes it to the bag himself
    out.moved[who] = out.ball = k < lands ? out.ball : toward(spot, BESIDE_FIRST, during(k, lands, 0.82));
    if (k < lands) out.moved[who] = toward(SPOTS[who], spot, during(k, 0.14, lands));
  } else if (k > 0.5 && stops.length > 1) {
    const legs = stops.length - 1, at = during(k, 0.5, p.how === 'hit' && !p.coveredBy ? 0.98 : 0.84) * legs, leg = Math.min(legs - 1, Math.floor(at));
    out.ball = toward(stops[leg], stops[leg + 1], at - leg);
  }
  const cover = p.how === 'ground' ? p.fielders.at(-1) : p.coveredBy;
  if (cover && cover !== who) out.moved[cover] = toward(SPOTS[cover], BESIDE_FIRST, during(k, 0.14, 0.7));
  run(0.14, stay ? 0.88 : 0.92, stay || 1);
  if (!stay && k >= (p.how === 'air' ? lands : 0.84)) out.batter = null;
  return out;
}

const standing = new Map();
/** The fielders a play leaves where they are, stamped from a cached picture: with a hundred fields on the wall they are a thousand people. */
function stampStanding(ctx, x, y, h, moved, r) {
  const key = `${h} ${r} ${Object.keys(moved)}`;
  let picture = standing.get(key);
  if (!picture) {
    if (standing.size > 80) standing.clear();
    picture = Object.assign(document.createElement('canvas'), { width: Math.ceil(h * CELL.w / CELL.h), height: Math.ceil(h) });
    const c = picture.getContext('2d');
    enter(c, 0, 0, h);
    for (let i = 1; i <= 9; i++) if (!moved[i]) player(c, ...SPOTS[i], FIELDER, r);
    standing.set(key, picture);
  }
  ctx.drawImage(picture, Math.round(x), Math.round(y));
}

/** Draw the people and the ball. Small fields get only the batter and the ball. `trace` draws the ball's path instead of moving it. */
export function drawPlay(ctx, x, y, h, p, k, trace = false) {
  const s = pose(p, trace ? 1 : k), dpr = ctx.canvas.dpr || 1, px = h / dpr, u = CELL.h / px; // u: field units per CSS pixel
  const stamped = h <= 300, r9 = px > 90 ? 2.6 : 2.2;
  if (px > 50 && stamped) stampStanding(ctx, x, y, h, s.moved, r9);
  enter(ctx, x, y, h);
  if (px > 50) for (let i = 1; i <= 9; i++) if (s.moved[i] || !stamped) player(ctx, ...(s.moved[i] ?? SPOTS[i]), FIELDER, r9);
  if (trace && p.stops) {
    ctx.strokeStyle = BALL; ctx.lineWidth = Math.max(0.8, u); ctx.beginPath(); ctx.moveTo(0, 0);
    for (const [sx, sy] of p.stops) ctx.lineTo(sx, -sy);
    ctx.stroke();
  }
  if (s.batter) player(ctx, ...s.batter, BATTER, Math.max(3.1, 1.7 * u));
  const [bx, by] = s.ball, r = Math.max(1.6, 1.1 * u) * (1 + s.height / 30);
  if (px > 50) { ctx.fillStyle = 'rgba(19,35,59,.45)'; disc(ctx, bx + 1 + s.height * 0.5, by - 1 - s.height * 0.6, r); }
  ctx.fillStyle = BALL; disc(ctx, bx, by, r);
  ctx.restore();
}

/** Twenty-seven down: the nine come in to the mound. k runs from 0 to 1. */
export function drawGathering(ctx, x, y, h, k) {
  enter(ctx, x, y, h);
  for (let i = 1; i <= 9; i++) {
    const a = i * 2.4, ring = i < 3 ? 2.6 : 8;
    player(ctx, ...toward(SPOTS[i], [Math.cos(a) * ring, 25 + Math.sin(a) * ring], k), FIELDER, 2.6);
  }
  ctx.restore();
}

const STEPS = 48;
/** Set the colour for a run of ballSpecks. */
export function startSpecks(ctx) { ctx.fillStyle = BALL; }
/** On a field too small for people the ball is a white speck. Each step of its path is worked out once per play and kept. */
export function ballSpeck(ctx, x, y, h, p, k) {
  const n = Math.round(k * STEPS), path = p.path ??= [];
  const [bx, by] = path[n] ??= pose(p, n / STEPS).ball, u = h / CELL.h, size = Math.max(5 * u, 1.3 * (ctx.canvas.dpr || 1));
  ctx.fillRect(x + (HOME.x + bx) * u - size / 2, y + (HOME.y - by) * u - size / 2, size, size);
}

/** After the lights are out: the batter who did it, on the base he reached. */
export function drawLeftOn(ctx, x, y, h, base) {
  const px = h / (ctx.canvas.dpr || 1), u = CELL.h / px;
  enter(ctx, x, y, h);
  const [bx, by] = BASES[base];
  if (px > 40) player(ctx, bx, by, BATTER, Math.max(3.1, 2.2 * u));
  else { const r = Math.max(9, 0.7 * u); ctx.fillStyle = BATTER; ctx.fillRect(bx - r, -by - r, 2 * r, 2 * r); }
  ctx.restore();
}
