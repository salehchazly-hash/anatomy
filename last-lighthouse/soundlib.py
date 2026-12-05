# Cinematic horror/thriller ambience library. Everything is shaped noise: no oscillators, instruments, notes or samples.
# usage: python3 soundlib.py OUTDIR      (48 kHz, 24-bit stereo WAV; loops are exactly periodic)
import numpy as np, sys, os, wave
SR = 48000; OUT = sys.argv[1]; LOOP = 32.0
rng = np.random.default_rng(2026)

def shaped(n, shape):  # noise with a drawn spectrum; periodic over n samples, so it loops with no seam
    f = np.fft.rfftfreq(n, 1 / SR); mag = shape(np.maximum(f, 1.0)); mag[0] = 0
    x = np.fft.irfft(mag * np.exp(2j * np.pi * rng.random(len(f))), n); return x / (np.sqrt((x ** 2).mean()) + 1e-12)
band = lambda lo, hi, p=4: (lambda f: 1 / (1 + (lo / f) ** p) / (1 + (f / hi) ** p))
res = lambda f0, w=0.02: (lambda f: np.exp(-0.5 * (np.log2(f / f0) / w) ** 2))   # narrow band: a resonance, not a note
brown = lambda lo, hi: (lambda f: band(lo, hi)(f) / f)
TOP = band(18, 6000, 6)                                                          # nothing harsh above ~6 kHz
def st(n, shape, width=0.6):  # stereo pair: lows stay mono, width lives above 150 Hz
    sh = lambda f: shape(f) * TOP(f); m = shaped(n, sh); s = shaped(n, lambda f: sh(f) * band(150, 20000)(f)) * width
    return np.stack([m + s, m - s], 1)
def T(n): return np.arange(n) / SR
def lfo(n, cyc, ph=0.0, lo=0.0, hi=1.0): return (lo + (hi - lo) * (0.5 + 0.5 * np.sin(2 * np.pi * cyc * T(n) / (n / SR) + ph)))[:, None]
def pulses(n, count, sigma, double=0.0):  # soft periodic throbs (wrapped, so they loop)
    t = T(n); d = n / SR; e = np.zeros(n)
    for k in range(count):
        for off, g in ((0, 1.0), (double, 0.6 if double else 0)):
            x = (t - (k + 0.5) * d / count - off + d / 2) % d - d / 2; e += g * np.exp(-0.5 * (x / sigma) ** 2)
    return e[:, None]
def save(name, x, peak_db):
    x = x / np.abs(x).max() * 10 ** (peak_db / 20); os.makedirs(os.path.dirname(f'{OUT}/{name}'), exist_ok=True)
    b = (x * 8388607).astype('<i4').reshape(-1); raw = b.astype('<i4').tobytes(); a = np.frombuffer(raw, np.uint8).reshape(-1, 4)[:, :3].tobytes()
    w = wave.open(f'{OUT}/{name}', 'wb'); w.setnchannels(2); w.setsampwidth(3); w.setframerate(SR); w.writeframes(a); w.close()
def fade(x, a, r):  # one-shots: shaped in/out so nothing clicks
    n = len(x); e = np.ones(n); na, nr = int(a * SR), int(r * SR); e[:na] = np.sin(np.linspace(0, np.pi / 2, na)) ** 2; e[n - nr:] *= np.cos(np.linspace(0, np.pi / 2, nr)) ** 2; return x * e[:, None]

N = int(LOOP * SR); LV = ('subtle', 'medium', 'intense'); PK = (-14, -10, -7)
for k, lv in enumerate(LV):
    # 1 Mystery: dark bed, a far resonance that drifts in and out, a little air
    x = st(N, brown(35, 500)) * lfo(N, 2, 0, 0.7, 1) + st(N, res(196, 0.012), 0.9) * lfo(N, 3, 1, 0, 0.5 + 0.2 * k) + st(N, band(1500, 4000), 1.0) * lfo(N, 5, 2, 0.02, 0.07 + 0.03 * k)
    if k: x += st(N, res(277, 0.01), 0.9) * lfo(N, 2, 4, 0, 0.3 * k)
    save(f'01_Mystery/Mystery_{lv}_loop.wav', x, PK[k])
    # 2 Sadness: warm hollow mid, two near-identical resonances that waver against each other, slow breathing
    x = st(N, band(120, 700, 3), 0.5) * lfo(N, 3, 0, 0.35, 0.8) * 0.6 + st(N, res(220, 0.008), 0.7) * lfo(N, 2, 1, 0.2, 0.8) + st(N, res(223, 0.008), 0.7) * lfo(N, 3, 3, 0.1, 0.7)
    x += st(N, brown(40, 200)) * 0.5 + (st(N, res(330, 0.01), 1.0) * lfo(N, 1, 2, 0, 0.35 * k) if k else 0)
    save(f'02_Sadness/Sadness_{lv}_loop.wav', x, PK[k])
    # 3 Suspense: held breath with slow low throbs; throbs get closer and tighter with intensity
    x = st(N, brown(30, 300)) * 0.8 + st(N, band(400, 2500), 0.9) * lfo(N, 4, 0, 0.05, 0.16 + 0.06 * k) + st(N, band(35, 110), 0) * pulses(N, (8, 8, 16)[k], (0.45, 0.32, 0.22)[k]) * (0.9 + 0.5 * k)
    x += st(N, res(415, 0.006), 1.0) * lfo(N, 1, 1, 0.1, 0.25 + 0.15 * k)
    save(f'03_Suspense/Suspense_{lv}_loop.wav', x, PK[k])
    # 4 Psychological horror: close, clashing resonances that beat unevenly; movement on unrelated cycles so it never settles
    x = st(N, brown(30, 250)) * 0.7
    for f0, c, ph in ((233, 5, 0), (247, 7, 2), (466, 11, 4), (349, 3, 1), (370, 13, 5))[:3 + k]: x += st(N, res(f0, 0.006), 1.0) * lfo(N, c, ph, 0, 0.5)
    x += st(N, band(900, 3200), 1.0) * lfo(N, 7, 3, 0, 0.1 + 0.05 * k) * lfo(N, 2, 0, 0.3, 1)
    save(f'04_Psychological_Horror/PsychHorror_{lv}_loop.wav', x, PK[k])
    # 5 Deep dread: sub rumble with a slow heave
    x = st(N, band(24, 70, 6), 0) * lfo(N, 3 + k, 0, 0.5, 1) * 1.4 + st(N, brown(60, 220)) * lfo(N, 2, 2, 0.4, 0.9) * 0.7 + (st(N, res(55, 0.02), 0) * lfo(N, 4, 1, 0, 0.5 * k) if k else 0)
    save(f'05_Deep_Dread/DeepDread_{lv}_loop.wav', x, PK[k])
    # 6 Emotional revelation (one-shot): a soft low impact that opens into a long sorrowful swell
    n = int((12, 15, 18)[k] * SR); t = T(n)[:, None]
    hit = st(n, band(28, 90, 6), 0) * np.exp(-t / (0.9 + 0.3 * k)) * (1.2 + 0.6 * k)
    swell = (st(n, res(220, 0.008), 0.8) + st(n, res(223, 0.008), 0.8) + st(n, band(150, 900, 3), 0.6) * 0.6 + (st(n, res(330, 0.01), 1.0) * 0.5 * k if k else 0)) * (1 - np.exp(-t / 1.5)) * np.exp(-t / (4.5 + k))
    save(f'06_Emotional_Revelation/Revelation_{lv}_oneshot.wav', fade(hit + swell, 0.012, 2.5), PK[k] + 2)
    # 7 Transitions (one-shot): airy swell that rises, peaks and falls away
    n = int((5, 7, 9)[k] * SR); t = T(n)[:, None]; d = n / SR; env = np.exp(-0.5 * ((t - d * 0.55) / (d * 0.16)) ** 2); up = np.clip(t / (d * 0.55), 0, 1)
    x = (st(n, band(120, 700), 0.8) * (1 - up) + st(n, band(500, 3500), 1.0) * up * 0.7 + st(n, band(25, 80, 6), 0) * 0.6 * k) * env
    save(f'07_Transitions/Transition_{lv}_oneshot.wav', fade(x, 0.3, 0.6), PK[k])
    # 8 Silence & tension: almost nothing; room air, a hair-thin presence, a sub you feel more than hear
    x = st(N, band(200, 2000, 2), 0.8) * 0.5 + st(N, band(22, 50, 6), 0) * lfo(N, 2, 0, 0.3, 1) * (0.6 + 0.4 * k) + st(N, res(2600, 0.004), 1.0) * lfo(N, 3, 1, 0, 0.12 + 0.08 * k)
    save(f'08_Silence_Tension/SilenceTension_{lv}_loop.wav', x, (-26, -22, -18)[k])
    # Suspense risers (one-shot): build to a cut, for the moment before something happens
    n = int((10, 14, 18)[k] * SR); t = T(n)[:, None]; u = t / (n / SR)
    x = (st(n, band(40, 300), 0.5) * (1 - u) + st(n, band(300, 2800), 1.0) * u + st(n, band(25, 70, 6), 0) * u ** 2 * (0.5 + 0.4 * k)) * u ** (2.2 - 0.3 * k) * (1 + (0.3 + 0.2 * k) * u * np.sin(2 * np.pi * (2 + 4 * u) * t))
    save(f'03_Suspense/Riser_{lv}_oneshot.wav', fade(x, 0.5, 0.06), PK[k])
# Separate building-block layers (loops) to stack under anything
save('09_Layers/Layer_SubRumble_loop.wav', st(N, band(24, 70, 6), 0) * lfo(N, 3, 0, 0.6, 1), -10)
save('09_Layers/Layer_WarmDrone_loop.wav', st(N, brown(50, 400)) * lfo(N, 2, 0, 0.7, 1) + st(N, res(110, 0.015), 0.4) * 0.6, -10)
save('09_Layers/Layer_AirWind_loop.wav', st(N, band(300, 2500, 2), 1.0) * lfo(N, 3, 0, 0.25, 1) * lfo(N, 7, 2, 0.6, 1), -14)
save('09_Layers/Layer_ResonanceThread_loop.wav', st(N, res(311, 0.006), 1.0) * lfo(N, 2, 0, 0.1, 1) + st(N, res(314, 0.006), 1.0) * lfo(N, 3, 2, 0, 0.8), -14)
save('09_Layers/Layer_TensionPulse_loop.wav', st(N, band(35, 110), 0) * pulses(N, 8, 0.3), -10)
# 10 Emotional hits: a soft felt-hammer touch with a long warm fade, like a piano note's shape but with no pitch (broad noise only)
def hit(n, g, tail):  # one hit, n samples long
    t = T(n)[:, None]; return (st(n, band(70, 380, 3), 0.2) * np.exp(-t / 0.22) * 1.6 + st(n, band(140, 900, 2), 0.9) * np.exp(-t / tail) * 0.8) * (1 - np.exp(-t / 0.006)) * g
for k, lv in enumerate(LV):
    save(f'10_Emotional_Hits/Hit_{lv}_oneshot.wav', fade(hit(int((5, 7, 9)[k] * SR), 1, 1.2 + 0.7 * k), 0.002, 1.5), PK[k] + 2)
    # sparse loop: a hit, a quieter answer, then space; tails wrap round the end so it still loops cleanly
    x = np.zeros((N, 2)); gap = (8, 8, 4)[k]
    for b in range(int(LOOP / gap)):
        for off, g in ((0.0, 1.0), (1.6, 0.45), (2.6, 0.25 * k)):
            if g: h = hit(int(6 * SR), g * (0.8 + 0.2 * (b % 2)), 1.2 + 0.5 * k); i = int((b * gap + 0.5 + off) * SR); idx = (i + np.arange(len(h))) % N; np.add.at(x, idx, h)
    save(f'10_Emotional_Hits/HitPattern_{lv}_loop.wav', x + st(N, brown(40, 250)) * 0.05, PK[k])
