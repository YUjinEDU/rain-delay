# Hats Off

A street crowd of the 1910s follows a World Series game on a big board, pitch by pitch, because there is no radio and no television.
You stand in the crowd. The page replays all 65 World Series games of 1910 to 1920, one after another, and everyone who opens it sees the same game at the
same moment. `#1912` in the address goes to the last half-inning of the 1912 final.

Open it from the top of the repository: `npm start`, then <http://localhost:8000/hats-off/>.

## Leave it on

**Leave it on** (`#on` in the address) is for a second screen, a television or a quiet evening: full screen, rain, a soft crowd, and nothing to do.

- A browser gives sound and full screen only after a press, so a page opened with `#on` waits for one, anywhere on the picture.
- The buttons, and the line about Retrosheet, go away after three seconds without a touch. A movement of the mouse or a tap brings them back; a tap never presses a button that was not there. Escape gives the window back and the street stays on; **Leave**, or Escape again, ends it.
- After the first press the screen stays awake where the browser allows it ([screen wake lock](https://developer.mozilla.org/docs/Web/API/Screen_Wake_Lock_API)). Where a browser gives no page the full screen, as on many iPhones, the street fills the page instead.
- The cheers are half as loud, so that a home run at midnight does not wake the house, and the murmur is a little stronger, so that the rain does not cover it. Rain and sound can each be turned off.
- It draws 30 pictures a second instead of 60, because it may run all day.
- In a hidden tab the picture stops and the sound goes on. We left Chrome hidden for eleven minutes: no sound came late.

## How it works

| File | What it does |
|---|---|
| `tools/build.mjs`, `say.mjs`, `odds.mjs` | read the games with `../core/core.js`, write a sentence for each play in English and Korean, and work out how much hangs on it. The result is `data/games.json` |
| `js/clock.js` | turns the time of day into a game, a play and a pitch: `tune(now, schedule)` |
| `js/board.js` | the board: score, count, runners, the ball on its wire |
| `js/crowd.js`, `js/street.js` | the people; the houses, the sky, the wire, the birds, the streetcar |
| `js/words.js` | every word on the page, in both languages |
| `js/sound.js` | the sound, made from noise and simple tones |
| `js/main.js` | puts them together, once per frame |

The picture depends on the clock alone. The part that rarely changes is drawn on one canvas, the crowd on another.

## What is real and what is ours

- **Real:** the games. Every pitch that was written down, every play, every score. Where the record is silent, the board shows no count.
- **Ours:** the movement and the time. The files hold only the order of things, so a game of two hours takes about fifteen minutes here, and
  the light follows the innings, not a clock. An important pitch takes longer than a dull one.
- **The crowd is for the home city, whoever wins.** Choosing the winner's city would give the ending away. How loud the street gets comes from how far
  a play moves the chance to win. That number is a rough tool, so the page never shows it.
- **The rain is a button, not a weather report.** It falls when you ask for it, on every game alike. People under an umbrella keep their hats on.
- When you arrive, the people nearest turn round and lift their hats to you. That is a greeting, not news: a hat leaves a hand only when the game gives a reason.
- The line about the series counts only the games before this one, for the same reason.

Sources for how such boards looked and worked are in [CREDITS.md](CREDITS.md), with a list of what we made up.

## The drawing rule

**Five flat inks, and the ink of the sky is also the light.** Whatever the sun touches is printed in the sky's ink, and nothing else is. Every figure is one
dark shape and at most one lit shape, with one hard edge between them. No outlines, gradients, blur, glow or transparency.

| Ink | Use |
|---|---|
| Near black | near coats and hats, lettering |
| Teal | walls, the painted field, every other coat |
| Paper | the board, collars, newspapers, the ball |
| Red | the home team, in every city |
| Light | the sky, and everything the sun reaches. It turns from pale to amber to dusk during the game |

The score and the count must stay readable at the best moments: no hat flies higher than second base, nobody opens an umbrella in front of home plate,
and the rain leaves out the strip of the board that holds the score.

## Change something

- **A word on the page:** `js/words.js`. Each language says a whole sentence in its own order; do not translate piece by piece. `josa()` picks the Korean
  particle that fits the last letter.
- **The sentence for a play:** `tools/say.mjs`, then `npm run data`. This needs the event files in `../data/raw/ws/`; `../data/README.md` says where to get them.
- **After any change to Korean words**, cut both Korean fonts again. You need [Do Hyeon](https://github.com/google/fonts/tree/main/ofl/dohyeon),
  [IBM Plex Sans KR](https://github.com/google/fonts/tree/main/ofl/ibmplexsanskr) and [fontTools](https://github.com/fonttools/fonttools) with brotli.
  `--name-IDs` leaves out the name "Plex", which IBM reserves for its own files:

  ```sh
  node tools/letters.mjs > letters.txt
  pyftsubset DoHyeon-Regular.ttf --text-file=letters.txt --output-file=fonts/DoHyeon.woff2 --flavor=woff2
  pyftsubset IBMPlexSansKR-Medium.ttf --text-file=letters.txt --output-file=fonts/KoreanText.woff2 --flavor=woff2 --name-IDs=0,13,14
  ```

- **A moment with its own address:** add a line to `MOMENTS` in `js/clock.js`: the game's id, the inning, 0 for the top or 1 for the bottom.
- **Another small thing that happens in the street:** `eventsAt` in `js/street.js` decides when, `happen` in `js/main.js` draws it.
- **Another language:** add it to `TEXT` in `js/words.js`, to `tools/say.mjs` and to `../shared/lang.js`.

## Checks

`npm test`, in this folder or at the top of the repository. The tests walk through the whole 16 hours: something must happen at least every 3 seconds, no
sentence may tell a result early, the hats and the umbrellas must stay off the score, and the fonts must hold every letter. Without the event files, the one test that rebuilds
`data/games.json` is skipped and says so.
