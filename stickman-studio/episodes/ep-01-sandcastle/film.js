// THE FILM — Episode 1, "Stick Builds a Sandcastle". Draws frame t as a pure function of t.
// Everything is placed from score.js events (S.ev, S.sfx, S.waves, S.shots), so picture and sound line up.
// The world is a 1920×1080 beach stage; a camera per shot maps it to G.W×G.H (16:9 or 9:16).
// Faceless cast (cast.js): feelings are poses and symbols beside the head; speakers bob on their words.
(function () {
  const U = globalThis.U, G = globalThis.G, S = globalThis.SCORE, Studio = globalThis.Studio, Subs = globalThis.Subs, Cast = globalThis.Cast;
  const { ev } = S;
  const { clamp, lerp, ease } = U;
  const P = Cast.PAL;
  const W = G.W, H = G.H, TALL = H > W * 1.2;
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const inn = (t, a, b) => t >= a && t < b;

  // ---------- world geography (stage px) ----------
  const GY = 835; // ground line where the near action stands
  const HOR = 520, SAND = 585; // horizon, back edge of the beach
  const K = 1.57; // the shoreline runs diagonally: x = e + (GY - y) * K
  const E0 = 1380; // the water's edge at rest
  const SHELL = 700; // high-tide shell line (x at GY)
  const SITE = 1170; // wreck castles
  const SITE2 = 470; // the castle that stands, above the shell line
  const SS = 1.15; // Stick's scale
  const edgeX = (e, y) => e + (GY - y) * K;

  // ---------- events read from the score's sfx (so thumps match the sound exactly) ----------
  const sfxIn = (kind, a, b, f = () => true) => S.sfx.filter((e) => e.kind === kind && e.t >= a && e.t < b && f(e)).map((e) => e.t);
  const thumps3 = sfxIn('bucketThump', 39.9, 46.4); // 13 montage thumps
  const dotSteps = sfxIn('footSand', ev.dotWalk[0] - 0.01, ev.dotWalk[1]);
  const pokes = sfxIn('spadePoke', 61.9, 64);
  const crabClicks = sfxIn('crabClick', 34.9, 38);
  const W_ = Object.fromEntries(S.waves.map((w) => [w.name, w]));

  // ---------- speaking: head bob on each word (no mouths) ----------
  const SUBS = S.subtitles.map((l) => ({ ...l, words: Subs.words(l) }));
  const talk = (t, who) => {
    const l = SUBS.find((x) => x.who === who && t >= x.t && t < x.end);
    if (!l) return 0;
    let b = 0;
    for (const w of l.words) if (t >= w.t) b = Math.max(b, Math.exp(-(t - w.t) * 9));
    return 0.35 + b;
  };
  // captions: at most 6 words on screen, split at punctuation
  const CAPS = [];
  for (const l of SUBS) {
    let i = 0;
    while (i < l.words.length) {
      let n = Math.min(6, l.words.length - i);
      if (l.words.length - i > 6) for (let k = n; k >= 3; k--) if (/[,.?!]$/.test(l.words[i + k - 1].w)) { n = k; break; }
      const ch = l.words.slice(i, i + n);
      const disp = l.display && i === 0 && n === l.words.length ? l.display : ch.map((w) => w.w).join(' ');
      CAPS.push({ t: ch[0].t, end: i + n >= l.words.length ? l.end + 0.3 : l.words[i + n].t, text: disp, words: l.display ? undefined : ch.map((w) => ({ w: w.w, t: w.t, end: w.end })) });
      i += n;
    }
  }
  CAPS.forEach((c, k) => { if (CAPS[k + 1]) c.end = Math.min(c.end, CAPS[k + 1].t); });

  // ---------- the sea: edge position e(t) and the wave crests ----------
  const REACH = { hookHiss: 1318, wreck1: 1110, wreck2: 925, wreck3: 760, moat: 735 };
  const CREST = { hookHiss: 22, wreck1: 55, wreck2: 140, wreck3: 640, moat: 95 };
  function edge(t) {
    let e = E0 + 12 * Math.sin(t * 1.3) + 6 * Math.sin(t * 2.9);
    const dw = W_.wreck3;
    if (inn(t, dw.drawBack[0], dw.impact)) e = lerp(e, 1720, ease.inOutCubic(seg(t, dw.drawBack[0], dw.drawBack[1])));
    for (const w of S.waves) {
      const r = REACH[w.name], back = w.name === 'wreck3' ? 2.2 : 1.4, run = w.name === 'moat' ? 0.7 : w.name === 'wreck3' ? 0.4 : 0.5;
      if (inn(t, w.impact, w.retreat)) e = Math.min(e, lerp(w.name === 'wreck3' ? 1720 : E0, r, ease.outCubic(seg(t, w.impact, w.impact + run))));
      else if (inn(t, w.retreat, w.retreat + back)) e = Math.min(e, lerp(r, E0, ease.inOutQuad(seg(t, w.retreat, w.retreat + back))));
    }
    return e;
  }
  function wetEdge(t) {
    let e = E0 - 30;
    for (const w of S.waves) if (t >= w.retreat) e = Math.min(e, lerp(REACH[w.name] - 15, E0 - 30, seg(t, w.retreat, w.retreat + 9)));
    return e;
  }
  // water depth over the near ground (legs go under it)
  const depth = (t) => Math.max(
    (t >= ev.crash2 ? U.keys(t, [[ev.crash2, 58], [33.5, 44], [34.6, 0]]) : 0), // slams in on the crash frame
    U.keys(t, [[54.95, 0], [55.1, 190], [55.9, 160], [56.0, 0]]));

  // ---------- castles: pieces appear on the score's thumps, collapse on the waves ----------
  // piece: {kind: tower|wall|spiral|pile, dx, yb (height of its base), w, h, t (appears), grow (s)}
  const lift = (tb) => tb + 0.3; // a bucket tower shows when the bucket lifts
  const C3 = [
    [-120, 0, 52, 70], [120, 0, 52, 70], [-60, 0, 54, 86], [60, 0, 54, 86], [0, 0, 58, 96], ['wall', 0, 0, 270, 44],
    [-60, 86, 44, 58], [60, 86, 44, 58], [0, 96, 46, 70], ['spiral', -120, 70, 40, 62], ['spiral', 120, 70, 40, 62],
    [0, 166, 36, 52], ['spiral', 0, 218, 26, 30],
  ];
  const CASTLES = [
    { site: SITE, show: [0, S.S.wreck2[0]], fall: { t: ev.slump1, d: 1.3, side: 1 }, pieces: [{ kind: 'tower', dx: 0, yb: 0, w: 70, h: 84, t: ev.lift1 }] },
    { site: SITE + 85, show: [0, S.S.wreck2[0]], fall: { t: ev.emberSlump, d: 0.25, side: 1 }, pieces: [{ kind: 'pile', dx: 0, yb: 0, w: 38, h: 26, t: ev.emberPats, grow: 0.8 }] },
    {
      site: SITE, show: [S.S.wreck2[0], S.S.wreck3[0]], fall: { t: ev.crash2, d: 0.5, side: -1, snap: 0.55 },
      pieces: [
        { kind: 'wall', dx: 0, yb: 0, w: 220, h: 38, t: ev.build2[4], grow: 0.6 },
        ...[-84, -28, 28, 84].map((dx, i) => ({ kind: 'tower', dx, yb: 0, w: 54, h: [70, 92, 92, 70][i], t: lift(ev.build2[i]) })),
      ],
      flag: { dx: -28, yb: 92, t: ev.flag2, until: ev.crash2 },
    },
    {
      site: SITE, show: [S.S.wreck3[0], 1e9], fall: { t: ev.crash3, d: 0.6, side: -1 },
      pieces: C3.map((p, i) => (typeof p[0] === 'string' ? { kind: p[0], dx: p[1], yb: p[2], w: p[3], h: p[4] } : { kind: 'tower', dx: p[0], yb: p[1], w: p[2], h: p[3] }))
        .map((p, i) => ({ ...p, t: thumps3[i] + 0.12, grow: 0.12 })),
      flag: { dx: 0, yb: 248, t: ev.flag3, until: ev.crash3 },
    },
    {
      site: SITE2, show: [S.S.payoff[0], 1e9],
      pieces: [
        { kind: 'wall', dx: 0, yb: 0, w: 210, h: 40, t: ev.build6[2], grow: 0.9 },
        { kind: 'tower', dx: -62, yb: 0, w: 54, h: 86, t: lift(ev.build6[1]) },
        { kind: 'tower', dx: 62, yb: 0, w: 54, h: 78, t: lift(ev.build6[1]) + 1.0, grow: 0.3 },
        { kind: 'tower', dx: 0, yb: 0, w: 52, h: 140, t: lift(ev.build6[3]), top: true },
      ],
      flag: { dx: 0, yb: 140, t: 85.2, until: ev.gullLand },
    },
  ];
  const topSquash = (t) => (t < ev.gullLand ? 1 : t < ev.emberRebuild[0] ? 0.26 /* squashed on the landing frame */ : lerp(0.26, 0.72, ease.outBack(seg(t, ev.emberRebuild[0], ev.emberRebuild[1]))));

  function crenTop(x0, x1, top, n) {
    const pts = [], parts = n * 2 - 1, dw = (x1 - x0) / parts;
    for (let i = 0; i < parts; i++) {
      const y = i % 2 ? top : top - 10;
      pts.push([x0 + i * dw, y], [x0 + (i + 1) * dw, y]);
    }
    return pts;
  }
  function piece(ctx, p, x, yb, k, seed) {
    const { w, h } = p;
    if (p.kind === 'pile') {
      G.shape(ctx, [[x - w / 2, yb], [x - w * 0.3, yb - h * 0.8], [x, yb - h], [x + w * 0.3, yb - h * 0.75], [x + w / 2, yb]], { fill: P.sand, lw: 3, seed, amp: 0.6 });
      return;
    }
    const top = yb - h;
    if (p.kind === 'spiral') {
      G.shape(ctx, G.polyPts([[x - w / 2, yb], [x, top], [x + w / 2, yb]], 10), { fill: P.sand, lw: 3.5, seed, amp: 0.7 });
      for (let i = 1; i < 4; i++) { const yy = yb - (h * i) / 4, hw = (w / 2) * (1 - i / 4); G.line(ctx, [[x - hw, yy + 4], [x + hw, yy - 4]], { color: P.sandDark, lw: 2.5, seed: seed + i }); }
      return;
    }
    const tw = p.kind === 'wall' ? w : w * 0.84;
    const pts = [[x - w / 2, yb], ...crenTop(x - tw / 2, x + tw / 2, top + 10, p.kind === 'wall' ? 5 : 3), [x + w / 2, yb]];
    G.shape(ctx, pts, { fill: P.sand, lw: 3.5, seed, amp: 0.8, hatch: { color: 'rgba(150,110,50,0.18)', gap: 9 } });
    if (p.kind === 'tower') for (const f of [0.38, 0.7]) G.line(ctx, [[x - w * 0.4, top + h * f], [x + w * 0.4, top + h * f]], { color: P.sandDark, lw: 2.5, seed: seed + f * 10 });
  }
  function flag(ctx, x, y, seed) {
    G.line(ctx, [[x, y], [x, y - 40]], { color: P.ink, lw: 3.5, seed });
    G.shape(ctx, [[x, y - 40], [x + 26, y - 33], [x, y - 25]], { fill: P.orange, lw: 3, seed: seed + 1, amp: 0.4 });
  }
  // a castle at time t; returns its pieces' screen boxes (for perching the gull and Ember)
  function castle(ctx, C, t) {
    if (!inn(t, C.show[0], C.show[1])) return;
    const fall = !C.fall ? 0 : C.fall.snap && t >= C.fall.t ? lerp(C.fall.snap, 1, ease.outCubic(seg(t, C.fall.t, C.fall.t + C.fall.d))) : ease.inOutCubic(seg(t, C.fall.t, C.fall.t + C.fall.d));
    const sy = lerp(1, 0.16, fall), sx = lerp(1, 1.5, fall), sh = (C.fall ? C.fall.side : 0) * 0.55 * fall;
    if (fall > 0.3) G.ellipse(ctx, C.site, GY + 2, 160 * fall * (C.pieces.length > 1 ? 1 : 0.5), 16 * fall, { fill: P.sand, lw: 3, seed: 201 });
    const order = [...C.pieces].sort((a, b) => a.yb - b.yb || (a.kind === 'wall' ? -1 : 1));
    order.forEach((p, i) => {
      if (t < p.t) return;
      const g = ease.outBack(seg(t, p.t, p.t + (p.grow || 0.12)), 1.6);
      let h = p.h * g * sy, w = p.w * (0.85 + 0.15 * g) * sx;
      if (p.top) h *= topSquash(t), w *= lerp(1.35, 1, topSquash(t));
      const yb = GY - p.yb * sy;
      ctx.save();
      ctx.translate(C.site + p.dx * sx, yb);
      ctx.transform(1, 0, -sh, 1, 0, 0);
      piece(ctx, { ...p, w, h }, 0, 0, 1, 300 + i * 7);
      ctx.restore();
    });
    if (C.flag && inn(t, C.flag.t, C.flag.until + 0.15)) {
      let h = C.flag.yb * sy;
      if (C.site === SITE2) h = 140 * topSquash(t);
      flag(ctx, C.site + C.flag.dx, GY - h - 2, 401);
    }
  }

  // ---------- props ----------
  function bucket(ctx, x, y, rot = 0, s = 1) { // y = rim centre (upright: rim on top)
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
    G.shape(ctx, [[-25, 0], [25, 0], [19, 44], [-19, 44]], { fill: '#F2B84B', lw: 3.5, seed: 501, amp: 0.6 });
    G.line(ctx, [[-25, 0], [-18, -14], [18, -14], [25, 0]], { color: P.ink, lw: 3, seed: 502, step: 8 });
    G.line(ctx, [[-22, 10], [22, 10]], { color: '#C98F2A', lw: 3, seed: 503 });
    ctx.restore();
  }
  function spade(ctx, x, y, rot = 0, s = 1) { // (x, y) = tip of the blade
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
    G.line(ctx, [[0, -26], [0, -92]], { color: P.satchel, lw: 6, seed: 511 });
    G.line(ctx, [[-10, -92], [10, -92]], { color: P.satchel, lw: 6, seed: 512 });
    G.shape(ctx, [[-14, -28], [14, -28], [10, -6], [0, 0], [-10, -6]], { fill: '#8FA3AD', lw: 3, seed: 513, amp: 0.4 });
    ctx.restore();
  }
  function sign(ctx, text, x, y, k, s = 1) { // (x, y) = top of the handle (in the hands)
    if (k <= 0) return;
    const pop = ease.outBack(clamp(k), 2.4);
    ctx.save(); ctx.translate(x, y); ctx.scale(s * pop, s * pop);
    G.line(ctx, [[0, 12], [0, -40]], { color: P.satchel, lw: 6, seed: 521 }); // pole ends in the hand, never across a head
    const tw = Math.max(120, G.measure(ctx, text, 44, 'Permanent Marker', 400) + 40);
    G.rrect(ctx, -tw / 2, -110, tw, 80, 6, { fill: P.white, lw: 4, seed: 522, amp: 0.7 });
    G.text(ctx, text, 0, -56, { size: 44, fam: 'Permanent Marker', weight: 400, color: P.ink, align: 'center' });
    ctx.restore();
  }
  function plan(ctx, x, y, k) { // the rolled-out castle plan, centred at (x, y)
    if (k <= 0) return;
    ctx.save(); ctx.translate(x, y); ctx.scale(lerp(0.15, 1, k), 1);
    G.rrect(ctx, -80, -55, 160, 100, 4, { fill: '#FFF8E8', lw: 3.5, seed: 531 });
    G.decor(() => {
      G.line(ctx, [[-60, 30], [-60, -10], [-40, -10], [-40, -30], [-20, -30], [-20, -44], [0, -44], [0, -30], [20, -30], [20, -10], [40, -10], [40, 20], [60, 20], [60, 30]], { color: '#3A6EA5', lw: 3, seed: 532, step: 10 });
      flag(ctx, -10, -42, 533);
    });
    ctx.restore();
  }
  function book(ctx, x, y) { G.rrect(ctx, x - 16, y - 12, 32, 22, 3, { fill: P.orange, lw: 3, seed: 541 }); G.line(ctx, [[x, y - 12], [x, y + 10]], { color: P.ink, lw: 2, seed: 542 }); }
  function towel(ctx) {
    G.rrect(ctx, 190, 760, 270, 34, 6, { fill: P.white, lw: 3.5, seed: 551 });
    for (const dx of [45, 105, 165, 225]) G.line(ctx, [[190 + dx, 762], [184 + dx, 792]], { color: P.teal, lw: 6, seed: 552 + dx });
  }

  // ---------- background ----------
  function background(ctx, t, heads = []) {
    const sky = ctx.createLinearGradient(0, -900, 0, HOR);
    sky.addColorStop(0, '#BFE0E4'); sky.addColorStop(1, '#F4ECDF');
    ctx.fillStyle = sky; ctx.fillRect(-1400, -1400, 4800, HOR + 1420);
    G.ellipse(ctx, 1560, 230, 62, 62, { fill: '#FBE3A1', lw: 3, seed: 601, stroke: '#E3B45C' });
    for (let i = 0; i < 3; i++) {
      const cx = ((300 + i * 700 + t * (8 + i * 3)) % 2400) - 200, cy = 140 + i * 70;
      G.decor(() => G.shape(ctx, G.ellPts(cx, cy, 90 + i * 20, 26), { fill: '#FFFDF7', lw: 3, seed: 610 + i, amp: 1.2 }));
    }
    // distant gulls: little "v"s; they scatter when the giant wave rumbles
    const scat = seg(t, ev.rumble + 0.3, ev.rumble + 1.8);
    const gullsOn = t < ev.rumble + 1.8 || t > 64;
    if (gullsOn) for (let i = 0; i < 4; i++) {
      const gx = ((200 + i * 480 + t * (22 + i * 5)) % 2200) - 140, gy = 260 + 40 * Math.sin(t * 0.7 + i) - scat * 400;
      const f = Math.sin(t * 9 + i * 2) * 6;
      G.line(ctx, [[gx - 16, gy - 4 + f], [gx, gy + 4], [gx + 16, gy - 4 + f]], { color: P.ink, lw: 3, seed: 620 + i, step: 8, alpha: 0.7 });
    }
    // far sea band
    G.shape(ctx, [[-1400, HOR], [3400, HOR], [3400, SAND + 4], [-1400, SAND + 4]], { fill: '#8CCFC3', lw: 3, seed: 630, amp: 0.6 });
    for (let i = 0; i < 6; i++) { const x = ((i * 370 + t * 14) % 2600) - 300; G.line(ctx, [[x, 548 + (i % 3) * 10], [x + 60, 548 + (i % 3) * 10]], { color: '#FFFFFF', lw: 3, seed: 640 + i, alpha: 0.6 }); }
    // sand
    G.shape(ctx, [[-1400, SAND], [3400, SAND], [3400, 2400], [-1400, 2400]], { fill: '#EAD2A0', lw: 3, seed: 650, amp: 0.6, hatch: { color: 'rgba(150,110,50,0.10)', gap: 14 } });
    // shell + seaweed line (high tide)
    for (let y = SAND + 12, i = 0; y < 1500; y += 26, i++) {
      const x = edgeX(SHELL, y) + (U.hash(i, 7) - 0.5) * 22;
      // halal: nothing that could read as an eye beside a head (critic note 1)
      if (heads.some((h) => Math.hypot(h.p[0] - x, h.p[1] - y) < h.r * 2.5 + 12)) continue;
      if (U.hash(i, 3) < 0.45) G.line(ctx, [[x - 14, y], [x - 4, y - 5], [x + 6, y + 2], [x + 16, y - 3]], { color: '#5E7F4A', lw: 4, seed: 660 + i, step: 6 });
      else G.line(ctx, [[x - 5, y - 4], [x + 2, y - 5], [x + 4, y + 1], [x - 1, y + 6]], { color: U.hash(i, 5) < 0.5 ? '#B9A19C' : '#C8A39A', lw: 4.5, seed: 700 + i, step: 4 });
    }
  }
  function sea(ctx, t) {
    // wet sand where the last wave reached
    const we = wetEdge(t);
    G.shape(ctx, [[edgeX(we, SAND), SAND], [3400, SAND], [3400, 2400], [edgeX(we, 2400), 2400]], { fill: '#D7B77D', lw: 0, seed: 801, amp: 0.4, second: false });
    const e = edge(t);
    G.shape(ctx, [[edgeX(e, SAND), SAND], [3400, SAND], [3400, 2400], [edgeX(e, 2400), 2400]], { fill: '#3FA79A', lw: 4, seed: 802, amp: 1 });
    // foam along the edge
    const foam = [];
    for (let y = SAND; y <= 1500; y += 30) foam.push([edgeX(e, y) + 10 + 6 * Math.sin(y * 0.05 + t * 3), y]);
    G.line(ctx, foam, { color: '#FFFFFF', lw: 9, seed: 803, step: 15, alpha: 0.9 });
    for (let i = 0; i < 6; i++) { const y = 620 + i * 70, x = edgeX(e, y) + 80 + ((i * 97 + t * 30) % 220); G.line(ctx, [[x, y], [x + 50, y - 4]], { color: '#BDE6DE', lw: 3, seed: 810 + i, alpha: 0.8 }); }
  }
  // the rising wave: a slanted wall of water that rolls up the beach
  function crest(ctx, t) {
    for (const w of S.waves) {
      if (!inn(t, w.rise, w.name === 'wreck2' ? w.impact : w.impact + 0.3) || w.name === 'wreck3') continue; // the giant one: giantWave()
      const u = seg(t, w.rise, w.impact), Hm = CREST[w.name], big = w.name === 'wreck3';
      const base = big ? 1640 : E0;
      // rolls in from the back; the giant one rises from the drawn-back sea and stands up near the castle
      const xb = big ? lerp(1900, 1420, ease.inOutCubic(u)) : lerp(2050, base - 40, ease.inQuad(u));
      const h = Hm * (t < w.impact ? (big ? ease.outQuad(u) : ease.outCubic(u)) : 1 - seg(t, w.impact, w.impact + 0.3));
      if (h < 2) continue;
      const front = [], backL = [];
      for (let y = SAND; y <= (big ? GY + 40 : 1500); y += 30) { // the giant wall stays behind the castle
        const k = clamp(0.3 + 0.7 * (y - SAND) / (GY - SAND), 0.3, 1.3), hy = h * k;
        const wall = Math.min(y - hy * 0.5, GY - h + (y - GY) * 0.12); // big waves stand up as a wall
        front.push([edgeX(xb, y) - hy * 0.22, h > 200 ? wall : y - hy]);
        backL.push([edgeX(xb, y) + 160 + hy * 0.6, y]);
      }
      G.shape(ctx, [[edgeX(xb, SAND), SAND], ...front, ...backL.slice().reverse()], { fill: '#2F978B', lw: 4, seed: 820, amp: 1.2, hatch: { color: 'rgba(255,255,255,0.12)', gap: 16, angle: 0.9 } });
      // darker water low in the face
      // the lip curls forward over the top (more at the peak), with foam on it
      const c = h * (big ? 0.12 + 0.2 * ease.inQuad(u) : 0.15);
      const lipOut = front.map(([x, y]) => [x - c, y + c * 0.25]);
      const lipIn = front.map(([x, y]) => [x - c * 0.7, y + c * 0.75]);
      G.shape(ctx, [...front, ...lipOut.slice().reverse()], { fill: '#2F978B', lw: 4, seed: 823, amp: 1 });
      G.shape(ctx, [...lipOut, ...lipIn.slice().reverse()], { fill: '#257E74', lw: 3, seed: 824, amp: 1 });
      G.line(ctx, front, { color: '#FFFFFF', lw: 8 + h * 0.025, seed: 821, step: 18 });
      G.line(ctx, lipOut, { color: '#E4F5F1', lw: 6 + h * 0.02, seed: 825, step: 18 });
      // spray blown back off the crest (streaks, never dots)
      if (h > 60) for (let i = 0; i < front.length; i += 2) {
        const [x, y] = front[i], L = h * (0.08 + 0.1 * U.hash(i, 9)), ph = (t * 3 + U.hash(i, 8)) % 1;
        G.line(ctx, [[x + 10 + ph * L, y - 6 - ph * L * 0.6], [x + 10 + ph * L + L * 0.7, y - 6 - ph * L * 0.6 - L * 0.4]], { color: '#FFFFFF', lw: 4, seed: 830 + i, alpha: 1 - ph });
      }
    }
  }
  // the giant wave: a wall rising out of the sea line behind the castle, a rounded C-curl at its leading end that
  // travels over the castle by 54.8 s, foam along the lip and hanging from it, spray blown back
  function giantWave(ctx, t) {
    const w = W_.wreck3;
    if (!inn(t, w.rise, w.impact + 0.05)) return;
    const u = seg(t, w.rise, 54.8), h = 700 * ease.outQuad(u);
    if (h < 4) return;
    const base = 590, top = base - h, R = 40 + 0.22 * h; // R: radius of the curl
    const cx = lerp(1700, 1120, ease.inOutQuad(u)); // the curl's centre moves over the castle
    const wob = (x) => 10 * Math.sin(x * 0.012 + t * 4);
    const topPts = []; for (let x = 2700; x >= cx; x -= 60) topPts.push([x, top + wob(x)]);
    // the wall: from the sea line up to the crest, its leading side sweeping down under the curl
    G.shape(ctx, [[2700, base], ...topPts, [cx, top], [cx - R * 0.2, top + R * 1.6], [cx + R * 0.4, base - 30], [cx + R * 1.2, base]],
      { fill: '#2F978B', lw: 4, seed: 1001, amp: 1.5, hatch: { color: 'rgba(255,255,255,0.10)', gap: 18, angle: 1.1 } });
    G.shape(ctx, [[2700, base], [2700, top + h * 0.55], [cx + R * 1.4, top + h * 0.6], [cx + R * 1.2, base]], { fill: '#257E74', lw: 0, seed: 1002, amp: 1, second: false });
    // the C-curl: an arc of water thrown forward and down, its open side facing the castle
    const lip = [];
    for (let a = -Math.PI * 0.5; a >= -Math.PI * 1.75; a -= 0.12) lip.push([cx + Math.cos(a) * R, top + R + Math.sin(a) * R]);
    const inner = lip.map(([x, y]) => [cx + (x - cx) * 0.55 + R * 0.12, top + R + (y - top - R) * 0.55 + R * 0.1]).reverse();
    G.shape(ctx, [...lip, ...inner], { fill: '#2F978B', lw: 4, seed: 1003, amp: 1.2 });
    G.ellipse(ctx, cx + R * 0.15, top + R * 1.05, R * 0.42, R * 0.48, { fill: '#1E6B63', lw: 3, seed: 1004 }); // the barrel
    G.line(ctx, [...topPts, ...lip], { color: '#FFFFFF', lw: 10 + h * 0.02, seed: 1005, step: 22 });
    // foam hanging off the lip
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI * (1.05 + 0.1 * i), x = cx + Math.cos(a) * R, y = top + R + Math.sin(a) * R, L = 14 + 26 * U.hash(i, 21) * (0.5 + u);
      G.line(ctx, [[x, y], [x - 4, y + L * 0.6], [x + 2, y + L]], { color: '#E4F5F1', lw: 6, seed: 1010 + i, step: 8 });
    }
    // spray blown back off the crest (streaks)
    for (let i = 0; i < topPts.length; i += 2) {
      const [x, y] = topPts[i], L = 30 + 40 * U.hash(i, 9), ph = (t * 2.5 + U.hash(i, 8)) % 1;
      G.line(ctx, [[x + ph * L, y - 8 - ph * L * 0.7], [x + ph * L + L, y - 8 - ph * L * 0.7 - L * 0.5]], { color: '#FFFFFF', lw: 4, seed: 1020 + i, alpha: 1 - ph });
    }
  }

  // water over the near ground (in front of legs)
  function waterFront(ctx, t) {
    const d = depth(t);
    if (d < 1) return;
    const e = edge(t), y0 = GY + 18 - d;
    G.shape(ctx, [[edgeX(e, y0), y0], [3400, y0], [3400, 2400], [edgeX(e, 2400), 2400]], { fill: d > 80 ? '#3FA79A' : 'rgba(63,167,154,0.85)', lw: 4, seed: 840, amp: 1.2 });
    const top = []; for (let x = edgeX(e, y0); x < 2600; x += 40) top.push([x, y0 + 4 * Math.sin(x * 0.04 + t * 5)]);
    G.line(ctx, top, { color: '#FFFFFF', lw: 6, seed: 841, step: 20, alpha: 0.85 });
  }
  function splash(ctx, t, t0, x, y, size, seed) {
    const a = t - t0;
    if (a < 0 || a > 0.9) return;
    const rng = U.mulberry32(seed);
    for (let i = 0; i < 22; i++) {
      const ang = -Math.PI * (0.1 + 0.8 * rng()), sp = size * (0.6 + rng());
      const px = x + Math.cos(ang) * sp * (0.35 + a * 2.2), py = y + Math.sin(ang) * sp * (0.35 + a * 2.2) + 900 * a * a; // already burst on its first frame
      const r = size * 0.12 * (1 + rng()) * (1 - a / 0.9);
      if (r > 2) G.line(ctx, [[px, py], [px - Math.cos(ang) * r, py - Math.sin(ang) * r]], { color: '#FFFFFF', lw: 5, seed: seed + i, step: 10 });
    }
  }

  // ---------- acting ----------
  const POSE = Cast.POSE;
  const walkFeet = (ph) => [[Math.sin(ph) * 18, -Math.max(0, Math.cos(ph)) * 9], [-Math.sin(ph) * 18, -Math.max(0, -Math.cos(ph)) * 9]];
  const walkHands = (ph) => [[-Math.sin(ph) * 18, 68], [Math.sin(ph) * 18, 68]];
  const hopY = (t, times, d = 0.34, hgt = 34) => { let y = 0; for (const h of times) if (inn(t, h, h + d)) y = 4 * hgt * seg(t, h, h + d) * (1 - seg(t, h, h + d)); return y; };

  // Stick: returns the pose plus prop flags
  function stickState(t) {
    const o = { kind: 'stick', x: 1060, y: GY, s: SS, face: 1, ...POSE.rest, scarfWave: Math.sin(t * 4) };
    const pr = {};
    const tb = talk(t, 'stick');
    o.bob = tb * 5;
    if (t < 10) {
      o.x = U.keys(t, [[0, 1110], [0.4, 1200, ease.outQuad], [9, 1200], [10, 1060]]);
      if (t < 0.4) o.feet = walkFeet(t * 12);
      if (inn(t, 9.1, 10)) { o.feet = walkFeet(t * 14); o.hands = walkHands(t * 14); o.face = -1; }
      const up = seg(t, ev.unroll, ev.planUp) * (1 - seg(t, 8.8, 9.1));
      if (up > 0) { o.hands = [[lerp(-6, -24, up), lerp(70, -74, up)], [lerp(6, 24, up), lerp(70, -74, up)]]; pr.plan = up; }
      if (inn(t, 7, 8.8)) o.bob = tb * 6;
    } else if (t < 22) {
      if (inn(t, 10, 10.5)) o.hands = POSE.point.hands;
      if (inn(t, 10.5, ev.flip1)) { const k = ease.inOutQuad(seg(t, 10.5, 10.9)); o.crouch = 0.2 * k; o.lean = 0.2 * k; o.hands = [[10, 70], [lerp(8, 40, k), lerp(70, 20, k)]]; } // wind-up
      if (inn(t, ev.flip1, 11.6)) { o.crouch = 0.6; o.lean = 0.45; o.hands = [[30, 90], [90, 70]]; } // slam on the flip frame
      pr.bucket = inn(t, 10.5, ev.flip1) || inn(t, ev.lift1, 12.2) ? 'hand' : null;
      if (inn(t, 11.6, 15)) o.hands = POSE.hips.hands;
      const bw = seg(t, ev.bow, ev.bow + 0.4) * (1 - seg(t, ev.bow + 1.2, ev.bow + 1.6));
      if (bw > 0) { o.lean = 1.0 * ease.inOutQuad(bw); o.hands = [[-8, 70], [-30, 40]]; }
      if (inn(t, ev.slump1, ev.slump1 + 1.4)) o.lean = -0.12;
      const sh = seg(t, ev.shrug, ev.shrug + 0.3) * (1 - seg(t, ev.shrug + 1.4, ev.shrug + 1.8));
      if (sh > 0) { o.hands = [[lerp(-8, -52, sh), lerp(70, 12, sh)], [lerp(8, 52, sh), lerp(70, 12, sh)]]; o.bob = sh * 4; }
    } else if (t < 38) {
      const towerX = [-84, -28, 28, 84].map((d) => SITE + d - 115);
      o.x = U.keys(t, [[23.3, 1060], ...ev.build2.slice(0, 4).map((b, i) => [b - 0.2, towerX[i], ease.outQuad]), [ev.build2[4] - 0.2, 1000], [ev.flag2 - 0.3, 1020], [31.9, 1020], [32.4, 990, ease.outQuad]]);
      if (inn(t, 22, 23.2)) o.hands = POSE.point.hands;
      for (const b of ev.build2) if (inn(t, b, b + 0.4)) { o.crouch = 0.55; o.lean = 0.45; o.hands = [[30, 90], [95, 75]]; }
      const moving = ev.build2.some((b, i) => inn(t, b - 0.75, b - 0.25)) && t < ev.build2[4];
      if (moving) { o.feet = walkFeet(t * 16); o.y -= 6 * Math.abs(Math.sin(t * 8)); }
      pr.bucket = t < ev.build2[3] + 0.4 && !ev.build2.slice(0, 4).some((b) => inn(t, b, lift(b))) ? 'hand' : null;
      if (inn(t, ev.build2[4] - 0.25, ev.build2[4] + 0.6)) pr.spade = 'hand';
      if (inn(t, ev.flag2 - 0.4, ev.flag2 + 0.4)) { o.hands = [[-8, 70], [72, -36]]; o.tiptoe = true; }
      if (inn(t, ev.hips, ev.crash2)) { o.hands = POSE.hips.hands; o.lean = -0.12; }
      if (inn(t, ev.crash2, ev.drip)) { const k = seg(t, ev.crash2, ev.crash2 + 0.25); o.lean = -0.35 * (1 - seg(t, 33, ev.drip)); o.hands = [[-40, -50 + 30 * Math.sin(t * 20)], [40, -40 - 30 * Math.sin(t * 20)]].map((h) => [h[0] * k, lerp(70, h[1], k)]); }
      if (inn(t, ev.drip, 38)) { o.hands = [[-4, 76], [4, 76]]; o.lean = 0.2; pr.drip = true; }
      if (t >= 36.2 && t < 38) o.face = -1; // turns to watch the crab go
      pr.bang = ev.bang2;
    } else if (t < 60) {
      o.x = 1000;
      if (inn(t, 38, 39.6)) { const k = seg(t, 38.4, 38.8); o.hands = [[lerp(-8, -40, k), lerp(70, -60, k)], [lerp(8, 50, k), lerp(70, -64, k)]]; }
      if (inn(t, 39.6, 46.5)) {
        const i = thumps3.findIndex((b) => b > t), nb = i < 0 ? 46.5 : thumps3[i];
        const pc = C3[Math.max(0, i)] || C3[C3.length - 1];
        const dx = typeof pc[0] === 'string' ? pc[1] : pc[0];
        o.x = SITE + dx - 95 + (dx > 0 ? -40 : 0);
        const pb = i <= 0 ? 39.6 : thumps3[i - 1];
        const u = seg(t, pb, nb);
        o.y = GY - 30 * Math.sin(Math.PI * u); // bounce from tower to tower
        if (u > 0.6) { o.crouch = 0.4; o.lean = 0.35; o.hands = [[30, 70], [90, 40]]; }
        pr.bucket = 'hand';
        if (inn(t, 43.0, 44.5)) pr.bucket = 'hand';
      }
      if (inn(t, 46.5, ev.crash3)) {
        // on the upturned bucket, on tiptoe
        o.x = 1095; o.y = GY - 44 * ease.outQuad(seg(t, 46.5, 46.7)); o.tiptoe = t >= ev.flag3;
        o.hands = t < ev.flag3 ? [[-10, 60], [40, 10]] : [[-10, 60], [56, -64]]; // arm snaps up with the flag
        if (t >= ev.flag3 + 0.4) o.hands = [[-10, 60], [40, -10]];
        if (inn(t, ev.easy3b, ev.easy3b + 0.8)) o.hands = [[-10, 60], [52, -30]];
        if (inn(t, ev.waveAway - 0.4, ev.waveAway + 0.4)) { const k = Math.sin(Math.PI * seg(t, ev.waveAway - 0.4, ev.waveAway + 0.4)); o.hands = [[lerp(-10, -60, k), lerp(60, -20, k)], [40, -10]]; }
        if (t >= 53.4) { o.lean = -0.1 * seg(t, 53.4, 54); o.hands = [[-14, 62], [14, 62]]; pr.bang = 53.4; }
        if (t >= ev.oh) { const k = seg(t, ev.oh, ev.oh + 0.25); o.lean = -0.32 * k + 0.08 * Math.sin(t * 15); o.hands = [[-34 * k, lerp(62, -66, k)], [34 * k, lerp(62, -70, k)]]; o.x += 4 * Math.sin(t * 15); }
      }
      if (inn(t, ev.crash3, 60)) {
        o.x = 1060; o.sit = true; o.lean = 0.12; o.hands = [[-34, 72], [34, 72]]; o.feet = [[32, 0], [42, -2]]; // hips on the sand, knees up, arms limp
        pr.bucket = t >= ev.bucketHead ? 'head' : 'fall';
      }
    } else if (t < 76) {
      o.x = 1060; o.sit = true; o.lean = 0.45; o.hands = [[-20, 110], [30, 100]];
      if (t < 61.2) { const k = seg(t, 60, 60.4); o.lean = 0.05; o.hands = [[-24 - 20 * k, -40 * k + 80 * (1 - k)], [24 + 20 * k, -40 * k + 80 * (1 - k)]]; pr.bucket = t < 60.4 ? 'head' : 'pour'; }
      else pr.bucket = 'ground';
      if (inn(t, 61.8, 64.2)) { pr.spade = 'hand'; let d = 0; for (const p of pokes) if (inn(t, p, p + 0.3)) d = Math.sin(Math.PI * seg(t, p, p + 0.3)); o.hands = [[-20, 110], [62, 70 + 40 * d]]; }
      if (inn(t, 64, 75)) { o.lean = 0.3; o.face = t < 66 ? -1 : -1; }
      if (inn(t, 66, 70.4)) o.lean = 0.15;
      if (inn(t, 75.0, 75.25)) o.face = -1;
      else if (inn(t, 75.25, 75.45)) o.face = 1;
      else if (t >= 75.45) { o.face = -1; o.lean = -0.1; pr.bang = ev.idea; }
      if (inn(t, 64, 75)) o.face = -1;
    } else if (t < 100) {
      o.x = U.keys(t, [[76, 300], [79.4, 300], [79.6, 335], [83.4, 335], [83.6, 395], [86, 395], [86.5, 165]]);
      if (inn(t, 76, 77.4)) o.hands = [[-8, 70], [60, 10]];
      for (const b of [ev.build6[1], ev.build6[3]]) if (inn(t, b, b + 0.4)) { o.crouch = 0.55; o.lean = 0.45; o.hands = [[30, 90], [95, 75]]; }
      if ((inn(t, 78, 86) && !o.crouch)) { o.hands = [[20, 80], [60, 50 + 12 * Math.sin(t * 9)]]; o.lean = 0.2; }
      pr.bucket = inn(t, 79.2, ev.build6[1]) || inn(t, lift(ev.build6[1]), 81) || inn(t, 83.2, ev.build6[3]) || inn(t, lift(ev.build6[3]), 85) ? 'hand' : 'ground2';
      if (inn(t, 86, 86.5)) { o.feet = walkFeet(t * 16); o.face = -1; }
      if (inn(t, ev.sleeve, ev.cheer)) { o.hands = [[40, 40], [74, -24 + 8 * Math.sin(t * 3)]]; o.lean = 0.12 + 0.06 * Math.sin(t * 2.2); o.y = GY - 4 * Math.abs(Math.sin(t * 5)) * seg(t, 88.4, 89); }
      if (inn(t, ev.cheer, 95.5)) { o.hands = POSE.armsUp.hands.map((h, i) => [h[0], h[1] + 10 * Math.sin(t * 12 + i)]); o.y = GY - 26 * Math.abs(Math.sin((t - ev.cheer) * 6)); }
      if (t >= 95.5) o.x = 165;
    } else if (t < 110) {
      o.x = 380;
      const relaxed = t < ev.freeze || inn(t, ev.relax, ev.turnToGull);
      if (relaxed) { o.lean = 0.25; o.hands = [[-8, 70], [52, 4]]; o.feet = [[-24, 0], [10, 0]]; }
      if (inn(t, ev.freeze, ev.relax)) { o.lean = -0.05; o.hands = [[-14, 66], [14, 66]]; }
      if (t >= ev.turnToGull) { const k = seg(t, ev.turnToGull, ev.turnToGull + 0.8); o.x = 380; o.lean = -0.2 * k; o.hands = [[-14, 66], [14, 66]]; }
    }
    if (t >= 110) return null;
    return { o, pr };
  }

  function dotState(t) {
    const o = { kind: 'dot', x: 320, y: 778, s: 1.22, face: 1, sit: true, hands: [[30, 40], [40, 36]] };
    const pr = { book: true };
    o.bob = talk(t, 'dot') * 5;
    const up1 = seg(t, 50.0, ev.tideSign1) * (1 - seg(t, 52.6, 53));
    const up2 = t >= ev.tideSign2 && t < 60 ? 1 : 0;
    const up = Math.max(up1, up2);
    if (up > 0) { o.hands = [[lerp(30, 34, up), lerp(40, -34, up)], [lerp(40, 48, up), lerp(36, -44, up)]]; pr.book = false; pr.sign = 'TIDE.'; pr.signK = t < 53 ? seg(t, ev.tideSign1 - 0.12, ev.tideSign1 + 0.08) * (1 - seg(t, 52.6, 53)) : seg(t, ev.tideSign2 - 0.04, ev.tideSign2 + 0.12); }
    if (t >= 64 && t < 76) {
      o.y = GY; o.s = SS; pr.book = false;
      if (t < ev.dotSits) {
        const i = dotSteps.filter((s) => s <= t).length;
        o.x = lerp(600, 890, seg(t, ev.dotWalk[0], ev.dotWalk[1])); o.sit = false; o.feet = walkFeet((t - 64) * Math.PI / 0.38); o.hands = walkHands((t - 64) * Math.PI / 0.38); void i;
      } else {
        o.x = 890; o.hands = [[-10, 70], [20, 74]];
        if (inn(t, ev.point, 70.3)) o.hands = [[-80, -30], [20, 74]];
        if (inn(t, ev.moatCircle[0] - 0.3, ev.moatChannel[1] + 0.2)) {
          o.lean = 0.6;
          const a = seg(t, ev.moatCircle[0], ev.moatCircle[1]) * Math.PI * 2;
          const tx = t < ev.moatChannel[0] ? 70 + 30 * Math.cos(a) : lerp(100, 150, seg(t, ev.moatChannel[0], ev.moatChannel[1]));
          o.hands = [[-10, 70], [tx, 100 + 8 * Math.sin(a)]];
        }
      }
    } else if (t >= 76 && t < 110) {
      o.y = GY; o.s = SS; o.sit = false; o.face = -1; pr.book = false; o.x = 650; o.hands = [[-6, 62], [6, 62]];
      if (inn(t, ev.nod, ev.nod + 0.5)) o.lean = 0.3 * Math.sin(Math.PI * seg(t, ev.nod, ev.nod + 0.5));
      if (inn(t, ev.build6[0] - 0.2, ev.build6[1])) { o.crouch = 0.5; o.lean = 0.45; o.hands = [[30, 80], [70 + 14 * Math.sin(t * 8), 80]]; pr.spade = true; }
      if (t >= ev.stepBack) { o.x = U.keys(t, [[86, 650], [86.6, 280]]); o.face = 1; if (t < 86.6) { o.feet = walkFeet(t * 16); o.face = -1; } }
      if (inn(t, ev.sleeve, ev.cheer)) { o.hands = [[-30, 40], [6, 62]]; o.lean = -0.22 * Math.sin(Math.PI * seg(t, 88.8, 89.8)); } // small flinch as the water comes
      if (inn(t, ev.cheer, 95)) o.hands = [[-6, 62], [20, -42]];
      if (t >= 100) o.x = 225;
      if (t >= 100 && t < ev.freeze) { o.x = 225; o.face = 1; o.hands = [[-22, 58], [22, 58]]; }
      if (inn(t, ev.freeze, ev.relax)) o.face = 1;
      const su = seg(t, ev.seagullSign - 0.25, ev.seagullSign);
      if (t >= ev.seagullSign - 0.25) { o.face = -1; o.hands = [[lerp(-6, 34, su), lerp(62, -34, su)], [lerp(6, 48, su), lerp(62, -44, su)]]; pr.sign = 'SEAGULL.'; pr.signK = seg(t, ev.seagullSign - 0.04, ev.seagullSign + 0.12); }
    }
    if (t >= 110) return null;
    return { o, pr };
  }

  function emberState(t) {
    const o = { x: 1275, y: GY, s: 1.1, face: -1 };
    const pr = {};
    if (t < 10) {
      if (t < ev.emberLand) { o.lift = lerp(420, 0, ease.inQuad(seg(t, 0.35, ev.emberLand))); o.sq = -0.3; }
      o.sq = (o.sq || 0) + 0.6 * U.pulse(t, ev.emberLand, 9);
      o.lift = (o.lift || 0) + hopY(t, [9.0, 9.4], 0.34, 30);
      if (inn(t, 8.8, 10)) pr.scrap = true;
    } else if (t < 22) {
      o.x = 1295;
      if (inn(t, ev.emberPats, 14.4)) { o.step = t * 40; o.sq = 0.15 * Math.abs(Math.sin(t * 25)); }
      if (t >= ev.emberSlump) { o.tilt = 0.35 * seg(t, ev.emberSlump, ev.emberSlump + 0.2); pr.q = ev.emberSlump; }
      o.face = -1;
    } else if (t < 40) {
      o.x = 950; o.face = 1;
      if (inn(t, ev.crash2, 33)) o.lift = 14 * Math.abs(Math.sin(t * 9));
    } else if (t < 57) {
      if (t < 47) {
        const u = (t - 40) / 3.5; o.x = 900 + 120 * (1 - Math.cos(u * Math.PI * 2)) / 2 * 1.6; o.face = Math.sin(u * Math.PI * 2) >= 0 ? 1 : -1;
        o.step = t * 18; pr.shell = true;
        if (inn(t, ev.emberTrip, ev.emberTrip + 0.9)) { o.tilt = 1.4 * o.face * (1 - seg(t, ev.emberTrip + 0.6, ev.emberTrip + 0.9)); o.step = 0; pr.shell = t < ev.emberTrip + 0.1; }
      } else { o.x = 955; o.face = 1; }
      if (t >= ev.crash3) { o.x = lerp(955, 900, seg(t, ev.crash3, 56)); o.alpha = 0; }
    } else if (t < 60) {
      // rafting past on the spade
      const u = seg(t, ev.raft[0], ev.raft[1]);
      o.x = lerp(720, 1460, u); o.y = GY + 115 + 4 * Math.sin(t * 5); o.s = 1.45; o.tilt = 0.08 * Math.sin(t * 4); o.face = 1;
      pr.raft = true;
    } else if (t < 76) {
      o.x = 1160; o.face = -1;
    } else if (t < 110) {
      o.x = 560; o.face = -1;
      if (inn(t, ev.build6[2] - 0.1, ev.build6[2] + 1.0)) { o.x = 510; o.y = GY - 40; o.step = t * 40; o.sq = 0.2 * Math.abs(Math.sin(t * 25)); }
      if (t >= ev.stepBack) { o.x = U.keys(t, [[86, 560], [86.6, 340]]); o.face = 1; }
      o.lift = hopY(t, ev.emberHops, 0.36, 40);
      if (inn(t, ev.cheer, 94.5)) pr.star = true;
      if (t >= 100) { o.x = 300; o.face = t < ev.freeze ? -1 : 1; } // between Dot and Stick, out of the gull's way
      if (t >= ev.emberRebuild[0] - 0.3) { o.x = 470; o.y = GY - 140 * topSquash(t) - 2; o.step = t * 40; o.face = -1; }
    }
    if (t >= 110) return null;
    return { o, pr };
  }

  // impact frames: a one-way camera jolt that starts exactly on the hit frame and dies in ~4 frames,
  // plus a sand puff, so each synced hit is the sharpest change near its marker
  const HITS = [[ev.thunk, 14], [ev.flip1, 10], [ev.build2[0], 10], [ev.crash2, 20], [ev.flag3, 8], [ev.waterStops, 10], [ev.gullLand, 12]];
  const jolt = (t) => HITS.reduce((a, [ti, A]) => a + (t >= ti - 1e-6 ? A * Math.exp(-(t - ti) * 25) : 0), 0);
  function puff(ctx, t, ti, x, y, size, seed) {
    const a = t - ti;
    if (a < -1e-6 || a > 0.3) return;
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI * (0.05 + 0.9 * (i / 9)), r0 = size * 0.3, r1 = size * (0.7 + 0.4 * U.hash(i, seed)) * (1 + a * 2);
      G.line(ctx, [[x + Math.cos(ang) * r0, y + Math.sin(ang) * r0 * 0.6], [x + Math.cos(ang) * r1, y + Math.sin(ang) * r1 * 0.6]], { color: P.sandDark, lw: 6, seed: seed + i, alpha: 1 - a / 0.3 });
    }
  }

  // ---------- camera ----------
  const BASE = TALL ? (H / 1080) * 0.7 : W / 1920;
  const WIDE0 = TALL ? { x: 1150, y: 720, z: 1.35 } : { x: 960, y: 540, z: 1 };
  const WATER = TALL ? { x: 1110, y: 720, z: 1.45 } : { x: 1000, y: 560, z: 1.2 };
  const HIGH = TALL ? { x: 470, y: 740, z: 1.3 } : { x: 480, y: 770, z: 1.65 };
  const mixCam = (a, b, k) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: lerp(a.z, b.z, k) });
  function camera(t) {
    const shot = [...S.shots].reverse().find((s) => t >= s.t) || S.shots[0];
    const mv = shot.move ? ease.inOutCubic(seg(t, shot.move[0], shot.move[1])) : 1;
    let c;
    switch (shot.name) {
      case 'spadeClose': c = { x: 1300, y: 795, z: TALL ? 4.0 : 4.5 }; break;
      case 'pullBack': c = mixCam({ x: 1300, y: 795, z: TALL ? 4.0 : 4.5 }, WIDE0, ease.inOutCubic(mv)); break;
      case 'waterlineWide': c = WATER; break;
      case 'buildInsert': c = TALL ? { x: 1150, y: 760, z: 2.3 } : { x: 1140, y: 770, z: 2.6 }; break;
      case 'pushStick': c = mixCam(WATER, TALL ? { x: 1040, y: 700, z: 1.5 } : { x: 1060, y: 700, z: 2.0 }, mv); break;
      case 'dotFar': c = { x: 360, y: 660, z: TALL ? 1.5 : 2.0 }; break;
      case 'lowWave': c = TALL ? { x: 1150, y: 450, z: 1.4 } : { x: 1150, y: 470, z: 1.15 }; break;
      case 'aftermathWide': c = WATER; break;
      case 'snapZoom':
        if (TALL) c = t < 59 ? { x: 360, y: 660, z: 1.5 } : { x: 1060, y: 740, z: 1.7 };
        else c = mixCam(WATER, { x: 700, y: 650, z: 1.55 }, ease.outExpo(seg(t, shot.move[0], shot.move[1])));
        break;
      case 'twoShot': c = mixCam(TALL ? { x: 1010, y: 720, z: 1.3 } : { x: 1010, y: 690, z: 1.6 }, TALL ? { x: 1010, y: 730, z: 1.45 } : { x: 1010, y: 700, z: 1.9 }, mv); break;
      case 'payoffWide': case 'buttonWide': c = HIGH; break;
      case 'seaComing': c = TALL ? { x: 1000, y: 760, z: 1.3 } : { x: 950, y: 740, z: 1.45 }; break;
      case 'moatClose': c = TALL ? { x: 600, y: 800, z: 2.0 } : { x: 600, y: 790, z: 2.9 }; break;
      case 'cheerMedium': c = TALL ? { x: 250, y: 720, z: 1.5 } : { x: 260, y: 720, z: 2.0 }; break;
      case 'pushTower': c = mixCam(HIGH, TALL ? { x: 450, y: 700, z: 1.8 } : { x: 420, y: 700, z: 2.2 }, mv); break;
      default: c = WIDE0;
    }
    // shakes on the crashes
    const sh = 22 * Math.exp(-Math.max(0, t - ev.crash3) * 4) * (t >= ev.crash3 ? 1 : 0)
      + (inn(t, ev.rumble, ev.crash3) ? 4 : 0);
    return { x: c.x + U.noise1(t * 30, 1) * sh, y: c.y + U.noise1(t * 30, 2) * sh - jolt(t), z: c.z };
  }

  // ---------- one frame of the world ----------
  function world(ctx, t) {
    const st = stickState(t), dt = dotState(t), em = emberState(t);
    const heads = [];
    if (st) heads.push({ p: Cast.stick(null, { ...st.o, measure: true }).head, r: 23 * st.o.s });
    if (dt) heads.push({ p: Cast.dot(null, { ...dt.o, measure: true }).head, r: 30 * dt.o.s });
    if (em) heads.push({ p: [em.o.x, em.o.y - (em.o.lift || 0) * em.o.s - 25 * em.o.s], r: 24 * em.o.s });
    // dev check (headcheck.js): screen-space discs that must stay plain ink, i.e. nothing drawn over a head
    const m = ctx.getTransform(), g = G.scale || 1, sc = Math.hypot(m.a, m.b) / g, scr = ([x, y]) => [(m.a * x + m.c * y + m.e) / g, (m.b * x + m.d * y + m.f) / g]; // full-frame px
    globalThis.HEAD_DISCS = [];
    if (st && !inn(t, ev.crash3, 60.4)) globalThis.HEAD_DISCS.push({ who: 'stick', c: scr(heads[0].p), r: 0.7 * 23 * st.o.s * sc });
    if (dt) { const hp = Cast.dot(null, { ...dt.o, measure: true }).head; globalThis.HEAD_DISCS.push({ who: 'dot', c: scr([hp[0] + 3 * dt.o.s * (dt.o.face || 1), hp[1] + dt.o.s]), r: 0.6 * 20 * dt.o.s * sc }); }
    background(ctx, t, heads);
    if (t < 60) towel(ctx);
    // the moat (payoff) and Dot's finger drawing (turn)
    if (t >= ev.build6[0]) {
      const dug = seg(t, ev.build6[0], ev.build6[0] + 1.8);
      const a1 = -Math.PI / 2 * 0 + dug * Math.PI * 2;
      ctx.save(); ctx.lineCap = 'round';
      ctx.strokeStyle = '#C49D5E'; ctx.lineWidth = 18;
      ctx.beginPath(); ctx.ellipse(SITE2, GY + 12, 175, 30, 0, 0, a1); ctx.stroke();
      if (dug >= 1) { ctx.beginPath(); ctx.moveTo(SITE2 + 172, GY + 14); ctx.lineTo(SITE2 + 175 + 95, GY + 6); ctx.stroke(); }
      const fill = seg(t, ev.moatFill[0], ev.moatFill[1]);
      if (fill > 0) {
        ctx.strokeStyle = '#3FA79A'; ctx.lineWidth = 12;
        ctx.beginPath(); ctx.moveTo(SITE2 + 175 + 95 * Math.min(1, fill * 3) * 0 + 95, GY + 6); ctx.lineTo(SITE2 + 172, GY + 14); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(SITE2, GY + 12, 175, 30, 0, -fill * Math.PI, fill * Math.PI); ctx.stroke();
      }
      ctx.restore();
    }
    if (inn(t, ev.moatCircle[0], S.S.payoff[0])) {
      const a = seg(t, ev.moatCircle[0], ev.moatCircle[1]) * Math.PI * 2;
      ctx.save(); ctx.strokeStyle = '#9C7B45'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.ellipse(1000, GY + 60, 52, 14, 0, Math.PI, Math.PI + a); ctx.stroke();
      const c = seg(t, ev.moatChannel[0], ev.moatChannel[1]);
      if (c > 0) { ctx.beginPath(); ctx.moveTo(1050, GY + 58); ctx.lineTo(1050 + 60 * c, GY + 52); ctx.stroke(); }
      ctx.restore();
    }
    sea(ctx, t);
    crest(ctx, t);
    giantWave(ctx, t);
    // spade stuck in the sand at the hook, then a raft, then in hands
    if (inn(t, ev.thunk, ev.crash3)) spade(ctx, 1335, GY + 14, 0.08 + 0.12 * U.springKick(t, ev.thunk, 6, 6), 1.05); // stabs in on the THUNK frame
    for (const C of CASTLES) castle(ctx, C, t);
    if (inn(t, ev.bucketHead, 62)) G.ellipse(ctx, 1080, GY + 8, 190, 30, { fill: '#5DB5A8', lw: 3.5, seed: 860, alpha: 1 - seg(t, 60.5, 62) });
    splash(ctx, t, ev.crash2, 1180, GY - 60, 260, 961); // behind the cast
    splash(ctx, t, ev.wave1, 1200, GY + 10, 60, 964);
    puff(ctx, t, ev.thunk, 1335, GY + 14, 70, 1101);
    puff(ctx, t, ev.flip1, SITE, GY, 90, 1102);
    puff(ctx, t, ev.build2[0], SITE - 84, GY, 90, 1103);
    puff(ctx, t, ev.gullLand, SITE2, GY - 40, 110, 1104);
    // the platform bucket under Stick
    if (inn(t, ev.bucketUp - 0.1, ev.crash3)) bucket(ctx, 1095, GY, Math.PI, 1);
    // buckets on the ground or flipped on a tower
    const flips = [[ev.flip1, ev.lift1, SITE], ...ev.build2.slice(0, 4).map((b, i) => [b, lift(b), SITE + [-84, -28, 28, 84][i]]),
      ...thumps3.map((b, i) => { const p = C3[i]; const dx = typeof p[0] === 'string' ? p[1] : p[0]; const yb = typeof p[0] === 'string' ? p[2] : p[1]; return [b, b + 0.12, SITE + dx, yb]; }),
      [ev.build6[1], lift(ev.build6[1]), SITE2 - 62], [ev.build6[3], lift(ev.build6[3]), SITE2]];
    for (const [a, b, x, yb = 0] of flips) if (inn(t, a, b)) bucket(ctx, x, GY - (yb || 0) - 44, Math.PI, 1); // slams down on its thump frame

    // Dot far up the beach is drawn first (further away)
    const drawDot = () => {
      if (!dt) return;
      const D = Cast.dot(ctx, dt.o);
      const hd = D.hands[1];
      if (dt.pr.book) book(ctx, (D.hands[0][0] + D.hands[1][0]) / 2, (D.hands[0][1] + D.hands[1][1]) / 2);
      if (dt.pr.spade) spade(ctx, hd[0] + dt.o.face * 6, hd[1] + 70, -0.3 * dt.o.face, 0.9);
      if (dt.pr.sign) sign(ctx, dt.pr.sign, D.hands[1][0], D.hands[1][1], dt.pr.signK, dt.o.s * 1.05);
      speaking(ctx, t, 'dot', D, dt.o);
    };
    if (dt && dt.o.y < GY) drawDot();
    // crab with the flag
    if (inn(t, ev.crab[0], S.S.wreck3[0])) {
      const u = seg(t, ev.crab[0], ev.crab[1]);
      const x = lerp(SITE, 640, u), stp = crabClicks.filter((c) => c <= t).length;
      const cb = Cast.crab(ctx, { x, y: GY + 18, s: 0.95, step: stp * 1.7 });
      flag(ctx, cb.claw[0], cb.claw[1] + 8, 411);
    }
    // Ember
    const drawEmber = () => {
      if (em.pr.raft) { G.ellipse(ctx, em.o.x, em.o.y + 12, 90, 16, { fill: '#5DB5A8', lw: 3, seed: 861 }); spade(ctx, em.o.x - 60, em.o.y + 6, Math.PI / 2 - 0.05, 1.4); }
      const E = Cast.ember(ctx, em.o);
      if (em.pr.scrap) G.rrect(ctx, E.top[0] - 12, E.top[1] - 30, 24, 18, 2, { fill: P.white, lw: 2.5, seed: 901 });
      if (em.pr.shell && !em.o.tilt) { G.ellipse(ctx, E.top[0], E.top[1] - 10, 20, 11, { fill: '#F3C9B3', lw: 2.5, seed: 902 }); G.ellipse(ctx, E.top[0], E.top[1] - 16, 13, 6, { fill: P.sand, lw: 2, seed: 903 }); }
      if (em.pr.q && t < em.pr.q + 2) Cast.symbol(ctx, '?', E.top[0] + 26, E.top[1] - 26, ease.outBack(seg(t, em.pr.q, em.pr.q + 0.2)) * 0.7);
      if (em.pr.star) Cast.symbol(ctx, 'star', E.top[0] + 30, E.top[1] - 30, ease.outBack(seg(t, ev.cheer, ev.cheer + 0.2)), 905);
    };
    if (em && em.o.alpha !== 0 && !em.pr.raft) drawEmber();
    // Stick (+ props); under the churning water between the crash and the bucket landing
    if (st && !inn(t, ev.crash3, ev.bucketHead)) {
      const o = st.o, pr = st.pr;
      if (pr.bucket === 'ground') bucket(ctx, o.x + 60, GY + 6, 0.2, 0.95);
      if (pr.bucket === 'ground2') bucket(ctx, 250, GY + 4, 0, 0.95);
      if (pr.plan) { const M = Cast.stick(null, { ...o, measure: true }); plan(ctx, (M.hands[0][0] + M.hands[1][0]) / 2, (M.hands[0][1] + M.hands[1][1]) / 2 - 40, pr.plan); } // behind the head
      const B = Cast.stick(ctx, o);
      const hf = B.hands[1];
      if (pr.bucket === 'hand') bucket(ctx, hf[0], hf[1] + 6, 0.1, 0.9);
      if (pr.spade === 'hand') spade(ctx, hf[0] + o.face * 18, hf[1] + 60, -0.5 * o.face, 0.9);
      if (pr.bucket === 'fall' && t >= ev.crash3 + 0.14) { const u = seg(t, ev.crash3 + 0.14, ev.bucketHead); bucket(ctx, lerp(1290, B.head[0], u), lerp(640, B.head[1] + 26, u) - 90 * Math.sin(Math.PI * u), Math.PI + 6 * u, 1.25); }
      if (pr.bucket === 'head') bucket(ctx, B.head[0], B.head[1] + 26, Math.PI, 1.25); // over the head, rim at the chin
      if (pr.bucket === 'pour') {
        const k = seg(t, 60.4, 61.2);
        bucket(ctx, B.head[0] + 50, B.head[1] - 70, Math.PI - 2.2 * k, 0.95);
        if (inn(t, ev.bucketOff, 61.2)) for (let i = 0; i < 6; i++) G.ellipse(ctx, B.head[0] + 30 + i * 3, B.head[1] - 40 + ((t * 300 + i * 25) % 120), 5, 8, { fill: '#7CC7BA', lw: 2, seed: 920 + i });
      }
      if (pr.drip) for (let i = 0; i < 3; i++) { const yy = ((t - ev.drip) * 160 + i * 40) % 120; G.ellipse(ctx, o.x + (i - 1) * 22, GY - 100 + yy * 0.8, 4, 7, { fill: '#9FD3E0', lw: 2, seed: 930 + i }); }
      if (pr.bang && t >= pr.bang && t < pr.bang + 1.8) Cast.symbol(ctx, '!', B.head[0] + 46 * o.face, B.head[1] - 34, ease.outBack(seg(t, pr.bang, pr.bang + 0.18), 2.5) * 0.8);
      speaking(ctx, t, 'stick', B, o);
    }
    if (dt && dt.o.y >= GY) drawDot();
    // the gull
    if (inn(t, ev.gullFlapsIn, 109.5)) {
      let x, y, flap;
      // halal: the gull stays to the right of the castle, away from every head (it never crosses Stick or Dot)
      if (t < ev.gullLand) { const u = seg(t, ev.gullFlapsIn, ev.gullLand); x = lerp(1000, SITE2 + 10, u); y = lerp(300, GY - 140 - 2, ease.inQuad(u)); flap = u < 0.6 ? 0.5 + 0.5 * Math.sin(t * 30) : 0.9; } // glides in, wings up
      else if (t < ev.gullHopOff) { x = SITE2 + 10; y = GY - 140 * topSquash(t) - 2; flap = 0; }
      else if (t < 108.6) { const u = seg(t, ev.gullHopOff, 108.0); x = lerp(SITE2 + 10, 700, u); y = lerp(GY - 40, GY + 4, u) - 110 * Math.sin(Math.PI * u); flap = t < 108 ? 0.6 : 0; }
      else { const u = seg(t, 108.6, 109.5); x = lerp(700, 1150, u); y = lerp(GY + 4, 250, ease.inQuad(u)); flap = 0.5 + 0.5 * Math.sin(t * 30); }
      Cast.gull(ctx, { x, y, s: 1.1, flap, face: 1 });
      if (inn(t, ev.gullLand, ev.gullLand + 0.6)) for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 0.5; const r = 30 + 160 * (t - ev.gullLand); G.ellipse(ctx, SITE2 + 20 + Math.cos(a) * r, GY - 40 - Math.sin(a) * r * 0.4 + 300 * (t - ev.gullLand) ** 2, 4, 4, { fill: P.sandDark, lw: 1, seed: 940 + i }); } // sand flies right, away from heads
    }
    if (inn(t, ev.towerDrip, ev.towerDrip + 0.5)) G.ellipse(ctx, SITE2 + 24, GY - 140 + 200 * (t - ev.towerDrip) ** 2 * 4, 4, 7, { fill: '#9FD3E0', lw: 2, seed: 950 });
    waterFront(ctx, t);
    if (em && em.pr.raft) drawEmber(); // crossing the foreground
    if (inn(t, ev.crash3, ev.bucketHead)) { // churning water after the crash, the bucket tumbling down onto the spot
      G.shape(ctx, [[-600, SAND + 30], [2600, SAND + 30], [2600, 1600], [-600, 1600]], { fill: '#3FA79A', lw: 4, seed: 871, amp: 2 });
      for (let i = 0; i < 18; i++) { const y = SAND + 60 + i * 30, x = ((i * 233 + t * 600 * (i % 2 ? 1 : -1)) % 2200 + 2200) % 2200 - 200; G.line(ctx, [[x, y], [x + 90, y - 8], [x + 160, y + 4]], { color: '#FFFFFF', lw: 6, seed: 872 + i, step: 20 }); }
      const u = seg(t, ev.crash3 + 0.14, ev.bucketHead);
      bucket(ctx, lerp(1290, 1062, u), lerp(640, 700, u) - 110 * Math.sin(Math.PI * u), Math.PI + 6 * u, 1.25);
    }
    // splashes on the impacts
    splash(ctx, t, ev.crash3, 1100, GY - 200, 700, 962);
    splash(ctx, t, ev.waterStops, SITE2 + 180, GY + 10, 150, 963);
    if (false) {
      const k = 1 - seg(t, ev.crash3 + 0.2, ev.crash3 + 0.7);
      ctx.save(); ctx.globalAlpha *= k;
      G.shape(ctx, [[-400, -200], [2400, -200], [2400, 1600], [-400, 1600]], { fill: '#2F978B', lw: 0, seed: 970 });
      for (let i = 0; i < 16; i++) G.ellipse(ctx, 300 + U.hash(i, 1) * 1500, 200 + U.hash(i, 2) * 800, 80 + U.hash(i, 3) * 120, 50 + U.hash(i, 4) * 60, { fill: '#FFFFFF', lw: 3, seed: 980 + i });
      ctx.restore();
    }
  }

  // a speaker bobs on each word, with small speech ticks beside the head
  function speaking(ctx, t, who, B, o) {
    const k = talk(t, who);
    if (k <= 0) return;
    const f = o.face || 1;
    ctx.save(); ctx.translate(B.head[0] + f * 34 * o.s, B.head[1] - 10 * o.s); ctx.scale(f * o.s * 0.9, o.s * 0.9);
    Cast.symbol(ctx, 'talk', 0, 0, clamp(k), 31);
    ctx.restore();
  }

  // the crash: a solid white-teal splash with radial spray, full frame (screen space)
  function crashFrame(ctx, t) {
    ctx.fillStyle = '#E4F5F1'; ctx.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H * 0.55, R = Math.hypot(W, H);
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2 + U.hash(i, 1) * 0.15, r0 = R * (0.08 + 0.1 * U.hash(i, 2)), r1 = R * (0.35 + 0.3 * U.hash(i, 3));
      G.line(ctx, [[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0], [cx + Math.cos(a) * r1, cy + Math.sin(a) * r1]], { color: i % 3 ? '#2F978B' : '#7CC7BA', lw: 10 + 14 * U.hash(i, 4), seed: 990 + i, step: 30 });
    }
  }

  // ---------- end card ----------
  function endCard(ctx, t) {
    const k = ease.outCubic(seg(t, ev.endCard, ev.endCard + 0.4));
    ctx.fillStyle = P.paper; ctx.globalAlpha = k; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
    const sc = Math.min(W, H) / 1080, cx = W / 2, gy = TALL ? H * 0.62 : H * 0.8;
    G.line(ctx, [[cx - 420 * sc, gy + 4], [cx + 420 * sc, gy + 4]], { color: P.sandDark, lw: 6, seed: 990 });
    const wv = (ph) => [[-8, 70], [36 + 12 * Math.sin(t * 10 + ph), -58]];
    Cast.stick(ctx, { x: cx - 150 * sc, y: gy, s: 1.5 * sc, face: 1, hands: wv(0), scarfWave: Math.sin(t * 4), bob: 3 * Math.abs(Math.sin(t * 5)) });
    Cast.dot(ctx, { x: cx + 150 * sc, y: gy, s: 1.5 * sc, face: -1, hands: wv(1.5) });
    Cast.ember(ctx, { x: cx, y: gy, s: 1.4 * sc, lift: 20 * Math.abs(Math.sin(t * 6)) });
    const ty = TALL ? G.SAFE.y + 260 * sc : G.SAFE.y + 150 * sc;
    G.text(ctx, 'Stick & Dot', cx, ty, { size: Math.round(120 * sc), fam: 'Permanent Marker', weight: 400, color: '#1F7A70', align: 'center', alpha: k });
    G.text(ctx, 'Episode 1: Stick Builds a Sandcastle', cx, ty + 80 * sc, { size: Math.round(54 * sc), fam: 'Patrick Hand', weight: 400, color: '#1F7A70', align: 'center', alpha: seg(t, ev.endCard + 0.3, ev.endCard + 0.8) });
  }

  Studio.film({
    draw(ctx, t) {
      G.bg(ctx, P.paper);
      if (t < ev.endCard) {
        const c = camera(t), sc = BASE * c.z;
        ctx.save();
        ctx.translate(W / 2, H / 2); ctx.scale(sc, sc); ctx.translate(-c.x, -c.y);
        world(ctx, t);
        ctx.restore();
        const cs = TALL ? Math.round(W * 0.062) : Math.round(H * 0.052 * 1.35);
        const yTop = G.SAFE.y + cs * 1.4, yBot = G.SAFE.y + G.SAFE.h - cs * (TALL ? 1.2 : 0.8);
        const clash = (y) => (globalThis.HEAD_DISCS || []).some((d) => d.c[1] + d.r > y - cs * 1.3 && d.c[1] - d.r < y + cs * 0.5);
        let cy = TALL ? yTop : yBot;
        if (clash(cy)) cy = cy === yTop ? yBot : yTop; // never put words across a head
        Subs.draw(ctx, t, CAPS, { style: 'pop', size: cs, y: cy });
        if (inn(t, ev.crash3, ev.crash3 + 0.134)) crashFrame(ctx, t); // 4 frames of solid splash, then the cut
      } else { endCard(ctx, t); globalThis.HEAD_DISCS = []; }
    },
    post: { paper: 0.45, vignette: 0.25, grain: 0.04 },
    fadeOut: 0.8,
  });
})();
