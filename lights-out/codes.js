// Reads Retrosheet event codes, only as far as the wall needs: did the batter reach base, where did the ball go, and what happened?
// Code format: https://www.retrosheet.org/eventfile.htm

function split(code) {
  const [head, ...moves] = code.replace(/[!#?]/g, '').split('.');
  const [basic, ...mods] = head.split('/');
  return { basic, mods, moves: moves.join('.') };
}

/** Where the advances send the batter (1 to 4), and whether he was put out there. BX2(8E4) is no out: the only credit is an error, so he is safe. */
function batterMove(moves) {
  const [, how, to, credits = ''] = moves.match(/(?:^|;)B([-X])([123H])((?:\([^)]*\))*)/) ?? [];
  return { to: to === 'H' ? 4 : +to || 0, out: how === 'X' && !(/E\d/.test(credits) && !/\(\d+[/)]/.test(credits)) };
}

/** true or false once the batter is done; null when the line is something else (a steal, a substitution) and the batter is still up. */
export function reaches(code) {
  const { basic, moves } = split(code);
  if (/^(NP|BK|CS|DI|OA|PB|WP|PO|SB|FLE)/.test(basic)) return null;
  if (/(^|;)B-[123H]/.test(moves)) return true;
  if (/^(S\d*|D\d*|T\d*|DGR\d*|HR?\d*|HP|C|I?W?(\+.*)?)$/.test(basic) && basic) return true;
  if (/^K/.test(basic)) return false;
  const { to, out } = batterMove(moves), outAtFirst = out && to === 1;
  if (/^(E\d|FC)/.test(basic) || /^\d+E/.test(basic)) return !outAtFirst;
  if (/^\d/.test(basic)) return /\(\d\)$/.test(basic); // 64(1): the out was made on another runner
  throw new Error(`unknown event code: ${code}`);
}

/** What the drawing needs. `how` is one of strikeout, walk, hitBatter, interference, ground, air, hit, error. */
export function play(code) {
  const { basic, mods, moves } = split(code);
  const reached = reaches(code);
  const fielders = (basic.match(/^[A-Z]*(\d+)/)?.[1] ?? '').split('').map(Number);
  // A location is a run of fielder digits plus depth, sometimes after how the ball travelled: G34-, F78XD+, 6M.
  const [, travel = '', zone = '', depth = ''] = mods.map(m => m !== 'FL' && m.match(/^(?=.*\d|B?[GFLP])(B?[GFLP]?)(\d*)([XDSMLRW]*)F?[-+]?$/)).find(Boolean) ?? [];
  let how, base = 0;
  if (/^K/.test(basic)) how = 'strikeout';
  else if (/^I?W?(\+|$)/.test(basic)) how = 'walk';
  else if (/^HP/.test(basic)) how = 'hitBatter';
  else if (/^C$/.test(basic)) how = 'interference';
  else if (/^\d*E/.test(basic)) how = 'error';
  else if (/^[SDTH]/.test(basic)) how = 'hit';
  else how = /G/.test(travel) || fielders.length > 1 || mods.includes('G') ? 'ground' : 'air'; // two fielders means a throw, even after a line drive
  if (reached) {
    base = { D: 2, T: 3, H: 4 }[how === 'hit' ? basic[0] : ''] ?? 1;
    const { to, out } = batterMove(moves);
    if (to) base = Math.max(1, to - out);
  }
  return { how, reached, base, fielders, travel, zone, depth, leavesPark: /^HR?$/.test(basic) && !mods.includes('IPHR'), coveredBy: +(mods.find(m => /^R\d/.test(m))?.[1] ?? 0) };
}

/** What a sentence about the play needs, without any words. `name` is what happened; `who` is a fielder 1-9 and `to` an outfield 7-9, either may be missing. */
export function facts(code) {
  const { basic, mods } = split(code), p = play(code), first = p.fielders[0];
  const hit = { S: 'single', D: 'double', T: 'triple', H: 'homer' }[basic[0]];
  const outfield = digit => (digit >= 7 ? digit : undefined);
  return {
    name: p.how === 'hit' ? hit : p.how === 'strikeout' && p.reached ? 'gotAway' : p.how,
    base: p.base,
    who: p.how === 'error' ? +basic.match(/E(\d)/)?.[1] || undefined : first,
    to: outfield(first) ?? (p.base > 1 || !first ? outfield(+p.zone[0]) : undefined),
    onPurpose: basic[0] === 'I',
    overFence: /^DGR/.test(basic),                             // bounced over it: a double by rule
    bunt: mods.some(m => /^BG?/.test(m)),
    thrown: p.how === 'ground' && /[FLP]/.test(p.travel) ? p.fielders : undefined, // caught or knocked down, then thrown
    travel: p.travel.at(-1),
  };
}
