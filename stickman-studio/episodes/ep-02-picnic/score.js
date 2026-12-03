// THE SCORE — single source of truth for sound AND picture. Test episode for the three.js 3D pipeline.
// NO MUSIC (bible/halal.md): voice, surf and a wave splash only.
(function () {
  const node = typeof require !== 'undefined';
  const U = node ? require('./engine/util') : globalThis.U;

  const FPS = 30;
  const FORMAT = U.pickFormat('16:9');
  const [W, H] = U.formatSize(FORMAT);
  const SAFE = U.safeArea(W, H);
  const WIDE = W / H > 1.2;
  const DURATION = 5;

  const S = { short: [0, DURATION] };
  const ev = { waveIn: 0.8, salaam: 1.0, splash: 3.0 }; // the wave rolls in from waveIn and breaks on the shore at splash

  // ---------- voice (male only, bible voice) ----------
  const VOICE = { stick: 'am_michael' };
  const vo = [{ at: ev.salaam, text: 'Salaam! Easy day at the beach.', voice: VOICE.stick, who: 'stick' }];
  const voEnd = (l) => l.at + Math.max(0.7, l.text.split(/\s+/).length / 2.5 + 0.3); // estimate; real times in out/voice.json
  const subtitles = vo.map((l) => ({ t: l.at, end: voEnd(l), text: l.text, who: l.who }));

  const sfx = [{ t: ev.splash, kind: 'waveSplash' }];
  const markers = { salaam: ev.salaam, splash: { t: ev.splash, sync: 'av' } };
  const short = { start: 0, end: DURATION };

  const SCORE = { FPS, FORMAT, W, H, SAFE, WIDE, DURATION, S, ev, VOICE, vo, subtitles, sfx, markers, short, thumbnail: 3.1 };
  if (node) module.exports = SCORE; else globalThis.SCORE = SCORE;
})();
