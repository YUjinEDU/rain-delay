# Contributing

Good first evenings:

- **Add a season.** One command and one test. See `lights-out/README.md`.
- **Add a moment to the street.** Any World Series half-inning from 1910 to 1920 can have its own link. See `hats-off/README.md`.
- **Find a play the numbers play badly.** Open an issue with the code, for example `POCS2(1361)`.
- **Add a language.** Every page keeps its words in one object. Copy `en`, translate, add the letters to the font.

## Before you send a pull request

- `npm test` passes. It needs Node 24 and nothing else. There are no dependencies to install.
- To look at it: `npm start`, then open <http://127.0.0.1:8000/>.
- Say what you looked at: which browser, which size.

## What we hold on to

- **Never invent a result.** A drawing may be made up; an out, a run or a count may not. If the record does not say, the page does not say.
- **No request without a click.** The pages load their own files and nothing else. Only `Tonight` asks MLB, and only after the visitor presses it.
- **No MLB data in the repository**, not even as a test fixture. No club logos and no player names on the pages.
- **No framework, no build step.** Files are served as they are written.
- **One drawing rule per page.** It is in that page's README. A change that breaks it needs a better rule, not an exception.
