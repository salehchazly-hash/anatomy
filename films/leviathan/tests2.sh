# render+paint a list of frames of scenes 3-5 at half size, tile them into t2/sheet.jpg
rm -rf e2 t2; FR="$*" python3 ch1b.py e2 50 8 0 1 1 2>&1 | grep -E "rror|Trace|line "
CAM=cam2 python3 comp.py e2 t2 "$@" && python3 - <<'P'
import cv2,glob,numpy as np
fs=sorted(glob.glob('t2/*.png')); ims=[cv2.resize(cv2.imread(f),(640,360),interpolation=cv2.INTER_AREA) for f in fs]
for im,f in zip(ims,fs): cv2.putText(im,f[3:7],(8,22),0,.6,(255,255,255),2)
while len(ims)%3: ims.append(ims[-1]*0)
cv2.imwrite('t2/sheet.jpg',np.vstack([np.hstack(ims[i:i+3]) for i in range(0,len(ims),3)]))
P
