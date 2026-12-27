// The five inks. LIGHT is the sky and whatever the sun reaches; it is the only one that changes.
export const INK = '#13191c';
export const TEAL = '#2f5f5e';
export const PAPER = '#f5ecd9';
export const RED = '#c42f20';
const DAY = ['#f7dc7c', '#f6c544', '#f4a838', '#f08d34', '#ea7334', '#cf7f63'];

// dusk: 0 = first inning, 1 = sundown, above 1 = after it. Mixed in steps, because a print has no gradients.
export function light(dusk) {
  const x = Math.min(DAY.length - 1.001, Math.max(0, dusk * (DAY.length - 2)));
  const i = Math.floor(x), k = Math.round((x - i) * 12) / 12;
  const rgb = (h) => [1, 3, 5].map((n) => parseInt(h.slice(n, n + 2), 16));
  const a = rgb(DAY[i]), b = rgb(DAY[i + 1]);
  return `rgb(${a.map((v, n) => Math.round(v + (b[n] - v) * k)).join()})`;
}

// The same number for the same inputs, on every machine.
export function hash(a, b = 0) {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 13), 0x297a2d39);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const mix = (a, b, k) => a + (b - a) * k;
