// THE CAST — Stick, Dot, Ember, the crab and the seagull, built once from G.* primitives.
// FACELESS (bible/halal.md): every head is a plain filled circle. No eyes, brows, nose or mouth on anyone.
// Copy this file between episodes so the cast stays on model.
(function () {
  const U = globalThis.U, G = globalThis.G, Ch = globalThis.Ch;
  const PAL = { ink: '#1B1B1B', paper: '#F4ECDF', orange: '#E8792B', teal: '#2A9D8F', sand: '#E6C98F', sandDark: '#C9A465', satchel: '#8E6444', crab: '#D9583B', gullGrey: '#A9B4B6', white: '#FBF8F1' };
  G.C.ink = PAL.ink; G.C.paper = PAL.paper;

  // body plans in units (feet at 0, y up = negative)
  const BODY = {
    stick: { hipY: -92, torso: 66, thigh: 48, shin: 46, upper: 40, fore: 38, headR: 23, lw: 7 },
    dot: { hipY: -70, torso: 54, thigh: 37, shin: 35, upper: 33, fore: 31, headR: 21, lw: 7 },
  };

  // o: {kind, x, y (feet, world px), s, face (+1 right / -1 left), lean (rad, + = forward), crouch 0..1, sit,
  //     hands [[x,y] back, [x,y] front] (units from the shoulder, +x = forward), feet [[x,y],[x,y]] (units from the
  //     feet origin), bob (units), headTilt, scarfWave, tiptoe, alpha}
  // returns world positions of the hands, head and hips so the film can attach props and symbols
  function person(ctx, o) {
    const B = BODY[o.kind];
    const s = o.s || 1, face = o.face || 1, lean = o.lean || 0, crouch = o.crouch || 0, sit = !!o.sit;
    const toW = (p) => [o.x + face * s * p[0], o.y + s * p[1]];
    // hips
    let hip;
    if (sit) hip = [0, -14];
    else hip = [-lean * 10, B.hipY * (1 - 0.42 * crouch) - (o.tiptoe ? 10 : 0)];
    const dir = [Math.sin(lean), -Math.cos(lean)];
    const neck = [hip[0] + dir[0] * B.torso, hip[1] + dir[1] * B.torso];
    const shoulder = [neck[0] - dir[0] * 6, neck[1] - dir[1] * 6];
    const bob = o.bob || 0;
    const head = [neck[0] + dir[0] * (B.headR + 4) + (o.headTilt || 0) * 6, neck[1] + dir[1] * (B.headR + 4) - bob];
    const feet = o.feet || (sit ? [[46, 0], [58, -2]] : [[-12, 0], [12, 0]]);
    const footPts = feet.map((f) => [f[0], f[1] - (o.tiptoe ? 10 : 0)]);
    const hands = o.hands || [[-6, B.upper + B.fore - 8], [6, B.upper + B.fore - 8]];
    const handPts = hands.map((h) => [shoulder[0] + h[0], shoulder[1] + h[1]]);

    const out = { hands: handPts.map(toW), head: toW(head), hip: toW(hip), shoulder: toW(shoulder), top: toW([head[0], head[1] - B.headR]) };
    if (o.measure) return out; // joints only, nothing drawn
    ctx.save();
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    ctx.translate(o.x, o.y);
    ctx.scale(face * s, s);
    const ink = PAL.ink, lw = B.lw;
    const seed = o.kind === 'stick' ? 11 : 23;
    // legs (knees forward)
    footPts.forEach((f, i) => {
      const L = Ch.ik(hip, f, B.thigh, B.shin, -1); // knees forward / up when sitting
      G.line(ctx, [hip, L.E, L.H], { color: ink, lw, seed: seed + i, step: 14 });
      if (o.tiptoe) G.line(ctx, [L.H, [L.H[0] + 7, L.H[1] + 9]], { color: ink, lw: lw * 0.8, seed: seed + 5 });
      else G.line(ctx, [[L.H[0] - 2, L.H[1]], [L.H[0] + 9, L.H[1]]], { color: ink, lw: lw * 0.9, seed: seed + 5 + i });
    });
    const arms = () => handPts.forEach((h, i) => {
      const A = Ch.ik(shoulder, h, B.upper, B.fore, 1);
      if (o.kind === 'dot') G.limb(ctx, [shoulder, A.E, A.H], { color: PAL.teal, lw: 13, outline: 3.2, seed: seed + 7 + i });
      else G.line(ctx, [shoulder, A.E, A.H], { color: ink, lw, seed: seed + 7 + i, step: 14 });
      G.ellipse(ctx, A.H[0], A.H[1], 4.5, 4.5, { fill: ink, lw: 0, seed: 3 + i, amp: 0.2, second: false });
    });
    if (o.kind === 'stick') {
      G.line(ctx, [hip, neck], { color: ink, lw, seed: seed + 3, step: 14 });
      arms();
      // orange scarf: a band at the neck and a tail that streams back in the wind
      const w = o.scarfWave || 0;
      const n0 = [neck[0] - dir[0] * 2, neck[1] - dir[1] * 2];
      G.rrect(ctx, n0[0] - 13, n0[1] - 6, 26, 12, 6, { fill: PAL.orange, lw: 3, seed: 41, amp: 0.6 });
      const tail = [[n0[0] - 6, n0[1] + 2], [n0[0] - 22, n0[1] + 4 + w * 3], [n0[0] - 38, n0[1] + 1 - w * 4], [n0[0] - 50, n0[1] + 6 + w * 5]];
      G.limb(ctx, tail, { color: PAL.orange, lw: 10, outline: 3, seed: 43 });
      // plain round head + one tuft of hair (no face)
      G.ellipse(ctx, head[0], head[1], B.headR, B.headR, { fill: ink, lw: 3, seed: 47, amp: 0.8 });
      const top = [head[0] + dir[0] * B.headR, head[1] + dir[1] * B.headR];
      G.line(ctx, [top, [top[0] + 3, top[1] - 10], [top[0] + 11, top[1] - 15]], { color: ink, lw: 5, seed: 49, step: 6 });
    } else {
      // Dot: round teal hoodie (hood up), satchel on a strap
      ctx.save();
      ctx.translate(hip[0], hip[1]); ctx.rotate(lean);
      G.line(ctx, [[6, -B.torso + 8], [-14, 4]], { color: PAL.satchel, lw: 4, seed: 61 });
      G.rrect(ctx, -26, -B.torso - 4, 52, B.torso + 14, 22, { fill: PAL.teal, lw: 4, seed: 63, amp: 1 });
      G.rrect(ctx, -30, -6, 22, 18, 5, { fill: PAL.satchel, lw: 3, seed: 65, amp: 0.6 });
      ctx.restore();
      arms();
      G.ellipse(ctx, head[0] - 3, head[1] + 1, B.headR + 8, B.headR + 8, { fill: PAL.teal, lw: 4, seed: 67, amp: 0.8 });
      G.ellipse(ctx, head[0] + 3, head[1] + 1, B.headR - 1, B.headR - 1, { fill: ink, lw: 2, seed: 69, amp: 0.6 });
    }
    ctx.restore();
    return out;
  }

  // Ember: small orange square on stubby legs, no face. o: {x, y, s, sq (squash), tilt, step (patter phase), lift}
  function ember(ctx, o) {
    const s = o.s || 1, sq = o.sq || 0;
    const w = 36 * (1 + 0.25 * sq), h = 32 * (1 - 0.3 * sq);
    ctx.save();
    ctx.translate(o.x, o.y - (o.lift || 0) * s);
    ctx.scale((o.face || 1) * s, s);
    ctx.rotate(o.tilt || 0);
    const st = o.step || 0;
    const legL = 8 + 4 * Math.max(0, Math.sin(st)), legR = 8 + 4 * Math.max(0, -Math.sin(st));
    G.line(ctx, [[-9, -9], [-9, -9 + legL]], { color: PAL.ink, lw: 6, seed: 81 });
    G.line(ctx, [[9, -9], [9, -9 + legR]], { color: PAL.ink, lw: 6, seed: 82 });
    G.rrect(ctx, -w / 2, -9 - h, w, h, 6, { fill: PAL.orange, lw: 4, seed: 83, amp: 0.8 });
    ctx.restore();
    return { top: [o.x, o.y - (o.lift || 0) * s - (9 + h) * s] };
  }

  // crab: plain red-orange shell, claws up, no eyes or stalks. o: {x, y, s, step}
  function crab(ctx, o) {
    const s = o.s || 1, st = o.step || 0;
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(s, s);
    for (let i = 0; i < 3; i++) for (const d of [-1, 1]) {
      const k = Math.sin(st + i * 2 + (d > 0 ? 1 : 0)) * 4;
      G.line(ctx, [[d * 12, -10], [d * (24 + i * 4), -14 + k], [d * (28 + i * 5), 0]], { color: PAL.ink, lw: 3.5, seed: 90 + i });
    }
    G.line(ctx, [[-14, -16], [-24, -32]], { color: PAL.ink, lw: 3.5, seed: 95 });
    G.line(ctx, [[14, -16], [24, -32]], { color: PAL.ink, lw: 3.5, seed: 96 });
    G.ellipse(ctx, -26, -37, 8, 7, { fill: PAL.crab, lw: 3, seed: 97, amp: 0.4 });
    G.ellipse(ctx, 26, -37, 8, 7, { fill: PAL.crab, lw: 3, seed: 98, amp: 0.4 });
    G.shape(ctx, G.polyPts([[-24, -8], [-18, -22], [0, -27], [18, -22], [24, -8]], 8).concat([[0, -6]]), { fill: PAL.crab, lw: 3.5, seed: 99, amp: 0.6 });
    ctx.restore();
    return { claw: [o.x + 26 * s, o.y - 40 * s] };
  }

  // seagull: white body, grey wings with dark tips, plain round head, no eyes and no beak. o: {x, y (feet), s, flap 0..1, face, sit}
  function gull(ctx, o) {
    const s = o.s || 1, f = o.flap || 0;
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale((o.face || 1) * s, s);
    G.line(ctx, [[-6, -14], [-6, 0]], { color: PAL.orange, lw: 4, seed: 101 });
    G.line(ctx, [[6, -14], [6, 0]], { color: PAL.orange, lw: 4, seed: 102 });
    G.shape(ctx, G.polyPts([[-40, -30], [-22, -18], [0, -12], [22, -20], [30, -34], [10, -46], [-18, -40]], 10), { fill: PAL.white, lw: 3.5, seed: 103, amp: 0.6 });
    G.ellipse(ctx, 30, -50, 12, 12, { fill: PAL.white, lw: 3.5, seed: 104, amp: 0.4 });
    const a = -0.2 - f * 1.3; // wing angle (up when flapping)
    ctx.save(); ctx.translate(-4, -38); ctx.rotate(a);
    G.shape(ctx, G.polyPts([[0, 0], [-46, -6], [-58, 4], [-30, 10]], 10), { fill: PAL.gullGrey, lw: 3, seed: 105, amp: 0.5 });
    G.shape(ctx, G.polyPts([[-46, -6], [-58, 4], [-48, 6]], 6), { fill: PAL.ink, lw: 2, seed: 106, amp: 0.3 });
    ctx.restore();
    ctx.restore();
  }

  // shared acting poses (hands relative to the shoulder, +x forward)
  const POSE = {
    rest: { hands: [[-8, 70], [8, 70]] },
    armsUp: { hands: [[-28, -68], [28, -68]] },
    overhead: { hands: [[-22, -72], [22, -72]] },
    hips: { hands: [[-22, 58], [22, 58]] },
    shrug: { hands: [[-52, 14], [52, 14]] },
    point: { hands: [[-6, 68], [74, -18]] },
    pointUp: { hands: [[-6, 68], [50, -58]] },
    wave: (u) => ({ hands: [[-8, 70], [36 + 10 * Math.sin(u * 14), -58]] }),
  };

  const Cast = { PAL, person, ember, crab, gull, POSE, stick: (ctx, o) => person(ctx, Object.assign({ kind: 'stick' }, o)), dot: (ctx, o) => person(ctx, Object.assign({ kind: 'dot' }, o)) };
  globalThis.Cast = Cast;

  // `render.js cast` audition: it calls Ch.person with each CAST style; ours are drawn by Cast instead,
  // with the cell's mood shown by pose and a symbol beside the head (never a face).
  globalThis.CAST = { Stick: 'cast:stick', Dot: 'cast:dot', Ember: 'cast:ember', Crab: 'cast:crab', Seagull: 'cast:gull' };
  const person0 = Ch.person;
  Ch.person = (ctx, o) => {
    if (typeof o.style !== 'string' || !o.style.startsWith('cast:')) return person0(ctx, o);
    const kind = o.style.slice(5), s = (o.s || 0.72) * 2.1, x = o.x, y = o.pose === 'sit' ? o.y + 40 : o.y;
    let sym = null, pose = POSE.rest, extra = {};
    if (o.eyes === 'happy' && !o.handL) { extra.bob = 6; sym = 'star'; }
    if (o.brows === 'up') { sym = '!'; extra.lean = -0.15; }
    if (o.sweat) { sym = 'sweat'; extra.lean = 0.25; pose = { hands: [[-14, 62], [10, 64]] }; }
    if (o.handL) pose = POSE.armsUp;
    if (o.pose === 'sit') { extra.sit = true; pose = POSE.wave(0); }
    let top;
    if (kind === 'stick' || kind === 'dot') top = person(ctx, Object.assign({ kind, x, y, s: kind === 'dot' ? s * 1.05 : s, face: 1 }, pose, extra)).top;
    else if (kind === 'ember') top = ember(ctx, { x, y, s: s * 1.4, lift: o.handL ? 30 : 0, sq: o.pose === 'sit' ? 0.4 : 0, tilt: o.sweat ? 0.2 : 0 }).top;
    else if (kind === 'crab') { crab(ctx, { x, y, s: s * 1.2 }); top = [x, y - 60 * s]; }
    else { gull(ctx, { x, y, s: s * 1.1, flap: o.handL ? 1 : 0 }); top = [x + 30 * s, y - 70 * s]; }
    if (sym) Cast.symbol(ctx, sym, top[0] + 34, top[1] - 6, 1);
  };

  // symbols beside the head (the only way feelings show): '!', '?', 'star', 'sweat', 'talk'
  Cast.symbol = (ctx, kind, x, y, k = 1, seed = 1) => {
    if (k <= 0) return;
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    if (kind === '!' || kind === '?') G.text(ctx, kind, 0, 0, { size: 64, fam: 'Permanent Marker', weight: 400, color: kind === '!' ? PAL.orange : PAL.ink, align: 'center', baseline: 'middle', stroke: PAL.paper, strokeW: 8 });
    else if (kind === 'star') G.star(ctx, 0, 0, 20, { fill: '#F2B84B', seed });
    else if (kind === 'sweat') G.shape(ctx, [[0, -16], [9, 2], [6, 10], [0, 13], [-6, 10], [-9, 2]], { fill: '#9FD3E0', lw: 3, seed, amp: 0.3 });
    else if (kind === 'talk') for (let i = -1; i <= 1; i++) G.line(ctx, [[10 * Math.cos(i * 0.5), 10 * Math.sin(i * 0.5)], [26 * Math.cos(i * 0.5), 26 * Math.sin(i * 0.5)]], { color: PAL.ink, lw: 4, seed: seed + i });
    ctx.restore();
  };
})();
