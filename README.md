# Rain Delay

**For baseball fans, when there is no game.** · [한국어](README.ko.md)

**[Open it in your browser](https://yujinedu.github.io/rain-delay/)**: no install, no account, no ads. Three small things to do, all made from the written record of real games.

<table>
<tr>
<td width="33%"><a href="https://yujinedu.github.io/rain-delay/lights-out/"><img src="media/lights-out.gif" alt="Thousands of small ball fields; field by field the lights go out"></a></td>
<td width="33%"><a href="https://yujinedu.github.io/rain-delay/hats-off/#1912"><img src="media/hats-off.gif" alt="A crowd in hats before a painted scoreboard; the hats fly up"></a></td>
<td width="33%"><a href="https://yujinedu.github.io/rain-delay/by-the-numbers/"><img src="media/by-the-numbers.gif" alt="The numerals 6, 4 and 3 turn a double play"></a></td>
</tr>
<tr>
<td valign="top"><b><a href="https://yujinedu.github.io/rain-delay/lights-out/">Lights Out</a></b><br><b>How many of 4,860 tries at a perfect game make it?</b> Guess, then watch every game of 2010 at the same moment. When a batter reaches base, that field goes dark. It takes 90 seconds.<br><br>Press <b>Tonight</b> and the fields are the games being played right now: is anybody still perfect?</td>
<td valign="top"><b><a href="https://yujinedu.github.io/rain-delay/hats-off/">Hats Off</a></b><br><b>Follow the World Series without knowing who wins.</b> Before radio, crowds stood in the street and watched the game on a board. Stand at the back. The hats tell you the news.<br><br>Start with <a href="https://yujinedu.github.io/rain-delay/hats-off/#1912">the last inning of 1912</a>. It takes two minutes.</td>
<td valign="top"><b><a href="https://yujinedu.github.io/rain-delay/by-the-numbers/">By the Numbers</a></b><br><b>Make a play and see how often it really happened.</b> In a scorebook every fielder is a number, and <code>6-4-3</code> is a double play. Here the numbers play it.<br><br>Then find a play that never happened in 13,214 games. Save it as an SVG that moves.</td>
</tr>
</table>

Rather play yourself? [Last Licks](https://yujinedu.github.io/last-licks/) is one inning of baseball against 40 teams, in the browser.

## Leave it on

<a href="https://yujinedu.github.io/rain-delay/hats-off/#on"><img src="media/rain.gif" alt="The street in the rain: umbrellas in the crowd, the World Series on the board" width="100%"></a>

**[Put the street on a screen and leave it there](https://yujinedu.github.io/rain-delay/hats-off/#on)**: full screen, rain on the roofs, the murmur of the crowd. The World Series of 1910 to 1920 goes by
pitch by pitch, for sixteen hours before it starts again, and the screen stays awake. Everybody who has it on sees the same pitch at the same moment. One button turns the rain off.

## What is real

The results are real: every out, hit, walk, error, pitch count and score comes from [Retrosheet](https://www.retrosheet.org), or, for Tonight, from MLB's public schedule.
**The movement is our drawing.** A scoresheet says who caught the ball. It does not say how fast it flew. The rain is ours too.

## Run it

```sh
git clone https://github.com/YUjinEDU/rain-delay
cd rain-delay
python3 -m http.server 8000
```

Then open <http://127.0.0.1:8000>. The tests are `npm test`, with Node 24; there is nothing to install.

No framework, no build step, no dependencies. The files in the folder are the files the browser gets.

## Use the parts

**A play in your own page**

```html
<script type="module" src="https://yujinedu.github.io/rain-delay/by-the-numbers/ball-play.js"></script>
<ball-play code="6-4-3 DP"></ball-play>
```

**The scoresheet reader.** [`core/`](core/) turns Retrosheet event files into plain objects: who touched the ball, who was out, who scored, and the state of the game before and
after every play. One file, no dependencies. Checked play by play against Retrosheet's own tables: 13,279 games, 1,055,881 plays, no score wrong and no code unread.

```js
import { parsePlay } from './core/core.js';
parsePlay('64(1)3/GDP').fielders;   // [6, 4, 3]
```

## Join in

Add a season, add a famous inning, translate a page, or send the code of a play that the numbers play badly. [CONTRIBUTING.md](CONTRIBUTING.md) says how.

## Credits

> The information used here was obtained free of charge from and is copyrighted by Retrosheet. Interested parties may contact Retrosheet at "www.retrosheet.org".

Tonight reads MLB's public schedule from your own browser, only after you press the button, and stores nothing. That data belongs to MLB Advanced Media and is
[for individual, non-commercial, non-bulk use](http://gdx.mlb.com/components/copyright.txt). This project is not affiliated with MLB or any club.

Code: [MIT](LICENSE). The licence covers the code and the drawings, not the game records. Typefaces are under the SIL Open Font License; each page's `CREDITS.md` lists its sources.
