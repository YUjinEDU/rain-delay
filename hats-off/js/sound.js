// All sound is made here, from noise and simple tones. No recordings.
import { tune, told } from './clock.js';
import { hash, clamp } from './inks.js';

// American Morse, the code of the land lines (table: https://en.wikipedia.org/wiki/American_Morse_code). A space is the gap inside a letter.
export const MORSE = { A: '.-', B: '-...', C: '.. .', D: '-..', E: '.', F: '.-.', H: '....', K: '-.-', L: '=', M: '--', O: '. .', R: '. ..', S: '...', T: '-', W: '.--', X: '.-..' };

let ctx, out, hum, hush, noise, shower, soft = false, wet = false, done = 0, timer = 0;

export function start(clock, schedule) {
  if (!ctx) {
    ctx = new AudioContext();
    const limit = ctx.createDynamicsCompressor(); limit.connect(ctx.destination);
    out = ctx.createGain(); out.gain.value = .8; out.connect(limit);
    noise = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = hash(i, 90) * 2 - 1;
    // the murmur of the street: noise through two throat-like bands, one of them drifting
    hum = ctx.createGain(); hum.gain.value = 0; hum.connect(out);
    for (const [f, q, g] of [[380, 1.1, .5], [900, 1.6, .22]]) {
      const src = ctx.createBufferSource(), band = ctx.createBiquadFilter(), v = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain();
      src.buffer = noise; src.loop = true; src.loopStart = f / 1000; band.type = 'bandpass'; band.frequency.value = f; band.Q.value = q; v.gain.value = g;
      lfo.frequency.value = f / 2600; depth.gain.value = f * .18; lfo.connect(depth).connect(band.frequency); src.connect(band).connect(v).connect(hum); src.start(); lfo.start();
    }
  }
  mix(soft, wet); ctx.resume(); done = clock(); clearInterval(timer);
  timer = setInterval(() => ahead(clock(), schedule), 200);
}
// quiet: the street a step further away, for a page that stays on all day. rain: a shower over it, past the limiter, so that a cheer does not push it down.
export function mix(quiet, rain) {
  soft = quiet; wet = rain;
  if (!ctx) return;
  out.gain.setTargetAtTime(soft ? .4 : .8, ctx.currentTime, .3);
  if (wet && !shower) {
    const src = ctx.createBufferSource(), low = ctx.createBiquadFilter(); src.buffer = rainfall(); src.loop = true; low.type = 'highpass'; low.frequency.value = 220;
    shower = ctx.createGain(); shower.gain.value = 0; src.connect(low).connect(shower).connect(ctx.destination); src.start();
  }
  shower?.gain.setTargetAtTime(wet ? .3 : 0, ctx.currentTime, .8);
}
// Sixteen seconds of rain that end where they began: a steady hiss, and drops on hats and stones over it, different in each ear.
function rainfall() {
  const rate = ctx.sampleRate, n = rate * 16, b = ctx.createBuffer(2, n, rate);
  for (const ear of [0, 1]) {
    const d = b.getChannelData(ear); let x = 0, y = 0, z = 0;
    for (let i = -9000; i < n; i++) { // the filter runs in on the end of the loop
      const w = hash((i + n) % n, 60 + ear) * 2 - 1;
      x = .99765 * x + w * .099046; y = .963 * y + w * .2965164; z = .57 * z + w * 1.0526913; // white noise to pink: Paul Kellet, https://www.firstpr.com.au/dsp/pink-noise/
      if (i >= 0) d[i] = (x + y + z + w * .1848) * .06;
    }
    for (let k = 0; k < 16 * 70; k++) {
      const u = (seed) => hash(k * 2 + ear, seed), hat = u(62) < .2, f = hat ? 260 + u(63) * 400 : 1100 + u(63) * 4200, fade = rate * (hat ? .009 : .0035), v = .02 + .3 * u(64) ** 5, from = Math.floor(u(65) * n);
      for (let i = 0; i < fade * 5; i++) d[(from + i) % n] += v * Math.exp(-i / fade) * Math.sin(i / rate * f * 6.283);
    }
  }
  return b;
}
export function stop() { clearInterval(timer); ctx?.close(); ctx = shower = null; } // closing drops whatever was still planned

// Plans the next second and a half, or three seconds in a hidden tab, where a timer comes once a second. After a sleep it starts from now; it never plays what was missed.
function ahead(now, schedule) {
  const from = now - done > 3000 ? now : done, to = now + (document.hidden ? 3000 : 1500), when = (x) => ctx.currentTime + Math.max(0, x - now) / 1000;
  const here = tune(now, schedule), u = here.beat.u ?? 0;
  hush = here.beat.type === 'play' && !told(here.beat, here.s) ? .35 : 1;            // the street holds its breath
  hum.gain.setTargetAtTime((soft ? .48 : .16) * hush * (1 - .4 * u), ctx.currentTime, .25);
  for (let x = from; x < to;) {
    const T = tune(x, schedule), { beat: b, game } = T, zero = x - T.s, p = game.plays[b.play];
    const cue = (ms, make) => { const t = zero + ms; if (t >= from && t < to && t >= x - T.s) make(when(t)); };
    if (T.s === 0 || x === from) {
      if (b.type === 'pitch') { cue(40, (t) => telegraph(t, b.code)); cue(b.wire, (t) => slide(t, b.fly / 1000)); if (b.call) cue(b.wire + b.fly, (t) => wood(t, .8)); }
      if (b.type === 'play') {
        if (b.lead) cue(40, (t) => telegraph(t, 'X'));
        if (b.legs.length) { cue(b.lead, (t) => { wood(t, 1.3); slide(t, .6); }); if (b.hold > 420) cue(b.go + 60, (t) => telegraph(t, p.k === 'error' ? 'E' : b.after.outs > b.before.outs ? 'O' : 'H')); }
        cue(b.tell, (t) => wood(t, 1)); if (b.late) cue(b.tell + b.late + 600, (t) => wood(t, 1));
      }
      if (b.type === 'side') [400, 1700, 3000].forEach((ms) => cue(ms, (t) => wood(t, .7)));
      if (b.type === 'open') [900, 1900, 2900].forEach((ms) => cue(ms, (t) => wood(t, 1)));
      if (b.type === 'end') [0, 10000, 11500, 13000].forEach((ms) => cue(ms, (t) => wood(t, .8)));
    }
    const next = zero + b.dur;
    for (const f of game.feels) { const t = x - T.t + f.t; if (t >= Math.max(from, zero) && t < Math.min(to, next) && Math.abs(f.v) > .12) f.v > 0 ? cheer(when(t), f.v) : groan(when(t), -f.v); }
    x = next;
  }
  done = to;
}

const gainAt = (points, to = out) => { const g = ctx.createGain(); points.forEach(([t, v], i) => (i ? g.gain.linearRampToValueAtTime(v, t) : g.gain.setValueAtTime(v, t))); g.connect(to); return g; };
function burst(t, dur, type, f, q, points) {
  const src = ctx.createBufferSource(), band = ctx.createBiquadFilter(); src.buffer = noise; band.type = type; band.frequency.setValueAtTime(f, t); band.Q.value = q;
  src.connect(band).connect(gainAt(points)); src.start(t, hash(Math.round(t * 1000), 91) * 3, dur + .05); return band;
}
function tick(t, f, v) { burst(t, .03, 'bandpass', f, 9, [[t, v], [t + .004, v * .5], [t + .03, 0]]); burst(t, .012, 'highpass', 4200, .7, [[t, v * .25], [t + .012, 0]]); }

// A sounder clicks when the line closes and clacks when it opens; the ear reads the time between.
function telegraph(t, letter) {
  const unit = .045;
  for (const c of MORSE[letter] ?? '...') {
    if (c === ' ') { t += unit; continue; }
    const long = { '.': 1, '-': 3, '=': 6 }[c] * unit;
    tick(t, 2500, 1.1); tick(t + long, 1850, .75); t += long + unit;
  }
}
function wood(t, v) {
  const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(330, t); o.frequency.exponentialRampToValueAtTime(150, t + .06);
  o.connect(gainAt([[t, .42 * v], [t + .09, 0]])); o.start(t); o.stop(t + .1); burst(t, .03, 'bandpass', 1100, 2, [[t, .5 * v], [t + .03, 0]]);
}
function slide(t, dur) { burst(t, dur, 'bandpass', 2600, 5, [[t, 0], [t + dur * .3, .05], [t + dur, 0]]).frequency.linearRampToValueAtTime(1700, t + dur); }

function voices(t, v, dur, glide, vowel, n) {
  for (let i = 0; i < n; i++) {
    const s = Math.round(t * 997) + i, o = ctx.createOscillator(), band = ctx.createBiquadFilter(), f = 130 + hash(s, 92) * 230, t0 = t + hash(s, 93) * .35, end = t0 + dur * (.5 + hash(s, 94) * .6);
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t0); o.frequency.linearRampToValueAtTime(f * glide[0], t0 + .3); o.frequency.linearRampToValueAtTime(f * glide[1], end);
    band.type = 'bandpass'; band.frequency.value = vowel[i % vowel.length] * (.9 + hash(s, 95) * .2); band.Q.value = 4;
    o.connect(band).connect(gainAt([[t0, 0], [t0 + .12, v], [t0 + (end - t0) * .6, v * .7], [end, 0]])); o.start(t0); o.stop(end + .02);
  }
}
function cheer(t, v) {
  const dur = .7 + v * 4.2, big = clamp(v * 1.1) ** 1.4;
  for (const [f, g] of [[720, .5], [1300, .35], [2700, .12]]) burst(t, dur, 'bandpass', f, 1, [[t, 0], [t + .18, g * big], [t + dur * .5, g * big * .7], [t + dur, 0]]);
  voices(t, .05 * big + .008, dur, [1.35, 1.05], [700, 1150, 2500], 6 + Math.round(v * 16));
}
function groan(t, v) {
  const dur = .8 + v * 1.8, big = clamp(v) ** 1.2;
  burst(t, dur, 'bandpass', 420, 1.2, [[t, 0], [t + .25, .4 * big], [t + dur, 0]]);
  voices(t, .055 * big + .006, dur, [1.02, .72], [430, 800], 6 + Math.round(v * 12));
}
