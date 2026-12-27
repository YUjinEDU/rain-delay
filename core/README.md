# A Retrosheet reader in one file

[Retrosheet](https://www.retrosheet.org) has the play-by-play of more than a hundred seasons of major league baseball. Its files say things like
`64(1)3/GDP/G6`. `core.js` turns them into plain objects: who touched the ball, who was out and where, who moved, and what the score, the outs and
the bases were at every step.

One ES module, 27 KB, no dependencies. It runs in browsers and in Node. It loads nothing and draws nothing. It brings no games: you give it the text.

## Get it

Copy [`core.js`](core.js) into your project. That is the whole installation. Or load it from a CDN:

```js
import { parseFile, parsePlay, replay } from 'https://cdn.jsdelivr.net/gh/YUjinEDU/rain-delay@main/core/core.js';
```

`@main` follows this repository. To stay on one version, write a commit there instead: `@1a2b3c4`.

## Use it

The World Series of 1912 is in this folder, in [`test/1912/`](test/1912/). This prints every play of its last game, with the score after it:

```js
import { readFileSync } from 'node:fs';
import { parseFile, replay } from './core.js';

const games = parseFile(readFileSync('test/1912/1912WS.EVE', 'latin1'));
const game = games.at(-1);
const { steps, score } = replay(game);

for (const { pitch, play, before, after } of steps) {
  if (pitch) continue;                       // a single pitch: 'B', 'C', 'S', 'F', 'X' ...
  console.log(before.half, before.inning, before.outs, 'out', game.plays[play].play.code, after.score);
}
console.log(score);                          // { away: 2, home: 3 }
```

One play at a time works too, in Retrosheet's code or the way fans write it:

```js
parsePlay('6-4-3 DP');                       // the same as parsePlay('64(1)3/GDP'), shortened here:
{ ok: true, kind: 'out', fielders: [6, 4, 3],
  outs: [ { runner: 1,   at: 2, how: 'base', by: [6, 4], touch: 1 },
          { runner: 'B', at: 1, how: 'base', by: [4, 3], touch: 2 } ],
  moves: [], errors: [], needs: [1], assumed: ['runner on first'], endsTurn: true }
```

Files for other seasons: <https://www.retrosheet.org/game.htm>. If you use them, show Retrosheet's sentence, the last one on this page.

## The parts you will use

| Name | What it is |
|---|---|
| `Runner` | `'B'` the batter, or `1` `2` `3`: the base they stood on when the play began |
| `Base` | `1` `2` `3` `'H'` |
| `play.kind` | `'single'` `'double'` `'triple'` `'homer'` `'out'` `'strikeout'` `'walk'` `'error'` `'steal'` ... |
| `play.also` | what else happened: `K+SB2` is a strikeout with `{ kind: 'steal', base: 2 }` |
| `play.fielders` | who touched the ball, in order. `0` means the scorer did not know |
| `play.outs` | `runner`, `at` (base, or `null`), `how` (`'caught'` `'strikes'` `'base'` or `null`), `by`, `touch` (index into `fielders`) |
| `play.moves` | runners who changed base safely, the batter included: `{ from: 2, to: 'H' }` is a run |
| `play.errors` | `by`, `how` (`'throw'` `'interference'` `'obstruction'` or `null`), `touch` |
| `play.hit`, `play.zone`, `play.bunt` | `'ground'` `'line'` `'fly'` `'pop'`; `'78D'` as on [Retrosheet's diagram](https://www.retrosheet.org/location.htm) |
| `step.before`, `step.after` | `inning` `half` `batting` `outs` `bases: [bool, bool, bool]` `score: { away, home }` `count` (`null` if not recorded) |
| `half.end` | `'three outs'` `'home team won'` `'game stopped'`; the reason for a stopped game is in `game.closing` |

All types, with comments, are at the top of `src/core.ts`.

## What it does when it does not know

- `null` in `how` or `at` means the code does not settle it. A bare `6` is an out by the shortstop: caught, or run to first. The file does not say.
- A code it cannot read gives `{ ok: false, part, at, why, read }`: the part, where it starts, why, and `read`, the play without that part.
- `parseFile` keeps an unreadable play in the list. `replay` throws there, with the game and the line, and does not go on.
- `replay` also throws if a play does not fit: a runner who is not there, two on one base, a fourth out.
- Shorthand leaves things out. `6-4-3 DP` needs a runner on first, so `play.assumed` says `['runner on first']`. Codes in files are never read as shorthand.
- Pitches with no recorded count give `count: null`, never a guess.
- Files hold no clock times. Steps are in order, not in seconds.

## How it is checked

Every play of these files was compared with Retrosheet's own parsed files, from
<https://www.retrosheet.org/downloads/othercsvs.html>: final scores
with `gameinfo.csv`; outs, bases, score, runs and errors on every play with `plays.csv`.

| Files | Plays | Games | Wrong final scores | Half-innings short of three outs | Unreadable |
|---|---|---|---|---|---|
| Seasons 1981, 1988, 1998, 1999, 2010, 2012 | 1,050,932 | 13,214 | 0 | 1,177: in 1,162 the home team had won, 15 were stopped by rain | 0 |
| World Series 1910 to 1920 | 4,949 | 65 | 0 | 6: the home team had won | 0 |
| **In this folder: World Series 1912** | 648 | 8 | 0 | 1: the home team had won | 0 |

    npm test                       # Node 24. Small examples, and the whole World Series of 1912. Nothing to download
    check/fetch.sh && npm test     # everything in the table: 70 MB from Retrosheet, then about 40 seconds
    npm run build                  # core.js from src/core.ts, with the type stripper inside Node 24

Without `check/fetch.sh` the big comparisons are skipped and marked `NOT CHECKED`.

Known differences from `plays.csv`, none of which change the state of a game:

- It guesses a hit type and zone where the code has none, and shortens some zones. This reader gives only what is written.
- One putout in `K+CS2(24E3).1-1` (Los Angeles, 14 April 2010): it credits the second baseman, this reader the catcher.
- Two pitch strings disagree with the count beside them in the file itself (Chicago, 24 August 1998 and 10 July 2010).

Three things are not on the format page and were settled from the data: `/BF` (a strikeout on a bunted foul: 286 uses, all strikeouts, and the last
pitch is a foul bunt in 251 of the 253 that list pitches), `/B` (a bunt on the ground, as `plays.csv` reads it) and `W` at the end of a zone (kept as written).

The code is under the [MIT licence](../LICENSE). The data is Retrosheet's, and its sentence goes with it:

The information used here was obtained free of charge from and is copyrighted by Retrosheet. Interested parties may contact Retrosheet at
"www.retrosheet.org".
