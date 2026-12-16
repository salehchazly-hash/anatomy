#!/usr/bin/env python3
"""Natural sound bed for one chapter, from timing.json. No music: shaped noise only.
  sound.py chN out.wav
The hook is the engine: a slow double thump under every shot aboard, loudest on the engine deck, gone when the ship stops (shot 15d)."""
import sys, json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
SR = 48000; ch, out = sys.argv[1], sys.argv[2]; rng = np.random.default_rng(int(ch[2:]))
shots = [s for s in json.load(open('timing.json')) if f"ch{s['ch']}" == ch]; end = shots[-1]['t0'] + shots[-1]['dur']; n = int(end * SR); t = np.arange(n) / SR
filt = lambda x, kind, f: sosfilt(butter(2, f, kind, fs=SR, output='sos'), x)
noise = lambda: rng.standard_normal(n)
def env(val):  # per-sample gain from a value per shot, eased 0.4 s across each cut
    g = np.zeros(n)
    for s in shots: g[int(s['t0'] * SR):int((s['t0'] + s['dur']) * SR)] = val(s)
    k = int(0.4 * SR); c = np.cumsum(np.pad(g, (k, k), mode='edge')); return (c[k:] - c[:-k])[k // 2:k // 2 + n] / k  # moving average
bed = lambda s: next(x for x in s['tags'] if x != 'warm')
lvl = lambda table: env(lambda s: table.get(bed(s), 0))
def thumps(times, gain=1.0, band=(50, 400), length=0.35, decay=7):
    o = np.zeros(n); L = int(length * SR); e = np.exp(-np.linspace(0, decay, L))
    for tt in times:
        i = int(tt * SR)
        if 0 <= i < n - L: o[i:i + L] += filt(rng.standard_normal(L), 'bandpass', list(band)) * e * gain
    return o
at = lambda sid, frac: next((s['t0'] + s['dur'] * frac for s in shots if s['id'] == sid), -1)

# engine: beat rate is 1.7 a second, and falls to nothing across the first 70% of 15d
rate = np.full(n, 1.7); gone = np.ones(n)
for s in shots:
    if s['id'] == '15d': a, b = int(s['t0'] * SR), int((s['t0'] + s['dur'] * 0.7) * SR); rate[a:b] = np.linspace(1.7, 0.15, b - a); rate[b:] = 0; gone[a:b] = np.linspace(1, 0, b - a) ** 0.6; gone[b:] = 0
ph = np.cumsum(rate) / SR; beat = np.exp(-((ph % 1) / 0.09) ** 2) + 0.6 * np.exp(-(((ph - 0.28) % 1) / 0.08) ** 2)
thrum = (filt(noise(), 'bandpass', [32, 95]) * 3.2 * (0.25 + beat) + filt(noise(), 'bandpass', [60, 260]) * 0.5) * lvl(dict(ship=0.55, engine=1.0, top=0.3, shore=0.1)) * gone
swell = 0.35 + 0.65 * np.clip(np.sin(2 * np.pi * t / 6.5), 0, 1) ** 2
sea = (filt(noise(), 'lowpass', 350) * 1.6 * swell + filt(noise(), 'bandpass', [400, 3000]) * 0.9 * np.clip(np.sin(2 * np.pi * t / 6.5 - 0.4), 0, 1) ** 6) * lvl(dict(shore=0.8, still=0.6, top=0.14, ruin=0.25, nest=0.06))
wind = (filt(noise(), 'lowpass', 500) * 0.6 + sum(filt(noise(), 'bandpass', [f * 0.93, f * 1.07]) for f in (240, 380)) * 1.6) * (0.55 + 0.45 * np.sin(t * 0.9) * np.sin(t * 0.37 + 1)) * lvl(dict(shore=0.45, ruin=0.4, still=0.25, nest=0.12))
air = filt(noise(), 'bandpass', [200, 1800]) * 0.25 * lvl(dict(ship=0.5, nest=0.7, engine=0.4, top=0.3, still=0.4)) + filt(noise(), 'bandpass', [1500, 6000]) * 0.5 * lvl(dict(engine=0.35))
drips = thumps(np.cumsum(rng.uniform(0.5, 2.4, int(end))), 0.9, (900, 2600), 0.08, 9) * lvl(dict(ship=0.7, nest=1.0))
SWARM = {'4b': 0.9, '4d': 0.8, '4e': 0.9, '5e': 0.6, '5f': 0.8, '10h': 0.8, '15g': 0.45, '16b': 0.9, '16c': 0.8, '16d': 0.5, '16i': 0.25}
ticks = (rng.random(n) < 0.012) * rng.standard_normal(n); skitter = filt(ticks, 'bandpass', [2200, 6500]) * 5 * (0.6 + 0.4 * np.sin(t * 11)) * env(lambda s: SWARM.get(s['id'], 0))
steps = thumps(np.arange(0, end, 0.19), 0.5, (90, 600), 0.09, 9) * env(lambda s: 1.0 if s['id'] in ('1b', '4a', '4d', '2b') else 0)
hits = sum(thumps([at(i, f)], g, b, l, 5) for i, f, g, b, l in [('1a', 0.33, 5, (35, 300), 0.9), ('4c', 0.33, 4, (50, 500), 0.5), ('4g', 0.25, 6, (30, 400), 1.2), ('5f', 0.72, 5, (35, 300), 0.8), ('9d', 0.2, 2.5, (80, 900), 0.4),
                                                               ('11b', 0.15, 3, (120, 1500), 0.25), ('12k', 0.75, 3, (120, 1500), 0.25), ('13f', 0.85, 2, (600, 3000), 0.12), ('15b', 0.7, 4, (300, 3500), 0.3), ('15c', 0.6, 5, (40, 500), 1.0)])
x = thrum + sea + wind + air + drips + skitter + steps + hits
x = x / (np.abs(x).max() + 1e-9) * 0.5; e = np.minimum(1, np.minimum(t, end - t) / 0.3); x *= e
sf.write(out, np.stack([x, x], 1), SR, subtype='PCM_16'); print(out, round(end, 1), 's')
