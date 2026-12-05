# Lays library sounds under the film from a cue sheet. usage: python3 score.py LIBDIR out.wav
import numpy as np, wave, sys
LIB, OUT = sys.argv[1], sys.argv[2]; SR = 48000; DUR = 754.25; N = int(DUR * SR); mix = np.zeros((N, 2))
def rd(p):
    w = wave.open(f'{LIB}/{p}'); a = np.frombuffer(w.readframes(w.getnframes()), np.uint8).reshape(-1, 3)
    return (a[:, 0].astype(np.int32) | (a[:, 1].astype(np.int32) << 8) | (a[:, 2].astype(np.int8).astype(np.int32) << 16)).reshape(-1, 2) / 8388608
def bed(a, b, p, db=-31, f=3.0):  # loop from a to b, levelled by loudness, 3 s fades
    x = rd(p); x = x / np.sqrt((x ** 2).mean()) * 10 ** (db / 20); n = int((b - a) * SR); y = np.tile(x, (n // len(x) + 1, 1))[:n]
    k = int(f * SR); y[:k] *= np.linspace(0, 1, k)[:, None]; y[-k:] *= np.linspace(1, 0, k)[:, None]; i = int(a * SR); mix[i:i + n] += y[:N - i]
def shot(t, p, db=-13, at=0.0):  # one-shot; `at` = which point of the file (0 start, 1 end) lands on t
    x = rd(p); x = x / np.abs(x).max() * 10 ** (db / 20); i = max(0, int(t * SR - at * len(x))); x = x[:N - i]; mix[i:i + len(x)] += x
M, S, U, P, D, Q = '01_Mystery/Mystery_', '02_Sadness/Sadness_', '03_Suspense/Suspense_', '04_Psychological_Horror/PsychHorror_', '05_Deep_Dread/DeepDread_', '08_Silence_Tension/SilenceTension_'
for a, b, p in [(0, 22, S + 'subtle'), (21, 62, M + 'medium'), (61, 106, M + 'subtle'), (104, 121, U + 'subtle'), (120, 132, D + 'medium'), (131, 173, U + 'subtle'), (158, 173, U + 'medium'),
                (175, 229, S + 'subtle'), (228, 252, U + 'subtle'), (251, 275, S + 'medium'), (274, 313, M + 'medium'), (312, 380, M + 'subtle'), (379, 414, D + 'medium'), (390, 414, U + 'medium'),
                (413.6, 433, Q + 'intense'), (416, 433, P + 'subtle'), (436, 457, S + 'medium'), (456, 498, U + 'subtle'), (496, 508, U + 'medium'), (508, 521, Q + 'intense'),
                (525, 558, M + 'medium'), (557, 610, S + 'medium'), (609, 675, S + 'subtle'), (674, 694, M + 'subtle'), (693, 706, U + 'medium'), (707, 752, S + 'intense')]:
    bed(a, b, p + '_loop.wav', -25 if p.startswith(Q) else -31)
bed(609, 675, '09_Layers/Layer_WarmDrone_loop.wav', -34); bed(707, 752, '09_Layers/Layer_WarmDrone_loop.wav', -33)
R, H, X, Z = '06_Emotional_Revelation/Revelation_', '10_Emotional_Hits/Hit_', '07_Transitions/Transition_', '03_Suspense/Riser_'
for t, p in [(22.0, R + 'subtle'), (175.3, R + 'medium'), (258.9, R + 'subtle'), (432.6, R + 'medium'), (520.2, R + 'intense'), (679.2, R + 'medium'), (705.2, R + 'intense'),
             (256.0, H + 'medium'), (453.6, H + 'medium'), (546.0, H + 'subtle'), (587.2, H + 'medium'), (638.6, H + 'medium'), (673.4, H + 'medium'), (723.5, H + 'subtle')]: shot(t, p + '_oneshot.wav')
for t, p in [(172.3, 'medium'), (507.7, 'subtle'), (705.0, 'medium')]: shot(t, Z + p + '_oneshot.wav', -15, 1.0)
for t in (61.1, 120.6, 176.0, 274.4, 312.2, 379.3, 456.0, 525.3, 609.3, 674.5): shot(t, X + 'subtle_oneshot.wav', -19, 0.55)
k = int(2.5 * SR); mix[int(749.5 * SR):int(749.5 * SR) + k] *= np.linspace(1, 0, k)[:, None]; mix[int(752 * SR):] = 0   # out with the picture
assert np.abs(mix).max() < 0.9, np.abs(mix).max()
w = wave.open(OUT, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes()); w.close(); print('peak %.1f dB' % (20 * np.log10(np.abs(mix).max())))
