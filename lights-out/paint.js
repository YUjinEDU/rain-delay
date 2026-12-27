// Puts single fields and their labels on a canvas. Sizes and places are in CSS pixels; the canvas itself has `dpr` pixels for each.
import { drawField, drawLeftOn, clipLit, drawBacking, CELL, NIGHT, CREAM } from './field.js';

export const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') ?? { matches: false };
export let width = 0, height = 0, dpr = 1, face = '';
export function setView(w, h, d, font) { width = w; height = h; dpr = d; face = font; forget(); }

export const ease = k => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const sprites = new Map();
let stored = 0; // pixels in all of them
const forget = () => { sprites.clear(); stored = 0; };

/** Fields are stamped from a cached picture; only those over 300 pixels that move are drawn fresh. x and y are the centre, in CSS pixels. */
export function ground(c, x, y, size, lit, outs, moving) {
  const h = size * dpr, left = x * dpr - h * CELL.w / CELL.h / 2, top = y * dpr - h / 2;
  if (h > 300 && moving) return drawField(c, left, top, h, lit, outs);
  const step = moving ? 1.15 ** Math.ceil(Math.log(h) / Math.log(1.15)) : h, key = `${Math.round(step * 4)} ${lit} ${h > 40 ? outs : 0}`;
  let sprite = sprites.get(key);
  if (!sprite) {
    if (sprites.size > 160 || stored > 6 * width * height * dpr ** 2) forget(); // six walls of pixels
    sprite = Object.assign(document.createElement('canvas'), { width: Math.ceil(step * CELL.w / CELL.h), height: Math.ceil(step * (h > 300 ? 1.02 : 1)) }); // under a big field its shadow shows, a little outside the cell
    stored += sprite.width * sprite.height;
    drawField(sprite.getContext('2d'), 0, 0, step, lit, outs);
    sprites.set(key, sprite);
  }
  if (moving) c.drawImage(sprite, left, top, sprite.width * h / step, sprite.height * h / step);
  else c.drawImage(sprite, Math.round(left), Math.round(top));
}
export const corner = (x, y, size) => [x * dpr - size * dpr * CELL.w / CELL.h / 2, y * dpr - size * dpr / 2, size * dpr];

/** A field after its lights went out `ago` seconds ago, with the batter who did it on `base`, if there is one. Big fields go out one bank of lamps after another. */
export function darkField(c, { outs, base }, x, y, size, ago, moving) {
  ground(c, x, y, size, false, outs, moving);
  if (size > 90 && ago < 0.45 && !calm.matches) {
    c.save();
    clipLit(c, ...corner(x, y, size), (Math.floor(ago / 0.15) + 1) / 4);
    ground(c, x, y, size, true, outs, moving);
    c.restore();
  }
  if (base) drawLeftOn(c, ...corner(x, y, size), base);
}

export function text(c, string, x, y, px, { weight = 600, align = 'left', colour = CREAM, room } = {}) {
  c.font = `${weight} ${px * dpr}px ${face}`; c.textAlign = align; c.fillStyle = colour;
  c.fillText(string, x * dpr, y * dpr, ...(room ? [room * dpr] : [])); // `room` squeezes a name that is too long for its place
}
/** A patch of night behind a field that stands in front of the wall. */
export const plate = (c, x, y, size) => drawBacking(c, ...corner(x, y, size));
export function under(c, string, x, y) {
  c.font = `600 ${15 * dpr}px ${face}`;
  const w = c.measureText(string).width / dpr + 14, cx = clamp(x, w / 2, width - w / 2);
  c.fillStyle = NIGHT; c.fillRect((cx - w / 2) * dpr, y * dpr, w * dpr, 24 * dpr);
  text(c, string, cx, y + 17, 15, { align: 'center' });
}
