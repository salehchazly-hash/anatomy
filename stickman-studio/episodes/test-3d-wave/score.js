// THE SCORE for the 3D test "Stick waving on the beach". No music (bible/halal.md).
(function () {
  const FPS = 30;
  const DURATION = 5;
  const FORMAT = '16:9';
  const vo = [{ at: 1.0, text: 'Salaam! Easy day at the beach.', voice: 'am_michael', who: 'stick' }];
  // calm surf: the shoreline breathes in and out; size = reach in metres, period in s
  const waves = [{ name: 'surf', size: 0.6, period: 2.5, phase: 0 }];
  const wave = { who: 'stick', arm: 'right', start: 0.4, end: 4.6 };
  const short = { start: 0, end: 5 };
  const markers = { open: 0, line: 1.0, waveMid: 3.0, end: 4.6 };
  const SCORE = { FPS, DURATION, FORMAT, vo, waves, wave, short, markers };
  if (typeof module !== 'undefined') module.exports = SCORE; else globalThis.SCORE = SCORE;
})();
