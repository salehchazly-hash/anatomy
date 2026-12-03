# Procedural natural-sound bed (no music). usage: python3 sfx.py <preset> <seconds> <out.wav>
import sys, numpy as np, wave
from scipy.signal import butter, sosfilt

SR = 48000
rng = np.random.default_rng(1)

def filt(x, kind, f, order=2):
    return sosfilt(butter(order, f, kind, fs=SR, output='sos'), x)

def env(t, pts):  # piecewise-linear envelope from [(time, gain), ...]
    return np.interp(t, [p[0] for p in pts], [p[1] for p in pts])

def wind(n, t, strength):
    x = filt(rng.standard_normal(n), 'lowpass', 500, 2)
    moan = sum(filt(rng.standard_normal(n), 'bandpass', [f * 0.93, f * 1.07], 2) for f in (240, 380))
    gust = 0.55 + 0.45 * np.sin(t * 0.9) * np.sin(t * 0.37 + 1)
    return (x * 0.6 + moan * 1.8) * gust * strength

def rain(n, strength):
    hiss = filt(rng.standard_normal(n), 'bandpass', [1800, 9000], 2) * 0.5
    drops = (rng.random(n) < 0.004) * rng.standard_normal(n)
    drops = filt(drops, 'bandpass', [1500, 6000], 2) * 3
    return (hiss + drops) * strength

def sea(n, t, strength, period=6.5):
    body = filt(rng.standard_normal(n), 'lowpass', 350, 2)
    swell = 0.35 + 0.65 * np.clip(np.sin(2 * np.pi * t / period), 0, 1) ** 2
    crash = filt(rng.standard_normal(n), 'bandpass', [400, 3000], 2) * np.clip(np.sin(2 * np.pi * t / period - 0.4), 0, 1) ** 6
    return (body * 1.6 * swell + crash * 0.9) * strength

def thumps(n, times, gain, f=(80, 900), length=0.12):
    out = np.zeros(n); L = int(length * SR); e = np.exp(-np.linspace(0, 9, L))
    for tt in times:
        i = int(tt * SR)
        if 0 <= i < n - L: out[i:i + L] += filt(rng.standard_normal(L), 'bandpass', list(f), 2) * e * gain
    return out

def lamp_mech(n, t, strength):  # slow clockwork tick + gear hum of the rotating lens
    tick = thumps(n, np.arange(0, n / SR, 0.75), 1.0, (1200, 4000), 0.03)
    hum = np.sin(2 * np.pi * 55 * t) * 0.15 + filt(rng.standard_normal(n), 'bandpass', [90, 160], 2) * 0.3
    return (tick + hum) * strength

def storm_test(dur):
    n = int(dur * SR); t = np.arange(n) / SR
    pull = env(t, [(0, 1), (4.2, 1), (10, 0.35)])  # close sounds recede as the camera pulls away
    steps = [k * np.pi / 4.9 for k in range(1, 40) if k * np.pi / 4.9 < dur]
    mix = (wind(n, t, 0.9) + rain(n, 0.8) * (0.6 + 0.4 * pull) + sea(n, t, 0.9)
           + thumps(n, steps, 1.6, (90, 700)) * pull)
    return mix


def stove(n, strength):
    pops = (rng.random(n) < 0.0009) * rng.standard_normal(n) * (rng.random(n) ** 3) * 6
    pops = filt(pops, 'bandpass', [600, 5000], 2)
    roar = filt(rng.standard_normal(n), 'lowpass', 180, 2) * 0.5
    return (pops + roar) * strength

def static(n, t, strength):
    x = filt(rng.standard_normal(n), 'bandpass', [300, 4200], 2)
    crackle = filt((rng.random(n) < 0.002) * rng.standard_normal(n) * 4, 'highpass', 1500, 2)
    warble = 0.75 + 0.25 * np.sin(t * 9.0) * np.sin(t * 2.3)
    return (x * warble + crackle) * strength

def win(t, a, b, f=0.25):  # 0..1 window with soft edges
    return np.clip((t - a) / f + 0.5, 0, 1) * np.clip((b - t) / f + 0.5, 0, 1)

def scene1(dur):
    n = int(dur * SR); t = np.arange(n) / SR
    inside = np.clip(win(t, 0, 14.6) + win(t, 19.1, 38.2), 0, 1)
    outside = np.clip(win(t, 14.6, 19.1) + win(t, 38.2, 41.1) + win(t, 43.6, 70), 0, 1)
    tower = win(t, 41.1, 43.6)
    memory = win(t, 6.9, 14.6, 0.5)
    w_, r_, s_ = wind(n, t, 1.0), rain(n, 1.0), sea(n, t, 1.0)
    muff = lambda x: filt(x, 'lowpass', 500, 2)
    mix = inside * (stove(n, 0.9) * (1 - 0.6 * memory) + muff(w_) * 0.7 + muff(s_) * 0.6 + r_ * 0.12 * (1 - memory))
    fogmuff = np.interp(t, [38.2, 41.1], [1, 0.4])
    mix += outside * (w_ * 0.8 * np.where((t > 38) & (t < 41.2), fogmuff, 1) + s_ * 0.9 + r_ * 0.35)
    mix += tower * (muff(w_) * 0.5 + thumps(n, [41.1 + k / 2.1 for k in range(6)], 2.2, (70, 600), 0.18))
    # 6:14 every radio speaks at once (static only — no voices), then each set dies with a click
    offs = [27.6, 28.6, 29.6, 30.35]
    alive = sum(np.clip((o - t) / 0.06, 0, 1) for o in offs) / 4 * np.clip((t - 21.96) / 0.15, 0, 1)
    mix += static(n, t, 1.1) * alive + thumps(n, offs, 1.4, (1500, 5000), 0.02)
    mix += static(n, t, 0.12) * win(t, 31.6, 37.6, 1.0)  # dead dial turned through empty channels
    mix += lamp_mech(n, t, 0.5) * np.clip((t - 44.4) / 1.5, 0, 1) * np.clip(win(t, 43.6, 70) + 0.0, 0, 1) * np.where(t > 56.3, 0.6, 1)
    return mix


def engine(n, t, s):  # old diesel: low thrum with a groan now and then
    thr = np.sin(2 * np.pi * 31 * t) * 0.5 + np.sin(2 * np.pi * 62 * t + 1) * 0.25 + filt(rng.standard_normal(n), 'bandpass', [40, 140], 2) * 0.8
    groan = filt(rng.standard_normal(n), 'bandpass', [70, 220], 2) * np.clip(np.sin(t * 0.21) ** 9, 0, 1) * 3
    return (thr + groan) * s

def blips(n, t, beat, s, f=880):  # the counting on the scope: soft pulses, no voice
    ph = (t / beat) % 1; return np.sin(2 * np.pi * f * t) * np.exp(-ph * 18) * s

# per shot-type levels: wind, rain, sea, stove, static, engine, lamp, muffled(1=indoors)
LV = {'day': (0.7, 0, 0.7, 0, 0, 0, 0, 0), 'dusk': (0.6, 0, 0.6, 0, 0, 0, 0, 0), 'night': (0.45, 0, 0.5, 0, 0, 0, 0.5, 0), 'storm_ext': (1.1, 0.8, 1.1, 0, 0, 0, 0.3, 0),
      'int': (0.6, 0.15, 0.5, 0.8, 0, 0, 0, 1), 'int_radio': (0.5, 0.1, 0.45, 0.6, 0.6, 0, 0, 1), 'sea_calm': (0.45, 0, 0.6, 0, 0.25, 0.6, 0, 0.5), 'sea_storm': (1.2, 0.9, 1.3, 0, 0.3, 0.7, 0, 0.3),
      'map': (0.25, 0, 0.25, 0, 0, 0, 0, 0), 'shore': (0.55, 0.35, 0.6, 0, 0, 0, 0, 0), 'shore_night': (0.35, 0, 0.45, 0, 0, 0, 0.3, 0), 'memory': (0.1, 0, 0.1, 0, 0, 0, 0, 1), 'silent': (0.1, 0, 0.1, 0, 0, 0, 0, 1)}
def kind(id, shot):
    sub = shot.split('sub=')[-1]
    if shot.startswith('gr_int'): return 'int_radio' if sub in ('static', 'count', 'hour', 'hello', 'name', 'slate', 'fuelcount') else 'int'
    if shot.startswith('map'): return 'map'
    if shot.startswith('s1_stair'): return 'memory'
    if shot.startswith('sea'): return 'sea_calm' if sub in ('radio', 'mic', 'night') else 'sea_storm'
    if shot.startswith('north'): return 'shore' if sub in ('beach', 'maraFar', 'maraClose', 'walk', 'lift', 'laugh', 'wide', 'station') else 'shore_night'
    if sub in ('stormJetty', 'caseWash', 'lightning'): return 'storm_ext'
    if sub in ('towns', 'boat'): return 'dusk'
    if sub in ('n9', 'dayWide', 'fuel', 'tanks', 'fish', 'gulls'): return 'day'
    return 'night'

def film(dur):
    n = int(dur * SR); t = np.arange(n) / SR
    shots = [l.split() for l in open('shots_rest.txt') if l.strip()]
    lv = np.zeros((8, n))
    for id, shot, a, b in shots:
        g = win(t, float(a), float(b), 0.5); k = LV[kind(id, shot)]
        for j in range(8): lv[j] += g * k[j]
    W, Rn, Se = wind(n, t, 1.0), rain(n, 1.0), sea(n, t, 1.0); muff = lambda x: filt(x, 'lowpass', 500, 2)
    m = lv[7]
    mix = (W * (1 - m) + muff(W) * m) * lv[0] + Rn * lv[1] * (1 - 0.7 * m) + (Se * (1 - m) + muff(Se) * m) * lv[2] + stove(n, 1) * lv[3] + engine(n, t, 1) * lv[5] + lamp_mech(n, t, 1) * lv[6]
    mix += static(n, t, 1) * lv[4] * 0.5
    # radio: counting pulses where the scope counts; dies in the storm; stops before "follow my light"
    cnt = np.clip(win(t, 141.6, 179.2) + win(t, 217.8, 222.8) + win(t, 237.4, 251) + win(t, 289.6, 298.4) + win(t, 342.5, 368.3) + win(t, 496.8, 507.7), 0, 1)
    beat = np.where((t > 238) & (t < 251), 1.0 + 1.6 * np.clip((t - 238) / 8, 0, 1), 0.95)
    mix += blips(n, t, beat, 0.25) * cnt
    mix += thumps(n, [432.6 + x for x in np.cumsum([0, .55, .55, .55, .35, .35, .35, .55, .55])], 2.0, (50, 300), 0.4)  # three long, three short, three long, through the hull
    thunder = thumps(n, [157.9, 159.6], 3.0, (30, 200), 1.6); mix += thunder
    s1 = scene1(61.1); s1 = s1 / (np.abs(s1).max() + 1e-9) * (np.abs(mix).max() + 1e-9) * 0.8
    L = len(s1); xf = int(0.5 * SR); ramp = np.linspace(0, 1, xf)
    mix[:L - xf] = s1[:L - xf]; mix[L - xf:L] = s1[L - xf:] * (1 - ramp) + mix[L - xf:L] * ramp
    mix *= np.interp(t, [0, 749.5, 752.0, dur], [1, 1, 0, 0])  # fade with the picture
    return mix

if __name__ == '__main__':
    preset, dur, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]
    x = {'storm_test': storm_test, 'scene1': scene1, 'film': film}[preset](dur)
    fade = int(0.4 * SR); x[:fade] *= np.linspace(0, 1, fade); x[-fade:] *= np.linspace(1, 0, fade)
    x = x / (np.abs(x).max() + 1e-9) * 0.5
    st = np.stack([x, np.roll(x, 240)], 1)  # mild width
    with wave.open(out, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype(np.int16).tobytes())
