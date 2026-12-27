# The World Series of 1912, all eight games

The information used here was obtained free of charge from and is copyrighted by Retrosheet. Interested parties may contact Retrosheet at
"www.retrosheet.org".

- `1912WS.EVE`: every play, unchanged, from <https://github.com/chadwickbureau/retrosheet> (`seasons/1912/1912WS.EVE`).
- `scores.csv`: the final scores to expect. They do not come from the plays. They are five columns of `gameinfo.csv` in
  <https://www.retrosheet.org/downloads/postseason.zip>, cut out with

      unzip -p postseason.zip gameinfo.csv | grep -E '^(gid|[A-Z0-9]{3}1912)' | cut -d, -f1-3,34,35
