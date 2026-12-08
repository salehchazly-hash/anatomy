# usage: python3 assemble.py <shotlist> <vo_start> <vo_end> <sfx.wav> <out.mp4>
import sys, subprocess
lst, a, b, sfx, out = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4], sys.argv[5]
VO = '/root/.claude/uploads/c8580830-a6f9-5185-81d0-cbbdafe64d64/3187f831-The_Last_Lighthouse_FULL_Black_Video.mp4'
shots = [l.split() for l in open(lst) if l.strip()]
args = ['ffmpeg', '-v', 'error', '-y']
for s in shots: args += ['-i', f'seg/{s[0]}.mp4']
import os; SCORE, SUBS = os.environ.get('SCORE'), os.environ.get('SUBS')  # optional library score and burned-in captions
args += ['-ss', str(a), '-t', str(b - a), '-i', VO, '-i', sfx] + (['-i', SCORE] if SCORE else [])
def luma(p):  # mean brightness 0-255, sampled once a second
    import numpy as np
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-vf', 'fps=1,scale=64:36', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True).stdout
    return float(np.frombuffer(r, np.uint8).mean()) if r else 255.0
f = []
for i, s in enumerate(shots):  # dark shots get a midtone lift so they read on a phone; black stays black
    g = min(1.6, max(1.0, (38 / max(luma(f'seg/{s[0]}.mp4'), 1)) ** 0.5)); k = (g - 1) / 0.6; f.append(f"[{i}:v]curves=all='0/0 0.06/{0.06 + 0.01 * k:.3f} 0.2/{0.2 + 0.16 * k:.3f} 0.5/{0.5 + 0.2 * k:.3f} 1/1'[g{i}]")  # a curve, not gamma: gamma turned blacks to grey haze; print(s[0], round(g, 2), end='; ')
prev = '[g0]'
for i, s in enumerate(shots[1:], 1):  # 0.5s crossfades, each centred on the cut
    off = float(s[2]) - 0.25 - a; lab = f'[v{i}]'
    f.append(f'{prev}[g{i}]xfade=transition=fade:duration=0.5:offset={off:.3f}{lab}'); prev = lab
nv = len(shots)
f.append(f'[{nv}:a]aresample=48000,pan=stereo|c0=c0|c1=c0,volume=1.0,asplit[vo][key]')
f.append(f'[{nv+1}:a]volume=0.32[bed]')
f.append('[bed][key]sidechaincompress=threshold=0.04:ratio=4:attack=20:release=400[duck]')
if SUBS: f.append(f'{prev}ass={SUBS}:fontsdir=fonts[vsub]'); prev = '[vsub]'
f.append(('[vo][duck]' + (f'[{nv+2}:a]amix=inputs=3' if SCORE else 'amix=inputs=2')) + ':normalize=0,loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000[a]')
args += ['-filter_complex', ';'.join(f), '-map', prev, '-map', '[a]', '-c:v', 'libx264', '-b:v', '16M', '-maxrate', '20M', '-bufsize', '32M', '-tune', 'grain', '-preset', 'medium', '-r', '24', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-t', str(b - a), out]
subprocess.run(args, check=True)
