#!/bin/sh
# Build and photograph the hero figures in parallel:  tools/hero.sh OUTDIR name...
o=$1; shift; mkdir -p "$o"; cd "$(dirname "$0")/.."
for n in "$@"; do (tools/bl.sh tools/hero.py -- $n > "$o/$n.log" 2>&1; ! grep -q "^Traceback" "$o/$n.log" && tools/bl.sh tools/hero_shot.py -- $n "$o" >> "$o/$n.log" 2>&1) & done; wait
for n in "$@"; do grep -hE "^CHECK|^HERO|sole|balance|Error|line [0-9]+, in" "$o/$n.log" | cut -c1-200; for a in "front side back q" "face face2 chest feet handR handL"; do set -- $a; f=""; for k in $a; do f="$f $o/${n}_$k.jpg"; done; magick $f -resize x620 +append "$o/${n}_$1_row.jpg"; done; magick "$o/${n}_front_row.jpg" "$o/${n}_face_row.jpg" -resize 1900x -append "$o/sheet_$n.jpg"; done
