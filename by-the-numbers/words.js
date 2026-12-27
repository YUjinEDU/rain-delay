// Says a play in plain words. Only what the code says; the reader's "assumed" is left to the page. The sentences are in strings.js.
import { parsePlay } from '../core/core.js';
import { STRINGS } from './strings.js';

/** What there is to say about a play, in order: [which sentence, ...what goes into it]. The same for every language. */
export function facts(play) {
  const { kind, outs, moves, errors, fielders, flags } = play, said = [], say = (...fact) => said.push(fact);
  const caught = outs.find(o => o.how === 'caught'), first = fielders[0] ?? 0, wrong = errors[0];
  const hitTo = Number(/^(?:S|D|T|HR?|DGR)([1-9])/.exec(play.retrosheet)?.[1] ?? 0);                    // in S.1X2(4) the 4 only got the runner
  const b = moves.find(m => m.from === 'B'), runs = moves.filter(m => m.to === 'H').length, stolen = steals(play);

  if (kind === 'homer') say('homer', flags.includes('IPHR') || hitTo > 0);
  else if (flags.includes('DGR')) say('hit', kind, 0, 'over');
  else if (HITS.has(kind)) say('hit', kind, hitTo, play.bunt ? 'bunt' : kind === 'single' && hitTo > 0 && hitTo < 7 && /^[1-6]/.test(play.zone ?? '') ? 'infield' : '');
  else if (kind === 'strikeout') say('strikeout', flags.includes('C'));
  else if (wrong && !outs.length && (wrong.how === 'obstruction' || flags.includes('OBS') && RUNNING.has(kind))) say('obstruction', wrong.by, kind === 'error');
  else if (kind === 'error') fielders.length > 1 && wrong.touch ? say('dropped', fielders.slice(0, wrong.touch + 1)) : say(wrong.how === 'throw' ? 'thrownAway' : 'error', wrong.by);
  else if (kind === 'fielders choice') { if (!outs.length) say('nobody', first); else if (outs[0].by.length) say('relay', outs[0].by); }
  else if (kind === 'interference') say('interference', wrong?.by ?? 0);
  else if (kind === 'steal') say('steal', stolen);
  else if (kind === 'caught stealing') outs.length ? say('caught stealing', outs[0].by) : say('wildThrow');
  else if (kind === 'pickoff' || kind === 'picked off stealing') outs.length ? say('pickoff', outs[0].by) : errors.length ? say('pickoffAway') : say('pickoffThrow', kind === 'pickoff' || play.base === 1 ? play.base : play.base === 'H' ? 3 : play.base - 1);   // POCS2 is a throw to first
  else if (kind === 'foul error') say(kind, first);
  else if (kind !== 'out') say(kind);                              // walk, balk, wild pitch ... have a sentence of their own
  else if (caught) say('caught', caught.by[0], flags.includes('FL'));
  else {
    const main = fielders.slice(0, 1 + Math.max(...outs.filter(o => o.how === 'base' || o.how === null).map(o => o.touch), 0));
    if (main.length > 1) say('relay', main);
    else if (outs[0]?.how === 'base' && outs[0].runner === 'B') first === 3 ? say('stepsOnFirst') : say('alone', first);
    else say('getsOut', first);
  }

  if (kind === 'out' && outs.some(o => o.runner === 'B')) for (const [flag, how] of [['SF', 'fly'], ['SH', 'bunt']]) if (flags.includes(flag)) said.unshift(['sacrifice', how]);

  // Outs that the first sentence did not cover.
  if (outs.length === 3 && new Set(outs.flatMap(o => o.by)).size === 1) { say('allThree'); return said; }
  for (const o of outs) {
    if (o.runner === 'B' && (kind === 'strikeout' || kind === 'out' && !(outs.length > 1 && o.at > 1))) continue;
    if (kind === 'out' && !caught && outs.length > 1 && o.how === 'base' && o.touch > 0) continue;
    if (RUNNING.has(kind) && o === outs[0]) continue;
    if (flags.includes('PASS') && o.at) say('passed', o.runner);
    else if (caught && o.how === 'base' && o.at === o.runner && o.by.length) o.by.length > 1 ? say('doubledOff', o.by) : say('doubledOffAlone', o.by[0], o.at);
    else say('out', o.runner, o.at, !(kind === 'fielders choice' && o === outs[0]) && (caught || kind !== 'out') ? o.by : []);
  }
  if (b && kind !== 'homer') {
    if (kind === 'strikeout') say('reachesAnyway', b.to);
    else if (b.to !== 'H' && b.to !== ({ double: 2, triple: 3 }[kind] ?? 1)) say('reaches', b.to);
  }
  if (runs) runs === 1 && b?.to === 'H' && kind !== 'homer' ? say('batterHome') : say('runs', runs, kind === 'homer' && runs === 1);
  if (errors.length > 1) say('errors', errors.length, new Set(errors.map(e => e.by)).size === 1);
  if (['steal', 'balk', 'wild pitch', 'passed ball', 'indifference', 'other advance', 'caught stealing', 'pickoff', 'picked off stealing'].includes(kind) && !runs && moves.length) say(stolen.includes(moves[0].to) ? 'takes' : 'movesUp', moves[0].from, moves[0].to);
  if (outs.length) say('outs', outs.length, !errors.length);       // with an error between them, two outs are not a double play
  return said;
}
const HITS = new Set(['single', 'double', 'triple']), RUNNING = new Set(['caught stealing', 'pickoff', 'picked off stealing']);
/** The bases stolen on this play, the lead runner's first. */
const steals = play => [play, ...play.also].filter(a => a.kind === 'steal').map(a => a.base).sort().reverse();
const words = (play, lang) => facts(play).map(([which, ...slots]) => STRINGS[lang].say[which](...slots)).join(' ');

// ------------------------------------------------------------------ counting: the number beside a sentence counts the plays of which that sentence is true

const AFTER = new Set(['runs', 'batterHome', 'reaches', 'reachesAnyway', 'movesUp', 'errors']);     // what else came of it
const runsCount = play => play.kind === 'homer' || play.flags.includes('SF');                       // but these are told apart by their runs
const bare = (play, said) => said.filter(([what]) => !AFTER.has(what) || what === 'runs' && runsCount(play));
const key = said => said.map(([what, ...slots]) => [what, ...(what === 'outs' || what === 'runs' ? slots.slice(0, 1) : slots)].map(s => Array.isArray(s) ? s.join('-') : s).join(',')).join(';');
/** The facts that tell one play from another. Some go without saying: "takes second" after a steal of second, "one out" after strike three. */
const telling = play => facts(play).filter(([what, n]) => !(what === 'takes' || what === 'outs' && n === 1 && (play.kind === 'strikeout' || RUNNING.has(play.kind)) || what === 'runs' && n === 1 && steals(play)[0] === 'H'));
/** The files mark these in some seasons and leave them out in others (DGR: 7 doubles in 1999, 560 in 2010), so a count of them would be too low. */
const patchy = ([what, a, b, c]) => what === 'strikeout' && a || what === 'hit' && (c === 'infield' || c === 'over') || what === 'caught' && b || ['thrownAway', 'obstruction', 'wildThrow', 'pickoffAway', 'pickoffThrow'].includes(what);

/** What to look up in the counts for a play, and whether finding nothing means "never". null: nothing that can be counted. */
export function question(play) {
  const said = telling(play), [head, next] = said, plain = bare(play, said).length === said.length;
  const onlyCaught = head?.[0] === 'caught' && head[1] < 7 && next[0] === 'outs';                   // many a "4" in the files does not say whether it was caught
  if (play.kind === 'no play' || play.fielders.includes(0) || onlyCaught || said.some(patchy)) return null;
  return { key: key(said), sure: plain && (play.kind === 'out' ? play.outs.every(o => o.by.length) : said.length < 2 || play.kind === 'homer') };
}

/** Everything a play from the files is an example of: S7/L7D.2-H is a single to left, and a single. */
export function examples(play) {
  const all = bare(play, telling(play)), keys = new Set([key(all)]), stolen = steals(play);
  const [head, ...rest] = all[0]?.[0] === 'sacrifice' ? all.slice(1).filter(([what]) => what !== 'runs') : all;
  for (const wide of head ? wider(head) : []) {
    if (play.kind !== 'out' && play.kind !== 'homer') keys.add(key([wide]));
    else if (wide[0] !== 'getsOut' || rest.length === 1) keys.add(key([wide, ...rest]));
  }
  for (const bases of [...stolen.map(b => [b]), stolen]) if (bases.length) keys.add(key([['steal', bases]]));
  for (const { kind, base } of [play, ...play.also]) {
    if (['wild pitch', 'passed ball', 'balk', 'indifference', 'other advance'].includes(kind)) keys.add(key([[kind]]));
    const out = RUNNING.has(kind) && play.outs.find(o => o.how === 'base' && o.runner !== 'B' && o.at === base);
    if (out) for (const by of [[], out.by]) {
      if (kind !== 'caught stealing') keys.add(key([['pickoff', by]]));
      if (kind !== 'pickoff') keys.add(key([['caught stealing', by]]));         // picked off on the way to the next base is a caught stealing too
    }
  }
  return keys;
}
/** The same thing said with less: a bunt single to the pitcher is a bunt single, a single to the pitcher, and a single. */
function wider([what, a, b, c]) {
  if (what === 'hit') return [b, 0].flatMap(f => [c, ''].map(how => [what, a, f, how]));
  if (what === 'strikeout') return [[what, false]];
  if (what === 'homer') return [[what, a], [what, false]];
  if (what === 'nobody') return [[what, a], [what, 0]];
  if (what === 'thrownAway') return [['error', a]];
  if (what === 'dropped') return [[what, a], ['error', a.at(-1)]];
  if (what === 'intentional walk') return [[what], ['walk']];
  if (what === 'caught') return [[what, a, false], ['getsOut', a]];
  if (what === 'alone' || what === 'stepsOnFirst') return [a ? [what, a] : [what], ['getsOut', a ?? 3]];
  return [[what, a, b, c].filter(s => s !== undefined)];
}

/** Whatever the reader returned, in words: a part it cannot read is named, and the rest is still told. */
export function tell(read, lang = 'en') {
  const { unread, why } = STRINGS[lang];
  if (read.ok) return words(read, lang);
  if (!read.code.trim()) return unread.empty;
  return read.read ? unread.part(read.part, words(read.read, lang)) : unread.all(read.part, why(read.why));
}

/** A bare 4-6-3 is one out, but a fan may well mean the double play. The same hands as a double play, or null if that cannot be written. */
export function asDouble(read) {
  const double = read.ok && /^[1-9]{2,}$/.test(read.retrosheet) && parsePlay(read.fielders.join('-') + ' DP');
  return double && double.ok ? double : null;
}
