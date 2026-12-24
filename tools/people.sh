#!/bin/sh
# Rebuild every figure in data/people.txt, five Blender processes at a time.  Usage: tools/people.sh LOGDIR
cd "$(dirname "$0")/.." && tr ' ' '\n' < data/people.txt | grep . | awk '{a[NR%10]=a[NR%10] (a[NR%10]?",":"") $1} END{for(i in a) print a[i]}' | xargs -P5 -I{} sh -c 'tools/bl.sh tools/human.py -- {} > "$0/$(echo {} | cut -c1-20).log" 2>&1' "$1"
