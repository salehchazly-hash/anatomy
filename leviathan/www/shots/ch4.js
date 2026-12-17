// Chapter 4 - The Stillness (scenes 13-16). One entry per shot in script.txt; u = seconds into the shot, k = 0..1.
import { play, V, D, T0, cast, pose, walkPose, P, mix, staff, cam2, go, gaze, face, curl, seg01, ease, ease2, lerp, clamp01, reachArm, makeStalk, makeCup, makeVial, makeTray, hide, gripPos, shake, rng, cyl, box, BRASS, THREE } from '../lev.js';
import { buildShore, buildBallast, buildMid, buildEngine, buildTop } from '../sets.js';

const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos;
const flick = (S, t, b = 1) => { S.lamps.userData.set(0.55 + 0.25 * sin(t * 0.7), t); if (b !== 1) S.lamps.children.forEach(c => { if (c.isPointLight) c.intensity *= b; }); }; // the last lamp, guttering; b = how much of its light reaches this room
const put = (f, x, y, z, ry) => { f.root.position.set(x, y, z); f.root.rotation.set(0, ry, 0); };
const at = (f, x, y, z) => { f.root.updateMatrixWorld(true); return f.spine.localToWorld(V(x, y, z)); }; // a point in the figure's chest space
const headAt = f => { const v = V(0, 0, 0); f.root.updateMatrixWorld(true); f.head.getWorldPosition(v); return v; };
const prop = (f, x, z, rx = 0, rz = 0) => { f.pole.visible = true; f.pole.position.set(x, f.root.position.y, z); f.pole.rotation.set(rx, 0, rz); }; // pole set against a wall
// dark iron and tin catch a little of the cool rim light, so they read in the dark decks
const rimmed = (o, c = '#27474a') => { o.traverse(m => { if (m.material) { m.material = m.material.clone(); m.material.emissive.set(c); m.material.emissiveIntensity = 1; } }); return o; };
const look = (g, k) => ({ headYaw: g.headYaw * k, headPitch: g.headPitch * k });
// blend two poses
const lp = (a = {}, b = {}, k) => { const o = {}; for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[key], y = b[key]; o[key] = typeof (x ?? y) === 'object' ? lp(x || {}, y || {}, k) : lerp(x || 0, y || 0, k); } return o; };
// Harith walks on a bad leg
function limp(f, a, b, k, o = {}) { const pz = go(f, a, b, k, o), L = Math.hypot(b.x - a.x, b.z - a.z), ph = L * clamp01(k) / (1.35 * f.S) * TAU, m = k > 0 && k < 1 ? Math.max(0, sin(ph)) : 0; const q = mix(pz, { bob: (pz.bob || 0) - 0.05 * m, sideLean: 0.1 * m }); pose(f, q); return q; }
// a brass speaking tube down from the ceiling; returns its mouth
function tube(S, x, y, z, top) { S.sc.add(cyl(0.05, 0.05, top - y, BRASS, x, (top + y) / 2, z, 10), cyl(0.05, 0.14, 0.24, BRASS, x, y - 0.12, z, 14)); return V(x, y - 0.24, z); }
// both hands hold something in front of the chest
function hold(f, o, y = 0.3, zf = 0.36, dx = 0.2) { o.position.copy(at(f, 0, y, zf)); o.rotation.y = f.root.rotation.y; reachArm(f, 'L', at(f, dx, y + 0.01, zf - 0.02)); reachArm(f, 'R', at(f, -dx, y + 0.01, zf - 0.02)); curl(f, 'L', 0.7); curl(f, 'R', 0.7); }
// hands on the hatch wheel: c = where on the rim (0 = +x side), a = wheel angle, off = 0 on .. 1 let go
function wheel(S, e, c, a, off = 0) { const W = S.door.position, rest = { L: gripPos(e, 'L'), R: gripPos(e, 'R') };
  ['L', 'R'].forEach((sd, j) => { const f = ((a / 1.2 + j * 0.5) % 1 + 1) % 1, on = f < 0.8, g = on ? f / 0.8 : 1 - (f - 0.8) / 0.2, ang = c - 0.48 + 0.96 * g;
    reachArm(e, sd, V(W.x + cos(ang) * 0.44, W.y + sin(ang) * 0.44, W.z + (on ? 0.2 : 0.3)).lerp(rest[sd], off)); curl(e, sd, on ? 0.9 * (1 - off) : 0.3); }); }

// ---------- the Captain's room, scene 14 ----------
const E3 = [[-2.6, 4.3], [-0.6, 4.4], [1.2, 4.2]], ZE = V(-2.0, 0, 1.5), HE = V(-1.6, 0, 2.5), H14 = V(-1.0, 0, 0.15), CAP2 = V(-4.9, 0, 4.5), JAR = V(-1.0, 0, -0.65), OPEN = 2.3;
function top(S) { const z = cast('zayd'), h = cast('harith'), c = cast('captain'), es = E3.map((p, i) => cast('enforcer', { s: 1.04 - i * 0.02 })); S.add(z, h, c, ...es); h.pole.visible = false; h.bandage.visible = true; S.sc.add(S.jar); S.jar.position.set(JAR.x, S.TY, JAR.z); return { z, h, c, es }; }
const caps = (S, a) => S.caps.forEach((c, i) => c.rotation.z = typeof a === 'function' ? a(i) : a);
function guards(X, t, tgt) { X.es.forEach((e, i) => { put(e, E3[i][0], 0, E3[i][1], PI + (1 - i) * 0.25); pose(e, mix(P.stand(t, i), tgt ? gaze(e, tgt) : {}, { eye: P.hard })); staff(e); }); }
const still = (f, p, ry, t, tgt, extra = {}) => { put(f, p.x, 0, p.z, ry); pose(f, mix(P.stand(t, p.x), tgt ? gaze(f, tgt) : {}, extra)); };

// ---------- the engine deck ----------
const SA0 = V(0.4, 0, 3.1), KS = [[1.6, 0.2], [3.3, 1.0], [-1.8, 1.6]], NST = 70, LV = V(5, 0, 0.3);
function eng(S) { const sa = cast('safiya'), ks = KS.map((p, i) => cast('x', { s: 1.0 - i * 0.03, wide: 1.12 })); S.add(sa, ...ks); const st = Array.from({ length: NST }, () => { const s = makeStalk(false, 0.3); s.scale.setScalar(2); s.rotation.order = 'YXZ'; S.sc.add(s); return s; }); return { sa, ks, st, L0: S.chain.children.map(c => c.position.clone()) }; }
// the dry stalks, T seconds after the first one leaves the pipe
function rain(S, X, T) { X.st.forEach((s, i) => { const tau = T - i * 0.045 - (i % 3) * 0.05, tl = 0.84, a = i * 2.4, r = 0.3 + 1.5 * ((i * 0.618) % 1), lx = cos(a) * r, lz = sin(a) * r * 0.8 + 0.3; s.visible = tau > 0; if (tau < tl) { const f = Math.max(0, tau) / tl; s.position.set(S.mouth.x + lx * 0.8 * f, S.mouth.y - 4.9 * tau * tau, S.mouth.z + lz * 0.8 * f); s.rotation.set(tau * 7 + i, i, tau * 5); }
  else { const q = tau - tl, sl = 0.8 + 0.2 * (1 - Math.exp(-q * 5)); s.position.set(S.mouth.x + lx * sl, 0.03 + 0.12 * Math.abs(sin(q * 9)) * Math.exp(-q * 5), S.mouth.z + lz * sl); s.rotation.set(PI / 2 - 0.03, i * 1.7, 0); } }); }
// the chain, tau seconds after the wrench breaks it
function chain(S, X, tau) { S.chain.children.forEach((c, i) => { const p = X.L0[i]; if (tau <= 0 || i < 2) return c.position.copy(p); const vx = (i % 3 - 1) * 0.8 + 0.4, vy = 1.0 + (i % 4) * 0.5, vz = (i % 2 ? 1 : -1) * 0.6 + 0.5, tl = (vy + Math.sqrt(vy * vy + 19.6 * (p.y - 0.03))) / 9.8, q = Math.min(tau, tl); c.position.set(p.x + vx * q, Math.max(0.03, p.y + vy * q - 4.9 * q * q), p.z + vz * q); }); }
const crew = (X, t, tgt, eye = {}) => X.ks.forEach((f, i) => { put(f, KS[i][0], 0, KS[i][1], 0); face(f, tgt); pose(f, mix(P.stand(t, i), gaze(f, tgt), { eye })); });
const leverGrip = (S, d) => { const rx = S.lever.rotation.x; return V(5, 0.25 + d * cos(rx), 1.5 + d * sin(rx)); };
function onLever(S, sa, pk, t, strain = 0) { put(sa, 5, 0, lerp(1.2, LV.z, pk), 0); pose(sa, { bob: -0.1 - 0.05 * pk, lean: lerp(0.42, -0.28, pk) + strain * sin(t * 31) * 0.012, legL: { hx: -0.55, kx: 0.5 }, legR: { hx: 0.4, kx: 0.35 + 0.2 * pk }, headPitch: lerp(-0.15, -0.3, pk), eye: P.hard }); reachArm(sa, 'R', leverGrip(S, 1.15)); reachArm(sa, 'L', leverGrip(S, 1.34)); curl(sa, 'R', 1); curl(sa, 'L', 1); }
const dropWrench = (S, sa) => { S.sc.add(sa.wrench); sa.wrench.position.set(4.3, 0.03, 2.7); sa.wrench.rotation.set(PI / 2, 0, 0.8); };

// ---------- the bottom deck ----------
function atWheel(S) { const es = [0, 1, 2].map(i => cast('enforcer', { s: 1.04 - i * 0.03 })); S.add(...es); es.forEach(e => rimmed(e.pole)); rimmed(S.door.userData.wheel); return { es }; }
function wheelMen(S, X, t, a, off = 0, tgt = null) { [0, 1].forEach(i => { const e = X.es[i]; put(e, i ? 0.52 : -0.52, 0, -34.05, PI); pose(e, mix(P.stand(t, i), { lean: 0.22 * (1 - off) + (tgt ? 0 : 0.05 * sin(a * 2.6 + i * 3)), eye: P.hard }, tgt ? gaze(e, tgt) : {})); wheel(S, e, i ? 0 : PI, a + i * 0.3, off); prop(e, i ? 3.0 : -3.0, -34.75, -0.07); }); }
function girl(S) { const m = cast('maryam'), cup = makeCup(); cup.userData.seeds.visible = true; cup.scale.setScalar(1.3); rimmed(cup, '#222e30'); cup.userData.seeds.visible = true; S.add(m); S.sc.add(cup); const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#06171a', roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.92 })), edge = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#8fb8b8', transparent: true, opacity: 0.32 })); sheet.rotation.x = edge.rotation.x = -PI / 2; S.sc.add(sheet, edge); return { m, cup, sheet, edge }; }
function creep(S, X, r) { S.water.position.y = lerp(0.08, S.PY - 0.015, clamp01(r / 0.5)); X.sheet.scale.set(Math.max(0.01, r), 14, 1); X.sheet.position.set(3.5 + r / 2, S.PY + 0.012, 2); X.edge.scale.set(0.035, 14, 1); X.edge.position.set(3.5 + r, S.PY + 0.014, 2); }
function girlSits(S, X, t, p = {}, hug = 1) { const m = X.m; put(m, 4.95, S.mat.y, 2, -PI / 2); pose(m, mix(P.sit(m), { legL: { hx: -1.45, kx: 1.5, ax: 0.2 }, legR: { hx: -1.35, kx: 1.45, ax: 0.2 }, lean: 0.2, bob: 0.13 - m.restHipY + sin(t * 1.6) * 0.004 }, p)); X.cup.position.copy(at(m, 0, 0.15, 0.21)); reachArm(m, 'L', at(m, 0.1, 0.2, 0.21)); reachArm(m, 'R', at(m, -0.1, 0.2, 0.21)); curl(m, 'L', 0.8); curl(m, 'R', 0.8); }

// ---------- the swarm at dawn: T seconds after it breaks from the dunes; wu = seconds into the tide's first wave (16c) ----------
const R4 = rng(41), B4 = Array.from({ length: 500 }, (_, i) => ({ x: R4() * 2 - 1, z: -44 - R4() * 16, v: 5.5 + R4() * 3, d: R4() * 2.5, w: R4() * 6.3, m: R4(), rank: i % 8 }));
const front = wu => 0.3 + 2.7 * ease(seg01(wu, 3.0, 4.3));                                  // furthest the tide has reached, metres up the sand
const reach = (wu, t) => 0.3 + 2.7 * (ease(seg01(wu, 3.0, 4.3)) - 0.8 * ease(seg01(wu, 4.6, 8.6))) + 0.12 * sin(t * 0.9);
function swarm(S, T, t, { n = 400, half = 45, wu = -1, s = 1 } = {}) {
  for (let i = 0; i < n; i++) { const b = B4[i], a = Math.max(0, T - b.d), stop = -1.4 - b.rank * 0.6 - b.m * 0.3; let z = Math.min(stop, b.z + b.v * a), fl = 0; const run = z < stop, lag = 0.15 + b.m * 0.45, back = -front(wu - lag) - 0.4 - ((i * 7) % 5) * 0.4;
    if (back < z) { z = back; const fk = seg01(wu - lag, 3.0, 4.3); fl = fk < 1 ? sin(PI * fk) : 0; }
    const x = b.x * half + sin(t * 2 + b.w) * (run ? 0.4 : 0.06) + fl * sin(b.w * 9) * 0.7, yaw = run ? sin(t * 3 + b.w) * 0.25 : fl ? PI * fl + sin(b.w * 5) * 0.5 : sin(t * 0.6 + b.w) * 0.35;
    S.bugs.userData.place(i, x, S.ground(x, z) - 0.6 * (1 - clamp01(a * 2.5)), z, yaw, z * (fl ? 9 : 5) + b.w + (run || fl ? 0 : t * 2.5), s * (0.85 + (i % 5) * 0.08)); }
  S.bugs.userData.done(T > 0 ? n : 0); }
const dawn = (n = 400) => { const S = buildShore({ dawn: 1, green: 1, bugs: n }); S.wake.visible = false; S.sc.traverse(o => { if (o.material && o.material.map && o.material.color && o.material.color.getHexString() === 'dbeeea') o.material.opacity = 0.55; }); return S; }; // a thinner tide sheet
const tin = () => { const c = rimmed(makeCup(), '#2a3436'); c.userData.seeds.visible = true; c.userData.seeds.position.y = 0.06; return c; };
const shore = (S, t, o = {}) => { S.shipX(0); S.swash(reach(o.wu ?? 99, t)); swarm(S, o.T ?? 60, t, { wu: 99, ...o }); };
const sunlit = (t, k = 1) => ({ eye: { open: lerp(1.15, 0.8, k), lid: 0.25 * k } });

play({
  // ---------- scene 13: one man who cannot stop counting ----------
  '13a': { set: () => buildMid('chart'), init(S) { const z = cast('zayd'); S.add(z); z.coil.rotation.set(0, 0, PI / 2); z.coil.position.set(0, 0.2, 0.3); return { z }; }, update(S, u, k, X, t) { // locked in; his thumb finds where the stalk was; the last lamp through the grille
    flick(S, t, 2.5); const z = X.z, up = ease(seg01(u, 3.8, 5.2)); put(z, 0.9, 0, -2.2, 0); const g = gaze(z, V(1.78, 2.0, -0.6));
    pose(z, mix(P.sit(z), { lean: 0.3 - 0.14 * up, headPitch: lerp(0.6, g.headPitch, up), headYaw: g.headYaw * up, eye: { open: lerp(0.75, 1, up), lid: 0.3 * (1 - up) }, armL: { sx: -0.45, sz: 0.12, ex: -1.0 } }));
    reachArm(z, 'R', at(z, 0.02 + sin(t * 2.2) * 0.04, 0.27, 0.47)); curl(z, 'R', [0.9, 0.3, 0.9]);
    cam2(S.cam, k, V(-1.3, 1.25, 0.9), V(-0.9, 0.85, 0.1), V(1.3, 1.35, -1.5), V(1.2, 1.15, -1.7), 42); } },
  '13b': { set: () => buildBallast(), init: S => atWheel(S), update(S, u, k, X, t) { // enforcers spin the hatch wheel shut
    flick(S, t); const a = u * 1.9; S.door.userData.wheel.rotation.z = a; wheelMen(S, X, t, a);
    const e = X.es[2]; put(e, -2.4, 0, -33.0, 0.6); pose(e, mix(P.stand(t), { eye: P.hard, headYaw: sin(u * 0.7) * 0.4 })); staff(e);
    cam2(S.cam, k, V(2.3, 2.2, -31.0), V(1.5, 1.8, -32.2), V(-0.1, 1.4, -34.6), V(-0.1, 1.4, -34.6)); } },
  '13c': { set: () => buildBallast(), init: S => girl(S), update(S, u, k, X, t) { // the water creeps across the floor toward Maryam
    flick(S, t); const r = lerp(0.05, 1.3, k); creep(S, X, r); put(X.m, 4.95, S.mat.y, 2, -PI / 2); const g = gaze(X.m, V(3.5 + r, S.PY, 2.2));
    girlSits(S, X, t, mix(g, { eye: P.wide, lean: 0.2 - 0.12 * k }));
    cam2(S.cam, k, V(2.6, 0.62, 3.4), V(3.3, 0.75, 3.0), V(4.5, 0.55, 2.0), V(4.7, 0.6, 2.0), 34); } },
  '13d': { set: () => buildMid('corridor'), init(S) { const h = cast('harith'); S.add(h); h.bandage.visible = true; rimmed(h.pole); S.lamps.position.z = -4.2; return { h }; }, update(S, u, k, X, t) { // on guard: he looks at his bound leg, and at his hands
    flick(S, t, 3); const h = X.h, dn = ease(seg01(u, 0.6, 1.8)), up = ease2(seg01(u, 3.8, 5.4)); put(h, 0.95, 0, -3.0, -PI / 2);
    const ps = mix(P.stand(t), { legR: { hx: -0.25, kx: 0.12 }, lean: 0.06 + 0.1 * dn, headPitch: lerp(0.05, lerp(0.8, 0.5, up), dn), headYaw: lerp(-0.35 * dn, 0.4, up), eye: P.sad }); pose(h, ps); staff(h);
    reachArm(h, 'L', gripPos(h, 'L').lerp(at(h, 0.22, 0.4, 0.36), up)); curl(h, 'L', lerp(0.6, 0.05, up));
    cam2(S.cam, k, V(-1.0, 1.55, 1.0), V(-0.75, 1.2, -0.7), V(1.0, 1.0, -2.6), V(0.95, 1.0, -3.0)); } },
  '13e': { set: () => buildMid('corridor'), init(S) { const h = cast('harith'); S.add(h); h.bandage.visible = true; rimmed(h.pole); S.lamps.position.z = -4.2; return { h }; }, update(S, u, k, X, t) { // he opens his hands and counts along his fingers
    flick(S, t, 3); const h = X.h, cnt = seg01(u, 1.6, D - 1.6) * 6, step = Math.min(5, Math.floor(cnt)), dip = Math.abs(sin(cnt * PI)) * 0.035, end = ease(seg01(u, D - 1.3, D - 0.3)); put(h, 0.95, 0, -3.0, -PI / 2);
    pose(h, mix(P.stand(t), { lean: 0.12, headPitch: lerp(0.62, 0.1, end), eye: { open: lerp(0.8, 1.15, end), lid: 0.25 * (1 - end) } })); prop(h, 0.78, -3.36, 0, -0.1);
    reachArm(h, 'L', at(h, 0.12, 0.4, 0.38)); curl(h, 'L', [0, 1, 2].map(i => 0.9 * ease(seg01(cnt, i * 2 + 0.4, i * 2 + 1.4))));
    reachArm(h, 'R', at(h, 0.03 + step * 0.03, 0.47 - dip, 0.4)); curl(h, 'R', [1, 0, 1]);
    cam2(S.cam, k, V(-0.75, 1.25, -2.0), V(-0.5, 1.45, -2.35), V(0.7, 1.28, -3.0), V(0.8, 1.42, -3.0), 32); } },
  '13f': { set: () => buildMid('corridor'), init(S) { const h = cast('harith'); S.add(h); h.bandage.visible = true; rimmed(h.pole); S.lamps.position.z = -4.2; const key = new THREE.Group(); key.add(box(0.1, 0.016, 0.016, BRASS, -0.05, 0, 0), box(0.014, 0.07, 0.05, BRASS, -0.1, 0, 0)); key.position.set(1.42, 1.08, -2.42); S.sc.add(key); return { h, key }; }, update(S, u, k, X, t) { // he sets his pole against the wall, and turns the key
    flick(S, t, 3); const h = X.h, a = ease(seg01(u, 0.2, 1.4)), set = ease2(seg01(u, 0.8, 2.6)), rel = ease(seg01(u, 2.9, 3.9)), b = ease(seg01(u, 3.6, 5.0)), kr = ease(seg01(u, 5.0, 6.0)), tw = ease2(seg01(u, 6.2, 7.4));
    put(h, lerp(0.95, 0.8, b), 0, lerp(-3.0, -2.5, b), u < 3.6 ? lerp(-PI / 2, -PI, a) : lerp(PI, PI / 2, b));
    pose(h, mix(walkPose(b * TAU, sin(b * PI) * 0.6), P.stand(t), { bob: -0.03 * sin(b * PI), lean: 0.05 + 0.1 * kr, headPitch: 0.25 + 0.15 * kr, headYaw: -0.5 * sin(set * PI) * (1 - b), eye: P.sad }));
    const base = V(0.65, 0, -3.3).lerp(V(1.2, 0, -3.72), set), tilt = 0.135 * set; h.pole.position.copy(base); h.pole.rotation.set(0, 0, -tilt);
    const rest = gripPos(h, 'R'), onPole = V(base.x + 1.15 * sin(tilt), 1.15 * cos(tilt), base.z); reachArm(h, 'R', u < 5 ? onPole.lerp(rest, rel) : rest.lerp(V(1.3, 1.08, -2.42), kr)); curl(h, 'R', u < 5 ? lerp(0.9, 0.1, rel) : 0.8 * kr);
    h.limbs.R.hand.rotation.y = tw * 1.3; X.key.visible = kr > 0.95; X.key.rotation.x = tw * 1.5;
    cam2(S.cam, k, V(-0.9, 1.0, -6.6), V(-0.6, 1.3, -5.3), V(1.1, 1.1, -3.4), V(1.2, 1.1, -2.7)); } },
  // ---------- scene 14: every deck at once ----------
  '14a': { set: () => buildTop(), init: S => top(S), update(S, u, k, X, t) { // the Captain before the capped tubes; Harith walks in beside Zayd with no pole
    flick(S, t); caps(S, 0); const { z, h, c } = X, kk = seg01(u, -1.2, D - 1.3), cp = V(-5.0, 1.9, 2.4);
    const pz = go(z, V(5.6, 0, 1.3), ZE, kk, { t }); pose(z, mix(pz, gaze(z, cp))); const ph = limp(h, V(5.8, 0, 2.4), HE, kk, { t }); pose(h, mix(ph, gaze(h, cp)));
    still(c, V(-5.0, 0, 2.4), PI / 2, t, headAt(z), { eye: P.hard }); guards(X, t, headAt(h));
    cam2(S.cam, k, V(3.4, 2.0, -3.7), V(2.3, 1.7, -2.8), V(-2.6, 1.3, 2.4), V(-3.2, 1.3, 2.4)); } },
  '14b': { set: () => buildTop(), init: S => top(S), update(S, u, k, X, t) { // the other enforcers look at Harith, then at their own poles, and do not move
    flick(S, t); caps(S, 0); const { z, h, c } = X, cp = V(-5.0, 1.9, 2.4); still(z, ZE, -PI / 2, t, cp); still(h, HE, -PI / 2, t, cp); still(c, V(-5.0, 0, 2.4), PI / 2, t, headAt(h), { eye: P.hard }); const hh = headAt(h);
    X.es.forEach((e, i) => { put(e, E3[i][0], 0, E3[i][1], PI + (1 - i) * 0.25); pose(e, P.stand(t, i)); staff(e); const a = gaze(e, hh), b = gaze(e, e.pole.position.clone().add(V(0, 1.25, 0))), m = ease(seg01(u, 1.9 + i * 0.3, 2.8 + i * 0.3));
      pose(e, mix(P.stand(t, i), { headYaw: lerp(a.headYaw, b.headYaw * 0.45, m), headPitch: lerp(a.headPitch, b.headPitch, m), eye: { open: lerp(1.1, 0.75, m), lid: 0.3 * m } })); staff(e); });
    cam2(S.cam, k, V(-1.0, 1.75, 0.5), V(-0.5, 1.65, 1.1), V(-0.7, 1.5, 4.3), V(-0.6, 1.6, 4.3), 42); } },
  '14c': { set: () => buildTop(), init: S => top(S), update(S, u, k, X, t) { // the Captain steps aside and uncaps the tubes himself, every one
    flick(S, t); const { z, h, c } = X, kc = seg01(u, 0.8, D - 1.0), q = ease2(kc) * 8, i0 = Math.min(7, Math.floor(q)), fr = q >= 8 ? 0 : q - i0, hz = 1.0 + 0.4 * (i0 + (q >= 8 ? 0 : ease(seg01(fr, 0.7, 1)))), end = ease(seg01(u, D - 1.0, D - 0.2));
    caps(S, i => OPEN * ease(clamp01((q - i) / 0.7))); still(z, ZE, -PI / 2, t); still(h, HE, -PI / 2, t); guards(X, t); hide(X.es[0]); // he would stand in the lens
    put(c, -5.25, 0, hz - 0.28, lerp(PI / 2, 0, ease(seg01(u, 0, 0.8)))); const w = walkPose((hz - 1) * 9, q > 0 && q < 8 ? 0.45 : 0);
    pose(c, mix(P.stand(t), { legL: w.legL, legR: w.legR, lean: 0.06, headYaw: lerp((-0.5 + 1.4 * Math.pow(Math.max(0, sin(q * 0.9 - 0.9)), 2)) * ease(seg01(u, 0.3, 1)), 1.1, end), headPitch: 0.15 * (1 - end), eye: P.hard }));
    const rest = gripPos(c, 'R'); reachArm(c, 'R', V(-5.93, 1.56 + 0.1 * sin(Math.min(1, fr / 0.7) * 1.6), hz).lerp(rest, Math.max(end, 1 - ease(seg01(u, 0.3, 0.9))))); curl(c, 'R', 0.5);
    cam2(S.cam, kc, V(-2.4, 1.65, 2.0), V(-2.4, 1.7, 4.6), V(-6, 1.45, 1.3), V(-6, 1.45, 3.7), 38); } },
  '14d': { set: () => buildTop(), init: S => top(S), update(S, u, k, X, t) { // Zayd stands before the tubes, and tells them
    flick(S, t); caps(S, OPEN); const { z, h, c } = X; put(z, -5.3, 0, 2.4, -PI / 2);
    pose(z, mix(P.stand(t), { lean: 0.14 + 0.02 * sin(t * 2.3), headPitch: 0.05 + 0.05 * sin(t * 3.1), headYaw: 0.06 * sin(t * 1.7), eye: { open: 0.95, lid: 0.12 }, armL: { sx: -0.25, sz: 0.2, ex: -0.5 - 0.15 * sin(t * 2.3) } })); reachArm(z, 'R', at(z, 0.05, 0.42, 0.2)); curl(z, 'R', 0.9);
    still(c, CAP2, PI, t, headAt(z), { eye: P.hard }); still(h, V(-3.4, 0, 3.2), -PI / 2 - 0.3, t, headAt(z)); guards(X, t, headAt(z));
    cam2(S.cam, k, V(-5.8, 1.2, -0.5), V(-5.78, 1.42, 0.2), V(-5.35, 1.45, 2.4), V(-5.35, 1.5, 2.4), 38); } },
  '14e': { set: () => buildMid('stair'), init(S) { const fs = [0.96, 0.9, 1.0].map(s => cast('x', { s })), ts = fs.map(() => makeTray()); S.add(...fs); S.sc.add(...ts); return { fs, ts, m: tube(S, 2.3, 3.4, -1.0, 6) }; }, update(S, u, k, X, t) { // tray carriers stop on the stair
    flick(S, t); X.fs.forEach((f, i) => { const [x, z] = [[-0.9, 0.5], [0.7, -1.3], [-0.3, -3.2]][i], pz = go(f, V(x, 0, z + 2.6), V(x, 0, z), seg01(u, -1.4, 1.3), { ground: (xx, zz) => S.stepY(zz), ph: i * 2, t });
      pose(f, mix(pz, look(gaze(f, X.m), ease(seg01(u, 1.5 + i * 0.15, 2.3 + i * 0.15))), { eye: u > 1.6 ? P.wide : {} })); hold(f, X.ts[i]); });
    cam2(S.cam, k, V(1.3, 4.5, -7.2), V(0.9, 4.1, -6.0), V(0.1, 2.3, -1.5), V(0.2, 2.2, -1.5), 40); } },
  '14f': { set: () => buildBallast(), init(S) { const X = atWheel(S); X.o = cast('old'); S.add(X.o); X.m = tube(S, 1.75, 2.1, -34.7, 3.3); return X; }, update(S, u, k, X, t) { // enforcers with their hands on the hatch wheel; the old woman
    flick(S, t); S.door.userData.wheel.rotation.z = 0.3; wheelMen(S, X, t, 0.24, 0, X.m); hide(X.es[2]);
    const o = X.o; put(o, -2.2, 0, -33.3, 0); face(o, X.m); pose(o, mix(P.stand(t), gaze(o, X.m), { lean: 0.12, eye: P.wide })); reachArm(o, 'L', at(o, 0.04, 0.34, 0.2)); reachArm(o, 'R', at(o, -0.04, 0.34, 0.2));
    cam2(S.cam, k, V(-3.3, 1.5, -30.9), V(-2.7, 1.4, -31.5), V(0.1, 1.35, -34.3), V(0.2, 1.4, -34.3)); } },
  '14g': { set: () => buildBallast(), init(S) { const X = girl(S); X.t = tube(S, 4.3, 1.5, 2.25, 3.3); return X; }, update(S, u, k, X, t) { // Maryam, listening
    flick(S, t); creep(S, X, 1.3); put(X.m, 4.95, S.mat.y, 2, -PI / 2); const g = gaze(X.m, X.t); girlSits(S, X, t, mix(look(g, ease(seg01(u, 0.2, 1.4))), { headRoll: 0.18, eye: { open: 1.12 } }));
    cam2(S.cam, k, V(3.2, 0.72, 1.1), V(3.55, 0.85, 1.45), V(4.9, 0.9, 2.05), V(4.9, 0.88, 2.05), 36); } },
  '14h': { set: () => buildEngine(), init: S => eng(S), update(S, u, k, X, t) { // Safiya, head tilted to the brass
    flick(S, t); S.spin(t * 1.4); rain(S, X, -1); crew(X, t, S.mouth); const sa = X.sa, l = ease(seg01(u, 0.2, 1.4)); put(sa, 1.7, 0, 2.6, 0.5);
    pose(sa, mix(P.stand(t), { headRoll: 0.42 * l, headPitch: -0.3 * l, headYaw: -0.3 * l, lean: -0.03, eye: { open: 0.9, lid: 0.15 } }));
    cam2(S.cam, k, V(4.0, 1.3, 6.3), V(3.6, 1.5, 5.7), V(1.5, 2.2, 2.4), V(1.5, 2.25, 2.4), 42); } },
  '14i': { set: () => buildTop(), init: S => top(S), update(S, u, k, X, t) { // he steps back from the brass
    flick(S, t); caps(S, OPEN); const { z, h, c } = X, b = seg01(u, 1.2, 3.6), tn = ease(seg01(u, 3.8, 5.0)); put(z, lerp(-5.3, -3.9, ease(b)), 0, 2.4, -PI / 2);
    pose(z, mix(walkPose(-b * TAU * 1.5, b > 0 && b < 1 ? 0.7 : 0, { lean: 0.02 }), b > 0 && b < 1 ? {} : P.stand(t), { headPitch: 0.3 * tn, headYaw: 0.5 * tn, eye: { open: 0.9, lid: 0.2 * tn } }));
    still(c, CAP2, PI, t, headAt(z), { eye: P.hard }); guards(X, t, headAt(z)); put(h, H14.x, 0, H14.z, -1.31); const g = gaze(h, V(JAR.x, S.TY + 0.2, JAR.z)), gz = gaze(h, headAt(z)); pose(h, mix(P.stand(t), { headYaw: lerp(gz.headYaw, g.headYaw, tn), headPitch: lerp(gz.headPitch, g.headPitch, tn) }));
    cam2(S.cam, k, V(0.4, 2.3, -3.3), V(0.0, 2.0, -2.7), V(-3.8, 1.2, 2.0), V(-3.6, 1.2, 2.0)); } },
  '14j': { set: () => buildTop(), init: S => top(S), update(S, u, k, X, t) { // Harith lifts the jar from the table and tips it into the engine-deck tube
    flick(S, t); caps(S, OPEN); const { z, h, c } = X, rch = ease(seg01(u, 0.1, 0.7)), lift = ease(seg01(u, 0.7, 1.4)), wk = seg01(u, 1.2, 3.4), tp = ease(seg01(u, 3.2, 3.9)), a = ease2(seg01(u, 3.5, 4.5)) * 1.95, pour = seg01(u, 3.9, 4.8), g = 1 - ease(seg01(u, 0.9, 1.6));
    still(z, V(-3.9, 0, 2.4), -PI / 2, t, headAt(h), { eye: P.wide }); still(c, CAP2, PI, t, headAt(h), { eye: P.hard }); guards(X, t, headAt(h));
    const T1 = V(-5.3, 0, 1.32), pw = limp(h, H14, T1, wk, { t }); if (wk <= 0) h.root.rotation.y = -1.31; if (wk >= 1) h.root.rotation.y = lerp(-1.31, -PI / 2, tp);
    pose(h, mix(pw, { twist: -0.9 * g, sideLean: (pw.sideLean || 0) + 0.25 * g, headYaw: -0.4 * g, headPitch: 0.25, armL: { sx: -0.2, sz: 0.15, ex: -0.5 } }));
    const d = V(-sin(a), cos(a), 0), mid = V(JAR.x, S.TY + 0.12, JAR.z).lerp(at(h, -0.14, 0.36, 0.32), lift).lerp(V(-5.9, 1.63, 1.0).addScaledVector(d, -0.125), tp);
    S.jar.position.copy(mid).addScaledVector(d, -0.12); S.jar.rotation.z = a; const st = S.jar.userData.stalks; st.position.y = pour * 0.45; st.scale.setScalar(1 - 0.85 * pour); st.visible = pour < 1;
    reachArm(h, 'R', gripPos(h, 'R').lerp(mid.clone().add(V(0.02, 0, -0.03)), rch)); curl(h, 'R', 0.8 * rch);
    cam2(S.cam, k, V(-2.7, 1.55, -2.9), V(-4.4, 1.6, -0.5), V(-1.1, 1.15, -0.5), V(-5.9, 1.5, 1.0), 36); } },
  '14k': { set: () => buildEngine(), init: S => eng(S), update(S, u, k, X, t) { // eleven years of dry stalks rain out of the pipe at Safiya's feet
    flick(S, t); S.spin(t * 1.4); rain(S, X, u - 0.5); crew(X, t, V(1.2, lerp(3.4, 0.2, ease(seg01(u, 1.0, 2.4))), 2.3), P.wide); const sa = X.sa, dn = ease(seg01(u, 1.2, 2.6)); put(sa, SA0.x, 0, SA0.z, 0); face(sa, V(1.2, 0, 2.2));
    const g = gaze(sa, V(1.2, lerp(3.5, 0, dn), 2.3)); pose(sa, mix(P.stand(t), g, { lean: -0.06 + 0.12 * dn, armL: { sx: -0.5 * (1 - dn), sz: 0.3, ex: -0.8 }, eye: P.wide }));
    cam2(S.cam, k, V(3.4, 0.3, 4.8), V(3.0, 0.5, 4.3), V(1.2, 2.0, 2.3), V(1.2, 0.8, 2.3), 48); } },
  // ---------- scene 15: forty years, stopped ----------
  '15a': { set: () => buildEngine(), init(S) { const X = eng(S); X.one = makeStalk(false, 0.3); X.one.scale.setScalar(1.8); X.one.rotation.order = 'YXZ'; S.sc.add(X.one); return X; }, update(S, u, k, X, t) { // she picks one up, old and brown; she looks at the keepers; she looks at the floor
    flick(S, t); S.spin(t * 1.4); rain(S, X, 99); const sa = X.sa, c = ease(seg01(u, 0.3, 1.2)) - ease(seg01(u, 1.9, 2.9)), got = u > 1.55, upk = ease(seg01(u, 1.9, 2.9)), lk = ease(seg01(u, 3.9, 4.5)) - ease(seg01(u, 5.4, 6.0)), fl = ease(seg01(u, 5.5, 6.3));
    put(sa, SA0.x, 0, SA0.z, 0); face(sa, V(1.2, 0, 2.2)); const F = V(0.75, 0.05, 2.72), sweep = lerp(0.2, 0.9, seg01(u, 4.0, 5.3));
    pose(sa, mix(lp(P.stand(t), mix(P.crouch(sa), { lean: 0.7 }), c), { headPitch: lerp(0.5, 0.3, upk) * (1 - lk) + 0.35 * fl, headYaw: -sweep * lk, eye: { open: 0.95, lid: 0.15 + 0.2 * fl } }));
    const hand = got ? F.clone().lerp(at(sa, 0.1, 0.4, 0.36), upk) : gripPos(sa, 'L').lerp(F, ease(seg01(u, 0.5, 1.4))); reachArm(sa, 'L', hand.clone().add(V(0, 0.08, 0))); curl(sa, 'L', got ? 1 : 0.3);
    X.one.position.copy(got ? gripPos(sa, 'L').add(V(0, -0.06, 0)) : F); X.one.rotation.set(got ? lerp(PI / 2, 0.15, upk) : PI / 2, 0.6, 0); crew(X, t, headAt(sa));
    cam2(S.cam, k, V(3.0, 0.9, 3.9), V(2.6, 1.3, 3.6), V(0.7, 0.8, 2.9), V(0.6, 1.3, 3.0), 38); } },
  '15b': { set: () => buildEngine(), init: S => eng(S), update(S, u, k, X, t) { // she walks to the lever, sets her wrench to the rusted chain, and breaks it
    flick(S, t); S.spin(t * 1.4); rain(S, X, 99); const sa = X.sa, HIT = 2.85, up = ease(seg01(u, 1.6, 2.5)), dn = ease2(seg01(u, 2.6, HIT)), aft = ease(seg01(u, 3.5, 4.5)); chain(S, X, u - HIT);
    const pz = go(sa, SA0, V(4.25, 0, 2.2), seg01(u, -0.8, 1.7), { t }); pose(sa, mix(pz, { lean: (pz.lean || 0) + 0.4 * dn * (1 - aft) - 0.1 * up * (1 - dn), headPitch: 0.35, eye: P.hard }));
    reachArm(sa, 'R', gripPos(sa, 'R').lerp(V(4.5, 2.0, 2.05), up).lerp(V(4.82, 0.8, 1.98), dn).lerp(gripPos(sa, 'R'), aft)); curl(sa, 'R', 1); crew(X, t, V(5, 1, 1.9), P.wide);
    cam2(S.cam, k, V(7.0, 0.7, 4.5), V(6.6, 0.95, 4.0), V(4.7, 0.9, 2.0), V(4.75, 0.95, 2.0), 38); if (u > HIT && u < HIT + 0.3) shake(S.cam, t, 0.03); } },
  '15c': { set: () => buildEngine(), init(S) { const X = eng(S); dropWrench(S, X.sa); return X; }, update(S, u, k, X, t) { // both hands on the iron. She pulls
    flick(S, t); S.spin(t * 1.4); rain(S, X, 99); chain(S, X, 99); const pk = ease2(seg01(u, 1.6, 4.2)); S.pull(pk); onLever(S, X.sa, pk, t, u < 4.2 ? 1 : 0); crew(X, t, V(5, 1.4, 1.2), P.wide);
    cam2(S.cam, k, V(7.8, 0.9, 3.9), V(8.0, 1.5, 2.6), V(5, 1.3, 1.2), V(5, 1.3, 0.8)); if (u > 1.5 && u < 1.9) shake(S.cam, t, 0.02); } },
  '15d': { set: () => buildEngine(), init(S) { const X = eng(S); dropWrench(S, X.sa); return X; }, update(S, u, k, X, t) { // the great shaft slows. Slows. Stops
    flick(S, t); rain(S, X, 99); chain(S, X, 99); S.pull(1); const TS = 0.7 * D, q = Math.min(u, TS), sp = 1 - q / TS, gl = 0.3 + 0.7 * sp; S.spin(T0 * 1.4 + 1.4 * (q - q * q / (2 * TS)));   // angle = integral of a speed falling linearly to zero
    S.hot.emissiveIntensity = 2.6 * gl; S.heat.forEach(l => l.intensity = 26 * gl); S.steam.forEach(s => s.userData.u.amt.value = sp);
    onLever(S, X.sa, 1, t); const sh = V(1, 1.9, -8), g = gaze(X.sa, sh), lk = ease(seg01(u, 0.5, 1.5)); X.sa.headPivot.rotation.set(g.headPitch * lk, g.headYaw * lk, 0); crew(X, t, sh, P.wide);
    cam2(S.cam, k, V(-3, 1.1, 5), V(-1, 1.8, 7.5), V(1.2, 2.0, -8), V(1.6, 1.9, -8), 40); } },
  '15e': { set: () => buildMid('stair'), init(S) { const fs = [0.96, 0.9, 1.0, 1.02, 0.93, 0.98].map((s, i) => cast('x', { s, wide: i > 2 ? 1.1 : 1 })), ts = [0, 1, 2].map(() => makeTray()); S.add(...fs); S.sc.add(...ts); return { fs, ts }; }, update(S, u, k, X, t) { // on every deck, figures look up at the same moment
    flick(S, t); const up = ease(seg01(u, 1.5, 2.0)); X.fs.forEach((f, i) => { const [x, z] = [[-0.9, 0.5], [0.7, -1.3], [-0.3, -3.2], [1.5, 1.7], [-1.5, -2.0], [1.4, -4.3]][i]; put(f, x, S.stepY(z), z, PI + (i % 2 ? 0.3 : -0.2));
      pose(f, mix(P.stand(t, i), { headPitch: lerp(0.2, -0.7, up), headYaw: (1 - up) * sin(t * 0.8 + i * 2) * 0.4, eye: { open: lerp(0.85, 1.18, up), lid: 0.2 * (1 - up) } })); if (i < 3) hold(f, X.ts[i]); });
    cam2(S.cam, k, V(0.7, 5.6, -5.4), V(0.3, 5.3, -4.2), V(0, 1.6, -1.2), V(0, 1.7, -1.4), 44); } },
  '15f': { set: () => buildBallast(), init(S) { S.lamps.scale.x = -1; S.lamps.position.z = -32.5; return atWheel(S); }, update(S, u, k, X, t) { // the enforcers' hands come off the hatch wheel. The last lamp burns on
    S.lamps.userData.set(1, t); S.door.userData.wheel.rotation.z = 0.3; const off = ease(seg01(u, 1.2, 2.6)); wheelMen(S, X, t, 0.24, off); hide(X.es[2]);
    [0, 1].forEach(i => { X.es[i].headPivot.rotation.set(-0.45 * off, (i ? 0.5 : -0.5) * ease(seg01(u, 2.6, 3.8)), 0); });
    cam2(S.cam, k, V(2.7, 1.45, -33.8), V(2.2, 1.6, -34.1), V(-0.5, 1.45, -34.5), V(-1.0, 1.6, -34.45)); } },
  '15g': { set: () => { const S = buildShore({ bugs: 60, fog: 0.006 }); S.wake.visible = false; return S; }, update(S, u, k, X, t) { // the hull lies still. From the dunes: a faint, dry, many-footed movement
    S.shipX(-20); S.shiver(0.5 * ease(seg01(u, 0.8, 3)), t); const R = rng(9);
    for (let i = 0; i < 60; i++) { const x = -16 + R() * 22, z0 = -38 + R() * 10, d = 1 + R() * 3.5, w = R() * 6.3, a = Math.max(0, u - d), z = z0 + a * 0.7; S.bugs.userData.place(i, x + sin(u * 0.7 + w) * 0.2, S.ground(x, z) - 0.55 * (1 - clamp01(a * 0.9)), z, sin(u * 0.5 + w) * 0.4, z * 6 + w, 0.9 + (i % 4) * 0.08); } S.bugs.userData.done(60);
    const g = (x, z, h) => V(x, S.ground(x, z) + h, z); cam2(S.cam, k, g(-7, -44, 2.6), g(-5, -40, 1.7), V(0, 5, 20), V(-1, 3, 6)); } },
  // ---------- scene 16: the tide is enough ----------
  '16a': { set: () => dawn(), init(S) { const z = cast('zayd', { rim: '#ffc890' }); S.add(z); S.focus(V(0, S.deckY, 54)); return { z }; }, update(S, u, k, X, t) { // the top hatch, open, dawn
    shore(S, t, { T: 0 }); S.lids[4].rotation.x = 1.9 * ease(seg01(u, 0.3, 1.6)); const z = X.z, r = ease2(seg01(u, 1.7, 4.3)); const st = seg01(u, 4.3, 5.5); put(z, 0, S.deckY - 1.6 * (1 - r), 55.05 - 1.0 * st, PI); z.root.visible = u > 1.5; const w = walkPose(st * TAU, st > 0 && st < 1 ? 0.8 : 0);
    pose(z, mix(P.stand(t), { legL: w.legL, legR: w.legR, headPitch: -0.35 * (1 - r), headYaw: 0.5 * r }, sunlit(t, seg01(u, 3.0, 5.0)))); if (r < 0.95) { reachArm(z, 'L', V(-0.5, S.deckY + 0.1, 54.5)); reachArm(z, 'R', V(0.5, S.deckY + 0.1, 54.5)); }
    cam2(S.cam, k, V(-3.4, S.deckY + 0.5, 52.4), V(-2.5, S.deckY + 1.4, 52.0), V(0, S.deckY + 0.5, 55), V(0, S.deckY + 1.0, 55)); } },
  '16b': { set: () => dawn(), update(S, u, k, X, t) { // the swarm pours down the beach toward the still ship
    shore(S, t, { T: u + 0.3, wu: -1 }); const g = (x, z, h) => V(x, S.ground(x, z) + h, z); S.focus(V(0, 0, lerp(-36, -10, k)));
    cam2(S.cam, k, g(8, -50, 2.8), g(5, -36, 2.0), V(0, 0, -20), V(0, 1, 5)); } },
  '16c': { set: () => dawn(), update(S, u, k, X, t) { // the first wave of the tide runs over the front rank; it breaks and scrambles back
    shore(S, t, { T: u + 5.5, wu: u }); S.focus(V(0, 0, -3));
    cam2(S.cam, k, V(9, 0.9, 2.2), V(6.5, 1.25, 1.2), V(-2, 0.3, -2.2), V(-3, 0.4, -3.4)); } },
  '16d': { set: () => dawn(), update(S, u, k, X, t) { // behind them, the dunes are green to the horizon
    shore(S, t); S.focus(V(0, 0, -6)); cam2(S.cam, k, V(3, 1.3, 3), V(3, 6.5, 8), V(0, 0.8, -6), V(0, 5, -70)); } },
  '16e': { track: false, set: () => dawn(), init(S) { const fs = S.lids.map((l, i) => i === 6 ? cast('old', { rim: '#ffc890' }) : cast('x', { s: 0.9 + ((i * 5) % 4) * 0.045, wide: i % 3 ? 1 : 1.12, rim: '#ffc890' })); S.add(...fs); return { fs }; }, update(S, u, k, X, t) { // hatches open down the whole length of the hull; figures climb out into sunlight
    shore(S, t, { s: 1.3 }); S.focus(V(22, S.deckY, 53)); X.fs.forEach((f, i) => { const hx = (i - 4) * 9, t0 = 0.2 + ((8 - i) * 4 % 9) * 0.22, r = ease2(seg01(u, t0 + 0.7, t0 + 2.0)), wk = seg01(u, t0 + 2.0, t0 + 4.2); S.lids[i].rotation.x = 1.9 * ease(seg01(u, t0, t0 + 0.9)); f.root.visible = u > t0 + 0.6;
      if (wk <= 0) { put(f, hx, S.deckY - 1.6 * (1 - r), 55.05, PI); pose(f, mix(P.stand(t, i), { headPitch: -0.3 }, sunlit(t, 0))); if (r < 0.95) { reachArm(f, 'L', V(hx - 0.5, S.deckY + 0.1, 54.5)); reachArm(f, 'R', V(hx + 0.5, S.deckY + 0.1, 54.5)); } }
      else { const pz = go(f, V(hx, S.deckY, 55.05), V(hx + (i % 2 ? 1.1 : -1.0), S.deckY, 50.5 + (i % 3) * 0.25), wk, { t, ph: i }); pose(f, mix(pz, { headPitch: -0.25 * wk }, sunlit(t, wk))); } });
    cam2(S.cam, k, V(41, S.deckY + 1.6, 51.0), V(37.5, S.deckY + 2.6, 52.2), V(0, S.deckY + 1.0, 54.2), V(0, S.deckY + 0.8, 54), 30); } },
  '16f': { set: () => dawn(), init(S) { const o = { rim: '#ffc890' }, h = cast('harith', o), m = cast('maryam', o), sa = cast('safiya', o), cup = tin(); S.add(h, m, sa); S.sc.add(cup); h.pole.visible = false; h.bandage.visible = true; sa.wrench.visible = false; S.lids.forEach(l => l.rotation.x = 1.9); return { h, m, sa, cup }; }, update(S, u, k, X, t) { // Harith carries Maryam. Safiya stops, one hand on the rail, looking at the sky
    shore(S, t, { s: 1.3 }); S.focus(V(2, S.deckY, 51)); const { h, m, sa } = X, pz = limp(h, V(-3.5, S.deckY, 54.2), V(0.6, S.deckY, 52.0), seg01(u, -1, D - 0.8), { t }); pose(h, mix(pz, { lean: 0.02 }, sunlit(t, 1)));
    m.root.position.copy(at(h, 0.2, 0.3, 0.2)); m.root.rotation.set(0, h.root.rotation.y - 0.5, 0); pose(m, { legL: { hx: -1.3, kx: 1.3 }, legR: { hx: -1.2, kx: 1.4 }, headYaw: 0.6, headPitch: -0.2, eye: P.wide });
    reachArm(h, 'L', m.root.position.clone().add(V(0, 0.02, 0))); reachArm(h, 'R', at(m, 0, 0.12, 0.1)); reachArm(m, 'R', at(h, 0.05, 0.62, -0.02)); X.cup.position.copy(at(m, 0.04, 0.14, 0.15)); reachArm(m, 'L', at(m, 0.08, 0.2, 0.14)); curl(m, 'L', 0.8);
    const wk = seg01(u, -0.4, 2.6), sk = ease(seg01(u, 3.0, 4.4)), ps = go(sa, V(2.0, S.deckY, 53.9), V(2.6, S.deckY, 50.12), wk, { t }); pose(sa, mix(ps, { headPitch: -0.6 * sk, headYaw: -0.25 * sk }, sunlit(t, sk)));
    reachArm(sa, 'R', gripPos(sa, 'R').lerp(V(2.92, S.deckY + 1.12, S.railZ + 0.02), ease(seg01(u, 2.2, 3.0)))); curl(sa, 'R', 0.8);
    cam2(S.cam, k, V(6.6, S.deckY + 1.2, 50.9), V(6.0, S.deckY + 1.55, 50.0), V(2.4, S.deckY + 1.3, 50.8), V(2.5, S.deckY + 1.4, 50.7), 36); } },
  '16g': { set: () => dawn(), init(S) { const o = { rim: '#ffc890' }, z = cast('zayd', o), m = cast('maryam', o), cup = tin(), v = makeVial(); cup.scale.setScalar(1.4); v.scale.setScalar(1.4); S.add(z, m); S.sc.add(cup, v); S.lids.forEach(l => l.rotation.x = 1.9); return { z, m, cup, v }; }, update(S, u, k, X, t) { // a hand sets a vial in Maryam's tin cup, among the seeds
    shore(S, t, { s: 1.3 }); S.focus(V(0, S.deckY, 51)); const { z, m, cup, v } = X, inn = ease2(seg01(u, 0.6, 2.6)), dn = ease(seg01(u, 2.6, 3.3)), out = ease(seg01(u, 3.7, 5.0)), SET = 3.3;
    put(m, 0, S.deckY, 50.9, PI / 2); pose(m, mix(P.stand(t), { headPitch: lerp(0.45, -0.2, ease(seg01(u, 4.2, 5.2))), eye: P.wide })); cup.position.copy(at(m, 0, 0.2, 0.25)); reachArm(m, 'L', at(m, 0.085, 0.27, 0.24)); reachArm(m, 'R', at(m, -0.085, 0.27, 0.24)); curl(m, 'L', 0.8); curl(m, 'R', 0.8);
    put(z, 1.08, S.deckY, 50.9, -PI / 2); pose(z, mix(P.kneel(z), { lean: 0.08, headPitch: 0.3, eye: { open: 0.95 } })); const c = cup.position, hp = gripPos(z, 'R').lerp(V(c.x + 0.03, c.y + lerp(0.34, 0.2, dn), c.z), inn * (1 - out)); reachArm(z, 'R', hp); curl(z, 'R', u < SET ? 0.9 : 0.3);
    v.visible = u < SET; v.position.copy(gripPos(z, 'R')).add(V(-0.02, -0.1, 0)); cup.userData.vial.visible = u >= SET;
    cam2(S.cam, k, V(0.0, S.deckY + 1.0, 51.95), V(0.2, S.deckY + 0.88, 51.6), V(0.32, S.deckY + 0.6, 50.9), V(0.3, S.deckY + 0.58, 50.9), 28); } },
  '16h': { set: () => buildTop(), init(S) { const c = cast('captain'); S.add(c); return { c }; }, update(S, u, k, X, t) { // at his window, alone, the Captain watches
    S.lamps.userData.set(1, t); caps(S, OPEN); const c = X.c, dn = ease(seg01(u, 1.0, 3.5)); put(c, 0.8, 0, -4.35, PI); pose(c, mix(P.stand(t), { headPitch: 0.3 * dn, headYaw: 0.25 * dn, eye: { open: 0.8, lid: 0.3, slope: lerp(-0.5, 0.4, dn) } })); reachArm(c, 'R', at(c, 0, 0.46, 0.18)); curl(c, 'R', 1);
    cam2(S.cam, k, V(-0.8, 2.15, -7.8), V(0.1, 1.95, -6.7), V(0.8, 1.8, -4.3), V(0.8, 1.85, -4.3), 34); } },
  '16i': { set: () => dawn(), init(S) { const o = { rim: '#ffc890' }, m = cast('maryam', o), h = cast('harith', o), z = cast('zayd', o), sa = cast('safiya', o), old = cast('old', o), xs = [0.95, 1.0, 0.9].map(s => cast('x', { s, ...o })), cup = tin(); cup.scale.setScalar(1.4); cup.userData.vial.visible = true; S.add(m, h, z, sa, old, ...xs); S.sc.add(cup); h.pole.visible = false; h.bandage.visible = true; sa.wrench.visible = false; S.lids.forEach(l => l.rotation.x = 1.9); return { m, h, z, sa, old, xs, cup }; }, update(S, u, k, X, t) { // Maryam at the rail, the cup held out toward the shore. Fade to black
    shore(S, t, { s: 1.35 }); S.focus(V(0, S.deckY, 51)); const { m, h, cup } = X, ex = ease2(seg01(u, 1.2, 3.4)), tide = V(0, 0, -3);
    put(m, 0, S.deckY + 0.6, S.railZ + 0.1, PI); pose(m, mix(P.stand(t), { lean: 0.16, headPitch: 0.1, eye: P.wide })); cup.position.copy(at(m, 0, 0.2, 0.14)).lerp(V(0.2, S.deckY + 1.3, S.railZ - 0.3), ex); const c = cup.position; reachArm(m, 'L', V(c.x - 0.06, c.y + 0.07, c.z + 0.02)); reachArm(m, 'R', V(c.x + 0.06, c.y + 0.07, c.z + 0.02)); curl(m, 'L', 0.8); curl(m, 'R', 0.8);
    put(h, -0.8, S.deckY, 50.3, PI); pose(h, mix(P.stand(t), gaze(h, tide), sunlit(t, 1))); reachArm(h, 'R', at(m, 0, 0.18, -0.12));
    [[X.z, 1.75, 50.4], [X.sa, 2.9, 50.45], [X.old, -2.0, 50.4], [X.xs[0], -3.3, 50.5], [X.xs[1], 4.2, 50.4], [X.xs[2], -4.6, 50.45]].forEach(([f, x, z], i) => { put(f, x, S.deckY, z, PI); pose(f, mix(P.stand(t, i), gaze(f, tide), sunlit(t, 1))); });
    cam2(S.cam, k, V(1.8, S.deckY + 2.6, 54.2), V(0.95, S.deckY + 1.75, 51.3), V(0, S.deckY - 1.5, 30), V(-1.6, S.deckY - 2.4, 31.4)); S.st.grade.uniforms.fade.value = seg01(u, D - 1.5, D); } },
});
