#!/usr/bin/env python3
"""House captions for the joined film, warm style on lamp-lit shots, cool on the rest.
  caps.py film.transcript.json out.ass [--vertical]"""
import sys, json, subprocess, glob, re
tr, out, extra = sys.argv[1], sys.argv[2], sys.argv[3:]
tool = glob.glob('/root/.claude/plugins/synced/*/film-tools*/skills/film-tools/scripts/captions.py')[0]
for flag in ([], ['--warm']): subprocess.run([sys.executable, tool, tr, out + ('.warm' if flag else '.cold'), *flag, *extra], check=True)
start = {}; t = 0.0  # chapter starts in film time, from each chapter's list
for c in (1, 2, 3, 4): start[c] = t; t += float(open(f'ch{c}/list.txt').read().split()[-1])
warm = [(start[s['ch']] + s['t0'], start[s['ch']] + s['t0'] + s['dur']) for s in json.load(open('timing.json')) if 'warm' in s['tags']]
sec = lambda l: (lambda h, m, s: int(h) * 3600 + int(m) * 60 + float(s))(*l.split(',')[1].split(':'))
cold, hot = open(out + '.cold').read().splitlines(), open(out + '.warm').read().splitlines()
assert len(cold) == len(hot)
lines = [h if c.startswith('Dialogue') and any(a <= sec(c) < b for a, b in warm) else c for c, h in zip(cold, hot)]
open(out, 'w').write('\n'.join(lines) + '\n'); print(out, sum(l.startswith('Dialogue: 0') and ',Warm,' in l for l in lines), 'warm lines of', sum(l.startswith('Dialogue') for l in lines))
