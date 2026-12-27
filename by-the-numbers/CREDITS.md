# Credits

**Play data: Retrosheet.** The information used here was obtained free of charge from and is copyrighted by Retrosheet. Interested parties may
contact Retrosheet at "www.retrosheet.org".

| What the page says or draws | Where it comes from |
|---|---|
| How often each play happened, in 13,214 games | Counted by `build.mjs` from Retrosheet's event files for the regular seasons of 1981, 1988, 1998, 1999, 2010 and 2012 (the two one-game playoffs of 1998 and 1999 included): `https://www.retrosheet.org/events/1981eve.zip` and the same for the other years |
| The real plays in the list, and their dates | The same files, and Retrosheet's World Series file for 1920, from the copy at <https://github.com/chadwickbureau/retrosheet> (`seasons/1920/1920WS.EVE`). `build.mjs` stops if a play is not in its game exactly as written |
| The cities | The ballpark of each game, looked up in <https://www.retrosheet.org/parkcode.txt> |
| How to read a code | <https://www.retrosheet.org/eventfile.htm> |
| Which number is which fielder, where they stand, where each hit zone is | The diagram at <https://www.retrosheet.org/location.htm>. It puts 1 to 9 beside the dots that "indicate normal positioning of fielders". Here the outfield is brought in a little so that it fits, and people stand further apart near a base so that nobody hides anybody |
| Everything else you see move | Invented. A code says who had the ball and in what order. It does not say how anybody ran, or how fast |

## Fonts

Both under the SIL Open Font License 1.1, cut down to the characters used here. The numerals on the field are not from a font.

- **National Park**, by The National Park Project Authors: <https://github.com/google/fonts/tree/main/ofl/nationalpark>, licence in `fonts/NationalPark-OFL.txt`.
- **Jua**, by The Jua Project Authors, for Korean only: <https://github.com/google/fonts/tree/main/ofl/jua>, licence in `fonts/Jua-OFL.txt`.

**No other code or pictures** by third parties.

## The moving picture on GitHub

- GitHub accepts SVG files as attachments and shows images in a README: <https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/attaching-files>.
- Its page on non-code files says of the file viewer: "SVGs don't currently support inline scripting or animation", and that SVGs may not render
  there in Firefox: <https://docs.github.com/en/repositories/working-with-files/using-files/working-with-non-code-files>.
- So the exported file holds no script, no font and no link to anything. It moves by SVG's own animation (SMIL). It was checked as an `<img>` in Chrome
  behind the same content security policy that raw.githubusercontent.com sends with an SVG.
