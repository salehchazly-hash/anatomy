#!/bin/bash
# Render one format in 4 background chunks and time it: ./render3d.sh 16x9|9x16
cd "$(dirname "$0")"; F=$1; rm -rf out/frames3d/$F; mkdir -p out/frames3d/$F out/logs
t0=$(date +%s.%N); pids=()
for r in "1 38" "39 76" "77 113" "114 150"; do set -- $r
  blender -b --factory-startup --python scene3d.py -s $1 -e $2 -a -- --fmt $F > out/logs/$F-$1.log 2>&1 & pids+=($!)
done
wait "${pids[@]}"; t1=$(date +%s.%N)
n=$(ls out/frames3d/$F/*.png | wc -l)
python3 -c "w=$t1-$t0; print(f'$F: {$n} frames in {w:.1f} s wall = {w/$n:.3f} s/frame')"
