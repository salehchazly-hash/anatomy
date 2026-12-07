// THE FILM — Episode 2, "The Picnic", in 3D. A three.js scene is posed for frame t, rendered into an offscreen
// WebGL canvas and drawn onto the engine's 2D canvas; symbols ("?", "!", spiral, star, sweat drop) and the
// Subs.draw pop captions go on top. A pure function of t: every position comes from score.js (rolls, keys,
// bounces, hill landmarks, rocks, shots, ev); randomness is seeded at build time.
// Faceless (bible/halal.md): heads are plain ink spheres, nothing is ever placed on or over a head, and film.js
// publishes HEAD_DISCS (Stick, Dot and Ember) every frame for headcheck.js.
(function () {
  const U = globalThis.U, G = globalThis.G, S = globalThis.SCORE, Studio = globalThis.Studio, Subs = globalThis.Subs;
  const { ev, rolls, hill } = S;
  const LM = hill.landmarks;
  const { clamp, lerp, ease } = U;
  const W = G.W, H = G.H, TALL = H > W * 1.2;
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const smooth = (x) => x * x * (3 - 2 * x);
  const inn = (t, a, b) => t >= a && t < b;
  const bump = (t, a, b) => Math.sin(Math.PI * seg(t, a, b)); // 0 → 1 → 0 over [a, b]
  const PI = Math.PI;

  let R = null, SPEECH = [], CAPS = [];

  // ================= the hill (world metres: x across, y up, +z toward the valley; tree on top at z -30) =================
  const LEN = hill.lengthM, TOPY = hill.top[1];
  function baseY(z) {
    if (z >= 0) return 0;
    if (z >= -LEN) { const d = -z / LEN; return TOPY * d * d; } // gentle at the bottom, steep under the tree
    return TOPY * (1 - smooth(clamp((-z - LEN - 4) / 16))); // a short plateau behind the tree, then down
  }
  const lat = (x) => 1 - 0.8 * smooth(clamp((Math.abs(x) - 9) / 24));
  const STREAM = [0, 3.2]; // the stream runs along z = 0 … 3.2
  const dip = (z) => -0.35 * smooth(clamp((z - STREAM[0]) / 0.5)) * smooth(clamp((STREAM[1] - z) / 0.5));
  const WATER_Y = -0.1, STONE_TOP = 0.0, STONE_R = 0.7;
  const pathX = (h) => 3.2 * Math.sin(3 * PI * h);
  const pathZ = (h) => -LEN + LEN * h;
  // each roll runs a little to one side of the path (roll 1 into the bush, rolls 2 and 3 past it)
  const LATERAL = { apple: -0.05, roll1: 0.75, roll2: -0.9, roll3: -0.5, ember: 0.25 };
  const emberLane = (h) => LATERAL.ember - 0.65 * Math.exp(-(((h - LM.bush) / 0.05) ** 2)); // swerves wide of the bush, clear of the roll-2 rocks
  const STONE = [pathX(LM.steppingStone) + LATERAL.roll3, pathZ(LM.steppingStone)];
  function groundY(x, z) {
    const g = baseY(z) * lat(x) + dip(z);
    return Math.hypot(x - STONE[0], z - STONE[1]) < STONE_R ? Math.max(g, STONE_TOP) : g;
  }
  const P = (h, l = 0) => { const x = pathX(h) + l, z = pathZ(h); return [x, groundY(x, z), z]; };
  const heading = (h) => Math.atan2(3.2 * 3 * PI * Math.cos(3 * PI * h), LEN); // yaw that faces downhill along the path
  // arc length along the path (for rolling angles and walk cycles)
  const ARC = (() => { const a = [], n = 1400; let s = 0, prev = P(-0.1); for (let i = 0; i <= n; i++) { const p = P(-0.1 + (1.3 * i) / n); s += Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]); a.push(s); prev = p; } return a; })();
  const arc = (h) => { const f = ((clamp(h, -0.1, 1.2) + 0.1) / 1.3) * 1400, i = Math.min(1399, Math.floor(f)); return lerp(ARC[i], ARC[i + 1], f - i); };
  const slope = (h) => { const a = P(h - 0.01), b = P(h + 0.01); return Math.atan2(a[1] - b[1], Math.hypot(b[0] - a[0], b[2] - a[2])); };
  const chordDir = (h) => { const a = P(h - 0.04), b = P(h + 0.04), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d); return d.map((v) => v / n); };

  // landmarks in the world
  const BUSH = (() => { const p = P(LM.bush, 0.95); return [p[0], p[1], p[2]]; })();
  const EMBER_WAIT = [BUSH[0] + 1.3, groundY(BUSH[0] + 1.3, BUSH[2] + 1.3), BUSH[2] + 1.3]; // after the bush: on the camera side of it, in view
  const TREE = [-1.7, groundY(-1.7, -31.3), -31.3];
  const DOT_TOP = P(LM.dot, 2.2), DOT_TOP2 = P(-0.03, 1.6); // from the hilltop-camera cut (56 s) he stands on the other side, never in front of Stick
  const PIC = [1.0, groundY(1.0, -32.3), -32.3]; // the picnic blanket under the tree
  const SKY = { top: '#79B4E3', mid: '#A9D0EE', horizon: '#E3EEF0' }; // a real sky for 3D (the user's request overrides the paper sky)
  const PIXEL_RATIO = 1.5;
  const SEAT = 1.15; // Stick at -x, Dot at +x: a body width apart, feet never meet
  const BASKET_PIC = [PIC[0], PIC[1], PIC[2] + 0.95];
  const rockOf = (name) => S.rocks.filter((r) => r.roll === name);

  // ================= rolls: s from the score's keys, h along the path, hops from the bounces =================
  function keyS(r, t) {
    const k = r.keys;
    if (t <= k[0].t) return k[0].s;
    if (t >= k[k.length - 1].t) return 1;
    let i = clamp(Math.floor((t - k[0].t) / 0.1), 0, k.length - 2);
    while (i > 0 && k[i].t > t) i--;
    while (i < k.length - 2 && k[i + 1].t <= t) i++;
    return lerp(k[i].s, k[i + 1].s, (t - k[i].t) / (k[i + 1].t - k[i].t));
  }
  // returns h (along the path), l (lateral), y (height of the bottom above the ground), ang (rolled angle)
  function rollAt(r, t, { radius, fall = 1.0, hopScale = 1 } = {}) {
    const h = r.from + (r.to - r.from) * keyS(r, t), l = r.name === 'ember' ? emberLane(h) : LATERAL[r.name], B = r.bounces;
    let y = 0;
    if (t < B[0].t) { const u = seg(t, Math.min(r.t0, B[0].t - 0.25), B[0].t); y = fall * (1 - u * u); }
    else {
      let i = B.length - 1;
      while (i > 0 && B[i].t > t) i--;
      const end = i + 1 < B.length ? B[i + 1].t : B[i].hop >= 1 ? r.t1 : null;
      if (end && t < end) { const u = seg(t, B[i].t, end); y = B[i].hop * hopScale * 4 * u * (1 - u); }
    }
    // the rocks on this roll lift it as it rolls over them
    for (const k of rockOf(r.name)) { const d = Math.abs(arc(h) - arc(k.h)); if (d < 0.5) y += 0.28 * (1 - (d / 0.5) ** 2); }
    const ang = (arc(h) - arc(r.from)) / radius;
    return { h, l, y, ang };
  }
  const upright = (a) => Math.round(a / (2 * PI)) * 2 * PI;

  // ================= speaking (head bob on each word, no mouths) =================
  const talk = (t, who) => {
    const l = SPEECH.find((x) => (x.who === who || (who === 'stick' && x.who === 'stick')) && t >= x.t && t < x.end + 0.15);
    if (!l) return 0;
    let b = 0;
    for (const w of l.words) if (t >= w.t) b = Math.max(b, Math.exp(-(t - w.t) * 9));
    return 0.3 + b;
  };

  // ================= poses =================
  const walkLegs = (ph, a = 0.4) => [0, PI].map((o) => ({ fwd: a * Math.sin(ph + o), bend: 0.12 + a * 1.4 * Math.max(0, Math.sin(ph + o - 1.3)), spread: 0.05 }));
  const walkArms = (ph, a = 0.4) => [0, PI].map((o) => ({ raise: 0.12, fwd: -a * 0.8 * Math.sin(ph + o), bend: 0.3 + 0.25 * Math.max(0, Math.sin(ph + o - 0.7)) })); // the forearm lags the swing
  // trapezoid speed: eases in over rin and out over rout of the move (0 = full speed at that end)
  const rampEase = (u, a, b) => { const v = 1 / (1 - a / 2 - b / 2); if (u < a) return (v * u * u) / (2 * a); if (u <= 1 - b) return v * (a / 2 + u - a); return 1 - (v * (1 - u) * (1 - u)) / (2 * b); };
  const CARRY = [{ raise: 0.3, fwd: 0.6, bend: 0.45 }, { raise: 0.3, fwd: 0.6, bend: 0.45 }];
  const SLED = [{ fwd: 1.62, bend: 0.05 }, { fwd: 1.58, bend: 0.1 }], SLED_LEAN = -1.35, SLED_ARMS = [{ raise: 2.6, fwd: 0, bend: 0.15 }, { raise: 2.6, fwd: 0, bend: 0.15 }]; // legs flat out on the grass: the hips sit on it, head propped up
  const mixArms = (a, b, u) => a.map((q, i) => { const r = b[i], o = {}; for (const k of new Set([...Object.keys(q), ...Object.keys(r)])) o[k] = lerp(q[k] || 0, r[k] || 0, u); return o; });
  const ON_HEAD = [{ raise: 2.55, fwd: 0.25, bend: 0.35, twist: 0.4 }, { raise: 2.55, fwd: 0.25, bend: 0.35, twist: 0.4 }];
  const SIT_LEGS = [{ fwd: 1.45, bend: 0.12, spread: 0.12 }, { fwd: 1.45, bend: 0.12, spread: 0.12 }];
  const PICNIC_LEGS = [{ fwd: 1.95, bend: 2.0, spread: 0.32 }, { fwd: 1.95, bend: 2.0, spread: 0.32 }]; // sitting on the blanket, knees up and relaxed
  const sitPose = (sit) => ({ legs: PICNIC_LEGS.map((q) => ({ ...q, fwd: q.fwd * sit, bend: q.bend * sit })), lift: -0.1 * sit });
  const LIE = { legs: [{ fwd: 2.5, bend: 2.6, spread: 0.12 }, { fwd: 2.5, bend: 2.6, spread: 0.12 }], /* on his back, knees up: hips on the grass (the rig puts the hips at knee height), feet on the bank */ lean: -1.42, arms: [{ raise: 0.3, fwd: 0, bend: 0.1 }, { raise: 0.3, fwd: 0, bend: 0.1 }] /* arms flat along his sides: a clean side silhouette */ };
  const WAVE = (t, t0) => ({ raise: 1.45 + 0.08 * Math.sin((t - t0) * 9), fwd: 0.2, twist: 1.55, bend: 1.35 + 0.45 * Math.sin((t - t0) * 9) });
  const FOLD = [{ raise: 0.3, fwd: 0.55, twist: -1.25, bend: 2.0 }, { raise: 0.3, fwd: 0.45, twist: -1.25, bend: 2.1 }];
  const walkPhase = (h) => arc(h) / 0.42 * PI;
  const REST_SIT = { raise: 0.22, fwd: 0.25, bend: 0.25 }; // hands resting by the knees
  const SIGN_ARM = { raise: 1.15, fwd: 0.25, bend: 0.2 }; // the sign held up on his right, out beside his head

  // ---------- Stick: where he is and how he stands, from the score's events ----------
  const SH = { foot: 0.985, pebble: LM.pebble + 0.01, bushUp: LM.bush - 0.02, stack: 0.72, top2: LM.roll2Start, bottom: 0.97, rest: 1.003 };
  const L_BANK = STONE[0] - pathX(SH.rest); // he slides to the water's edge right opposite the stepping stone
  const STICK_REST = P(SH.rest, L_BANK), DOT_STONE = [STONE[0] + 0.35, STONE_TOP, STONE[1] - 0.3];
  const EMBER_BANK = P(0.985, L_BANK + 1.6);
  const SIDE_TIP = 0.6;
  function stickAt(t) {
    const up = (h) => heading(h) + PI, down = (h) => heading(h);
    const b = talk(t, 'stick');
    let h = SH.foot, l = -0.1, yaw, pitch = 0, p = {}, carry = 'arms';
    const walk = (t0, t1, h0, h1, face = 'up', a = 0.4, rin = 0.15, rout = 0.15) => { h = lerp(h0, h1, rampEase(seg(t, t0, t1), rin, rout)); yaw = face === 'up' ? up(h) : down(h); if (t > t0 && t < t1) { const ph = walkPhase(h), g = Math.min(rin ? seg(t, t0, t0 + 0.25) : 1, rout ? 1 - seg(t, t1 - 0.25, t1) : 1); p.legs = walkLegs(ph, a * (0.4 + 0.6 * g)); p.bob = -0.035 * g * (1 - Math.cos(2 * ph)) / 2; p.lean = (p.lean || 0) + 0.06 * g * Math.min(1, a / 0.4); } }; // eased starts and stops, a bounce in every step
    if (t < ev.pebble) { // hook + roll 1 climb
      if (t < ev.climb1[0]) { h = SH.foot; yaw = up(h); }
      else walk(ev.climb1[0], ev.climb1[1], SH.foot, SH.pebble);
      p.arms = CARRY;
      const crouch = bump(t, ev.applePick - 0.2, ev.appleOnTop + 0.1);
      p.lean = 0.45 * crouch; if (crouch) p.legs = [{ fwd: 0.5 * crouch, bend: 0.9 * crouch }, { fwd: 0.5 * crouch, bend: 0.9 * crouch }];
      const shout = bump(t, 7.9, 9.3); p.nod = -0.35 * shout; p.lean = (p.lean || 0) - 0.12 * shout;
    } else if (t < ev.jog1[0]) { // the pebble: windmilling on one foot, then watching the basket go
      h = SH.pebble; yaw = up(h);
      const w = seg(t, ev.wobble[0], ev.wobble[0] + 0.1) * (1 - seg(t, 17.3, 17.8));
      const ph = (t - ev.pebble) * 14;
      if (w > 0) {
        p.arms = t < ev.drop1 ? CARRY.map((a, i) => ({ ...a, fwd: a.fwd + 0.35 * Math.sin(ph + i * PI) })) : [0, 1].map((i) => ({ raise: 1.3 + 0.9 * Math.sin(ph + i * PI), fwd: 1.1 + 1.1 * Math.cos(ph + i * PI), bend: 0.5 + 0.35 * Math.sin(ph * 2 + i) })); /* windmilling circles, elbows loose */
        p.legs = [{ fwd: 0.05, bend: 0.05 }, { fwd: 0.7 * w, bend: 1.1 * w }];
        p.lean = 0.18 * Math.sin(ph * 0.5) * w; p.tilt = 0.15 * Math.sin(ph * 0.7) * w;
      } else { yaw = lerp(up(h), down(h), smooth(seg(t, 17.6, 18.4))); p.arms = [{ raise: 0.6, fwd: 0.6, bend: 0.4 }, { raise: 0.6, fwd: 0.6, bend: 0.4 }]; p.lean = 0.1; }
      carry = t < ev.drop1 ? 'arms' : null;
    } else if (t < ev.lift1) { walk(ev.jog1[0], ev.jog1[1], SH.pebble, SH.bushUp, 'down', 0.65); carry = null; p.arms = walkArms(walkPhase(h), 0.7); }
    else if (t < ev.climb2[0]) { // lift the basket out, back up a little, stack it
      if (t < 25.0) { h = SH.bushUp; yaw = lerp(down(h), up(h), smooth(seg(t, ev.lift1, 25.0))); } else walk(25.0, 26.0, SH.bushUp, SH.stack);
      p.arms = CARRY;
    } else if (t < ev.blanketSnap) { // climb 2, "Got it!" wave
      if (t < ev.climb2[1]) walk(ev.climb2[0], ev.climb2[1], SH.stack, SH.top2, 'up', 0.5); else { h = SH.top2; yaw = up(h); }
      p.arms = [CARRY[0], inn(t, ev.gotIt, ev.gotIt + 1.2) ? WAVE(t, ev.gotIt) : CARRY[1]];
      p.lean = 0.04 * Math.sin(walkPhase(h)); // the stack sways a little each step
    } else if (t < ev.drop2) { // the gust: the blanket opens like a sail and spins him round twice
      h = SH.top2; yaw = up(h) + 4 * PI * ease.inOutQuad(seg(t, ev.spin[0], ev.spin[1]));
      p.arms = CARRY; p.lean = -0.15; p.legs = [{ fwd: 0.2, bend: 0.2 }, { fwd: -0.2, bend: 0.1 }];
      carry = t < ev.drop2 - 0.25 ? 'arms' : null;
    } else if (t < ev.balanced) { // runs after it, blanket flying behind like a cape (never over his head)
      if (t < ev.run2[0]) walk(ev.drop2, ev.run2[0], SH.top2, LM.bush - 0.02, 'down', 0.7, 0.15, 0);
      else walk(ev.run2[0], ev.run2[1], LM.bush - 0.02, 0.95, 'down', 0.7, 0, 0.15);
      if (t >= ev.run2[1]) { h = 0.95; yaw = down(h); p.legs = undefined; }
      p.arms = t < ev.run2[1] ? walkArms(walkPhase(h), 0.8) : [{ raise: 0.9, fwd: 0.6, bend: 0.4 }, { raise: 0.3, fwd: 0, bend: 0.2 }];
      carry = null;
    } else if (t < ev.tip) { // roll 3: everything at once, very slowly
      if (t < 50) walk(ev.climb3[0], 50, SH.bottom, 0.9, 'up', 0.25, 0.15, 0);
      else if (t < ev.climb3[1]) walk(50, ev.climb3[1], 0.15, LM.lastStep, 'up', 0.25, 0, 0.15);
      else { h = LM.lastStep; yaw = up(h); p.lift = 0.06 * seg(t, ev.lastStep, ev.lastStep + 0.3); } // tiptoe on the root
      if (t < ev.climb3[0]) { h = SH.bottom; yaw = up(h); }
      p.arms = ON_HEAD; carry = 'head';
      p.tilt = 0.12 * Math.sin(walkPhase(h) * 0.5) + stackSway(t) * 0.6;
    } else if (t < ev.slide[0]) { // tips over backwards, turning to land feet-first downhill
      h = LM.lastStep; const u = ease.inQuad(seg(t, ev.tip, ev.slide[0]));
      yaw = lerp(up(h), down(h) + 2 * PI, u); pitch = slope(h) * u;
      const v = seg(t, ev.tip, ev.slide[0]), REACH = [{ raise: 2.35, fwd: 0.55, bend: 0.75, twist: 0.3 }, { raise: 0.95, fwd: 0.85, bend: 1.0 }]; /* one hand still up after the stack, the other out for balance */
      p = { legs: SLED.map((q) => ({ fwd: q.fwd * u, bend: q.bend * u, spread: 0.15 })), lean: SLED_LEAN * u, lift: 0.04 * u, arms: v < 0.45 ? mixArms(ON_HEAD, REACH, smooth(v / 0.45)) : mixArms(REACH, SLED_ARMS, smooth((v - 0.45) / 0.55)) };
      carry = null;
    } else if (t < ev.sitUp) { // slides down on his back, then lies flat at the bottom
      h = lerp(LM.lastStep, SH.rest, ease.inOutQuad(seg(t, ev.slide[0], ev.slideStop))); l = lerp(-0.1, L_BANK, smooth(seg(t, ev.slide[0], ev.slideStop)));
      yaw = down(h); pitch = slope(h); carry = null;
      { const k = smooth(seg(t, ev.slideStop - 0.2, ev.slideStop + 0.4)); p = { legs: LIE.legs.map((q, i) => ({ fwd: lerp(SLED[i].fwd, q.fwd, k), bend: lerp(SLED[i].bend, q.bend, k), spread: q.spread })), lean: lerp(SLED_LEAN, LIE.lean, k), lift: 0.04 * (1 - k), arms: mixArms(SLED_ARMS, LIE.arms, k) }; } /* slides feet-first on his back, legs out like a sled, then pulls his knees up */
    } else if (t < ev.takeHandle) { // sits up, head tilted at the handle
      h = SH.rest; l = L_BANK; yaw = down(h); pitch = slope(h);
      const u = smooth(seg(t, ev.sitUp, ev.sitUp + 0.6));
      p = { legs: LIE.legs.map((q, i) => ({ fwd: lerp(q.fwd, SIT_LEGS[i].fwd, u), bend: lerp(q.bend, SIT_LEGS[i].bend, u), spread: lerp(q.spread, SIT_LEGS[i].spread, u) })), lean: LIE.lean * (1 - u), arms: mixArms(LIE.arms, [{ raise: 0.3, fwd: 0.2, bend: 0.3 }, { raise: 0.3, fwd: 0.2, bend: 0.3 }], u) };
      p.tilt = 0.22 * bump(t, ev.oneEach - 0.6, ev.oneEach + 1.2);
      if (t >= ev.oneEach) p.arms[1] = { raise: 0.25, fwd: lerp(0.3, 1.25, smooth(seg(t, ev.oneEach, ev.oneEach + 0.5))), bend: 0.1 }; // reaches for the other handle on "One each?"
      carry = null;
    } else if (t < ev.climbTogether[0]) { // stands and takes the other handle
      h = SH.rest; l = L_BANK; yaw = down(h); const u = smooth(seg(t, ev.takeHandle, ev.takeHandle + 0.6));
      p = { legs: SIT_LEGS.map((q) => ({ ...q, fwd: q.fwd * (1 - u) })), arms: [{ raise: 0.15, fwd: 0, bend: 0.2 }, { raise: 0.25, fwd: lerp(1.25, 0.9, u), bend: 0.1 }] };
      carry = null;
    } else if (t < 78) { // carry it up together, in step
      walk(ev.climbTogether[0], ev.climbTogether[1], SH.foot, 0.06, 'up', 0.4); l = -0.55;
      p.arms = [{ raise: 0.05, fwd: 0, bend: 0.1 }, walkArms(walkPhase(h))[1]]; // his left hand on the handle
      carry = null;
    } else if (t < ev.endCard) { // the picnic: sitting on the blanket
      const sit = smooth(seg(t, 79.4, 79.9));
      p = { ...sitPose(sit), arms: [REST_SIT, REST_SIT] };
      if (inn(t, ev.dates[0] - 0.2, ev.dates[1])) p.arms[1] = { raise: 0.15, fwd: 1.0 + 0.15 * Math.sin((t - ev.dates[0]) * 31), bend: 0.3 }; /* counts dates out */
      if (inn(t, ev.appleToEmber - 0.6, ev.appleToEmber + 0.2)) p.arms[0] = { raise: 0.35, fwd: 1.1, bend: 0.2 };
      if (inn(t, ev.bismillahStick - 0.3, ev.bismillahStick + 1.4)) p.arms[1] = { raise: 0.2, fwd: 0.9, bend: 0.9 }; // right hand
      if (t >= ev.grab) p.arms[1] = { raise: 0.5, fwd: 1.2, bend: 0.1 }; // grabs a handle without looking (his right: the basket side)
      return { world: [PIC[0] - SEAT, PIC[1], PIC[2] + 0.05], yaw: PI / 2, pitch: 0, pose: { ...p, bob: 0.03 * b, nod: 0.12 * b }, carry: null };
    } else { // end card: waving on the hilltop
      p = { arms: [WAVE(t, ev.endCard), { raise: 0.15, fwd: 0, bend: 0.2 }], bob: 0.03 * Math.abs(Math.sin(t * 5)) };
      return { world: [PIC[0] - 0.55, PIC[1], PIC[2] + 1.6], yaw: 0, pitch: 0, pose: p, carry: null };
    }
    p.bob = (p.bob || 0) + 0.035 * b; p.nod = (p.nod || 0) + 0.14 * b; p.lean = (p.lean || 0) + 0.05 * b;
    p.scarf = Math.sin(t * 3.1) * 0.5 + (inn(t, ev.gust, ev.gust + 1.6) ? 1 : 0);
    const w = P(h, l);
    return { world: w, yaw, pitch, pose: p, carry, h };
  }
  // the roll-3 stack sways left, right, left on the three rustles, then tips
  function stackSway(t) {
    let a = 0;
    ev.sways.forEach((s, i) => { a += (i % 2 ? -1 : 1) * 0.2 * (1 + 0.25 * i) * bump(t, s - 0.15, s + 0.15); }); // 11°, 14°, 17°
    return a;
  }

  // ---------- Dot ----------
  function dotAt(t) {
    const b = talk(t, 'dot');
    let w = t >= 56 ? DOT_TOP2 : DOT_TOP, yaw = heading(LM.dot), pitch = 0, p = { arms: FOLD }, sign = null;
    if (t < ev.dotWalk[0]) {
      if (inn(t, ev.doveWave, ev.doveWave + 1.4)) p.arms = [WAVE(t, ev.doveWave), FOLD[1]];
      if (inn(t, ev.dotSign1, 33.8)) { p.arms = [FOLD[0], SIGN_ARM]; sign = 1; }
      if (inn(t, ev.lastStep, ev.land3)) p.arms = [{ raise: 0.25, fwd: 1.0, bend: 0.15 }, { raise: 0.25, fwd: 1.0, bend: 0.15 }]; // reaching to help
      const sigh = smooth(seg(t, ev.dotSigh, ev.dotSigh + 0.8));
      if (sigh > 0) { p.arms = [{ raise: 0.03, fwd: 0.05, bend: 0.05 }, { raise: 0.03, fwd: 0.05, bend: 0.05 }]; p.lean = 0.34 * sigh; p.bob = -0.07 * sigh; p.nod = 0.3 * sigh; }
    } else if (t < ev.stoneStep) {
      const u = seg(t, ev.dotWalk[0], ev.dotWalk[1]), h = lerp(-0.03, 0.995, rampEase(u, 0.1, 0.1)), bank = P(0.995, DOT_STONE[0] - pathX(0.995) + 1.3); /* walks down wide of Stick's head */
      w = P(h, lerp(1.6, DOT_STONE[0] - pathX(0.995) + 1.3, u)); yaw = heading(h);
      if (t > ev.dotWalk[1]) { const v = seg(t, ev.dotWalk[1], ev.stoneStep); w = bank.map((q, i) => lerp(q, DOT_STONE[i], v) + (i === 1 ? 0.25 * bump(t, ev.dotWalk[1], ev.stoneStep) : 0)); } // the step onto the stone
      if (t < ev.dotWalk[1]) { p.legs = walkLegs(walkPhase(h), 0.45); p.arms = walkArms(walkPhase(h)); p.bob = -0.035 * (1 - Math.cos(2 * walkPhase(h))) / 2; p.lean = 0.06; } else p.arms = [{ raise: 0.1 }, { raise: 0.1 }];
    } else if (t < ev.climbTogether[0]) { // on the stepping stone, one handle held out to Stick
      w = DOT_STONE; yaw = Math.atan2(STICK_REST[0] - w[0], STICK_REST[2] - w[2]); // facing Stick on the bank
      p.arms = [{ raise: 0.1, fwd: 0 }, t >= ev.basketLift ? { raise: 0.12, fwd: lerp(0.4, 0.7, smooth(seg(t, ev.basketLift, ev.twoHandles))), bend: 0.08 } : { raise: 0.2, fwd: 0.4 }];
      p.nod = 0.35 * bump(t, ev.nod - 0.2, ev.nod + 0.4);
    } else if (t < 78) {
      const h = lerp(SH.foot, 0.06, rampEase(seg(t, ev.climbTogether[0], ev.climbTogether[1]), 0.15, 0.15));
      w = P(h, 0.45); yaw = heading(h) + PI;
      if (t < ev.climbTogether[1]) p.legs = walkLegs(walkPhase(h), 0.4); // the same phase as Stick: in step
      p.arms = [walkArms(walkPhase(h))[0], { raise: 0.05, fwd: 0, bend: 0.1 }];
    } else if (t < ev.endCard) {
      const sit = smooth(seg(t, 79.4, 79.9));
      p = { ...sitPose(sit), arms: [REST_SIT, REST_SIT] };
      if (inn(t, ev.blanketFlick - 0.4, ev.blanketFlick + 0.15)) p.arms = [{ raise: 0.3, fwd: 1.6 - 1.2 * seg(t, ev.blanketFlick - 0.4, ev.blanketFlick), bend: 0.2 }, { raise: 0.3, fwd: 1.6 - 1.2 * seg(t, ev.blanketFlick - 0.4, ev.blanketFlick), bend: 0.2 }];
      if (inn(t, ev.bread[0] - 0.3, ev.bread[1] + 0.2)) p.arms = [{ raise: 0.3, fwd: 1.0, bend: 0.8 + 0.3 * Math.sin(t * 20) }, { raise: 0.3, fwd: 1.0, bend: 0.8 }];
      if (inn(t, ev.pours[0] - 0.15, ev.pours[2] + 0.5)) p.arms[1] = { raise: 0.4, fwd: 1.15, bend: 0.4 };
      if (inn(t, ev.bismillahDot - 0.3, ev.bismillahDot + 1.4)) p.arms[1] = { raise: 0.2, fwd: 0.9, bend: 0.9 };
      if (t >= ev.grab) p.arms[0] = { raise: 0.5, fwd: 1.2, bend: 0.1 }; // his left hand: the basket side
      if (t >= ev.dotSign2) { p.arms[1] = SIGN_ARM; sign = 2; }
      return { world: [PIC[0] + SEAT, PIC[1], PIC[2] + 0.05], yaw: -PI / 2, pitch, pose: { ...p, bob: 0.03 * b, nod: 0.12 * b }, sign };
    } else {
      p = { arms: [{ raise: 0.15, fwd: 0, bend: 0.2 }, WAVE(t, ev.endCard + 0.3)] };
      return { world: [PIC[0] + 0.55, PIC[1], PIC[2] + 1.6], yaw: 0, pitch, pose: p, sign };
    }
    p.bob = (p.bob || 0) + 0.03 * b; p.nod = (p.nod || 0) + 0.12 * b;
    return { world: w, yaw, pitch, pose: p, sign };
  }

  // ================= build the world =================
  function build() {
    const { THREE, makeCast } = globalThis.THREE3D;
    const Cast = makeCast(THREE), PAL = Cast.PAL;
    const canvas = document.createElement('canvas');
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(PIXEL_RATIO); // rendered larger, drawn down onto the 2D canvas: finer edges
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(SKY.horizon);
    scene.fog = new THREE.Fog(SKY.horizon, 55, 330); // haze toward the horizon colour
    const camera = new THREE.PerspectiveCamera(35, W / H, 0.05, 900);
    scene.add(new THREE.HemisphereLight('#D4E7F7', '#7FB356', 1.55)); // sky light from above, grass bounce from below: shadows stay soft green, not black
    const sun = new THREE.DirectionalLight('#FFEBC9', 2.2); // warm mid-morning sun from the side
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 60 });
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
    scene.add(sun, sun.target);

    // sky: a gradient dome (soft blue overhead, pale at the horizon) that travels with the camera
    const sky = new THREE.Mesh(new THREE.SphereGeometry(800, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color(SKY.top) }, mid: { value: new THREE.Color(SKY.mid) }, low: { value: new THREE.Color(SKY.horizon) } },
      vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 low; varying vec3 vP; void main() { float h = normalize(vP).y; vec3 c = h < 0.0 ? low : mix(mix(low, mid, smoothstep(0.0, 0.18, h)), top, smoothstep(0.18, 0.75, h)); gl_FragColor = vec4(c, 1.0); }',
    }));
    sky.renderOrder = -1; sky.frustumCulled = false; scene.add(sky);
    // clouds: soft white puffs of merged spheres at several depths (plain white, light blue-grey shading only, nothing that could read as a face)
    const cloudMat = new THREE.MeshToonMaterial({ color: '#FFFFFF', emissive: '#AFC3D6', emissiveIntensity: 0.62, gradientMap: Cast.ramp, fog: false });
    const crnd = U.mulberry32(911), clouds = [];
    for (let i = 0; i < 22; i++) {
      const c = new THREE.Group(), n = 5 + Math.floor(crnd() * 4), w = 20 + crnd() * 18;
      for (let j = 0; j < n; j++) { const r = w * (0.22 + 0.16 * crnd()) * (1 - Math.abs(j / (n - 1) - 0.5)); const m = new THREE.Mesh(new THREE.SphereGeometry(Math.max(r, w * 0.14), 16, 10), cloudMat); m.position.set((j / (n - 1) - 0.5) * w * 1.6, r * 0.35 * crnd(), (crnd() - 0.5) * w * 0.5); c.add(m); }
      { const base = new THREE.Mesh(new THREE.SphereGeometry(w * 0.5, 16, 8), cloudMat); base.scale.set(1.9, 0.32, 0.8); base.position.y = -w * 0.08; c.add(base); }
      const a = crnd() * 2 * PI, rad = 160 + crnd() * 260;
      c.userData = { x: Math.cos(a) * rad, y: 40 + crnd() * 60, z: -15 + Math.sin(a) * rad, v: 0.35 + crnd() * 0.5 };
      c.scale.y = 0.75; scene.add(c); clouds.push(c);
    }
    // ground beyond the modelled land, out to the horizon (four flat skirts around the height field, under the haze)
    for (const [w, d, x, z] of [[1700, 800, 0, -460], [1700, 800, 0, 490], [800, 152, -470, 15], [800, 152, 470, 15]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), Cast.toon('#8DC05A')); m.rotation.x = -PI / 2; m.position.set(x, -0.02, z); scene.add(m); }
    // far hills all round in hazy blue-green, nearer ones greener
    { const hr = U.mulberry32(77);
      for (let i = 0; i < 26; i++) { const a = (i / 26) * 2 * PI + hr() * 0.2, far = i % 2, rad = far ? 260 + hr() * 80 : 150 + hr() * 50; const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), Cast.toon(far ? '#9DBFAE' : '#8FBF84'));
        m.scale.set(45 + 40 * hr(), (far ? 22 : 12) + 14 * hr(), 30 + 20 * hr()); m.position.set(Math.cos(a) * rad, -3, -15 + Math.sin(a) * rad); m.rotation.y = -a; scene.add(m); } }
    // ground: the hill, the valley and the stream bed, one height field
    const g = new THREE.PlaneGeometry(140, 150, 280, 300); g.rotateX(-PI / 2); g.translate(0, 0, 15);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, groundY(pos.getX(i), pos.getZ(i)));
    g.computeVertexNormals();
    { // gentle colour variation: lighter and yellower patches, darker hollows (seeded, smooth noise)
      const col = new Float32Array(pos.count * 3), base = new THREE.Color('#8DC05A'), warm = new THREE.Color('#A9C95E'), cool = new THREE.Color('#78B257'), c = new THREE.Color();
      for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), n = Math.sin(x * 0.21 + z * 0.13) * 0.5 + Math.sin(x * 0.07 - z * 0.19 + 1.3) * 0.35 + Math.sin(x * 0.5 + z * 0.43) * 0.15;
        c.copy(base).lerp(n > 0 ? warm : cool, Math.min(1, Math.abs(n) * 0.9)); col.set([c.r, c.g, c.b], i * 3); }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    }
    const ground = new THREE.Mesh(g, Cast.toon('#FFFFFF', { vertexColors: true })); ground.receiveShadow = true; scene.add(ground);
    // the zigzag path
    {
      const n = 220, pts = [], idx = [];
      for (let i = 0; i <= n; i++) {
        const h = i / n, d = chordDir(h), nx = -d[2], nz = d[0], k = Math.hypot(nx, nz);
        for (const s of [-1, 1]) { const x = pathX(h) + (s * 0.6 * nx) / k, z = pathZ(h) + (s * 0.6 * nz) / k; pts.push(x, groundY(x, z) + 0.025, z); }
        if (i < n) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      }
      const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); pg.setIndex(idx); pg.computeVertexNormals();
      const path = new THREE.Mesh(pg, Cast.toon('#D2B07A', { side: THREE.DoubleSide })); path.receiveShadow = true; scene.add(path);
    }
    // water
    const water = new THREE.Mesh(new THREE.PlaneGeometry(140, STREAM[1] - STREAM[0] - 0.3), Cast.toon('#8CCFC3'));
    water.rotation.x = -PI / 2; water.position.set(0, WATER_Y, (STREAM[0] + STREAM[1]) / 2); water.receiveShadow = true; scene.add(water);
    const stone = Cast.part(new THREE.CylinderGeometry(STONE_R, STONE_R * 1.1, 0.4, 20), '#9A9A92'); stone.position.set(STONE[0], STONE_TOP - 0.2, STONE[1]); scene.add(stone);
    // distant hills on the far horizon
    const rnd = U.mulberry32(2207);
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), Cast.toon(i % 2 ? '#A9CF86' : '#9CC77A')); m.scale.set(30 + 20 * rnd(), 7 + 6 * rnd(), 18); m.position.set(-110 + i * 45 + 10 * rnd(), -2, 95 + 25 * rnd()); scene.add(m); }
    // grass tufts (seeded), off the path and out of the stream
    {
      const N = 5200, tuft = new THREE.InstancedMesh(new THREE.ConeGeometry(0.05, 0.28, 4), Cast.toon('#FFFFFF'), N), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), tc = new THREE.Color();
      let k = 0;
      while (k < N) {
        const near = k < 3400, hh = rnd(), x = near ? pathX(hh) + (rnd() * 2 - 1) * 7 : (rnd() * 2 - 1) * 26, z = near ? pathZ(hh) + (rnd() - 0.5) * 3 : -44 + rnd() * 74; // denser along the path, where the cameras are
        const hz = (z + LEN) / LEN;
        if (hz > -0.02 && hz < 1.05 && Math.abs(x - pathX(hz)) < 1.0) continue;
        if (z > STREAM[0] - 0.3 && z < STREAM[1] + 0.2) continue;
        const s = 0.6 + 0.8 * rnd();
        m4.compose(new THREE.Vector3(x, groundY(x, z) + 0.1 * s, z), q.setFromEuler(e.set((rnd() - 0.5) * 0.5, 0, (rnd() - 0.5) * 0.5)), new THREE.Vector3(s, s, s));
        tuft.setColorAt(k, tc.set(rnd() < 0.5 ? '#5E9E3C' : rnd() < 0.6 ? '#6DAA45' : '#4F8F37'));
        tuft.setMatrixAt(k++, m4);
      }
      tuft.receiveShadow = true; scene.add(tuft);
      // flowers: little white and yellow dots in the grass (plain spheres, scattered singly)
      const NF = 900, fl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 8, 6), Cast.toon('#FFFFFF'), NF);
      let f = 0;
      while (f < NF) {
        const hh = rnd(), x = pathX(hh) + (rnd() * 2 - 1) * 12, z = pathZ(hh) + (rnd() - 0.5) * 4, hz = (z + LEN) / LEN;
        if (hz > -0.02 && hz < 1.05 && Math.abs(x - pathX(hz)) < 0.9) continue;
        if (z > STREAM[0] - 0.4 && z < STREAM[1] + 0.3) continue;
        if (Math.hypot(x - PIC[0], z - PIC[2]) < 1.6) continue;
        m4.makeTranslation(x, groundY(x, z) + 0.06, z); fl.setMatrixAt(f, m4); fl.setColorAt(f++, tc.set(rnd() < 0.55 ? '#FFFFFF' : '#F6D04D'));
      }
      scene.add(fl);
    }
    // more trees and bushes in the middle and far distance (well off the path and the stream, never between a camera and the action)
    { const tr = U.mulberry32(4242), canopy = ['#4F8A3B', '#5A9443', '#477F35'];
      for (let i = 0, made = 0; made < 46 && i < 2000; i++) {
        const x = (tr() * 2 - 1) * 66, z = -58 + tr() * 145, hz = (z + LEN) / LEN;
        if (Math.abs(x) < 14 && z > -50 && z < 12) continue; // the hill face and the near bank, where the action is
        if (z > STREAM[0] - 2 && z < STREAM[1] + 2) continue;
        if (Math.hypot(x - TREE[0], z - TREE[2]) < 12) continue;
        void hz; made++;
        const big = tr() < 0.6, grp = new THREE.Group(), y = groundY(x, z), sc = 0.8 + 0.7 * tr();
        if (big) { const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.24, 2.6, 8), Cast.toon('#8E6444')); tk.position.y = 1.3; grp.add(tk);
          for (const [cx, cy, cz, r] of [[0, 3.0, 0, 1.3], [0.8, 2.6, 0.2, 0.95], [-0.7, 2.7, -0.2, 1.0]]) { const c = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), Cast.toon(canopy[Math.floor(tr() * 3)])); c.position.set(cx, cy, cz); grp.add(c); } }
        else for (const [cx, cy, cz, r] of [[0, 0.4, 0, 0.55], [0.4, 0.3, 0.15, 0.4], [-0.35, 0.3, 0.1, 0.42]]) { const c = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), Cast.toon(canopy[Math.floor(tr() * 3)])); c.position.set(cx, cy, cz); grp.add(c); }
        grp.position.set(x, y, z); grp.scale.setScalar(sc); grp.rotation.y = tr() * 6.3; grp.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(grp);
      } }
    // the tree, with a root across the last step
    const tree = new THREE.Group(); tree.position.set(...TREE); scene.add(tree);
    const trunk = Cast.part(new THREE.CylinderGeometry(0.18, 0.28, 3.2, 12), '#8E6444'); trunk.position.y = 1.6; tree.add(trunk);
    [[0, 3.6, 0, 1.6], [1.1, 3.2, 0.3, 1.2], [-1.0, 3.3, -0.2, 1.25], [0.2, 4.4, -0.3, 1.15]].forEach(([x, y, z, r]) => { const c = Cast.part(new THREE.SphereGeometry(r, 20, 14), '#4F8A3B'); c.position.set(x, y, z); tree.add(c); });
    { const rp = P(LM.lastStep), root = Cast.part(new THREE.TorusGeometry(0.4, 0.07, 6, 14, PI), '#8E6444'); root.position.set(rp[0], rp[1] - 0.36, rp[2]); /* mostly buried: a low hump he slides over */ root.rotation.y = heading(LM.lastStep) + PI / 2; scene.add(root); }
    // rocks: the ones the rolls hit (from score.rocks), the pebble, and a few seeded ones on the slope
    for (const r of S.rocks) { const p = P(r.h, LATERAL[r.roll]), big = r.roll === 'roll3' ? 0.45 : r.roll === 'apple' ? 0.16 : 0.32; const m = Cast.part(new THREE.DodecahedronGeometry(big), '#8F8F88'); m.scale.y = 0.65; m.position.set(p[0], p[1] + big * 0.25, p[2]); scene.add(m); }
    { const p = P(LM.pebble, -0.1), m = Cast.part(new THREE.SphereGeometry(0.06, 10, 8), '#8F8F88', { outline: 0.006 }); m.position.set(p[0] + 0.06, p[1] + 0.03, p[2] - 0.12); scene.add(m); }
    for (let i = 0; i < 10; i++) { const h = 0.1 + 0.85 * rnd(), side = rnd() < 0.5 ? -1 : 1, p = P(h, side * (2.2 + 3 * rnd())), r = 0.2 + 0.3 * rnd(); const m = Cast.part(new THREE.DodecahedronGeometry(r), '#8F8F88'); m.scale.y = 0.6; m.position.set(p[0], p[1] + r * 0.2, p[2]); scene.add(m); }
    // the bush
    const bush = new THREE.Group(); bush.position.set(...BUSH); scene.add(bush);
    [[0, 0.45, 0, 0.55], [0.4, 0.35, 0.2, 0.42], [-0.38, 0.33, 0.15, 0.44], [0.1, 0.32, -0.38, 0.42], [0, 0.78, 0.05, 0.38]].forEach(([x, y, z, r]) => { const c = Cast.part(new THREE.SphereGeometry(r, 16, 12), '#4F8A3B'); c.position.set(x, y, z); bush.add(c); });

    // cast and props
    const stick = Cast.stick(), dot = Cast.dot(), ember = Cast.ember();
    for (const c of [stick, dot, ember]) { c.root.rotation.order = 'YXZ'; scene.add(c.root); }
    const basket = Cast.basket(); basket.root.rotation.order = 'YXZ'; scene.add(basket.root);
    const apple = Cast.part(new THREE.SphereGeometry(0.09, 16, 12), '#D9483B'); scene.add(apple);
    { const stalk = Cast.part(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 5), '#5E4A2E', { outline: 0 }); stalk.position.y = 0.1; apple.add(stalk); }
    const bottle = Cast.part(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 14), '#BDE6DE'); scene.add(bottle);
    { const cap = Cast.part(new THREE.CylinderGeometry(0.025, 0.025, 0.06, 10), '#2A9D8F', { outline: 0 }); cap.position.y = 0.18; bottle.add(cap); }
    const BLANKET_C = '#F2B84B';
    const folded = Cast.part(new THREE.BoxGeometry(0.5, 0.12, 0.34), BLANKET_C); scene.add(folded);
    const clothGeo = new THREE.PlaneGeometry(1.6, 1.2, 12, 9);
    const cloth = new THREE.Mesh(clothGeo, Cast.toon(BLANKET_C, { side: THREE.DoubleSide })); cloth.castShadow = true; cloth.receiveShadow = true; cloth.frustumCulled = false; scene.add(cloth);
    const clothRest = Float32Array.from(clothGeo.attributes.position.array);
    const tether = Cast.part(new THREE.BoxGeometry(0.05, 1, 0.02), BLANKET_C, { outline: 0 }); scene.add(tether);
    const sign1 = Cast.sign('Need a hand?', { w: 1.15, h: 0.66 }), sign2 = Cast.sign('He likes it.', { w: 1.15, h: 0.66 }); scene.add(sign1.root, sign2.root);
    const fly = Cast.butterfly(); fly.root.scale.setScalar(2.3); scene.add(fly.root);
    const leafA = Cast.leaf(), leafE = Cast.leaf(); leafE.scale.multiplyScalar(2.4); leafA.scale.multiplyScalar(2.2); scene.add(leafA, leafE);
    const cords = [0, 1].map(() => { const m = Cast.part(new THREE.CylinderGeometry(0.012, 0.012, 1, 6), '#8E6444', { outline: 0 }); m.visible = false; scene.add(m); return m; });
    // picnic: napkins, bread (a loaf, then three pieces), nine dates, three cups with water
    const picnic = new THREE.Group(); picnic.position.set(...PIC); scene.add(picnic);
    const SPOTS = [[-0.45, 0.38], [0.45, 0.38], [0, -0.42]]; // Stick's, Dot's and Ember's shares, clear of their legs (z ≈ 0)
    const napkins = SPOTS.map(([x, z]) => { const n = Cast.part(new THREE.BoxGeometry(0.24, 0.006, 0.24), '#FFFFFF', { outline: 0.004, shadow: false }); n.position.set(x, 0.012, z); picnic.add(n); return n; });
    const loaf = Cast.part(new THREE.CapsuleGeometry(0.07, 0.22, 6, 12), '#D9A55B'); loaf.rotation.z = PI / 2; loaf.position.set(0.55, 0.08, -0.32); picnic.add(loaf);
    const pieces = SPOTS.map(() => { const b = Cast.part(new THREE.CapsuleGeometry(0.055, 0.05, 6, 10), '#D9A55B'); b.rotation.z = PI / 2; picnic.add(b); return b; });
    const dates = Array.from({ length: 9 }, (_, i) => { const d = Cast.part(new THREE.SphereGeometry(0.025, 10, 8), '#6B3A22', { outline: 0.004 }); d.scale.set(1.5, 0.8, 1); const [x, z] = SPOTS[i % 3]; d.position.set(x - 0.06 + 0.06 * Math.floor(i / 3), 0.03, z + 0.07); picnic.add(d); return d; });
    const cups = SPOTS.map((_, i) => { const c = Cast.part(new THREE.CylinderGeometry(0.05, 0.04, 0.11, 14, 1, true), '#FFFFFF', { side: THREE.DoubleSide }); c.position.set(0.32 + 0.17 * i, 0.055, -0.62); /* a row in front of Dot, who pours */ picnic.add(c); const wtr = new THREE.Mesh(new THREE.CircleGeometry(0.046, 14), Cast.toon('#8CCFC3')); wtr.rotation.x = -PI / 2; c.add(wtr); return { c, wtr }; });
    // bursts: dust, grass bits, leaves and water, thrown fully formed on their hit frame (seeded)
    const BURSTS = [
      { t: ev.appleThuds[0], at: () => { const a = rollAt(rolls.apple, ev.appleThuds[0], { radius: 0.09 }); return P(a.h, a.l); }, n: 10, c: ['#5E9E3C', '#D2B07A'], v: 1.2, r: 0.025 },
      { t: ev.pebble, at: () => P(LM.pebble, -0.1), n: 14, c: ['#D2B07A', '#C9A465'], v: 1.5, r: 0.03 },
      { t: ev.bush, at: () => [BUSH[0], BUSH[1] + 0.6, BUSH[2]], n: 18, c: ['#5E9E3C', '#4F8A3B'], v: 2.2, r: 0.05, leaf: true },
      { t: ev.emberPop1, at: () => [BUSH[0], BUSH[1] + 0.9, BUSH[2]], n: 12, c: ['#5E9E3C', '#4F8A3B'], v: 1.8, r: 0.05, leaf: true },
      { t: ev.rocks2[0], at: () => { const k = rockOf('roll2')[0]; return P(k.h, LATERAL.roll2); }, n: 18, c: ['#D2B07A', '#B8B8B0'], v: 2.0, r: 0.045 },
      { t: ev.launch, at: () => { const k = rockOf('roll3')[0]; return P(k.h, LATERAL.roll3); }, n: 22, c: ['#D2B07A', '#B8B8B0'], v: 2.4, r: 0.05 },
      { t: ev.land3, at: () => [STONE[0], STONE_TOP, STONE[1]], n: 36, c: ['#FFFFFF', '#BDE6DE'], v: 2.8, r: 0.05 },
    ].map((b) => {
      const o = b.at(), r = U.mulberry32(Math.round(b.t * 100));
      return { ...b, o, parts: Array.from({ length: b.n }, () => { const a = r() * 2 * PI, up = 0.4 + 0.6 * r(); return { d: [Math.cos(a) * (1 - up * 0.5), up, Math.sin(a) * (1 - up * 0.5)], v: b.v * (0.5 + 0.7 * r()), r: b.r * (0.6 + 0.8 * r()), c: b.c[r() < 0.5 ? 0 : 1] }; }) };
    });
    const nP = BURSTS.reduce((a, b) => a + b.n, 0);
    const bits = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), Cast.toon('#FFFFFF'), nP); bits.frustumCulled = false;
    { let i = 0; const c = new THREE.Color(); for (const b of BURSTS) for (const q of b.parts) bits.setColorAt(i++, c.set(q.c)); }
    scene.add(bits);

    return { THREE, Cast, renderer, canvas, scene, camera, sun, sky, clouds, stick, dot, ember, basket, apple, bottle, folded, cloth, clothGeo, clothRest, tether, cords, sign1, sign2, fly, leafA, leafE, loaf, pieces, dates, cups, napkins, bits, BURSTS,
      v: new THREE.Vector3(), v2: new THREE.Vector3(), m4: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler() };
  }

  // ================= pose everything for t =================
  const place = (o, p, yaw = 0, pitch = 0, roll = 0) => { o.position.set(p[0], p[1], p[2]); o.rotation.set(pitch, yaw, roll, 'YXZ'); };
  const local = (root, x, y, z) => root.localToWorld(R.v.set(x, y, z)).toArray();

  function basketAt(t, st, dt) {
    const B = R.basket, rad = B.radius;
    const carried = (ch, x, y, z) => { const p = local(ch.root, x, y, z); return { p, yaw: ch.root.rotation.y, pitch: 0, roll: 0 }; };
    const rolling = (r, ext = {}) => { const a = rollAt(r, t, { radius: rad, fall: ext.fall ?? 1.1 }); const p = P(a.h, a.l); p[1] += B.half + a.y; return { p, yaw: heading(a.h), pitch: a.ang, roll: 0, a }; };
    if (t < ev.drop1 + 0.0001 || inn(t, ev.lift1, ev.drop2 - 0.25)) {
      if (t >= ev.drop1) return carried(R.stick, 0, 0.85, 0.6);
      const o = carried(R.stick, 0, 0.85, 0.6);
      const w = seg(t, ev.wobble[0], ev.wobble[0] + 0.1); // juggled during the wobble
      if (w) { o.p[1] += 0.12 * Math.abs(Math.sin((t - ev.pebble) * 9)) * w; o.roll = 0.3 * Math.sin((t - ev.pebble) * 11) * w; }
      return o;
    }
    if (t < ev.lift1) { const o = rolling(rolls.roll1, { fall: 0.85 }); o.pitch = lerp(o.pitch, upright(o.pitch), seg(t, ev.bush - 0.3, ev.bush)); if (t >= ev.bush) o.p[1] -= 0.15; return o; }
    if (t < ev.balanced) {
      const o = rolling(rolls.roll2, { fall: 1.2 });
      o.pitch = lerp(o.pitch, upright(o.pitch), smooth(seg(t, ev.teeter[0] - 0.4, ev.settle2)));
      o.pitch += 0.22 * Math.sin((t - ev.teeter[0]) * 22) * bump(t, ev.teeter[0], ev.settle2); // teeters at the edge, settles
      if (t < ev.drop2 + 0.15) { const c0 = carried(R.stick, 0, 0.85, 0.6), u = smooth(seg(t, ev.drop2 - 0.25, ev.drop2 + 0.15)); o.p = c0.p.map((v, i) => lerp(v, o.p[i], u)); o.yaw = lerp(c0.yaw, o.yaw, u); o.pitch *= u; } // slips out of his arms instead of jumping to the path
      return o;
    }
    if (t < ev.tip) { const hd = R.stick.head.getWorldPosition(R.v2); return { p: [hd.x, hd.y + R.stick.headR + 0.2 + B.half, hd.z], yaw: R.stick.root.rotation.y, pitch: 0, roll: stackSway(t) }; }
    if (t < ev.basketLift) {
      const o = rolling(rolls.roll3, { fall: 2.2 });
      if (t > ev.launch) { const a0 = rollAt(rolls.roll3, ev.launch, { radius: rad }).ang; o.pitch = lerp(a0, upright(a0 + 3 * PI), ease.outQuad(seg(t, ev.launch, ev.land3))); } // turns over in the air and lands upright
      if (t < rolls.roll3.bounces[0].t) { o.pitch = 1.2 * seg(t, ev.tip, rolls.roll3.bounces[0].t); const k = SIDE_TIP * (1 - seg(t, ev.tip, rolls.roll3.bounces[0].t)), y = R.stick.root.rotation.y; o.p = [o.p[0] + k * Math.cos(y), o.p[1], o.p[2] - k * Math.sin(y)]; } /* tips forwards off his head and to his side, clear of his head */
      if (t < ev.tip + 0.3) { const hd = R.stick.head.getWorldPosition(R.v2), hp = [hd.x, hd.y + R.stick.headR + 0.2 + B.half, hd.z], v = seg(t, ev.tip, ev.tip + 0.3), u = v * v * (2 - v), uh = ease.outQuad(v); o.p = hp.map((q, i) => i === 1 ? lerp(q, o.p[i], v * v) + 0.3 * Math.sin(PI * v) : lerp(q, o.p[i], uh)); /* sideways first, then down: never across his head */ o.roll = lerp(stackSway(ev.tip), 0, u); } // slides off his head instead of jumping
      if (t >= ev.land3) { o.p = [STONE[0], STONE_TOP + B.half + 0.02, STONE[1]]; o.pitch = 0; }
      return o;
    }
    if (t < ev.climbTogether[0]) { // Dot lifts it by one handle on "It has two handles."; the other stops in front of Stick
      const D = R.dot.root.position, dx = STICK_REST[0] - D.x, dz = STICK_REST[2] - D.z, n = Math.hypot(dx, dz), dir = [dx / n, dz / n];
      const hand = R.dot.arms[1].hand.getWorldPosition(R.v2), held = [hand.x + dir[0] * 0.2, hand.y - 0.4, hand.z + dir[1] * 0.2];
      const rest = [STONE[0], STONE_TOP + B.half + 0.02, STONE[1]], u = smooth(seg(t, ev.basketLift, ev.twoHandles));
      return { p: rest.map((v, i) => lerp(v, held[i], u)), yaw: lerp(heading(LM.steppingStone), Math.atan2(-dir[1], dir[0]), u), pitch: 0, roll: 0 };
    }
    if (t < 78) { // between them: a handle each, swinging a little
      const s = R.stick.root.position, d = R.dot.root.position, sw = Math.sin(walkPhase(lerp(SH.foot, 0.06, rampEase(seg(t, ev.climbTogether[0], ev.climbTogether[1]), 0.15, 0.15))));
      return { p: [(s.x + d.x) / 2, (s.y + d.y) / 2 + 0.58 + 0.03 * sw, (s.z + d.z) / 2], yaw: R.stick.root.rotation.y + PI / 2, pitch: 0.12 * sw * (t < ev.climbTogether[1] ? 1 : 0), roll: 0 };
    }
    if (t < ev.endCard) { const c = smooth(seg(t, ev.creep[0], ev.creep[1])); return { p: [BASKET_PIC[0], BASKET_PIC[1] + B.half, BASKET_PIC[2] + 0.22 * c], yaw: 0, pitch: 0.06 * bump(t, ev.creep[0], ev.grab), roll: 0 }; }
    return { p: [PIC[0], PIC[1] + B.half, PIC[2] + 0.9], yaw: 0, pitch: 0, roll: 0 };
  }

  // Ember: rides the basket, tumbles, pops out of the bush, follows the apple, rolls down for fun
  function emberAt(t, bk) {
    const topOfBasket = (dx = -0.08) => { R.basket.root.updateMatrixWorld(); const p = R.basket.root.localToWorld(R.v.set(dx, R.basket.top, 0)).toArray(); return p; };
    const ground = (h, l) => P(h, l);
    const hopArc = (t0, t1, a, b, hgt = 0.5) => { const u = seg(t, t0, t1); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + hgt * 4 * u * (1 - u), lerp(a[2], b[2], u)]; };
    const landSq = (t0) => (t >= t0 && t < t0 + 0.15 ? 1 - (t - t0) / 0.15 : 0);
    let p, yaw = bk.yaw, pitch = 0, roll = 0, pose = {}, hidden = false;
    const ride = (spin) => { p = topOfBasket(0); if (spin === 'tumble') pitch = bk.pitch; else if (spin === 'spin') yaw = bk.yaw + (t - ev.drop2) * 14 * (1 - seg(t, 40.5, ev.settle2)); };
    if (t < ev.emberOn1) {
      const g = ground(SH.foot, 1.4); // off to the side, out of the grass-level lens
      p = t < 9.65 ? g : hopArc(9.65, ev.emberOn1, g, topOfBasket(), 0.6); yaw = heading(SH.foot) + PI;
      pose.lift = 0.04 * Math.abs(Math.sin(t * 2.5));
    } else if (t < ev.drop1) { p = topOfBasket(); pose.squash = landSq(ev.emberOn1); pose.lift = 0.02 * Math.abs(Math.sin(walkPhase(R.stickH)));
    } else if (t < ev.bush - 0.25) { p = [bk.p[0] - 0.6 * bump(t, ev.drop1, ev.drop1 + 0.7), bk.p[1] - 0.35 * bump(t, ev.drop1 - 0.05, ev.drop1 + 0.6) + R.basket.top + 0.12 * Math.abs(Math.sin(2 * bk.pitch)) + 0.03 * Math.abs(Math.sin(t * 16)), bk.p[2]]; pose.tilt = 0.25 * Math.sin(t * 8); } // thrown to the far side of Stick as he trips, then log-rolls on top, never under it
    else if (t < ev.emberPop1) { p = [BUSH[0], BUSH[1] + 0.05, BUSH[2]]; hidden = true; } // inside the bush
    else if (t < 22.2) { p = [BUSH[0], BUSH[1] + 1.5, BUSH[2]]; pose.squash = -0.3 * (t < ev.emberPop1 + 0.12 ? 1 : 0); } // pops out on the frame
    else if (t < 22.6) p = hopArc(22.2, 22.6, [BUSH[0], BUSH[1] + 1.5, BUSH[2]], EMBER_WAIT, 0.4);
    else if (t < ev.lift1) p = EMBER_WAIT;
    else if (t < 26) p = hopArc(ev.lift1, 26, EMBER_WAIT, ground(SH.stack, 0.55), 1.4);
    else if (t < 29.2) p = ground(SH.stack, 0.55);
    else if (t < ev.emberOn2) p = hopArc(29.2, ev.emberOn2, ground(SH.stack, 0.55), [0, 0, 0].map((_, i) => topOfBasket()[i] + (i === 1 ? 0.22 : 0)), 0.7);
    else if (t < ev.drop2) { p = topOfBasket(); p[1] += 0.22; pose.squash = landSq(ev.emberOn2); } // on top of blanket and bottle
    else if (t < ev.balanced) ride('spin');
    else if (t < ev.emberOn3 - 0.35) { p = ground(SH.bottom, 0.6); yaw = heading(SH.bottom) + PI; }
    else if (t < ev.emberOn3) p = hopArc(ev.emberOn3 - 0.35, ev.emberOn3, ground(SH.bottom, 0.6), topOfBasket(), 1.0);
    else if (t < ev.tip) { p = topOfBasket(); pose.squash = landSq(ev.emberOn3); }
    else if (t < ev.land3) { p = [bk.p[0], bk.p[1] + R.basket.top + 0.12 * Math.abs(Math.sin(2 * bk.pitch)), bk.p[2]]; pitch = bk.pitch; } // tumbles end over end, always above the basket
    else if (t < ev.stoneStep - 0.4) p = topOfBasket(0);
    else if (t < ev.stoneStep) p = hopArc(ev.stoneStep - 0.4, ev.stoneStep, [STONE[0], STONE_TOP + 0.42, STONE[1]], EMBER_BANK, 0.7);
    else if (t < ev.climbTogether[0]) { p = [...EMBER_BANK]; yaw = heading(1) + PI; if (t >= ev.emberApple) { const u = seg(t, ev.emberApple, ev.emberApple + 0.45); p[1] += 0.35 * 4 * u * (1 - u); pose.squash = t < ev.emberApple + 0.05 ? -0.35 : 0; } }
    else if (t < 78) { const h = lerp(SH.foot + 0.012, 0.075, rampEase(seg(t, ev.climbTogether[0], ev.climbTogether[1]), 0.15, 0.15)); p = ground(h - 0.04, 0); yaw = heading(h) + PI; pose.lift = 0.04 * Math.abs(Math.sin(t * 9)); } // shoves the apple uphill
    else if (t < 90.3) { p = [PIC[0], PIC[1], PIC[2] - 0.75]; yaw = 0; if (inn(t, ev.appleToEmber, ev.appleToEmber + 0.4)) { const u = seg(t, ev.appleToEmber, ev.appleToEmber + 0.4); pose.lift = 0.3 * 4 * u * (1 - u); } }
    else if (t < ev.emberOn4) p = hopArc(90.3, ev.emberOn4, [PIC[0], PIC[1], PIC[2] - 0.75], topOfBasket(0), 0.6);
    else if (t < ev.emberSlide) { p = topOfBasket(0); pose.squash = landSq(ev.emberOn4); }
    else if (t < ev.emberStar) { // tumbles end over end down the whole hill
      const a = rollAt(rolls.ember, t, { radius: 0.15, fall: 0, hopScale: 1 }); p = P(a.h, a.l); p[1] += a.y; yaw = heading(a.h); pitch = a.ang - rollAt(rolls.ember, ev.emberSlide, { radius: 0.15, fall: 0, hopScale: 1 }).ang; /* starts upright: no snap */
      if (t < ev.emberSlide + 0.25) { const top = topOfBasket(0); const u = smooth(seg(t, ev.emberSlide, ev.emberSlide + 0.25)); p = p.map((v, i) => lerp(top[i], v, u)); }
      if (t >= ev.tumble[1]) pitch = upright(pitch);
    } else if (t < rolls.ember.again.t0) { // pops up with a star, climbs two steps
      const at = (h) => P(h, emberLane(h));
      if (t < ev.emberStar + 0.3) p = hopArc(ev.emberStar, ev.emberStar + 0.3, at(1), at(1), 0.4);
      else if (t < ev.emberClimb[0] + 0.25) p = hopArc(ev.emberClimb[0], ev.emberClimb[0] + 0.25, at(1), at(0.97), 0.25);
      else p = hopArc(ev.emberClimb[1], ev.emberClimb[1] + 0.25, at(0.97), at(0.94), 0.25);
      yaw = heading(0.97) + PI;
    } else if (t < ev.endCard) { const ag = rolls.ember.again, u = seg(t, ag.t0, ag.t1), h = lerp(ag.from, ag.to, u * u); p = P(h, emberLane(h)); yaw = heading(h); pitch = (arc(h) - arc(ag.from)) / 0.15; if (t >= ag.t1) pitch = upright(pitch); }
    else { p = [PIC[0], PIC[1], PIC[2] + 1.75]; yaw = 0; pose.lift = 0.15 * Math.abs(Math.sin(t * 6)); }
    for (const h0 of [9.65, 22.2, ev.lift1, 29.2, ev.stoneStep - 0.4, 90.3, ev.emberStar, ev.emberClimb[0], ev.emberClimb[1]]) if (inn(t, h0 - 0.15, h0)) pose.squash = Math.max(pose.squash || 0, 0.8 * bump(t, h0 - 0.15, h0)); // a crouch before every hop
    return { p, yaw, pitch, roll, pose, hidden };
  }

  // the blanket: folded, a sail, a cape, spread on the ground (one deformable cloth)
  function clothShape(mode, t, anchor) {
    const a = R.clothGeo.attributes.position, r = R.clothRest;
    for (let i = 0; i < a.count; i++) {
      const x = r[i * 3], y = r[i * 3 + 1], u = x / 1.6 + 0.5, v = y / 1.2 + 0.5;
      let X = x, Y = y, Z = 0;
      if (mode === 'canopy') { X = x * 0.9; Z = y; Y = 0.35 * Math.sin(PI * u) * Math.sin(PI * v) + 0.04 * Math.sin(t * 17 + u * 6 + v * 4); }
      else if (mode === 'sail') { Y = y + 0.6; Z = 0.35 * Math.sin(PI * u) * Math.sin(PI * v * 0.9) + 0.05 * Math.sin(t * 17 + u * 6 + v * 4); }
      else if (mode === 'cape') { X = x * 0.45; Y = -(1 - v) * 0.95; Z = -0.12 - 0.35 * (1 - v) - 0.08 * Math.sin(t * 15 + v * 5 + u * 3) * (1 - v); }
      else { Z = y; Y = 0.012 + 0.03 * Math.sin(u * 9 + v * 7) * anchor; }
      a.setXYZ(i, X, Y, Z);
    }
    a.needsUpdate = true; R.clothGeo.computeVertexNormals();
  }

  function update(t) {
    const { stick, dot, ember } = R;
    // characters
    const st = stickAt(t), dt = dotAt(t);
    R.stickH = st.h ?? 0;
    place(stick.root, st.world, st.yaw, st.pitch); stick.pose(st.pose);
    place(dot.root, dt.world, dt.yaw, dt.pitch); dot.pose(dt.pose);
    stick.root.updateMatrixWorld(true); dot.root.updateMatrixWorld(true);
    // basket, Ember, apple
    const bk = basketAt(t, st, dt);
    place(R.basket.root, bk.p, bk.yaw, bk.pitch, bk.roll); R.basket.root.updateMatrixWorld(true);
    const em = emberAt(t, bk);
    place(ember.root, em.p, em.yaw, em.pitch, em.roll);
    { // he turns about his middle, so a roll never sinks him into the path; while turned or tumbling his legs are tucked in
      const wrap = (a) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), c = 0.27, v = R.v.set(0, c, 0).applyEuler(ember.root.rotation);
      ember.root.position.x -= v.x; ember.root.position.y += c - v.y; ember.root.position.z -= v.z;
      em.pose.tuck = wrap(em.pitch) > 0.08 || wrap(em.roll) > 0.08 || inn(t, ev.tip, ev.land3) || inn(t, ev.emberSlide, ev.emberStar) || inn(t, rolls.ember.again.t0, rolls.ember.again.t1);
    }
    ember.pose(em.pose); ember.root.visible = !em.hidden; ember.root.updateMatrixWorld(true);
    R.emberHidden = em.hidden;
    // the apple: rolls to Stick's shoe, rides the basket, sits beside Ember, is pushed uphill, shared
    let ap;
    if (t < ev.applePick) { const a = rollAt(rolls.apple, t, { radius: 0.09, fall: 0.35 }); ap = P(Math.min(a.h, 0.979), a.l); ap[1] += 0.09 + a.y; R.apple.rotation.set(a.ang, heading(a.h), 0, 'YXZ'); }
    else if (t < ev.appleOnTop) { const a = P(0.979, LATERAL.apple), b = local(R.basket.root, 0.25, R.basket.top + 0.09, 0.13), u = smooth(seg(t, ev.applePick, ev.appleOnTop)); ap = a.map((v, i) => lerp(v + (i === 1 ? 0.09 : 0), b[i], u)); ap[1] += 0.5 * 4 * u * (1 - u); }
    else if (t < ev.emberOn3) ap = t >= ev.blanketOn && t < ev.basketLift ? local(R.basket.root, 0, 0, 0) : local(R.basket.root, 0.25, R.basket.top + 0.09, 0.13); // inside the basket while it is stacked
    else if (t < ev.stoneStep - 0.4) ap = local(R.basket.root, 0.25, R.basket.top + 0.09, 0.13); // beside Ember, never on him
    else if (t < 78) ap = local(ember.root, 0.28, 0.09 + (t >= ev.climbTogether[0] ? 0 : 0), t >= ev.climbTogether[0] ? 0.25 : 0);
    else if (t < ev.appleToEmber) ap = [PIC[0] - 0.6, PIC[1] + 0.09, PIC[2] - 0.4]; // beside Stick, out of his reach for the dates
    else ap = [PIC[0] - 0.25, PIC[1] + 0.09, PIC[2] - 0.52];
    R.apple.position.set(...ap); R.apple.visible = !(t >= ev.blanketOn && t < ev.emberOn3);
    // the bottle
    let bo, bRot = [PI / 2, 0, 0];
    if (t < ev.bottleOn) bo = P(SH.stack, 0.75);
    else if (t < ev.drop2) { bo = local(R.basket.root, 0, R.basket.top + 0.17, 0); bRot = [0, R.basket.root.rotation.y, PI / 2]; }
    else if (t < ev.balanced) bo = P(SH.top2, -0.5);
    else if (t < ev.tip) { bo = local(R.basket.root, -0.26, R.basket.top + 0.15, -0.12); bRot = [0, R.basket.root.rotation.y, R.basket.root.rotation.z]; } // stands on the lid beside Ember
    else if (t < 78) bo = P(LM.lastStep, 1.1);
    else { bo = [PIC[0] + 0.85, PIC[1] + 0.15, PIC[2] - 0.38]; bRot = [0, 0, 0]; const pi = ev.pours.findIndex((p) => inn(t, p - 0.15, p + 0.4)); if (pi >= 0) { const c = R.cups[pi].c.getWorldPosition(R.v2); bo = [c.x + 0.08, c.y + 0.22, c.z]; bRot = [0, 0, 1.9]; } }
    if (t < ev.drop2 && t >= ev.bottleOn) {} else if (bo.length && t < 78 && t >= ev.drop2 && !(t >= ev.balanced && t < ev.tip)) bo[1] += 0.05;
    R.bottle.position.set(...bo); R.bottle.rotation.set(...bRot, 'YXZ');
    // the blanket
    const fold = (p, yaw, pitch = 0) => { R.folded.visible = true; R.cloth.visible = false; place(R.folded, p, yaw, pitch); };
    R.cloth.scale.set(1, 1, 1);
    R.tether.visible = false; R.cords.forEach((m) => (m.visible = false));
    const cord = (m, a, b) => { const d = new R.THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]); m.visible = true; m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.scale.set(1, d.length(), 1); m.quaternion.setFromUnitVectors(new R.THREE.Vector3(0, 1, 0), d.normalize()); };
    if (t < ev.blanketOn) fold(P(SH.stack, 0.7).map((v, i) => v + (i === 1 ? 0.06 : 0)), 0.3);
    else if (t < ev.blanketSnap) fold(local(R.basket.root, 0, R.basket.top + 0.06, 0), R.basket.root.rotation.y);
    else if (t < ev.capeOff) {
      R.folded.visible = false; R.cloth.visible = true;
      if (t < ev.drop2) { // opens off the top of the stack on the snap and fills like a canopy high over his head; its front corners in his hands
        clothShape('canopy', t);
        place(R.cloth, local(stick.root, 0, 2.45, 0.55), stick.root.rotation.y); R.cloth.updateMatrixWorld(true);
        [1, -1].forEach((sx, i) => cord(R.cords[i], stick.arms[i].hand.getWorldPosition(new R.THREE.Vector3()).toArray(), R.cloth.localToWorld(new R.THREE.Vector3(sx * 0.7, 0, 0.58)).toArray()));
      } else { clothShape('cape', t); place(R.cloth, local(stick.root, 0, 1.6, -0.06), stick.root.rotation.y, stick.root.rotation.x); }
    } else if (t < ev.balanced) fold(local(stick.root, 0.25, 1.0, 0.25), stick.root.rotation.y);
    else if (t < ev.tip) { const b = stick.spine.localToWorld(R.v.set(0, 0.36, -0.1)).toArray(); fold(b, stick.root.rotation.y, PI / 2 + (stick.spine.rotation.x || 0)); } // strapped flat to his back
    else if (t < ev.blanketFlick) fold(P(LM.lastStep, 1.5).map((v, i) => v + (i === 1 ? 0.06 : 0)), 0.8);
    else { R.folded.visible = false; R.cloth.visible = true; clothShape('flat', t, 1 - seg(t, ev.blanketFlick, ev.blanketFlick + 0.6)); place(R.cloth, PIC, 0); R.cloth.scale.set(1.75, 1, 1.4); } // flicked out flat on its frame
    // signs: held up in Dot's right hand, the card out beside his head, never across one
    R.sign1.root.visible = dt.sign === 1; R.sign2.root.visible = dt.sign === 2;
    if (dt.sign) { const s = dt.sign === 1 ? R.sign1 : R.sign2; const y = dot.root.rotation.y, h = dot.arms[1].hand.getWorldPosition(R.v2); place(s.root, [h.x - 0.3 * Math.cos(y), h.y, h.z + 0.3 * Math.sin(y)], y); } /* card held out beside his head */ // the pole in his hand
    // butterfly: flutters in from the side above the stack, lands on the apple, flies off when it tips
    const ap3 = R.apple.position;
    if (inn(t, 54.2, ev.tip + 1.2)) {
      R.fly.root.visible = true;
      const land = [ap3.x, ap3.y + 0.1, ap3.z];
      let fp;
      if (t < ev.butterflyLand) { const u = seg(t, 54.2, ev.butterflyLand); fp = [land[0] + 2.2 * (1 - u), land[1] + 0.5 * (1 - u) + 0.15 * Math.sin(u * 12), land[2] + 0.8 * (1 - u)]; }
      else if (t < ev.tip) fp = land;
      else { const u = seg(t, ev.tip, ev.tip + 1.2); fp = [land[0] - 1.5 * u, land[1] + 2.5 * u, land[2] - 0.5 * u]; }
      place(R.fly.root, fp, 1.0); R.fly.pose({ flap: t < ev.butterflyLand || t >= ev.tip ? 0.5 + 0.5 * Math.sin(t * 60) : 0.3 + 0.3 * Math.sin(t * 6) });
    } else R.fly.root.visible = false;
    // leaves: one caught on Ember's SIDE after the bush (never on top of him); one drifts from the tree onto Stick's chest
    R.leafE.visible = inn(t, ev.emberPop1, 26);
    if (R.leafE.visible) { R.leafE.position.copy(ember.legs[0].localToWorld(R.v.set(0.05, -0.03, 0.04))); R.leafE.rotation.set(0.9, 0.3, 0.5); } // caught on a leg, well clear of his body (his head)
    R.leafA.visible = inn(t, ev.leaf[0], ev.leafOff + 0.6);
    if (R.leafA.visible) {
      const chest = stick.spine.localToWorld(R.v.set(0, 0.3, 0.06)).toArray();
      const top = [TREE[0] + 0.5, TREE[1] + 3.2, TREE[2] + 1];
      let lp;
      if (t < ev.leafLand) { const u = seg(t, ev.leaf[0], ev.leafLand), k = ease.outQuad(u); lp = [lerp(top[0], chest[0], k) + 0.6 * Math.sin(u * 9) * (1 - u), lerp(top[1], chest[1] + 0.05, k) + 1.5 * Math.sin(PI * u) * (1 - u), lerp(top[2], chest[2], k)]; }
      else if (t < ev.leafOff) lp = [chest[0], chest[1] + 0.02, chest[2]];
      else { const u = seg(t, ev.leafOff, ev.leafOff + 0.6); lp = [chest[0] + 0.3 * u, lerp(chest[1], groundY(chest[0], chest[2]) + 0.02, u), chest[2] + 0.1 * u]; }
      R.leafA.position.set(...lp); R.leafA.rotation.set(0.2 * Math.sin(t * 7), t * 2, 0.1);
    }
    // the picnic spread
    const shown = t >= ev.blanketFlick && t < ev.endCard;
    R.loaf.visible = shown && t < ev.bread[0];
    R.pieces.forEach((b, i) => {
      b.visible = shown && t >= ev.bread[0] && !(t < ev.bread[1] && i === 2);
      const k = 1 - 0.25 * (t >= ev.eat[0]) - 0.25 * (t >= ev.eat[1]);
      const [x, z] = t < ev.bread[1] ? [[0.45, -0.27], [0.62, -0.27], [0.55, -0.27]][i] : [[-0.45, 0.38], [0.45, 0.38], [0, -0.42]][i];
      b.position.set(x, 0.06, z); b.scale.setScalar(k);
    });
    R.napkins.forEach((n) => (n.visible = shown && t >= ev.bread[1]));
    R.dates.forEach((d, i) => (d.visible = shown && t >= ev.dates[0] + 0.1 * i));
    R.cups.forEach(({ c, wtr }, i) => { c.visible = shown && t >= 79.8; const f = seg(t, ev.pours[i], ev.pours[i] + 0.35); wtr.visible = f > 0; wtr.position.y = -0.05 + 0.08 * f; });
    // bursts
    let k = 0;
    for (const b of R.BURSTS) {
      const s = t - b.t;
      for (const q of b.parts) {
        const on = s >= 0 && s < 0.8, sc = on ? q.r * (1 - s / 0.8) : 0, d = 0.12 + q.v * s;
        R.m4.makeScale(b.leaf ? sc * 1.4 : sc, b.leaf ? sc * 0.3 : sc, b.leaf ? sc : sc).setPosition(b.o[0] + q.d[0] * d, b.o[1] + 0.05 + q.d[1] * d - 4.9 * s * s * (on ? 1 : 0), b.o[2] + q.d[2] * d);
        R.bits.setMatrixAt(k++, R.m4);
      }
    }
    R.bits.instanceMatrix.needsUpdate = true;

    // camera, with a jolt on every av hit frame (cuts are their own hit) and the sun's shadow box following the look point
    const c = cameraAt(t);
    R.camera.fov = c.fov; R.camera.aspect = W / H;
    R.camera.position.set(...c.pos); R.camera.lookAt(...c.look);
    R.sky.position.copy(R.camera.position);
    for (const cl of R.clouds) { const u = cl.userData; cl.position.set(u.x + u.v * t, u.y, u.z); } // a slow drift, a pure function of t
    R.camera.rotateX(jolt(t) * (c.jolt ?? 1));
    R.camera.updateProjectionMatrix();
    R.sun.target.position.set(...c.look); R.sun.position.set(c.look[0] - 14, c.look[1] + 22, c.look[2] + 9);
    R.scene.updateMatrixWorld(true);
  }

  // ================= cameras: the score's 28 shots, each a rig (re-staged for 9:16) =================
  const AV = Object.values(S.markers).filter((m) => m && m.sync === 'av').map((m) => m.t);
  // a cut that falls within 0.3 s of a hit moves onto the hit's frame (two sharp changes would fight in verify)
  // new shots for the leaf payoff (to be added to score.js; skipped here once the score has them)
  const EXTRA = [{ t: 60.5, name: 'dotSighMedium' }, { t: 61.2, name: 'leafClose' }].filter((e) => !S.shots.some((s) => s.name === e.name));
  const SHOTS = [...S.shots, ...EXTRA].sort((a, b) => a.t - b.t).map((s) => { const hit = s.t > 0 && AV.find((a) => Math.abs(a - s.t) > 1e-6 && Math.abs(a - s.t) < 0.3); /* the opening shot stays at 0 */ return hit ? { ...s, t: hit, movedFrom: s.t } : s; });
  const CUT_HITS = AV.filter((a) => SHOTS.some((s) => s.name !== 'sideTrackPan' && Math.abs(s.t - a) < 1e-6)); // sideTrackPan continues sideTrack: no cut
  const frame = (t) => Math.round(t * S.FPS);
  const JOLT_GAIN = { [ev.appleThuds[0]]: 3, [ev.rocks2[0]]: 4.5 }; // the hook's tiny far thud, and the chase cam's busy background
  function jolt(t) {
    let j = 0;
    for (const a of AV) { if (CUT_HITS.includes(a)) continue; const f = frame(t) - frame(a); if (f >= 0 && f < 8) j += 0.022 * (JOLT_GAIN[a] ?? 1) * Math.pow(0.5, f); }
    return j;
  }
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const wp = (o) => [o.position.x, o.position.y, o.position.z];
  const wp2 = (o) => o.getWorldPosition(new R.THREE.Vector3()).toArray();
  const loc = (root, x, y, z) => root.localToWorld(new R.THREE.Vector3(x, y, z)).toArray();
  const mix = (a, b, u) => a.map((v, i) => lerp(v, b[i], u));
  // pushes a camera smoothly out of a sphere round a point: no snap when the point comes close
  function keepClear(pos, q, r) {
    const dv = [pos[0] - q.x, pos[1] - q.y, pos[2] - q.z], n = Math.max(1e-3, Math.hypot(...dv));
    if (n >= r * 1.5) return pos;
    const want = n < r ? r + (n - r) * 0 : n, soft = lerp(r * 1.1, n, smooth(seg(n, r, r * 1.5))); // eases into the sphere's edge
    const k = Math.max(want, soft) / n; return [q.x + dv[0] * k, q.y + dv[1] * k, q.z + dv[2] * k];
  }
  function shotAt(t) { let s = SHOTS[0]; for (const x of SHOTS) if (t >= x.t) s = x; return s; }
  const SIDE = 2.4;
  function cameraAt(t) {
    const s = shotAt(t), u = s.move ? smooth(seg(t, Math.max(s.t, s.move[0]), s.move[1])) : 0 /* every camera move eases in and out */;
    const st = R.stick.root, sp = wp(st), dp = wp(R.dot.root), bp = wp(R.basket.root);
    let c;
    switch (s.name) {
      case 'grassLevel': case 'tiltUpHill': {
        const feet = P(SH.foot, -0.1), pos = [feet[0] - 2.2, 0.35, feet[2] + 4.1]; // low, a step back: Stick whole, hands on the basket
        const look0 = mix(add(feet, [0, 1.0, 0]), add(P(0.9, 0), [0, 0.45, 0]), 0.25), look1 = mix([TREE[0], TREE[1] + 3, TREE[2]], add(feet, [0, 1.6, 0]), 0.66); /* the tilt keeps Stick in frame, clear of the edge */
        if (TALL) { const h1 = mix([TREE[0], 0, TREE[2]], feet, 0.95); look1[0] = h1[0] + 0.35; look1[1] = feet[1] + 2.4; look1[2] = h1[2]; } /* 9:16: a straight tilt up him with the hill behind, not a pan off him */ /* 9:16: the tilt rises up him and stops on him, the hill behind */
        c = { pos, look: s.name === 'grassLevel' ? look0 : mix(look0, look1, ease.inOutCubic(seg(t, 2.0, 5.4))), fov: s.name === 'grassLevel' ? 40 : lerp(40, 50, ease.inOutCubic(seg(t, 2.0, 5.4))) }; // the tilt reaches the tree before the cut
        if (TALL) c.fov = 62;
        break;
      }
      case 'stickMedium': c = { pos: loc(st, 1.5, 2.2, 2.9), look: loc(st, 0, 1.45, 0.3), fov: 38 }; if (TALL) { c.pos = loc(st, 1.2, 2.0, 3.4); c.fov = 58; } break;
      case 'hillWide': c = s.t < 30 ? { pos: [18, 6.5, 13], look: [0, 3.5, -14], fov: 40 } : { pos: [26, 6, -12], look: [0.3, 2.4, -13.2], fov: 50 }; /* wide enough for Stick on the bank and the tree */
        if (TALL) c = s.t < 30 ? { pos: [9, 5, 14], look: [0, 4, -14], fov: 70 } : { pos: [16, 3, 4], look: [1.4, 1.2, -2.5], fov: 72 }; break;
      case 'sideTrack': case 'sideTrackPan': {
        const frozen = s.name === 'sideTrackPan' ? wp(R.stick.root) : null;
        const anchor = s.name === 'sideTrackPan' ? P(SH.pebble, -0.1) : sp; // where Stick stands at 16 s: the same camera, now holding still
        const pos = [anchor[0] + 7.5, anchor[1] + 1.5, anchor[2] - 0.5];
        const lookStick = [anchor[0], anchor[1] + 1.25, anchor[2] - 0.6];
        let look = lookStick;
        if (s.name === 'sideTrackPan') look = mix(lookStick, [bp[0], bp[1] + 0.3, bp[2]], smooth(seg(t, ev.drop1, ev.drop1 + 1.2)));
        c = { pos, look, fov: 34 };
        if (TALL) { c.pos = [anchor[0] + 8, anchor[1] + 2.2, anchor[2] + 1.0]; c.fov = 64; }
        void frozen; break;
      }
      case 'bushMedium': { // side-on to the line bush to Stick, so the bush, Ember and Stick read apart
        const a = BUSH, b = P(SH.pebble, -0.1), m = [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2], n = Math.hypot(b[0] - a[0], b[2] - a[2]);
        let q = [-(b[2] - a[2]) / n, (b[0] - a[0]) / n]; if (q[1] < 0) q = [-q[0], -q[1]];
        const k = TALL ? 12.5 : 7.5, px = m[0] + q[0] * k, pz = m[2] + q[1] * k;
        c = { pos: [px, groundY(px, pz) + 1.6, pz], look: [m[0], groundY(m[0], m[2]) + 0.9, m[2]], fov: TALL ? 60 : 38 };
        break;
      }
      case 'dotReverse': c = { pos: loc(R.dot.root, 0.9, 2.3, -3.9), look: add(sp, [0, 1.9, 0]), fov: 42 }; if (TALL) { c.pos = loc(R.dot.root, 0.2, 2.7, -4.8); c.look = add(mix(dp, sp, 0.22), [0, 1.0, 0]); c.fov = 64; } break;
      case 'chaseCam': {
        const h = R.stickH && t < ev.drop2 ? SH.top2 : basketH(t), d = chordDir(h);
        const sd = Math.hypot(d[0], d[2]), side = [-d[2] / sd * SIDE, 0, d[0] / sd * SIDE]; // off to the side, so Stick running behind never fills the lens
        const pos = [bp[0] - d[0] * 3.2 + side[0], bp[1] + lerp(0.6, 2.0, smooth(seg(t, ev.drop2 - 0.2, ev.drop2 + 0.4))) - d[1] * 3.2, /* under the sail while it flies */ bp[2] - d[2] * 3.2 + side[2]];
        c = { pos, look: [bp[0] + d[0] * 2.5, bp[1] + d[1] * 2.5 + 0.1, bp[2] + d[2] * 2.5], fov: 50, jolt: 2 };
        if (t >= ev.drop2) c.look = mix(c.look, R.stick.head.getWorldPosition(R.v2).toArray(), 0.22 * smooth(seg(t, ev.drop2, ev.drop2 + 0.8))); // Stick, running after it, stays whole in the frame
        c.pos = keepClear(c.pos, R.stick.spine.getWorldPosition(R.v2), 3.2); // Stick running behind never comes near the lens
        if (TALL) c.fov = 72; break;
      }
      case 'streamMedium': c = { pos: add(P(1.0), [4.8, 1.7, 3.6]), look: add(P(0.93), [-0.6, 0.6, 0]), fov: 38 }; if (TALL) { c.pos = add(P(1.0), [3.0, 2.4, 6.0]); c.look = add(P(0.93), [-0.6, 0.9, 0]); c.fov = 66; } break;
      case 'climbSide': c = { pos: add(sp, [4.4, 1.2, 1.4]), look: add(sp, [0, 1.75, -0.4]), fov: 38 }; /* closer and lower: his head reads between his raised arms */ if (TALL) { c.pos = add(sp, [5.5, 1.9, 2.0]); c.fov = 62; } break;
      case 'climbLowBehind': {
        const k = TALL ? lerp(5.8, 3.8, u) : lerp(4.2, 3.0, u), px = sp[0] - 1.0 * k, pz = sp[2] + 0.05 * k; // low and to his left: his head and the stack against the sky, clear of the tree
        c = { pos: [px, groundY(px, pz) + 1.0, pz], look: add(TALL ? mix(sp, dp, 0.5) : sp, [0, 2.0, 0]), fov: TALL ? 68 : 40 };
        break;
      }
      case 'hilltopHigh': {
        if (s.t < 80) {
          // one still, wide frame square to the slope at the top: Dot whole beside him, then Stick sliding with his "!" and the basket flying, all inside it (the thumbnail)
          const dh = chordDir(LM.lastStep - 0.05), top = P(LM.lastStep), sd = [dh[2], 0, -dh[0]], lo = P(0.55), R0 = TALL ? 7 : 12;
          c = { pos: [top[0] + sd[0] * R0 - dh[0] * 4, top[1] + (TALL ? 5 : 7.5), top[2] + sd[2] * R0 - dh[2] * 4], look: mix(add(top, [0, 1.0, 0]), add(lo, [0, 0.9, 0]), TALL ? 0.35 : 0.45), fov: TALL ? 64 : 32 };
          c.pos = keepClear(c.pos, R.stick.spine.getWorldPosition(R.v2), 3.6); // never near Stick (the critic's floor is 1.5)
        } else if (t < ev.tumble[1] + 0.15) { // a chase cam on Ember's tumble
          const a = rollAt(rolls.ember, t, { radius: 0.15 }), d = chordDir(clamp(a.h, 0.04, 0.96)), sd = Math.hypot(d[0], d[2]);
          const e = add(wp2(R.ember.body), [0, -0.27, 0]) /* his middle, which never jumps */, side = [(-d[2] / sd) * 0.9, 0, (d[0] / sd) * 0.9];
          c = { pos: [e[0] - d[0] * 1.9 + side[0], e[1] + 1.3 - d[1] * 1.9, e[2] - d[2] * 1.9 + side[2]], look: [e[0] + d[0] * 0.5, e[1] + d[1] * 0.5 + 0.2, e[2] + d[2] * 0.5], fov: TALL ? 66 : 46 };
          { // on the hilltop the lens sits beside him, on the valley side (behind him there is only the far side of the hill), and swings in behind as he goes
            const w = smooth(seg(t, ev.emberSlide + 0.1, ev.emberSlide + 0.6)), d2 = chordDir(0.12), s2 = Math.hypot(d2[0], d2[2]);
            const side2 = [(-d2[2] / s2) * 2.4, 0, (d2[0] / s2) * 2.4], p0 = [e[0] + side2[0] + d2[0] * 1.2, e[1] + 1.2, e[2] + side2[2] + d2[2] * 1.2];
            c.pos = mix(p0, c.pos, w); c.look = mix([e[0] + d2[0] * 0.6, e[1] + 0.3, e[2] + d2[2] * 0.6], c.look, w);
          }
          for (let k = 0; k < 10; k++) { // never under the grass (0.5 clear) and never with the hill between the lens and Ember
            const u = k / 10, x = lerp(c.pos[0], e[0], u), z = lerp(c.pos[2], e[2], u), need = (groundY(x, z) + (k ? 0.3 : 0.5) - (e[1] + 0.27) * u) / (1 - u);
            if (c.pos[1] < need) c.pos[1] = need;
          }
        } else { const E = P(1, emberLane(1)); c = { pos: add(E, [1.5, 0.8, 1.6]), look: add(E, [0, 0.6, 0]), fov: TALL ? 64 : 34 }; } // ends close on his star
        break;
      }
      case 'dotSighMedium': c = { pos: loc(R.dot.root, 0.7, 1.4, -3.6), look: loc(R.dot.root, 0, 1.15, 0), fov: TALL ? 58 : 36 }; break;
      case 'leafClose': { const st0 = R.stick.root; c = { pos: loc(st0, TALL ? 3.8 : 2.6, TALL ? 1.2 : 1.0, TALL ? -0.6 : -0.25), look: loc(st0, 0, 0.3, TALL ? -0.6 : -0.25), fov: TALL ? 56 : 34 }; break; } /* low, square to his side: on his back on the bank, knees up, the leaf on his chest */
      case 'craneToStream': { const v = ease.inOutCubic(seg(t, ev.land3 + 0.35, s.move[1] - 0.6)); /* low before he reaches the bank: he slides into a side-on frame */ /* holds for the landing */ c = { pos: mix([8.5, 4.5, -5], [4.5, 1.2, 6.0], v), look: mix(mix(add(P(0.85), [0, 0.5, 0]), [STONE[0], 0.5, STONE[1]], 0.4), [STONE[0], 0.5, STONE[1]], v), fov: 40 }; /* from the side of his slide line, so he reads as sliding on his back */ c.look = mix(c.look, mix([STONE[0], 0.5, STONE[1]], wp2(R.stick.spine), TALL ? 0.6 : 0.5), smooth(seg(t, ev.land3 + 0.28, ev.land3 + 0.6))); if (TALL) c.fov = 70; /* 9:16: the stone and Stick together */ break; }
      case 'pathMedium': { const q = dp; c = { pos: add(q, [4.2, 3.4, 3.8]), look: add(q, [0, 0.9, 0]), fov: 36 }; if (TALL) { c.pos = add(q, [4.6, 3.4, 4.4]); c.fov = 62; } break; } /* follows Dot down the path */
      case 'streamTwoShot': { // from the side, downstream: both of them and the stone, a slow push in
        const m = [(sp[0] + STONE[0]) / 2 + (TALL ? 0.4 : 0), 0, (sp[2] + STONE[1]) / 2], look = [m[0], 0.85, m[2]];
        c = { pos: mix([m[0] + 5.5, 2.8, m[2] + 3.0], look, 0.18 * smooth(u)), look, fov: 40 };
        if (TALL) { c.pos = mix([m[0] + 6.6, 3.2, m[2] + 3.6], look, 0.15 * smooth(u)); c.fov = 64; } break;
      }
      case 'craneUp': { // from behind and above, so the two of them stand side by side across the path
        const m = [(sp[0] + dp[0]) / 2, (sp[1] + dp[1]) / 2, (sp[2] + dp[2]) / 2], f = loc(st, 0, 0, 1), b = [sp[0] - f[0], 0, sp[2] - f[2]];
        const k = TALL ? 7 : 6; c = { pos: add(m, [b[0] * k, lerp(2.4, 5, smooth(u)), b[2] * k]), look: add(m, [0, 0.9, 0]), fov: TALL ? 62 : 38 }; break; }
      case 'picnicMedium': c = { pos: add(PIC, [0.3, 2.3, 4.8]), look: add(PIC, [0, 0.75, 0]), fov: 38 }; if (TALL) { c.pos = add(PIC, [0.3, 2.8, 5.6]); c.fov = 60; } break;
      case 'shareClose': /* 3/4 high from behind Dot */ c = { pos: add(PIC, [2.5, 2.7, -2.7]), look: add(PIC, [-0.3, 0.3, -0.15]), fov: 40 }; if (TALL) { c.pos = add(PIC, [3.0, 3.6, -2.4]); c.look = add(PIC, [0.15, 0.3, -0.1]); c.fov = 64; } break;
      case 'hilltopWide': c = { pos: [-3, 11.5, -40], look: [1, 1, 8], fov: 45 }; if (TALL) c.fov = 70; break;
      case 'basketMedium': c = { pos: add(BASKET_PIC, [2.4, 1.5, 2.6]), look: add(BASKET_PIC, [-0.5, 0.35, -0.6]), fov: 38 }; if (TALL) { c.pos = add(BASKET_PIC, [2.0, 1.9, 3.4]); c.fov = 62; } break;
      case 'dotSign': c = { pos: loc(R.dot.root, -2.2, 1.8, 3.4), look: loc(R.dot.root, -0.6, 1.25, 0.2), fov: 40 }; if (TALL) { c.pos = loc(R.dot.root, -2.0, 2.0, 4.0); c.fov = 58; } break; /* a medium three-quarter shot: Dot whole, the sign beside him */
      default: c = { pos: add(PIC, [0.6, 1.9, 6.4]), look: add(PIC, [0.9, 1.25, 1.0]), fov: 38 }; /* the tree off to the left, clear sky for the title */ if (TALL) c.fov = 62; // endCard
    }
    return c;
  }
  // where along the path the basket is (for the chase cam)
  function basketH(t) {
    for (const r of [rolls.roll1, rolls.roll2, rolls.roll3]) if (t >= r.t0 - 0.3 && t < r.t1 + 3) return r.from + (r.to - r.from) * keyS(r, t);
    return 0.5;
  }

  // ================= 2D overlays =================
  function disc(obj3, r3d) {
    const { THREE, camera } = R;
    const c = obj3.getWorldPosition(new THREE.Vector3()), right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const toCam = c.clone().sub(camera.position).dot(new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 2).negate());
    const e = c.clone().addScaledVector(right, r3d).project(camera), p = c.clone().project(camera);
    const sx = (v) => ((v.x + 1) / 2) * W, sy = (v) => ((1 - v.y) / 2) * H;
    return { c: [sx(p), sy(p)], r: Math.hypot(sx(e) - sx(p), sy(e) - sy(p)), front: toCam > 0 };
  }
  // a symbol beside a head: to the right and up, or the left if that would touch another head
  function symbolAt(ctx, kind, d, heads, t0, t) {
    if (!d.front) return;
    const s = Math.max(30, 2.4 * d.r), pop = t - t0 < 1 / 30 ? 1 : ease.outBack(seg(t, t0, t0 + 0.15));
    let x = d.c[0] + 1.3 * d.r + s * 0.75, y = d.c[1] - 1.1 * d.r - s * 0.55;
    if (kind === 'sweat') { x = d.c[0] + 0.7 * d.r; y = d.c[1] - d.r - s * 0.7; } // above the head, never level with it
    const hitsHead = (x, y) => heads.some((h) => Math.hypot(h.c[0] - x, h.c[1] - y) < h.r + s * 0.75);
    if (hitsHead(x, y)) x = d.c[0] - 1.3 * d.r - s * 0.75;
    if (hitsHead(x, y)) return; // nowhere clear: leave it out rather than touch a head
    ctx.save(); ctx.translate(x, y); ctx.scale(pop, pop);
    ctx.lineWidth = Math.max(3, s * 0.08); ctx.strokeStyle = '#1B1B1B'; ctx.lineJoin = 'round';
    if (kind === '!' || kind === '?') G.text(ctx, kind, 0, 0, { size: Math.round(s * 1.3), fam: 'Permanent Marker', weight: 400, color: '#1B1B1B', align: 'center', baseline: 'middle' });
    else if (kind === 'spiral') { ctx.beginPath(); for (let a = 0; a < 4 * PI; a += 0.2) { const r = (a / (4 * PI)) * s * 0.5; ctx.lineTo(r * Math.cos(a + t * 8), r * Math.sin(a + t * 8)); } ctx.stroke(); }
    else if (kind === 'star') { ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? s * 0.22 : s * 0.5, a = -PI / 2 + (i * PI) / 5; ctx.lineTo(r * Math.cos(a), r * Math.sin(a)); } ctx.closePath(); ctx.fillStyle = '#F2B84B'; ctx.fill(); ctx.stroke(); }
    else if (kind === 'sweat') { const r = s * 0.2, cy = s * 0.12, k = Math.acos(r / (cy + s * 0.42)); ctx.rotate(0.35); ctx.beginPath(); ctx.moveTo(0, -s * 0.42); ctx.arc(0, cy, r, -PI / 2 + k, 3 * PI / 2 - k); ctx.closePath(); ctx.fillStyle = '#9ED8CF'; ctx.fill(); } /* a teardrop: round bottom, one point on top, tilted 20 degrees, no outline */
    ctx.restore();
  }
  const SYMBOLS = [
    { who: 'ember', kind: '?', t: [ev.emberPop1, 22.6] },
    { who: 'ember', kind: 'spiral', t: [37.5, 41.8] },
    { who: 'stick', kind: 'sweat', t: [47.0, 53.0] },
    { who: 'stick', kind: '!', t: [56.5, 59.2] },
    { who: 'ember', kind: 'spiral', t: [57.0, 59.6] },
    { who: 'ember', kind: '!', t: [ev.emberApple, 73.8] },
    { who: 'ember', kind: 'star', t: [ev.appleToEmber, 85.0] },
    { who: 'ember', kind: 'star', t: [ev.emberStar, 95.9] },
  ];

  function renderGL(t, cw, ch) {
    const sz = R.renderer.getSize(new R.THREE.Vector2());
    if (sz.x !== cw || sz.y !== ch) R.renderer.setSize(cw, ch, false);
    update(t);
    R.renderer.render(R.scene, R.camera);
  }

  Studio.film({
    async init(ctx) {
      for (let i = 0; i < 600 && !globalThis.THREE3D; i++) await new Promise((r) => setTimeout(r, 25));
      if (!globalThis.THREE3D) throw new Error('three.js did not load (index.html module script)');
      const VO = await Studio.loadJSON('out/voice.json');
      SPEECH = VO && VO.lines ? VO.lines : S.subtitles.map((l) => ({ ...l, words: Subs.words(l) }));
      CAPS = VO && VO.lines ? Subs.fromVoice(VO) : S.subtitles;
      R = build();
      for (const t of [ev.land3 + 0.1, 80.6, 36]) renderGL(t, ctx.canvas.width, ctx.canvas.height); // compile every shader before the first real frame
    },
    draw(ctx, t) {
      // captions: one band (top or bottom) per caption line, chosen so it stays clear of the heads (and, in 16:9, the basket)
      // at the line's start, middle and end within this shot, so the words never jump mid-line
      const cs = TALL ? Math.round(W * 0.062) : Math.round(H * 0.052 * 1.35);
      const yTop = G.SAFE.y + cs * 1.4, yBot = G.SAFE.y + G.SAFE.h - cs * (TALL ? 1.2 : 0.8);
      const inBand = (d, y) => d.front && d.c[1] + d.r > y - cs * 1.3 && d.c[1] - d.r < y + cs * 0.5 && d.c[0] > G.SAFE.x && d.c[0] < G.SAFE.x + G.SAFE.w;
      const yDef = TALL || shotAt(t).name === 'climbLowBehind' ? yTop : yBot, yOth = yDef === yTop ? yBot : yTop; // 16:9 climbLowBehind: over the sky, not the blanket
      const cap = t < ev.endCard ? CAPS.find((c) => t >= c.t && t < c.end) : null;
      let band = null;
      if (cap) {
        const ok = { def: true, oth: true }, sh = shotAt(t);
        const nx = SHOTS.find((x) => x.t > sh.t), a = Math.max(cap.t, sh.t), z = Math.min(cap.end, nx ? nx.t : Infinity) - 0.05; // the part of the line inside this shot
        const n = Math.max(1, Math.ceil((z - a) / 0.1)); for (let k = 0; k <= n; k++) { const x = a + (z - a) * k / n; // every 0.1 s
          update(x); R.camera.updateMatrixWorld();
          const o = [disc(R.stick.head, R.stick.headR), disc(R.dot.head, R.dot.headR)];
          if (!R.emberHidden) { const e = disc(R.ember.body, 0.15); o.push({ ...e, r: e.r * 0.6 / 0.8 }); }
          if (!TALL && R.basket.root.visible) o.push(disc(R.basket.root, 0.45));
          if (o.some((d) => inBand(d, yDef))) ok.def = false;
          if (o.some((d) => inBand(d, yOth))) ok.oth = false;
        }
        band = ok.def ? yDef : ok.oth ? yOth : null;
      }
      renderGL(t, ctx.canvas.width, ctx.canvas.height);
      ctx.drawImage(R.canvas, 0, 0, W, H);
      const sd = disc(R.stick.head, R.stick.headR), dd = disc(R.dot.head, R.dot.headR), ed = disc(R.ember.body, 0.15);
      const heads = [{ who: 'stick', kind: 'ink', ...sd }, { who: 'dot', kind: 'hood', ...dd }]; // Dot's own open hood may show round his head
      if (!R.emberHidden) heads.push({ who: 'ember', kind: 'orange', ...ed, r: ed.r * 0.6 / 0.8 });
      globalThis.HEAD_DISCS = heads.filter((h) => h.front).map((h) => ({ who: h.who, kind: h.kind, c: h.c, r: h.kind === 'orange' ? h.r : 0.8 * h.r }));
      if (t < ev.endCard) for (const s of SYMBOLS) if (inn(t, s.t[0], s.t[1])) symbolAt(ctx, s.kind, s.who === 'stick' ? sd : ed, heads.filter((h) => h.who !== s.who), s.t[0], t);
      const clash = (y) => heads.some((d) => inBand(d, y));
      let cy = band ?? yDef;
      if (band === null || clash(cy)) { cy = yDef; if (clash(cy)) { if (!clash(yOth)) cy = yOth; else if (heads.some((d) => d.who !== 'ember' && inBand(d, cy))) cy = yOth; } } // no band clear for the whole line: per frame, and never across a head (Stick's or Dot's before Ember's)
      Subs.draw(ctx, t, CAPS, { style: 'pop', size: cs, y: cy });
      if (t >= ev.endCard) { // end card titles, in the sky above them
        const k = ease.outCubic(seg(t, ev.endCard, ev.endCard + 0.4)), sc = Math.min(W, H) / 1080, ty = G.SAFE.y + (TALL ? 260 : 120) * sc;
        G.text(ctx, 'Stick & Dot', W / 2, ty, { size: Math.round(120 * sc), fam: 'Permanent Marker', weight: 400, color: '#1F7A70', align: 'center', alpha: k });
        G.text(ctx, 'Episode 2: The Picnic', W / 2, ty + 80 * sc, { size: Math.round(54 * sc), fam: 'Patrick Hand', weight: 400, color: '#1F7A70', align: 'center', alpha: seg(t, ev.endCard + 0.3, ev.endCard + 0.8) });
      }
    },
    post: { vignette: 0.12 },
    fadeOut: 0.8,
  });
})();
