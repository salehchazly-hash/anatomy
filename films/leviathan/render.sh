#!/bin/bash
# usage: render.sh first last+1 out.mp4 [3D-scale%=75] [samples=5] [sound.wav]   Safe to rerun: finished 3D frames are kept.
set -euo pipefail
a=$1 b=$2 out=$3 sc=${4:-75} sp=${5:-5} snd=${6:-}
python3 scene.py exr $sc $sp $a $b 1 | grep -iE "error|^built" || true
for f in $(seq $a $((b-1))); do n=$(printf %04d $f); [ -f exr/$n.exr ] || { echo "3D frame $n missing: run again"; exit 1; }; done
rm -rf png
UP=1 python3 comp.py exr png $(seq $a 2 $((b-1))) & p1=$!
[ $((b-a)) -gt 1 ] && UP=1 python3 comp.py exr png $(seq $((a+1)) 2 $((b-1)))
wait $p1
python3 - <<'P'
# large pure-black blocks mean a maths fault in the paint pass, not a dark picture
import cv2,glob,sys
bad=[f for f in sorted(glob.glob('png/*.png')) if (cv2.imread(f).max(2)==0).sum()>200]
sys.exit('black blocks in: '+' '.join(bad)) if bad else print('paint check ok')
P
ffmpeg -v error -y -framerate 24 -start_number $a -i png/%04d.png ${snd:+-i "$snd" -c:a aac -b:a 192k -shortest} -c:v libx264 -crf 18 -preset veryfast -pix_fmt yuv420p -movflags +faststart "$out"
echo "wrote $out"
