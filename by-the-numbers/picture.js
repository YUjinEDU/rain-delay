// A code in, one animated SVG out. The same reader, director and pen as the page.
import { parsePlay } from '../core/core.js';
import { direct, setUp } from './direct.js';
import { Scene } from './scene.js';
import { toSvg } from './svg.js';
import { tell } from './words.js';

export function picture(code, camera = 'wide', lang = 'en') {
  const read = parsePlay(code), play = read.ok ? read : read.read;
  let scene;
  if (play) scene = direct(play, camera);
  else { setUp(scene = new Scene(camera)); scene.until(1); }      // nothing to act: everybody waits
  return toSvg(scene, { code, say: tell(read, lang), camera, lang });
}
