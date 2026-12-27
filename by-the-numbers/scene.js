// A scene is a list of what everyone does and when. frame(t) turns it into pen strokes. Nothing here knows about the page or the export.
import { BASES, CAMERAS, SPOTS, inView, project, sizeAt } from './field.js';
import { PEN_WIDTH, REST, handAt, stroke } from './pen.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, u) => a + (b - a) * u;
const EASE = {
  both: u => u * u * (3 - 2 * u),
  in: u => u * u,
  out: u => 1 - (1 - u) ** 3,
  over: u => 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2,          // goes past and comes back
};
/** The last item that has started by t. Later items replace earlier ones from their start on. */
const current = (list, t) => { let found = list[0]; for (const i of list) if (i.t0 <= t) found = i; else break; return found; };
const put = (list, item) => { while (list.length > 1 && list.at(-1).t0 > item.t0) list.pop(); list.push(item); };
const FAR_TO_NEAR = ['8', '7', '9', '6', '4', 'r2', '5', '3', 'r1', 'r3', '1', 'B', '2'];
export const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

class Player {
  constructor(id, char, spot, cam) {
    Object.assign(this, { id, char, cam, size: char === 'R' ? 0.8 : 1 });
    this.moves = [{ t0: -99, t1: -99, from: spot, to: spot, gait: 'hop' }];
    this.poses = [{ t0: -99, t1: -99, from: REST, to: REST, ease: 'both' }];
    this.jumps = [];
    this.fades = [{ t0: -99, t1: -99, from: 1, to: 1 }];
    this.watches = char !== 'R';
  }
  /** Go somewhere: numerals hop, the R runs. */
  go(t0, t1, to, gait = this.char === 'R' ? 'run' : 'hop') {
    const from = this.at(t0).spot;
    put(this.moves, { t0, t1: Math.max(t1, t0 + 0.01), from, to: inView(this.cam, to), gait, before: this.strides(t0) });
    return this;
  }
  /** Take a pose, or part of one, between t0 and t1. */
  pose(t0, t1, part, ease = 'both') {
    const from = this.posed(t0);
    put(this.poses, { t0, t1: Math.max(t1, t0 + 0.01), from, to: { ...this.poses.at(-1).to, ...part }, ease });
    return this;
  }
  rest(t0, t1 = t0 + 0.3) { return this.pose(t0, t1, REST); }
  jump(t0, height = 0.3, time = 0.36) { this.jumps.push({ t0, t1: t0 + time, height }); return this; }
  fade(t0, t1, to) { put(this.fades, { t0, t1, from: this.fades.at(-1).to, to }); return this; }

  at(t) {
    const m = current(this.moves, t), u = clamp((t - m.t0) / (m.t1 - m.t0));
    return { spot: [mix(m.from[0], m.to[0], u), mix(m.from[1], m.to[1], u)], move: m, u, moving: t > m.t0 && u < 1 };
  }
  strides(t) {
    const m = current(this.moves, t), u = clamp((t - m.t0) / (m.t1 - m.t0));
    return (m.before ?? 0) + far(m.from, m.to) * u / 19;
  }
  posed(t) {
    const p = current(this.poses, t), u = EASE[p.ease](clamp((t - p.t0) / (p.t1 - p.t0)));
    return Object.fromEntries(Object.keys(REST).map(k => [k, mix(p.from[k], p.to[k], u)]));
  }
  /** Everything needed to draw this player at t. "look" is where the ball is on the screen. */
  drawn(t, look) {
    const { spot, move, u, moving } = this.at(t), pose = this.posed(t);
    const [x, y] = project(this.cam, spot), size = sizeAt(this.cam, spot) * this.size;
    const heading = Math.sign(Math.round(project(this.cam, move.to)[0] - project(this.cam, move.from)[0]));
    let up = 0, phase = 0, reach = 0, flip = 1;
    if (this.char === 'R') {
      const last = this.moves.findLast(m => m.t0 <= t && far(m.from, m.to) > 1);
      if (last) flip = Math.sign(project(this.cam, last.to)[0] - project(this.cam, last.from)[0]) || 1;
      if (last === this.moves[0]) flip = 1;
    }
    if (moving) {
      const ramp = Math.min(1, (t - move.t0) / 0.15, (move.t1 - t) / 0.12);
      if (move.gait === 'run') {
        phase = this.strides(t); reach = ramp;
        up = Math.abs(Math.sin(phase * 2 * Math.PI)) * 0.07 * ramp;
        pose.lean += heading * 0.26 * ramp;
      } else if (move.gait === 'hop') {
        const length = far(move.from, move.to), hops = Math.max(1, Math.round(length / 16)), h = u * hops % 1;
        up = Math.sin(h * Math.PI) * Math.min(0.2, 0.08 + length / hops * 0.008);
        pose.lean += heading * 0.2 * ramp;
        pose.tall *= 1 + 0.1 * Math.sin(h * Math.PI) - 0.14 * Math.exp(-(((h + 0.5) % 1 - 0.5) ** 2) / 0.006);
      }
    }
    for (const j of this.jumps) if (t > j.t0 - 0.1 && t < j.t1 + 0.16) {
      const v = clamp((t - j.t0) / (j.t1 - j.t0));
      up += 4 * v * (1 - v) * j.height;
      if (t < j.t0) pose.tall *= 1 - 0.16 * EASE.both(1 - (j.t0 - t) / 0.1);
      else if (t > j.t1) pose.tall *= 1 - 0.2 * Math.exp(-(t - j.t1) / 0.05);
      else pose.tall *= 1 + 0.1 * Math.sin(v * Math.PI);
    }
    if (this.breath) pose.tall *= 1 + 0.014 * Math.sin(t * 2.4 + this.char.charCodeAt(0) * 1.7);
    if (this.perk) { pose.tall *= 1 - 0.1 * this.perk; pose.lean += 0.12 * this.perk * Math.sin(t * 9); up += 0.05 * this.perk * Math.abs(Math.sin(t * 9)); }
    if (look && this.watches) pose.lean += clamp((look[0] - x) / 900, -0.2, 0.2);
    return { x, y, up, size, pose, extra: { flip, phase, reach } };
  }
  hand(t) {
    const d = this.drawn(t);
    return { ground: this.at(t).spot, xy: handAt(this.char, d.x, d.y - d.up * d.size, d.size, d.pose, d.extra.flip) };
  }
}

export class Scene {
  constructor(camera = 'wide') {
    this.cam = CAMERAS[camera];
    this.players = {};
    for (const n in SPOTS) this.players[n] = new Player(n, n, SPOTS[n], this.cam);
    this.ball = [{ t0: -99, held: this.players[1] }];
    this.bats = [];
    this.marks = [];
    this.dust = [];
    this.end = 0;
    this.players[2].pose(-9, -8.9, { tall: 0.74, bend: 0.1 });                     // the catcher squats
  }
  /** The same scene, from now on seen by another camera. */
  look(camera) { this.cam = CAMERAS[camera]; for (const p of Object.values(this.players)) p.cam = this.cam; }
  runner(id, spot) { return this.players[id] = new Player(id, 'R', spot, this.cam); }
  /** The ball rests with a player from t on. */
  hold(t, player) { put(this.ball, { t0: t, held: player }); }
  /** The ball flies from wherever it is to a player's hand or a spot on the ground. arc in feet; bounces for a ground ball. */
  fly(t0, t1, to, { arc = 0, bounces = 0, trail = true, high = 0, leaves = false } = {}) {
    const last = current(this.ball, t0), from = last.held ?? last.to, spot = end => end instanceof Player ? end.at(t1).spot : end;
    const [a, b] = [spot(from), spot(to)];
    if (!leaves && arc > 4) for (let u = 0.3; u < 0.95; u += 0.1) {                 // a high fly stays in the picture
      const [, y, scale] = project(this.cam, [mix(a[0], b[0], u), mix(a[1], b[1], u)]);
      arc = Math.min(arc, Math.max(4, (y - 75) / scale / (4 * u * (1 - u))));
    }
    put(this.ball, { t0, t1, from, to, arc, bounces, trail, high });
    if (to instanceof Player) put(this.ball, { t0: t1, held: to });
  }
  mark(t, kind, spot, lift = 0) { this.marks.push({ t, kind, spot, lift, beside: this.marks.filter(m => m.kind === kind && far(m.spot, spot) < 12).length }); }
  puff(t, spot) { this.dust.push({ t, spot }); }
  until(t) { this.end = Math.max(this.end, t); }
  /** Start from where another scene stopped: everyone goes back to his place and the ball is tossed to the pitcher. What was planned stays. */
  follow(old, t) {
    const back = (p, from, t1) => {
      const { to } = p.moves[0];
      p.moves.splice(0, 1, { ...p.moves[0], from, to: from }, { t0: 0, t1, from, to, gait: p.char === 'R' ? 'run' : 'hop' });
    };
    for (const n in SPOTS) {
      const from = old.players[n].at(t).spot;
      if (far(from, this.players[n].moves[0].to) > 1) back(this.players[n], from, 0.42);
    }
    const [x, y] = this.players.B.moves[0].to, last = current(old.ball, t).held;
    back(this.players.B, [x - 34, y - 4], 0.5);
    if (SPOTS[last?.id] && last.id !== '1') this.ball.splice(0, 1, { t0: -99, held: this.players[last.id] },
      { t0: 0.02, t1: 0.4, from: this.players[last.id], to: this.players[1], arc: 8, high: 0 }, { t0: 0.4, held: this.players[1] });
  }

  /** Where an end of a flight is: a player's hand at that time, or a spot on the ground. */
  anchor(end, t, high = 0) {
    if (end instanceof Player) return end.hand(t);
    const [x, y, s] = project(this.cam, end);
    return { ground: end, xy: [x, y - (4 + high) * s] };
  }
  ballAt(t) {
    const f = current(this.ball, t);
    if (f.held) { const h = f.held.hand(t); return { xy: h.xy, ground: h.ground }; }
    const u = clamp((t - f.t0) / (f.t1 - f.t0)), a = this.anchor(f.from, f.t0), b = this.anchor(f.to, f.t1, f.high);
    const ground = [mix(a.ground[0], b.ground[0], u), mix(a.ground[1], b.ground[1], u)];
    const [gx, gy, s] = project(this.cam, ground), pa = project(this.cam, a.ground), pb = project(this.cam, b.ground);
    let up = mix(pa[1] - a.xy[1], pb[1] - b.xy[1], u) + 4 * u * (1 - u) * f.arc * s;
    if (f.bounces) {
      const h = (u ** 0.85) * f.bounces;
      up = mix(up, 3 * s + Math.abs(Math.cos(h * Math.PI)) * 11 * s * (1 - 0.6 * u), clamp(u * 8) * clamp((1 - u) * 8));
    }
    return { xy: [gx + mix(a.xy[0] - pa[0], b.xy[0] - pb[0], u), gy - up], ground, flying: u < 1 };
  }

  /**
   * The bat as a stick in space. turn: degrees around the batter, -90 toward the catcher, 0 over the plate, 90 toward the pitcher; it only
   * ever grows, because a right-handed swing goes that way round. lift: degrees above level.
   */
  batAt(b, t) {
    const { x, y, size } = b.by.drawn(Math.min(t, b.drop)), s = Math.min(t, b.drop) - b.swing, RAD = Math.PI / 180, down = this.cam.pitch * RAD;
    let turn = -140, lift = 68, hand = [-0.27, 0.58];
    if (b.swing !== Infinity) {
      const load = EASE.both(clamp((s + 0.35) / 0.3)), hit = clamp(s / 0.14), on = clamp((s - 0.14) / 0.28);      // it meets the ball 0.14 s after it starts
      turn = mix(mix(-140, -160, load), 0, EASE.in(hit)) + 165 * EASE.out(on);
      lift = mix(mix(68, 42, load), 0, EASE.out(clamp(hit * 1.3))) + 38 * on;
      hand = [mix(-0.27, 0.16, hit) - 0.3 * EASE.both(on), mix(0.58, 0.46, hit) + 0.12 * on];
    }
    let v = [Math.cos(lift * RAD) * Math.cos(turn * RAD), Math.cos(lift * RAD) * Math.sin(turn * RAD) * Math.sin(down) + Math.sin(lift * RAD) * Math.cos(down)];
    let at = [x + hand[0] * size, y - hand[1] * size];
    if (t > b.drop) { const u = clamp((t - b.drop) / 0.3); at = [at[0], mix(at[1], y + 8, EASE.in(u))]; v = [mix(v[0], -0.86, u), mix(v[1], 0.3, u)]; }
    return { hand: at, tip: [at[0] + v[0] * size * 0.84, at[1] - v[1] * size * 0.84], size };
  }

  /** All strokes at time t, always the same ones in the same order: { id, d, width, opacity }. */
  frame(t) {
    const out = [], cam = this.cam, ball = this.ballAt(t), n = v => v.toFixed(1);
    const [bx, by] = ball.xy, bodySize = sizeAt(cam, ball.ground);

    for (const [i, f] of this.ball.filter(f => f.trail && f.t1).entries()) {
      const pts = Array.from({ length: 11 }, (_, k) => this.ballAt(Math.min(f.t0 + (f.t1 - f.t0) * k / 10 * 0.999, Math.max(f.t0, t))).xy);
      out.push({ id: 'trail' + i, d: 'M' + pts.map(p => p.map(n).join(' ')).join('L'), width: 4.5, opacity: t >= f.t0 ? 0.8 : 0 });
    }
    const drawn = FAR_TO_NEAR.filter(id => this.players[id]).map(id => [id, this.players[id], this.players[id].drawn(t, ball.xy)]);
    for (const [id, p, d] of drawn) {
      const r = d.size * (0.27 - Math.min(0.12, d.up * 0.4)), f = current(p.fades, t);
      out.push({ id: 'shadow' + id, d: `M${n(d.x - r)} ${n(d.y)}L${n(d.x + r)} ${n(d.y)}`, width: d.size * 0.1, opacity: 0.17 * mix(f.from, f.to, clamp((t - f.t0) / (f.t1 - f.t0))) });
    }
    const [sx, sy] = project(cam, ball.ground);
    out.push({ id: 'shadowball', d: `M${n(sx - 4)} ${n(sy)}L${n(sx + 4)} ${n(sy)}`, width: 5, opacity: ball.flying ? 0.3 : 0 });

    for (const [i, m] of this.dust.entries()) {
      const u = clamp((t - m.t) / 0.45), [x, y] = project(cam, m.spot), k = bodySize * 0.2, e = 0.4 + EASE.out(u);
      out.push({ id: 'dust' + i, d: [[-1, -0.1], [-0.7, -0.5], [0.7, -0.5], [1, -0.1]].map(([a, b]) => `M${n(x + a * k * e)} ${n(y + b * k * e)}L${n(x + a * k * (e + 0.35 * (1 - u)))} ${n(y + b * k * (e + 0.35 * (1 - u)))}`).join(''), width: 3.5, opacity: u > 0 && u < 1 ? 0.55 * (1 - u) : 0 });
    }
    for (const b of this.bats) {
      const { hand: [hx, hy], tip: [tx, ty], size } = this.batAt(b, t);
      out.push({ id: 'bat', d: `M${n(hx)} ${n(hy)}L${n(tx)} ${n(ty)}`, width: size * 0.09, opacity: mix(1, 0.35, clamp((t - b.drop - 0.3) / 0.6)) });
    }
    for (const [id, p, d] of drawn) {
      const f = current(p.fades, t);
      out.push({ id: 'body' + id, body: true, char: p.char, d: stroke(p.char, d.x, d.y - d.up * d.size, d.size, d.pose, d.extra), width: d.size * PEN_WIDTH, opacity: mix(f.from, f.to, clamp((t - f.t0) / (f.t1 - f.t0))) });
    }
    for (const [i, m] of this.marks.entries()) {
      const u = clamp((t - m.t) / 0.14), [x0, y] = project(cam, m.spot), k = sizeAt(cam, m.spot), x = x0 + m.beside * k * 0.6, s = k * 0.3 * mix(1.9, 1, EASE.out(u)), cy = y - k * (0.4 + m.lift);
      const d = m.kind === 'X' ? `M${n(x - s)} ${n(cy - s)}L${n(x + s)} ${n(cy + s)}M${n(x + s)} ${n(cy - s)}L${n(x - s)} ${n(cy + s)}`
        : `M${n(x + s * 0.55)} ${n(cy - s)}L${n(x - s * 0.55)} ${n(cy - s)}L${n(x - s * 0.55)} ${n(cy + s)}L${n(x + s * 0.55)} ${n(cy + s)}M${n(x - s * 0.55)} ${n(cy)}L${n(x + s * 0.4)} ${n(cy)}`;
      out.push({ id: 'mark' + m.kind + i, d, width: k * 0.085, opacity: t >= m.t ? 1 : 0 });
    }
    // The ball smears a little along its path, so that speed can be seen in a still.
    const [px, py] = this.ballAt(t - 0.02).xy, long = Math.hypot(bx - px, by - py), cut = long > 26 ? 26 / long : 1;
    const line = `M${n(bx)} ${n(by)}L${n(bx + (px - bx) * cut + 0.1)} ${n(by + (py - by) * cut)}`;
    out.push({ id: 'ball', d: line, width: Math.max(12, bodySize * 0.17), opacity: ball.flying === false && this.gone && t > this.gone ? 0 : 1 });
    return out;
  }
}
export { BASES, SPOTS };
