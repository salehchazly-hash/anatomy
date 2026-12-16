#!/usr/bin/env python3
"""The Leviathan build. Shots and narration come from script.txt; times follow the narration.
  film.py voice            narrate every line that has words (Kokoro stand-in voice), cached in vo/
  film.py time             shot times from the narration lengths -> chN/list.txt, narration.wav, transcript.json (measured words)
  film.py render chN [lanes] [ids...]   render shots into chN/seg/ (skips finished ones)
  film.py stills chN [frac] [ids...]   one still per shot, tiled into labelled sheets in chN/stills/
  film.py mix chN          sound bed + crossfades + mix -> chN/chN.mp4 (clean master, no captions)
"""
import sys, os, re, json, subprocess, pathlib, hashlib
import numpy as np, soundfile as sf
HERE = pathlib.Path(__file__).parent; os.chdir(HERE)
TOOLS = pathlib.Path('/root/.claude/plugins/synced/b095c1b7-6a5b-447f-92e6-728df9a68d64_9a51ebc2-e74c-418f-8d93-e5d437821e3e/film-tools/skills/film-tools/scripts')
VOICE, SPEED, LEAD, TAIL, GAP, SR = 'am_michael', 1.05, 0.45, 0.6, 0.28, 48000
CH = lambda sid: 1 if int(re.match(r'\d+', sid)[0]) <= 5 else 2 if int(re.match(r'\d+', sid)[0]) <= 9 else 3 if int(re.match(r'\d+', sid)[0]) <= 12 else 4

def shots():
    out = []
    for l in open('script.txt'):
        if l.strip() and not l.startswith('#'):
            i, tags, mn, see, say = [p.strip() for p in l.split('|')]
            out.append(dict(id=i, tags=tags.split(), min=float(mn), see=see, say=say, ch=CH(i)))
    return out

def voice():
    sys.path.insert(0, str(TOOLS)); import voice as V
    k = V.model(); os.makedirs('vo', exist_ok=True)
    for s in shots():
        if not s['say']: continue
        key = hashlib.md5(f"{s['say']}{VOICE}{SPEED}".encode()).hexdigest()[:8]; f = f"vo/{s['id']}.json"
        if os.path.exists(f) and json.load(open(f))['key'] == key: continue
        t, audio, segs = 0.0, [], []
        for sent in re.split(r'(?<=[.!?])\s+', s['say']):
            x, rate = k.create(sent, voice=VOICE, speed=SPEED, lang='en-us'); nz = np.flatnonzero(np.abs(x) > 0.01); x = x[max(0, nz[0] - 600):nz[-1] + 2400]  # trim the silence Kokoro pads with
            segs.append(dict(start=t, end=t + len(x) / rate, text=sent)); audio += [x, np.zeros(int(GAP * rate), x.dtype)]; t += len(x) / rate + GAP
        a = np.concatenate(audio[:-1]); sf.write(f"vo/{s['id']}.wav", a, rate); json.dump(dict(key=key, dur=len(a) / rate, segs=segs), open(f, 'w')); print(s['id'], round(len(a) / rate, 2))

def timing():
    S = shots(); film = []
    for ch in (1, 2, 3, 4):
        t, rows, segs = 0.0, [], []; os.makedirs(f'ch{ch}', exist_ok=True); L = [s for s in S if s['ch'] == ch]
        for s in L:
            v = json.load(open(f"vo/{s['id']}.json")) if s['say'] else None
            s['dur'] = round(max(s['min'], (v['dur'] + LEAD + TAIL) if v else 0) * 24) / 24; s['t0'] = t; s['vo'] = v; t += s['dur']
        nar = np.zeros(int(t * SR) + SR)
        for s in L:
            rows.append(f"{s['id']} ch{ch}&sub={s['id']}&t0={s['t0']:.4f}&d={s['dur']:.4f} {s['t0']:.4f} {s['t0'] + s['dur']:.4f}")
            film.append(dict(id=s['id'], ch=ch, t0=s['t0'], dur=s['dur'], tags=s['tags']))
            if s['vo']:
                x, r = sf.read(f"vo/{s['id']}.wav"); x = np.interp(np.arange(int(len(x) * SR / r)) * r / SR, np.arange(len(x)), x); i = int((s['t0'] + LEAD) * SR); nar[i:i + len(x)] += x
                for g in s['vo']['segs']:
                    a, b, ws = s['t0'] + LEAD + g['start'], s['t0'] + LEAD + g['end'], g['text'].split(); segs.append(dict(start=a, end=b, text=g['text'], w=[[a + (b - a) * j / len(ws), a + (b - a) * (j + 1) / len(ws), w] for j, w in enumerate(ws)]))
        open(f'ch{ch}/list.txt', 'w').write('\n'.join(rows) + '\n'); sf.write(f'ch{ch}/narration.wav', nar[:int(t * SR)], SR); json.dump(segs, open(f'ch{ch}/transcript.json', 'w'))
        subprocess.run([sys.executable, str(TOOLS / 'align.py'), f'ch{ch}/narration.wav', f'ch{ch}/transcript.json', f'ch{ch}/transcript.json'], check=True)
        print(f'ch{ch}: {len(L)} shots, {t:.1f} s')
    json.dump(film, open('timing.json', 'w'), indent=0)

def render(ch, lanes='3', *ids):
    rows = [l.split() for l in open(f'{ch}/list.txt')]; end = float(rows[-1][3]); os.makedirs(f'{ch}/seg', exist_ok=True); procs = []
    todo = [r for r in rows if (not ids or r[0] in ids) and (ids or not os.path.exists(f'{ch}/seg/{r[0]}.ok'))]
    def start(r):
        a, b = max(0, float(r[2]) - 0.25), min(end, float(r[3]) + 0.25); f = f'{ch}/seg/{r[0]}'
        if os.path.exists(f + '.ok'): os.remove(f + '.ok')
        return r, subprocess.Popen(['node', 'render.js', r[1], 'video', str(a), str(b), f + '.mp4', '24'], stderr=open(f + '.log', 'w'))
    while todo or procs:
        while todo and len(procs) < int(lanes): procs.append(start(todo.pop(0)))
        r, p = procs.pop(0)
        if p.poll() is None: procs.append((r, p)); import time; time.sleep(1); continue
        f = f'{ch}/seg/{r[0]}'; log = open(f + '.log').read(); bad = p.returncode or 'pageerror' in log or 'rror:' in log
        print(r[0], 'FAILED ' + log[-300:] if bad else 'ok', flush=True)
        if not bad: open(f + '.ok', 'w').close()

def stills(ch, frac='0.5', *ids):
    # one still per shot at frac of its length -> chN/stills/sheet-<frac>-N.jpg (12 to a sheet, labelled)
    from concurrent.futures import ThreadPoolExecutor
    rows = [r for r in (l.split() for l in open(f'{ch}/list.txt')) if not ids or r[0] in ids]; os.makedirs(f'{ch}/stills', exist_ok=True)
    def one(r):
        t = float(r[2]) + (float(r[3]) - float(r[2])) * float(frac); f = f'{ch}/stills/{r[0]}-{frac}.png'
        p = subprocess.run(['node', 'render.js', r[1], 'still', str(t), f], capture_output=True, text=True); e = [l for l in p.stderr.splitlines() if 'GPU stall' not in l and 'frame ms' not in l]
        if e or p.returncode: print(r[0], 'ERROR', ' | '.join(e)[:500], flush=True)
        return f
    fs = list(ThreadPoolExecutor(3).map(one, rows))
    for n in range(0, len(fs), 12):
        part = [(f, r[0]) for f, r in zip(fs[n:n + 12], rows[n:n + 12]) if os.path.exists(f)]; args = ['ffmpeg', '-v', 'error', '-y']
        for f, _ in part: args += ['-i', f]
        fc = ';'.join(f"[{i}:v]scale=640:360,drawtext=text='{i_}':x=10:y=8:fontsize=28:fontcolor=white:box=1:boxcolor=black@0.6[s{i}]" for i, (_, i_) in enumerate(part))
        fc += ';' + ''.join(f'[s{i}]' for i in range(len(part))) + f"xstack=inputs={len(part)}:layout=" + '|'.join(f'{(i % 4) * 640}_{(i // 4) * 360}' for i in range(len(part))) + ':fill=black' if len(part) > 1 else fc.replace('[s0]', '')
        out = f'{ch}/stills/sheet-{frac}-{n // 12 + 1}.jpg'; subprocess.run(args + ['-filter_complex', fc, '-frames:v', '1', '-q:v', '3', out], check=True); print(out)

def luma(p):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-vf', 'fps=1,scale=64:36', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True).stdout
    return float(np.frombuffer(r, np.uint8).mean()) if r else 255.0

def mix(ch):
    rows = [l.split() for l in open(f'{ch}/list.txt')]; end = float(rows[-1][3])
    subprocess.run([sys.executable, 'sound.py', ch, f'{ch}/bed.wav'], check=True)
    args, f = ['ffmpeg', '-v', 'error', '-y'], []
    for r in rows: args += ['-i', f'{ch}/seg/{r[0]}.mp4']
    args += ['-i', f'{ch}/narration.wav', '-i', f'{ch}/bed.wav']
    for i, r in enumerate(rows):  # dark shots get a midtone lift so they read on a phone; black stays black
        g = min(1.6, max(1.0, (38 / max(luma(f'{ch}/seg/{r[0]}.mp4'), 1)) ** 0.5)); k = (g - 1) / 0.6
        f.append(f"[{i}:v]curves=all='0/0 0.06/{0.06 + 0.01 * k:.3f} 0.2/{0.2 + 0.16 * k:.3f} 0.5/{0.5 + 0.2 * k:.3f} 1/1'[g{i}]")
    prev = '[g0]'
    for i, r in enumerate(rows[1:], 1):  # 0.5 s crossfades centred on each cut
        f.append(f'{prev}[g{i}]xfade=transition=fade:duration=0.5:offset={float(r[2]) - 0.25:.3f}[v{i}]'); prev = f'[v{i}]'
    n = len(rows)
    f += [f'[{n}:a]aresample=48000,pan=stereo|c0=c0|c1=c0,asplit[vo][key]', f'[{n + 1}:a]volume=0.5[bed]', '[bed][key]sidechaincompress=threshold=0.04:ratio=4:attack=20:release=400[duck]',
          '[vo][duck]amix=inputs=2:normalize=0,loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000[a]']
    args += ['-filter_complex', ';'.join(f), '-map', prev, '-map', '[a]', '-c:v', 'libx264', '-b:v', '12M', '-maxrate', '16M', '-bufsize', '24M', '-preset', 'medium', '-r', '24', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-t', str(end), f'{ch}/{ch}.mp4']
    subprocess.run(args, check=True); print(f'{ch}/{ch}.mp4')

if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    {'voice': voice, 'time': timing, 'render': render, 'mix': mix, 'stills': stills}.get(cmd, lambda *a: sys.exit(__doc__))(*sys.argv[2:])
