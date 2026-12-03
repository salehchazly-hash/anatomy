// THE FILM — a three.js scene rendered for frame t into an offscreen WebGL canvas, then drawn onto the
// engine's 2D canvas, so captions (Subs.draw pop) and symbols still go on top. A pure function of t:
// every frame rebuilds pose, sea and spray from t and the score; randomness is seeded at build time.
// three.js and the cast (lib/cast3d.js) arrive as ES modules (index.html sets globalThis.THREE3D);
// init() waits for them, so window.READY (and renderAt) only exist once WebGL can draw.
// Faceless (bible/halal.md): heads are plain ink spheres; feelings are poses and a "!" BESIDE the head.
(function () {
  const U = globalThis.U, G = globalThis.G, S = globalThis.SCORE, Studio = globalThis.Studio, Subs = globalThis.Subs;
  const { ev } = S;
  const { clamp, lerp, ease } = U;
  const W = G.W, H = G.H, TALL = H > W * 1.2;
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const smooth = (x) => x * x * (3 - 2 * x);

  let R = null; // the three.js world, built once in init
  let SPEECH = []; // spoken lines with word times (out/voice.json, else the score's estimate)
  let CAPS = [];

  // ---------- speaking: head bob on each word (no mouths) ----------
  const talk = (t, who) => {
    const l = SPEECH.find((x) => x.who === who && t >= x.t && t < x.end + 0.15);
    if (!l) return 0;
    let b = 0;
    for (const w of l.words) if (t >= w.t) b = Math.max(b, Math.exp(-(t - w.t) * 9));
    return 0.3 + b;
  };

  // ---------- the sea's edge (z of the waterline at x, time t) ----------
  const SHORE = -1.0;
  function shore(x, t) {
    const s = t - ev.splash;
    const lap = 0.2 * Math.sin(t * 1.4) + 0.07 * Math.sin(x * 0.6 + t * 1.9) + 0.05 * Math.sin(x * 1.7 - t * 1.1);
    // before the break the sea draws back; at the break it surges up the sand and slides back
    const draw = -0.55 * smooth(seg(t, ev.splash - 1.4, ev.splash));
    const surge = (1.7 * (1 - Math.exp(-s * 7)) * Math.exp(-s * 0.8) * (0.75 + 0.25 * Math.cos((x - 3.5) * 0.3))) - 0.55 * Math.exp(-s * 4);
    return SHORE + lap + (s < 0 ? draw : surge);
  }
  const wetEdge = (x, t) => Math.max(shore(x, t), SHORE + 0.3 + 0.05 * Math.sin(x * 0.9) + (t >= ev.splash ? 0.9 * smooth(seg(t, ev.splash, ev.splash + 0.6)) : 0));

  // ---------- staging ----------
  const FACE = { stick: 0.45, dot: 0.75, ember: 0.5 }; // body yaw toward the camera
  const STICK = [0, 1.4], DOT = TALL ? [-2.0, -0.6] : [-2.7, -0.1], EMBER = TALL ? [-0.45, 2.4] : [-0.95, 2.0], BREAK_X = TALL ? [-0.2, 1.4] : [1.8, 6.5];
  function cameraAt(t) {
    // three-quarter view from the front-right and above; 9:16 is re-staged, not cropped: Dot and Ember stand
    // closer to Stick (STAGE), the camera sits higher and further back with a wider lens
    const c = TALL ? { pos: [4.4, 3.0, 8.4], look: [-0.5, 1.2, -0.6], fov: 43 } : { pos: [4.9, 2.5, 6.6], look: [0.9, 0.85, -0.4], fov: 34 };
    const a = 0.035 * (t / S.DURATION); // a slow drift round the scene: parallax shows it is 3D
    const [x, y, z] = c.pos;
    return { pos: [x * Math.cos(a) - z * Math.sin(a), y, x * Math.sin(a) + z * Math.cos(a)], look: c.look, fov: c.fov };
  }

  function build() {
    const { THREE, makeCast } = globalThis.THREE3D;
    const Cast = makeCast(THREE), P = Cast.PAL;
    const canvas = document.createElement('canvas');
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap; // r0.187 dropped PCFSoft; shadow.radius softens instead
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(P.paper);
    scene.fog = new THREE.Fog(P.paper, 20, 55);
    const camera = new THREE.PerspectiveCamera(32, W / H, 0.1, 200);

    scene.add(new THREE.HemisphereLight(0xffffff, P.sand, 1.5));
    const sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(-5, 9, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 });
    sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4;
    scene.add(sun);

    const sand = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), Cast.toon(P.sand));
    sand.rotation.x = -Math.PI / 2; sand.receiveShadow = true;
    scene.add(sand);

    // a strip of ground/water between two curves z = near(x) and z = far(x), rebuilt every frame from t
    const NX = 240, X0 = -60, X1 = 60;
    function strip(color, y) {
      const g = new THREE.BufferGeometry(), pos = new Float32Array((NX + 1) * 2 * 3), nrm = new Float32Array(pos.length), idx = [];
      for (let i = 0; i < (NX + 1) * 2; i++) nrm[i * 3 + 1] = 1;
      for (let i = 0; i < NX; i++) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; idx.push(a, c, b, b, c, d); } // counter-clockwise seen from above
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); g.setIndex(idx);
      const m = new THREE.Mesh(g, Cast.toon(color)); m.receiveShadow = true; m.frustumCulled = false;
      scene.add(m);
      return (near, far) => {
        for (let i = 0; i <= NX; i++) {
          const x = X0 + ((X1 - X0) * i) / NX;
          pos.set([x, y, near(x)], i * 6); pos.set([x, y, far(x)], i * 6 + 3);
        }
        g.attributes.position.needsUpdate = true;
      };
    }
    const wet = strip(P.wetSand, 0.004), sea = strip(P.sea, 0.012), foam = strip(P.foam, 0.02);

    // the incoming wave: a rolling tube of water with a foam lip, gone the instant it breaks. 90 m long so
    // its ends are always out of shot (or lost in the fog) in every format
    const crest = new THREE.Group();
    const tube = Cast.part(new THREE.CylinderGeometry(0.5, 0.5, 90, 28), P.sea, { outline: 0.02 });
    const lip = Cast.part(new THREE.CylinderGeometry(0.22, 0.22, 89.6, 20), P.foam, { outline: 0.015 });
    tube.rotation.z = lip.rotation.z = Math.PI / 2; // both lie along x
    lip.position.set(0, 0.42, 0.18); // the white lip on top, leaning shoreward
    crest.add(tube, lip);
    crest.position.x = 3; scene.add(crest);

    // the splash: seeded water, no ink outlines. Flattened droplets and streaks (stretched along their flight) in
    // white and light teal, all thrown at the break so the break frame is a clean hit, then falling back
    const rnd = U.mulberry32(303), N = 220;
    const drops = Array.from({ length: N }, (_, i) => ({
      streak: i % 3 === 0, x: lerp(BREAK_X[0], BREAK_X[1], rnd()), z: SHORE - 0.15 - 0.35 * rnd(), y: 0.05 + 0.9 * rnd() * rnd(),
      vx: (rnd() - 0.5) * 1.2, vy: 2.5 + 3.5 * rnd(), vz: 0.3 + 1.4 * rnd(), r: 0.025 + 0.05 * rnd(), life: 0.7 + 0.5 * rnd(),
    }));
    const spray = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), Cast.toon('#FFFFFF'), N);
    const tint = new THREE.Color();
    drops.forEach((d, i) => spray.setColorAt(i, tint.set(rnd() < 0.6 ? P.foam : '#BDE6DE')));
    spray.frustumCulled = false;
    scene.add(spray);

    const stick = Cast.stick(), dot = Cast.dot(), ember = Cast.ember();
    stick.root.position.set(STICK[0], 0, STICK[1]);
    dot.root.position.set(DOT[0], 0, DOT[1]); dot.root.rotation.y = FACE.dot;
    ember.root.position.set(EMBER[0], 0, EMBER[1]); ember.root.rotation.y = FACE.ember;
    scene.add(stick.root, dot.root, ember.root);

    return { THREE, renderer, canvas, scene, camera, wet, sea, foam, crest, drops, spray, stick, dot, ember, m4: new THREE.Matrix4(), q: new THREE.Quaternion(), v: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), p3: new THREE.Vector3(), sc: new THREE.Vector3() };
  }

  // ---------- pose and place everything for time t ----------
  function update(t) {
    const { THREE, stick, dot, ember } = R, s = t - ev.splash;
    // sea
    R.sea((x) => shore(x, t), () => -70);
    R.wet((x) => wetEdge(x, t), (x) => shore(x, t) - 0.01);
    const fw = 0.22 + (s >= 0 ? 0.9 * Math.exp(-s * 1.5) : 0);
    R.foam((x) => shore(x, t) + 0.06, (x) => shore(x, t) - fw);
    // the wave rolls in from far out and breaks on the shore at ev.splash
    const u = seg(t, ev.waveIn - 0.8, ev.splash);
    R.crest.visible = s < 0;
    R.crest.position.z = lerp(-18, SHORE - 0.55, Math.pow(u, 1.3));
    R.crest.position.y = lerp(-0.3, 0.25, Math.sqrt(u)); // rises as it nears the shore
    // spray
    R.drops.forEach((d, i) => {
      const y = d.y + d.vy * s - 4.9 * s * s, k = 1 - s / d.life; // shrinks away as it falls back
      const on = s >= 0 && y > -0.02 && k > 0, r = on ? d.r * Math.sqrt(k) : 0;
      R.v.set(d.vx, d.vy - 9.8 * s, d.vz);
      const sp = R.v.length();
      R.q.setFromUnitVectors(R.up, R.v.normalize()); // long axis along the flight
      // droplets: flattened blobs; streaks: thin, stretched by their speed
      if (d.streak) R.sc.set(r * 0.5, r * (1.5 + 0.6 * sp), r * 0.5); else R.sc.set(r * 1.2, r * 0.6, r * 1.2);
      R.m4.compose(R.p3.set(d.x + d.vx * s, Math.max(y, 0), d.z + d.vz * s), R.q, R.sc);
      R.spray.setMatrixAt(i, R.m4);
    });
    R.spray.instanceMatrix.needsUpdate = true;

    // Stick: waves on "Salaam!" from shoulder and elbow, bobs on his words, startles at the break
    const b = talk(t, 'stick'), w = smooth(seg(t, 0.65, 0.95)) * (1 - smooth(seg(t, 2.6, 2.95)));
    const k = s >= 0 ? ease.outCubic(seg(s, 0, 0.22)) : 0, settle = s >= 0 ? smooth(seg(s, 1.0, 1.8)) : 0, startle = k * (1 - settle * 0.6);
    const sw = Math.sin((t - 0.65) * 9);
    stick.root.rotation.y = FACE.stick + 0.55 * k; // turns toward the splash
    stick.pose({
      arms: [
        { raise: lerp(lerp(0.15, 1.45 + 0.08 * sw, w), 0.9, startle), fwd: 0.2 * w + 0.4 * startle, twist: 1.55 * Math.max(w, startle), bend: lerp(lerp(0.2, 1.35 + 0.45 * sw, w), 1.6, startle) }, // the waving arm (his left, toward the sea: never across Dot)
        { raise: lerp(0.15 + 0.04 * Math.sin(t * 2), 0.9, startle), fwd: 0.4 * startle, twist: 1.2 * startle, bend: lerp(0.2, 1.6, startle) },
      ],
      legs: [{ spread: 0.07, bend: 0.04 + 0.25 * startle, fwd: 0.12 * startle }, { spread: 0.07, bend: 0.04 + 0.25 * startle, fwd: 0.12 * startle }],
      lean: 0.06 * b - 0.12 * startle,
      bob: 0.035 * b + 0.004 * Math.sin(t * 2.2),
      nod: 0.14 * b,
      look: 0.4 * k,
      lift: s >= 0 && s < 0.36 ? 0.1 * Math.sin((Math.PI * s) / 0.36) : 0,
      scarf: Math.sin(t * 3.1) * 0.5 + 0.8 * startle,
    });
    // Dot: still, arms folded, a slow breath; turns his head to the splash a beat late
    dot.pose({
      arms: [{ raise: 0.3, fwd: 0.55, twist: -1.25, bend: 2.0 }, { raise: 0.3, fwd: 0.45, twist: -1.25, bend: 2.1 }],
      bob: 0.008 * Math.sin(t * 1.7), look: 0.6 * smooth(seg(s, 0.3, 0.8)),
    });
    // Ember: copies Stick's excitement with two hops on "Salaam!", then a startled hop at the break
    const hop = (t0, len, hgt) => (t >= t0 && t < t0 + len ? hgt * Math.sin((Math.PI * (t - t0)) / len) : 0);
    const land = (t0, len) => (t >= t0 + len && t < t0 + len + 0.15 ? 1 - (t - t0 - len) / 0.15 : 0);
    ember.pose({ lift: hop(1.05, 0.35, 0.25) + hop(1.6, 0.35, 0.25) + hop(ev.splash, 0.4, 0.35), squash: Math.max(land(1.05, 0.35), land(1.6, 0.35), land(ev.splash, 0.4)), tilt: 0.2 * k * (1 - settle) });

    const c = cameraAt(t);
    R.camera.fov = c.fov; R.camera.aspect = W / H;
    R.camera.position.set(...c.pos); R.camera.lookAt(...c.look);
    R.camera.updateProjectionMatrix();
    R.scene.updateMatrixWorld(true);
  }

  // a head's screen disc (stage px): centre and radius, for the "!" and the halal head check
  function headDisc(ch) {
    const { THREE, camera } = R;
    const c = ch.headWorld(new THREE.Vector3()), right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const e = c.clone().addScaledVector(right, ch.headR).project(camera), p = c.clone().project(camera);
    const sx = (v) => ((v.x + 1) / 2) * W, sy = (v) => ((1 - v.y) / 2) * H;
    return { c: [sx(p), sy(p)], r: Math.hypot(sx(e) - sx(p), sy(e) - sy(p)) };
  }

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
      // compile every shader (spray included) before the first real frame, so no frame comes out blank
      renderGL(ev.splash + 0.2, ctx.canvas.width, ctx.canvas.height);
      R.renderer.compile(R.scene, R.camera);
    },
    draw(ctx, t) {
      renderGL(t, ctx.canvas.width, ctx.canvas.height);
      ctx.drawImage(R.canvas, 0, 0, W, H);
      const heads = [{ who: 'stick', ...headDisc(R.stick) }, { who: 'dot', ...headDisc(R.dot) }];
      globalThis.HEAD_DISCS = heads.map((h) => ({ who: h.who, c: h.c, r: 0.8 * h.r })); // inside the ink outline
      // "!" beside Stick's head (above and to the right, clear of his hands and of Dot), never on it
      const s = t - ev.splash;
      if (s >= 0.05 && s < 1.4) {
        const h = heads[0], pop = ease.outBack(seg(s, 0.05, 0.25));
        G.text(ctx, '!', h.c[0] + 1.7 * h.r, h.c[1] - 2.0 * h.r, { size: Math.round(3.2 * h.r * pop), fam: 'Permanent Marker', weight: 400, color: '#1B1B1B', align: 'center', baseline: 'middle' });
      }
      const cs = TALL ? Math.round(W * 0.062) : Math.round(H * 0.052 * 1.35);
      const yTop = G.SAFE.y + cs * 1.4, yBot = G.SAFE.y + G.SAFE.h - cs * (TALL ? 1.2 : 0.8);
      const clash = (y) => heads.some((d) => d.c[1] + d.r > y - cs * 1.3 && d.c[1] - d.r < y + cs * 0.5);
      let cy = TALL ? yTop : yBot;
      if (clash(cy)) cy = cy === yTop ? yBot : yTop; // never put words across a head
      Subs.draw(ctx, t, CAPS, { style: 'pop', size: cs, y: cy });
    },
    post: { vignette: 0.12 },
    fadeOut: 0, // end on a clean hold, no fade to black
  });
})();
