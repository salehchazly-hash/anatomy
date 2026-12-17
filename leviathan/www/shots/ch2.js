// Chapter 2 - The Decks (scenes 6-9). One entry per shot in script.txt; u = seconds into the shot, k = 0..1.
import { play, V, D, cast, fig, pose, P, mix, staff, cam2, go, gaze, face, curl, seg01, ease, ease2, lerp, clamp01, reachArm, makeStalk, makeCup, makeTray, makeFish, lieSide, gripPos, cyl, box, M, THREE } from '../lev.js';
import { buildTop, buildMid, buildEngine, buildBallast } from '../sets.js';

const UP = V(0, 1, 0), PI = Math.PI;
const leaf = f => { const s = makeStalk(true, 0.3); s.position.set(0.06, -0.02, 0.24); s.rotation.z = 0.75; f.coil.add(s); return s; };
// the stalk out of the rope: a loose prop with its own small green glow
const stalk = S => { const s = makeStalk(true, 0.3); s.scale.setScalar(1.3); const l = new THREE.PointLight('#7fe05a', 0.5, 2.5, 1.5); l.position.y = 0.38; s.add(l); S.sc.add(s); return s; };
const hold = (s, f, sd = 'R') => { s.rotation.set(0, 0, 0); s.position.copy(gripPos(f, sd)).add(V(0, -0.13, 0)); };
const aim = (s, base, dir) => { s.position.copy(base); s.quaternion.setFromUnitVectors(UP, dir.clone().normalize()); };
const turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const squat = c => ({ bob: -0.648 * (1 - Math.cos(0.8 * c)), legL: { hx: -0.8 * c, kx: 1.6 * c, ax: -0.8 * c }, legR: { hx: -0.8 * c, kx: 1.6 * c, ax: -0.8 * c } });
const tray = f => { const t = makeTray(); t.position.set(0, f.headPivot.position.y * 0.55, 0.36); f.spine.add(t); return t; };
const carry = f => { for (const [sd, s] of [['L', 1], ['R', -1]]) { reachArm(f, sd, f.spine.localToWorld(V(s * 0.2, f.headPivot.position.y * 0.55, 0.36))); curl(f, sd, 0.7); } };
const bowl = (S, x, y, z, water) => { const g = new THREE.Group(); g.add(cyl(0.17, 0.11, 0.08, M('#4d5657', { metalness: 0.5 }), 0, 0.04, 0, 18)); if (water) g.add(cyl(0.155, 0.155, 0.006, M('#1d4046', { roughness: 0.1 }), 0, 0.08, 0, 18)); g.position.set(x, y, z); S.sc.add(g); return g; };

// ---- the bottom deck: Maryam's corner. Mat at (4.6, ., 2); she lies feet at x = 4, facing +z; Zayd kneels at ZH
const CUP = S => V(4.72, S.PY, 2.36), CH = V(4.55, 0.36, 2.21), SP = V(4.72, 0.6, 2.33), MH = V(4.83, 0.46, 2.0), ZH = S => V(4.25, S.PY, 2.9);
const home = (S, seeds) => { const m = cast('maryam'), c = makeCup(); S.add(m); S.sc.add(c); c.userData.seeds.visible = !!seeds; return { m, c }; };
function mat(S, X, t, eye = { open: 0.5, lid: 0.45 + 0.06 * Math.sin(t * 0.8) }, hug = 0) { lieSide(X.m, 4.0, S.mat.y, 2, { eye, headYaw: 0.3 }); X.c.position.copy(CUP(S)).lerp(CH, hug); if (hug) { reachArm(X.m, 'R', X.c.position.clone().add(V(0, 0.11, 0))); curl(X.m, 'R', 1); } }
const kneelZ = (S, z, look, p = {}) => { z.root.position.copy(ZH(S)); face(z, MH); pose(z, mix(P.kneel(z), { lean: 0.3 }, gaze(z, look), p)); };
// the woman with the spined fish, at the edge of the platform
const cook = S => { const w = fig('wife', { s: 0.98 }); S.add(w); const b = bowl(S, 3.78, S.PY, 0.5), f = makeFish(false); f.scale.setScalar(1.25); f.position.y = 0.075; f.rotation.y = PI / 2; b.add(f); w.limbs.R.grip.add(box(0.012, 0.15, 0.028, M('#aab4b4', { metalness: 0.9, roughness: 0.25 }), 0, -0.09, 0.03)); const sac = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), M('#c2cc6e', { metalness: 0, roughness: 0.4 })); S.sc.add(sac); return { w, sac }; };
function cooking(S, X, u, t, act) { const w = X.w, B = V(3.78, S.PY + 0.12, 0.5), out = act ? ease2(seg01(u, D * 0.5, D * 0.85)) : 0; w.root.position.set(4.22, S.PY, 0.5); w.root.rotation.y = -PI / 2; pose(w, mix(P.kneel(w), gaze(w, B), { legL: { hx: 0.15, kx: 1.7, ax: 0.7 }, lean: 0.45, eye: { open: 0.8, lid: 0.2 } }));
  reachArm(w, 'R', B.clone().add(V(0.02, 0.2, -0.07 + Math.sin(t * 1.6) * 0.03 * (1 - out)))); curl(w, 'R', 0.9); reachArm(w, 'L', B.clone().add(V(0, 0.07 + out * 0.2, 0.08 + out * 0.12))); curl(w, 'L', [0.3, 0.9, 0.9]); X.sac.visible = out > 0.05; X.sac.position.copy(gripPos(w, 'L')).add(V(0, -0.05, 0)); }
// ---- the ring in the aisle (scene 9): Zayd at ZP, seven tired figures round him, the gap toward +z
const ZP = V(1.0, 0, 2.2), PHI = [1.1, 1.8, 2.5, 3.2, 3.9, 4.6, 5.3], ORD = [3, 0, 5, 2, 6, 1, 4];
const ring = S => PHI.map((p, i) => S.add(cast('runner', { s: [0.93, 1.0, 0.9, 0.96, 0.88, 1.02, 0.95][i] })));
function ringPose(fs, t, at, away, off) { fs.forEach((f, i) => { const w = away(i), sg = i % 2 ? 1 : -1; f.root.position.set(ZP.x + Math.sin(PHI[i]) * 1.7, 0, ZP.z + Math.cos(PHI[i]) * 1.7); if (off) f.root.position.add(off(i)); face(f, ZP); const g = gaze(f, at); pose(f, mix(P.stand(t, i), { headYaw: lerp(g.headYaw, sg * 1.05, w), headPitch: lerp(g.headPitch, 0.35, w), twist: sg * 0.3 * w, lean: 0.05 + 0.12 * w, eye: { open: lerp(0.95, 0.5, w), lid: lerp(0.1, 0.45, w) } })); }); }
// ---- the Captain's room (scene 8): the Captain behind his table, two enforcers, Harith at the door on his bound leg
const CP = V(0.75, 0, -2.45);
const bounce = S => { S.st.fill.intensity = 1.1; S.st.fill.color.set('#ffcf9a'); S.st.hemi.intensity = 1.3; const l = new THREE.PointLight('#ffc98a', 16, 18, 1.1); l.position.set(0.5, 3.3, 0.8); S.sc.add(l); }; // sun off the floor: the room side of a figure still reads
function top(S) { bounce(S); const rim = '#ffc27a', c = cast('captain', { rim }), e1 = cast('enforcer', { rim }), e2 = cast('enforcer', { s: 1.0, rim }), h = cast('harith', { rim }); S.add(c, e1, e2, h); h.bandage.visible = true; e1.pole.visible = false; return { c, e1, e2, h, k0: c.key.position.clone() }; }
function room(S, X, t, look = CP, ex = 4.7, ez = 1.5) { const { e1, e2, h } = X; S.lamps.userData.set(5, t);
  e1.root.position.set(ex, 0, ez); face(e1, CP); pose(e1, mix(P.stand(t, 1), gaze(e1, look), { eye: P.hard }));
  e2.root.position.set(3.0, 0, 0.6); face(e2, CP); pose(e2, mix(P.stand(t, 2), gaze(e2, look), { eye: P.hard })); staff(e2);
  h.root.position.set(5.7, 0, 3.0); face(h, V(0.75, 0, -1.5)); pose(h, mix(P.stand(t, 3), gaze(h, look), { sideLean: 0.07, hipRoll: 0.05, legR: { hx: -0.28, kx: 0.5 }, eye: { open: 0.8, lid: 0.3 } })); staff(h); }

play({
  // ---------- scene 6: sorted by depth ----------
  '6a': { set: () => buildTop({ dine: 1 }), init(S) { return { es: [[-2.3, -2.5, 0], [-0.5, -2.55, 0], [1.4, -2.5, 0], [-1.4, -0.5, 1], [2.3, -0.45, 1]].map(([x, z, b], i) => { const f = cast('elite', { s: 1.12 + (i % 2) * 0.03, wide: 0.92, rim: '#ffc27a' }); f.root.position.set(x, 0, z); f.root.rotation.y = b ? PI : 0; return S.add(f); }) }; }, update(S, u, k, X, t) { // the top deck: tall figures at a table of bright fish; the camera sinks
    S.lamps.userData.set(6, t); X.es.forEach((f, i) => { const r = 0.5 + 0.5 * Math.sin(t * 0.9 + i * 1.7), p = f.root.position, fx = -2.7 + Math.round((p.x + 2.7) / 0.9) * 0.9; pose(f, mix(P.stand(t, i), { lean: 0.14 + 0.12 * (1 - r), headPitch: 0.3 - 0.15 * r, headYaw: Math.sin(t * 0.5 + i) * 0.35, eye: { open: 0.85, lid: 0.25 } })); reachArm(f, i % 2 ? 'L' : 'R', V(fx, S.TY + 0.1 + 0.32 * r, lerp(-1.5, p.z, 0.25 + 0.35 * r))); curl(f, i % 2 ? 'L' : 'R', 0.3 + 0.6 * r); });
    cam2(S.cam, k, V(0.9, 3.7, 4.4), V(-0.4, 1.2, 3.3), V(0, 1.7, -2), V(0, 1.35, -2), 40); } },
  '6b': { set: () => buildMid('stair'), init(S) { return { cs: [0.98, 0.92, 1.0, 0.95].map(s => { const f = cast('carrier', { s }); S.add(f); tray(f); return f; }) }; }, update(S, u, k, X, t) { // the middle decks: carriers climb with trays
    S.lamps.userData.set(6, t); X.cs.forEach((f, i) => { const x = i % 2 ? -0.8 : 0.9, z0 = 5.5 - i * 2.6; go(f, V(x, 0, z0), V(x, 0, z0 - 5), seg01(u, -0.4, D + 0.4), { ground: (x, z) => S.stepY(z), ph: i * 1.7, pose: { headPitch: 0.2, eye: { open: 0.8, lid: 0.25 } } }); carry(f); });
    cam2(S.cam, k, V(1.7, 5.4, -10.0), V(1.5, 4.5, -9.0), V(0, 1.9, -2), V(0, 2.3, -3.2), 38); } },
  '6c': { set: () => buildMid('racks'), init(S) { for (const z of [3, -3]) { const l = new THREE.PointLight('#8fc8cc', 7, 9, 1.3); l.position.set(2.6, 2.7, z); S.sc.add(l); } return { es: [1.04, 1.0, 1.06, 1.02, 1.04].map(s => S.add(cast('enforcer', { s }))) }; }, update(S, u, k, X, t) { // the enforcers' deck: poles in racks
    S.lamps.userData.set(6, t); X.es.forEach((f, i) => { if (i === 4) { go(f, V(0.2, 0, -9.5), V(0.1, 0, -2.5), seg01(u, -0.5, D + 0.5), { pose: { eye: P.hard } }); } else { f.root.position.set(i % 2 ? 1.7 : -1.7, 0, -1.2 - i * 2); f.root.rotation.y = (i % 2 ? -1 : 1) * 0.25; pose(f, mix(P.stand(t, i), { headYaw: Math.sin(t * 0.6 + i * 2) * 0.4, eye: P.hard })); } staff(f); });
    cam2(S.cam, k, V(3.1, 2.1, 6.4), V(2.2, 1.5, 5.2), V(3.9, 1.3, 0), V(1.2, 1.3, -3), 38); } },
  '6d': { set: () => buildEngine(), init(S) { return { ks: [0.97, 1.0, 0.94, 0.98, 0.95].map(s => S.add(cast('keeper', { s, wide: 1.08, rim: '#ff9a4a' }))) }; }, update(S, u, k, X, t) { // the engine deck: the great shaft turns; the keepers do not look up
    S.spin(t * 1.4); S.lamps.userData.set(6, t); const down = { lean: 0.3, headPitch: 0.5, eye: { open: 0.7, lid: 0.35 } };
    X.ks.forEach((f, i) => { if (i < 3) { const x = [-5.8, -1.1, 3.4][i], w = Math.sin(t * 2.2 + i * 2); f.root.position.set(x, 0, -5.75); f.root.rotation.y = PI; pose(f, mix(P.stand(t, i), down, { lean: 0.4 + 0.08 * w })); reachArm(f, 'L', V(x - 0.2, 1.15 + 0.25 * w, -6.6)); reachArm(f, 'R', V(x + 0.2, 1.15 - 0.25 * w, -6.6)); curl(f, 'L', 1); curl(f, 'R', 1); } else go(f, i === 3 ? V(-7.5, 0, -2.4) : V(7.5, 0, 0.4), i === 3 ? V(5.5, 0, -2.4) : V(-4.5, 0, 0.4), seg01(u, -1.5, D + 1.5), { ph: i, pose: down }); });
    cam2(S.cam, k, V(3.8, 4.6, 9), V(1.6, 2.5, 5.2), V(0, 2.1, -8), V(0, 1.8, -8), 38); } },
  '6e': { set: () => buildBallast(), init(S) { const z = S.add(cast('zayd')); leaf(z); return { z, ...home(S), ...cook(S) }; }, update(S, u, k, X, t) { // the bottom: cold, flooded, packed between the ribs
    S.lamps.userData.set(6, t); go(X.z, V(0.6, 0, -13), V(0.4, 0, -4.5), k, { t }); mat(S, X, t); cooking(S, X, u, t);
    cam2(S.cam, k, V(-0.8, 2.85, 17), V(0.6, 1.55, 9.2), V(0, 1.3, -4), V(0.4, 1.0, -8), 38); } },
  '6f': { set: () => buildBallast(), init(S) { const l = new THREE.PointLight('#8fc8cc', 3, 5, 1.4); l.position.set(2.9, 1.5, 1.4); S.sc.add(l); return { ...home(S), ...cook(S) }; }, update(S, u, k, X, t) { // a spined grey fish; she cuts the poison sac out with great care
    S.lamps.userData.set(6, t); mat(S, X, t); cooking(S, X, u, t, true);
    cam2(S.cam, k, V(2.9, 1.1, 2.5), V(3.25, 0.92, 2.1), V(3.95, 0.78, 0.5), V(3.95, 0.76, 0.5), 38); } },
  '6g': { set: () => buildBallast(), init(S) { const z = S.add(cast('zayd')); leaf(z); return { z, ...home(S), ...cook(S) }; }, update(S, u, k, X, t) { // eight lamps, six lit; as Zayd passes, one goes out
    S.lamps.userData.set(lerp(6, 5, seg01(u, D * 0.4, D * 0.62)), t); mat(S, X, t); cooking(S, X, u, t); const z = X.z, w = ease(seg01(u, D * 0.45, D * 0.6)) - ease(seg01(u, D * 0.88, D));
    const pz = go(z, V(-2.5, 0, 5.4), V(-2.5, 0, -2.0), k, { t }), g = gaze(z, V(-6.8, 2.3, 0.24)); pose(z, mix(pz, { headYaw: g.headYaw * w, headPitch: g.headPitch * w, eye: { open: 1 + 0.15 * w } }));
    cam2(S.cam, k, V(2.2, 1.5, 5.6), V(1.2, 1.7, -0.6), V(-6.8, 1.45, 3.4), V(-6.8, 1.6, 0.0), 40); } },
  // ---------- scene 7: keep them dry ----------
  '7a': { set: () => buildBallast(), init(S) { const z = S.add(cast('zayd')); leaf(z); bowl(S, 4.66, S.PY, 3.01, true); const cl = box(0.11, 0.018, 0.08, M('#b9b4a2', { roughness: 1, metalness: 0 }), 0, 0, 0); S.sc.add(cl); return { z, cl, ...home(S) }; }, update(S, u, k, X, t) { // Maryam on her mat, the cup empty beside her; Zayd wets a cloth
    S.lamps.userData.set(5, t); const z = X.z, dip = ease(seg01(u, 0.4, 1.4)), lift = ease2(seg01(u, 2.3, 3.8)), bp = V(4.66, S.PY + 0.13 + (u > 1.4 && u < 2.3 ? 0.04 * Math.abs(Math.sin((u - 1.4) * 7)) : 0), 3.01), fh = MH.clone().add(V(0.04, 0.17 + Math.sin(t * 2.2) * 0.008, 0.05));
    mat(S, X, t, { open: 0.5 - 0.2 * lift, lid: 0.45 + 0.06 * Math.sin(t * 0.8) }); kneelZ(S, z, bp.clone().lerp(MH, lift)); const r0 = gripPos(z, 'R'); reachArm(z, 'R', u < 2.3 ? r0.lerp(bp, dip) : bp.lerp(fh, lift)); curl(z, 'R', 0.7); X.cl.position.copy(gripPos(z, 'R')).add(V(0, -0.035, 0)); X.cl.rotation.y = z.root.rotation.y;
    cam2(S.cam, k, V(6.6, 1.5, 4.6), V(6.3, 1.2, 4.2), V(4.5, 0.72, 2.5), V(4.55, 0.68, 2.45), 40); } },
  '7b': { set: () => buildBallast(), init(S) { const z = S.add(cast('zayd')); return { z, lf: leaf(z), st: stalk(S), ...home(S) }; }, update(S, u, k, X, t) { // over his shoulder, then he draws the stalk from his rope: the only colour on the deck
    S.lamps.userData.set(5, t); mat(S, X, t); const z = X.z, l1 = ease(seg01(u, 0.3, 0.9)) - ease(seg01(u, 1.1, 1.6)), l2 = ease(seg01(u, 1.5, 2.1)) - ease(seg01(u, 2.6, 3.1)), fr = 1 - l1 - l2, draw = ease2(seg01(u, 3.1, 4.0)), out = ease2(seg01(u, 4.0, 5.4));
    z.root.position.copy(ZH(S)); face(z, MH); const g = gaze(z, out > 0.3 ? X.st.position.clone().add(V(0, 0.4, 0)) : MH); pose(z, mix(P.kneel(z), { lean: 0.25, headYaw: g.headYaw * fr + 1.2 * l1 - 1.2 * l2, headPitch: g.headPitch * fr, twist: 0.45 * l1 - 0.45 * l2, eye: { open: 1 + 0.15 * (l1 + l2), lid: 0.08 } }));
    const chest = z.spine.localToWorld(V(0.06, 0.36, 0.26)), up = z.spine.localToWorld(V(-0.1, 0.42, 0.55)), r0 = gripPos(z, 'R'); reachArm(z, 'R', out > 0 ? chest.lerp(up, out) : r0.lerp(chest, draw)); curl(z, 'R', draw); X.lf.visible = u < 4.0; X.st.visible = !X.lf.visible; hold(X.st, z);
    cam2(S.cam, k, V(6.15, 1.2, 1.9), V(5.8, 1.15, 2.15), V(4.3, 1.1, 2.85), V(4.36, 1.14, 2.8), 34); } },
  '7c': { set: () => buildBallast(), init(S) { const z = S.add(cast('zayd')), sm = M('#8fd060', { emissive: '#4c9a2a', emissiveIntensity: 0.9, metalness: 0 }); return { z, st: stalk(S), sd: [0, 1, 2, 3].map(() => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 5), sm); S.sc.add(s); return s; }), ...home(S) }; }, update(S, u, k, X, t) { // her eyes open; she touches the seed head; seeds fall into her cup
    S.lamps.userData.set(5, t); const { z, m } = X, open = ease(seg01(u, 0.4, 1.8)), rch = ease2(seg01(u, 2.0, 3.2)), a = Math.max(0, u - 3.2), wob = u > 3.2 ? Math.sin(a * 14) * 0.07 * Math.exp(-a * 2) : 0;
    mat(S, X, t, { open: lerp(0.5, 1.18, open), lid: lerp(0.45, 0, open) }); reachArm(m, 'R', gripPos(m, 'R').lerp(SP.clone().add(V(-0.02, 0, -0.03)), rch)); curl(m, 'R', [1, 0.1, 1]);
    const d = V(0.52, -0.52 + wob, -0.69).normalize(), base = SP.clone().addScaledVector(d, -0.49); kneelZ(S, z, MH, { eye: { open: 1 } }); reachArm(z, 'R', base.clone().addScaledVector(d, 0.14)); curl(z, 'R', 1); aim(X.st, base, d);
    X.sd.forEach((s, i) => { const f = seg01(u, 3.6 + i * 0.32, 4.05 + i * 0.32), c = CUP(S); s.visible = f > 0 && f < 1; s.position.set(lerp(SP.x, c.x + (i - 1.5) * 0.012, f), SP.y - (SP.y - c.y - 0.03) * f * f, lerp(SP.z, c.z, f)); }); X.c.userData.seeds.visible = u > 4.05;
    cam2(S.cam, k, V(5.7, 0.55, 3.45), V(5.35, 0.55, 3.1), V(4.76, 0.46, 2.15), V(4.76, 0.46, 2.18), 28); } },
  '7d': { set: () => buildBallast(), init(S) { const z = S.add(cast('zayd')); leaf(z); return { z, ...home(S, true) }; }, update(S, u, k, X, t) { // she closes her hand over the cup and holds it against her chest
    S.lamps.userData.set(5, t); const { z, m, c } = X, rc = ease2(seg01(u, 0.3, 1.3)), br = ease2(seg01(u, 1.7, 3.2)), cv = ease(seg01(u, 3.3, 4.3));
    mat(S, X, t, { open: lerp(1.12, 0.8, br), lid: 0.25 * br }); c.position.copy(CUP(S)).lerp(CH, br); reachArm(m, 'R', gripPos(m, 'R').lerp(c.position.clone().add(V(0, 0.11, 0)), rc)); curl(m, 'R', rc);
    kneelZ(S, z, MH, { lean: 0.3 + 0.12 * cv, eye: { open: 0.9, lid: 0.15 } }); reachArm(z, 'R', gripPos(z, 'R').lerp(MH.clone().add(V(0, 0.19, 0.02)), cv)); curl(z, 'R', 0.2);
    cam2(S.cam, k, V(5.15, 2.5, 3.15), V(5.0, 2.05, 2.95), V(4.55, 0.4, 2.2), V(4.55, 0.4, 2.15), 36); } },
  // ---------- scene 8: the jar ----------
  '8a': { set: () => buildTop(), init(S) { bounce(S); return { c: S.add(cast('captain', { rim: '#ffc27a' })) }; }, update(S, u, k, X, t) { // the Captain at his window: tallest figure in the film, a brass key on a chain
    S.lamps.userData.set(5, t); const c = X.c, tn = ease2(seg01(u, 2.4, 4.4)), lead = ease(seg01(u, 2.0, 2.9)) - ease(seg01(u, 3.8, 4.6)); c.root.position.set(0.3, 0, -3.7); c.root.rotation.y = lerp(2.5, 0.95, tn);
    pose(c, mix(P.stand(t), { headYaw: -0.7 * lead, headPitch: -0.05, eye: { open: 0.85, lid: 0.2 + 0.1 * tn, slope: -0.3 * tn }, armL: { sx: 0.4, sz: 0.04, ex: -0.5 }, armR: { sx: 0.4, sz: 0.04, ex: -0.5 } }));
    cam2(S.cam, k, V(3.9, 1.1, -2.4), V(3.2, 1.45, -3.0), V(0.5, 1.45, -3.6), V(0.4, 1.55, -3.65), 36); } },
  '8b': { set: () => buildTop(), init: top, update(S, u, k, X, t) { // the steel case is set before him; he counts twelve and nods. Harith at the door, leg bound
    const { c, e1 } = X, sl = ease2(seg01(u, 0.2, 1.2)), op = ease2(seg01(u, 1.4, 2.3)), cnt = seg01(u, 2.5, 4.4), nod = Math.sin(seg01(u, 4.6, 5.5) * PI), a = op * 1.75, kx = lerp(1.22, 0.75, sl), K = S.kase; K.visible = true; K.position.set(kx, S.TY, -1.25); K.rotation.y = PI; K.userData.lid.rotation.x = -a; room(S, X, t, K.position, 1.95, -1.25); e1.root.rotation.y = -PI / 2;
    reachArm(e1, 'R', gripPos(e1, 'R').lerp(V(kx + 0.36, S.TY + 0.06, -1.25), 1 - ease(seg01(u, 1.3, 2.0)))); curl(e1, 'R', 0.2);
    c.root.position.set(0.75, 0, -2.12); c.root.rotation.y = 0; pose(c, mix(P.stand(t), gaze(c, K.position), { lean: 0.3, headPitch: 0.55 + 0.3 * nod, eye: { open: 0.9, lid: 0.15 } }));
    const y = 0.012 * Math.cos(a) + 0.166 * Math.sin(a), zz = -0.012 * Math.sin(a) + 0.166 * Math.cos(a), step = Math.min(11, Math.floor(cnt * 12)), dip = Math.abs(Math.sin(cnt * 12 * PI)) * 0.03, lo = ease(seg01(u, 1.0, 1.5));
    reachArm(c, 'L', gripPos(c, 'L').lerp(V(kx + 0.12, S.TY + 0.08 + y, -1.17 - zz - 0.03), lo)); curl(c, 'L', 0.5); reachArm(c, 'R', gripPos(c, 'R').lerp(V(kx + (step - 5.5) * 0.047, S.TY + 0.2 - dip, -1.29), ease(seg01(u, 2.1, 2.5)) - ease(seg01(u, 4.5, 5.2)))); curl(c, 'R', [1, 0, 1]);
    cam2(S.cam, k, V(-2.6, 1.9, -1.5), V(-2.2, 1.65, -1.0), V(1.6, 1.05, -1.1), V(1.8, 1.05, -0.95), 38); } },
  '8c': { set: () => buildTop(), init: top, update(S, u, k, X, t) { // the other enforcer: downward, then a hand rising from the floor like something growing
    const { c, e2 } = X, dn = ease(seg01(u, 0.6, 1.4)) - ease(seg01(u, 2.6, 3.2)), cr = ease(seg01(u, 3.0, 3.8)) - ease(seg01(u, 5.0, 6.6)), gr = ease2(seg01(u, 3.8, 6.6)), inn = ease(seg01(u, 3.0, 3.8)); room(S, X, t); S.kase.visible = true; S.kase.position.set(0.75, S.TY, -1.25);
    c.root.position.copy(CP); c.root.rotation.y = 0.5; pose(c, mix(P.stand(t), gaze(c, V(3, 1.5, 0.6)), { eye: P.hard }));
    const p = e2.root.position, ry = e2.root.rotation.y, F = V(p.x + Math.sin(ry) * 0.45 + Math.cos(ry) * 0.15, lerp(0.14, 1.45, gr), p.z + Math.cos(ry) * 0.45 - Math.sin(ry) * 0.15), g = gaze(e2, inn > 0.5 ? F : V(CP.x, 1.9, CP.z));
    pose(e2, mix(P.stand(t, 2), squat(0.5 * cr), g, { lean: 0.08 + 0.3 * cr, eye: { open: 1 + 0.1 * gr, lid: 0.1 }, armL: { sx: -0.75 * dn + Math.sin(u * 7) * 0.07 * dn, sz: 0.12, ex: -0.05 } })); staff(e2); e2.pole.position.x -= Math.cos(ry) * 0.4; e2.pole.position.z += Math.sin(ry) * 0.4; reachArm(e2, 'R', e2.pole.position.clone().add(V(0, 1.2, 0))); if (inn > 0) reachArm(e2, 'L', gripPos(e2, 'L').lerp(F, inn)); curl(e2, 'L', inn > 0 ? 1 - gr : [1, 0, 1]);
    cam2(S.cam, k, V(1.9, 1.8, -2.9), V(2.1, 1.4, -2.4), V(3.0, 0.95, 0.6), V(3.0, 0.9, 0.6), 38); } },
  '8d': { set: () => buildTop(), init: top, update(S, u, k, X, t) { // the brass key, the drawer, a jar packed with dry stalks. He looks tired
    const c = X.c, tk = ease2(seg01(u, 0.4, 1.6)), turn = ease(seg01(u, 1.7, 2.3)), pull = ease2(seg01(u, 2.6, 3.9)), back = ease2(seg01(u, 4.3, 5.3)), tired = ease(seg01(u, 5.0, 7.2)), a = tk - back, bend = tk - back * 0.6; room(S, X, t); S.slide(pull);
    c.root.position.copy(CP); c.root.rotation.y = 0; const jar = V(0.7, 0.93, -1.25 - 0.5 * pull); pose(c, mix(P.stand(t), squat(0.45 * bend), { lean: 0.15 + 0.3 * bend + 0.08 * tired, headPitch: 0.5 + 0.12 * tired - 0.25 * ease2(seg01(u, 5.3, 6.5)), eye: { open: 0.9 - 0.3 * tired, lid: 0.12 + 0.35 * tired, slope: 0.6 * tired } }));
    const kw = c.spine.localToWorld(X.k0.clone()).lerp(V(0.7, 0.77, -1.72 - 0.5 * pull), a); c.key.position.copy(c.spine.worldToLocal(kw.clone())); c.key.rotation.set(-PI / 2 * a, turn * 1.5 * a, 0);
    reachArm(c, 'R', gripPos(c, 'R').lerp(kw.clone().add(V(0, 0.03, -0.03)), clamp01(a * 3))); curl(c, 'R', 0.8); const up = ease2(seg01(u, 5.3, 6.5)); S.jar.position.set(0, 0.02 + 0.45 * up, -0.08 * up); reachArm(c, 'L', gripPos(c, 'L').lerp(jar.clone().add(V(0.1, -0.15 + 0.45 * up, -0.08 * up)), ease(seg01(u, 4.4, 5.3)))); curl(c, 'L', 0.5);
    cam2(S.cam, k, V(-0.6, 2.3, 1.0), V(0.05, 1.95, -0.25), V(0.75, 1.4, -2.3), V(0.72, 1.3, -2.15), 38); } },
  '8e': { set: () => buildTop(), init: top, update(S, u, k, X, t) { // he closes the drawer and points down, through the floor. Two enforcers leave. Harith watches them go
    S.jar.position.set(0, 0.02, 0); const { c, e1, e2, h } = X, cl = ease2(seg01(u, 0.2, 1.3)), pt = ease(seg01(u, 1.9, 2.7)), dn = ease2(seg01(u, 2.7, 3.2)); room(S, X, t); S.slide(1 - cl);
    c.root.position.copy(CP); c.root.rotation.y = 0.35 * pt; pose(c, mix(P.stand(t), squat(0.3 * (1 - cl)), gaze(c, pt > 0.5 ? V(3, 0.2 + 1.5 * (1 - dn), 0.6) : V(0.7, 0.9, -1.8)), { lean: 0.35 * (1 - cl) + 0.1 * dn, eye: P.hard, armL: { sx: -2.2 * pt * (1 - dn) - 0.55 * dn + Math.sin(u * 8) * 0.04 * dn * (1 - seg01(u, 3.2, 4.2)), sz: 0.2, ex: -0.9 * pt * (1 - dn) - 0.03 } })); curl(c, 'L', [1, 0, 1]);
    reachArm(c, 'R', gripPos(c, 'R').lerp(V(0.7, 0.8, -1.64 - 0.5 * (1 - cl)), 1 - ease(seg01(u, 1.3, 1.9))));
    [[e1, 3.6, 6.4, V(6.05, 0, 1.85)], [e2, 4.1, 6.7, V(6.05, 0, 2.15)]].forEach(([f, a, b, to]) => { if (u > a) { const from = f.root.position.clone(), r0 = f.root.rotation.y; go(f, from, to, seg01(u, a, b), { pose: { eye: P.hard } }); f.root.rotation.y = turnTo(r0, f.root.rotation.y, ease(seg01(u, a, a + 0.6))); } f.root.visible = u < b; });
    staff(e2); e2.pole.visible = e2.root.visible; const lk = u < 6.7 ? e2.root.position.clone().add(V(0, 1.6, 0)) : V(6.2, 1.5, 2); pose(h, mix(P.stand(t, 3), gaze(h, lk), { sideLean: 0.07, hipRoll: 0.05, legR: { hx: -0.28, kx: 0.5 }, eye: { open: 0.85, lid: 0.25, slope: 0.4 * seg01(u, 6.5, 7.5) } })); staff(h);
    cam2(S.cam, k, V(-4.6, 2.0, 4.4), V(-3.8, 1.7, 4.5), V(1.9, 1.3, 0.6), V(2.3, 1.2, 0.8), 40); } },
  // ---------- scene 9: bread ----------
  '9a': { set: () => buildBallast(), init(S) { return { z: S.add(cast('zayd')), st: stalk(S), rs: ring(S), ...home(S, true) }; }, update(S, u, k, X, t) { // Zayd holds the stalk up to a ring of tired figures. Eyes turn away
    S.lamps.userData.set(4, t); mat(S, X, t, { open: 0.8, lid: 0.25 }, 1); const z = X.z, rot = 1.25 * Math.sin(u * 0.8 - 0.5); z.root.position.copy(ZP); z.root.rotation.y = rot;
    pose(z, mix(P.stand(t), { lean: 0.06, headYaw: 0.45 * Math.cos(u * 0.8 - 0.5), eye: { open: 1.12 }, armL: { sx: -0.5, sz: 0.35, ex: -0.5 } })); reachArm(z, 'R', V(ZP.x + Math.sin(rot) * 0.42, 1.82, ZP.z + Math.cos(rot) * 0.42)); curl(z, 'R', 1); hold(X.st, z);
    ringPose(X.rs, t, X.st.position.clone().add(V(0, 0.4, 0)), i => ease(seg01(u, 1.6 + ORD[i] * 0.62, 2.6 + ORD[i] * 0.62)));
    cam2(S.cam, k, V(2.7, 2.8, 7.3), V(1.8, 2.2, 6.2), V(1.0, 1.2, 2.2), V(1.0, 1.25, 2.2), 38); } },
  '9b': { set: () => buildBallast(), init(S) { const sd = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), M('#8fd060', { emissive: '#4c9a2a', emissiveIntensity: 1, metalness: 0 })); S.sc.add(sd); return { z: S.add(cast('zayd')), o: S.add(cast('old')), sd, st: stalk(S), rs: ring(S), ...home(S, true) }; }, update(S, u, k, X, t) { // an old woman pushes through, takes the stalk, rubs a seed and holds it to her eyes
    S.lamps.userData.set(4, t); mat(S, X, t, { open: 0.8, lid: 0.25 }, 1); const { z, o, st } = X, take = ease2(seg01(u, 2.0, 2.8)), got = ease2(seg01(u, 2.8, 3.6)), rub = ease(seg01(u, 3.3, 3.9)), lf = ease2(seg01(u, 5.0, 6.2)), see = ease(seg01(u, 6.0, 6.8)), psh = ease(seg01(u, 0.3, 1.0));
    ringPose(X.rs, t, ZP, () => 1, i => i === 5 ? V(0.1 * psh, 0, 0.55 * psh) : i === 4 ? V(0, 0, -0.3 * psh) : i === 6 ? V(-0.6, 0, 0.2) : V(0, 0, 0));
    const po = go(o, V(ZP.x - 2.9, 0, ZP.z - 0.5), V(ZP.x - 0.95, 0, ZP.z + 0.15), seg01(u, 0, 1.9), { t }); o.root.rotation.y = lerp(o.root.rotation.y, 0.55, ease2(seg01(u, 4.8, 5.8)));
    z.root.position.copy(ZP); z.root.rotation.y = -1.1; const zh = V(ZP.x - 0.45, 1.3, ZP.z + 0.1); pose(z, mix(P.stand(t), gaze(z, o.root.position.clone().add(V(0, 1.35, 0))), { eye: { open: 1.05 } })); reachArm(z, 'R', zh.clone().lerp(gripPos(z, 'R'), ease(seg01(u, 3.0, 4.0)))); curl(z, 'R', 1 - got);
    const fw = V(Math.sin(o.root.rotation.y), 0, Math.cos(o.root.rotation.y)), oh = o.spine.localToWorld(V(0.14, 0.28, 0.34)), lp = zh.clone().lerp(oh, got); pose(o, mix(po, gaze(o, lf > 0.5 ? o.root.position.clone().addScaledVector(fw, 2).setY(1.5) : lp.clone().add(V(0, 0.3, 0))), { eye: { open: lerp(0.7, 1.25, see), lid: 0.3 * (1 - see) }, lean: 0.08 * (1 - lf) }));
    reachArm(o, 'L', gripPos(o, 'L').lerp(lp, take)); curl(o, 'L', take); if (u < 2.8) hold(st, z); else hold(st, o, 'L'); const head = st.position.clone().add(V(0, 0.62, 0)), hw = new THREE.Vector3(); o.head.getWorldPosition(hw);
    const eyeP = hw.addScaledVector(fw, 0.3), rp = head.clone().add(V(0, Math.sin(u * 9) * 0.025, Math.cos(u * 9) * 0.02)).lerp(eyeP, lf); reachArm(o, 'R', gripPos(o, 'R').lerp(rp, rub)); curl(o, 'R', [0.2, 0.9, 0.9]); X.sd.visible = u > 5.0; X.sd.position.copy(gripPos(o, 'R')).add(V(0, -0.11, 0.02));
    cam2(S.cam, k, V(1.0, 1.5, 4.6), V(0.7, 1.45, 4.2), V(0.5, 1.2, 2.3), V(0.35, 1.25, 2.3), 38); } },
  '9c': { set: () => buildBallast(), update(S, u, k, X, t) { S.lamps.userData.set(4, t); // the wall lamps: four
    cam2(S.cam, k, V(-2.8, 1.9, 4.2), V(-3.6, 2.15, 3.0), V(-6.8, 2.3, 0.6), V(-6.8, 2.3, 1.1), 34); } },
  '9d': { set: () => buildBallast(), init(S) { const hole = new THREE.Mesh(new THREE.CircleGeometry(1.1, 32), new THREE.MeshBasicMaterial({ color: '#4a2c12' })); hole.position.set(0, 1.45, -34.93); const wl = new THREE.PointLight('#ffae5a', 0, 10, 1.4); wl.position.set(0, 1.6, -34.2); const cl = new THREE.PointLight('#8fc8cc', 8, 12, 1.3); cl.position.set(0.5, 2.6, -31); S.sc.add(hole, wl, cl); return { wl, es: [1.04, 1.0].map(s => S.add(cast('enforcer', { s }))) }; }, update(S, u, k, X, t) { // far down the deck a hatch wheel turns and two poles come through
    S.lamps.userData.set(4, t); const sw = ease2(seg01(u, 1.1, 2.1)) * 1.45; S.door.userData.wheel.rotation.z = ease(seg01(u, 0, 1.3)) * 5; X.wl.intensity = 9 * sw; S.door.rotation.y = -sw; S.door.position.set(-1.15 + 1.15 * Math.cos(sw), 1.45, -34.8 + 1.15 * Math.sin(sw));
    X.es.forEach((f, i) => { const x = i ? 0.45 : -0.4; go(f, V(x, 0, -37.2 - i * 0.5), V(x * 1.9, 0, -32.4 - i * 0.5), seg01(u, 1.7, D + 0.4), { pose: { eye: P.hard, lean: 0.15 } }); staff(f); f.pole.rotation.set(0.42, 0, 0); f.pole.position.z -= 0.45; });
    cam2(S.cam, k, V(1.7, 1.2, -25), V(1.0, 1.4, -28.2), V(0, 1.5, -34.8), V(0, 1.4, -34.2), 38); } },
  '9e': { set: () => buildBallast(), init(S) { const l = new THREE.PointLight('#8fc8cc', 9, 9, 1.2); l.position.set(0.6, 2.3, 3.6); S.sc.add(l); const z = S.add(cast('zayd')); leaf(z); return { z, o: S.add(cast('old')), rs: ring(S), ...home(S, true) }; }, update(S, u, k, X, t) { // Zayd sees them. He looks up: the ceiling, the pipes, the decks above
    S.lamps.userData.set(4, t); mat(S, X, t, { open: 0.8, lid: 0.25 }, 1); const { z, o } = X, see = ease(seg01(u, 0.4, 1.0)), up = ease2(seg01(u, 3.0, 4.6)), far = V(0, 1.5, -34);
    ringPose(X.rs, t, far, () => 0, i => i === 2 ? V(0.5, 0, -0.3) : i === 3 ? V(0, 0, -0.6) : V(0, 0, 0)); o.root.position.set(ZP.x - 0.95, 0, ZP.z + 0.15); o.root.rotation.y = 1.3; pose(o, mix(P.stand(t, 5), gaze(o, far)));
    z.root.position.copy(ZP); z.root.rotation.y = 2.85; pose(z, mix(P.stand(t), { headYaw: -0.9 * (1 - see) + Math.sin(u * 0.9) * 0.2 * up, headPitch: 0.1 * (1 - see) - 0.72 * up, lean: -0.06 * up, eye: { open: 1.18 - 0.1 * up }, armL: { sx: 0.05, sz: 0.2, ex: -0.35 } }));
    cam2(S.cam, k, V(1.45, 1.3, 0.75), V(1.4, 0.85, 0.9), V(1.0, 1.4, 2.2), V(1.0, 1.42, 2.2), 46); } },
  '9f': { set: () => buildBallast(), init(S) { const l = new THREE.PointLight('#8fc8cc', 6, 8, 1.3); l.position.set(-5.0, 2.5, 9.8); S.sc.add(l); const z = S.add(cast('zayd')); leaf(z); return { z, o: S.add(cast('old')), rs: ring(S), ...home(S, true) }; }, update(S, u, k, X, t) { // rope over his shoulder, into the flooded dark between the ribs, toward a ladder nobody uses
    S.lamps.userData.set(4, t); mat(S, X, t, { open: 0.8, lid: 0.25 }, 1); const { z, o } = X, hitch = ease(seg01(u, 0.2, 0.8)) - ease(seg01(u, 1.2, 1.8));
    const pz = go(z, ZP, V(-3.1, 0, 9.2), seg01(u, 1.1, D + 0.7), { t }); pose(z, mix(pz, { lean: 0.14, eye: P.hard })); reachArm(z, 'R', gripPos(z, 'R').lerp(z.spine.localToWorld(V(-0.05, 0.5, 0.16)), hitch)); curl(z, 'R', hitch);
    ringPose(X.rs, t, V(0, 1.5, -34), () => 0); o.root.position.set(ZP.x - 0.95, 0, ZP.z + 0.15); o.root.rotation.y = 1.3; pose(o, mix(P.stand(t, 5), gaze(o, z.root.position.clone().add(V(0, 1.5, 0)))));
    cam2(S.cam, k, V(1.9, 1.6, 1.2), V(1.3, 1.7, 3.6), V(0.9, 1.2, 2.6), V(-4.4, 1.5, 9.0), 38); } },
});
