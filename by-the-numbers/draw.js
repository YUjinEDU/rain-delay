// Puts strokes into an <svg>. Elements are made once and then only their numbers change.
import { CAMERAS, ground } from './field.js';
import { INK, PAPER, WHITE, colour } from './svg.js';

const make = (name, attributes, parent) => {
  const e = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const k in attributes) e.setAttribute(k, attributes[k]);
  parent.append(e);
  return e;
};

export class Drawing {
  constructor(svg, camera) {
    this.svg = svg;
    this.setCamera(camera);
  }
  setCamera(camera) {
    this.camera = camera;
    const cam = CAMERAS[camera], field = ground(cam);
    this.svg.setAttribute('viewBox', `0 0 ${cam.w} ${cam.h}`);
    this.svg.replaceChildren();
    const g = make('g', { fill: 'none', stroke: INK, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, this.svg);
    make('path', { d: field.thin, 'stroke-width': 2.5, 'stroke-opacity': 0.4 }, g);
    make('path', { d: field.bags, 'stroke-width': 2.5, fill: WHITE }, g);
    this.layer = make('g', {}, g);
    this.clear();
  }
  clear() { this.layer.replaceChildren(); this.parts = new Map(); }

  show(strokes) {
    // A new set of strokes (a new scene) starts from an empty layer, so that the order from far to near is right.
    if (strokes.length !== this.parts.size || strokes.some(s => !this.parts.has(s.id))) this.clear();
    for (const s of strokes) {
      let part = this.parts.get(s.id);
      if (!part) this.parts.set(s.id, part = this.part(s));
      if (part.opacity !== s.opacity) { part.root.style.opacity = part.opacity = s.opacity; part.root.style.display = s.opacity ? '' : 'none'; }
      if (!s.opacity) continue;
      if (part.d !== s.d) for (const p of part.paths) p.setAttribute('d', part.d = s.d);
      const w = Math.round(s.width * 2) / 2;
      if (part.w !== w) { part.w = w; part.paths.forEach((p, i) => p.setAttribute('stroke-width', w + (part.paths.length > 1 && i === 0 ? part.halo : 0))); }
    }
  }
  part(s) {
    const root = make('g', {}, this.layer), ball = s.id === 'ball', halo = ball ? 7 : 9;
    const paths = s.body || ball ? [make('path', { stroke: ball ? INK : PAPER }, root)] : [];
    paths.push(make('path', { stroke: colour(s.id), ...(s.id.startsWith('trail') ? { 'stroke-dasharray': '1 11' } : {}) }, root));
    return { root, paths, halo };
  }
}
