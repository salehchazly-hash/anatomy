// THE SOUNDTRACK — Episode 2, "The Picnic": voices + ambience + SFX from the score into out/music.wav.
// NO MUSIC (bible/halal.md): every sound below is speech or filtered noise (no oscillators, no tunes, no beats).
//   node song.js            (STEMS=1 also writes out/stem-*.wav; masters to -14 LUFS unless LUFS=… says otherwise)
const path = require('path');
const { SR, Bus, rng, Pink, SVF, OnePole } = require('./engine/audio/dsp');
const MIX = require('./engine/audio/mix');
const Voice = require('./engine/audio/voice');
const U = require('./engine/util');
const sc = require('./score');
const { DURATION, vo, sfx, amb, birdCalls } = sc;

const N = Math.ceil(DURATION * SR);
const out = path.join(__dirname, 'out');
const buf = (sec) => new Float32Array(Math.max(1, Math.ceil(sec * SR)));
let SEED = 200;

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


// countryside bird: 2–6 short cheeps of band-passed noise (Q 8), each sliding up or down, irregular gaps,
// sometimes a quick irregular flutter of tiny cheeps; never a steady pitch, never a repeated phrase
function bird(seed) {
  const r = rng(seed), u = () => (r() + 1) / 2;
  const n = 2 + Math.floor(u() * 5);
  const o = buf(n * 0.32 + 0.5);
  let t0 = 0;
  for (let k = 0; k < n; k++) {
    const trill = u() < 0.2;
    const len = trill ? 0.02 + 0.015 * u() : 0.035 + 0.08 * u();
    const f0 = 2400 + 2800 * u(), f1 = f0 * (0.65 + 0.9 * u());
    const env = (t, x) => Math.pow(Math.sin(Math.PI * x), 0.8);
    add(o, norm(noise(len, env, { bp: (x) => f0 * Math.pow(f1 / f0, x), q: 8 }), 0.4 + 0.6 * u()), t0);
    t0 += len + (trill ? 0.015 + 0.03 * u() : 0.04 + 0.22 * u());
  }
  return o;
}

// ---------- every SFX kind in the score (times exact; e.gain/e.size from the score) ----------
const I = require('./engine/audio/instruments'); // only noiseSweep: band-passed noise
const grassGrain = () => hit(0.004, { hp: 2500 }, 0.0005, 0.02);
const leafGrain = () => hit(0.005, { bp: 3200, q: 1.2 }, 0.0005, 0.025);
const wickerGrain = () => hit(0.003, { bp: 1300, q: 2 }, 0.0003, 0.015);
const step = (lpHz = 300) => mix(0.2, [[hit(0.03, { lp: lpHz }, 0.002), 1], [grains(0.08, () => 120, grassGrain, (x) => 1 - x), 0.6, 0.005]]);
const scrape = (d, band, a = 0.03) => { const rg = rough(0.003); return noise(d, (t, x) => rg(t) * fade(x, a / d, 0.3), band); };
const SND = {
  appleThud: () => mix(0.3, [[hit(0.05, { lp: 250, pink: true }), 1], [hit(0.01, { bp: 1200 }), 0.4]]),
  appleClick: () => mix(0.1, [[hit(0.006, { bp: 2500, q: 1.5 }), 1], [hit(0.003, { hp: 4000 }), 0.6]]),
  appleTapShoe: () => mix(0.15, [[hit(0.012, { bp: 1000 }), 1], [hit(0.02, { lp: 300 }), 0.6]]),
  softTap: () => mix(0.1, [[hit(0.01, { bp: 1500 }), 1], [hit(0.015, { lp: 400 }), 0.5]]),
  pop: () => mix(0.2, [[hit(0.012, { bp: 900, q: 1.4 }), 1], [hit(0.025, { lp: 300 }), 0.7]]),
  patter: () => mix(0.1, [[hit(0.015, { lp: 500 }), 1], [hit(0.006, { hp: 2500 }), 0.6]]),
  footGrass: () => step(), footGrassFast: () => step(350), footGrassSlow: () => step(260),
  footPair: () => mix(0.3, [[step(), 1], [step(280), 0.8, 0.035]]),
  footRoot: () => mix(0.25, [[hit(0.05, { lp: 300 }, 0.002), 1], [hit(0.02, { bp: 900 }), 0.5]]),
  stoneStep: () => mix(0.2, [[hit(0.01, { bp: 1500 }), 1], [hit(0.04, { lp: 400 }), 0.8]]),
  pebbleCrunch: () => mix(0.3, [[hit(0.04, { lp: 300 }, 0.0005), 1], [grains(0.12, (x) => 250 * (1 - x) + 20, () => hit(0.003, { bp: 2800, q: 1.2 }, 0.0003, 0.015)), 0.8]]),
  basketBump: () => mix(0.5, [[hit(0.08, { lp: 200, pink: true }), 1], [hit(0.03, { bp: 700 }), 0.5], [grains(0.1, () => 150, wickerGrain), 0.3, 0.01]]),
  basketThud: () => mix(0.45, [[hit(0.07, { lp: 180, pink: true }), 1], [hit(0.015, { bp: 1400 }), 0.4], [grains(0.08, () => 150, wickerGrain), 0.25, 0.01]]),
  basketSettle: () => mix(0.6, [[hit(0.1, { lp: 220, pink: true }, 0.005), 1], [grains(0.25, (x) => 80 * (1 - x) + 10, wickerGrain), 0.4, 0.02]]),
  basketGrabThump: () => mix(0.4, [[hit(0.045, { lp: 220, pink: true }), 1], [hit(0.02, { bp: 900 }), 0.6]]),
  basketThunkStone: () => mix(0.8, [[hit(0.1, { lp: 200, pink: true }), 1], [hit(0.01, { bp: 1800 }), 0.6], [hit(0.004, { hp: 3500 }), 0.4], [grains(0.2, () => 120, wickerGrain), 0.3, 0.01]]),
  emberThud: () => mix(0.2, [[hit(0.03, { lp: 300 }), 1], [hit(0.01, { bp: 1000 }), 0.5]]),
  rockClack: () => mix(0.3, [[hit(0.008, { bp: 2000, q: 1.2 }), 1], [hit(0.003, { hp: 3500 }), 0.6], [hit(0.03, { lp: 300, pink: true }), 0.6]]),
  grassRoll: (e) => { const rg = rough(0.03); return mix(e.dur, [[noise(e.dur, (t, x) => rg(t) * fade(x, 0.1, 0.2), { lp: 250, pink: true }), 1], [scrape(e.dur, { hp: 2500 }, 0.1), 0.5]]); },
  bushRustle: () => mix(0.8, [[grains(0.7, (x) => 180 * (1 - x) + 20, leafGrain), 1], [noise(0.7, (t, x) => Math.exp(-x * 4), { hp: 2000 }), 0.4]]),
  bushSwish: () => noise(0.35, (t, x) => Math.sin(Math.PI * x), { bp: (x) => 1500 * Math.pow(2.7, x), q: 0.8 }),
  grassRustle: (e) => { const d = e.dur || 0.4; return mix(d, [[grains(d, (x) => 120 * Math.sin(Math.PI * x) + 10, grassGrain), 1], [noise(d, (t, x) => Math.sin(Math.PI * x), { hp: 2500 }), 0.4]]); },
  grassSlide: (e) => mix(e.dur, [[scrape(e.dur, { hp: 1500 }, 0.05), 1], [noise(e.dur, (t, x) => fade(x, 0.05, 0.4), { lp: 300, pink: true }), 0.6]]),
  wickerCreak: (e) => { const d = e.dur || 0.3; return grains(d, (x) => 50 + 40 * Math.sin(Math.PI * x), wickerGrain, (x) => Math.sin(Math.PI * x)); }, // irregular stick-slip, no steady rate
  softThump: () => hit(0.06, { lp: 250, pink: true }, 0.005),
  paperRustle: () => mix(0.5, [[hit(0.06, { bp: (x) => 1200 * Math.pow(3.3, x), q: 1.2 }, 0.0007, 0.25), 1],
    [grains(0.35, (x) => 60 * (1 - x) + 10, () => hit(0.004, { bp: 3500, q: 1.5 }, 0.0003, 0.02)), 0.5, 0.03]]),
  gust: (e) => noise(e.dur, (t, x) => Math.pow(Math.sin(Math.PI * x), 1.5), { bp: (x) => 500 * Math.pow(2.4, Math.sin(Math.PI * x)), q: 0.6, pink: true }),
  clothSnap: () => mix(0.3, [[hit(0.015, { hp: 1000 }, 0.0003), 1], [hit(0.04, { bp: 800 }), 0.6]]),
  clothFlap: (e) => grains(e.dur, () => 8, () => hit(0.03, { lp: 1000 }, 0.005, 0.12), (x) => fade(x, 0.1, 0.2)),
  clothWhump: () => mix(0.3, [[hit(0.06, { lp: 400 }, 0.002), 1], [hit(0.02, { hp: 1500 }), 0.5]]),
  butterflyFlutter: (e) => grains(e.dur, () => 25, () => hit(0.006, { hp: 1500 }, 0.002, 0.03)),
  whoosh: (e) => I.noiseSweep(e.dur, 400, 2000, { q: 0.8, pink: true }),
  streamSplash: () => { const rg = rough(0.006); return mix(1.0, [[noise(0.9, (t) => rg(t) * Math.min(1, t / 0.02) * Math.exp(-t / 0.3), { bp: 900, q: 0.7 }), 1],
    [noise(0.7, (t) => Math.min(1, t / 0.03) * Math.exp(-t / 0.2), { hp: 3000 }), 0.5]]); }, // soft attack: the land3 THUNK stays the onset
  breadTear: () => scrape(0.25, { hp: 1500 }, 0.01),
  breadCrunch: () => grains(0.15, (x) => 200 * (1 - x) + 20, grassGrain),
  dateTap: () => hit(0.006, { bp: 1200 }),
  cupPour: (e) => scrape(e.dur, { bp: (x) => 600 * Math.pow(2.3, x), q: 1.5 }, 0.05), // a cup filling: broad band rising, noise only
  cupSet: () => mix(0.1, [[hit(0.008, { bp: 1500 }), 1], [hit(0.02, { lp: 400 }), 0.5]]),
  lidSlide: () => scrape(0.3, { bp: 1800, q: 1.2 }),
};
// peak level per kind; a score `gain` scales it by gain² so the quiet bounces really are quiet
const PEAK = {
  appleThud: 0.5, appleClick: 0.4, appleTapShoe: 0.35, softTap: 0.25, pop: 0.45, patter: 0.15, footGrass: 0.18, footGrassFast: 0.2,
  footGrassSlow: 0.16, footPair: 0.22, footRoot: 0.25, stoneStep: 0.35, pebbleCrunch: 0.5, basketBump: 0.45, basketThud: 0.5,
  basketSettle: 0.35, basketGrabThump: 0.6, basketThunkStone: 0.95, emberThud: 0.3, rockClack: 0.6, grassRoll: 0.25, bushRustle: 0.5,
  bushSwish: 0.3, grassRustle: 0.2, grassSlide: 0.25, wickerCreak: 0.2, softThump: 0.3, paperRustle: 0.6, gust: 0.35, clothSnap: 0.6,
  clothFlap: 0.2, clothWhump: 0.55, butterflyFlutter: 0.08, whoosh: 0.3, streamSplash: 0.35, breadTear: 0.25, breadCrunch: 0.25,
  dateTap: 0.15, cupPour: 0.15, cupSet: 0.3, lidSlide: 0.2,
};

const fx = new Bus(N), hits = new Bus(N); // hits: the av sync hits, never ducked
// sync hits (score markers with sync 'av') open with an instant 2 ms full-band noise click, so `verify`
// finds their onset exactly on the event; other short hits within 0.25 s of one drop to 30 % (so a bounce's body can't swell inside verify's ±150 ms window)
const avT = Object.values(sc.markers).filter((m) => m && m.sync === 'av').map((m) => m.t);
const nearAv = (t, a = 0.25) => avT.some((m) => Math.abs(m - t) < a);
const SOFT_ONSET = ['streamSplash']; // already soft-attacked, keeps its level
for (const e of sfx) {
  const make = SND[e.kind];
  if (!make) throw new Error(`no sound for sfx kind "${e.kind}" at ${e.t}`);
  const isAv = avT.some((t) => Math.abs(t - e.t) < 0.001);
  let peak = PEAK[e.kind] * (e.gain ?? 1) ** 2;
  if (!isAv && !e.dur && !SOFT_ONSET.includes(e.kind) && nearAv(e.t)) peak *= 0.3;
  const pan = e.who === 'ember' ? 0.15 : e.who === 'dot' ? -0.2 : 0;
  const b = norm(make(e), peak);
  if (isAv) add(b, norm(hit(0.002, {}, 0.00002, 0.012), PEAK[e.kind] * 1.3));
  (isAv ? hits : fx).addMono(b, e.t, 1, pan);
}

// ---------- ambience: wind, grass, stream, birds (levels from score.amb, ducked under voices) ----------
const lvl = (ks) => { const a = new Float32Array(Math.ceil(DURATION * 100) + 1); for (let k = 0; k < a.length; k++) a[k] = U.keys(k / 100, ks); return (i) => a[Math.min(a.length - 1, Math.floor(i / SR * 100))]; };
const wind = new Bus(N), grass = new Bus(N), stream = new Bus(N), birds = new Bus(N);
{
  const wL = lvl(amb.wind), gL = lvl(amb.grass), sL = lvl(amb.stream);
  const ch = [0, 1].map((c) => ({ w: new Pink(31 + c), g: rng(41 + c), s: new Pink(51 + c), h: rng(61 + c), wb: new SVF(), gh: new OnePole(), gl: new SVF(), sb: new SVF(), sh: new OnePole() }));
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const gust = 0.55 + 0.45 * U.noise1(t * 0.12, 9);
    for (let c = 0; c < 2; c++) {
      const s = ch[c];
      const wd = s.wb.bp(s.w.next(), 450 + 350 * U.noise1(t * 0.2 + c, 5), 0.6) * gust;
      const gr = s.gl.lp(s.gh.hp(s.g(), 1500), 7000, 0.707) * gust * gust; // grass blades hissing with the wind
      // the stream: a band of noise whose centre babbles quickly, plus a thin high shimmer
      const st = s.sb.bp(s.s.next(), 900 + 500 * U.noise1(t * 3 + c * 7, 11), 1.2) * (0.7 + 0.3 * U.noise1(t * 5 + c, 13)) + s.sh.hp(s.h(), 3500) * 0.15;
      (c ? wind.R : wind.L)[i] = wd * wL(i);
      (c ? grass.R : grass.L)[i] = gr * gL(i);
      (c ? stream.R : stream.L)[i] = st * sL(i);
    }
  }
  // tiny bubbles in the stream: short noise blips, irregular, kept clear of the sync hits
  const r = rng(71);
  for (let t = 0.3; t < DURATION - 0.2; t += 0.03 + 0.12 * Math.abs(r())) {
    if (nearAv(t, 0.2)) continue;
    const c = 500 + 1200 * Math.abs(r());
    stream.addMono(norm(hit(0.008, { bp: (x) => c * Math.pow(1.5, x), q: 3 }, 0.002, 0.03), 0.05 * sL(Math.floor(t * SR))), t, 1, r() * 0.7);
  }
  const bL = lvl(amb.birds);
  for (const g of birdCalls) {
    const l = bL(Math.floor(g.t * SR)), b = bird(Math.round(g.t * 100)), end = g.t + b.length / SR;
    if (l > 0.01 && !avT.some((t) => t > g.t - 0.25 && t < end + 0.25)) birds.addMono(norm(b, 0.3), g.t, g.gain * l / 0.3, g.pan);
  }
}

// ---------- voices (Kokoro, male bible voices from the score) ----------
const VO = Voice.speak(vo.map((l) => ({ at: l.at, text: l.text, voice: l.voice, who: l.who, display: l.display, rate: l.rate })), { out, engine: 'kokoro', length: DURATION });
if (VO.engine !== 'kokoro') throw new Error(`voice engine is ${VO.engine}, not kokoro: activate ~/.kokoro-venv`);
// self-check: no hit lands on a spoken word (score.js owns timing; report, don't move)
for (const e of sfx) for (const l of VO.lines) if (e.t > l.t + 0.05 && e.t < l.end - 0.05) console.warn(`sfx ${e.kind} @${e.t} lands inside "${l.text}" (${l.t}–${l.end})`);

// ---------- mix ----------
MIX.duck([wind, grass, stream, birds], VO.bus, { depth: 0.45, release: 0.4 }); // ~ -5 dB while someone talks
MIX.duck([fx], VO.bus, { depth: 0.45, release: 0.3 }); // the av hits sit on their own bus and are not ducked (score keeps them 0.3 s clear of speech)
const stems = { fx, hits, voice: VO.bus, wind, grass, stream, birds }; // fx first: mixdown takes its length (N)
const GAIN = { hits: 0.6, voice: 1, wind: 1.0, grass: 0.3, stream: 0.6, birds: 1.0, fx: 0.6 };
const master = MIX.mixdown(stems, GAIN, { stemDir: process.env.STEMS ? out : null });
MIX.highpass(master, 22);
MIX.fadeOut(master, DURATION - 1.5, DURATION);
const M = MIX.master(master, parseFloat(process.env.DRIVE || '0.8'), undefined, { lufs: parseFloat(process.env.LUFS || '-14') });
MIX.writeWav(path.join(out, 'music.wav'), master);
console.log(`wrote out/music.wav (${DURATION.toFixed(2)}s, voice: ${VO.engine}, ${M.lufs.toFixed(1)} LUFS at drive ${M.drive.toFixed(2)})`);
