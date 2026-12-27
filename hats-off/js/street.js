// Everything that is neither the board nor the crowd: sky, sun, walls, windows, the wire and its birds, and the small events of a street.
import { INK, TEAL, PAPER, hash, clamp, ease, mix } from './inks.js';

// head: where the words at the top end; textTop: where the words at the bottom begin. A phone fits the street between them.
export function streetLayout(W, H, head, textTop) {
  const phone = W < 700 || W < H * 1.05;
  if (phone) {
    const roof = Math.round(head) + 28, y = roof + 14, high = textTop - y - 96, w = Math.min(W - 16, high * 1.8), h = Math.min(w * .98, high);
    return { W, H, phone, roof, wall: 0, board: [(W - w) / 2, y, w, h], top: y + h + 2 };
  }
  const roof = Math.round(H * .118), y = roof + H * .032, h = H * .485, w = h * 1.44, wall = Math.max(Math.round(W * .27), 372), mid = Math.max(wall + 24 + w / 2, (wall + W) / 2);
  return { W, H, phone, roof, wall, board: [Math.min(mid - w / 2, W - w - 16), y, w, h], top: y + h + 2 };
}

// Changes only with the light: drawn once and kept until the light moves.
export function drawStill(g, L, light, dusk) {
  const { W, H, roof, wall } = L, floor = L.top + 40;
  g.fillStyle = light; g.fillRect(0, 0, W, H);
  if (!L.phone) {
    const r = H * .056, sy = mix(roof + r * 1.4, floor + r, clamp(dusk));
    g.fillStyle = PAPER; g.beginPath(); g.arc(wall * mix(.66, .4, clamp(dusk)), sy, r, 0, 7); g.fill();
    // roofs across the way, against the sun
    const roofs = (color, base, seed, step) => {
      g.fillStyle = color; g.beginPath(); g.moveTo(0, H);
      for (let x = 0, i = 0; x < wall; i++) {
        const w = step * (.6 + hash(i, seed) * .8), y = base - H * .13 * hash(i, seed + 1) * (1 - x / wall * .6);
        g.lineTo(x, y); if (hash(i, seed + 2) < .5) { const c = x + w * .3; g.lineTo(c, y); g.lineTo(c, y - 14); g.lineTo(c + 9, y - 14); g.lineTo(c + 9, y); }
        g.lineTo(x + w, y); x += w;
      }
      g.lineTo(wall, H); g.fill();
    };
    roofs(TEAL, floor - H * .115, 3, wall * .2); roofs(INK, floor - H * .03, 11, wall * .16);
    const eaves = roof * (H < 560 ? 3.4 : 1.7); // lower where the words need the sky
    g.fillStyle = INK; g.beginPath(); g.moveTo(0, eaves); g.lineTo(wall * .2, eaves + roof * .5); g.lineTo(wall * .2, H); g.lineTo(0, H); g.fill();
  }
  // our wall: lit only on its edge, because the sun is behind it
  g.fillStyle = TEAL; g.fillRect(wall, roof, W - wall, H);
  g.fillStyle = INK; g.fillRect(Math.max(0, wall - 10), roof - 7, W, 7);
  if (!L.phone) {
    const [bx, , bw] = L.board, ww = 40, wh = 66;
    const cols = []; for (let x = wall + 26; x + ww < bx - 14; x += 66) cols.push(x); for (let x = bx + bw + 28; x + ww < W - 8; x += 66) cols.push(x);
    cols.forEach((x, c) => { for (let i = 0; i < 6; i++) {
      const y = roof + 30 + i * 104; if (y > floor) break;
      const lit = hash(c, i + 50) < (dusk - .72) * 1.8;
      g.fillStyle = lit ? PAPER : INK; g.fillRect(x, y, ww, wh);
      if (!lit && hash(c, i) < .55) { g.fillStyle = PAPER; g.fillRect(x, y, ww, wh * (.2 + hash(c, i + 9) * .35)); }
      g.fillStyle = lit ? INK : TEAL; g.fillRect(x + ww / 2 - 1.5, y, 3, wh); g.fillRect(x, y + wh / 2 - 1.5, ww, 3);
    } });
  }
}

// The wire: over the roof, and on a wide screen down across the side street to the house on the left, clear of the title.
const wireY = (L, x) => {
  const k = x / L.W, sag = Math.sin(k * Math.PI), over = L.roof * (.62 + sag * .1);
  return L.phone ? L.roof - 24 + sag * 9 : over + L.roof * 1.45 * Math.max(0, 1 - x / (L.wall * .98)) ** 1.6;
};

// wave: 0..1 while a message runs along the wire, else null. loud: seconds since the last big noise.
export function drawWire(g, L, t, wave, loud, still) {
  const at = (x) => { const d = wave === null || still ? 9 : (x / L.W - wave * 1.1 + .05) * 9; return wireY(L, x) - Math.exp(-d * d) * (L.phone ? 6 : 9); };
  const low = L.H < 560; // no room for the far end of the wire beside the title, nor for birds on the language switch
  g.strokeStyle = INK; g.lineWidth = L.phone ? 1.5 : 2; g.beginPath();
  for (let x = L.phone ? 0 : low ? L.wall : L.wall * .2; x <= L.W; x += 8) g.lineTo(x, at(x));
  g.stroke();
  if (!L.phone && !low) { const x = L.wall * .2 - 4; g.fillStyle = INK; g.fillRect(x - 2, at(x + 4) - 7, 5, L.roof); }
  const end = L.board[0] + L.board[2] * .9; g.beginPath(); g.moveTo(end, at(end)); g.lineTo(end, L.board[1]); g.stroke();
  // the birds: they hop when a message passes under them, leave when the street roars, and come back one by one
  const n = L.phone ? 8 : 15, size = L.phone ? 4.6 : 6.5;
  for (let i = 0; i < n; i++) {
    const x = mix(L.phone ? L.W * .3 : L.wall + 20, low ? L.W - 120 : L.W * .98, (i + hash(i, 5) * .7) / n), left = hash(i, 6) * .5, home = 7 + hash(i, 7) * 40;
    let y = at(x) - size * .8, bx = x, wings = 0;
    if (loud < home) {
      const away = clamp((loud - left) / 2.2), back = clamp((loud - home + 1.6) / 1.6);
      if (loud > left) {
        if (away >= 1 && back <= 0) continue;
        const k = back > 0 ? 1 - ease(back) : away;
        if (still) continue;
        // out of the picture without crossing the words: sideways and low on a phone or at the right-hand end, up and away elsewhere
        const end = x > L.W - 600;
        if (L.phone || end) { bx += (i % 2 || end ? 1 : -1) * k * L.W * 1.1; y -= Math.sin(k * 7 + i) * 4 + k * 8; } else { bx += (x > L.W * .5 ? -1 : 1) * k * L.W * (.12 + hash(i, 8) * .2); y -= k * (L.roof + 40) * (.8 + hash(i, 9) * .4); }
        wings = 1;
      }
    }
    bird(g, bx, y, size, hash(i, 4) < .5 ? -1 : 1, wings ? Math.sin(t * 24 + i) : null, !still && Math.sin(t * (.4 + hash(i, 3)) + i * 7) > .93);
  }
}

function bird(g, x, y, s, side, flap, peck) {
  g.save(); g.translate(x, y); g.scale(side * s, s); g.fillStyle = INK;
  if (flap === null) {
    if (peck) g.rotate(.5);
    g.beginPath(); g.moveTo(-1.9, .75); g.quadraticCurveTo(-.6, -.55, .35, -.75); g.arc(.72, -.95, .42, 2.6, 6.6); g.lineTo(1.55, -.82); g.lineTo(1.1, -.68); g.quadraticCurveTo(1.05, .5, 0, .7); g.quadraticCurveTo(-.8, .8, -1.9, .75); g.fill();
  } else {
    g.beginPath(); g.moveTo(-1.6, .2); g.quadraticCurveTo(0, -.5, 1.4, 0); g.quadraticCurveTo(0, .6, -1.6, .2); g.fill();
    for (const k of [-1, 1]) { g.beginPath(); g.moveTo(-.5, 0); g.quadraticCurveTo(k * .5 - .2, -1.6 * flap, k * 1.4 - .5, -2 * flap); g.lineTo(.5, 0); g.fill(); }
  }
  g.restore();
}

// Rain, in the ink of the paper, so that it cannot be seen before the board; the score and the count are left out altogether. bottom: where the words begin.
export function drawRain(g, L, t, bottom, still) {
  const long = Math.max(14, bottom * .045), n = bottom > 0 ? Math.round(L.W * bottom / 13000) : 0;
  const [x, y, w, h] = L.board;
  g.save(); g.beginPath(); g.rect(0, 0, L.W, L.H); g.rect(x, y, w, h * .25); g.clip('evenodd');
  g.strokeStyle = PAPER; g.lineWidth = L.phone ? 1 : 1.6; g.beginPath();
  for (let i = 0; i < n; i++) {
    const fall = (still ? 0 : t * (.9 + hash(i, 80) * .7)) + hash(i, 81), turn = Math.floor(fall), y = (fall - turn) * (bottom + long) - long, x = hash(i, turn) * (L.W + bottom * .2) - y * .2, end = Math.min(long, bottom - y);
    g.moveTo(x, y); g.lineTo(x - end * .2, y + end);
  }
  g.stroke(); g.restore();
}

// A streetcar crosses the end of the side street. Only where there is a side street.
export function drawCar(g, L, t) {
  if (L.phone) return;
  const every = 46, slot = Math.floor(t / every), k = ((t % every) - hash(slot, 60) * 20) / 11;
  if (k < 0 || k > 1) return;
  const w = L.wall * .5, h = L.H * .075, dir = hash(slot, 61) < .5 ? 1 : -1, x = dir > 0 ? mix(-w, L.wall, k) : mix(L.wall, -w, k), y = L.top - h * .72;
  g.save(); g.beginPath(); g.rect(0, 0, L.wall, L.H); g.clip();
  g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x + w * .5, y - 4); g.lineTo(x + w * (.5 - .2 * dir), y - h * .55); g.stroke();
  g.fillStyle = INK; g.fillRect(x + 4, y - 7, w - 8, 9);
  g.fillStyle = TEAL; g.fillRect(x, y, w, h);
  g.fillStyle = PAPER; for (let i = 0; i < 6; i++) g.fillRect(x + w * (.05 + i * .155), y + h * .14, w * .12, h * .34);
  g.fillStyle = INK; for (let i = 0; i < 6; i += 2) { g.beginPath(); g.arc(x + w * (.11 + i * .155), y + h * .42, h * .13, 0, 7); g.fill(); }
  g.restore();
}

// Small events in the crowd, one slot at a time, the same for everyone.
const SLOT = 8, KINDS = ['newsboy', 'paper', 'boy', 'hat', 'late', 'paper'];
export function eventsAt(t, rows, quiet) {
  const list = [];
  for (const slot of [Math.floor(t / SLOT) - 1, Math.floor(t / SLOT)]) {
    if (!quiet(slot * SLOT)) continue;
    const kind = KINDS[Math.floor(hash(slot, 70) * KINDS.length)], s = t - slot * SLOT;
    list.push({ kind, slot, s, dur: { newsboy: 14, late: 16, hat: 9, paper: 15, boy: 17 }[kind], row: clamp(1 + Math.floor(hash(slot, 71) * (rows - 2)), 1, rows - 2), u: hash(slot, 72), dir: hash(slot, 73) < .5 ? 1 : -1 });
  }
  return list.filter((e) => e.s < e.dur);
}

export function sheet(g, x, y, w, h, a) {
  g.save(); g.translate(x, y); g.rotate(a);
  g.fillStyle = PAPER; g.fillRect(-w / 2, -h / 2, w, h);
  g.fillStyle = INK; g.fillRect(-w * .4, -h * .38, w * .8, h * .13); for (let i = 0; i < 3; i++) g.fillRect(-w * .4, -h * .1 + i * h * .16, w * .8, h * .045);
  g.restore();
}
