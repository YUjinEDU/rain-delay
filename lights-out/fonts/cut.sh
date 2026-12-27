#!/bin/sh
# Cuts the typefaces down to the characters used, here and on the front page. Put the four files named below, from https://github.com/google/fonts/tree/main/ofl (jost, dohyeon,
# ibmplexsanskr), in one folder, then: sh fonts/cut.sh /full/path/to/folder
cd "$(dirname "$0")" || exit 1
from=$1
cut() { file=$1 to=$2; shift 2; uvx --from 'fonttools[woff]' pyftsubset "$from/$file" "$@" --flavor=woff2 --output-file="$to"; }
cut 'Jost[wght].ttf' jost.woff2 --unicodes=U+20-7E,U+B7,U+C0-FF,U+2019,U+201C,U+201D --layout-features+=tnum # with the accents of Águilas and Cañeros
cut DoHyeon-Regular.ttf dohyeon.woff2 --unicodes=U+30-39 --text="$(node --input-type=module -e "import { strings } from '../strings.js'; import { readFileSync } from 'node:fs'; const { name, question, choice } = strings.ko; console.log(name + question + choice(0) + readFileSync('../../index.html', 'utf8').match(/<h[12]>.*/g).join(''))")"
# IBM reserves the name "Plex", which a changed copy may not carry, so only the copyright and licence lines stay.
cut IBMPlexSansKR-Regular.ttf korean-400.woff2 --text-file=../strings.js --text-file=../../index.html --name-IDs=0,13,14
cut IBMPlexSansKR-SemiBold.ttf korean-600.woff2 --text-file=../strings.js --text-file=../../index.html --name-IDs=0,13,14
