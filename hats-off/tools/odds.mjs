// How likely the home side is to win, worked out from these games themselves. It only moves the crowd; it is never shown.
const MAX = 6, key = (s) => s.bases.map(Number).join('') + s.outs;

export function oddsFrom(games) {
  // How many more runs came in this half-inning, for each set of bases and outs.
  const more = {};
  for (const rows of games) rows.forEach((r, i) => {
    let end = i;
    while (rows[end + 1]?.before.inning === r.before.inning && rows[end + 1].half === r.half) end++;
    const side = r.before.batting, runs = Math.min(MAX, rows[end].after.score[side] - r.before.score[side]);
    (more[key(r.before)] ??= Array(MAX + 1).fill(0))[runs]++;
  });
  for (const k in more) { const n = more[k].reduce((a, b) => a + b); more[k] = more[k].map((x) => x / n); }
  const fresh = more['0000'], memo = new Map();
  // Chance that the home side wins with this lead, when a half-inning (0 top, 1 bottom) is about to start.
  const start = (inning, half, lead) => {
    if (half === 0 && inning > 9 && lead) return +(lead > 0);
    if (half === 1 && inning >= 9 && lead > 0) return 1;
    if (inning > 14) return .5;
    const id = `${inning}/${half}/${lead}`;
    if (!memo.has(id)) memo.set(id, rest(fresh, inning, half, lead));
    return memo.get(id);
  };
  const rest = (runs, inning, half, lead) => runs.reduce((sum, p, r) => sum + p * (half ? start(inning + 1, 0, lead + r) : start(inning, 1, lead - r)), 0);
  const win = (s) => {
    const lead = s.score.home - s.score.away, half = +(s.half === 'bottom');
    if (half && s.inning >= 9 && lead > 0) return 1;
    if (s.outs >= 3) return half ? start(s.inning + 1, 0, lead) : start(s.inning, 1, lead);
    return rest(more[key(s)] ?? fresh, s.inning, half, lead);
  };
  // How much hangs on this batter: a single against an out.
  const swing = (s) => {
    const [one, two, three] = s.bases, score = { ...s.score };
    score[s.batting] += +two + +three;
    return Math.abs(win({ ...s, bases: [true, one, false], score }) - win({ ...s, outs: s.outs + 1 }));
  };
  return { win, swing };
}
