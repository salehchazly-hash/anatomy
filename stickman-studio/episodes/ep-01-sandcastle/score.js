// THE SCORE — the single source of truth for sound AND picture.
// Episode 1, "Stick Builds a Sandcastle". NO MUSIC (bible/halal.md): the clock below is only a timing
// grid (120 BPM, 1 bar = 2 s, bar n starts at 2n s) so cuts land on bar lines. Every visual beat is an
// event here; song.js builds voice + ambience + SFX from the very same events.
(function () {
  const node = typeof require !== 'undefined';
  const U = node ? require('./engine/util') : globalThis.U;
  const MU = node ? require('./engine/music') : globalThis.MUSIC;
  const { makeClock } = MU;

  const FPS = 30;
  const FORMAT = U.pickFormat('16:9');
  const [W, H] = U.formatSize(FORMAT);
  const SAFE = U.safeArea(W, H);
  const WIDE = W / H > 1.2;
  const clock = makeClock({ bpm: 120, offset: 0 }); // timing grid only: T(bar, beat), 1 beat = 0.5 s
  const { T, BEAT } = clock;
  const DURATION = T(56, 2); // 113 s: script's 112 s, plus a full 3 s end card from 110 s

  // ---------- sections (one per script scene; all boundaries on bar lines) ----------
  const S = {
    hook: [0, T(5)], //       0–10   spade THUNK, the plan
    wreck1: [T(5), T(11)], // 10–22  one tower, small wave
    wreck2: [T(11), T(19)], // 22–38 four towers, bigger wave, crab
    wreck3: [T(19), T(30)], // 38–60 the BIG one, giant wave, TIDE sign
    turn: [T(30), T(38)], //   60–76  Dot shows the shell line
    payoff: [T(38), T(50)], // 76–100 build above, moat holds
    button: [T(50), T(55)], // 100–110 "Easy.", freeze, seagull
    endCard: [T(55), DURATION], // 110–113 Stick and Dot wave
  };

  // ---------- shots: cuts (on bar lines) and camera moves ----------
  const shots = [
    { t: 0, name: 'spadeClose', note: 'low close on the spade' },
    { t: T(1), name: 'pullBack', move: [T(1), T(2)], note: 'pull back to wide: sea bottom right, shell line + Dot top left' },
    { t: T(5), name: 'waterlineWide', note: 'locked-off wide at the waterline' },
    { t: T(13), name: 'buildInsert', note: 'close insert on the bucket-thump build' },
    { t: T(14), name: 'waterlineWide' },
    { t: T(16), name: 'pushStick', move: [T(16), T(17)], note: 'push in on Stick dripping' },
    { t: T(19), name: 'waterlineWide' },
    { t: T(25), name: 'dotFar', note: 'Dot far up the beach lifts TIDE sign (own vertical shot in 9:16)' },
    { t: T(26), name: 'lowWave', note: 'low angle: Stick on the bucket, wave rising behind' },
    { t: T(28), name: 'aftermathWide' },
    { t: T(29), name: 'snapZoom', move: [T(29), T(29, 0.4)], note: 'snap zoom on Stick in the puddle, lands on the sign rustle' },
    { t: T(30), name: 'twoShot', move: [T(30), T(38)], note: 'medium two-shot, slow push in' },
    { t: T(38), name: 'payoffWide', note: 'tight wide on the build above the shell line (characters >= 35% of frame)' },
    { t: T(43), name: 'seaComing', note: 'low shot: the sea coming in toward the castle' },
    { t: T(44), name: 'moatClose', note: 'close on the channel and moat: fills, stops on the soft slap (90.5)' },
    { t: T(46), name: 'cheerMedium', note: 'medium on the cheer' },
    { t: T(48), name: 'payoffWide' },
    { t: T(50), name: 'buttonWide' },
    { t: T(52), name: 'pushTower', move: [T(52), T(53)], note: 'push in on the top tower' },
    { t: T(55), name: 'endCard' },
  ];

  // ---------- seeded helpers ----------
  const rng = U.mulberry32(1101);
  const jit = (a) => (rng() * 2 - 1) * a;
  // pitter-patter / clicks / pokes: steps from t0 to t1 every `gap` s, slightly uneven (seeded)
  const steps = (kind, t0, t1, gap, extra = {}) => {
    const out = [];
    for (let t = t0; t < t1 - 1e-6; t += gap) out.push({ t: +(t + (t === t0 ? 0 : jit(gap * 0.15))).toFixed(3), kind, ...extra });
    return out;
  };

  // ---------- named moments (all times in seconds) ----------
  const ev = {
    // 1 hook
    thunk: 0.2, stickFoot: 0.4, emberLand: 0.8, hookHiss: 1.2, hissTouchSpade: 1.8, unroll: 5.0, planUp: 5.8,
    // 2 wreck 1
    easy1: 10.0, flip1: T(5, 2), lift1: 11.5, emberPats: 13.5, bow: 15.0, wave1: 17.0, slump1: T(9), emberSlump: 18.5, shrug: 20.0,
    // 3 wreck 2
    easy2: 22.0, build2: [T(12), T(12, 2), T(13), T(13, 2), T(14)], flag2: T(14, 2), hips: 29.5,
    wave2Rise: 31.0, crash2: T(16), drip: 33.5, bang2: 33.5, crab: [35.0, 37.4],
    // 4 wreck 3
    easy3a: 38.0, build3: [T(20), T(23, 0.5)], emberTrip: 44.25, bucketUp: 46.5, flag3: 47.0, easy3b: 48.5,
    tideSign1: T(25, 1), waveAway: T(26), rumble: T(26), drawBack: [T(26), T(26, 3)], giantRise: [T(26, 2), T(27, 2)],
    oh: 54.0, crash3: T(27, 2), bucketHead: T(28), hush: 57.0, raft: [57.0, 59.5], tideSign2: T(29),
    // 5 turn
    calm: T(30), bucketOff: 60.5, pokes: 62.0, dotWalk: [64.0, 65.5], dotSits: 65.5, point: 66.0,
    moatCircle: [70.5, 71.5], moatChannel: [71.5, 72.2], idea: 75.6,
    // 6 payoff
    together: 76.0, nod: 77.0, build6: [T(39), T(40), T(41), T(42)], stepBack: T(43), sleeve: 86.5,
    wave4Rise: 87.5, wave4Arrive: 88.5, moatFill: [89.2, 90.5], waterStops: 90.5, towerDrip: 91.0,
    cheer: T(46), emberHops: [T(46), T(46, 0.8), T(46, 1.6)], alhamdulillah: 93.5, lesson: 95.5,
    // 7 button
    lean: T(50), easy4: 101.0, freeze: T(51), gullCall: 102.5, relax: 104.5, gullFlapsIn: 104.9, gullLand: 105.5,
    turnToGull: 107.0, gullHopOff: 107.5, seagullSign: T(54), emberRebuild: [T(54, 2), T(55)], endCard: T(55),
  };

  // ---------- voice (male only, bible voices; ~2.5 words/s, never overlapping) ----------
  const VOICE = { stick: 'am_michael', dot: 'bm_lewis', narrator: 'bm_george' };
  const line = (at, who, text, display) => ({ at, text, voice: VOICE[who], who, ...(display ? { display } : {}) });
  const vo = [
    line(1.5, 'narrator', 'Once, on a windy beach, Stick had a plan.'),
    line(7.0, 'stick', 'The biggest castle. Ever.'),
    line(ev.easy1, 'stick', 'Easy.'),
    line(ev.easy2, 'stick', 'Okay. Bigger. Easy.'),
    line(ev.easy3a, 'stick', 'Fine. The big one.', 'Fine. The BIG one.'),
    line(ev.easy3b, 'stick', 'Easy.'),
    line(ev.oh, 'stick', 'Oh.', '…Oh.'),
    line(67.0, 'dot', 'See the shells? The sea stops there.'),
    line(72.5, 'dot', 'Build above. Dig a moat. Wait.'),
    line(ev.together, 'stick', 'Together?'),
    line(ev.alhamdulillah, 'stick', 'Alhamdulillah!'),
    line(ev.lesson, 'narrator', 'Big plans are good. Knowing where the sea stops is better.'),
    line(ev.easy4, 'stick', 'Easy.'),
  ];
  // estimated end (real word times come from out/voice.json): 2.5 words/s + a breath, min 0.7 s
  const voEnd = (l) => l.at + Math.max(0.7, l.text.split(/\s+/).length / 2.5 + 0.3);
  const subtitles = vo.map((l) => ({ t: l.at, end: voEnd(l), text: l.display || l.text, who: l.who }));

  // ---------- waves (each bigger than the last; impact = the hit) ----------
  const waves = [
    { name: 'hookHiss', size: 0.15, rise: ev.hookHiss, impact: ev.hissTouchSpade, retreat: 2.4 },
    { name: 'wreck1', size: 0.3, rise: 16.2, impact: ev.wave1, retreat: ev.slump1 }, // tower slumps as it pulls back
    { name: 'wreck2', size: 0.6, rise: ev.wave2Rise, impact: ev.crash2, retreat: 34.0, soak: 'knees' },
    { name: 'wreck3', size: 1.0, rise: ev.giantRise[0], impact: ev.crash3, retreat: ev.hush, drawBack: ev.drawBack },
    { name: 'moat', size: 0.7, rise: ev.wave4Rise, impact: ev.wave4Arrive, fill: ev.moatFill, stop: ev.waterStops, retreat: 92.0 },
  ];

  // ---------- every sound/picture hit, sorted ----------
  // kind names are for song.js (sound) and film.js (picture); none is a tune.
  const sfx = [
    // 1 hook
    { t: ev.thunk, kind: 'spadeThunk' }, { t: ev.stickFoot, kind: 'footSand' }, { t: ev.emberLand, kind: 'pop', who: 'ember' },
    { t: ev.hookHiss, kind: 'waveHiss', dur: 1.2 }, { t: ev.unroll, kind: 'paperCrinkle', dur: 0.8 },
    { t: 9.0, kind: 'tap', who: 'ember' }, { t: 9.4, kind: 'tap', who: 'ember' }, // two hops, scrap of paper
    // 2 wreck 1
    { t: 10.65, kind: 'spadeScrape', dur: 0.12 }, { t: 10.77, kind: 'sandPour', dur: 0.2 },
    { t: ev.flip1, kind: 'bucketThump' }, { t: ev.lift1, kind: 'bucketSuck' },
    ...steps('patter', ev.emberPats, 14.3, 0.12, { who: 'ember' }),
    { t: ev.wave1, kind: 'waveWash', dur: 1.5, size: 0.3 }, { t: ev.slump1, kind: 'sandSlump', dur: 1.0 },
    { t: ev.emberSlump, kind: 'pop', who: 'ember' },
    // 3 wreck 2: each tower lands on a thump
    ...ev.build2.map((t, i) => ({ t, kind: i === 4 ? 'spadeScrape' : 'bucketThump', what: i === 4 ? 'wall' : `tower${i + 1}` })),
    { t: ev.flag2, kind: 'tap', what: 'flag' },
    { t: ev.wave2Rise, kind: 'surfRoar', dur: 1.0, size: 0.6 }, { t: ev.crash2, kind: 'waveCrash', size: 0.6 },
    { t: ev.crash2 + 0.1, kind: 'waveWash', dur: 2.0, size: 0.6 }, { t: ev.crash2 + 0.2, kind: 'sandSlump', dur: 0.8 },
    ...steps('drip', ev.drip, 35.0, 0.35), { t: ev.bang2, kind: 'pop', what: '!' },
    ...steps('crabClick', ev.crab[0], ev.crab[1], 0.16),
    // 4 wreck 3: faster montage, one thump per beat (40–46 s; the 46.5 thump is bucketUp)
    ...steps('bucketThump', ev.build3[0], ev.build3[1], BEAT).map((e, i) => ({ ...e, what: ['tower', 'tower', 'bridge', 'tower', 'spiral', 'tower', 'wall'][i % 7] })),
    { t: ev.emberTrip, kind: 'pop', who: 'ember', what: 'trip' },
    { t: ev.bucketUp, kind: 'bucketThump', what: 'upturned bucket' }, { t: ev.flag3, kind: 'tap', what: 'final flag' },
    { t: ev.tideSign1, kind: 'paperRustle', what: 'TIDE sign' }, { t: ev.waveAway, kind: 'whoosh', what: 'wave away' },
    { t: ev.rumble, kind: 'seaRumble', dur: 3.0 }, { t: ev.rumble + 0.3, kind: 'wingFlaps', dur: 1.2, what: 'gulls scatter' },
    { t: ev.giantRise[0], kind: 'surfRoar', dur: 2.0, size: 1.0 },
    { t: ev.crash3, kind: 'waveCrash', size: 1.0 }, { t: ev.crash3 + 0.1, kind: 'waveWash', dur: 2.0, size: 1.0 },
    { t: ev.bucketHead, kind: 'bucketThunk', what: 'bucket on head' },
    { t: ev.hush, kind: 'foamDrain', dur: 3.0 }, { t: ev.tideSign2, kind: 'paperRustle', what: 'TIDE sign again' },
    // 5 turn
    { t: ev.bucketOff, kind: 'splash', what: 'water pours from bucket' },
    ...steps('spadePoke', ev.pokes, 64.0, 0.75),
    ...steps('footSand', ev.dotWalk[0], ev.dotWalk[1], 0.38, { who: 'dot' }), { t: ev.dotSits, kind: 'sitSand' },
    { t: ev.moatCircle[0], kind: 'fingerScratch', dur: 1.0 }, { t: ev.moatChannel[0], kind: 'fingerScratch', dur: 0.7 },
    { t: ev.idea, kind: 'pop', what: '!' },
    // 6 payoff: one action every 2 s
    { t: ev.build6[0], kind: 'spadeScrape', dur: 0.8, who: 'dot', what: 'moat' },
    { t: ev.build6[1], kind: 'bucketThump', who: 'stick', what: 'tower' },
    ...steps('patter', ev.build6[2], ev.build6[2] + 0.9, 0.12, { who: 'ember', what: 'wall' }),
    { t: ev.build6[3], kind: 'bucketThump', who: 'stick', what: 'tower' },
    { t: ev.wave4Rise, kind: 'surfRoar', dur: 1.0, size: 0.7 }, { t: ev.wave4Arrive, kind: 'waveWash', dur: 1.0, size: 0.7 },
    { t: ev.moatFill[0], kind: 'gurgle', dur: ev.moatFill[1] - ev.moatFill[0] }, { t: ev.waterStops, kind: 'softSlap' },
    { t: ev.towerDrip, kind: 'drip' },
    ...ev.emberHops.map((t) => ({ t, kind: 'pop', who: 'ember', what: 'hop' })),
    // 7 button
    { t: ev.gullCall, kind: 'gullCall' }, { t: ev.gullFlapsIn, kind: 'wingFlaps', dur: 0.6 },
    { t: ev.gullLand, kind: 'sandCrunch', what: 'top tower squashed' }, { t: ev.gullLand + 0.1, kind: 'sandTrickle', dur: 1.0 },
    { t: ev.gullHopOff, kind: 'wingFlaps', dur: 0.5 }, { t: ev.seagullSign, kind: 'paperRustle', what: 'SEAGULL sign' },
    ...steps('patter', ev.emberRebuild[0], ev.emberRebuild[1], 0.12, { who: 'ember' }),
  ].sort((a, b) => a.t - b.t);

  // ---------- ambience: levels 0..1 as keyframes [t, level] (read with U.keys) ----------
  const amb = {
    surf: [[0, 0.5], [50, 0.5], [52, 0.65], [54.8, 0.9], [57, 0.15], [60, 0.35], [102, 0.25], [110, 0.3], [DURATION, 0.3]],
    wind: [[0, 0.35], [52, 0.35], [54, 0.7], [56.5, 0.6], [57, 0.1], [60, 0.25], [DURATION, 0.25]],
    gulls: [[0, 0.3], [52, 0.3], [53, 0], [60, 0], [64, 0.15], [101, 0.15], [102, 0], [110, 0.1], [DURATION, 0.1]],
  };
  // distant gull calls inside the gull regions (seeded; the button's single call is in sfx)
  const gullCalls = [];
  for (let t = 2.5; t < 50; t += 4 + rng() * 4) gullCalls.push({ t: +t.toFixed(2), pan: +(rng() * 1.6 - 0.8).toFixed(2), gain: +(0.4 + rng() * 0.4).toFixed(2) });
  for (let t = 65; t < 100; t += 6 + rng() * 5) gullCalls.push({ t: +t.toFixed(2), pan: +(rng() * 1.6 - 0.8).toFixed(2), gain: +(0.3 + rng() * 0.3).toFixed(2) });

  // ---------- markers (`render.js stills @name`); sync 'av' = a real hit ----------
  const markers = {
    thunk: { t: ev.thunk, sync: 'av' },
    emberLand: { t: ev.emberLand, sync: 'av' },
    plan: ev.planUp,
    easy1: ev.easy1,
    flip1: { t: ev.flip1, sync: 'av' },
    slump1: { t: ev.slump1 }, // a slow slump by design, not a hit: named for review, not sync-checked
    easy2: ev.easy2,
    tower1: { t: ev.build2[0], sync: 'av' },
    crash2: { t: ev.crash2, sync: 'av' },
    crab: ev.crab[0],
    easy3: ev.easy3a,
    flag3: { t: ev.flag3, sync: 'av' },
    tide1: { t: ev.tideSign1, sync: 'av' },
    oh: ev.oh,
    crash3: { t: ev.crash3, sync: 'av' },
    bucketHead: { t: ev.bucketHead, sync: 'av' },
    tide2: { t: ev.tideSign2, sync: 'av' },
    turn: ev.calm,
    point: ev.point,
    moat: ev.moatCircle[0],
    idea: { t: ev.idea, sync: 'av' },
    together: ev.together,
    waterStops: { t: ev.waterStops, sync: 'av' },
    cheer: ev.cheer,
    alhamdulillah: ev.alhamdulillah,
    easy4: ev.easy4,
    freeze: { t: ev.freeze, sync: 'v' },
    gullLand: { t: ev.gullLand, sync: 'av' },
    seagullSign: { t: ev.seagullSign, sync: 'av' },
    endCard: ev.endCard,
  };
  const thumbnail = 54.6; // Stick on tiptoe on the bucket, giant wave towering, "!" beside his head
  const short = { start: T(5), end: T(30) }; // 10–60 s: three "Easy."s, three waves, TIDE punchline
  const endText = { t: ev.endCard, title: 'Stick Builds a Sandcastle' };

  // self-check: voice lines never overlap; everything sits inside the film
  vo.forEach((l, i) => { if (vo[i + 1] && voEnd(l) > vo[i + 1].at) throw new Error(`vo overlap: "${l.text}" runs into "${vo[i + 1].text}"`); });
  for (const [k, v] of Object.entries(markers)) { const t = typeof v === 'number' ? v : v.t; if (!(t >= 0 && t < DURATION)) throw new Error(`marker ${k} out of range`); }
  if (sfx.some((e) => !(e.t >= 0 && e.t < DURATION))) throw new Error('sfx event out of range');

  const SCORE = { FPS, FORMAT, W, H, SAFE, WIDE, DURATION, clock, T, BEAT, S, shots, ev, VOICE, vo, subtitles, waves, sfx, amb, gullCalls, markers, short, thumbnail, endText };
  if (node) module.exports = SCORE; else globalThis.SCORE = SCORE;
})();
