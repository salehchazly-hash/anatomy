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

if __name__ == '__main__':
    preset, dur, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]
    x = {'storm_test': storm_test, 'scene1': scene1}[preset](dur)
    fade = int(0.4 * SR); x[:fade] *= np.linspace(0, 1, fade); x[-fade:] *= np.linspace(1, 0, fade)
    x = x / (np.abs(x).max() + 1e-9) * 0.5
    st = np.stack([x, np.roll(x, 240)], 1)  # mild width
    with wave.open(out, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype(np.int16).tobytes())
