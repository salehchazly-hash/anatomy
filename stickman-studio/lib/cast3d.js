// THE 3D CAST — Stick, Dot and Ember for three.js episodes (bible/characters.md, bible/halal.md).
// Faceless: every head is a plain ink sphere with NOTHING on it. Built only from spheres, cylinders,
// a capsule, a torus, a cone and a box, in toon materials with an ink outline (inverted hull).
// Copy this file into the episode's lib/ (the renderer serves only the episode folder).
//   import * as THREE from './three.module.js'; import { makeCast } from './cast3d.js';
//   const Cast = makeCast(THREE); const stick = Cast.stick(); scene.add(stick.root);
//   stick.pose({ arms: [{ raise, fwd, twist, bend }, …], legs: [{ fwd, spread, bend }, …], lean, bob, nod, tilt, scarf });
// Units are metres, feet at y = 0, each character faces +z. Arms/legs: [0] = left (+x), [1] = right (-x).
// Joints: shoulder (raise = out to the side, fwd = forward, twist = turn of the upper arm), elbow (bend),
// hip (fwd, spread), knee (bend). Elbows only bend forward and knees only backward, 0…150°.
export function makeCast(THREE) {
  const PAL = { ink: '#1B1B1B', paper: '#F4ECDF', orange: '#E8792B', teal: '#2A9D8F', sand: '#EAD2A0', wetSand: '#D7B77D', sea: '#3FA79A', seaFar: '#8CCFC3', foam: '#FFFFFF' };

  // 3-step toon ramp shared by every material
  const ramp = new THREE.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, THREE.RedFormat); // the shadow step lighter, so shade is coloured, not black
  ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
  ramp.needsUpdate = true;
  const mats = new Map();
  const toon = (color, opts = {}) => {
    const k = color + JSON.stringify(opts);
    if (!mats.has(k)) mats.set(k, new THREE.MeshToonMaterial({ color, gradientMap: ramp, ...opts }));
    return mats.get(k);
  };
  // ink outline: the back faces pushed out along their normals (constant width in world units)
  const outlines = new Map();
  const outlineMat = (w) => {
    if (!outlines.has(w)) {
      const m = new THREE.MeshBasicMaterial({ color: PAL.ink, side: THREE.BackSide });
      m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${w.toFixed(4)};`); };
      m.customProgramCacheKey = () => 'outline' + w;
      outlines.set(w, m);
    }
    return outlines.get(w);
  };
  // a toon mesh with its outline; castShadow on the body only
  function part(geo, color, { outline = 0.012, shadow = true, side } = {}) {
    const m = new THREE.Mesh(geo, toon(color, side ? { side } : {}));
    m.castShadow = shadow; m.receiveShadow = true;
    if (outline) { const o = new THREE.Mesh(geo, outlineMat(outline)); o.castShadow = false; m.add(o); }
    return m;
  }
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const MAXBEND = (150 * Math.PI) / 180;

  // a limb segment from its joint (0) down to -len, with a ball at the joint; returns { joint, end }
  function segment(len, r, color) {
    const joint = new THREE.Group();
    joint.add(part(new THREE.SphereGeometry(r * 1.15, 16, 12), color));
    const bone = part(new THREE.CylinderGeometry(r, r, len, 12), color);
    bone.position.y = -len / 2;
    joint.add(bone);
    const end = new THREE.Group();
    end.position.y = -len;
    joint.add(end);
    return { joint, end };
  }

  // a stick body: { hipY, torso, thigh, shin, upper, fore, headR, r, shoulderW, hipW }
  function body(B) {
    const root = new THREE.Group(), hips = new THREE.Group(), spine = new THREE.Group(), chest = new THREE.Group(), head = new THREE.Group();
    root.add(hips); hips.position.y = B.hipY; hips.add(spine);
    const torso = part(new THREE.CylinderGeometry(B.r, B.r, B.torso, 12), PAL.ink);
    torso.position.y = B.torso / 2; spine.add(torso);
    chest.position.y = B.torso; spine.add(chest);
    head.position.y = B.neck + B.headR; chest.add(head);
    const skull = part(new THREE.SphereGeometry(B.headR, 32, 24), PAL.ink, { outline: 0.014 }); // plain sphere: no features, ever
    head.add(skull);
    const arms = [1, -1].map((side) => {
      const sh = segment(B.upper, B.r, PAL.ink), el = segment(B.fore, B.r, PAL.ink);
      sh.joint.position.set(side * B.shoulderW, -0.02, 0);
      sh.joint.rotation.order = 'XZY'; // twist about the arm, then out to the side, then forward
      sh.end.add(el.joint);
      el.end.add(part(new THREE.SphereGeometry(B.r * 1.6, 12, 10), PAL.ink)); // hand
      chest.add(sh.joint);
      return { side, shoulder: sh.joint, elbow: el.joint, hand: el.end };
    });
    const legs = [1, -1].map((side) => {
      const hp = segment(B.thigh, B.r, PAL.ink), kn = segment(B.shin, B.r, PAL.ink);
      hp.joint.position.set(side * B.hipW, 0, 0);
      hp.joint.rotation.order = 'XZY';
      hp.end.add(kn.joint);
      const foot = part(new THREE.SphereGeometry(B.r * 2.0, 20, 14), PAL.ink, { outline: 0 }); // a round shoe cap
      foot.scale.set(1, 0.8, 1.3); foot.position.z = B.r * 1.1; kn.end.add(foot);
      hips.add(hp.joint);
      return { side, hip: hp.joint, knee: kn.joint, foot: kn.end };
    });
    const ch = { root, hips, spine, chest, head, arms, legs, B, headR: B.headR };
    ch.pose = (p = {}) => pose(ch, p);
    // world centre of the head (for symbols beside it and the halal head check)
    ch.headWorld = (v = new THREE.Vector3()) => head.getWorldPosition(v);
    ch.pose({});
    return ch;
  }

  const REST_ARM = { raise: 0.12, fwd: 0, twist: 0, bend: 0.15 };
  const REST_LEG = { fwd: 0, spread: 0.06, bend: 0.03 };
  function pose(ch, p) {
    const B = ch.B;
    ch.arms.forEach((a, i) => {
      const q = { ...REST_ARM, ...((p.arms || [])[i] || {}) };
      a.shoulder.rotation.set(-q.fwd, a.side * q.twist, a.side * q.raise);
      a.elbow.rotation.set(-clamp(q.bend, 0, MAXBEND), 0, 0); // forearm folds forward only
    });
    ch.legs.forEach((l, i) => {
      const q = { ...REST_LEG, ...((p.legs || [])[i] || {}) };
      l.hip.rotation.set(-q.fwd, 0, l.side * q.spread);
      l.knee.rotation.set(clamp(q.bend, 0, MAXBEND), 0, 0); // shin folds backward only
    });
    // standing height follows the knees so bent legs lower the hips instead of floating the feet
    const k = ch.legs.map((l, i) => { const q = { ...REST_LEG, ...((p.legs || [])[i] || {}) }; return B.thigh * Math.cos(q.fwd) + B.shin * Math.cos(clamp(q.bend, 0, MAXBEND) - q.fwd); });
    ch.hips.position.y = Math.max(...k) + B.footY + (p.lift || 0);
    ch.spine.rotation.set(p.lean || 0, 0, p.tilt || 0);
    ch.head.position.y = B.neck + B.headR + (p.bob || 0);
    ch.head.rotation.set(p.nod || 0, p.look || 0, 0);
    if (ch.scarfTail) ch.scarfTail.rotation.x = 0.25 + (p.scarf || 0) * 0.35;
  }

  // ---------- Stick: classic, slightly tall, one tuft, orange scarf ----------
  function stick() {
    const ch = body({ hipY: 1.0, torso: 0.66, neck: 0.05, thigh: 0.48, shin: 0.46, upper: 0.36, fore: 0.34, headR: 0.21, r: 0.035, shoulderW: 0.07, hipW: 0.07, footY: 0.03 });
    const tuft = part(new THREE.ConeGeometry(0.035, 0.16, 10), PAL.ink);
    tuft.position.set(0, ch.headR + 0.05, -0.03); tuft.rotation.set(-0.35, 0, 0.25);
    ch.head.add(tuft);
    const scarf = part(new THREE.TorusGeometry(0.075, 0.035, 10, 24), PAL.orange);
    scarf.rotation.x = Math.PI / 2; scarf.position.y = 0.0;
    ch.chest.add(scarf);
    const tail = new THREE.Group(); tail.position.set(0.04, -0.01, -0.08); ch.chest.add(tail);
    const cloth = part(new THREE.BoxGeometry(0.07, 0.26, 0.02), PAL.orange);
    cloth.position.y = -0.13; tail.add(cloth);
    ch.scarfTail = tail;
    ch.who = 'stick';
    ch.pose({});
    return ch;
  }

  // ---------- Dot: shorter, rounder, teal hoodie with the hood up, satchel ----------
  function dot() {
    const ch = body({ hipY: 0.8, torso: 0.54, neck: 0.04, thigh: 0.37, shin: 0.36, upper: 0.3, fore: 0.28, headR: 0.2, r: 0.035, shoulderW: 0.16, hipW: 0.08, footY: 0.03 });
    const hoodie = part(new THREE.CapsuleGeometry(0.19, 0.32, 8, 20), PAL.teal);
    hoodie.position.y = 0.3; ch.spine.add(hoodie);
    // the hood: a shell open at the front, behind and around the head, never over it
    const hood = part(new THREE.SphereGeometry(ch.headR * 1.22, 28, 20, Math.PI / 2 + 1.25, 2 * Math.PI - 2.5), PAL.teal, { side: THREE.DoubleSide, outline: 0 });
    hood.position.set(0, 0.02, -0.06); ch.head.add(hood);
    const strap = part(new THREE.TorusGeometry(0.24, 0.015, 6, 32), '#8E6444', { outline: 0 });
    strap.position.y = 0.3; strap.rotation.set(0, Math.PI / 2, 0.75); ch.spine.add(strap);
    const bag = part(new THREE.BoxGeometry(0.08, 0.16, 0.2), '#8E6444');
    bag.position.set(-0.22, 0.12, 0); ch.spine.add(bag);
    ch.who = 'dot';
    ch.pose({});
    return ch;
  }

  // ---------- Ember: small orange cube on stubby legs, no face ----------
  function ember() {
    const root = new THREE.Group(), boxG = new THREE.Group();
    root.add(boxG);
    const cube = part(new THREE.BoxGeometry(0.32, 0.3, 0.3), PAL.orange);
    boxG.add(cube);
    const legs = [1, -1].map((s) => {
      const l = part(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 8), PAL.ink);
      l.position.set(s * 0.08, -0.21, 0); boxG.add(l);
      return l;
    });
    const ch = { root, body: boxG, legs, who: 'ember' };
    // lift = hop height, squash > 0 flattens (landing, never below 70 % height), tilt = sideways lean,
    // tuck = legs drawn in (any roll or tumble: seen end-on, two black feet on the orange body would read as eyes)
    ch.pose = ({ lift = 0, squash = 0, tilt = 0, tuck = false } = {}) => {
      squash = Math.min(squash, 1.5);
      legs.forEach((l) => (l.visible = !tuck));
      boxG.position.y = 0.27 + lift - 0.05 * squash;
      boxG.scale.set(1 + 0.15 * squash, 1 - 0.2 * squash, 1 + 0.15 * squash);
      boxG.rotation.z = tilt;
    };
    ch.pose();
    return ch;
  }

  // ---------- props ----------
  // picnic basket: wicker body, lid, and two arched handles near the ends of the lid (one for each carrier).
  // Centred on the body; long axis = x (it rolls about x like a barrel). bottom -0.18, lid top 0.24.
  function basket() {
    const root = new THREE.Group();
    root.add(part(new THREE.BoxGeometry(0.62, 0.36, 0.42), '#C8954F'));
    for (const y of [-0.08, 0.06]) { const band = part(new THREE.BoxGeometry(0.635, 0.035, 0.435), '#A8783A', { outline: 0, shadow: false }); band.position.y = y; root.add(band); }
    const lid = part(new THREE.BoxGeometry(0.66, 0.06, 0.46), '#B07F3E'); lid.position.y = 0.21; root.add(lid);
    const handles = [1, -1].map((s) => {
      const h = part(new THREE.TorusGeometry(0.1, 0.022, 8, 16, Math.PI), '#8E6444');
      h.rotation.y = Math.PI / 2; h.position.set(s * 0.2, 0.24, 0); root.add(h);
      return h;
    });
    return { root, lid, handles, half: 0.18, top: 0.24, radius: 0.22 };
  }

  // a hand-held sign: a card on a pole, the same words readable from both sides. Origin = the hand on the pole.
  function sign(text, { w = 0.8, h = 0.5 } = {}) {
    const root = new THREE.Group();
    const pole = part(new THREE.CylinderGeometry(0.018, 0.018, 0.7, 8), '#8E6444'); pole.position.y = 0.2; root.add(pole);
    const card = part(new THREE.BoxGeometry(w, h, 0.025), PAL.paper); card.position.y = 0.55 + h / 2; root.add(card);
    const c = document.createElement('canvas'); c.width = 512; c.height = Math.round((512 * h) / w);
    const x = c.getContext('2d');
    x.fillStyle = PAL.paper; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = PAL.ink; x.textAlign = 'center'; x.textBaseline = 'middle';
    let size = 96; x.font = `${size}px "Permanent Marker", sans-serif`;
    while (x.measureText(text).width > c.width * 0.88 && size > 30) { size -= 4; x.font = `${size}px "Permanent Marker", sans-serif`; }
    x.lineWidth = size * 0.09; x.strokeStyle = PAL.ink; x.lineJoin = 'round';
    x.strokeText(text, c.width / 2, c.height / 2); x.fillText(text, c.width / 2, c.height / 2); // stroked: bold enough to read on a phone
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    for (const s of [1, -1]) {
      const face = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.96, h * 0.92), new THREE.MeshBasicMaterial({ map: tex }));
      face.position.set(0, card.position.y, s * 0.014); if (s < 0) face.rotation.y = Math.PI; // reads correctly from both sides
      root.add(face);
    }
    return { root, cardY: card.position.y, w, h };
  }

  // butterfly: a thin ink body and two yellow wings that flap (pose({ flap 0..1 })). Faceless.
  function butterfly() {
    const root = new THREE.Group();
    const body = part(new THREE.CapsuleGeometry(0.008, 0.05, 4, 8), PAL.ink, { outline: 0 }); body.rotation.x = Math.PI / 2; root.add(body);
    const wings = [1, -1].map((s) => {
      const g = new THREE.Group(); root.add(g);
      const wmesh = part(new THREE.CircleGeometry(0.045, 16), '#F2B84B', { outline: 0, side: THREE.DoubleSide });
      wmesh.scale.set(1, 0.7, 1); wmesh.rotation.x = -Math.PI / 2; wmesh.position.x = s * 0.045; g.add(wmesh);
      return { g, s };
    });
    const ch = { root, pose: ({ flap = 0 } = {}) => wings.forEach(({ g, s }) => { g.rotation.z = s * (0.15 + 1.1 * flap); }) };
    ch.pose();
    return ch;
  }

  // one leaf (a flattened green ellipsoid) and a toon material for any extra prop
  const leafGeo = new THREE.SphereGeometry(1, 10, 6);
  const leaf = (color = '#5E9E3C') => { const m = part(leafGeo, color, { outline: 0, shadow: false }); m.scale.set(0.07, 0.012, 0.04); return m; };

  return { PAL, ramp, toon, part, outlineMat, stick, dot, ember, basket, sign, butterfly, leaf };
}
