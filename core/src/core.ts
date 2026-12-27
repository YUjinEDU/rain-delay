// Reads Retrosheet event files. Written from https://www.retrosheet.org/eventfile.htm
// and the hit-location diagram at https://www.retrosheet.org/location.htm.

/** 1 pitcher, 2 catcher, 3 first, 4 second, 5 third, 6 shortstop, 7 left, 8 center, 9 right. 0: the scorer did not know. */
export type Fielder = number;
/** Where a runner stood when the play began. B is the batter. */
export type Runner = 'B' | 1 | 2 | 3;
export type Base = 1 | 2 | 3 | 'H';

export type Kind =
  | 'single' | 'double' | 'triple' | 'homer' | 'out' | 'strikeout' | 'walk' | 'intentional walk'
  | 'hit by pitch' | 'interference' | 'error' | 'fielders choice' | 'foul error' | 'steal'
  | 'caught stealing' | 'pickoff' | 'picked off stealing' | 'wild pitch' | 'passed ball' | 'balk'
  | 'indifference' | 'other advance' | 'no play';

export interface Out {
  runner: Runner;
  /** Base where it happened. null: in the air, on strikes, or the code does not say. */
  at: Base | null;
  how: 'caught' | 'strikes' | 'base' | null;
  /** Fielders credited, in order. The last one made the out. */
  by: Fielder[];
  /** Index into Play.fielders of the touch that made the out. */
  touch: number;
}
export interface Move { from: Runner; to: Base; unearned?: true; rbi?: boolean }
export interface Misplay { by: Fielder; how: 'throw' | 'interference' | 'obstruction' | null; touch: number | null }
export interface Extra { kind: Kind; base?: Base }

export interface Play {
  ok: true;
  /** What was given. */
  code: string;
  /** The same play in Retrosheet's code. Differs from `code` only for fan shorthand. */
  retrosheet: string;
  /** What fan shorthand left out and the reader filled in. Always empty for a Retrosheet code. */
  assumed: string[];
  kind: Kind;
  /** What else happened on the same play: K+SB2 is a strikeout with a steal of 2. */
  also: Extra[];
  /** Base of a steal, caught stealing or pickoff. */
  base: Base | null;
  /** Who touched the ball, in order. */
  fielders: Fielder[];
  outs: Out[];
  /** Runners who changed base and were not out, the batter included. */
  moves: Move[];
  errors: Misplay[];
  hit: 'ground' | 'line' | 'fly' | 'pop' | null;
  bunt: boolean;
  /** Where the ball went, as on Retrosheet's diagram: 6M, 78D, 9LF. */
  zone: string | null;
  /** Other modifiers as written: GDP, SF, FL, C, IPHR ... */
  flags: string[];
  /** Bases that must be occupied for this play to be possible. */
  needs: (1 | 2 | 3)[];
  /** True when the batter's turn is over. */
  endsTurn: boolean;
}

export interface Unreadable {
  ok: false;
  code: string;
  /** The first part that could not be read, and where it starts in `code`. */
  part: string;
  at: number;
  why: string;
  /** What could be read without that part, if anything. */
  read: Play | null;
}

export interface FilePlay {
  line: number;
  inning: number;
  half: 'top' | 'bottom';
  batting: 'away' | 'home';
  /** Retrosheet player id. */
  batter: string;
  /** Balls and strikes when it happened, or null if not recorded. */
  count: Count | null;
  /** Every pitch to this batter so far, as written. */
  pitches: string;
  play: Play | Unreadable;
  /** Bases given a runner by rule before this play (extra innings since 2020). */
  placed: (1 | 2 | 3)[];
}

export interface Game {
  id: string;
  /** yyyy-mm-dd */
  date: string;
  /** 0 single game, 1 and 2 for a double header. */
  number: number;
  away: string;
  home: string;
  info: Record<string, string>;
  plays: FilePlay[];
  /** Comments after the last play. If a game was called early, the reason is here. */
  closing: string[];
}

export interface Count { balls: number; strikes: number }
export interface State {
  inning: number;
  half: 'top' | 'bottom';
  batting: 'away' | 'home';
  outs: number;
  /** Is there a runner on first, second, third? */
  bases: [boolean, boolean, boolean];
  score: { away: number; home: number };
  /** null when the file does not say. */
  count: Count | null;
}
export interface Step {
  /** Index into game.plays. */
  play: number;
  /** One pitch letter as in the file, or null when this step is the play itself. */
  pitch: string | null;
  before: State;
  after: State;
}
export interface Half {
  inning: number;
  half: 'top' | 'bottom';
  outs: number;
  runs: number;
  /** 'short' should not happen: a half-inning in mid-game without three outs. */
  end: 'three outs' | 'home team won' | 'game stopped' | 'short';
}
export interface Replay { steps: Step[]; halves: Half[]; score: { away: number; home: number } }

// ---------------------------------------------------------------- one event

interface Bit { text: string; at: number }

/** Split on a character, but not inside parentheses. */
function split(bit: Bit, separator: string, limit = Infinity): Bit[] {
  const bits: Bit[] = [];
  let depth = 0, start = 0;
  for (let i = 0; i < bit.text.length; i++) {
    const c = bit.text[i];
    if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (c === separator && depth === 0 && bits.length < limit - 1) {
      bits.push({ text: bit.text.slice(start, i), at: bit.at + start });
      start = i + 1;
    }
  }
  bits.push({ text: bit.text.slice(start), at: bit.at + start });
  return bits;
}

/** The parenthesised parts at the end of a bit: "1X3(CS3(15))(UR)" gives CS3(15) and UR. null if they do not pair up. */
function params(bit: Bit): { head: string; list: Bit[] } | null {
  const open = bit.text.indexOf('(');
  if (open < 0) return bit.text.includes(')') ? null : { head: bit.text, list: [] };
  const list: Bit[] = [];
  let depth = 0, start = 0;
  for (let i = open; i < bit.text.length; i++) {
    const c = bit.text[i];
    if (c === '(') { if (depth++ === 0) start = i + 1; }
    else if (c === ')') { if (--depth === 0) list.push({ text: bit.text.slice(start, i), at: bit.at + start }); }
    else if (depth === 0 && !'#!?'.includes(c)) return null;
    if (depth < 0) return null;
  }
  return depth === 0 ? { head: bit.text.slice(0, open), list } : null;
}

// "#", "!" and "?" mark doubt or a fine play and "can be safely ignored"; a trailing + or - is a hard or soft hit.
const plain = (s: string) => s.replace(/[#!?]/g, '');
const softened = (s: string) => plain(s).replace(/[-+]+$/, '');
const digits = (s: string): Fielder[] => s === '99' ? [0] : [...s].map(c => c === 'U' ? 0 : Number(c));
const base = (s: string): Base => s === 'H' ? 'H' : Number(s) as Base;
const runner = (s: string): Runner => s === 'B' ? 'B' : Number(s) as Runner;
const next = (r: Runner): Base => r === 'B' ? 1 : r === 3 ? 'H' : r + 1 as Base;
const previous = (b: Base): Runner => b === 'H' ? 3 : b === 1 ? 'B' : b - 1 as Runner;

const HITS: Record<string, Play['hit']> = { G: 'ground', L: 'line', F: 'fly', P: 'pop' };
const ZONE = '(?:13|15|23|25|34|46|56|78|89|[1-9])[LR]?(?:XD|MD|MS|M|S|D)?W?F?';
const HIT_AND_ZONE = new RegExp(`^(B?)([GFLP]?)(${ZONE})?$`);
// The format page lists all of these but BF, which the files use only for a strikeout on a bunted foul.
const FLAGS = new Set(('AP BINT BOOT BR C COUB COUF COUR DP FDP FINT FL FO GDP BGDP BPDP GTP IF INT IPHR LDP LTP MREV NDP ' +
  'OBS PASS RINT SF SH SHIFT TP UINT UREV BF').split(' '));
const IN_THE_AIR = new Set(['SF', 'FL', 'IF', 'LDP', 'FDP', 'LTP', 'BPDP']);
const SIMPLE: Record<string, Kind> = {
  HP: 'hit by pitch', W: 'walk', IW: 'intentional walk', I: 'intentional walk', C: 'interference', NP: 'no play',
  BK: 'balk', WP: 'wild pitch', PB: 'passed ball', DI: 'indifference', OA: 'other advance',
};
const LETTER: Record<string, Kind> = { S: 'single', D: 'double', T: 'triple', H: 'homer', HR: 'homer', DGR: 'double', FC: 'fielders choice' };
const REACHES: Partial<Record<Kind, Base>> = {
  single: 1, double: 2, triple: 3, homer: 'H', walk: 1, 'intentional walk': 1, 'hit by pitch': 1,
  interference: 1, error: 1, 'fielders choice': 1,
};
const RUNNING: Record<string, Kind> = { SB: 'steal', CS: 'caught stealing', PO: 'pickoff', POCS: 'picked off stealing' };

/** Read one event exactly as Retrosheet writes it. */
function readEvent(code: string): Play | Unreadable {
  const play: Play = {
    ok: true, code, retrosheet: code, assumed: [], kind: 'no play', also: [], base: null, fielders: [], outs: [], moves: [],
    errors: [], hit: null, bunt: false, zone: null, flags: [], needs: [], endsTurn: false,
  };
  const unread: (Bit & { why: string })[] = [];
  const reject = (bit: Bit, why: string) => { unread.push({ text: bit.text, at: bit.at, why }); };

  const touch = (by: Fielder) => {
    if (play.fielders.at(-1) !== by) play.fielders.push(by);
    return play.fielders.length - 1;
  };
  const settled = new Map<Runner, 'out' | 'safe'>();
  const settle = (who: Runner, as: 'out' | 'safe', bit: Bit) => {
    if (settled.has(who)) { reject(bit, `says twice what happened to ${who === 'B' ? 'the batter' : 'the runner on ' + who}`); return false; }
    settled.set(who, as);
    return true;
  };
  const out = (who: Runner, at: Base | null, how: Out['how'], by: Fielder[], bit: Bit) => {
    if (settle(who, 'out', bit)) play.outs.push({ runner: who, at, how, by, touch: play.fielders.length - 1 });
  };

  /** Fielding inside parentheses: 63, E5, 7E4, 5/INT. "made" is true if it retired somebody. */
  const fielding = (bit: Bit): { by: Fielder[]; made: boolean } | null => {
    const [credit, ...mods] = split(bit, '/').map(b => ({ ...b, text: softened(b.text) }));
    const m = /^([1-9U]*)(?:E([1-9]))?$/.exec(credit.text);
    if (!m || !credit.text) return null;
    let how: Misplay['how'] = null;
    for (const mod of mods) {
      if (/^TH[123H]?$/.test(mod.text)) how = 'throw';
      else if (/^[BR]?INT$/.test(mod.text)) how = 'interference';
      else if (mod.text === 'OBS') how = 'obstruction';
      else if (!HIT_AND_ZONE.test(mod.text) && !FLAGS.has(mod.text)) { reject(mod, 'not a modifier in Retrosheet\'s list'); }
    }
    const by = digits(m[1]);
    by.forEach(touch);
    if (m[2]) misplay(Number(m[2]), how, by.length > 0);
    return { by, made: !m[2] };
  };
  const misplay = (by: Fielder, how: Misplay['how'], thrownTo = false) => {
    const had = how === null || how === 'throw', before = play.fielders.lastIndexOf(by);
    play.errors.push({ by, how, touch: !had ? null : before >= 0 && !thrownTo ? before : touch(by) });
  };

  /** SB2, CS2(26), PO1(E3), POCS2(1361), WP, PB, E2 ... */
  const running = (bit: Bit): Extra | null => {
    const read = params(bit);
    const m = read && /^(POCS|SB|CS|PO)([123H])$/.exec(softened(read.head));
    if (!read) { reject(bit, 'the parentheses do not match'); return null; }
    if (!m) {
      const name = softened(read.head);
      const error = /^E([1-9])$/.exec(name);
      if (error) { misplay(Number(error[1]), null); return { kind: 'error' }; }
      if (['WP', 'PB', 'OA', 'DI'].includes(name)) return { kind: SIMPLE[name] };
      reject(bit, 'not an event in Retrosheet\'s list');
      return null;
    }
    const kind = RUNNING[m[1]], to = base(m[2]);
    const who = m[1] === 'PO' ? to as Runner : previous(to);
    if (to === 'H' && m[1] === 'PO' || to === 1 && m[1] !== 'PO') { reject(bit, `no such base for a ${kind}`); return null; }
    let made: Fielder[] | null = null, missed = false;
    const notes: Partial<Move> = {};
    for (const p of read.list) {
      if (note(p.text, notes)) continue;
      const f = fielding(p);
      if (!f) { reject(p, 'not a fielding credit'); continue; }
      if (f.made) made = f.by; else missed = true;
    }
    if (explicit.has(who)) return { kind, base: to };
    if (m[1] === 'SB' || missed && !made && m[1] !== 'PO') { settle(who, 'safe', bit); play.moves.push({ from: who, to, ...notes }); }
    else if (made || !missed) out(who, to, 'base', made ?? [], bit);
    return { kind, base: to };
  };
  const note = (text: string, notes: Partial<Move>): boolean => {
    if (text === 'UR') notes.unearned = true;
    else if (text === 'RBI') notes.rbi = true;
    else if (text === 'NR' || text === 'NORBI') notes.rbi = false;
    else return text === 'TUR';
    return true;
  };

  // The three parts: basic play, modifiers after "/", advances after "."
  const [front, tail] = split({ text: code, at: 0 }, '.', 2);
  const [basic, ...mods] = split(front, '/');
  const [head, ...plus] = split({ text: softened(basic.text), at: basic.at }, '+');

  // An advance that is written out beats the one that goes without saying: S8.B-2, K+WP.B-1, CS2(2E4).1-3.
  const advances = tail ? split(tail, ';') : [];
  const explicit = new Set(advances.map(b => runner(b.text[0])));

  let throwing = false;
  for (const raw of mods) {
    const text = softened(raw.text), m = HIT_AND_ZONE.exec(text);
    if (FLAGS.has(text)) play.flags.push(text);
    else if (/^TH[123H]?$/.test(text)) throwing = true;
    else if (/^R\d+$/.test(text)) play.flags.push(text);          // relay throw, no out made
    else if (/^E[1-9]$/.test(text)) { if (head.text !== 'C') misplay(Number(text[1]), null); else misplay(Number(text[1]), 'interference'); }
    else if (m && text) {
      if (m[1]) play.bunt = true;
      if (m[2]) play.hit = HITS[m[2]]; else if (m[1]) play.hit = 'ground';   // Retrosheet's own CSV reads /B as a bunted ground ball
      if (m[3]) play.zone = m[3];
    } else reject(raw, 'not a modifier in Retrosheet\'s list');
  }
  if (play.flags.includes('SH')) play.bunt = true;

  const text = head.text;
  let m: RegExpExecArray | null;
  if (/^[1-9]/.test(text)) {
    play.endsTurn = true;
    if ((m = /^([1-9]+)E([1-9])$/.exec(text))) {
      play.kind = 'error';
      digits(m[1]).forEach(touch);
      misplay(Number(m[2]), throwing ? 'throw' : null, true);
    } else if (/^(?:[1-9]+\([B123]\))*[1-9]*$/.test(text)) {
      play.kind = 'out';
      const groups = [...text.matchAll(/([1-9]+)(?:\(([B123])\))?/g)];
      const inAir = play.hit !== null && play.hit !== 'ground' || play.flags.some(f => IN_THE_AIR.has(f));
      let batterFirst: Out['how'] | undefined;
      for (const [i, g] of groups.entries()) {
        const fielders = digits(g[1]), last = play.fielders.at(-1);
        const by = last === undefined || last === fielders[0] ? fielders : [last, ...fielders];
        fielders.forEach(touch);
        const who = g[2] ? runner(g[2]) : 'B';
        if (who === 'B') {
          const alone = by.length === 1;
          const how = alone && (inAir || play.hit === null && by[0] >= 7) ? 'caught'
            : !inAir && (!alone || play.hit === 'ground') ? 'base' : null;
          if (!explicit.has('B')) out('B', how === 'base' ? 1 : null, how, by, basic);
          if (i === 0) batterFirst = how;
        } else {
          // After a catch the runner is doubled off the base he left, unless the throw went to whoever looks after the next one: 9(B)2(3).
          // On a ground ball he is out at the next one.
          const ahead = by.length > 1 && by.at(-1) === ({ 1: 6, 2: 5, 3: 2 } as Record<string, Fielder>)[who];
          const at = batterFirst === undefined || batterFirst === 'base' || batterFirst === 'caught' && ahead ? next(who) : batterFirst === 'caught' ? who as Base : null;
          out(who, at, at ? 'base' : null, by, basic);
        }
      }
    } else reject(head, 'not a fielding play in Retrosheet\'s form');
  } else if ((m = /^K([1-9U]*)$/.exec(text))) {
    play.kind = 'strikeout';
    play.endsTurn = true;
    if (!explicit.has('B')) {
      const by = m[1] ? digits(m[1]) : [2];                      // by rule a plain strikeout is credited to the catcher
      by.forEach(touch);
      out('B', by.length > 1 ? 1 : null, 'strikes', by, basic);
    } else digits(m[1]).forEach(touch);
  } else if ((m = /^(HR|DGR|FC|[SDTH])([1-9U]*)$/.exec(text))) {
    play.kind = LETTER[m[1]];
    play.endsTurn = true;
    if (m[1] === 'DGR') play.flags.push('DGR');
    digits(m[2]).forEach(touch);
  } else if ((m = /^(FL)?E([1-9])$/.exec(text))) {
    play.kind = m[1] ? 'foul error' : 'error';
    play.endsTurn = !m[1];
    misplay(Number(m[2]), throwing ? 'throw' : play.flags.includes('OBS') ? 'obstruction' : play.flags.includes('INT') ? 'interference' : null);
  } else if (Object.hasOwn(SIMPLE, text)) {
    play.kind = SIMPLE[text];
    play.endsTurn = play.kind in REACHES;
    if (text === 'C' && !play.errors.length) reject(basic, 'C needs the fielder charged, as in C/E2');
  } else if (/^(POCS|SB|CS|PO)/.test(text)) {
    for (const [i, bit] of split(head, ';').entries()) {
      const extra = running(bit);
      if (!extra) continue;
      if (i === 0) { play.kind = extra.kind; play.base = extra.base ?? null; } else play.also.push(extra);
    }
  } else reject(text ? head : { text: code, at: 0 }, text ? 'not an event in Retrosheet\'s list' : 'there is no play here');
  for (const bit of plus) for (const one of split(bit, ';')) { const extra = running(one); if (extra) play.also.push(extra); }

  for (const bit of advances) {
    const read = params(bit), a = read && /^([B123])([-X])([123H])$/.exec(softened(read.head));
    if (!a) { reject(bit, read ? 'not a runner\'s advance such as 1-3 or 2XH' : 'the parentheses do not match'); continue; }
    const from = runner(a[1]), to = base(a[3]);
    const move: Move = { from, to };
    let by: Fielder[] | null = null, missed = false;
    for (const p of read.list) {
      const t = softened(p.text), nested = params(p);
      if (note(t, move) || /^TH[123H]?$/.test(t)) continue;
      if (t === 'WP' || t === 'PB') { play.also.push({ kind: SIMPLE[t] }); continue; }
      const run = nested && /^(SB|CS|PO|POCS)([123H])$/.exec(nested.head);
      if (run) play.also.push({ kind: RUNNING[run[1]], base: base(run[2]) });
      for (const credit of run ? nested.list : [p]) {
        const f = fielding(credit);
        if (!f) reject(credit, 'not a fielding credit');
        else if (f.made) by = f.by; else missed = true;
      }
    }
    // An error inside the only fielding credit means the out was not made; a separate one does not undo it.
    if (a[2] === 'X' && (by || !missed)) {
      out(from, to, 'base', by ?? [], bit);
    } else if (settle(from, 'safe', bit) && from !== to) play.moves.push(move);
  }

  const reached = REACHES[play.kind] ?? (play.kind === 'out' ? 1 : undefined);
  if (reached && !settled.has('B')) {
    play.moves.push({ from: 'B', to: reached });
    settled.set('B', 'safe');
  }
  // 5(2)/FO: a force at third proves that a runner on first had to go to second. Some files leave that unwritten.
  // Without FO or GDP it proves nothing: in 54(1)2(3)/DP the runner from third was not forced.
  if (play.kind === 'out' && settled.get('B') === 'safe' && play.flags.some(f => ['FO', 'GDP', 'BGDP', 'GTP'].includes(f))) {
    const lead = Math.max(0, ...play.outs.filter(o => o.runner !== 'B' && o.at === next(o.runner) && o.how === 'base' && !explicit.has(o.runner)).map(o => o.runner as number));
    for (let b = lead - 1; b > 0; b--) if (!settled.has(b as Runner)) {
      play.moves.push({ from: b as Runner, to: b + 1 as Base });
      settled.set(b as Runner, 'safe');
    }
  }
  play.needs = ([1, 2, 3] as const).filter(b => settled.has(b));

  if (!unread.length) return play;
  const first = unread.sort((a, b) => a.at - b.at)[0];
  const usable = play.kind !== 'no play' || text === 'NP';
  return { ok: false, code, part: first.text, at: first.at, why: first.why, read: usable ? play : null };
}

// ---------------------------------------------------------------- the way fans write it

const AT_BASE: Record<number, Base> = { 1: 1, 2: 'H', 3: 1, 4: 2, 5: 3, 6: 2 };
const FORCED: Record<number, 1 | 2 | 3> = { 2: 3, 4: 1, 5: 2, 6: 1 };   // who is forced out where this fielder stands
const PLACE: Record<string, string> = { 1: 'first', 2: 'second', 3: 'third' };
const on = (...bases: number[]) => bases.map(b => `runner on ${PLACE[b]}`);
/** A runner is forced only if every base behind him is taken. */
const behind = (forced: number) => on(...[1, 2, 3].slice(0, forced));

type Translation = { code: string; assumed?: string[] } | { why: string } | null;

/** Turn scorecard shorthand (6-4-3 DP, F8, 3U, BB) into Retrosheet's code, or say why not. */
function translate(typed: string): Translation {
  const s = typed.trim().toUpperCase().replace(/[‐-―−]/g, '-').replace(/ꓘ|Ʞ/g, 'KC').replace(/\s+/g, ' ').replace(/([1-9]),? (?=[1-9])/g, '$1-');
  const words: Record<string, string> = {
    BB: 'W', IBB: 'IW', HBP: 'HP', '1B': 'S', '2B': 'D', '3B': 'T', GRD: 'DGR', KC: 'K/C', KL: 'K/C', KS: 'K', CI: 'C/E2',
    'K LOOKING': 'K/C', 'K SWINGING': 'K', BALK: 'BK', SB: 'SB2', WALK: 'W', HOMER: 'HR', 'HOME RUN': 'HR', SINGLE: 'S', DOUBLE: 'D', TRIPLE: 'T',
  };
  if (Object.hasOwn(words, s)) return { code: words[s], assumed: s === 'SB' ? ['second base'] : [] };
  if (/^(DOUBLE|TRIPLE) PLAY$|^[DT]P$/.test(s)) return { why: 'does not say who had the ball' };
  let m = /^([123])B[- ]?([1-9])$/.exec(s);
  if (m) return { code: 'SDT'[Number(m[1]) - 1] + m[2] };
  if ((m = /^K ?([1-9](?:-?[1-9])*)$/.exec(s))) return { code: 'K' + m[1].replace(/-/g, '') };
  if ((m = /^(E|FC|HR|[SDT])[- ]([1-9])$/.exec(s))) return { code: m[1] + m[2] };
  if ((m = /^(CS|PO|POCS) ?([23H])? ?\(?([1-9](?:-?[1-9])+)\)?$/.exec(s))) {
    const by = m[3].replace(/-/g, ''), where = m[2] ?? String(AT_BASE[Number(by.at(-1))] ?? '');
    if (!where || where === '1' && m[1] !== 'PO') return { why: 'does not say which base' };
    return { code: `${m[1]}${where}(${by})`, assumed: m[2] ? [] : [`out at ${where === 'H' ? 'home' : PLACE[where]}`] };
  }

  m = /^(?:(SAC|SF|SH|G|F|L|P|FO|LO|GO|FC)[- ]?)?([GFLP])?([1-9](?:-[1-9])*|[1-9]+)(U)?(?: (UNASSISTED))?(?:[ /]?(DP|GDP|GIDP|LDP|TP|SF|SAC|SH|FO|FC))?$/.exec(s);
  if (!m) return null;
  const [, lead = '', letter, chain, u1, u2, end = ''] = m;
  const by = chain.replace(/-/g, ''), who = [...by].map(Number), first = who[0], last = who.at(-1)!, before = who.at(-2);
  const type = letter ?? ({ G: 'G', GO: 'G', F: 'F', FO: 'F', SF: 'F', L: 'L', LO: 'L', P: 'P' } as Record<string, string>)[lead];
  const air = type ? type !== 'G' : first >= 7;
  const sacrifice = [lead, end].find(w => w === 'SAC' || w === 'SF' || w === 'SH');
  const slash = type ? '/' + type : '';

  if (sacrifice) {
    if (sacrifice === 'SF' || first >= 7) return who.length === 1 ? { code: `${by}/SF.3-H`, assumed: on(3) } : { why: 'a sacrifice fly names one fielder' };
    return { code: `${by}/SH.1-2`, assumed: on(1) };
  }
  if (end.endsWith('DP') || end === 'GIDP') {
    if (air) {
      const doubled = last === 2 ? 3 : last === 5 ? 3 : last === 4 || last === 6 ? 2 : last === 3 || last === 1 ? 1 : null;
      if (!doubled || before === undefined) return { why: 'does not say which runner was doubled off' };
      const flag = type === 'L' ? '/LDP/L' : '/FDP/' + (type ?? 'F');
      return last === 2
        ? { code: `${first}${flag}.3XH(${by})`, assumed: on(3) }
        : { code: `${first}(B)${by}(${doubled})${flag}`, assumed: on(doubled) };
    }
    if (before === undefined || !FORCED[before] || AT_BASE[last] !== 1) return { why: 'does not say where the two outs were made' };
    return { code: `${by.slice(0, -1)}(${FORCED[before]})${last}/GDP${['', '.1-2', '.2-3;1-2'][FORCED[before] - 1]}`, assumed: behind(FORCED[before]) };
  }
  if (end === 'TP') {
    const three = who.at(-3);
    if (three !== 5 || (before !== 4 && before !== 6) || AT_BASE[last] !== 1) return { why: 'does not say where the three outs were made' };
    return { code: `${by.slice(0, -2)}(2)${before}(1)${last}/GTP`, assumed: on(1, 2) };
  }
  if (who.length === 1) {
    if (u1 || u2) return { code: `${by}/G` };
    if (lead === 'FC') return { code: `FC${by}` };
    return type || chain !== s ? { code: `${by}${slash}` } : null;
  }
  // Two or more: the last one either retires the batter at first or, at another base, a runner forced there.
  if (last === 3 || last === 1 || last >= 7 || type && air) return { code: `${by}${slash}` };
  if (first >= 7) {
    const from = last === 2 ? 2 : last === 5 ? 1 : null;
    if (from) return { code: `S${first}.${from}X${last === 2 ? 'H' : 3}(${by})`, assumed: [`a single, ${on(from)[0]}`] };
  }
  return { code: `${by}(${FORCED[last]})/FO${slash}`, assumed: behind(FORCED[last]) };
}

function readWhole(code: string): Play | Unreadable {
  const strict = readEvent(code.trim());
  if (strict.ok) return { ...strict, code };
  const fan = translate(code);
  if (fan && 'code' in fan) {
    const read = readEvent(fan.code);
    if (read.ok) return { ...read, code, assumed: fan.assumed ?? [] };
  }
  if (fan && 'why' in fan) return { ok: false, code, part: code.trim(), at: 0, why: fan.why, read: null };
  const upper = readEvent(code.trim().toUpperCase());
  return upper.ok ? { ...upper, code } : { ...strict, code, at: strict.at + (code.length - code.trimStart().length) };
}

/** Read one play, in Retrosheet's code or in scorecard shorthand. */
export function parsePlay(code: string): Play | Unreadable {
  const whole = readWhole(code);
  // The front may be a play by itself ("6-4-3 QQ"): give that back too, and name what follows it.
  const vague = (typed: string) => { const fan = translate(typed); return fan !== null && 'why' in fan; };
  if (!whole.ok && !whole.read && !vague(code)) for (let i = code.length - 1; i > 0; i--) {
    if (!/[1-9)][A-Z]|.[ /.,;]/i.test(code.slice(i - 1, i + 1))) continue;      // never split a word or a chain of digits
    if (vague(code.slice(0, i))) break;                             // "6-4 DP hm" is not a plain 6-4
    const front = readWhole(code.slice(0, i));
    if (front.ok) return { ok: false, code, part: code.slice(i).trim(), at: code.length - code.slice(i).trimStart().length, why: 'not part of a play this reader knows', read: { ...front, code } };
  }
  return whole;
}

// ---------------------------------------------------------------- whole files

const IGNORED = new Set(['version', 'start', 'sub', 'data', 'badj', 'padj', 'ladj', 'presadj']);

/** Read an event file. Throws, naming the line, if it is not one. A play that cannot be read is kept as an Unreadable. */
export function parseFile(text: string): Game[] {
  const games: Game[] = [];
  let game: Game | undefined;
  let placed: (1 | 2 | 3)[] = [];
  for (const [i, raw] of text.split('\n').entries()) {
    const line = raw.replace(/[\r\x1a]+$/, '');
    if (!line) continue;
    const comma = line.indexOf(','), type = line.slice(0, comma), rest = line.slice(comma + 1);
    if (type === 'id') {
      games.push(game = { id: rest, date: `${rest.slice(3, 7)}-${rest.slice(7, 9)}-${rest.slice(9, 11)}`, number: Number(rest[11]),
        away: '', home: '', info: {}, plays: [], closing: [] });
      placed = [];
      continue;
    }
    if (!game) throw new Error(`line ${i + 1}: expected an id record, found "${line.slice(0, 40)}"`);
    if (type === 'info') {
      const at = rest.indexOf(','), name = at < 0 ? rest : rest.slice(0, at), value = at < 0 ? '' : rest.slice(at + 1);
      game.info[name] = value;
      if (name === 'visteam') game.away = value;
      if (name === 'hometeam') game.home = value;
    } else if (type === 'play') {
      const [inning, team, batter, count, pitches, ...event] = rest.split(',');
      if (!/^\d+$/.test(inning) || !/^[01]$/.test(team) || !event.length) throw new Error(`line ${i + 1}: not a play record: "${line}"`);
      const batting = team === '0' ? 'away' : 'home';
      game.plays.push({
        line: i + 1, inning: Number(inning), batting, batter, pitches, placed, play: readEvent(event.join(',')),
        half: (batting === 'away') === (game.info.htbf !== 'true') ? 'top' : 'bottom',
        count: /^[0-3][0-2]$/.test(count) ? { balls: Number(count[0]), strikes: Number(count[1]) } : null,
      });
      placed = [];
      game.closing = [];
    } else if (type === 'com') game.closing.push(rest.replace(/^"\$?|"$/g, ''));
    else if (type === 'radj') placed = [...placed, Number(rest.split(',')[1]) as 1 | 2 | 3];
    else if (!IGNORED.has(type)) throw new Error(`line ${i + 1}: unknown record "${type || line}"`);
  }
  return games;
}

const BALLS = 'BIPV', STRIKES = 'CSKMQAT', FOULS = 'FR', BUNT_FOULS = 'LO', NOT_PITCHES = '.*>+123';

function pitched(count: Count | null, pitch: string): Count | null {
  if (!count || pitch === 'U') return null;
  const { balls, strikes } = count;
  if (BALLS.includes(pitch)) return { balls: balls + 1, strikes };
  if (STRIKES.includes(pitch) || BUNT_FOULS.includes(pitch)) return { balls, strikes: strikes + 1 };
  if (FOULS.includes(pitch)) return { balls, strikes: Math.min(2, strikes + 1) };
  return count;                                                    // X, Y, H, N: the play says what happened
}

/** Play a game through. Throws at a play that cannot be read or does not fit the game so far. */
export function replay(game: Game): Replay {
  const steps: Step[] = [], halves: Half[] = [];
  let state: State | undefined, half: Half | undefined, pitches = '', pitching = '';
  const stop = (p: FilePlay, why: string): never => { throw new Error(`${game.id} line ${p.line}, ${p.play.code}: ${why}`); };

  for (const [index, p] of game.plays.entries()) {
    const { play } = p;
    if (!play.ok) return stop(p, `cannot read "${play.part}": ${play.why}`);
    if (!state || !half || half.inning !== p.inning || half.half !== p.half) {
      if (half && half.outs < 3) half.end = 'short';
      half = { inning: p.inning, half: p.half, outs: 0, runs: 0, end: 'three outs' };
      halves.push(half);
      state = { inning: p.inning, half: p.half, batting: p.batting, outs: 0, bases: [false, false, false],
        score: state?.score ?? { away: 0, home: 0 }, count: { balls: 0, strikes: 0 } };
      pitches = pitching = '';
    }
    if (state.outs >= 3 && play.kind !== 'no play') stop(p, 'the inning already had three outs');
    if (p.placed.length) state = { ...state, bases: state.bases.map((b, i) => b || p.placed.includes(i + 1 as 1)) as State['bases'] };

    // The file repeats the earlier pitches of the same turn; only the new ones happen now.
    const fresh = p.batter === pitching && p.pitches.startsWith(pitches) ? p.pitches.slice(pitches.length) : p.pitches;
    if (fresh && fresh === p.pitches) state = { ...state, count: { balls: 0, strikes: 0 } };
    if (p.pitches) for (const pitch of fresh) {
      if (NOT_PITCHES.includes(pitch)) continue;
      const after: State = { ...state, count: pitched(state.count, pitch) };
      steps.push({ play: index, pitch, before: state, after });
      state = after;
    } else state = { ...state, count: p.count };
    [pitches, pitching] = [p.pitches, p.batter];

    const bases = [...state.bases] as State['bases'];
    for (const b of play.needs) {
      if (!bases[b - 1]) stop(p, `there is no runner on ${PLACE[b]}`);
      if (play.outs.some(o => o.runner === b) || play.moves.some(v => v.from === b)) bases[b - 1] = false;
    }
    let runs = 0;
    for (const { to } of play.moves) {
      if (to === 'H') runs++;
      else if (bases[to - 1]) stop(p, `two runners on ${PLACE[to]}`);
      else bases[to - 1] = true;
    }
    const outs: number = state.outs + play.outs.length;
    if (outs > 3) stop(p, `${outs} outs`);
    const after: State = { ...state, outs, bases, score: { ...state.score, [p.batting]: state.score[p.batting] + runs },
      count: play.endsTurn ? { balls: 0, strikes: 0 } : state.count };
    steps.push({ play: index, pitch: null, before: state, after });
    if (play.endsTurn) pitches = pitching = '';
    half.outs = outs;
    half.runs += runs;
    state = after;
  }
  const score = state?.score ?? { away: 0, home: 0 };
  if (half && half.outs < 3) half.end = half.half === 'bottom' && score[state!.batting] > score[state!.batting === 'home' ? 'away' : 'home'] ? 'home team won' : 'game stopped';
  return { steps, halves, score };
}
