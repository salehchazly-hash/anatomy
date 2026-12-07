// THE SCORE — Episode 2, "The Picnic" (3D, three.js). Single source of truth for sound AND picture.
// NO MUSIC (bible/halal.md): the clock is only a timing grid (120 BPM, 1 bar = 2 s, bar n starts at 2n s) so
// cuts land on bar lines. The basket's rolls are exported as path data: the 3D film moves the basket from
// it and song.js puts a thud on every bounce, so picture and sound share one source.
(function () {
  const node = typeof require !== 'undefined';
  const U = node ? require('./engine/util') : globalThis.U;
  const MU = node ? require('./engine/music') : globalThis.MUSIC;

  const FPS = 30;
  const FORMAT = U.pickFormat('16:9');
  const [W, H] = U.formatSize(FORMAT);
  const SAFE = U.safeArea(W, H);
  const WIDE = W / H > 1.2;
  const clock = MU.makeClock({ bpm: 120, offset: 0 }); // timing grid only
  const { T, BEAT } = clock;
  const DURATION = T(50); // 100 s: 97 s of story + a 3 s end card

  // ---------- sections (one per script scene; boundaries on bar lines) ----------
  const S = {
    hook: [0, T(5)], //        0–10   apple rolls to Stick's shoe
    roll1: [T(5), T(13)], //   10–26  pebble, basket into the bush
    roll2: [T(13), T(22)], //  26–44  gust, basket to the stream's edge
    roll3: [T(22), T(31)], //  44–62  butterfly, basket flies onto the stepping stone
    turn: [T(31), T(37)], //   62–74  "It has two handles."
    payoff: [T(37), T(45)], // 74–90  carry together, share fairly, Bismillah
    button: [T(45), T(48, 2)], // 90–97 Ember rolls down on purpose
    endCard: [T(48, 2), DURATION], // 97–100
  };

  // ---------- the hill (world units; the 3D film owns the exact geometry) ----------
  // h runs along the zigzag path: 0 = under the tree at the top, 1 = the stream's near edge at the bottom.
  const hill = {
    top: [0, 8, -30], streamZ: 0, lengthM: 30,
    landmarks: { tree: 0, lastStep: 0.04, dot: 0.02, roll2Start: 0.25, bush: 0.82, roll1Start: 0.67, pebble: 0.67, launchRock: 0.86, streamEdge: 1.0, steppingStone: 1.06, foot: 0.98 },
  };

  // ---------- seeded helpers ----------
  const rng = U.mulberry32(2202);
  const jit = (a) => (rng() * 2 - 1) * a;
  const r3 = (x) => +x.toFixed(3);

  // a roll along the slope: s = 0 at the top of this roll's path, 1 at the bottom.
  // keys sampled every 0.1 s from an easing (the 3D film lerps between them);
  // bounces = the times the basket touches down (each one is a thud in song.js).
  function roll(name, { from, to, t0, t1, easeFn, bounceAt, rocks = [], extra = {} }) {
    const s = (t) => easeFn(U.clamp((t - t0) / (t1 - t0)));
    const keys = [];
    for (let t = t0; t < t1 - 1e-6; t += 0.1) keys.push({ t: r3(t), s: r3(s(t)) });
    keys.push({ t: r3(t1), s: 1 });
    const bounces = bounceAt.map((t) => {
      const rock = rocks.find((r) => Math.abs(r.t - t) < 1e-6);
      return { t: r3(t), s: r3(s(t)), h: r3(from + (to - from) * s(t)), kind: rock ? 'rockClack' : 'basketThud', hop: rock ? rock.hop : 0.15 };
    });
    return { name, from, to, t0, t1, keys, bounces, ...extra };
  }
  // bounce times whose gaps shrink (speeding up) or grow, ending before t1
  function gaps(t0, t1, first, factor, min = 0.09) {
    const out = [];
    let t = t0, g = first;
    while (t < t1 - 0.02) { out.push(r3(t + (out.length ? jit(0.02) : 0))); t += g; g = Math.max(min, g * factor); }
    return out;
  }

  // ---------- named moments (seconds) ----------
  const ev = {
    // 1 hook
    appleThuds: [0.2, 0.75, 1.25], appleRock: 1.6, appleStop: 2.2, applePick: 6.5, appleOnTop: 7.4, doveWave: 8.4,
    // 2 roll 1
    emberOn1: 10.0, easy1: 11.0, climb1: [12.0, 16.0], pebble: 16.0, wobble: [16.0, 16.8], drop1: 16.8,
    roll1: [16.8, 20.2], bush: 20.2, emberPop1: 21.0, jog1: [23.0, 24.5], lift1: 24.6,
    // 3 roll 2
    blanketOn: 26.2, bottleOn: 26.6, oneTrip: 27.0, emberOn2: 29.5, climb2: [29.4, 31.8], dotSign1: T(16), gotIt: 33.5,
    gust: 35.0, blanketSnap: 35.3, spin: [35.3, 36.8], drop2: 37.0, roll2: [37.0, 41.0], rocks2: [38.4, 39.2], bushPass: 39.8,
    teeter: [40.6, 41.0], settle2: 41.0, run2: [42.5, 43.7], capeOff: 43.8,
    // 4 roll 3
    balanced: 44.0, emberOn3: 45.0, slowSteady: 46.0, climb3: [47.6, 53.0], lastStep: 53.0, madeIt: 53.9,
    butterfly: [55.05, 55.25], butterflyLand: 55.25, sways: [55.55, 55.85, 56.15], tip: 56.4, roll3: [56.4, 58.4],
    launch: 57.4, air: [57.4, 58.4], land3: 58.4, slide: [56.9, 59.6], slideStop: 59.6, leaf: [60.3, 61.7], leafLand: 61.7, dotSigh: 60.8,
    // 5 turn
    dotWalk: [62.5, 65.3], stoneStep: 65.5, basketLift: 66.0, twoHandles: 67.0, sitUp: 69.0, leafOff: 69.2,
    oneEach: 70.5, nod: 71.8, takeHandle: 72.0, emberApple: 72.3,
    // 6 payoff
    climbTogether: [74.0, 78.6], blanketFlick: T(39, 2), bread: [80.6, 81.0], dates: [81.3, 82.1], pours: [82.3, 82.8, 83.3],
    appleToEmber: 83.7, bismillahStick: 84.1, bismillahDot: 84.97, eat: [85.8, 86.4], lesson: 87.0,
    // 7 button
    emberOn4: 90.6, creep: [90.7, 91.15], grab: 91.2, emberSlide: 92.5, tumble: [92.7, 94.7], emberStar: 95.0,
    emberClimb: [95.3, 95.6], rollAgain: [95.9, 96.35], dotSign2: 96.5, endCard: T(48, 2),
  };

  // ---------- rolls (path data for the 3D film; bounces drive the thuds) ----------
  const { ease } = U;
  const rolls = {
    apple: roll('apple', { from: 0.9, to: 0.98, t0: 0, t1: ev.appleStop, easeFn: (u) => ease.outQuad(u), bounceAt: [...ev.appleThuds, ev.appleRock],
      rocks: [{ t: ev.appleRock, hop: 0.25 }], extra: { object: 'apple', stopOn: 'stickShoe' } }),
    roll1: roll('roll1', { from: hill.landmarks.roll1Start, to: hill.landmarks.bush, t0: ev.drop1, t1: ev.bush, easeFn: (u) => Math.pow(u, 1.25),
      bounceAt: gaps(17.5, ev.bush, 0.38, 0.97), extra: { object: 'basket', rider: 'ember', endsIn: 'bush' } }),
    roll2: roll('roll2', { from: hill.landmarks.roll2Start, to: hill.landmarks.streamEdge, t0: ev.drop2, t1: ev.settle2, easeFn: (u) => ease.inOutQuad(u),
      bounceAt: [...gaps(ev.drop2, 40.5, 0.32, 0.88, 0.14).filter((t) => ev.rocks2.every((r) => Math.abs(r - t) > 0.12)), ...ev.rocks2].sort((a, b) => a - b),
      rocks: ev.rocks2.map((t) => ({ t, hop: 0.6 })), extra: { object: 'basket', rider: 'ember', riderSpin: true, teeter: ev.teeter, endsAt: 'streamEdge' } }),
    roll3: roll('roll3', { from: hill.landmarks.lastStep, to: hill.landmarks.steppingStone, t0: ev.tip, t1: ev.land3,
      // tumbles faster and faster down the hill, then flies from the launch rock to the stepping stone
      easeFn: (u) => (u < 0.5 ? 0.85 * ease.inQuad(u / 0.5) : 0.85 + 0.15 * ((u - 0.5) / 0.5)),
      bounceAt: [...gaps(ev.tip + 0.1, ev.launch - 0.05, 0.3, 0.8, 0.09), ev.launch], rocks: [{ t: ev.launch, hop: 2.5 }],
      extra: { object: 'basket', rider: 'ember', riderSpin: true, air: ev.air, landsUpright: true, landsOn: 'steppingStone' } }),
    ember: roll('ember', { from: 0.0, to: 1.0, t0: ev.emberSlide, t1: ev.tumble[1], easeFn: (u) => ease.inQuad(Math.min(1, u * 1.05)) * 0.6 + u * 0.4,
      bounceAt: gaps(ev.tumble[0], ev.tumble[1], 0.26, 0.98, 0.2), extra: { object: 'ember', endOverEnd: true, again: { t0: ev.rollAgain[0], t1: ev.rollAgain[1], from: 0.94, to: 1.0 } } }),
  };
  rolls.roll3.keys.forEach((k) => { if (k.t > ev.launch) k.y = r3(4 * 2.5 * ((k.t - ev.launch) / (ev.land3 - ev.launch)) * (1 - (k.t - ev.launch) / (ev.land3 - ev.launch))); }); // height above the slope in the air (m)
  // where the rocks are along the hill (the picture places them so the clacks line up)
  const rocks = Object.values(rolls).flatMap((r) => r.bounces.filter((b) => b.kind === 'rockClack').map((b) => ({ roll: r.name, h: b.h, t: b.t })));

  // ---------- voice (male only, bible voices; script.md "Narration v2 (fast)": rate in Kokoro words per minute) ----------
  const VOICE = { stick: 'am_michael', dot: 'bm_lewis', narrator: 'bm_george' };
  const line = (at, who, rate, text, display) => ({ at, text, voice: VOICE[who], who, rate, ...(display ? { display } : {}) });
  const vo = [
    line(0.5, 'narrator', 215, 'How many times can one picnic roll down one hill?'),
    line(3.7, 'narrator', 215, 'Stick had lunch for everyone, one big basket, and one big plan.'),
    line(8.0, 'stick', 190, 'Lunch is coming!'),
    line(ev.easy1, 'stick', 175, 'Easy.'),
    line(11.8, 'narrator', 215, 'Up he went, Ember riding on top. What could go wrong?'),
    line(16.4, 'narrator', 215, 'Crunch! A wobble. And down rolled the basket, Ember and all.'),
    line(21.4, 'narrator', 215, 'Into the bush! Out popped Ember, wearing a leaf. Down ran Stick.'),
    line(25.2, 'narrator', 215, 'Basket? Fine. Add more!'),
    line(ev.oneTrip, 'stick', 200, 'Two trips? No. One trip.'),
    line(29.0, 'narrator', 215, 'Blanket, bottle, Ember. Higher, and higher, and higher.'),
    line(ev.gotIt, 'stick', 190, 'Got it!'),
    line(35.7, 'narrator', 215, 'Whoosh! A sail. A spin. A drop.'),
    line(38.8, 'narrator', 215, 'Faster this time. Rock, rock, past the bush, and...'),
    line(41.7, 'narrator', 215, "Stopped, right at the water's edge. Give up? Never."),
    line(44.6, 'narrator', 215, 'Everything, at once.'),
    line(ev.slowSteady, 'stick', 160, 'Slow. And. Steady.'),
    line(47.6, 'narrator', 215, 'One step. Two steps. Three steps. Slow, and steady, and sweaty.'),
    line(51.5, 'narrator', 215, 'The tree. The top. So close...'),
    line(ev.madeIt, 'stick', 190, 'Made i', 'Made i—'),
    line(55.0, 'narrator', 200, 'One butterfly.'),
    line(56.3, 'narrator', 215, 'Uh-oh.'),
    line(58.8, 'narrator', 215, 'Basket on the stone, Ember on the basket, Stick on his back.'),
    line(62.6, 'narrator', 215, 'Down came Dot, all the way down. He lifted the basket, and said...'),
    line(ev.twoHandles, 'dot', 165, 'It has two handles.'),
    line(68.9, 'narrator', 215, 'Stick sat up.'),
    line(ev.oneEach, 'stick', 200, 'One each?'),
    line(72.7, 'narrator', 215, 'One handle each. In step, side by side. And Ember? Pushing the apple, all the way up.'),
    line(79.3, 'narrator', 215, 'Blanket down. Bread in three. Dates in three. Water in three.'),
    line(82.85, 'narrator', 215, "The apple? Ember's."),
    line(ev.bismillahStick, 'stick', 165, 'Bismillah.'), // said together in the script; staggered so lines never overlap
    line(ev.bismillahDot, 'dot', 160, 'Bismillah.'),
    line(ev.lesson, 'narrator', 185, "A heavy load is lighter when it's shared."),
    line(91.5, 'narrator', 215, 'Caught, together! But Ember slid off, and rolled all the way down.'),
    line(95.2, 'narrator', 215, 'Then... again!'),
  ];
  const voEnd = (l) => l.at + l.text.split(/\s+/).length / (l.rate / 60) + 0.3;
  const speaking = (t) => vo.some((l) => t >= l.at - 0.05 && t <= voEnd(l));
  const subtitles = vo.map((l) => ({ t: l.at, end: voEnd(l), text: l.display || l.text, who: l.who }));

  // steps from t0 to t1 every gap (seeded unevenness), skipping any that would land on a spoken word
  const steps = (kind, t0, t1, gap, extra = {}) => {
    const out = [];
    for (let t = t0, i = 0; t < t1 - 1e-6; t += gap, i++) {
      const tt = r3(t + (i ? jit(gap * 0.1) : 0));
      if (!speaking(tt)) out.push({ t: tt, kind, ...extra });
    }
    return out;
  };

  // ---------- every sound/picture hit, sorted ----------
  const thuds = (r, gainFrom = 0.6, gainTo = 1) => r.bounces.map((b, i, a) => ({ t: b.t, kind: b.kind, roll: r.name, s: b.s, gain: r3(U.lerp(gainFrom, gainTo, a.length > 1 ? i / (a.length - 1) : 1)) }));
  const sfx = [
    // 1 hook: three thuds getting louder toward the lens, a click off a rock, a tap on the shoe
    ...thuds(rolls.apple, 0.4, 0.8).map((e) => ({ ...e, kind: e.kind === 'rockClack' ? 'appleClick' : 'appleThud' })),
    { t: ev.appleStop, kind: 'appleTapShoe' },
    { t: ev.appleOnTop, kind: 'softTap', what: 'apple on top of the basket' },
    // 2 roll 1
    { t: ev.emberOn1, kind: 'pop', who: 'ember' },
    ...steps('footGrass', ev.climb1[0], ev.climb1[1], 0.55, { who: 'stick' }),
    { t: ev.pebble, kind: 'pebbleCrunch' },
    { t: ev.drop1, kind: 'basketBump' },
    { t: ev.drop1 + 0.3, kind: 'grassRoll', dur: r3(ev.bush - ev.drop1 - 0.3), roll: 'roll1', gain: 0.6 },
    ...thuds(rolls.roll1, 0.6, 0.8),
    { t: ev.bush, kind: 'bushRustle', size: 1 },
    { t: ev.emberPop1, kind: 'pop', who: 'ember' },
    ...steps('footGrassFast', ev.jog1[0], ev.jog1[1], 0.25, { who: 'stick' }),
    { t: ev.lift1, kind: 'wickerCreak' },
    // 3 roll 2
    { t: ev.blanketOn, kind: 'softThump', what: 'blanket' }, { t: ev.bottleOn, kind: 'softTap', what: 'bottle' },
    { t: ev.emberOn2, kind: 'pop', who: 'ember' },
    ...steps('footGrass', ev.climb2[0], ev.climb2[1], 0.6, { who: 'stick' }),
    { t: ev.dotSign1, kind: 'paperRustle', what: 'Need a hand? sign' },
    { t: ev.gust, kind: 'gust', dur: 1.6 }, { t: ev.blanketSnap, kind: 'clothSnap' },
    { t: ev.drop2, kind: 'basketBump' },
    { t: ev.drop2 + 0.1, kind: 'grassRoll', dur: r3(ev.teeter[0] - ev.drop2 - 0.1), roll: 'roll2', gain: 0.85 },
    ...thuds(rolls.roll2, 0.7, 1),
    { t: ev.bushPass, kind: 'bushSwish' },
    { t: ev.teeter[0], kind: 'wickerCreak', dur: r3(ev.teeter[1] - ev.teeter[0]) }, { t: ev.settle2, kind: 'basketSettle' },
    ...steps('footGrassFast', ev.run2[0], ev.run2[1], 0.25, { who: 'stick' }), { t: ev.run2[0], kind: 'clothFlap', dur: 1.2 },
    // 4 roll 3
    { t: ev.emberOn3, kind: 'pop', who: 'ember' },
    ...steps('footGrassSlow', ev.climb3[0], ev.climb3[1], 0.9, { who: 'stick' }), { t: ev.lastStep, kind: 'footRoot' },
    { t: ev.butterfly[0], kind: 'butterflyFlutter', dur: r3(ev.butterfly[1] - ev.butterfly[0]) },
    ...ev.sways.map((t, i) => ({ t, kind: 'grassRustle', what: `sway ${i + 1}` })),
    { t: ev.tip, kind: 'grassRustle', dur: 0.8, what: 'stack tips backwards' },
    { t: ev.tip + 0.1, kind: 'grassRoll', dur: r3(ev.launch - ev.tip - 0.1), roll: 'roll3', gain: 1 },
    ...thuds(rolls.roll3, 0.7, 1),
    { t: ev.launch + 0.05, kind: 'whoosh', dur: r3(ev.land3 - ev.launch - 0.1) },
    { t: ev.land3, kind: 'basketThunkStone' }, { t: ev.land3 + 0.05, kind: 'streamSplash', size: 0.5 },
    { t: ev.slide[0], kind: 'grassSlide', dur: r3(ev.slide[1] - ev.slide[0]) },
    // 5 turn
    ...steps('footGrass', ev.dotWalk[0], ev.dotWalk[1], 0.5, { who: 'dot' }),
    { t: ev.stoneStep, kind: 'stoneStep' }, { t: ev.basketLift, kind: 'wickerCreak' },
    { t: ev.sitUp, kind: 'grassRustle', what: 'Stick sits up' },
    { t: ev.takeHandle, kind: 'wickerCreak' }, { t: ev.emberApple, kind: 'pop', who: 'ember', what: '!' },
    // 6 payoff
    ...steps('footPair', ev.climbTogether[0], ev.climbTogether[1], 0.5, { who: 'stick+dot' }),
    ...steps('patter', 74.5, 78.6, 0.7, { who: 'ember', what: 'shoves the apple' }),
    { t: ev.blanketFlick, kind: 'clothWhump' },
    ...ev.bread.map((t) => ({ t, kind: 'breadTear' })),
    ...Array.from({ length: 9 }, (_, i) => ({ t: r3(ev.dates[0] + i * 0.1), kind: 'dateTap', share: i % 3 })),
    ...ev.pours.map((t, i) => ({ t, kind: 'cupPour', dur: 0.35, cup: i })), ...ev.pours.map((t, i) => ({ t: r3(t + 0.38), kind: 'cupSet', cup: i })),
    { t: ev.appleToEmber, kind: 'pop', who: 'ember', what: 'hop, star' },
    ...[ev.eat[0], ev.eat[1]].map((t) => ({ t, kind: 'breadCrunch' })),
    // 7 button
    { t: ev.emberOn4, kind: 'pop', who: 'ember' }, { t: ev.creep[0], kind: 'wickerCreak', dur: r3(ev.creep[1] - ev.creep[0]) },
    { t: ev.grab, kind: 'basketGrabThump' },
    { t: ev.emberSlide, kind: 'lidSlide' },
    ...thuds(rolls.ember, 0.9, 0.25).map((e) => ({ ...e, kind: 'emberThud' })), // getting fainter as Ember gets smaller
    { t: ev.emberStar, kind: 'pop', who: 'ember', what: 'star' },
    ...ev.emberClimb.map((t) => ({ t, kind: 'patter', who: 'ember' })),
    ...[95.95, 96.15, 96.35].map((t) => ({ t, kind: 'emberThud', gain: 0.25 })),
    { t: ev.dotSign2, kind: 'paperRustle', what: 'He likes it. sign' },
  ].sort((a, b) => a.t - b.t);

  // ---------- ambience: levels 0..1 as keyframes [t, level] (read with U.keys) ----------
  const amb = {
    wind: [[0, 0.35], [34.6, 0.35], [35.0, 0.9], [36.6, 0.4], [46, 0.35], [47.5, 0.06], [54.4, 0.04], [55.6, 0.04], [56.4, 0.35], [62, 0.25], [90, 0.3], [DURATION, 0.3]],
    birds: [[0, 0.3], [54.4, 0.3], [54.5, 0.45], [55.6, 0.45], [56.4, 0.3], [62, 0.4], [85.5, 0.55], [90, 0.35], [DURATION, 0.35]],
    grass: [[0, 0.3], [34.8, 0.3], [35.0, 0.7], [36.6, 0.3], [47.5, 0.08], [56.4, 0.3], [DURATION, 0.25]],
    // the stream is loud near the bottom of the hill, faint from the top
    stream: [[0, 0.55], [12, 0.4], [16, 0.3], [22, 0.45], [29.5, 0.25], [37, 0.3], [41, 0.6], [47, 0.15], [53, 0.1], [56.4, 0.15], [58.4, 0.65], [74, 0.6], [77, 0.15], [92, 0.15], [95, 0.25], [DURATION, 0.2]],
  };
  // birdsong: irregular chirps (ruling ep 01: natural sound, never a tune)
  const birdCalls = [];
  for (let t = 1.5; t < DURATION - 1; t += 2.5 + rng() * 4) if (!speaking(t)) birdCalls.push({ t: r3(t), pan: r3(rng() * 1.6 - 0.8), gain: r3(0.3 + rng() * 0.4) });

  // ---------- 3D camera shots (cuts on bar lines; the 3D animator turns names into camera rigs) ----------
  const shots = [
    { t: 0, name: 'grassLevel', note: 'y 0.3 at the foot of the hill looking up the slope; the apple rolls straight at the lens' },
    { t: T(1), name: 'tiltUpHill', move: [T(1), T(3)], note: 'slow tilt up from the shoe past the basket to the whole hill (35 mm)' },
    { t: T(3), name: 'stickMedium', note: 'Stick rubs the apple and sets it on the stack' },
    { t: T(4), name: 'hillWide', note: 'Stick shouts up the hill; Dot waves, tiny, from under the tree' },
    { t: T(5), name: 'sideTrack', move: [T(5), T(8)], note: 'tracks along +X beside Stick at his height, slope rising left to right' },
    { t: T(8), name: 'sideTrackPan', move: [T(8), ev.bush], note: 'camera stops and pans to follow the basket down into the bush' },
    { t: T(10), name: 'bushMedium', note: 'Ember pops out of the bush with a leaf; Stick jogs down' },
    { t: T(13), name: 'sideTrack', move: [T(13), T(16)], note: 'stacking, then climbing higher' },
    { t: T(16), name: 'dotReverse', note: 'behind Dot at the top looking down at Stick, the sign in the foreground (own vertical shot in 9:16)' },
    { t: T(17), name: 'sideTrack', note: '"Got it!", the gust, the blanket sail, the spin' },
    { t: T(18), name: 'chaseCam', move: [ev.drop2, ev.settle2], note: 'a little behind and above the basket, flying down the slope with it, low over the grass' },
    { t: T(21), name: 'streamMedium', note: 'the basket at the stream edge; Stick runs past the bush in the blanket cape' },
    { t: T(22), name: 'climbSide', note: 'Stick balancing everything at the bottom, then the slow climb' },
    { t: T(25), name: 'climbLowBehind', move: [T(25), T(28)], note: 'low behind Stick looking up the steep last stretch; slow push in on the butterfly' },
    { t: T(28), name: 'hilltopHigh', note: 'camera at (0, 12, -33) looking straight down the hill: the long roll, the flight, Stick sliding (thumbnail)' },
    { t: T(29), name: 'craneToStream', move: [T(29), T(30)], note: 'crane down to the stream for the landing on the stepping stone' },
    { t: T(30), name: 'hillWide', note: 'the leaf drifts the length of the hill onto Stick; Dot sighs on top' },
    { t: 60.5, name: 'dotSighMedium', note: 'Dot sighs on top of the hill' },
    { t: 61.2, name: 'leafClose', note: 'the leaf settles on Stick' },
    { t: 62.4, name: 'pathMedium', note: 'Dot walks down the path, satchel bouncing' },
    { t: T(33), name: 'streamTwoShot', move: [T(33), T(37)], note: 'ground level: Stick lying in the foreground, Dot on the stone holding out a handle; slow push in' },
    { t: T(37), name: 'craneUp', move: [T(37), T(39)], note: 'rises alongside them as they climb, valley opening below' },
    { t: T(39), name: 'picnicMedium', note: 'blanket flicked out under the tree' },
    { t: T(40), name: 'shareClose', note: 'bread in three, dates counted, three cups, the apple for Ember' },
    { t: T(42), name: 'picnicMedium', note: 'Bismillah, eating' },
    { t: T(44), name: 'hilltopWide', note: 'high wide from behind the tree over the valley; the lesson line' },
    { t: T(45), name: 'basketMedium', note: 'Ember hops on, the basket creeps, both grab a handle' },
    { t: T(46), name: 'hilltopHigh', note: 'Ember tumbles the whole hill, getting smaller; pops up with a star; rolls again' },
    { t: T(48), name: 'dotSign', note: 'Dot holds up "He likes it."' },
    { t: ev.endCard, name: 'endCard', note: 'Stick and Dot wave, 3 s' },
  ];

  // ---------- markers (`render.js stills @name`); sync 'av' only on sharp hits ----------
  const markers = {
    appleThud: { t: ev.appleThuds[0], sync: 'av' },
    appleStop: ev.appleStop,
    lunch: 8.0,
    emberOn1: { t: ev.emberOn1, sync: 'av' },
    easy: ev.easy1,
    pebble: { t: ev.pebble, sync: 'av' },
    bush: { t: ev.bush, sync: 'av' },
    emberPop: { t: ev.emberPop1, sync: 'av' },
    oneTrip: ev.oneTrip,
    needAHand: { t: ev.dotSign1, sync: 'av' },
    blanketSnap: { t: ev.blanketSnap, sync: 'av' },
    rock2: { t: ev.rocks2[0], sync: 'av' },
    settle2: ev.settle2, // a teeter that settles: not sharp
    slowSteady: ev.slowSteady,
    butterfly: ev.butterflyLand, // a soft landing: name only
    tip: ev.tip,
    launch: { t: ev.launch, sync: 'av' },
    land3: { t: ev.land3, sync: 'av' },
    slideStop: ev.slideStop,
    leafLand: ev.leafLand,
    stoneStep: ev.stoneStep,
    twoHandles: ev.twoHandles,
    oneEach: ev.oneEach,
    emberBang: { t: ev.emberApple, sync: 'av' },
    blanketFlick: { t: ev.blanketFlick, sync: 'av' },
    bismillah: ev.bismillahStick,
    lesson: ev.lesson,
    grab: { t: ev.grab, sync: 'av' },
    emberStar: ev.emberStar, // tiny in the high shot: name only
    heLikesIt: { t: ev.dotSign2, sync: 'av' },
    endCard: ev.endCard,
  };
  const thumbnail = 55.5; // Stick holding the whole picnic overhead, Dot behind, blue sky
  const poster = { focus: { zoom: 1.4, fx: 0.32, fy: 0.42 } }; // crop centred left of frame, so Stick and the stack sit in the right third and the title clears them
  const short = { start: T(5), end: 62.4 }; // 10–62.4 s: ends 0.7 s after leafLand (director)
  const endText = { t: ev.endCard, title: 'The Picnic' };

  // self-check: lines never overlap, nothing outside the film, av hits clear of speech, first hit >= 0.2 s
  vo.forEach((l, i) => { if (vo[i + 1] && voEnd(l) > vo[i + 1].at) throw new Error(`vo overlap: "${l.text}" runs into "${vo[i + 1].text}"`); });
  for (const [k, v] of Object.entries(markers)) { const t = typeof v === 'number' ? v : v.t; if (!(t >= 0 && t < DURATION)) throw new Error(`marker ${k} out of range`); }
  if (sfx.some((e) => !(e.t >= 0.2 && e.t < DURATION))) throw new Error('sfx event out of range (first hit must be >= 0.2 s)');
  // v2 narration runs over the action on purpose: only the sharp av hits must land in a breath (>= 0.3 s from speech)
  const avOnWord = Object.entries(markers).filter(([, v]) => v.sync === 'av' && vo.some((l) => v.t > l.at - 0.3 && v.t < voEnd(l) + 0.3));
  if (avOnWord.length) throw new Error('av hit within 0.3 s of speech: ' + avOnWord.map(([k, v]) => `${k}@${v.t}`).join(', '));

  const SCORE = { FPS, FORMAT, W, H, SAFE, WIDE, DURATION, clock, T, BEAT, S, hill, ev, rolls, rocks, VOICE, vo, subtitles, sfx, amb, birdCalls, shots, markers, short, thumbnail, poster, endText };
  if (node) module.exports = SCORE; else globalThis.SCORE = SCORE;
})();
