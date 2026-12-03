// THE SOUNDTRACK — voices + ambience + SFX from the score into out/music.wav. NO MUSIC (bible/halal.md):
// every sound below is speech or filtered noise (no oscillators, no tunes, no beats).
//   node song.js            (STEMS=1 also writes out/stem-*.wav; masters to -14 LUFS unless LUFS=… says otherwise)
const path = require('path');
const { SR, Bus, rng, Pink, SVF, OnePole } = require('./engine/audio/dsp');
const MIX = require('./engine/audio/mix');
const Voice = require('./engine/audio/voice');
const U = require('./engine/util');
const sc = require('./score');
const { DURATION, vo, sfx, amb, gullCalls } = sc;

const N = Math.ceil(DURATION * SR);
const out = path.join(__dirname, 'out');
const buf = (sec) => new Float32Array(Math.max(1, Math.ceil(sec * SR)));
let SEED = 100;

// ---------- noise building blocks ----------
// filtered noise shaped by env(t, x): band = { lp, hp, bp (number or fn(x)), q, pink }
function noise(len, env, { lp, hp, bp, q = 1, pink = false } = {}) {
  const o = buf(len), w = rng(SEED++), p = new Pink(SEED++), fb = new SVF(), fl = new SVF(), fh = new OnePole();
  for (let i = 0; i < o.length; i++) {
    const t = i / SR, x = i / o.length;
    let s = pink ? p.next() * 3 : w();
    if (bp) s = fb.bp(s, typeof bp === 'function' ? bp(x) : bp, q);
    if (lp) s = fl.lp(s, lp, 0.707);
    if (hp) s = fh.hp(s, hp);
    o[i] = s * env(t, x);
  }
  return o;
}
// a hit: attack a, exponential decay tau
const hit = (tau, band, a = 0.0007, len = tau * 6) => noise(len, (t) => Math.min(1, t / a) * Math.exp(-t / tau), band);
const add = (dst, src, at = 0, g = 1) => { const j = Math.round(at * SR); for (let i = 0; i < src.length && j + i < dst.length; i++) dst[j + i] += src[i] * g; return dst; };
const norm = (b, peak) => { let m = 1e-9; for (const v of b) m = Math.max(m, Math.abs(v)); for (let i = 0; i < b.length; i++) b[i] *= peak / m; return b; };
const mix = (len, parts) => parts.reduce((o, [b, g = 1, at = 0]) => add(o, norm(b, g), at), buf(len));
// scattered grains (sand, paper, bubbles): rate(x) grains per second, each made by grain()
function grains(len, rate, grain, gain = () => 1) {
  const o = buf(len), r = rng(SEED++);
  for (let t = 0; t < len;) { const x = t / len; const g = grain(); add(o, g, t, gain(x) * (0.4 + 0.6 * Math.abs(r()))); t += (0.5 + Math.abs(r())) / rate(x); }
  return o;
}
// slow random roughness 0..1 every `step` s (scrapes, pours)
const rough = (step = 0.004) => { const r = rng(SEED++); let v = 1, next = 0; return (t) => { if (t >= next) { v = 0.35 + 0.65 * Math.abs(r()); next = t + step; } return v; }; };
const fade = (x, a, b) => Math.min(1, x / a) * Math.min(1, (1 - x) / b);

// gull: 2–3 gliding cries of band-passed noise (formant-like bands, Q ≤ 7), no fixed pitch
function gull(seed) {
  const r = rng(seed), u = () => (r() + 1) / 2;
  const n = 2 + Math.floor(u() * 2);
  const o = buf(n * 0.45 + 0.2);
  let t0 = 0;
  for (let k = 0; k < n; k++) {
    const len = 0.14 + 0.12 * u(), f0 = 1300 + 600 * u(), pk = f0 * (1.25 + 0.25 * u()), f1 = f0 * (0.75 + 0.1 * u());
    const f = (x) => (x < 0.3 ? f0 + (pk - f0) * (x / 0.3) : pk + (f1 - pk) * ((x - 0.3) / 0.7));
    const env = (t, x) => Math.pow(Math.sin(Math.PI * x), 0.6);
    add(o, norm(noise(len, env, { bp: f, q: 7 }), 1), t0);
    add(o, norm(noise(len, env, { bp: (x) => f(x) * 2.1, q: 6 }), 0.45), t0);
    t0 += len + 0.05 + 0.1 * u();
  }
  return o;
}

// ---------- every SFX kind in the score (sizes from the score; times exact) ----------
const bub = rng(77); // seeded bubble sizes
const I = require('./engine/audio/instruments'); // only noiseSweep and scribble: both band-passed noise
const sandGrain = () => hit(0.003, { hp: 3500 }, 0.0003, 0.015);
const SND = {
  spadeThunk: () => mix(0.8, [[hit(0.12, { lp: 160, pink: true }), 1], [hit(0.03, { bp: 2200 }), 0.5], [hit(0.006, { hp: 4000 }), 0.35]]),
  footSand: () => mix(0.3, [[hit(0.04, { lp: 350 }, 0.003), 1], [hit(0.025, { hp: 3000 }, 0.003), 0.5]]),
  sitSand: () => mix(0.8, [[hit(0.12, { lp: 300 }, 0.01), 1], [grains(0.3, () => 60, sandGrain, (x) => 1 - x), 0.4]]),
  pop: () => mix(0.2, [[hit(0.012, { bp: 900, q: 1.4 }), 1], [hit(0.025, { lp: 300 }), 0.7]]),
  tap: () => mix(0.15, [[hit(0.008, { bp: 1800 }), 1], [hit(0.015, { lp: 400 }), 0.6]]),
  patter: () => mix(0.1, [[hit(0.015, { lp: 500 }), 1], [hit(0.006, { hp: 2500 }), 0.6]]),
  crabClick: () => hit(0.003, { hp: 3500 }, 0.0003, 0.02),
  drip: () => mix(0.08, [[hit(0.008, { bp: (x) => 1400 * Math.pow(2.7, x), q: 4 }, 0.0005, 0.03), 1], [hit(0.01, { hp: 4000 }), 0.4, 0.02]]),
  spadePoke: () => mix(0.2, [[hit(0.03, { lp: 400 }), 1], [hit(0.01, { bp: 1400 }), 0.6]]),
  bucketThump: () => mix(0.6, [[hit(0.08, { lp: 200, pink: true }), 1], [hit(0.025, { bp: 800, q: 1.2 }), 0.6]]),
  bucketThunk: () => mix(0.8, [[hit(0.12, { lp: 260, pink: true }, 0.0004), 1], [hit(0.06, { bp: 600, q: 1.5 }, 0.0004), 0.8], [hit(0.008, { hp: 2500 }, 0.0002), 0.7]]),
  bucketSuck: () => noise(0.22, (t, x) => Math.sin(Math.PI * x), { bp: (x) => 250 * Math.pow(4.4, x), q: 1.5 }),
  softSlap: () => mix(0.3, [[hit(0.025, { bp: 1100, q: 0.8 }, 0.0005), 1], [hit(0.05, { lp: 250 }), 0.7]]),
  paperCrinkle: (e) => mix(e.dur + 0.1, [[grains(e.dur, () => 70, () => hit(0.004, { bp: 3500, q: 1.5 }, 0.0003, 0.02)), 1],
    [noise(e.dur, (t, x) => fade(x, 0.1, 0.3), { hp: 3000 }), 0.15]]),
  paperRustle: () => mix(0.5, [[hit(0.06, { bp: (x) => 1200 * Math.pow(3.3, x), q: 1.2 }, 0.0007, 0.25), 1],
    [grains(0.35, (x) => 60 * (1 - x) + 10, () => hit(0.004, { bp: 3500, q: 1.5 }, 0.0003, 0.02)), 0.5, 0.03]]),
  spadeScrape: (e) => { const d = e.dur || 0.3, rg = rough(0.003); return norm(noise(d + 0.05, (t, x) => rg(t) * fade(x, 0.02, 0.3), { bp: 1600, q: 1.2 }), 1); },
  sandPour: (e) => { const rg = rough(0.005); return norm(noise(e.dur + 0.1, (t, x) => rg(t) * fade(x, 0.15, 0.3), { hp: 1200, lp: 7000 }), 1); },
  fingerScratch: (e) => norm(I.scribble(e.dur, SEED++), 1), // band-passed noise strokes
  sandSlump: (e) => mix(e.dur + 0.2, [[hit(0.1, { lp: 220, pink: true }, 0.002), 1],
    [grains(e.dur, (x) => 50 * (1 - x) + 5, () => hit(0.006, { bp: 1800 }, 0.001, 0.03)), 0.35, 0.05],
    [noise(e.dur, (t, x) => fade(x, 0.1, 0.6), { lp: 400, pink: true }), 0.35, 0.03]]),
  sandCrunch: () => mix(0.4, [[hit(0.06, { lp: 250, pink: true }, 0.0005), 1], [grains(0.14, (x) => 300 * (1 - x) + 20, sandGrain), 0.7]]),
  sandTrickle: (e) => grains(e.dur, (x) => 80 * (1 - x) + 5, sandGrain, (x) => Math.min(1, x / 0.1)),
  splash: () => { const rg = rough(0.006); return mix(1.0, [[hit(0.03, { bp: 1000, q: 0.8 }), 1], [noise(0.9, (t) => rg(t) * Math.min(1, t / 0.03) * Math.exp(-t / 0.35), { bp: 900, q: 0.7 }), 0.7]]); },
  gurgle: (e) => mix(e.dur, [[grains(e.dur - 0.2, () => 30, () => { const c = 300 + 600 * Math.abs(bub()); return hit(0.01, { bp: (x) => c * Math.pow(1.6, x), q: 3 }, 0.001, 0.03); }), 1],
    [noise(e.dur - 0.15, (t, x) => fade(x, 0.1, 0.2), { lp: 600, pink: true }), 0.5]]),
  whoosh: () => norm(I.noiseSweep(0.35, 400, 2500, { q: 0.8, pink: true }), 1), // band-passed noise sweep
  wingFlaps: (e) => grains(e.dur, () => 9, () => mix(0.12, [[hit(0.035, { lp: 900 }, 0.006), 1], [hit(0.02, { hp: 2000 }, 0.01), 0.4]]), (x) => Math.min(1, (1 - x) / 0.3)),
  waveHiss: (e) => noise(e.dur, (t, x) => Math.sin(Math.PI * x), { hp: 2000, lp: 8000 }),
  waveWash: (e) => noise(e.dur + 0.5, (t, x) => Math.min(1, t / 0.2) * Math.min(1, (1 - x) / 0.5), { lp: 1500, pink: true, hp: 150 }),
  surfRoar: (e) => noise(e.dur, (t, x) => x * x * Math.min(1, (e.dur - t) / 0.03), { bp: (x) => 300 * Math.pow(10, x), q: 0.6, pink: true }),
  waveCrash: (e) => mix(1.2 + e.size, [[hit(0.06 + 0.06 * e.size, { lp: 9000 }), 1], [hit(0.3 + 0.2 * e.size, { lp: 2500, pink: true }, 0.002), 0.8], [hit(0.4 * e.size, { lp: 150, pink: true }, 0.003), 0.7]]),
  seaRumble: (e) => mix(e.dur, [[noise(e.dur, (t, x) => Math.pow(Math.sin(Math.PI * x), 0.5), { lp: 100, pink: true }), 1],
    [noise(e.dur, (t, x) => Math.sin(Math.PI * x), { bp: (x) => 5000 * Math.pow(0.3, x), q: 0.7 }), 0.25]]), // the sea drawing back
  foamDrain: (e) => { const rg = rough(0.005); return noise(e.dur, (t, x) => rg(t) ** 3 * Math.min(1, t / 0.1) * Math.exp(-x * 2.5), { hp: 3500 }); },
  gullCall: () => gull(SEED++),
};
// peak level per kind (sync hits are the loudest things around them)
const PEAK = {
  spadeThunk: 0.85, footSand: 0.2, sitSand: 0.25, pop: 0.45, tap: 0.5, patter: 0.15, crabClick: 0.12, drip: 0.2, spadePoke: 0.22,
  bucketThump: 0.55, bucketThunk: 1.0, bucketSuck: 0.18, softSlap: 0.5, paperCrinkle: 0.28, paperRustle: 0.6, spadeScrape: 0.3,
  sandPour: 0.18, fingerScratch: 0.18, sandSlump: 0.45, sandCrunch: 0.55, sandTrickle: 0.12, splash: 0.45, gurgle: 0.28, whoosh: 0.3,
  wingFlaps: 0.25, waveHiss: 0.18, seaRumble: 0.4, foamDrain: 0.15, gullCall: 0.3,
};
const SIZED = { waveWash: (s) => 0.1 + 0.1 * s, surfRoar: (s) => 0.12 + 0.2 * s, waveCrash: (s) => 0.4 + 0.3 * s };

const fx = new Bus(N);
// sync hits (score markers with sync 'av') open with an instant 2 ms full-band noise click, so `verify`
// finds their onset exactly on the event and not on the surf's flutter or the hit's own noisy body
const avT = Object.values(sc.markers).filter((m) => m && m.sync === 'av').map((m) => m.t);
for (const e of sfx) {
  const make = SND[e.kind];
  if (!make) throw new Error(`no sound for sfx kind "${e.kind}" at ${e.t}`);
  const peak = SIZED[e.kind] ? SIZED[e.kind](e.size ?? 0.5) : PEAK[e.kind];
  const pan = e.who === 'ember' ? 0.15 : e.who === 'dot' ? -0.2 : 0;
  const b = norm(make(e), peak);
  if (avT.some((t) => Math.abs(t - e.t) < 0.001)) add(b, norm(hit(0.002, {}, 0.00002, 0.012), peak * 1.3));
  fx.addMono(b, e.t, 1, pan);
}

// ---------- ambience: surf, wind, distant gulls (levels from score.amb, ducked under voices) ----------
const lvl = (ks) => { const a = new Float32Array(Math.ceil(DURATION * 100) + 1); for (let k = 0; k < a.length; k++) a[k] = U.keys(k / 100, ks); return (i) => a[Math.floor(i / SR * 100)]; };
const surf = new Bus(N), wind = new Bus(N), gulls = new Bus(N);
{
  const sL = lvl(amb.surf), wL = lvl(amb.wind);
  const ch = [0, 1].map((c) => ({ p: new Pink(11 + c), q: new Pink(21 + c), w: new Pink(31 + c), lo: new SVF(), hi: new OnePole(), wb: new SVF() }));
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const swell = 0.55 + 0.45 * U.noise1(t * 0.16, 3); // slow breathing of the surf
    const gust = 0.55 + 0.45 * U.noise1(t * 0.12, 9);
    for (let c = 0; c < 2; c++) {
      const s = ch[c];
      const lo = s.lo.lp(s.p.next(), 300 + 600 * swell, 0.707);
      const hi = s.hi.hp(s.q.next(), 2200) * swell * swell;
      const wd = s.wb.bp(s.w.next(), 450 + 350 * U.noise1(t * 0.2 + c, 5), 0.6) * gust;
      (c ? surf.R : surf.L)[i] = (lo + hi * 0.5) * sL(i);
      (c ? wind.R : wind.L)[i] = wd * wL(i);
    }
  }
  const gL = lvl(amb.gulls);
  // sync hits must be the only onset near their marker: drop distant calls whose span comes within 0.25 s of one
  for (const g of gullCalls) {
    const l = gL(Math.floor(g.t * SR)), b = gull(Math.round(g.t * 100)), end = g.t + b.length / SR;
    if (l > 0.01 && !avT.some((t) => t > g.t - 0.25 && t < end + 0.25)) gulls.addMono(norm(b, 0.3), g.t, g.gain * l / 0.3, g.pan);
  }
}

// ---------- voices (Kokoro, male bible voices from the score) ----------
const VO = Voice.speak(vo.map((l) => ({ at: l.at, text: l.text, voice: l.voice, who: l.who, display: l.display })), { out, engine: 'kokoro', length: DURATION });
if (VO.engine !== 'kokoro') throw new Error(`voice engine is ${VO.engine}, not kokoro: activate ~/.kokoro-venv`);
// self-check: no hit lands on a spoken word (score.js owns timing; report, don't move)
for (const e of sfx) for (const l of VO.lines) if (e.t > l.t + 0.05 && e.t < l.end - 0.05) console.warn(`sfx ${e.kind} @${e.t} lands inside "${l.text}" (${l.t}–${l.end})`);

// ---------- mix ----------
MIX.duck([surf, wind, gulls], VO.bus, { depth: 0.5, release: 0.4 }); // ~ -6 dB while someone talks
MIX.duck([fx], VO.bus, { depth: 0.6, release: 0.3 }); // keeps the giant roar under "Oh." (no hit sits on a word)
const stems = { fx, voice: VO.bus, surf, wind, gulls }; // fx first: mixdown takes its length (N)
const GAIN = { voice: 1, surf: 0.5, wind: 1.0, gulls: 1.2, fx: 0.6 }; // fx low enough that the master's limiter doesn't flatten the hits
const master = MIX.mixdown(stems, GAIN, { stemDir: process.env.STEMS ? out : null });
MIX.highpass(master, 22);
MIX.fadeOut(master, DURATION - 1.5, DURATION);
const M = MIX.master(master, parseFloat(process.env.DRIVE || '0.8'), undefined, { lufs: parseFloat(process.env.LUFS || '-14') });
MIX.writeWav(path.join(out, 'music.wav'), master);
console.log(`wrote out/music.wav (${DURATION.toFixed(2)}s, voice: ${VO.engine}${M.lufs !== undefined ? `, ${M.lufs.toFixed(1)} LUFS at drive ${M.drive.toFixed(2)}` : ''})`);
