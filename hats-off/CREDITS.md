# Credits

## Data

The information used here was obtained free of charge from and is copyrighted by Retrosheet. Interested parties may contact Retrosheet at
"www.retrosheet.org".

Event files of the World Series 1910-1920, copied from <https://github.com/chadwickbureau/retrosheet> (`seasons/<year>/<year>WS.EVE`) and read
with `core/`. Player names are left out.

## How the boards looked and worked

| What you see | Where it comes from |
|---|---|
| Crowds in the street in front of a board with a painted diamond; the ball hung on strings or wires and moved by hand; "The ball sat still on the pitcher's mound until operators received information about the game's next pitch"; the crowd's eyes on "the quivering ball"; X for a runner, O for a runner put out; balls, strikes and outs; two men out of sight, told by telegraph | Connecticut History, "Re-creating Our National Pastime", <https://connecticuthistory.org/re-creating-our-national-pastime/> |
| A crowd outside the New York Herald following a board in 1911; Boston's fans in front of the newspaper offices, cheering good news and showing their disappointment at bad | SABR, "Before There Was Radio: How Baseball Fans Followed Their Favorite Teams, 1912-1921", <https://sabr.org/research/article/before-there-was-radio-how-baseball-fans-followed-their-favorite-teams-1912-1921/> |
| Coloured lights for each team, so that every player could be followed | SABR, "Action Jackson: Watching Baseball Remotely Before TV", <https://sabr.org/journal/article/action-jackson-watching-baseball-remotely-before-tv/> |
| Times Square, October 1912: "the police had their hands full keeping the car tracks open", hence the streetcar | The New York Times of 11 October 1912, quoted by Mental Floss, <https://www.mentalfloss.com/article/56804/how-fans-followed-baseball-games-tv-or-radio> |
| 16 October 1912: the fly ball dropped in center field, the last fly to right, 3-2 in ten innings, a start just before 3 p.m. | SABR, <https://sabr.org/gamesproj/game/october-16-1912-red-sox-take-advantage-of-snodgrasss-muff/> |
| 9 October 1912: a 6-6 draw, stopped by darkness | <https://en.wikipedia.org/wiki/1912_World_Series> |
| The telegraph's code (American Morse) | <https://en.wikipedia.org/wiki/American_Morse_code> |

## What is ours, not history

The rain and the umbrellas, hats in the air, men turning away, the birds, the newsboy, the boy on a pair of shoulders, the street itself and its houses. We found no source for
thrown hats. The crowd stands in the home team's city, which is our rule: we do not know that every one of these cities had such a board on that day.
The colours are not a claim about any real board. No photograph was copied or traced.

## Type

| Font | Used for | Licence |
|---|---|---|
| League Gothic | the board, English headings | SIL Open Font License 1.1, `fonts/LeagueGothic-OFL.txt` |
| Libre Franklin | English text | SIL Open Font License 1.1, `fonts/LibreFranklin-OFL.txt` |
| Do Hyeon | the board, the title and the big line in Korean. Its letters come from hand-cut shop signs, which suits a board in a street | SIL Open Font License 1.1, `fonts/DoHyeon-OFL.txt` |
| IBM Plex Sans KR Medium | Korean text, as `fonts/KoreanText.woff2`. IBM reserves the name "Plex", so our reduced copy does not carry it | SIL Open Font License 1.1, `fonts/IBMPlexSansKR-OFL.txt` |

All four are reduced to the letters the page needs with fontTools.

## Sound

Made in `js/sound.js` from noise and simple tones. No recordings. The rain is pink noise with single drops over it; the filter that makes the noise pink is Paul Kellet's,
<https://www.firstpr.com.au/dsp/pink-noise/>.
