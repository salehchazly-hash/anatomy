// Chapter 3 - The Engine and the Captain (scenes 10-12). One entry per shot in script.txt; u = seconds into the shot, k = 0..1.
import { play, V, D, M, box, cast, pose, P, mix, staff, cam2, go, gaze, face, curl, seg01, ease, ease2, lerp, clamp01, reachArm, makeStalk, makeTray, hide, gripPos, rng, THREE } from '../lev.js';
import { buildShore, buildEngine, buildMid, buildTop } from '../sets.js';

const leaf = f => { const s = makeStalk(true, 0.3); s.position.set(0.06, -0.02, 0.24); s.rotation.z = 0.75; f.coil.add(s); return s; };
// the swarm, T seconds after it breaks out of the dunes (same as chapter 1)
const R = rng(77), BUG = Array.from({ length: 160 }, () => ({ x: -42 + R() * 74, z: -44 - R() * 14, v: 5.5 + R() * 3, d: R() * 2.2, w: R() * 6.3 }));
function swarm(S, T, n = 140, t = T) { for (let i = 0; i < n; i++) { const b = BUG[i], a = Math.max(0, T - b.d), stop = -0.8 - (i % 6) * 0.7, z = Math.min(stop, b.z + b.v * a), run = z < stop ? 1 : 0.25, x = b.x + (z - b.z) * 0.45 + Math.sin(t * 2 + b.w) * 0.4; S.bugs.userData.place(i, x, S.ground(x, z) - 0.6 * (1 - clamp01(a * 2.5)), z, 0.42 + Math.sin(t * 3 + b.w) * 0.25, (z * 5 + t * 7 * (1 - run) + b.w), 0.85 + (i % 5) * 0.08); } S.bugs.userData.done(T > 0 ? n : 0); }
const SHIPV = 2, UP = V(0, 1, 0);

// ---------- helpers ----------
const put = (f, p, ry) => { f.root.position.copy(p); f.root.rotation.set(0, ry, 0); };
// pose, then turn the head to a point (posed twice so the look never depends on the frame before)
const look = (f, base, p, extra = {}) => { pose(f, base); const q = mix(base, gaze(f, p), extra); pose(f, q); return q; };
// move a hand from where the pose left it to p as k goes 0..1
const reach = (f, sd, p, k) => { if (k > 0) reachArm(f, sd, gripPos(f, sd).lerp(p, clamp01(k))); };
// straight-arm point at a far thing
const point = (f, sd, p, k) => { const s = f.limbs[sd].sho.getWorldPosition(new THREE.Vector3()); reach(f, sd, s.clone().add(p.clone().sub(s).normalize().multiplyScalar(0.8 * f.S)), k); curl(f, sd, [1, 0, 1]); };
const poleAt = (f, base, dir) => { f.pole.position.copy(base); f.pole.quaternion.setFromUnitVectors(UP, dir.clone().normalize()); };
const hold = (X, f, sd, tilt = 0.15) => { X.st.visible = true; X.st.position.copy(gripPos(f, sd)).add(V(0, -0.1, 0)); X.st.rotation.set(0, 0, tilt); };
function limp(f, a, b, k, t) { const pz = go(f, a, b, k, { t }), ph = Math.hypot(b.x - a.x, b.z - a.z) * clamp01(k) / (1.35 * f.S) * 6.2832, on = k > 0 && k < 1 ? Math.max(0, Math.sin(ph)) : 0; const q = mix(pz, { sideLean: -0.14 * on, bob: (pz.bob || 0) - 0.05 * on, lean: 0.14 }); pose(f, q); return q; }
// walk a to b between t0 and t1, then turn to face fp
function walkTo(f, a, b, u, t0, t1, fp, t, lim) { const k = seg01(u, t0, t1), pz = lim ? limp(f, a, b, k, t) : go(f, a, b, k, { t }); if (k >= 1 && fp) { const r0 = f.root.rotation.y; let d = Math.atan2(fp.x - b.x, fp.z - b.z) - r0; d = Math.atan2(Math.sin(d), Math.cos(d)); f.root.rotation.y = r0 + d * ease(seg01(u, t1, t1 + 0.6)); } return pz; }
// slide a door slab aside: returns the slab; a black panel stands in the opening
// the poles are near-black iron: lift them so they read in the dark decks
const STEEL = M('#9db0b2', { metalness: 0.6, roughness: 0.35, emissive: '#35595c', emissiveIntensity: 0.5 });
const bright = (...fs) => fs.forEach(f => { f.pole.traverse(m => { if (m.isMesh) m.material = STEEL; }); f.pole.scale.set(1.4, 1, 1.4); });
const doorway = (S, x, z, w, h, dx) => { const d = S.sc.children.find(c => c.isMesh && c.geometry.type === 'BoxGeometry' && Math.abs(c.position.x - x) < 0.02 && Math.abs(c.position.z - z) < 0.02); S.sc.add(box(0.02, h, w, new THREE.MeshBasicMaterial({ color: '#020405' }), x + dx, h / 2, z)); return d; };

// ---------- scene 10: the engine deck ----------
const ZP = V(0.6, 0, 3.0), SP = V(2.3, 0, 2.8), ZH = V(0.6, 1.46, 3.0), SHd = V(2.3, 1.49, 2.8), MEET = V(1.45, 1.1, 2.95), HATCH = V(-6.5, 6.9, -0.6);
const KP = [V(-0.9, 0, 2.0), V(-1.1, 0, 3.9), V(-0.4, 0, 0.8), V(3.7, 0, 0.9), V(3.5, 0, 4.3)];
const SH = { armL: { sx: -0.55, sz: 0.1, ex: -1.25 } }; // Safiya holding the stalk at her chest
const eng = S => { const z = cast('zayd'), s = cast('safiya'), ks = [1, 0.97, 1.03, 1, 0.98].map(sc => cast('x', { s: sc, wide: 1.12 })); S.add(z, s, ...ks); const lf = leaf(z), st = makeStalk(true, 0.3); st.visible = false; S.sc.add(st); return { z, s, ks, lf, st }; };
const base10 = (S, X, t, o = {}) => { S.spin(t * 1.4); S.lamps.userData.set(o.lamps ?? 4, t); S.grate.rotation.x = o.grate ?? -1.4; X.lf.visible = o.has === 'z'; X.st.visible = false; };
// the room as it stands through the talk: keepers in a ring, Zayd and Safiya face to face
function room(S, X, t, o = {}) { base10(S, X, t, o); const kp = o.kp || KP;
  X.ks.forEach((f, i) => { put(f, kp[i], 0); face(f, ZP); look(f, P.stand(t, i), o.kl || V(1.4, 1.4, 2.9), { eye: P.hard }); });
  put(X.z, ZP, 0); face(X.z, SP); put(X.s, SP, 0); face(X.s, ZP); }

// ---------- scene 11: the corridor ----------
const cor = S => { const z = cast('zayd'), h = cast('harith'), es = [1.04, 1.07, 1.02].map(s => cast('enforcer', { s })); h.bandage.visible = true; S.add(z, h, ...es); leaf(z); bright(h, ...es); const fl = new THREE.PointLight('#7fbcc2', 5, 11, 1.4); fl.position.set(0, 2.6, -1.5); S.sc.add(fl); const pane = S.sc.children.find(c => c.isMesh && c.material.type === 'MeshBasicMaterial' && Math.abs(c.position.z + 14.88) < 0.01); if (pane) pane.material.color.setRGB(1.5, 0.95, 0.42); return { z, h, es, door: S.sideDoor && doorway(S, 1.48, -2, 1.1, 2.3, 0.09) }; };
const STOP = V(0, 0, -1.55), E1 = V(1.12, 0, -2.5), E2 = V(-0.85, 0, -0.3), E3 = V(0.25, 0, 0.6), HB = V(1.2, 0, -1.2), ZC = V(0, 1.45, -1.55);
// the pole-holder at the side door: dn 0 = pole upright, 1 = down across the corridor at chest height
function barrier(e1, dn, t) { const base = V(1.0, 0, -2.15).lerp(V(1.15, 1.02, -1.97), dn), dir = V(0, 1, 0).lerp(V(-1, 0, 0.03), dn).normalize(); poleAt(e1, base, dir); reachArm(e1, 'R', base.clone().addScaledVector(dir, lerp(1.0, 0.12, dn))); reachArm(e1, 'L', base.clone().addScaledVector(dir, lerp(1.3, 0.55, dn))); curl(e1, 'R', 0.9); curl(e1, 'L', 0.9); }

// ---------- scene 12: the Captain's room ----------
const CP = V(-0.15, 0, -1.85), ZT = V(0.3, 0, -0.15), HD = V(5.4, 0, 2.9), JAR = V(0.55, 0, -1.1), VIAL = V(-0.05, 0, -0.9), BOOK = V(-0.7, 0, -1.1), ZH2 = V(0.3, 1.46, -0.2), CH2 = V(-0.15, 1.8, -1.85), LAMP = V(-6.2, 2.5, -0.87);
const top = S => { const z = cast('zayd'), c = cast('captain'), h = cast('harith'); h.bandage.visible = true; S.add(z, c, h); bright(h); const lf = leaf(z), st = makeStalk(true, 0.3); st.visible = false; S.sc.add(st, S.jar);
  const gj = makeStalk(true, 0.36); gj.position.set(0.02, 0.012, 0.03); gj.rotation.z = -0.12; S.jar.add(gj);
  const flap = new THREE.Group(); flap.position.set(0, 0.04, 0.23); flap.add(box(0.9, 0.014, 0.46, M('#7a5234', { metalness: 0, roughness: 0.6 }), 0, 0.007, -0.23)); S.book.add(flap); S.book.visible = true; S.book.position.set(BOOK.x, S.TY, BOOK.z); S.vial.scale.setScalar(1.9);
  return { z, c, h, lf, st, gj, flap }; };
// the room as it stands. n: 0 before the jar, 1 jar and stalk on the table, 2 book open, 3 vial on the table
function cabin(S, X, t, n, lamps = 2) { S.lamps.userData.set(lamps, t); S.slide(0); S.jar.position.set(n ? JAR.x : 0.7, n ? S.TY : S.TY - 0.37, n ? JAR.z : -1.25); X.gj.visible = n > 0; X.lf.visible = n < 1; X.st.visible = false; X.flap.rotation.x = n > 1 ? 3.05 : 0;
  S.vial.visible = n > 2; S.vial.position.set(VIAL.x, S.TY, VIAL.z); put(X.c, CP, 0); put(X.z, ZT, Math.PI); put(X.h, HD, -Math.PI / 2); look(X.h, P.stand(t), ZH2, { eye: P.dull }); staff(X.h); }

play({
  // ---------- scene 10: Safiya ----------
  '10a': { set: () => buildEngine(), init: eng, update(S, u, k, X, t) { const z = X.z, c = ease(seg01(u, 1.3, 3.5)), cy = Math.sin(u * 5.5) * (1 - c), G = V(-3, 0, 3.15); // up through the floor grating into heat and noise
    base10(S, X, t, { has: 'z', grate: -1.4 * ease(seg01(u, 0.3, 1.3)) }); hide(X.s);
    [V(-1, 0, -3.2), V(-4.6, 0, -2.4), V(2, 0, -4.2), V(5.5, 0, -2), V(4, 0, 0.3)].forEach((p, i) => { const f = X.ks[i], tk = ease(seg01(u, 2.2 + i * 0.3, 3.2 + i * 0.3)); let a = Math.atan2(G.x - p.x, G.z - p.z); if (a < 0) a += Math.PI * 2; put(f, p, lerp(Math.PI, a, tk)); const b = P.stand(t, i); pose(f, b); const g = gaze(f, V(-3, 1.3, 3.15)); pose(f, mix(b, { headYaw: g.headYaw * tk, headPitch: g.headPitch * tk, eye: P.hard })); });
    if (u < 3.7) { put(z, V(G.x, lerp(-1.95, 0, c), G.z), 1.2); const ar = lerp(-2.5, -0.3, c * c); pose(z, { lean: 0.15, armL: { sx: ar + 0.3 * cy, sz: 0.2, ex: -0.5 }, armR: { sx: ar - 0.3 * cy, sz: 0.2, ex: -0.5 }, legL: { hx: -0.6 * (1 - c) - 0.4 * cy, kx: 0.9 * (1 - c) + 0.4 * cy }, legR: { hx: -0.6 * (1 - c) + 0.4 * cy, kx: 0.9 * (1 - c) - 0.4 * cy }, headPitch: -0.3 * (1 - c), headYaw: Math.sin(u * 1.4) * 0.5 * c, eye: P.wide }); }
    else { const pz = go(z, G, V(-1.6, 0, 3.7), seg01(u, 3.7, D + 0.2), { t }); pose(z, mix(pz, { headYaw: Math.sin(u * 1.4) * 0.5, eye: P.wide })); }
    cam2(S.cam, k, V(0.6, 0.5, 6.9), V(-0.6, 1.25, 6.3), V(-3, 0.4, 3), V(-2.4, 1.1, 3.3)); } },
  '10b': { set: () => buildEngine(), init: eng, update(S, u, k, X, t) { const { z, s } = X; base10(S, X, t, { has: 'z' }); // keepers close around him; Safiya walks through them
    const pz = go(z, V(-1.6, 0, 3.7), ZP, seg01(u, -0.3, 1.7), { t }), sk = seg01(u, 1.6, 5.4); pose(z, mix(pz, { headYaw: Math.sin(u * 2.2) * 0.7 * (1 - sk), eye: P.wide }));
    X.ks.forEach((f, i) => { const far = KP[i].clone().add(KP[i].clone().sub(ZP).normalize().multiplyScalar(5)), w = go(f, far, KP[i], seg01(u, 0.1 + i * 0.15, 2.6 + i * 0.15), { t, ph: i }); pose(f, mix(w, gaze(f, ZH), { eye: P.hard })); });
    const ps = go(s, V(8, 0, 2.2), SP, sk, { t }); pose(s, mix(ps, gaze(s, ZH), { eye: P.hard }));
    cam2(S.cam, k, V(-2.6, 3.3, 8.6), V(-1.2, 2.5, 7.6), V(1, 0.9, 2.6), V(1.5, 1.1, 2.8)); } },
  '10c': { set: () => buildEngine(), init: eng, update(S, u, k, X, t) { const { z, s } = X; room(S, X, t); // he holds out the stalk; she takes it, turns it over, smells it
    const out = ease2(seg01(u, 0.5, 1.6)), take = u > 2.9, back = ease(seg01(u, 3.1, 4.3)), sr = ease2(seg01(u, 1.9, 2.9)), turn = seg01(u, 3.2, 4.6), sm = ease2(seg01(u, 4.6, 5.6));
    look(z, mix(P.stand(t), { lean: 0.12 * out * (1 - back) }), take ? SHd : MEET, { eye: { open: 1.05 } }); const pc = z.spine.localToWorld(V(0.08, 0.38, 0.26)); reach(z, 'R', pc.lerp(V(1.3, 1.1, 3.0), out), ease(seg01(u, 0, 0.5)) * (1 - back)); curl(z, 'R', take ? 0.2 : 0.9);
    const p3 = V(1.95, 1.26, 2.97), tg = take ? V(1.5, 1.1, 2.98).lerp(V(1.95, 1.15, 3.0), ease(seg01(u, 3.0, 3.8))).lerp(p3, sm) : V(1.5, 1.1, 2.98);
    look(s, mix(P.stand(t), { lean: 0.1 * sr * (1 - sm) }), tg, { eye: sm > 0.5 ? { open: 0.45, lid: 0.45 } : P.hard }); reach(s, 'L', tg, sr); curl(s, 'L', take ? 0.9 : 0.3);
    X.lf.visible = u < 0.5; if (u >= 0.5 && !take) hold(X, z, 'R', -0.3); if (take) { hold(X, s, 'L'); X.st.rotation.set(0, turn * 4, 0.15 + Math.sin(turn * Math.PI) * 1.2); }
    cam2(S.cam, k, V(1.7, 1.3, 5.2), V(2.0, 1.4, 4.7), V(1.45, 1.15, 2.95), V(1.95, 1.3, 2.9), 30); } },
  '10d': { set: () => buildEngine(), init: eng, update(S, u, k, X, t) { const { z, s } = X, tr = ease(seg01(u, 0.8, 2.4)), LV = V(5, 1.7, 1.9); room(S, X, t, { kl: tr > 0.5 ? LV : undefined, kp: [KP[0], KP[1], KP[2], V(3.2, 0, -1.2), V(1.2, 0, 5.2)] }); // behind her, the lever, chained and rusted. She looks at it
    s.root.rotation.y += 1.9 * tr; const b = mix(P.stand(t), SH); pose(s, b); const g = gaze(s, LV); pose(s, mix(b, { headYaw: g.headYaw * tr, headPitch: g.headPitch * tr, eye: tr > 0.5 ? P.sad : P.hard })); hold(X, s, 'L');
    look(z, P.stand(t), SHd, { eye: { open: 1.05 } });
    cam2(S.cam, k, V(6.6, 0.6, 3.2), V(7.0, 1.0, 2.6), V(4.4, 0.9, 2.2), V(3.8, 1.2, 2.3)); } },
  '10e': { set: () => buildEngine(), init: eng, update(S, u, k, X, t) { const { z, s } = X, dn = ease(seg01(u, 0.4, 2.0)); room(S, X, t); // she looks at the floor, at what lies below it
    X.ks.forEach((f, i) => { const d = ease(seg01(u, 1.5 + i * 0.4, 3 + i * 0.4)); pose(f, mix(P.stand(t, i), { headPitch: 0.55 * d, eye: { open: 0.8, lid: 0.3 * d } })); });
    s.root.rotation.y = -0.5; pose(s, mix(P.stand(t), SH, { lean: 0.12 * dn, headPitch: 0.62 * dn, headYaw: Math.sin(u * 0.7) * 0.12, eye: { open: lerp(0.85, 0.7, dn), lid: 0.3 * dn, slope: 0.6 } })); hold(X, s, 'L');
    pose(z, mix(P.stand(t), { headPitch: 0.45 * ease(seg01(u, 2.6, 4.2)), headYaw: -0.3, eye: { open: 1 } }));
    cam2(S.cam, k, V(2.0, 3.8, 5.6), V(1.7, 2.3, 6.3), V(2.2, 0.3, 2.8), V(2.0, 0.7, 2.8)); } },
  '10f': { set: () => buildEngine(), init: eng, update(S, u, k, X, t) { const { z, s } = X, q = ease(seg01(u, 0.8, 1.8)); room(S, X, t); // she asks him something
    look(z, P.stand(t), SHd); look(s, mix(P.stand(t), SH, { lean: 0.22 * q }), ZH, { headRoll: 0.18 * ease(seg01(u, 2.0, 3.0)), eye: { open: lerp(0.8, 1.12, q), lid: 0.08, slope: -0.3 } });
    reach(s, 'L', V(1.6, 1.22, 2.95), q); curl(s, 'L', 0.9); hold(X, s, 'L', 0.15 + 0.4 * q);
    cam2(S.cam, k, V(-0.5, 1.6, 3.9), V(-0.1, 1.55, 3.6), V(2.2, 1.38, 2.85), V(2.2, 1.4, 2.85), 32); } },
  '10g': { set: () => buildEngine(), init: eng, update(S, u, k, X, t) { const { z, s } = X; room(S, X, t); // close on Zayd. He hesitates
    look(s, mix(P.stand(t), SH), ZH, { eye: P.hard }); hold(X, s, 'L');
    const dn = ease(seg01(u, 0.8, 2.0)) - ease(seg01(u, 4.3, 5.3)), sh = ease(seg01(u, 2.6, 3.0)) - ease(seg01(u, 3.7, 4.1)), b = mix(P.stand(t), { bob: Math.sin(t * 3.1) * 0.008 }); pose(z, b); const g = gaze(z, SHd);
    pose(z, mix(b, { headYaw: g.headYaw - 0.5 * dn, headPitch: g.headPitch + 0.3 * dn, eye: { open: lerp(1.05, 0.7, dn) * (1 - 0.92 * sh), lid: 0.3 * dn } })); reach(z, 'R', z.spine.localToWorld(V(0.08, 0.38, 0.26)), dn); curl(z, 'R', 0.6);
    cam2(S.cam, k, ZH.clone().add(V(1.5, 0.02, 1.0)), ZH.clone().add(V(1.15, 0, 0.7)), ZH, ZH, 30); } },
  '10h': { set: () => buildShore({ bugs: 160 }), update(S, u, k, X, t) { S.shipX(-128 + u * SHIPV); S.shiver(1 - seg01(u, 0.2, 1.4), t); swarm(S, u + 2.2); S.st.grade.uniforms.memory.value = 0.6; // what he saw: the swarm lifting off the dunes
    cam2(S.cam, k, V(5, 1.4, -22), V(8, 2.0, -10), V(-4, 2.2, -44), V(-1, 1.2, -26), 40); } },
  '10i': { set: () => buildEngine(), init: eng, update(S, u, k, X, t) { const { z, s } = X; room(S, X, t, { kp: [V(-1.3, 0, 1.2), V(-0.9, 0, 4.9), KP[2], KP[3], KP[4]] }); // one hand: a nest, empty. Slowly the other: a swarm, alive
    look(s, mix(P.stand(t), SH), ZH, { eye: P.hard }); hold(X, s, 'L');
    const a1 = ease2(seg01(u, 0.7, 1.9)), flip = ease(seg01(u, 2.5, 3.3)), a2 = ease2(seg01(u, 4.0, 6.2)), LT = V(1.15, 1.08, 2.72), RT = V(1.15 + 0.08 * Math.sin(t * 2.2) * a2, 1.2 + 0.03 * Math.sin(t * 3), 3.28);
    look(z, mix(P.stand(t), { lean: 0.1 }), LT.clone().lerp(RT, ease(seg01(u, 3.6, 4.4))).lerp(SHd, ease(seg01(u, 6.8, 7.5))), { eye: P.sad });
    reach(z, 'L', LT, a1); curl(z, 'L', 0.15); z.limbs.L.hand.rotation.y = flip * 2.8; reach(z, 'R', RT, a2); curl(z, 'R', [0, 1, 2].map(i => a2 * (0.5 + 0.45 * Math.sin(t * 11 + i * 2.1))));
    cam2(S.cam, k, V(3.3, 1.55, 2.1), V(3.05, 1.5, 2.3), V(0.7, 1.2, 3.0), V(0.7, 1.2, 3.0), 32); } },
  '10j': { set: () => buildEngine(), init: eng, update(S, u, k, X, t) { const { z, s } = X; room(S, X, t); // her eyes close. She gives the stalk back
    const sh = ease(seg01(u, 0.7, 1.7)) - ease(seg01(u, 3.2, 3.9)), give = ease2(seg01(u, 3.9, 5.1)), got = u > 5.4, wd = ease(seg01(u, 5.6, 6.8)), zr = ease2(seg01(u, 4.6, 5.4)), zb = ease(seg01(u, 6.0, 7.4));
    const b = mix(P.stand(t), SH, { lean: 0.08 * give * (1 - wd) }); pose(s, b); const g = gaze(s, ZH); pose(s, mix(b, { headYaw: g.headYaw, headPitch: g.headPitch + 0.28 * sh, eye: { open: lerp(0.85, 0.06, sh), lid: 0.2, slope: 0.6 * (1 - sh) } })); reach(s, 'L', MEET.clone().add(V(0.08, 0, 0)), give * (1 - wd)); curl(s, 'L', got ? 0.3 : 0.9);
    look(z, P.stand(t), got ? MEET : SHd, { eye: P.sad }); const pc = z.spine.localToWorld(V(0.08, 0.38, 0.26)); reach(z, 'R', V(1.36, 1.1, 2.98).lerp(pc, zb), zr); curl(z, 'R', 0.9);
    if (!got) hold(X, s, 'L', 0.15 + 0.3 * give); else if (zb < 0.97) hold(X, z, 'R', -0.3); X.lf.visible = zb >= 0.97;
    cam2(S.cam, k, V(1.2, 1.5, 4.7), V(1.5, 1.3, 4.9), V(2.3, 1.47, 2.8), V(1.6, 1.15, 2.95), 30); } },
  '10k': { track: false, set: () => buildEngine(), init: eng, update(S, u, k, X, t) { const { z, s } = X; // she points up, at the hatch in the ceiling. On the wall, three lamps
    room(S, X, t, { has: 'z', lamps: lerp(4, 3, seg01(u, 3.6, 6.2)), kp: [V(-0.6, 0, 0.8), V(-1.3, 0, 4.6), V(0.9, 0, 1.0), V(3.9, 0, 0.9), V(1.7, 0, 0.5)] });
    const pt = ease2(seg01(u, 0.5, 1.5)) - ease(seg01(u, 3.6, 4.6)); look(s, P.stand(t), u < 2.6 && u > 0.6 ? HATCH : ZH, { eye: P.hard }); point(s, 'L', HATCH, pt);
    if (u < 3.4) look(z, P.stand(t), SHd.clone().lerp(HATCH, ease(seg01(u, 1.2, 2.2))), { eye: P.wide }); else go(z, ZP, V(-6.1, 0, -0.3), seg01(u, 3.4, D + 1.6), { run: true, t });
    cam2(S.cam, k, V(5, 1.1, 7.5), V(4.4, 1.5, 2.5), V(-5, 2.9, -0.8), V(3.6, 3.0, -5.2)); } },

  // ---------- scene 11: going up ----------
  '11a': { set: () => buildMid('stair'), init(S) { const z = cast('zayd'); leaf(z); const cs = [0.92, 0.88, 0.95, 0.9].map(s => { const f = cast('x', { s }), tr = makeTray(); tr.position.set(0, 0.36, 0.34); f.spine.add(tr); return f; }); S.add(z, ...cs); return { z, cs }; },
    update(S, u, k, X, t) { S.lamps.userData.set(3, t); const z = X.z; go(z, V(0.1, 0, 4.6), V(-0.1, 0, -7.2), k, { run: true, ground: (x, zz) => S.stepY(zz), pose: { lean: 0.45 } }); const zp = z.root.position; // carriers press themselves to the walls; Zayd climbing fast
      X.cs.forEach((f, i) => { const sd = [-1, 1, -1, -1][i], cz = [1.6, -1.0, -3.6, -6.4][i], pr = ease(seg01(zp.z - cz, 5.5, 2.0)); put(f, V(sd * lerp(0.7, 1.85, pr), S.stepY(cz), cz), lerp(0, -sd * Math.PI / 2, pr));
        look(f, mix(P.stand(t, i), { lean: -0.08 * pr }), zp.clone().add(V(0, 1.4, 0)), { eye: pr > 0.3 ? P.wide : { open: 1 } }); for (const [sdn, x] of [['L', 0.19], ['R', -0.19]]) { reachArm(f, sdn, f.spine.localToWorld(V(x, 0.38, 0.32))); curl(f, sdn, 0.8); } });
      cam2(S.cam, k, V(1.3, 3.5, -4.6), V(1.0, 5.0, -9.6), V(0, 1, 3), V(0, 4.4, -7)); S.cam.lookAt(zp.clone().add(V(0, 1.0, 0)).lerp(V(0, 2.4, -1), 0.25)); } },
  '11b': { set: () => buildMid('corridor'), init: cor, update(S, u, k, X, t) { const { z, h, es } = X, [e1, e2, e3] = es; S.lamps.userData.set(3, t); X.door.position.z = -3.15; // a hooked pole across his chest from a side door. Four enforcers; the last, limping, is Harith
    const pz = go(z, V(0.2, 0, 3.2), STOP, seg01(u, -0.3, 1.3), { run: true, t });
    if (u >= 1.3) { z.root.rotation.y = Math.PI + 2.7 * ease(seg01(u, 4.5, 5.7)); look(z, mix(P.stand(t), { lean: -0.12, armL: { sx: -0.5, sz: 0.35, ex: -1.3 }, armR: { sx: -0.5, sz: 0.35, ex: -1.3 } }), V(1.12, 1.6, -2.5).lerp(V(-0.85, 1.6, -0.3), ease(seg01(u, 2.4, 3.0))).lerp(V(1.2, 1.6, -1.2), ease(seg01(u, 4.0, 4.6))), { eye: P.wide }); } else pose(z, pz);
    const dn = ease2(seg01(u, 0.85, 1.3)); put(e1, E1, 0); face(e1, V(0.2, 0, -1.9)); look(e1, mix(P.stand(t), { lean: 0.12 * dn }), ZC, { eye: P.hard }); barrier(e1, dn, t);
    [[e2, E2, 1.4, 3.1, -1.8], [e3, E3, 2.2, 3.9, -1.9]].forEach(([f, p, t0, t1, z0]) => { const w = walkTo(f, V(2.6, 0, z0), p, u, t0, t1, STOP, t); pose(f, mix(w, gaze(f, ZC), { eye: P.hard })); staff(f); f.root.visible = f.pole.visible = u > t0; });
    const q = walkTo(h, V(2.6, 0, -1.9), HB, u, 3.5, 5.6, null, t, true); pose(h, mix(q, gaze(h, ZC), { eye: P.sad })); staff(h); h.root.visible = h.pole.visible = u > 3.5;
    cam2(S.cam, k, V(-1.2, 1.45, -6.6), V(-1.1, 1.6, -4.4), V(0.2, 1.15, -1.6), V(0.3, 1.2, -1.5)); } },
  '11c': { set: () => buildMid('corridor'), init: cor, update(S, u, k, X, t) { const { z, h, es } = X, [e1, e2, e3] = es, T1 = 1.9, L = 5.6, m = seg01(u, T1, D + 0.5), tn = ease(seg01(u, 1.1, T1)), fw = (p, dx = 0) => V(p.x + dx, 0, p.z - L); S.lamps.userData.set(3, t); X.door.position.z = -3.15; // they turn him around and march him up
    if (u < T1) { put(z, STOP, lerp(-0.44, -Math.PI, ease(seg01(u, 0.7, 1.8)))); pose(z, mix(P.stand(t), { lean: 0.1, headPitch: 0.15, eye: P.wide })); } else { const pz = go(z, STOP, fw(STOP), m, { t }); pose(z, mix(pz, { headPitch: 0.25 * (1 - ease(seg01(u, 4.2, 5.6))), eye: P.sad })); }
    const sh = z.spine.localToWorld(V(-0.14, 0.56, -0.06)), A3 = V(0.45, 0, -0.7); // the one behind him takes his shoulder
    if (u < T1) go(e3, E3, A3, seg01(u, 0, 1.0), { t }); else go(e3, A3, fw(A3), m, { t }); reach(e3, 'L', sh, ease(seg01(u, 0.6, 1.1))); curl(e3, 'L', 0.7); staff(e3);
    if (u < T1) { put(e2, E2, lerp(2.54, Math.PI, tn)); pose(e2, mix(P.stand(t), { eye: P.hard })); } else { const w = go(e2, E2, fw(E2), m, { t }); pose(e2, mix(w, { eye: P.hard })); } staff(e2);
    const dn = 1 - ease2(seg01(u, 0.2, 0.9)); if (u < T1) { put(e1, E1, lerp(-0.99, -Math.PI, tn)); pose(e1, mix(P.stand(t), { lean: 0.12 * dn, eye: P.hard })); if (dn > 0) barrier(e1, dn, t); else staff(e1); } else { const w = go(e1, E1, fw(E1, -0.3), m, { t }); pose(e1, mix(w, { eye: P.hard })); staff(e1); }
    if (u < 3.6) { put(h, HB, -1.107); look(h, mix(P.stand(t), { lean: 0.14 }), z.root.position.clone().add(V(0, 1.4, 0)), { eye: P.sad }); } else limp(h, HB, V(0.6, 0, -4.2), seg01(u, 3.6, D + 1.0), t); staff(h);
    cam2(S.cam, k, V(-0.3, 1.75, -5.6), V(0.15, 1.65, -10.6), V(0, 1.2, -1.6), V(0, 1.2, -7.0)); } },
  '11d': { set: () => buildMid('corridor'), init: cor, update(S, u, k, X, t) { const { z, h, es } = X, [e1, e2, e3] = es, A = -8.2, B = -10.6, C = -11.4, w1 = seg01(u, 0, 2.6), w2 = seg01(u, 6.5, 7.7); S.lamps.userData.set(3, t); S.open(0.8 * ease(seg01(u, 0.8, 2.8))); // a door opens ahead: warm light across his face. He stops. They have to push him
    const mv = (f, dx, dz, lim) => { const a = V(dx, 0, (u < 6.5 ? A : B) + dz), b = V(dx, 0, (u < 6.5 ? B : C) + dz), kk = u < 6.5 ? w1 : w2; return lim ? limp(f, a, b, kk, t) : go(f, a, b, kk, { t }); };
    const pz = mv(z, 0, 0), st = ease(seg01(u, 2.6, 3.2)), sh = ease(seg01(u, 3.0, 4.0)) - ease(seg01(u, 4.9, 5.9)), zz = z.root.position.z;
    pose(z, mix(pz, { lean: (pz.lean || 0) * (1 - st) - 0.08 * st + 0.3 * Math.sin(w2 * Math.PI), headPitch: -0.12 * st, eye: { open: lerp(1, 1.25, st), lid: 0.25 * sh } })); reach(z, 'R', V(0.14, 1.52, zz - 0.3), sh);
    mv(e1, 0.25, 0.75); reach(e1, 'L', z.spine.localToWorld(V(0, 0.45, -0.15)), ease(seg01(u, 6.1, 6.5)) - ease(seg01(u, 7.2, 7.8))); staff(e1); mv(e2, -0.95, 0.5); staff(e2); mv(e3, -0.6, 1.7); staff(e3); mv(h, 0.4, 2.7, true); staff(h);
    cam2(S.cam, k, V(1.15, 1.5, -7.7), V(0.9, 1.42, -13.0), V(0, 1.3, -14.5), V(0, 1.42, -11.2), 34); } },

  // ---------- scene 12: the Captain ----------
  '12a': { set: () => buildTop(), init(S) { const X = top(S); X.es = [1.04, 1.07, 1.02].map(s => cast('enforcer', { s })); S.add(...X.es); bright(...X.es); X.door = doorway(S, 6.3, 2, 1.3, 2.5, 0.02); return X; },
    update(S, u, k, X, t) { const { z, c, h, es } = X; cabin(S, X, t, 0); S.jar.visible = false; X.door.position.z = 2 + 1.35 * (ease(seg01(u, 1.8, 2.8)) - ease(seg01(u, 6.1, 6.9))); // the window fills one wall. The Captain sends the enforcers out; only Harith stays, at the door
      const pt = ease2(seg01(u, 0.6, 1.5)) - ease(seg01(u, 2.6, 3.6)), DR = V(6.3, 1.3, 2); look(c, P.stand(t), ZH2.clone().lerp(V(5, 1.5, 1.8), pt), { eye: P.hard }); point(c, 'L', DR, pt);
      [V(1.3, 0, 0.8), V(-0.7, 0, 1.0), V(0.6, 0, 1.9)].forEach((p, i) => { const f = es[i], t0 = 1.7 + [0, 1.1, 0.55][i], out = V(7.4, 0, 2.0), kk = seg01(u, t0, t0 + 3.2); if (kk > 0) go(f, p, out, kk, { t }); else { const r0 = Math.atan2(CP.x - p.x, CP.z - p.z), r1 = Math.atan2(out.x - p.x, out.z - p.z); put(f, p, lerp(r0, r1 - Math.PI * 2, ease(seg01(u, t0 - 0.6, t0)))); pose(f, mix(P.stand(t, i), { eye: P.hard })); } staff(f); f.root.visible = f.pole.visible = kk < 0.97; });
      const q = walkTo(h, V(1.6, 0, 2.6), HD, u, 0.8, 5.2, V(0, 0, 2.9), t, true); pose(h, mix(q, { eye: P.dull })); staff(h);
      look(z, P.stand(t), CH2.clone().lerp(V(6, 1.4, 2), ease(seg01(u, 3.0, 3.8)) - ease(seg01(u, 5.2, 6.0))), { eye: P.wide });
      cam2(S.cam, k, V(-2.2, 2.2, 4.6), V(-3.2, 1.9, 4.6), V(0.6, 1.4, -2.0), V(2.0, 1.3, -0.6), 42); } },
  '12b': { set: () => buildTop(), init: top, update(S, u, k, X, t) { const { z, c } = X, TY = S.TY; cabin(S, X, t, 1); // he sets the jar on the table, takes Zayd's stalk gently and adds it to the jar
    const sl = ease(seg01(u, 0.3, 1.2)); S.slide(sl); const jp = V(0.7, TY - 0.37, -1.25 - 0.5 * sl).lerp(V(0.68, TY + 0.32, -1.7), ease2(seg01(u, 1.4, 2.1))).lerp(V(JAR.x, TY, JAR.z), ease2(seg01(u, 2.1, 2.9))); S.jar.position.copy(jp);
    const jg = jp.clone().add(V(0, 0.2, -0.09)), tk = ease2(seg01(u, 4.4, 5.2)), wd = ease(seg01(u, 7.2, 7.9)), SM = V(0.27, 1.2, -0.86);
    let tg, w; if (u < 1.4) { tg = V(0.7, TY - 0.2, -1.6 - 0.5 * sl).lerp(jg, seg01(u, 1.2, 1.4)); w = ease(seg01(u, 0.1, 0.5)); } else if (u < 4.4) { tg = jg; w = 1 - ease(seg01(u, 3.0, 3.5)); } else { tg = SM.clone().lerp(V(0.55, TY + 0.5, -1.1), ease2(seg01(u, 5.6, 6.4))).lerp(V(0.56, TY + 0.3, -1.08), ease(seg01(u, 6.4, 7.1))); w = tk * (1 - wd); }
    look(c, mix(P.stand(t), { lean: 0.3 * (ease(seg01(u, 2.0, 2.6)) - ease(seg01(u, 3.0, 3.5))) + 0.35 * (tk - wd) }), w > 0.3 ? tg : ZH2, { eye: { open: 0.9, lid: 0.15 } }); reach(c, 'L', tg, w); curl(c, 'L', u > 5.2 && u < 7 ? 0.9 : 0.5);
    const zo = ease2(seg01(u, 3.3, 4.4)), zb = ease(seg01(u, 5.3, 6.2)); look(z, mix(P.stand(t), { lean: 0.3 * zo * (1 - zb) }), u > 5.2 ? tg : CH2, { eye: u > 5.2 ? P.sad : { open: 1 } }); const pc = z.spine.localToWorld(V(0.08, 0.38, 0.26)); reach(z, 'R', pc.lerp(V(0.27, 1.1, -0.82), zo), ease(seg01(u, 2.9, 3.3)) * (1 - zb)); curl(z, 'R', u < 5.2 ? 0.9 : 0.2);
    X.lf.visible = u < 3.3; X.gj.visible = u >= 7; if (u >= 3.3 && u < 5.2) hold(X, z, 'R', 0.1); else if (u >= 5.2 && u < 7) hold(X, c, 'L', 0.05);
    cam2(S.cam, k, V(3.6, 1.5, -0.2), V(3.0, 1.35, -0.7), V(0.3, 1.1, -1.0), V(0.4, 1.1, -1.0), 36); } },
  '12c': { set: () => buildTop(), init(S) { const l = new THREE.PointLight('#e8e2cc', 5, 6, 1.5); l.position.set(-0.6, 2.4, -3.4); S.sc.add(l); return top(S); }, update(S, u, k, X, t) { const { z, c } = X, TY = S.TY; cabin(S, X, t, 2); const th = 3.05 * ease2(seg01(u, 0.7, 2.3)); X.flap.rotation.x = th; // he opens the long book: rows of marks, a many-legged shape beside every year. He taps the last one
    const row = r => { const x0 = r < 6 ? 40 : 552, yy = 40 + (r < 6 ? r : r - 6) * 42; return V(BOOK.x + ((x0 + 380) / 1024 - 0.5) * 0.86, TY + 0.1, BOOK.z + ((yy + 12) / 512 - 0.5) * 0.43); };
    const edge = a => V(BOOK.x + 0.25, TY + 0.06 + 0.46 * Math.sin(a), BOOK.z + 0.23 - 0.46 * Math.cos(a)), rr = 10 * seg01(u, 3.2, 6.0), r0 = Math.floor(rr), tap = u > 6.2 ? Math.abs(Math.sin((u - 6.2) * Math.PI * 1.4)) * 0.05 * (1 - seg01(u, 8.3, 8.4)) : 0;
    const tg = th < 1.75 ? edge(th) : edge(1.75).lerp(row(r0).lerp(row(Math.min(10, r0 + 1)), rr - r0), ease(seg01(u, 1.7, 3.0))).add(V(0, tap, 0));
    look(c, mix(P.stand(t), { lean: 0.5 }), tg, { eye: P.hard }); reach(c, 'R', tg, ease(seg01(u, 0.2, 0.7))); curl(c, 'R', th < 1.75 ? 0.6 : [1, 0, 1]);
    look(z, mix(P.stand(t), { lean: 0.15 * ease(seg01(u, 2, 3)) }), tg, { eye: P.wide });
    cam2(S.cam, k, V(-0.3, 2.3, 0.8), V(-0.55, 1.75, -0.15), V(-0.6, 1.0, -1.1), V(-0.45, 1.02, -1.1), 34); } },
  '12d': { set: () => buildTop(), init: top, update(S, u, k, X, t) { const { z, c } = X; cabin(S, X, t, 2); // he points out of the window at the coast, then down through the floor, and closes his hand
    const tw = ease(seg01(u, 0.4, 1.4)) - ease(seg01(u, 3.2, 4.2)), p1 = ease2(seg01(u, 0.8, 1.6)) - ease(seg01(u, 3.0, 3.8)), p2 = ease2(seg01(u, 4.3, 5.1)), p3 = ease2(seg01(u, 6.5, 7.2)), fist = ease(seg01(u, 7.5, 8.3)), dnk = p2 * (1 - p3), FL = V(-0.3, 0, -1.2);
    c.root.rotation.y = -2.0 * tw; look(c, mix(P.stand(t), { lean: 0.2 * dnk }), u < 4 ? ZH2.clone().lerp(S.coast, p1) : FL.clone().lerp(ZH2, p3), { eye: P.hard });
    if (u < 4) point(c, 'R', S.coast, p1); else { reach(c, 'R', V(-0.43, 1.2 - 0.06 * Math.abs(Math.sin(u * 5)) * dnk, -1.25).lerp(V(-0.3, 1.5, -1.35), p3), p2); c.limbs.R.hand.rotation.x = -1.3 * dnk; curl(c, 'R', [Math.max(fist, 1 - p3), fist, Math.max(fist, 1 - p3)]); }
    look(z, P.stand(t), CH2.clone().lerp(S.coast, ease(seg01(u, 1.4, 2.2)) - ease(seg01(u, 3.4, 4.2))).lerp(V(0.3, 0, -0.9), ease(seg01(u, 4.8, 5.6)) - ease(seg01(u, 6.4, 7.2))), { eye: P.sad });
    cam2(S.cam, k, V(-3.3, 1.35, -0.4), V(-2.7, 1.45, -0.8), V(-0.2, 1.5, -1.9), V(-0.1, 1.45, -1.7)); } },
  '12e': { set: () => buildTop(), init: top, update(S, u, k, X, t) { const { z, c } = X; cabin(S, X, t, 2); look(c, P.stand(t), ZH2, { eye: P.hard }); // close on Zayd: no answer
    const b = mix(P.stand(t), { bob: Math.sin(t * 2.6) * 0.006 }), d1 = ease(seg01(u, 0.6, 1.6)), d2 = ease(seg01(u, 2.2, 3.2)); pose(z, b); const g = gaze(z, CH2); pose(z, mix(b, { headYaw: g.headYaw + 0.35 * d2, headPitch: g.headPitch + 0.4 * d1 - 0.15 * d2, eye: { open: lerp(1, 0.75, d1), lid: 0.3 * d1, slope: 0.6 } }));
    cam2(S.cam, k, ZH2.clone().add(V(-0.75, 0, -1.4)), ZH2.clone().add(V(-0.6, 0.02, -1.2)), ZH2, ZH2, 34); } },
  '12f': { set: () => buildTop(), init: top, update(S, u, k, X, t) { const { z, c } = X; cabin(S, X, t, 2); look(z, P.stand(t), CH2, { eye: P.sad }); // the Captain, with the wall lamps behind him: two lit
    const g1 = ease2(seg01(u, 0.8, 1.6)) - ease(seg01(u, 2.4, 3.2)), d = ease2(seg01(u, 3.6, 5.4)), wl = ease(seg01(u, 3.0, 3.6)), pr = u > 6.2 && u < 8 ? Math.abs(Math.sin((u - 6.2) * Math.PI / 0.9)) * 0.08 : 0, fl = ease(seg01(u, 8.1, 8.5));
    c.root.rotation.y = 0.55; look(c, P.stand(t), ZH2.clone().lerp(LAMP, ease(seg01(u, 1.0, 1.6)) - ease(seg01(u, 2.2, 2.9))), { eye: P.hard }); point(c, 'R', LAMP, g1); if (g1 <= 0) curl(c, 'R', 0.3);
    reach(c, 'L', V(0.3, 1.55, -1.55).lerp(V(0.5, 1.12, -1.2), d).add(V(0, -pr, 0)), wl); curl(c, 'L', [0, 1, 2].map(i => fl * (0.35 + 0.3 * Math.sin(t * 9 + i * 2))));
    cam2(S.cam, k, V(2.8, 1.7, -0.8), V(2.3, 1.72, -0.95), V(-2.5, 1.82, -1.9), V(-2.5, 1.8, -1.95), 34); } },
  '12g': { set: () => buildTop(), init: top, update(S, u, k, X, t) { const { z, c } = X, TY = S.TY; cabin(S, X, t, 2); // a small figure at child height, raised to the level of the window. Then a single vial on the table
    const up = ease2(seg01(u, 2.6, 4.4)), w1 = ease2(seg01(u, 0.5, 1.3)) - ease(seg01(u, 4.8, 5.6)), CH = V(-0.95, 1.0 + 0.03 * Math.sin(u * 6) * (1 - up), -1.75).lerp(V(-0.8, 2.15, -2.1), up), v1 = ease(seg01(u, 5.6, 6.2)), v2 = ease2(seg01(u, 6.4, 7.6)), v3 = ease(seg01(u, 7.8, 8.6)), VP = V(VIAL.x, TY + 0.1, VIAL.z);
    c.root.rotation.y = -0.5 * (ease(seg01(u, 0.3, 1.2)) - ease(seg01(u, 4.8, 5.8))); const tg = u < 5.6 ? CH : V(-0.2, 1.3, -1.6).lerp(VP, v2);
    look(c, mix(P.stand(t), { lean: 0.5 * (v2 - v3) }), u < 5.6 ? (w1 > 0.3 ? CH : ZH2) : (v3 > 0.5 ? ZH2 : tg), { eye: P.hard }); reach(c, 'R', tg, u < 5.6 ? w1 : v1 * (1 - v3)); curl(c, 'R', u < 5.6 ? 0 : u < 7.6 ? 0.9 : 0.2);
    S.vial.visible = u >= 6.0; if (u < 7.6) S.vial.position.copy(gripPos(c, 'R')).add(V(0, -0.1, 0));
    look(z, P.stand(t), u < 5.6 ? CH : S.vial.position, { eye: u < 5.6 ? P.wide : { open: 1 } });
    cam2(S.cam, k, V(-3.4, 1.1, -1.5), V(-2.8, 1.25, -0.9), V(-0.3, 1.6, -1.9), V(-0.2, 1.4, -1.4), 42); } },
  '12h': { set: () => buildTop(), init: top, update(S, u, k, X, t) { const { z, c } = X; cabin(S, X, t, 3, lerp(2, 1, seg01(u, 2.2, 5.0))); look(c, P.stand(t), ZH2, { eye: P.hard }); look(z, P.stand(t), V(VIAL.x, 1.1, VIAL.z)); // the vial close, the last two lamps beyond it. One lamp goes out
    cam2(S.cam, k, V(1.05, 1.02, -0.78), V(0.85, 1.04, -0.93), V(-0.05, 1.14, -0.88), V(-0.05, 1.13, -0.88), 26); } },
  '12i': { set: () => buildTop(), init: top, update(S, u, k, X, t) { const { z, c } = X; cabin(S, X, t, 3, 1); look(c, P.stand(t), ZH2, { eye: P.hard }); // Zayd looks at the vial for a long time
    const r = 0.85 * ease2(seg01(u, 1.2, 3.4)) - 0.4 * ease(seg01(u, 4.8, 6.2)), bl = ease(seg01(u, 3.9, 4.1)) - ease(seg01(u, 4.2, 4.5));
    look(z, mix(P.stand(t), { lean: 0.1 + 0.15 * r }), V(VIAL.x, 1.08, VIAL.z), { eye: { open: lerp(1.05, 0.8, seg01(u, 2, 6)) * (1 - 0.9 * bl), lid: 0.2, slope: 0.5 } }); reach(z, 'L', V(-0.02, 1.14, -0.72), r); curl(z, 'L', lerp(0.2, 0.95, ease(seg01(u, 4.8, 6.2))));
    cam2(S.cam, k, V(-0.5, 1.14, -1.45), V(-0.42, 1.2, -1.3), V(0.2, 1.2, -0.3), V(0.22, 1.25, -0.2), 42); } },
  '12j': { set: () => buildTop(), init: top, update(S, u, k, X, t) { const { z, c } = X; cabin(S, X, t, 3, 1); look(c, P.stand(t), ZH2, { eye: P.hard }); // he pushes the vial back across the table
    const p = ease2(seg01(u, 1.6, 3.4)), sl = seg01(u, 3.4, 4.1), vz = lerp(VIAL.z, -1.12, p) - 0.26 * (1 - (1 - sl) * (1 - sl)), w = ease2(seg01(u, 0.5, 1.5)) - ease(seg01(u, 4.3, 5.4)); S.vial.position.z = vz;
    look(z, mix(P.stand(t), { lean: 0.15 + 0.4 * p * (1 - ease(seg01(u, 4.3, 5.4))) }), u < 4.3 ? S.vial.position.clone().add(V(0, 0.1, 0)) : CH2, { eye: P.hard }); reach(z, 'L', V(VIAL.x + 0.02, 1.1, lerp(VIAL.z, -1.12, p) + 0.07), w); curl(z, 'L', 0.2);
    cam2(S.cam, k, V(-2.3, 2.1, -0.5), V(-1.9, 1.9, -0.8), V(-0.05, 1.0, -1.05), V(-0.05, 1.0, -1.2), 34); } },
  '12k': { set: () => buildTop(), init: top, update(S, u, k, X, t) { const { z, c, h } = X; cabin(S, X, t, 3, 1); S.vial.position.z = -1.38; // the Captain's eyes do not change. He lifts one hand, and Harith's pole comes down across Zayd's chest
    const lift = ease2(seg01(u, 1.4, 2.2)), dn = ease2(seg01(u, 2.6, 3.3)), EY = { open: 0.8, lid: 0.25, slope: -0.5 };
    look(c, P.stand(t), ZH2, { eye: EY }); reach(c, 'R', V(-0.6, 1.5, -1.6), lift); curl(c, 'R', 0);
    const q = walkTo(h, V(0.7, 0, 1.9), V(-0.5, 0, 0.25), u, -0.8, 2.2, V(0.1, 0, -0.4), t, true); pose(h, mix(q, { lean: 0.14 + 0.1 * dn, eye: { open: 0.8, lid: 0.3, slope: 0.4 } })); staff(h);
    if (dn > 0) { const dir = V(0, 1, 0).lerp(V(1, 0, -0.19), dn).normalize(), base = h.pole.position.clone().lerp(V(-0.6, 1.05, -0.25), dn); poleAt(h, base, dir); reach(h, 'R', base.clone().addScaledVector(dir, lerp(1.0, 0.1, dn)), dn * 3); reach(h, 'L', base.clone().addScaledVector(dir, lerp(1.3, 0.5, dn)), dn * 2); curl(h, 'L', 0.9); }
    look(z, mix(P.stand(t), { lean: -0.1 * dn, armL: { sx: 0.04, sz: 0.13 + 0.2 * dn, ex: -0.22 - 0.5 * dn }, armR: { sx: 0.04, sz: 0.13 + 0.2 * dn, ex: -0.22 - 0.5 * dn } }), CH2, { eye: dn > 0.2 && u < 4 ? P.wide : P.hard });
    cam2(S.cam, k, V(3.0, 1.6, 1.1), V(2.4, 1.55, 0.7), V(0.0, 1.35, -1.0), V(0.05, 1.3, -0.9), 36); } },
});
