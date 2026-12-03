// THE SOUNDTRACK — Stick's voice + surf + the wave splash, into out/music.wav. NO MUSIC (bible/halal.md):
// everything except the voice is filtered noise (no oscillators, no tones). Patterns from ep-01's song.js.
//   node song.js     (STEMS=1 also writes out/stem-*.wav; masters to -14 LUFS unless LUFS=… says otherwise)
const path = require('path');
const { SR, Bus, rng, Pink, SVF, OnePole } = require('./engine/audio/dsp');
const MIX = require('./engine/audio/mix');
const Voice = require('./engine/audio/voice');
const U = require('./engine/util');
const sc = require('./score');
const { DURATION, vo, sfx, ev } = sc;

const N = Math.ceil(DURATION * SR);
const out = path.join(__dirname, 'out');
const buf = (sec) => new Float32Array(Math.max(1, Math.ceil(sec * SR)));
let SEED = 300;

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
const hit = (tau, band, a = 0.0007, len = tau * 6) => noise(len, (t) => Math.min(1, t / a) * Math.exp(-t / tau), band);
const add = (dst, src, at = 0, g = 1) => { const j = Math.round(at * SR); for (let i = 0; i < src.length && j + i < dst.length; i++) dst[j + i] += src[i] * g; return dst; };
const norm = (b, peak) => { let m = 1e-9; for (const v of b) m = Math.max(m, Math.abs(v)); for (let i = 0; i < b.length; i++) b[i] *= peak / m; return b; };
const mix = (len, parts) => parts.reduce((o, [b, g = 1, at = 0]) => add(o, norm(b, g), at), buf(len));
const rough = (step = 0.004) => { const r = rng(SEED++); let v = 1, next = 0; return (t) => { if (t >= next) { v = 0.35 + 0.65 * Math.abs(r()); next = t + step; } return v; }; };

// ---------- the splash: crash body + spray + wash up the sand ----------
const SND = {
  waveSplash: () => { const rg = rough(0.006); return mix(2.0, [
    [hit(0.09, { lp: 9000 }), 1], // the slap
    [hit(0.45, { lp: 2500, pink: true }, 0.002), 0.8], // the crash body
    [hit(0.35, { lp: 160, pink: true }, 0.003), 0.6], // the thump of water
    [noise(1.4, (t) => rg(t) * Math.min(1, t / 0.03) * Math.exp(-t / 0.45), { bp: 1100, q: 0.7 }), 0.5, 0.05], // spray
    [noise(1.6, (t, x) => Math.min(1, t / 0.3) * (1 - x), { hp: 3000, lp: 8000 }), 0.25, 0.3], // foam fizz up the sand
  ]); },
};
const PEAK = { waveSplash: 0.9 };

const fx = new Bus(N);
const avT = Object.values(sc.markers).filter((m) => m && m.sync === 'av').map((m) => m.t);
for (const e of sfx) {
  const b = norm(SND[e.kind](e), PEAK[e.kind]);
  // sync hits open with a 2 ms full-band noise click so `verify` finds the onset exactly on the event
  if (avT.some((t) => Math.abs(t - e.t) < 0.001)) add(b, norm(hit(0.002, {}, 0.00002, 0.012), PEAK[e.kind] * 1.3));
  fx.addMono(b, e.t, 1, 0.35); // the wave breaks screen-right
}

// ---------- surf: low wash breathing slowly, plus a hiss as the wave rolls in (no swell INTO the hit) ----------
const surf = new Bus(N);
{
  const ch = [0, 1].map((c) => ({ p: new Pink(11 + c), q: new Pink(21 + c), lo: new SVF(), hi: new OnePole() }));
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const swell = 0.55 + 0.45 * U.noise1(t * 0.3, 3);
    // the approaching wave: louder from waveIn, then pulled back 0.25 s before the break so the hit is a clean onset
    const roll = U.clamp((t - ev.waveIn) / (ev.splash - ev.waveIn - 0.25)) * (t < ev.splash - 0.25 ? 1 : Math.max(0.15, 1 - (t - ev.splash + 0.25) / 0.1));
    const fade = Math.min(1, t / 0.3);
    for (let c = 0; c < 2; c++) {
      const s = ch[c];
      const lo = s.lo.lp(s.p.next(), 300 + 500 * swell, 0.707);
      const hi = s.hi.hp(s.q.next(), 2200) * swell * (0.4 + 0.6 * roll);
      (c ? surf.R : surf.L)[i] = (lo * (0.7 + 0.2 * roll) + hi * 0.5) * fade;
    }
  }
}

// ---------- voice (Kokoro, male bible voice from the score) ----------
const VO = Voice.speak(vo.map((l) => ({ at: l.at, text: l.text, voice: l.voice, who: l.who })), { out, engine: 'kokoro', length: DURATION });
if (VO.engine !== 'kokoro') throw new Error(`voice engine is ${VO.engine}, not kokoro: activate ~/.kokoro-venv`);
for (const e of sfx) for (const l of VO.lines) if (e.t > l.t + 0.05 && e.t < l.end - 0.05) console.warn(`sfx ${e.kind} @${e.t} lands inside "${l.text}" (${l.t}–${l.end})`);

// ---------- mix ----------
MIX.duck([surf], VO.bus, { depth: 0.5, release: 0.4 });
const stems = { fx, voice: VO.bus, surf };
const GAIN = { voice: 1, surf: 0.45, fx: 0.6 };
const master = MIX.mixdown(stems, GAIN, { stemDir: process.env.STEMS ? out : null });
MIX.highpass(master, 22);
MIX.fadeOut(master, DURATION - 0.6, DURATION);
const M = MIX.master(master, parseFloat(process.env.DRIVE || '0.8'), undefined, { lufs: parseFloat(process.env.LUFS || '-14') });
MIX.writeWav(path.join(out, 'music.wav'), master);
console.log(`wrote out/music.wav (${DURATION.toFixed(2)}s, voice: ${VO.engine}${M.lufs !== undefined ? `, ${M.lufs.toFixed(1)} LUFS at drive ${M.drive.toFixed(2)}` : ''})`);
