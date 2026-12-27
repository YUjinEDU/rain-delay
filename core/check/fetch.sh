#!/bin/sh
# Fetch the raw files the whole-file tests read. One at a time, with a pause. Nothing from /gamelogs/ or /boxesetc/ (robots.txt).
set -e
cd "$(dirname "$0")/../.." && mkdir -p data/raw/csv data/raw/ws && cd data/raw
# A download that breaks off leaves only a .part, which the next run writes over.
get() { [ -s "$1" ] || { curl -fsS -o "$1.part" "$2"; mv "$1.part" "$1"; sleep 3; }; }
for y in 1981 1988 1998 1999 2010 2012; do
  get "${y}eve.zip" "https://www.retrosheet.org/events/${y}eve.zip"
  get "csv/${y}csvs.zip" "https://www.retrosheet.org/downloads/${y}/${y}csvs.zip"
done
get csv/postseason.zip https://www.retrosheet.org/downloads/postseason.zip
for y in 1910 1911 1912 1913 1914 1915 1916 1917 1918 1919 1920; do
  get "ws/${y}WS.EVE" "https://raw.githubusercontent.com/chadwickbureau/retrosheet/master/seasons/${y}/${y}WS.EVE"
done
