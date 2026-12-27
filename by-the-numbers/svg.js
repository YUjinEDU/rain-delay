// The export: asks the scene for its strokes many times and writes them down as keyframes. No script, no font file, nothing loaded.
import { CAMERAS, ground } from './field.js';
import { STRINGS } from './strings.js';

export const PAPER = '#dbe7d2', INK = '#16233f', RED = '#bf241b', WHITE = '#ffffff';
export const colour = id => /^(bodyB|bodyr|bat|markX)/.test(id) ? RED : id === 'ball' ? WHITE : INK;
export const CREDIT = 'The information used here was obtained free of charge from and is copyrighted by Retrosheet. Interested parties may contact Retrosheet at "www.retrosheet.org".';
export const escape = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

const numbers = d => d.match(/-?[\d.]+/g).map(Number);
const round = v => String(Math.round(v * 10) / 10);

/** Keep only the moments that a straight line between their neighbours would get wrong by more than "slack". */
function thin(rows, slack) {
  const keep = new Set([0, rows.length - 1]), stack = [[0, rows.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    let worst = slack, at = -1;
    for (let i = a + 1; i < b; i++) {
      const u = (i - a) / (b - a);
      for (let k = 0; k < rows[i].length; k++) {
        const off = Math.abs(rows[a][k] + (rows[b][k] - rows[a][k]) * u - rows[i][k]);
        if (off > worst) { worst = off; at = i; }
      }
    }
    if (at > 0) { keep.add(at); stack.push([a, at], [at, b]); }
  }
  return [...keep].sort((a, b) => a - b);
}

const long = text => text.length + (text.match(/[가-힣]/g)?.length ?? 0) * 0.9;     // a Korean letter is almost as wide as two others
const wrap = (text, width) => text.split(' ').reduce((lines, w) => { if (long(lines.at(-1) + ' ' + w) > width) lines.push(w); else lines[lines.length - 1] = (lines.at(-1) + ' ' + w).trim(); return lines; }, ['']);

export function toSvg(scene, { code, say, camera = 'wide', lang = 'en', fps = 30, hold = 1.6 }) {
  const cam = CAMERAS[camera], total = scene.end + hold, count = Math.ceil(scene.end * fps);
  const frames = Array.from({ length: count + 1 }, (_, i) => scene.frame(i / count * scene.end));
  const field = ground(cam), time = i => (i / count * scene.end / total).toFixed(4).replace(/0+$/, '').replace(/\.$/, '').replace(/^0\./, '.');
  const animate = (name, rows, write, slack) => {
    const keep = thin(rows, slack);
    if (keep.length === 2 && rows[0].every((v, k) => Math.abs(v - rows.at(-1)[k]) <= slack)) return '';
    return `<animate attributeName="${name}" dur="${total.toFixed(2)}s" repeatCount="indefinite" keyTimes="${keep.map(time).join(';')};1" values="${[...keep, keep.at(-1)].map(i => write(rows[i])).join(';')}"/>`;
  };
  let defs = '', body = '';
  frames[0].forEach((shape, k) => {
    const track = frames.map(f => f[k]), ops = shape.d.match(/[A-Z]/g).length, seen = track.map(s => [s.opacity]);
    if (track.every(s => !s.opacity) || !ops) return;
    const pattern = shape.d.split(/-?[\d.]+/), rows = track.map(s => numbers(s.d));
    const path = row => pattern.reduce((out, sep, i) => out + (row[i] === undefined ? sep : (sep === ' ' && row[i] < -0.04 ? '' : sep) + round(row[i])), '');
    // A stroke nobody can see need not be written down.
    for (let i = 0, last = track.findIndex(s => s.opacity); i < track.length; i++) if (track[i].opacity || track[i + 1]?.opacity) last = i; else rows[i] = rows[Math.max(0, last)];
    const shown = animate('opacity', seen, r => round(r[0]), 0.03), moving = animate('d', rows, path, shape.body ? 0.9 : 0.7), wide = animate('stroke-width', track.map(s => [s.width]), r => round(r[0]), 0.8);
    const ink = colour(shape.id), w = round(shape.width), start = shown ? '' : shape.opacity < 1 ? ` opacity="${round(shape.opacity)}"` : '';
    if (shape.body || shape.id === 'ball') {
      defs += `<path id="${shape.id}" d="${path(rows[0])}">${moving}</path>`;
      const under = shape.id === 'ball' ? [INK, 7] : [PAPER, 9];
      body += `<g${start}>${shown}<use href="#${shape.id}" stroke="${under[0]}" stroke-width="${round(shape.width + under[1])}"/><use href="#${shape.id}" stroke="${ink}" stroke-width="${w}"/></g>`;
    } else body += `<path d="${path(rows[0])}" stroke="${ink}" stroke-width="${w}"${start}${shape.id.startsWith('trail') ? ' stroke-dasharray="1 11"' : ''}>${moving}${wide}${shown}</path>`;
  });
  // Someone who asked for less motion gets the end of the play, with the ball's path.
  const last = frames.at(-1).filter(s => s.opacity).map(s => {
    const line = (stroke, width) => `<path d="${s.d}" stroke="${stroke}" stroke-width="${round(width)}" opacity="${round(s.opacity)}"${s.id.startsWith('trail') ? ' stroke-dasharray="1 11"' : ''}/>`;
    return (s.body ? line(PAPER, s.width + 9) : s.id === 'ball' ? line(INK, s.width + 7) : '') + line(colour(s.id), s.width);
  }).join('');
  // The words stand in foul ground, or under the field if that is narrow.
  const under = camera === 'tall', h = cam.h + (under ? 330 : 0), says = wrap(say, under ? 58 : 39), size = code.length > 14 ? Math.max(20, 900 / code.length) : 64;
  const line = (words, y, size, more = '') => `<text x="${more.includes('end') ? cam.w - 24 : 44}" y="${y}" font-size="${size}"${more}>${escape(words)}</text>`;
  const top = under ? cam.h + 40 : h - 48 - says.length * 32, { note } = STRINGS[lang], small = [note, ...wrap(CREDIT, under ? 78 : 52)];
  const text = line(code, top, size, ' font-weight="700"') + says.map((l, i) => line(l, top + 40 + i * 32, 25)).join('') +
    small.map((l, i) => line(l, h - 22 - (small.length - 1 - i) * 24, 19, (i ? '' : ' font-weight="700"') + (under ? '' : ' text-anchor="end"'))).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" lang="${lang}" width="${cam.w}" height="${h}" viewBox="0 0 ${cam.w} ${h}" role="img" aria-labelledby="t d"><title id="t">${escape(code)}: ${escape(say)}</title><desc id="d">${note} ${CREDIT}</desc>` +
    `<style>.s{display:none}text{font-family:ui-rounded,"Arial Rounded MT Bold","Segoe UI","Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR","Noto Sans CJK KR",system-ui,sans-serif;fill:${INK}}@media(prefers-reduced-motion:reduce){.m{display:none}.s{display:inline}}</style>` +
    `<rect width="${cam.w}" height="${h}" fill="${PAPER}"/><g fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round"><path d="${field.thin}" stroke-width="2.5" stroke-opacity=".4"/><path d="${field.bags}" fill="${WHITE}" stroke-width="2.5"/>` +
    `<defs>${defs}</defs><g class="m">${body}</g><g class="s">${last}</g></g>${text}</svg>`;
}
