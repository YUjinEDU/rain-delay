// The ball is yours: a runner on first, a batter up, and whoever you press gets the ball. The code writes itself.
import { SPOTS, Scene, far } from './scene.js';
import { hitArc, hitTime, pitch, retire, run, safe, setUp, sling, swing, take, throwTime } from './direct.js';

const BAG = { 1: [53.6, 67.6], 2: [-9, 131.3], 3: [-73.6, 67.6], H: [10, -5] };
const LOOKS_AFTER = { 2: 'H', 3: 1, 4: 2, 5: 3, 6: 2 };
const TO_SECOND = 2.9, TO_FIRST = 3.7, BACK = 1.75;             // seconds the runners need: the whole difficulty of the game

export class Rally {
  constructor(camera) {
    this.scene = new Scene(camera);
    setUp(this.scene, [1]);
    for (const p of Object.values(this.scene.players)) p.breath = true;
    this.chain = [];                                               // [{ by, t }]: who had the ball, and from when
    this.outs = [];                                                // [{ runner, touch, t }]
    this.beats = [];
    this.over = Infinity;                                          // when everything is settled
  }
  get started() { return this.chain.length > 0; }

  /** Somebody pressed a number at time t. Returns false if there was nothing to do. */
  press(n, t) {
    if (t > this.over) return false;
    const done = this.started ? this.throwTo(n, t) : this.hitTo(n, t);
    if (done) this.settle();
    return done;
  }

  hitTo(n, t) {
    const s = this.scene, contact = t + 0.36, air = n >= 7, [x, y] = SPOTS[n];
    const spot = n === 2 ? [10, 6] : n === 1 ? [6, 50] : air ? [x + 16, y - 10] : [x + (x < 0 ? 12 : -12) * (n === 4 || n === 6 ? -0.7 : 1), y - 8], type = air ? 'fly' : 'ground';
    pitch(s, t + 0.14, contact);
    swing(s, contact);
    s.bats[0].drop = contact + 0.24;
    const got = contact + hitTime(type, spot) * (air ? 0.85 : 0.9), p = s.players[n];
    s.fly(contact, got, p, { arc: hitArc(type, spot), bounces: air ? 0 : 5 });
    p.go(contact + 0.05, got - 0.05, spot);
    take(s, p, got, [0, 0], air ? 'fly' : 'ground');
    for (const [base, m] of [[1, n === 3 ? 1 : 3], [2, x < 0 ? 4 : 6], [3, 5]]) if (m !== n) s.players[m].go(contact + 0.1, contact + 1, BAG[base]);
    if (air) {
      // Caught. The runner had gone part of the way and has to get back.
      const r = s.players.r1, half = [38, 98];
      run(s, 'B', contact + 0.25, got + 1.6, 'B', 1);
      retire(s, 'B', got + 0.04);
      this.outs.push({ runner: 'B', touch: 0, t: got });
      r.go(contact + 0.1, got - 0.1, half);
      r.go(got + 0.15, got + BACK, [72.6, 60.6]);
      this.runners = { 1: { base: 1, t: got + BACK, back: true } };
    } else {
      run(s, 'r1', contact + 0.05, contact + TO_SECOND, 1, 2);
      run(s, 'B', contact + 0.28, contact + TO_FIRST, 'B', 1);
      this.runners = { 1: { base: 2, t: contact + TO_SECOND }, B: { base: 1, t: contact + TO_FIRST } };
    }
    this.air = air;
    this.chain.push({ by: n, t: got });
    this.beats.push(contact, got + 0.05);
    this.spot = spot;
    return true;
  }

  throwTo(n, t) {
    const s = this.scene, { by, t: had } = this.chain.at(-1), from = s.players[by], p = s.players[n];
    const ready = Math.max(t, had + 0.1), bag = n === 1 && this.chain[0].by === 3 ? 1 : LOOKS_AFTER[n];
    let to = bag ? BAG[bag] : n === 1 ? [6, 54] : SPOTS[n], at;
    if (n === by) {                                                // the same number again: he takes it to the bag himself
      if (!bag || far(this.spot, to) < 3) return false;
      at = ready + Math.max(0.3, far(this.spot, to) / 62);
      p.go(ready, at, to);
      p.jump(at - 0.02, 0.1, 0.16);
    } else {
      const other = this.chain.at(-1).by, taken = bag && far(this.spot, to) < 3 && other !== n;
      if (taken) to = [to[0] - 18, to[1] + 6];
      const leave = ready + 0.2;
      at = Math.max(leave + throwTime(this.spot, to), t + far(p.at(t).spot, to) / 95);
      sling(s, from, leave, to);
      p.go(t, at - 0.06, to);
      s.fly(leave, at, p, { arc: 3 + far(this.spot, to) / 24 });
      take(s, p, at, this.spot);
      this.chain.push({ by: n, t: at });
    }
    this.chain.at(-1).t = at;
    this.beats.push(at + 0.08);
    this.spot = to;
    for (const [r, plan] of Object.entries(this.runners)) if (plan.base === bag && plan.t > at && !this.outs.some(o => o.runner == r)) {
      retire(s, r === 'B' ? 'B' : 'r1', at + 0.05);
      this.outs.push({ runner: r, touch: this.chain.length - 1, t: at });
    }
    return true;
  }

  settle() {
    const out = r => this.outs.find(o => o.runner == r)?.t;
    this.over = Math.max(this.chain.at(-1).t, ...Object.entries(this.runners).map(([r, plan]) => out(r) ?? plan.t)) + (this.outs.length > 1 ? 0.5 : 0.35);
    this.scene.end = this.over;
  }

  /** What happened, in the reader's own code, and the short way a fan would write it. */
  code() {
    const hands = this.chain.map(c => c.by), first = hands[0], upTo = o => hands.slice(0, o.touch + 1);
    const b = this.outs.find(o => o.runner === 'B'), r = this.outs.find(o => o.runner !== 'B');
    if (this.air) return r ? `${upTo(r).join('-')} DP` : `F${first}`;
    if (b && r) return r.touch < b.touch ? `${r.touch === b.touch - 1 ? upTo(b).join('-') + ' DP' : `${upTo(r).join('')}(1)${hands.slice(r.touch + 1, b.touch + 1).join('')}/GDP`}`
      : `${upTo(b).join('')}(B)${hands.slice(b.touch + 1, r.touch + 1).join('') || hands[b.touch]}(1)/GDP`;
    if (r) return r.touch ? `${upTo(r).join('-')} FO` : `${first}(1)/FO`;
    if (b) return b.touch ? upTo(b).join('-') : `${first}U`;
    return hands.length > 1 ? `FC${first}` : `S${first}`;
  }
}
