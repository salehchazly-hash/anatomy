#!/bin/bash
# scenes 1-2: 3D at 66%, paint at full size, black-block check, picture-only mp4. Safe to rerun: finished frames are kept.
set -euo pipefail
a=${1:-0}; b=${2:-1200}
python3 shore.py exr 66 8 $a $b 1 2>&1 | grep -E "^[0-9]+ |rror|^built" > render.log || true
for f in $(seq $a $((b-1))); do n=$(printf %04d $f); [ -f exr/$n.exr ] || { echo "3D frame $n missing: run again"; exit 1; }; done
for k in 0 1 2 3; do UP=1 python3 comp.py exr png $(seq $((a+k)) 4 $((b-1))) & done; wait
python3 - <<'P'
import cv2,glob,sys
bad=[f for f in sorted(glob.glob('png/*.png')) if (cv2.imread(f).max(2)==0).sum()>200]
print('black blocks in: '+' '.join(bad) if bad else 'paint check ok')
P
ffmpeg -v error -y -framerate 24 -start_number $a -i png/%04d.png -c:v libx264 -crf 17 -preset medium -pix_fmt yuv420p -movflags +faststart picture.mp4
echo "wrote picture.mp4"
