#!/bin/bash
# renders shots from a list in parallel lanes; each shot padded 0.25s for crossfades (none at film start/end)
LIST=$1; LANES=${2:-2}; END=$(tail -1 $LIST | awk '{print $4}')
mkdir -p seg
i=0
while read id shot s e; do
  a=$(python3 -c "print(max(0,$s-0.25))"); b=$(python3 -c "print(min($END,$e+0.25))")
  ( node render.js "$shot" video $a $b seg/$id.mp4 24 2>&1 | grep -v "GPU stall" | tail -1 > seg/$id.log ) &
  i=$((i+1)); if (( i % LANES == 0 )); then wait; fi
done < $LIST
wait
