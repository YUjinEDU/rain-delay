# Lights Out

Every team that pitched in 2010, 4,860 times over, tries for a perfect game at the same moment: 27 batters, and not one reaches base. Each try is a ball
field with its lights on. When a batter reaches base, the lights go out. Two fields are still lit at the end.

It opens with a question ("How many will still be lit at the end?"), runs for about 90 seconds, and leaves a wall on which every field can be opened.
1988 and 2012 are there too. **Tonight** shows the games being played now.

No framework, no build step, no dependencies. Serve the repository root and open it: `python3 -m http.server`, then <http://localhost:8000/lights-out/>.
`?year=1988&at=60&guess=20` starts a season a minute in, without the opening. `?lang=ko` is Korean.

## How it works

| File | What it does |
|---|---|
| `codes.js` | Reads Retrosheet's event codes: did the batter reach base, where did the ball go |
| `build_season.mjs` | Makes `data/<year>.json` from a season file |
| `show.js` | The running order, as a plain function of time: which batter, which fields, where they stand, when each goes dark. No drawing |
| `field.js` | Draws one ball field, and one play on it |
| `paint.js` | Puts fields and labels on a canvas |
| `strings.js` | Every word, in English and Korean |
| `live.js`, `tonight.js` | Tonight's games: the data, and how they stand on the wall |
| `main.js` | The page |

After every inning the dark fields leave and the lit ones close ranks and grow, so the picture gets richer as the numbers get smaller.

## Rules for the count

- A side is one team pitching in one game, whoever is on the mound. Each game has two.
- A batter reaches base on a hit, a walk, a hit by pitch, an error, interference, or a third strike that gets away. A batter who gets to first and is then
  thrown out trying for second has still reached base.
- Perfect means 27 batters, all out. If a game stops earlier, the lights go out after its last batter, and the card says so.
- Not handled: a side that gets 27 in a row and loses it in extra innings. It does not happen in these three seasons.

## The drawing rule

Cut paper, seen from straight above. Flat shapes, no gradients, no blur. A field is floodlit or moonlit, and nothing in between lasts. White is only the
ball. Yellow on a field is only the batter. The results are real. The movement is our drawing: the codes say who fielded the ball and roughly where,
not how fast or by which path.

While the show runs, nothing on the page may tell how a lit field ends: not its card, not its hint, not the text for screen readers. A test checks the cards
and the hints all through the show. No test watches the line under the wall.

## Change something

- **Another season:** put `<year>eve.zip` from <https://www.retrosheet.org/game.htm> in `data/raw/`, run `node build_season.mjs <year>`, and add the year to `YEARS` in
  `main.js`. New parks go in `parks.csv`, their Korean names in `strings.js`.
- **Words:** `strings.js`. For new Korean letters run `fonts/cut.sh`, which says how; a test fails until you do.
- **Tonight** asks MLB's public schedule from the visitor's own browser, only after the button is pressed, every 30 seconds while the page is visible. To switch it off,
  add `hidden` to the button `tonight` in `index.html`: nothing else asks MLB. Do not just delete `live.js` and `tonight.js`: `main.js` imports both, and
  without them the page does not start.

## Check it

`npm test` in this folder, Node 24 or later. The test that rebuilds 2010 from Retrosheet's file is skipped when `data/raw/` is empty.
