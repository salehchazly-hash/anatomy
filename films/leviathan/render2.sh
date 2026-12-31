#!/bin/bash
# scenes 3-5 (124 s). Waits for the scenes 1-2 render, then 3D at 66%, paint, check, picture2.mp4. Safe to rerun.
set -uo pipefail
while pgrep -f "render_all.sh|shore.py exr" >/dev/null; do sleep 30; done
b=${1:-2976}
python3 ch1b.py exr2 66 8 0 $b 1 2>&1 | grep -E "^[0-9]+ |rror|^built" > render2.log
for k in 0 1 2 3; do CAM=cam2 UP=1 python3 comp.py exr2 png2 $(seq $k 4 $((b-1))) & done; wait
python3 - <<'P'
import cv2,glob
bad=[f for f in sorted(glob.glob('png2/*.png')) if 200<(cv2.imread(f).max(2)==0).sum()<1920*1080*.5]
print('black blocks in: '+' '.join(bad) if bad else 'paint check ok')
P
ffmpeg -v error -y -framerate 24 -i png2/%04d.png -c:v libx264 -crf 17 -preset medium -pix_fmt yuv420p -movflags +faststart picture2.mp4 && echo "wrote picture2.mp4" > render2.done
