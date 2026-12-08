# usage: python3 fastcut.py in_master.mp4 out_1080.mp4 out_720.mp4
# Fast cut: narration pauses squeezed (picture fast-forwards up to 4x through them), then everything 1.3x.
import json, sys, subprocess, wave, numpy as np
src, o1080, o720 = sys.argv[1:4]
SPEED, GAP, MINP, FPS, D, SR = 1.3, 0.4, 0.3, 24, 754.25, 48000
w = [x for s in json.load(open('transcript.json')) for x in s['w']]
runs = []
for s, e, _ in w:
    if runs and s - runs[-1][1] <= GAP: runs[-1][1] = e
    else: runs.append([s, e])
pieces, t = [], 0.0  # (src_a, src_b, out_len) before the global speed-up
for a, b in runs:
    a, b = max(t, a - 0.05), min(D, b + 0.05)
    if a > t: pieces.append((t, a, max(MINP, (a - t) / 4) if a - t > MINP else a - t))
    pieces.append((a, b, b - a)); t = b
if t < D: pieces.append((t, D, max(1.0, (D - t) / 2)))  # keep the closing fade readable
A = np.array([p[0] for p in pieces]); B = np.array([p[1] for p in pieces]); L = np.array([p[2] for p in pieces]); O = np.concatenate([[0], np.cumsum(L)])
assert np.allclose(A[1:], B[:-1]) and (L > 0).all() and (L <= B - A + 1e-9).all()
total = O[-1] / SPEED; n = int(total * FPS); print('pieces', len(pieces), 'out seconds', round(total, 1), flush=True)
tau = np.arange(n) / FPS * SPEED; i = np.clip(np.searchsorted(O, tau, 'right') - 1, 0, len(L) - 1)
sf = np.minimum(np.round((A[i] + (tau - O[i]) / L[i] * (B[i] - A[i])) * FPS).astype(int), int(D * FPS) - 1)
assert (np.diff(sf) >= 0).all()
# audio: speech pieces whole; squeezed pieces keep their head and tail, 10 ms crossfade at every join
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-vn', '-ac', '2', '-ar', str(SR), 'fc_in.wav'], check=True)
wv = wave.open('fc_in.wav'); x = np.frombuffer(wv.readframes(wv.getnframes()), np.int16).reshape(-1, 2).astype(np.float32)
X = 480; fade = np.linspace(0, 1, X, dtype=np.float32)[:, None]; out = np.zeros((int(O[-1] * SR) + SR, 2), np.float32); pos = 0
def put(a, k):  # append x[a:a+k]; its lead-in x[a-X:a] crossfades over the previous X samples, so no time is lost
    global pos
    if pos >= X and X <= a <= len(x): out[pos - X:pos] = out[pos - X:pos] * (1 - fade) + x[a - X:a] * fade
    c = x[a:a + k]; out[pos:pos + len(c)] = c; pos += k  # past the end of the source audio stays silent
for a, b, l in pieces:
    if l >= b - a - 1e-9: put(int(a * SR), int((b - a) * SR))
    else: h = int(l * SR / 2); put(int(a * SR), h); put(int(b * SR) - h, h)
wo = wave.open('fc_cut.wav', 'w'); wo.setnchannels(2); wo.setsampwidth(2); wo.setframerate(SR); wo.writeframes(np.clip(out[:pos + SR // 2], -32768, 32767).astype(np.int16).tobytes()); wo.close(); assert abs(pos / SR - O[-1]) < 0.05, (pos / SR, O[-1])
dec = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', src, '-f', 'rawvideo', '-pix_fmt', 'yuv420p', '-'], stdout=subprocess.PIPE)
enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'yuv420p', '-s', '1920x1080', '-r', str(FPS), '-i', '-', '-i', 'fc_cut.wav',
    '-map', '0:v', '-map', '1:a', '-af', f'atempo={SPEED}', '-c:v', 'libx265', '-b:v', '3900k', '-maxrate', '5M', '-bufsize', '10M', '-x265-params', 'tune=grain:log-level=error', '-tag:v', 'hvc1', '-c:a', 'aac', '-b:a', '192k', '-shortest', o1080,
    '-map', '0:v', '-map', '1:a', '-af', f'atempo={SPEED}', '-vf', 'scale=1280:720', '-c:v', 'libx264', '-b:v', '2000k', '-maxrate', '2600k', '-bufsize', '5M', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', o720], stdin=subprocess.PIPE)
FS = 1920 * 1080 * 3 // 2; cur = -1; buf = None
for f in sf:
    while cur < f: buf = dec.stdout.read(FS); cur += 1
    enc.stdin.write(buf)
enc.stdin.close(); enc.wait(); dec.kill(); print('done', o1080, flush=True)
