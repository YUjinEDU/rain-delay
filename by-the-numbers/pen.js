// The characters, drawn as the middle line of one thick pen stroke. Units: hundredths of the body height,
// x from the middle, y up from the ground. "hand" is where the ball sits: the hole of the 6, the triangle of the 4.

const GLYPHS = {
  1: { hand: [-14, 60], d: 'M-19 68 L3 90 L3 10' },
  2: { hand: [-3, 66], d: 'M-26 67 C-26 82 -15 90 0 90 C16 90 27 80 27 66 C27 45 -10 32 -28 10 L30 10' },
  3: { hand: [-8, 70], d: 'M-25 80 C-20 87 -10 90 0 90 C15 90 25 82 25 71 C25 59 15 52 -4 52 C18 52 29 43 29 31 C29 18 17 10 0 10 C-13 10 -24 16 -29 26' },
  4: { hand: [-1, 48], d: 'M11 10 L11 90 L-31 32 L32 32' },
  5: { hand: [-1, 37], d: 'M25 90 L-18 90 L-22 54 C-14 60 -6 62 2 62 C18 62 29 51 29 36 C29 20 17 10 0 10 C-13 10 -23 15 -29 25' },
  6: { hand: [0, 35], d: 'M19 90 C-6 82 -29 60 -29 35 C-29 20 -16 10 0 10 C16 10 29 20 29 35 C29 50 16 60 0 60 C-16 60 -29 50 -29 35' },
  7: { hand: [-7, 70], d: 'M-28 90 L28 90 C10 65 -4 40 -8 10' },
  8: { hand: [0, 71], d: 'M0 52 C-14 52 -24 60 -24 71 C-24 82 -14 90 0 90 C14 90 24 82 24 71 C24 60 14 52 0 52 C-17 52 -29 43 -29 31 C-29 18 -17 10 0 10 C17 10 29 18 29 31 C29 43 17 52 0 52' },
  9: { hand: [0, 65], d: 'M-19 10 C6 18 29 40 29 65 C29 80 16 90 0 90 C-16 90 -29 80 -29 65 C-29 50 -16 40 0 40 C16 40 29 50 29 65' },
  // The two legs of the R are the last points of its first and last curves; legs() moves them.
  R: { hand: [20, 60], d: 'M-20 10 C-20 22 -20 34 -20 46 L-20 90 L4 90 C19 90 28 81 28 70 C28 57 19 48 4 48 L-14 48 L4 48 C12 36 20 23 28 10' },
};

/** 'M.. L.. C..' to a flat list of points; a line becomes a curve with its handles a third of the way along. */
function points(d) {
  const out = [];
  let last;
  for (const [, op, args] of d.matchAll(/([MLC])([^MLC]*)/g)) {
    const n = args.trim().split(/\s+/).map(v => v / 100), end = n.slice(-2);
    if (op === 'M') out.push(...n);
    else if (op === 'C') out.push(...n);
    else out.push(last[0] + (end[0] - last[0]) / 3, last[1] + (end[1] - last[1]) / 3, last[0] + (end[0] - last[0]) * 2 / 3, last[1] + (end[1] - last[1]) * 2 / 3, ...end);
    last = end;
  }
  return out;
}
const BODIES = Object.fromEntries(Object.entries(GLYPHS).map(([k, g]) => [k, { points: points(g.d), hand: g.hand.map(v => v / 100) }]));

export const PEN_WIDTH = 0.185;
export const REST = { lean: 0, bend: 0, tall: 1, rx: 0, ry: 0 };

/**
 * Where a point of the body goes in a pose. The body has a spine from the foot up: "lean" tips it, "bend" curls it,
 * "tall" stretches it and makes it thinner. "rx, ry" pull the hand, and the stroke near it, toward something.
 */
function bent([x, y], hand, pose) {
  const near = Math.exp(-((x - hand[0]) ** 2 + (y - hand[1]) ** 2) / 0.085);
  x += pose.rx * near;
  y = Math.max(0.09, y + pose.ry * near);
  const wide = 1 / Math.sqrt(pose.tall);
  const h = y * pose.tall, a = pose.lean + pose.bend * y;
  // Walk up the spine; four steps are plenty for these small angles.
  let sx = 0, sy = 0;
  for (let i = 0; i < 4; i++) {
    const at = pose.lean + pose.bend * y * (i + 0.5) / 4;
    sx += Math.sin(at) * h / 4;
    sy += Math.cos(at) * h / 4;
  }
  return [sx + x * wide * Math.cos(a), sy - x * wide * Math.sin(a)];
}

/** Two legs that swing: phase in turns, reach 0 (standing) to 1 (sprint). */
function legs(p, phase, reach) {
  const n = p.length, q = p.slice(), a = phase * 2 * Math.PI;
  const leg = (hx, hy, stand, turn) => {
    const foot = [hx + (stand - hx) * (1 - reach) + Math.sin(a + turn) * 0.3 * reach, 0.1 + Math.max(0, Math.cos(a + turn)) * 0.24 * reach];
    const knee = [(hx + foot[0]) / 2 + (0.05 + 0.1 * Math.max(0, Math.cos(a + turn))) * reach, (hy + foot[1]) / 2 + 0.03 * reach];
    return [knee, foot];
  };
  const [k1, f1] = leg(-0.18, 0.46, -0.2, 0), [k2, f2] = leg(0.02, 0.48, 0.28, Math.PI);
  q.splice(0, 6, ...f1, ...k1, ...k1);
  q.splice(n - 6, 6, ...k2, ...k2, ...f2);
  return q;
}

const n1 = v => Math.round(v * 10) / 10;

/** The stroke of one character standing at (x, y) on the screen, "size" pixels tall. */
export function stroke(char, x, y, size, pose, { flip = 1, phase = 0, reach = 0 } = {}) {
  const body = BODIES[char], p = char === 'R' && reach ? legs(body.points, phase, reach) : body.points;
  let d = '';
  for (let i = 0; i < p.length; i += 2) {
    const [px, py] = bent([p[i] * flip, p[i + 1]], [body.hand[0] * flip, body.hand[1]], pose);
    d += (i === 0 ? 'M' : i === 2 ? 'C' : ' ') + n1(x + px * size) + ' ' + n1(y - py * size);
  }
  return d;
}

export function handAt(char, x, y, size, pose, flip = 1) {
  const { hand } = BODIES[char];
  const [px, py] = bent([hand[0] * flip, hand[1]], [hand[0] * flip, hand[1]], pose);
  return [x + px * size, y - py * size];
}
