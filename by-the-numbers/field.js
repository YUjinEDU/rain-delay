// The ground: feet from the back point of home plate, x to the right, y toward center field. And two cameras.

export const BASES = { H: [0, 0], 1: [63.6, 63.6], 2: [0, 127.3], 3: [-63.6, 63.6] };
// The dots on Retrosheet's diagram (retrosheet.org/location.htm), outfield brought in a little.
export const SPOTS = { 1: [0, 60], 2: [15, -19], 3: [80, 88], 4: [50, 137], 5: [-80, 88], 6: [-50, 137], 7: [-140, 232], 8: [0, 296], 9: [140, 232] };

// Middle of each zone on the same diagram: degrees from straightaway center, feet from home.
const TURN = { 1: 0, 2: 0, 3: 40, 4: 15.5, 5: -40, 6: -15.5, 7: -30, 8: 0, 9: 30, 13: 17, 15: -17, 23: 37, 25: -37, 34: 29, 46: 0, 56: -29, 78: -16.5, 89: 16.5 };
const DEEP = {
  infield: { '': 126, S: 84, MS: 104, M: 146, MD: 184, D: 182 },
  outfield: { '': 284, S: 232, M: 268, D: 326, XD: 345 },
};
export function zoneSpot(zone) {
  const m = zone && /^(\d+)([LR]?)(XD|MD|MS|M|S|D)?W?(F?)$/.exec(zone);
  if (!m) return null;
  const [, sector, side, depth = '', foul] = m, outfield = /[789]/.test(sector);
  let turn = TURN[sector] + (depth[0] === 'M' && !outfield ? (sector === '6' ? 10 : -10) : 0);
  if (side) turn += (side === 'L' ? -1 : 1) * (sector === '8' ? 5 : 10);
  if (foul) turn = Math.sign(turn || 1) * 51;
  const feet = sector === '1' ? 57 : sector === '2' ? 14 : sector.length === 2 && sector < '30' ? (depth === 'S' ? 45 : 50) : DEEP[outfield ? 'outfield' : 'infield'][depth] ?? 126;
  return [Math.sin(turn * Math.PI / 180) * feet, Math.cos(turn * Math.PI / 180) * feet];
}

// pitch: how far the camera looks down. body: height of a player in pixels at the mound.
export const CAMERAS = {
  wide: { w: 1440, h: 900, pitch: 35, back: 150, up: 170, zoom: 1180, cx: 720, cy: 492, body: 128 },
  tall: { w: 780, h: 900, pitch: 50, back: 150, up: 330, zoom: 1010, cx: 390, cy: 500, body: 122 },
};

export function project(cam, [x, y]) {
  const a = cam.pitch * Math.PI / 180, sin = Math.sin(a), cos = Math.cos(a);
  const away = (y + cam.back) * cos + cam.up * sin, rise = (y + cam.back) * sin - cam.up * cos;
  return [cam.cx + cam.zoom * x / away, cam.cy - cam.zoom * rise / away, cam.zoom / away];
}

/** The same direction from home, but not so far that a player there, and the name below, would leave the picture at the side. */
export function inView(cam, spot) {
  while (Math.abs(project(cam, spot)[0] - cam.cx) > cam.cx - 70) spot = [spot[0] * 0.98, spot[1] * 0.98];
  return spot;
}

/** A player's height in pixels at a spot. Far players shrink less than they should, so that they can be read. */
export function sizeAt(cam, spot) {
  return cam.body * (project(cam, spot)[2] / project(cam, SPOTS[1])[2]) ** 0.7;
}

/** The printed field, as pen lines. */
export function ground(cam) {
  const line = (...spots) => spots.map((s, i) => { const [x, y] = project(cam, s); return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; }).join('');
  const arc = (from, to, r, [cx, cy] = [0, 0]) => line(...Array.from({ length: 41 }, (_, i) => {
    const a = (from + (to - from) * i / 40) * Math.PI / 180;
    return [cx + Math.sin(a) * (typeof r === 'function' ? r(a) : r), cy + Math.cos(a) * (typeof r === 'function' ? r(a) : r)];
  }));
  const bag = ([x, y], s = 3.4) => line([x, y - s], [x + s, y], [x, y + s], [x - s, y]) + 'Z';
  const fence = a => 330 + 62 * Math.cos(2 * a);
  return {
    thin: [line([0, 0], [-233, 233]), line([0, 0], [233, 233]), arc(-45, 45, fence), arc(-72, 72, 95, [0, 60.5]), arc(0, 360, 9, [0, 60.5]),
      line(BASES[1], BASES[2], BASES[3])].join(''),
    bags: bag(BASES[1]) + bag(BASES[2]) + bag(BASES[3]) + line([-2.6, 4.6], [2.6, 4.6], [2.6, 2], [0, -1], [-2.6, 2]) + 'Z',
  };
}
