// Tonight's games, from MLB's public schedule. Data only: main.js draws it, and nothing here runs until the visitor asks.
// MLB allows "only individual, non-commercial, non-bulk use" (http://gdx.mlb.com/components/copyright.txt), so the visitor's own browser asks,
// seldom, for a few fields, and nothing is stored or passed on. README.md says how to switch it off.
const API = 'https://statsapi.mlb.com/api/v1/', HOUR = 3600e3, MLB = 1, WINTER = 17;
const GAME = 'dates,games,gamePk,gameDate,status,abstractGameState,detailedState,startTimeTBD,teams,away,home,team,name,sport,id,venue,location,city';
const PLAY = 'allPlays,about,isTopInning,isComplete,result,eventType,runners,movement,start,end';
const REACHED = new Set(['single', 'double', 'triple', 'home_run', 'walk', 'intent_walk', 'hit_by_pitch', 'field_error', 'catcher_interf']);
const BASES = { '1B': 1, '2B': 2, '3B': 3, score: 'H' };

/** How far one side has got: `out` batters put out in a row, then `by` (the event that ended it, or null) and `base` (where that batter got to). */
export function follow(plays, top) {
  let out = 0;
  for (const { about, result, runners } of plays) {
    if (about.isTopInning !== top || !about.isComplete) continue;
    const base = runners.filter((r) => r.movement.start === null).map((r) => BASES[r.movement.end]).findLast(Boolean);
    if (base || REACHED.has(result.eventType)) return { out, by: result.eventType, base: base ?? 1 };
    out++;
  }
  return { out, by: null, base: null };
}

/** 'waiting', 'lit', 'dark', 'perfect', or 'short': still perfect when the game ended before 27 outs. */
export const stateOf = (game, { out, by }) => by ? 'dark' : game === 'Preview' ? 'waiting' : game === 'Live' ? 'lit' : out >= 27 ? 'perfect' : 'short';

const ask = async (path) => {
  const r = await fetch(API + path, { signal: AbortSignal.timeout(15e3) });
  if (!r.ok) throw new Error(`MLB answered ${r.status}`);
  return r.json();
};
const day = (t) => new Date(t).toISOString().slice(0, 10);
const schedule = async (from, to, get) => ((await get(`schedule?sportId=${MLB},${WINTER}&startDate=${day(from)}&endDate=${day(to)}&hydrate=team,venue(location)&fields=${GAME}`)).dates ?? [])
  .flatMap((d) => d.games).filter((g, i, all) => all.findLastIndex((x) => x.gamePk === g.gamePk) === i) // a suspended game is listed under two dates: the later one counts
  .filter((g) => !/Postponed|Cancel/.test(g.status.detailedState)).map((g) => ({ ...g, at: Date.parse(g.gameDate), sport: g.teams.home.team.sport?.id }));

/**
 * The games around `now`: under way, begun in the last 9 hours, or beginning in the next 12. Major League games if there are any, else the winter leagues.
 * `seen` is a Map kept between calls, so that a side that is dark is never asked about again, and the calendar only once an hour.
 * Returns { league: 'mlb' | 'winter', sides: [{ id, at, tbd, city, home, team, against, state, out, by, base }], next, missing }.
 * `tbd`, for a game that is waiting: there is no hour to give, because it is not decided (then `at` is MLB's placeholder) or because it has passed and the game has not begun.
 * `next`, if no game is near: when the next one begins, null if its hour is not decided, undefined if there is none.
 * `missing`: how many games are left out because MLB's answer about them could not be read. One that was read before keeps its last state.
 */
export async function tonight(now, seen = new Map(), get = ask) {
  const near = (await schedule(now - 30 * HOUR, now + 24 * HOUR, get)).filter((g) => g.status.abstractGameState === 'Live' || (g.at > now - 9 * HOUR && g.at < now + 12 * HOUR));
  const major = near.filter((g) => g.sport === MLB), games = (major.length ? major : near).sort((a, b) => a.at - b.at || a.gamePk - b.gamePk);
  let asked = 0, failed = 0, trouble;
  for (const { gamePk, status } of games) {
    const old = seen.get(gamePk), state = status.abstractGameState;
    if (state === 'Preview') continue;
    asked++;
    if (old?.done) continue;                                              // counts as answered
    try {                                                                 // one after another on purpose: this is somebody else's server
      const { allPlays } = await get(`game/${gamePk}/playByPlay?fields=${PLAY}`), sides = [follow(allPlays, true), follow(allPlays, false)];
      seen.set(gamePk, { sides, state, done: state === 'Final' || sides.every((s) => s.by) });
    } catch (e) { failed++; trouble = e; }
  }
  if (asked && failed === asked) throw trouble;
  const known = games.filter((g) => seen.has(g.gamePk) || g.status.abstractGameState === 'Preview');
  const sides = known.flatMap((g) => [true, false].map((home, i) => {      // the home side pitches in the top half
    const { sides: both, state } = seen.get(g.gamePk) ?? { state: 'Preview' }, s = both?.[i] ?? { out: 0, by: null, base: null };
    return { id: `${g.gamePk}-${home ? 'home' : 'away'}`, at: g.at, tbd: !!g.status.startTimeTBD || g.at <= now, city: g.venue?.location?.city ?? '', home, team: g.teams[home ? 'home' : 'away'].team.name,
      against: g.teams[home ? 'away' : 'home'].team.name, state: stateOf(state, s), ...s };
  }));
  let calendar = games.length ? {} : seen.get('calendar');
  if (!calendar || now - calendar.asked >= HOUR) {
    const ahead = (await schedule(now + 12 * HOUR, now + 100 * 24 * HOUR, get)).filter((g) => g.at > now), timed = ahead.filter((g) => !g.status.startTimeTBD).map((g) => g.at);
    seen.set('calendar', calendar = { asked: now, next: timed.length ? Math.min(...timed) : ahead.length ? null : undefined });
  }
  return { league: major.length ? 'mlb' : 'winter', sides, next: calendar.next, missing: games.length - known.length };
}

const memory = new Map(); // outlives a visit to Tonight, so that opening it again asks for nothing twice

/** Calls `show(result)` now and every 30 seconds while the page is visible, or `fail(error)` and then waits longer each time. Returns a function that stops it. */
export function watch(show, fail, get = ask, every = 30e3) {
  let timer, stopped = false, misses = 0, busy = false, due = 0;
  const unlessStopped = async (path) => { if (stopped) throw new Error('stopped'); return get(path); };
  const turn = async () => {
    clearTimeout(timer);
    if (stopped || busy || document.hidden) return;                       // coming back to the page starts it again
    const early = due - performance.now();
    if (early > 0) { timer = setTimeout(turn, early); return; }
    busy = true;
    try { const r = await tonight(Date.now(), memory, unlessStopped); misses = 0; if (!stopped) show(r); } catch (e) { misses++; if (!stopped) fail(e); }
    busy = false;
    due = performance.now() + every * 2 ** Math.min(misses, 4);
    turn();
  };
  document.addEventListener('visibilitychange', turn); turn();
  return () => { stopped = true; clearTimeout(timer); document.removeEventListener('visibilitychange', turn); };
}
