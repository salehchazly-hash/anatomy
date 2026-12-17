// Chapter 1 - The Shore (scenes 1-5). One entry per shot in script.txt; u = seconds into the shot, k = 0..1.
import { play, V, D, cast, pose, P, mix, staff, cam2, go, gaze, face, curl, seg01, ease, ease2, lerp, clamp01, reachArm, makeStalk, makeCup, makeVial, makeCase, makeLantern2, ropeSeg, link, lieSide, hide, gripPos, shake, rng, THREE } from '../lev.js';
import { buildShore, buildRuin, buildNest, buildBallast, buildMid, SHIP } from '../sets.js';

const crew = (S, n = 5) => { const z = cast('zayd'), h = cast('harith'), rs = [0.93, 0.9, 0.97, 0.88, 0.95].slice(0, n).map(s => cast('runner', { s })); S.add(z, h, ...rs); return { z, h, rs, all: [z, ...rs] }; };
const lamp = f => { const l = makeLantern2(0.9); f.limbs.L.grip.add(l); return l; };
const carry = f => { const c = makeCase(); c.rotation.set(0, Math.PI / 2, Math.PI / 2); c.position.set(0, -0.12, 0); c.scale.setScalar(0.8); f.limbs.L.grip.add(c); return c; };
const leaf = f => { const s = makeStalk(true, 0.3); s.position.set(0.06, -0.02, 0.24); s.rotation.z = 0.75; f.coil.add(s); return s; };
// the swarm, T seconds after it breaks out of the dunes; it stops at the water
const R = rng(77), BUG = Array.from({ length: 160 }, () => ({ x: -42 + R() * 74, z: -44 - R() * 14, v: 5.5 + R() * 3, d: R() * 2.2, w: R() * 6.3 }));
function swarm(S, T, n = 140, t = T) { for (let i = 0; i < n; i++) { const b = BUG[i], a = Math.max(0, T - b.d), stop = -0.8 - (i % 6) * 0.7, z = Math.min(stop, b.z + b.v * a), run = z < stop ? 1 : 0.25, x = b.x + (z - b.z) * 0.45 + Math.sin(t * 2 + b.w) * 0.4; S.bugs.userData.place(i, x, S.ground(x, z) - 0.6 * (1 - clamp01(a * 2.5)), z, 0.42 + Math.sin(t * 3 + b.w) * 0.25, (z * 5 + t * 7 * (1 - run) + b.w), 0.85 + (i % 5) * 0.08); } S.bugs.userData.done(T > 0 ? n : 0); }
const SHIPV = 2; // metres a second, along +x

play({
  // ---------- scene 1: four hundred breaths ----------
  '1a': { set: () => buildShore(), init: S => crew(S), update(S, u, k, X, t) { // black; the hatch drops into the surf; the six come out
    const sx = -14 + u * SHIPV; S.shipX(sx); S.hatches[0].userData.open(ease(seg01(u, 1.1, 1.9)) - 0.05 * Math.sin(seg01(u, 1.9, 2.5) * Math.PI)); S.st.grade.uniforms.fade.value = 1 - seg01(u, 0, 1.0);
    X.all.forEach((f, i) => { const a = V(sx + (i % 2 ? 0.7 : -0.7), 0, 37.6), b = V(sx - 3 + i * 0.6, 0, 24 - i); go(f, a, b, seg01(u, 2.1 + i * 0.35, 2.1 + i * 0.35 + 5), { run: true, ground: (x, z) => Math.max(S.ground(x, z), z > 33.9 ? 0.1 : -9) }); f.root.visible = u > 2.1 + i * 0.35; }); hide(X.h);
    cam2(S.cam, k, V(sx + 9, 0.9, 27), V(sx + 5, 1.5, 24), V(sx, 1.6, 37), V(sx - 1, 1.0, 33)); if (u > 1.85 && u < 2.3) shake(S.cam, t, 0.04); } },
  '1b': { set: () => buildShore(), init: S => crew(S), update(S, u, k, X, t) { // six figures run up the beach, low and fast
    S.shipX(-6 + u * SHIPV); S.hatches[0].userData.open(1); const c = V(0, 0, lerp(-1, -21, k));
    X.all.forEach((f, i) => go(f, V(-4 + i * 1.6, 0, 2 - (i % 3) * 1.6), V(-5 + i * 1.7, 0, -20 - (i % 3) * 2), k, { run: true, ground: S.ground, ph: i * 1.3, pose: { lean: 0.42 } }));
    X.h.root.position.set(3.5, S.ground(3.5, 1), 1); X.h.root.rotation.y = Math.PI; pose(X.h, P.stand(t)); staff(X.h); S.focus(c);
    cam2(S.cam, k, V(15, 1.0, -3), V(13, 1.5, -17), V(0, 1.3, -4), V(-1, 1.2, -19)); } },
  '1c': { track: false, set: () => buildShore(), init: S => crew(S, 2), update(S, u, k, X, t) { // close on Zayd's eyes; his hand taps each breath against the rope
    S.shipX(10 + u * SHIPV); const z = X.z; z.root.position.set(0, S.ground(0, -22), -22); z.root.rotation.y = Math.PI - 0.25; const br = Math.sin(t * 5.2);
    pose(z, mix(P.stand(t), { lean: 0.22, bob: -0.05 + br * 0.012, twist: br * 0.02, headYaw: Math.sin(t * 1.3) * 0.35, headPitch: -0.05, eye: { open: 1.08, lid: 0.05 }, armL: { sx: -0.2, sz: 0.2, ex: -0.5 } }));
    const tap = Math.max(0, Math.sin(t * 5.2)) * 0.035; reachArm(z, 'R', z.spine.localToWorld(V(0.06, 0.4, 0.2 + tap))); curl(z, 'R', [0.9, 0.1, 0.9]);
    X.rs.forEach((f, i) => go(f, V(3 + i * 2, 0, -14), V(1 + i * 3, 0, -30), k * 0.9 + 0.1, { run: true, ground: S.ground, ph: i * 2 })); hide(X.h); S.focus(z.root.position);
    const hp = new THREE.Vector3(); z.head.getWorldPosition(hp); cam2(S.cam, k, hp.clone().add(V(-0.7, -0.05, -2.3)), hp.clone().add(V(-0.3, 0.02, -1.6)), hp, hp, 30); } },
  '1d': { track: false, set: () => buildShore(), init: S => crew(S), update(S, u, k, X, t) { // far up the beach the sand begins to shiver
    S.shipX(22 + u * SHIPV); S.shiver(ease(seg01(u, 1.2, D)) * 1.0, t); hide(X.h);
    X.all.forEach((f, i) => go(f, V(-2 - i * 0.8, 0, -22 - (i % 2)), V(-12 - i * 0.3, 0, -27 - (i % 3) * 0.6), k, { run: true, ground: S.ground, ph: i * 1.3 }));
    cam2(S.cam, k, V(12, 0.35 + S.ground(12, -27), -27), V(9, 0.6 + S.ground(9, -29), -29), V(0, 1.4, -34), V(-6, 1.6, -33), 34); } },
  // ---------- scene 2: the ship that never stops ----------
  '2a': { set: () => buildShore({ fog: 0.009 }), update(S, u, k, X, t) { S.shipX(-90 + u * SHIPV * 4); S.hatches[0].userData.open(0); S.hatches[1].userData.open(0);
    cam2(S.cam, k, V(-70, 3, -10), V(-64, 9, -16), V(20, 12, 60), V(40, 9, 60), 44); } },
  '2b': { set: () => buildShore(), init: S => crew(S), update(S, u, k, X, t) { // Harith points them inland and does not run himself
    S.shipX(30 + u * SHIPV); const h = X.h; h.root.position.set(2, S.ground(2, -9), -9); h.root.rotation.y = Math.PI + 0.2; const up = ease(seg01(u, 0.3, 1.2)) - ease(seg01(u, D - 1.6, D - 0.6));
    pose(h, mix(P.stand(t), { armL: { sx: -1.45 * up, sz: 0.1, ex: -0.15 }, eye: P.hard, headYaw: lerp(0.35, -0.3, ease(seg01(u, 1.5, D))) })); curl(h, 'L', [1, 0, 1]); staff(h);
    X.all.forEach((f, i) => go(f, V(-3 + i * 1.7, 0, -3 + (i % 2) * 2), V(-9 + i * 1.2, 0, -26 - (i % 2) * 2), seg01(u, -0.5 + i * 0.25, D + 0.8), { run: true, ground: S.ground, ph: i })); S.focus(h.root.position);
    cam2(S.cam, k, V(0.2, 1.3, -14.5), V(-1.2, 1.7, -13.2), V(2, 1.75, -9), V(2, 1.8, -9), 34); } },
  '2c': { set: () => buildShore({ fog: 0.008 }), update(S, u, k, X, t) { const sx = -40 + u * SHIPV; S.shipX(sx); S.hatches[1].userData.open(1); const hx = sx + SHIP.hatchB; // the second hatch, far along, the rope trailing
    cam2(S.cam, k, V(hx - 46, 1.6, 12), V(hx - 34, 2.2, 16), V(hx - 4, 1.5, 36), V(hx - 6, 1.2, 35), 24); } },
  '2d': { set: () => buildShore(), init: S => crew(S, 3), update(S, u, k, X, t) { S.shipX(40 + u * SHIPV); const z = X.z, turn = ease(seg01(u, 0.4, 1.6)) - ease(seg01(u, D - 1.2, D - 0.2)); // Zayd looks back at the ship
    const pz = go(z, V(-9, 0, -22), V(-12.5, 0, -27.5), k, { ground: S.ground }); pose(z, mix(pz, { headYaw: -1.15 * turn, twist: -0.35 * turn, eye: { open: 1, lid: 0.12 * turn } })); hide(X.h);
    hide(...X.rs); S.focus(z.root.position);
    const gy = z.root.position.y; cam2(S.cam, k, V(-13.5, gy + 1.5, -29.5), V(-14.8, gy + 1.6, -30.8), V(-9.4, gy + 1.5, -22.6), V(-12.3, gy + 1.5, -27.3), 34); } },
  // ---------- scene 3: twelve vials ----------
  '3a': { set: () => buildRuin(), init(S) { const z = cast('zayd'); S.add(z); return { z, l: lamp(z) }; }, update(S, u, k, X, t) { // he comes in with his lamp
    const pz = go(X.z, V(0.3, 0, 4.4), V(-0.5, 0, -0.7), ease(seg01(u, 0, D * 0.62)), { t }); pose(X.z, mix(pz, { armL: { sx: -0.85, sz: 0.25, ex: -0.7 }, headYaw: Math.sin(u * 0.9) * 0.5, eye: P.wide })); curl(X.z, 'L', 0.9);
    cam2(S.cam, k, V(3.3, 2.0, 0.2), V(2.7, 1.6, -0.6), V(0.2, 1.4, -1.2), V(-0.4, 1.2, -1.5), 44); } },
  '3b': { set: () => buildRuin(), init(S) { const z = cast('zayd'); S.add(z); const l = makeLantern2(0.9); l.position.set(0.02, S.tableY + 0.2, -1.78); S.sc.add(l); return { z }; }, update(S, u, k, X, t) { // the case opens: twelve vials
    const z = X.z, a = ease2(seg01(u, 1.2, 3.0)) * 1.75; z.root.position.set(-0.6, 0, -0.78); z.root.rotation.y = Math.PI; pose(z, mix(P.stand(t), { lean: 0.3, headPitch: 0.5, eye: P.wide })); S.kase.userData.lid.rotation.x = -a;
    const y = 0.012 * Math.cos(a) + 0.166 * Math.sin(a), zz = -0.012 * Math.sin(a) + 0.166 * Math.cos(a); reachArm(z, 'R', V(-0.72, S.tableY + 0.07 + y, -1.68 + zz + 0.03)); reachArm(z, 'L', V(-0.3, S.tableY + 0.06, -1.5)); curl(z, 'R', 0.5);
    cam2(S.cam, k, V(0.25, 1.85, -0.25), V(-0.1, 1.6, -0.6), V(-0.6, 0.95, -1.6), V(-0.6, 0.95, -1.6), 32); } },
  '3c': { set: () => buildRuin(), init(S) { const z = cast('zayd'); S.add(z); const l = makeLantern2(0.9); l.position.set(0.02, S.tableY + 0.2, -1.78); S.sc.add(l); const v = makeVial(); v.scale.setScalar(1.25); S.sc.add(v); S.kase.userData.lid.rotation.x = -1.75; S.kase.userData.vials[4].visible = false; return { z, v }; }, update(S, u, k, X, t) { // he lifts one to the light
    const z = X.z, up = ease2(seg01(u, 0.3, 2.2)); z.root.position.set(-0.6, 0, -0.78); z.root.rotation.y = Math.PI; const hp = V(lerp(-0.7, -0.42, up), lerp(1.0, 1.42, up), lerp(-1.5, -1.12, up));
    pose(z, mix(P.stand(t), { lean: lerp(0.3, 0.1, up), headPitch: lerp(0.5, 0.05, up), headYaw: -0.2 * up, eye: { open: 1.1 } })); reachArm(z, 'R', hp); curl(z, 'R', 0.85); X.v.position.copy(gripPos(z, 'R')).add(V(0, -0.02, -0.03)); X.v.rotation.z = Math.sin(t * 2) * 0.05;
    cam2(S.cam, k, V(-2.5, 1.3, -2.4), V(-2.0, 1.42, -2.1), V(-0.5, 1.35, -1.0), V(-0.48, 1.45, -1.0), 30); } },
  '3d': { set: () => buildBallast({ memory: 1 }), init(S) { const m = cast('maryam', { rim: '#ffc27a' }); S.add(m); const c = makeCup(); c.position.set(4.45, S.mat.y, 2.5); S.sc.add(c); return { m }; }, update(S, u, k, X, t) { // Maryam, on her mat
    lieSide(X.m, 4.0, S.mat.y, 2, { eye: { open: 0.55, lid: 0.45 + 0.1 * Math.sin(t * 0.8) }, headYaw: 0.5 }); S.lamps.userData.set(8, t); S.focus(S.mat);
    cam2(S.cam, k, V(3.4, 1.0, 4.4), V(3.9, 0.8, 3.9), V(4.7, 0.5, 2), V(4.8, 0.5, 2), 32); } },
  '3e': { set: () => buildRuin(), init(S) { const z = cast('zayd'); S.add(z); const l = makeLantern2(0.9); l.position.set(0.02, S.tableY + 0.2, -1.78); S.sc.add(l); const v = makeVial(); v.scale.setScalar(1.25); S.sc.add(v); S.kase.userData.lid.rotation.x = -1.75; S.kase.userData.vials[4].visible = false; return { z, v }; }, update(S, u, k, X, t) { // over his shoulder: nobody. His hand closes on the vial
    const z = X.z, turn = ease(seg01(u, 0.3, 1.3)) - ease(seg01(u, 2.6, 3.4)), cl = ease(seg01(u, 3.2, 4.4)); z.root.position.set(-0.6, 0, -0.78); z.root.rotation.y = Math.PI;
    pose(z, mix(P.stand(t), { lean: 0.1, headYaw: 1.2 * turn, twist: 0.4 * turn, headPitch: 0.35 * cl, eye: { open: 1.1 - 0.2 * cl, lid: 0.25 * cl } })); reachArm(z, 'R', V(-0.45, lerp(1.42, 1.18, cl), lerp(-1.12, -1.0, cl))); curl(z, 'R', lerp(0.6, 1, cl)); X.v.position.copy(gripPos(z, 'R')).add(V(0, -0.02, -0.03)); X.v.visible = cl < 0.7;
    cam2(S.cam, k, V(-1.9, 1.45, -2.5), V(-1.5, 1.5, -2.25), V(-0.4, 1.4, -0.7), V(-0.5, 1.35, -0.9), 32); } },
  '3f': { set: () => buildRuin(), init(S) { const z = cast('zayd'); S.add(z); const l = makeLantern2(0.9); l.position.set(0.02, S.tableY + 0.2, -1.78); S.sc.add(l); return { z }; }, update(S, u, k, X, t) { // back in its slot; he counts along the row; he locks the case
    const z = X.z, put = ease2(seg01(u, 0.2, 1.3)), cnt = seg01(u, 1.6, D - 1.9), shut = ease2(seg01(u, D - 1.7, D - 0.5)), a = 1.75 * (1 - shut); z.root.position.set(-0.6, 0, -0.78); z.root.rotation.y = Math.PI;
    S.kase.userData.lid.rotation.x = -a; S.kase.userData.vials[4].visible = put > 0.9; pose(z, mix(P.stand(t), { lean: 0.3, headPitch: 0.5, eye: { open: 1 } }));
    const step = Math.min(11, Math.floor(cnt * 12)), fx = -0.6 + (step - 5.5) * 0.047, dip = Math.abs(Math.sin(cnt * 12 * Math.PI)) * 0.03; const y = 0.012 * Math.cos(a) + 0.166 * Math.sin(a), zz = -0.012 * Math.sin(a) + 0.166 * Math.cos(a);
    const tgt = shut > 0 ? V(-0.72, S.tableY + 0.08 + y, -1.68 + zz + 0.03) : put < 1 ? V(lerp(-0.45, -0.6 - 1.5 * 0.047, put), lerp(1.2, S.tableY + 0.2, put), lerp(-1.0, -1.58, put)) : V(fx, S.tableY + 0.19 - dip, -1.57); reachArm(z, 'R', tgt); curl(z, 'R', put < 1 ? 0.9 : shut > 0 ? 0.5 : [1, 0, 1]); reachArm(z, 'L', V(-0.3, S.tableY + 0.06, -1.5));
    cam2(S.cam, k, V(-0.15, 1.7, -0.45), V(0.2, 1.8, -0.3), V(-0.6, 0.95, -1.6), V(-0.6, 0.95, -1.6), 30); } },
  '3g': { set: () => buildRuin(), init(S) { const z = cast('zayd'), h = cast('harith'); S.add(z, h); const l = makeLantern2(0.9); l.position.set(0.02, S.tableY + 0.2, -1.78); S.sc.add(l); return { z, h }; }, update(S, u, k, X, t) { // in the doorway, unseen, Harith
    const z = X.z, h = X.h; z.root.position.set(-0.6, 0, -0.78); z.root.rotation.y = Math.PI; pose(z, mix(P.stand(t), { lean: 0.25, headPitch: 0.45 })); reachArm(z, 'R', V(-0.6, S.tableY + 0.1, -1.5)); reachArm(z, 'L', V(-0.3, S.tableY + 0.06, -1.5));
    h.root.position.set(0.85, 0, 3.3); h.root.rotation.y = Math.PI + 0.15; const g = u < D * 0.55 ? gaze(h, V(-0.6, 0.95, -1.6)) : gaze(h, V(-0.6, 1.6, -0.8)); pose(h, mix(P.stand(t), g, { eye: P.hard })); staff(h);
    cam2(S.cam, k, V(-2.6, 1.55, -2.9), V(-2.1, 1.6, -2.2), V(0.5, 1.5, 3), V(0.7, 1.7, 3.2), 34); } },
  // ---------- scene 4: the fall ----------
  '4a': { track: false, set: () => buildShore(), init(S) { const c = crew(S); c.k = carry(c.z); return c; }, update(S, u, k, X, t) { // past four hundred: nothing on the dunes. They sprint anyway
    S.shipX(-150 + u * SHIPV); S.hatches[1].userData.open(1); hide(X.h); X.all.forEach((f, i) => go(f, V(-8 + i * 1.5, 0, -14 + (i % 3) * 1.5), V(20 + i * 1.6, 0, -9 + (i % 3) * 1.5), k, { run: true, ground: S.ground, ph: i * 1.1 })); S.focus(V(lerp(-4, 24, k), 0, -12));
    cam2(S.cam, k, V(8, 1.2, -1), V(30, 1.7, -2), V(-6, 1.6, -13), V(22, 1.6, -11), 40); } },
  '4b': { set: () => buildShore({ bugs: 160 }), update(S, u, k, X, t) { S.shipX(-130 + u * SHIPV); S.shiver(1 - seg01(u, 1.2, 2.5), t); swarm(S, u - 1.0); // the sand lifts like a wave
    cam2(S.cam, k, V(3, 1.5, -21), V(7, 1.9, -12), V(-4, 3.5, -46), V(-1, 1.6, -30), 40); if (u > 1 && u < 2.2) shake(S.cam, t, 0.02); } },
  '4c': { set: () => buildRuin(), init(S) { const h = cast('harith'); S.add(h); S.kase.visible = false; return { h }; }, update(S, u, k, X, t) { const h = X.h, f = ease2(seg01(u, 1.5, 1.85)); // Harith's leg goes through the floor
    const pz = go(h, V(-0.4, 0, -0.6), V(1.5, 0, 1.6), seg01(u, 0, 1.5), { run: true }); S.hole.visible = u > 1.5; h.root.position.y = -0.78 * f; h.root.rotation.y = lerp(h.root.rotation.y, 0.5, f);
    pose(h, f > 0 ? { lean: 0.5, legR: { hx: 0.1, kx: 0.1 }, legL: { hx: -1.6, kx: 1.9 }, armL: { sx: -1.2, sz: 0.5, ex: -0.4 }, armR: { sx: -1.0, sz: 0.6, ex: -0.5 }, headPitch: -0.2, eye: P.wide } : pz); h.pole.position.set(2.3, 0.03, 0.4 + f * 0.6); h.pole.rotation.set(0, 0.4, lerp(0.2, Math.PI / 2, f));
    cam2(S.cam, k, V(3.3, 0.7, -0.6), V(3.1, 1.0, 0.1), V(1.0, 1.0, 0.8), V(1.6, 0.5, 1.7), 40); if (u > 1.5 && u < 2.1) shake(S.cam, t, 0.035); } },
  '4d': { set: () => buildShore({ bugs: 160 }), init: S => crew(S), update(S, u, k, X, t) { const sx = -118 + u * SHIPV; S.shipX(sx); S.hatches[1].userData.open(1); hide(X.h, X.z); swarm(S, u + 2.5); // the others do not look back
    X.rs.forEach((f, i) => go(f, V(24 + i * 1.5, 0, -8 + (i % 2) * 2), V(sx + SHIP.hatchB - 12 + i * 1.5, 0, 30 - i * 1.2), seg01(u, -0.3, D + 1.5 + i * 0.5), { run: true, ground: S.ground, ph: i * 1.1 }));
    cam2(S.cam, k, V(20, 1.5, -12), V(26, 2.3, -7), V(34, 1, 22), V(36, 1, 28), 40); } },
  '4e': { set: () => buildShore({ bugs: 160 }), init(S) { const c = crew(S, 0); c.k = carry(c.z); return c; }, update(S, u, k, X, t) { const sx = -106 + u * SHIPV; S.shipX(sx); S.hatches[1].userData.open(1); hide(X.h); swarm(S, u + 3.2); // ten steps from the rope, he stops
    const z = X.z, pz = go(z, V(30, 0, -6), V(35, 0, 3), ease(seg01(u, -0.5, 1.4)), { run: true, ground: S.ground, t }); const back = ease2(seg01(u, 3.0, 4.6));
    pose(z, mix(pz, { headYaw: u < 1.4 ? 0 : lerp(lerp(0.25, -0.55, ease(seg01(u, 1.5, 2.8))), 1.25, back), twist: 0.5 * back, eye: P.wide, lean: 0.1 })); S.focus(z.root.position);
    cam2(S.cam, k, V(38.5, 1.3, 9), V(37.6, 1.5, 6.6), V(34, 1.5, 0), V(35, 1.55, 3), 34); } },
  '4f': { set: () => buildRuin(), init(S) { const z = cast('zayd'), h = cast('harith'); S.add(z, h); S.kase.visible = false; S.hole.visible = true; z.coil.visible = false; const r1 = ropeSeg(), r2 = ropeSeg(); S.sc.add(r1, r2); return { z, h, r1, r2 }; }, update(S, u, k, X, t) { const { z, h } = X, thrown = seg01(u, 2.0, 2.6), haul = seg01(u, 3.0, D); // back for him: the coil over the beam, and haul
    const pz = go(z, V(0.4, 0, 4.6), V(0.2, 0, 0.6), ease(seg01(u, 0.2, 1.8)), { run: true, t }); if (u > 1.8) { z.root.rotation.y = 0.9; const pl = Math.sin(haul * Math.PI * 5); pose(z, { lean: -0.2 - 0.1 * pl, bob: -0.18, legL: { hx: -0.5, kx: 0.7 }, legR: { hx: 0.35, kx: 0.5 }, headPitch: -0.3, eye: P.hard }); const hp = V(0.45, 1.55 - 0.25 * (pl * 0.5 + 0.5), 0.95); reachArm(z, 'R', hp); reachArm(z, 'L', hp.clone().add(V(0, 0.22, 0))); curl(z, 'R', 1); curl(z, 'L', 1); } else pose(z, pz);
    h.root.position.set(1.5, -0.78 + 0.5 * ease(haul), 1.6); h.root.rotation.y = -1.2; pose(h, { lean: 0.3, legR: { hx: 0.1, kx: 0.1 }, legL: { hx: -1.5, kx: 1.8 }, armL: { sx: -1.0, sz: 0.5, ex: -0.6 }, headPitch: -0.4, eye: P.wide }); const top = V(1.0, S.beam.y + 0.1, 1.2), hg = V(1.35, 1.15 + 0.5 * ease(haul), 1.5); reachArm(h, 'R', hg); curl(h, 'R', 1); h.pole.position.set(2.3, 0.03, 1.0); h.pole.rotation.set(0, 0.4, Math.PI / 2);
    X.r1.visible = X.r2.visible = thrown > 0; if (thrown > 0) { link(X.r1, gripPos(z, 'R'), top); link(X.r2, top, top.clone().lerp(gripPos(h, 'R'), thrown)); }
    cam2(S.cam, k, V(-2.8, 1.1, -0.9), V(-2.0, 1.5, 0.1), V(0.6, 1.5, 2.0), V(1.0, 1.5, 1.3), 40); } },
  '4g': { set: () => buildRuin(), init(S) { const z = cast('zayd'), h = cast('harith'); S.add(z, h); S.kase.visible = false; S.hole.visible = true; z.coil.visible = false; return { z, h }; }, update(S, u, k, X, t) { const { z, h } = X, f = seg01(u, 0.9, 2.2), dy = -6 * f * f; // the floor gives way under both of them
    S.hole.scale.setScalar(1 + ease(seg01(u, 0.7, 1.1)) * 4.5); z.root.position.set(0.3, dy, 0.9); z.root.rotation.set(-0.9 * f, 0.9, 0); pose(z, { armL: { sx: -2.2, sz: 0.7 }, armR: { sx: -2.4, sz: 0.6 }, legL: { hx: -0.8, kx: 1.2 }, legR: { hx: 0.3, kx: 0.6 }, eye: P.wide });
    h.root.position.set(1.5, -0.28 + dy, 1.6); h.root.rotation.set(0.7 * f, -1.2, 0); pose(h, { armL: { sx: -2.0, sz: 0.8 }, armR: { sx: -2.5, sz: 0.5 }, legL: { hx: -1.2, kx: 1.4 }, eye: P.wide }); h.pole.visible = false;
    cam2(S.cam, k, V(-2.0, 1.6, 0.1), V(-1.2, 2.3, 0.6), V(0.9, 1.0, 1.3), V(0.9, -0.5, 1.3), 40); if (u > 0.5 && u < 1.6) shake(S.cam, t, 0.05); S.st.grade.uniforms.fade.value = seg01(u, 1.7, 2.6); } },
  // ---------- scene 5: the last line ----------
  '5a': { set: () => buildNest(), init(S) { const z = cast('zayd'), h = cast('harith'); S.add(z, h); h.pole.visible = false; return { z, h }; }, update(S, u, k, X, t) { const { z, h } = X, up = ease2(seg01(u, 2.5, D)); // a nest: hundreds of shells, empty, dry
    z.root.position.set(-1.9, S.ground(-1.9, 1.2), 1.2); z.root.rotation.y = 1.9; pose(z, mix(P.crouch(z), { lean: lerp(1.1, 0.4, up), headPitch: lerp(0.5, -0.1, up), headYaw: Math.sin(u * 0.8) * 0.5 * up, eye: { open: lerp(0.3, 1.1, up) }, armL: { sx: -0.9, sz: 0.3, ex: -0.8 }, armR: { sx: -0.9, sz: 0.3, ex: -0.8 } }));
    h.root.position.set(-2.7, S.ground(-2.7, -0.5), -0.5); h.root.rotation.y = 1.3; pose(h, mix(P.sit(h), { lean: 0.35, headPitch: 0.3, eye: { open: 0.8, lid: 0.3 } })); reachArm(h, 'R', h.limbs.R.shin.localToWorld(V(0, -0.1, 0.1))); S.st.grade.uniforms.fade.value = 1 - seg01(u, 0, 1.2);
    cam2(S.cam, k, V(2.6, 1.15, 2.0), V(1.2, 1.25, 3.0), V(0.2, 0.3, 0.2), V(-0.9, 0.6, 0.4), 40); } },
  '5b': { set: () => buildNest(), init(S) { const z = cast('zayd'); S.add(z); return { z }; }, update(S, u, k, X, t) { const z = X.z; // one stalk, green. He stares
    z.root.position.set(-1.05, S.ground(-1.05, -0.75), -0.75); face(z, V(0, 0, 0)); pose(z, mix(P.kneel(z), gaze(z, V(0, 0.6, 0)), { lean: 0.2 + 0.1 * k, eye: { open: 1.2 }, armL: { sx: -0.3, sz: 0.15, ex: -0.6 }, armR: { sx: -0.3, sz: 0.15, ex: -0.6 } })); S.stalk.rotation.z = Math.sin(t * 1.1) * 0.03;
    cam2(S.cam, k, V(1.15, 0.5, 1.5), V(0.75, 0.62, 1.05), V(-0.2, 0.55, -0.1), V(-0.3, 0.6, -0.2), 32); } },
  '5c': { set: () => buildNest(), update(S, u, k, X, t) { const b = S.bird, top = V(0.02, S.ground(0, 0) + 0.66, 0), land = seg01(u, 0.3, 1.5), sit = u > 1.5 && u < 3.0, off = seg01(u, 3.0, D); b.visible = true; // a small bird lands on it and flies
    if (u < 1.5) b.position.set(top.x + (1 - ease(land)) * 0.9, top.y + (1 - land) * (1 - land) * 3.5, (1 - land) * 0.4); else if (sit) b.position.copy(top); else b.position.set(top.x + ease(off) * 0.9, top.y + off * off * 5, off * 0.3);
    b.rotation.y = sit ? 1.6 + Math.sin(u * 7) * 0.2 : 1.2; b.userData.flap(sit ? 0.1 : Math.sin(t * 38) * 1.0); S.stalk.rotation.z = sit ? -0.16 + Math.sin((u - 1.5) * 9) * 0.05 * Math.exp(-(u - 1.5) * 2) : u >= 3 ? Math.sin((u - 3) * 11) * 0.1 * Math.exp(-(u - 3) * 2) : 0;
    cam2(S.cam, k, V(0.9, 0.7, 1.5), V(0.8, 0.95, 1.35), V(0, 0.6, 0), V(0.1, 0.95, 0), 36); } },
  '5d': { set: () => buildNest(), init(S) { const z = cast('zayd'), h = cast('harith'); S.add(z, h); h.pole.visible = false; const lf = leaf(z); lf.visible = false; return { z, h, lf }; }, update(S, u, k, X, t) { const { z, h } = X, r = ease2(seg01(u, 0.3, 1.5)), snap = u > 1.8, tuck = ease2(seg01(u, 2.2, D - 0.8)); // he snaps the stalk and pushes it into his coil
    z.root.position.set(-0.55, S.ground(-0.55, -0.35), -0.35); face(z, V(0, 0, 0)); pose(z, mix(P.kneel(z), { lean: lerp(0.45, 0.15, tuck), headPitch: lerp(0.5, 0.35, tuck), eye: { open: 1.1 } }));
    const base = V(0, S.ground(0, 0) + 0.12, 0), chest = z.spine.localToWorld(V(0.08, 0.3, 0.26)), hp = snap ? base.clone().lerp(chest, tuck) : gripPos(z, 'R').lerp(base, r); reachArm(z, 'R', hp.clone().add(V(0, 0.08, 0))); curl(z, 'R', snap ? 1 : r);
    S.stalk.visible = tuck < 0.98; X.lf.visible = !S.stalk.visible; if (snap) { S.stalk.position.copy(hp).add(V(0, -0.12, 0)); S.stalk.rotation.z = -0.5 * tuck; } S.stalkLight.position.copy(hp);
    h.root.position.set(-2.4, S.ground(-2.4, -0.9), -0.9); face(h, V(0, 0, 0)); pose(h, mix(P.sit(h), gaze(h, hp), { lean: 0.25, eye: P.hard }));
    cam2(S.cam, k, V(0.5, 0.75, 1.7), V(0.1, 0.95, 1.4), V(-0.3, 0.5, -0.2), V(-0.5, 0.8, -0.3), 36); } },
  '5e': { track: false, set: () => buildShore({ bugs: 160 }), init(S) { const c = crew(S, 0); leaf(c.z); c.h.pole.visible = false; return c; }, update(S, u, k, X, t) { const sx = -119 + u * SHIPV; S.shipX(sx); S.hatches[1].userData.open(1); swarm(S, 40, 140, t); // into the surf; his hand closes on the rope's last metre
    const { z, h } = X, re = S.ropeEnd.clone().add(V(sx, 0, 0)), got = seg01(u, D - 2.2, D - 1.6), a = V(14, 0, 22), b = V(re.x - 0.5, 0, re.z - 0.4), kk = seg01(u, -1, D - 2.0), wade = (x, zz) => Math.max(S.ground(x, zz), -0.8);
    const pz = go(z, a, b, kk, { ground: wade, t }); if (got >= 1) { z.root.position.x = re.x - 0.5; z.root.rotation.y = 1.2; } pose(z, mix(pz, { lean: 0.3, eye: P.hard })); reachArm(z, 'L', re.clone().lerp(gripPos(z, 'L'), 1 - ease(seg01(u, D - 3.2, D - 2.0))).add(V(0, 0.25, 0))); curl(z, 'L', got);
    h.root.position.copy(z.root.position).add(V(-0.45, 0, -0.35)); h.root.rotation.y = z.root.rotation.y; pose(h, mix(pz, { lean: 0.4, sideLean: 0.25, hipRoll: 0.1, eye: { open: 0.8, lid: 0.3 } })); reachArm(h, 'L', z.spine.localToWorld(V(-0.1, 0.62, -0.05))); S.focus(z.root.position);
    cam2(S.cam, k, V(a.x + 2, 1.1, 14), V(re.x - 7, 0.9, re.z - 5), V(a.x + 6, 0.9, 26), V(re.x - 0.5, 1.0, re.z), 38); } },
  '5f': { set: () => buildShore({ bugs: 160 }), update(S, u, k, X, t) { S.sc.fog.density = 0.005; const sx = -100 + u * SHIPV * 0.5, hx = sx + SHIP.hatchB; S.shipX(sx); swarm(S, 40, 160, t); S.hatches[1].userData.open(1 - ease2(seg01(u, 1.4, 3.0))); // the hatch shuts on the swarm
    S.st.grade.uniforms.fade.value = seg01(u, 2.9, 3.2); cam2(S.cam, k, V(hx + 0.4, 1.9, 37.62), V(hx - 0.3, 1.7, 37.62), V(hx - 14, 0.2, 0), V(hx - 12, 0.4, 0), 26); } },
  '5g': { set: () => buildMid('airlock'), init(S) { const z = cast('zayd'), h = cast('harith'); S.add(z, h); h.pole.visible = false; leaf(z); return { z, h }; }, update(S, u, k, X, t) { const { z, h } = X, away = ease2(seg01(u, D * 0.6, D * 0.6 + 1.2)); // inside, dripping. Harith looks at the green leaf, and looks away
    z.root.position.set(-0.7, 0, 0.1); z.root.rotation.y = 0.9; pose(z, mix(P.stand(t), { lean: 0.25, bob: -0.04 + Math.sin(t * 4.2) * 0.012, headPitch: 0.35, eye: { open: 0.8, lid: 0.25 }, armL: { sx: -0.3, sz: 0.15, ex: -0.5 } })); reachArm(z, 'R', V(-0.15, 1.3, -0.9));
    h.root.position.set(1.0, 0, -0.5); h.root.rotation.y = -1.1; const g = gaze(h, z.spine.localToWorld(V(0.06, 0.4, 0.25))); pose(h, mix(P.sit(h), { lean: 0.2, headYaw: lerp(g.headYaw, -0.9, away), headPitch: lerp(g.headPitch, 0.3, away), eye: { open: lerp(0.95, 0.7, away), lid: 0.35 * away } })); S.st.grade.uniforms.fade.value = 1 - seg01(u, 0, 0.8);
    cam2(S.cam, k, V(2.2, 1.45, 2.9), V(1.8, 1.3, 2.4), V(0.1, 0.95, -0.2), V(0.1, 0.9, -0.2), 42); } },
});
