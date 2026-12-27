# By the Numbers

Every fielder in baseball has a number. When a scorer writes `6-4-3`, the shortstop (6) threw to the second baseman (4), who threw to the first
baseman (3). On this page the numbers get up and play it. Then it is your turn: press the numbers, and the page writes down the play you made and
tells you how often it happened in 13,214 real games.

Type a play in the box and it is acted out: `6-4-3 DP`, `F8`, `K`, `HR`, or anything from Retrosheet's files. `by-the-numbers/#6-4-3 DP` is a link to a play.

## Put a play on your own page

```html
<script type="module" src="https://yujinedu.github.io/rain-delay/by-the-numbers/ball-play.js"></script>
<ball-play code="6-4-3 DP"></ball-play>
```

`camera="tall"` is for a narrow column. The words are in Korean where the page says `lang="ko"`. Without any script, press "Save animation": the file
is a moving SVG that needs nothing else.

## The drawing rule

Everything on the field is the stroke of one round pen, and everything alive is a character you can type. **The hole of a numeral is its glove**: the 6
scoops the ball into its belly, the 4 takes a throw in its triangle, the 3 opens its mouth toward it. Runners are the letter R, which has two legs. An
out is an X, as in the scorer's own code. Two inks: blue-black for the side in the field, red pencil for the side at bat. Only the ball and the bases
are white. No faces, no arms, no outlines. The words stand in foul ground, never on the field.

The results are real. The movement is our drawing: a code says who had the ball and in what order, not how anybody ran.

## How it works

| File | What it does |
|---|---|
| [`../core/core.js`](../core/) | reads the code: who touched the ball, who was out, who moved |
| `direct.js`, `rally.js` | say who does what and when: for a code, and for the numbers you press |
| `scene.js`, `field.js`, `pen.js` | `scene.frame(t)`: every pen stroke at the moment `t` |
| `draw.js`, `svg.js` | put the same strokes on the page, and into the moving SVG. There is no second drawing |
| `words.js`, `strings.js` | what there is to say about a play, and every word on the page in English and Korean |
| `main.js`, `picture.js`, `ball-play.js` | the page; a code in and an SVG out; the tag |
| `build.mjs` | counts the plays of six seasons into `data/` |

Plain ES modules and no build step: change a file and reload.

## Change something

- **Words.** All of them are in `strings.js`, whole sentences with places to fill in. If you use a new character, the fonts need it too: a test tells
  you which. With [fonttools](https://github.com/fonttools/fonttools) and the full font from the address in `CREDITS.md`:

      pyftsubset Jua-Regular.ttf --text="$(grep -ohP '\p{Hangul}' strings.js index.html | tr -d '\n')" --flavor=woff2 --layout-features= --no-hinting --output-file=fonts/Jua.woff2

- **Another language.** Add a third object to `strings.js` with the same names, and the language to `shared/lang.js`.
- **The real plays in the list.** Add the game and the code to `SHOWN` in `build.mjs` and a title to `strings.js`, then run `node build.mjs`. It stops
  if the play is not in that game exactly as written. It needs the season files: `core/check/fetch.sh` gets them.
- **How somebody moves.** `direct.js`. A new kind of play is a new branch there and a new sentence in `strings.js`.

## Look at it and check it

    npm start                        # in the folder above this one, then open http://127.0.0.1:8000/by-the-numbers/
    npm test                         # in this folder. Node 24, nothing to download

The tests act out some seventy codes with both cameras, press every row of three numbers and read back what was written, look for every sentence in both
languages and every character in the fonts, and check that the SVG asks for nothing from outside.

Where everything comes from: [`CREDITS.md`](CREDITS.md).
