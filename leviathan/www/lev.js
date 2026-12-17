// The Leviathan: cast, props, creatures and shot plumbing. Everything is a pure function of film time.
import { THREE, makeFigure, pose, walkPose, reachArm, bodyMaterial, rng, ease, ease2, lerp, clamp01, mount, radialTex } from './world.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE, pose, walkPose, reachArm, ease, ease2, lerp, clamp01, rng };
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Q = new URLSearchParams(location.search);
export const SUB = Q.get('sub'), T0 = +(Q.get('t0') || 0), D = +(Q.get('d') || 6);
export const mix = (...p) => Object.assign({}, ...p);
export const seg01 = (u, a, b) => clamp01((u - a) / (b - a));          // 0..1 while u runs a..b
export const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0.3, ...o });
const mesh = (g, m, x = 0, y = 0, z = 0, sh = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = sh; return o; };
export const box = (w, h, d, m, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z);
export const cyl = (r0, r1, h, m, x, y, z, n = 16) => mesh(new THREE.CylinderGeometry(r0, r1, h, n), m, x, y, z);
export const IRON = M('#2a3134', { roughness: 0.5, metalness: 0.7 }), BRASS = M('#c9a24a', { roughness: 0.3, metalness: 0.9, emissive: '#4a3210', emissiveIntensity: 0.7 });

// camera: eased move from (a looking at la) to (b looking at lb) over k = 0..1
export function cam2(cam, k, a, b, la, lb, fov = 38) { k = ease2(clamp01(k)); cam.position.lerpVectors(a, b, k); cam.lookAt(new THREE.Vector3().lerpVectors(la, lb, k)); cam.fov = fov; cam.updateProjectionMatrix(); }

// ---------- figures ----------
export function fig(kind = 'keeper', o = {}) {
  const f = makeFigure(kind, { rim: { color: new THREE.Color(o.rim || '#5fe0d4'), strength: o.rimS ?? 1.2 } });
  const s = o.s ?? 1, wd = o.wide ?? 1; f.root.scale.set(s * wd, s, s * (1 + (wd - 1) * 0.8)); f.S = s;
  const k = kind === 'mara' ? 0.8 : 1; f.fingers = {};
  for (const sd of ['L', 'R']) { const g = []; for (let i = 0; i < 3; i++) { const p = new THREE.Group(); p.position.set((i - 1) * 0.045 * k, -0.13 * k, 0.01); const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.02 * k, 0.05 * k, 4, 8), f.mat); m.position.y = -0.04 * k; p.add(m); f.limbs[sd].hand.add(p); g.push(p); } f.fingers[sd] = g; }
  return f;
}
export const curl = (f, sd, c) => f.fingers[sd].forEach((p, i) => p.rotation.x = -(Array.isArray(c) ? c[i] : c) * 1.5); // 0 open .. 1 fist
export function cast(name, o = {}) {
  if (name === 'zayd') { const f = fig('keeper', { s: 0.95, ...o }); const tilt = new THREE.Group(), coil = new THREE.Group(), rm = M('#c9b07a', { roughness: 0.95, metalness: 0 });
    for (let i = 0; i < 4; i++) { const t = mesh(new THREE.TorusGeometry(0.27 + (i % 2) * 0.012, 0.028, 8, 28), rm, 0, 0, (i - 1.5) * 0.05); coil.add(t); }
    coil.rotation.y = Math.PI / 2; tilt.add(coil); tilt.scale.z = 0.66; tilt.rotation.z = -0.6; tilt.position.set(0.02, 0.31, 0.01); f.spine.add(tilt); f.coil = tilt; return f; }
  if (name === 'harith') { const f = fig('keeper', { s: 1.08, ...o }); const p = new THREE.Group(); p.add(cyl(0.022, 0.022, 2.4, IRON, 0, 1.2, 0, 8)); const h = mesh(new THREE.TorusGeometry(0.11, 0.02, 8, 16, Math.PI * 1.25), IRON, 0.11, 2.4, 0); h.rotation.z = -0.3; p.add(h); f.pole = p;
    const b = cyl(0.097, 0.09, 0.2, M('#b9b4a2', { roughness: 1, metalness: 0 }), 0, -0.14, 0, 14); b.visible = false; f.limbs.R.shin.add(b); f.bandage = b; return f; }
  if (name === 'safiya') { const f = fig('keeper', { s: 0.97, wide: 1.32, ...o }); const w = new THREE.Group(), m = M('#59676a', { roughness: 0.35, metalness: 0.85 }); w.add(box(0.05, 0.75, 0.025, m, 0, -0.08, 0)); w.add(box(0.05, 0.13, 0.03, m, -0.055, 0.33, 0)); w.add(box(0.05, 0.13, 0.03, m, 0.055, 0.33, 0)); w.add(box(0.16, 0.06, 0.03, m, 0, 0.26, 0)); w.rotation.x = 0.25; f.limbs.R.grip.add(w); f.wrench = w; return f; }
  if (name === 'captain') { const f = fig('keeper', { s: 1.17, ...o }); const T = f.headPivot.position.y; const ch = mesh(new THREE.TorusGeometry(0.13, 0.007, 6, 28), BRASS, 0, T * 0.9, 0.05, false); ch.rotation.x = 1.15; f.spine.add(ch);
    const key = new THREE.Group(); const r = mesh(new THREE.TorusGeometry(0.028, 0.008, 6, 16), BRASS, 0, 0, 0, false); key.add(r, box(0.012, 0.1, 0.012, BRASS, 0, -0.075, 0), box(0.03, 0.012, 0.012, BRASS, 0.016, -0.1, 0), box(0.022, 0.012, 0.012, BRASS, 0.012, -0.122, 0)); key.position.set(0, T * 0.66, 0.165); f.spine.add(key); f.key = key; return f; }
  if (name === 'maryam') return fig('mara', o);
  if (name === 'old') return fig('wife', { s: 0.88, ...o });
  if (name === 'enforcer') { const f = fig('keeper', { s: 1.04, ...o }); const p = new THREE.Group(); p.add(cyl(0.022, 0.022, 2.4, IRON, 0, 1.2, 0, 8)); const h = mesh(new THREE.TorusGeometry(0.11, 0.02, 8, 16, Math.PI * 1.25), IRON, 0.11, 2.4, 0); h.rotation.z = -0.3; p.add(h); f.pole = p; return f; }
  return fig('keeper', o); // runner / keeper / elite / carrier: pass s and wide
}
// hold the pole as a staff, base on the ground under the right hand (call after pose)
export function staff(f, tilt = 0) { reachArmFwd(f); const g = new THREE.Vector3(); f.root.updateMatrixWorld(true); f.limbs.R.grip.getWorldPosition(g); f.pole.position.set(g.x, f.root.position.y, g.z); f.pole.rotation.set(0, f.root.rotation.y, tilt); }
function reachArmFwd(f) { f.limbs.R.up.rotation.set(-0.55, 0, -0.28); f.limbs.R.fo.rotation.set(-1.25, 0, 0); curl(f, 'R', 0.9); }

// ---------- poses ----------
export const breathe = (t, ph = 0) => Math.sin(t * 1.5 + ph) * 0.007;
export const P = {
  stand: (t = 0, ph = 0) => ({ bob: breathe(t, ph), armL: { sx: 0.04 + breathe(t, ph), sz: 0.13, ex: -0.22 }, armR: { sx: 0.04 + breathe(t, ph), sz: 0.13, ex: -0.22 } }),
  kneel: f => ({ bob: 0.36 - f.restHipY, legL: { hx: -1.5, kx: 1.55, ax: 0 }, legR: { hx: 0.15, kx: 1.7, ax: 0.7 }, lean: 0.12 }),
  sit: f => ({ bob: 0.13 - f.restHipY, legL: { hx: -1.35, kx: 0.5, ax: 0.2 }, legR: { hx: -1.2, kx: 1.3, ax: 0.2 }, lean: 0.1 }),
  crouch: f => ({ bob: 0.42 - f.restHipY, legL: { hx: -1.3, kx: 2.0, ax: 0.5 }, legR: { hx: -1.1, kx: 2.1, ax: 0.6 }, lean: 0.45 }),
  dull: { open: 0.5, lid: 0.45 }, wide: { open: 1.18 }, shut: { open: 0.06 }, hard: { open: 0.8, lid: 0.25, slope: -0.5 }, sad: { open: 0.85, lid: 0.2, slope: 0.6 },
};
// head angles that make f look at a world point
export function gaze(f, p, maxYaw = 1.25) { const h = new THREE.Vector3(); f.root.updateMatrixWorld(true); f.head.getWorldPosition(h); const d = p.clone().sub(h); let yaw = Math.atan2(d.x, d.z) - f.root.rotation.y; yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)); return { headYaw: Math.max(-maxYaw, Math.min(maxYaw, yaw)), headPitch: Math.max(-0.8, Math.min(0.8, -Math.atan2(d.y, Math.hypot(d.x, d.z)))) }; }
export const face = (f, p) => { f.root.rotation.y = Math.atan2(p.x - f.root.position.x, p.z - f.root.position.z); };
// walk or run from a to b as k goes 0..1; feet follow ground(x,z) when given
let MOVER = null; // the first figure that travels in a frame: the camera rides with it (house style: the camera travels, the figure stays)
export function go(f, a, b, k, o = {}) {
  const d = b.clone().sub(a), L = Math.hypot(d.x, d.z), run = o.run; k = clamp01(k); if (!MOVER && L > 0.6) MOVER = f; f.root.position.lerpVectors(a, b, k); f.root.rotation.y = Math.atan2(d.x, d.z);
  // grounded walk: the phase comes from the distance covered, one step per stride length, so feet touch and do not slide; a stop brings the feet together
  const edge = Math.min(k, 1 - k), amt = (run ? 1.3 : 0.85) * ease(clamp01(edge / 0.07)), ph = L * k / (2 * f.legLen * f.S * Math.sin(0.42 * (run ? 1.3 : 0.85))) * Math.PI + (o.ph || 0), s = Math.sin(ph);
  const pz = mix(walkPose(ph, amt, { lean: run ? 0.35 : 0.1, legLen: f.legLen }), run && amt ? { armL: { sx: s * 0.95, ex: -1.45, sz: 0.16 }, armR: { sx: -s * 0.95, ex: -1.45, sz: 0.16 } } : {}, amt ? {} : P.stand(o.t || 0), o.pose || {}); pose(f, pz);
  if (o.ground) f.root.position.y = o.ground(f.root.position.x, f.root.position.z);
  return pz; // re-pose with mix(pz, gaze(f, p)) to add a look
}

// ---------- creatures: many-legged, dark, two pale eyes ----------
const sph = (rx, ry, rz, x, y, z) => { const g = new THREE.SphereGeometry(1, 14, 10); g.scale(rx, ry, rz); g.translate(x, y, z); return g; };
export function makeBugs(n) {
  const bodyG = mergeGeometries([sph(0.3, 0.19, 0.46, 0, 0.3, -0.36), sph(0.23, 0.16, 0.3, 0, 0.27, 0.12), sph(0.17, 0.13, 0.17, 0, 0.25, 0.46)]);
  const l1 = new THREE.CylinderGeometry(0.03, 0.025, 0.46, 5); l1.translate(0, 0.23, 0); l1.rotateZ(-0.95); const l2 = new THREE.CylinderGeometry(0.025, 0.012, 0.6, 5); l2.translate(0, -0.3, 0); l2.rotateZ(0.35); l2.translate(0.375, 0.267, 0);
  const legG = mergeGeometries([l1, l2]);
  const bm = bodyMaterial({ color: new THREE.Color('#7fb6b0'), strength: 0.9 }); bm.color.set('#0b0d0f'); bm.roughness = 0.32;
  const body = new THREE.InstancedMesh(bodyG, bm, n), legs = new THREE.InstancedMesh(legG, bm, n * 8), eyes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.75, 1.7) }), n * 2);
  for (const m of [body, legs, eyes]) { m.frustumCulled = false; m.castShadow = m !== eyes; }
  const g = new THREE.Group(); g.add(body, legs, eyes); const A = new THREE.Matrix4(), B = new THREE.Matrix4(), C = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(), LZ = [0.3, 0.1, -0.1, -0.3];
  g.userData.place = (i, x, y, z, yaw, ph, s = 1, pitch = 0) => {
    e.set(pitch, yaw, Math.sin(ph * 0.5) * 0.05, 'YXZ'); A.compose(one.set(x, y + Math.abs(Math.sin(ph)) * 0.03 * s, z), q.setFromEuler(e), new THREE.Vector3(s, s, s)); body.setMatrixAt(i, A);
    for (let k = 0; k < 8; k++) { const sd = k < 4 ? 1 : -1, j = k % 4, p = ph + (j % 2 ? Math.PI : 0) + (sd > 0 ? 0 : Math.PI); e.set(0, (sd > 0 ? 0 : Math.PI) + Math.sin(p) * 0.4 * sd + (0.5 - j * 0.33) * sd, Math.max(0, Math.cos(p)) * 0.3, 'YXZ'); B.compose(one.set(sd * 0.14, 0.27, LZ[j]), q.setFromEuler(e), new THREE.Vector3(1, 1, 1)); C.multiplyMatrices(A, B); legs.setMatrixAt(i * 8 + k, C); }
    for (let k = 0; k < 2; k++) { B.makeTranslation((k ? 1 : -1) * 0.075, 0.3, 0.6); C.multiplyMatrices(A, B); eyes.setMatrixAt(i * 2 + k, C); }
  };
  g.userData.done = (count = n) => { body.count = count; legs.count = count * 8; eyes.count = count * 2; for (const m of [body, legs, eyes]) m.instanceMatrix.needsUpdate = true; };
  g.userData.done(0); return g;
}
// dry, split, empty shells
export function makeShells(n, at, seed = 4) {
  const g = new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55); const m = new THREE.InstancedMesh(g, M('#b8a987', { roughness: 0.95, metalness: 0, side: THREE.DoubleSide }), n); const R = rng(seed), A = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) { const p = at(R, i), s = 0.14 + R() * 0.2; e.set((R() - 0.5) * 2.6, R() * 6.3, (R() - 0.5) * 2.6); A.compose(p, q.setFromEuler(e), new THREE.Vector3(s * 0.7, s * 0.5, s * 1.2)); m.setMatrixAt(i, A); }
  m.castShadow = m.receiveShadow = true; return m;
}
// a still crowd: list of { x, y, z, ry, s, sit }
export function makeCrowd(list, rim = '#5fe0d4') {
  const cap = (r, h, y, z = 0) => { const g = new THREE.CapsuleGeometry(r, h, 4, 10); g.translate(0, y, z); return g; };
  const sitG = mergeGeometries([cap(0.17, 0.3, 0.42), sph(0.2, 0.2, 0.2, 0, 0.86, 0.02), sph(0.3, 0.13, 0.32, 0, 0.13, 0.1)]), stG = mergeGeometries([cap(0.13, 0.6, 0.43), cap(0.17, 0.36, 1.0), sph(0.2, 0.2, 0.2, 0, 1.5, 0.02)]);
  const bm = bodyMaterial({ color: new THREE.Color(rim), strength: 1.1 }), em = new THREE.MeshBasicMaterial({ color: '#c9d4d2' }), eg = new THREE.SphereGeometry(1, 8, 6); eg.scale(0.042, 0.085, 0.02);
  const g = new THREE.Group(), A = new THREE.Matrix4(), B = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (const sit of [true, false]) { const L = list.filter(p => !!p.sit === sit); if (!L.length) continue; const b = new THREE.InstancedMesh(sit ? sitG : stG, bm, L.length), ey = new THREE.InstancedMesh(eg, em, L.length * 2); b.castShadow = true; b.frustumCulled = ey.frustumCulled = false;
    L.forEach((p, i) => { e.set(p.rx || 0, p.ry || 0, 0, 'YXZ'); const s = p.s || 1; A.compose(new THREE.Vector3(p.x, p.y || 0, p.z), q.setFromEuler(e), new THREE.Vector3(s, s, s)); b.setMatrixAt(i, A); for (let k = 0; k < 2; k++) { B.makeTranslation((k ? 1 : -1) * 0.075, (sit ? 0.88 : 1.52), 0.2); ey.setMatrixAt(i * 2 + k, new THREE.Matrix4().multiplyMatrices(A, B)); } }); g.add(b, ey); }
  return g;
}

// ---------- props ----------
// the clock: eight lamps in a row; set(lit, t) with lit 0..8 (a fraction gutters)
export function makeLampRow(o = {}) {
  const g = new THREE.Group(), s = o.s || 1, gap = 0.34 * s, lamps = []; g.add(box(gap * 8.4, 0.05 * s, 0.05 * s, IRON, 0, 0.17 * s, 0));
  for (let i = 0; i < 8; i++) { const x = (i - 3.5) * gap; const gl = mesh(new THREE.SphereGeometry(0.07 * s, 14, 10), new THREE.MeshStandardMaterial({ color: '#241c14', emissive: '#ffab4a', emissiveIntensity: 0, roughness: 0.2 }), x, 0, 0, false); gl.scale.y = 1.4; g.add(gl, cyl(0.05 * s, 0.075 * s, 0.04 * s, IRON, x, 0.12 * s, 0, 10), cyl(0.06 * s, 0.05 * s, 0.03 * s, IRON, x, -0.11 * s, 0, 10)); lamps.push(gl); }
  const light = new THREE.PointLight('#ffae5a', 0, (o.reach || 9) * s, 1.5); light.position.z = 0.35 * s; g.add(light);
  g.userData.set = (lit, t = 0) => { let sum = 0; lamps.forEach((m, i) => { let v = clamp01(lit - i); v = v >= 1 ? 0.93 + 0.07 * Math.sin(t * 9 + i * 2) : v * (0.5 + 0.5 * Math.sin(t * 23 + i) * Math.sin(t * 7.1)); v = Math.max(0, v); m.material.emissiveIntensity = 3.4 * v; sum += v; }); light.intensity = (o.power ?? 2.2) * sum; light.position.x = (Math.min(8, lit) / 2 - 4) * gap; };
  g.userData.set(8); return g;
}
// a stalk of grain: green and alive, or brown and dry
export function makeStalk(green = true, len = 0.42) {
  const g = new THREE.Group(), m = green ? M('#5fd04a', { emissive: '#3fae2c', emissiveIntensity: 0.9, roughness: 0.7, metalness: 0 }) : M('#9a7a3e', { roughness: 0.9, metalness: 0 });
  g.add(cyl(0.006, 0.008, len, m, 0, len / 2, 0, 5)); for (let i = 0; i < 9; i++) { const s = mesh(new THREE.SphereGeometry(0.014, 6, 5), m, (i % 2 ? 1 : -1) * 0.011, len + i * 0.017, 0); s.scale.y = 1.7; g.add(s); }
  const lf = mesh(new THREE.PlaneGeometry(0.03, 0.2), new THREE.MeshStandardMaterial({ color: m.color, emissive: m.emissive, emissiveIntensity: m.emissiveIntensity, side: THREE.DoubleSide, roughness: 0.8 }), 0.03, len * 0.45, 0); lf.rotation.z = -0.6; g.add(lf); g.userData.leaf = lf; return g;
}
export function makeJar() { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.34, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#bfe0dc', transparent: true, opacity: 0.22, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide }), 0, 0.17, 0, false), cyl(0.11, 0.11, 0.012, IRON, 0, 0.006, 0, 20)); const R = rng(12); const st = new THREE.Group(); for (let i = 0; i < 34; i++) { const s = makeStalk(false, 0.24 + R() * 0.07); const a = R() * 6.3, r = Math.sqrt(R()) * 0.085; s.position.set(Math.cos(a) * r, 0.012, Math.sin(a) * r); s.rotation.set((R() - 0.5) * 0.25, R() * 6, (R() - 0.5) * 0.25); st.add(s); } g.add(st); g.userData.stalks = st; return g; }
export function makeVial() { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.085, 10), new THREE.MeshStandardMaterial({ color: '#7a4a12', emissive: '#ff9d2e', emissiveIntensity: 1.5, roughness: 0.15 }), 0, 0.045, 0, false), cyl(0.012, 0.012, 0.018, M('#3a2c1c', { metalness: 0 }), 0, 0.096, 0, 8)); return g; }
// steel case of twelve vials in one row; userData.lid opens with rotation.x = -angle
export function makeCase() { const g = new THREE.Group(), m = M('#59676a', { roughness: 0.4, metalness: 0.8 }); g.add(box(0.62, 0.05, 0.16, m, 0, 0.025, 0)); g.add(box(0.6, 0.02, 0.12, M('#141a1c'), 0, 0.055, 0));
  const lid = new THREE.Group(); lid.position.set(0, 0.05, -0.08); lid.add(box(0.62, 0.025, 0.16, m, 0, 0.012, 0.08), box(0.05, 0.03, 0.012, BRASS, 0, 0.012, 0.166)); g.add(lid); const vials = []; for (let i = 0; i < 12; i++) { const v = makeVial(); v.position.set((i - 5.5) * 0.047, 0.05, 0); g.add(v); vials.push(v); } g.userData = { lid, vials }; return g; }
export function makeCup() { const g = new THREE.Group(), m = M('#8b9697', { roughness: 0.35, metalness: 0.85, side: THREE.DoubleSide }); g.add(mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.1, 16, 1, true), m, 0, 0.05, 0), cyl(0.05, 0.05, 0.008, m, 0, 0.004, 0, 16)); const h = mesh(new THREE.TorusGeometry(0.03, 0.007, 6, 12, Math.PI), m, 0.06, 0.05, 0); h.rotation.z = -Math.PI / 2; g.add(h);
  const seeds = new THREE.Group(), sm = M('#8fd060', { emissive: '#4c9a2a', emissiveIntensity: 0.8, metalness: 0 }); for (let i = 0; i < 6; i++) seeds.add(mesh(new THREE.SphereGeometry(0.009, 6, 5), sm, Math.cos(i * 2.4) * 0.025, 0.014, Math.sin(i * 2.4) * 0.025, false)); seeds.visible = false; g.add(seeds); const vial = makeVial(); vial.position.set(0.01, 0.01, 0); vial.rotation.z = 0.35; vial.visible = false; g.add(vial); g.userData = { seeds, vial }; return g; }
export function makeTray(fish = true) { const g = new THREE.Group(); g.add(cyl(0.22, 0.2, 0.02, M('#9aa5a6', { metalness: 0.8, roughness: 0.3 }), 0, 0.01, 0, 20)); if (fish) g.add(makeFish(true)); return g; }
// a fish on a plate: bright for the top deck, grey and spined for the bottom
export function makeFish(bright) { const g = new THREE.Group(), m = bright ? M('#e8b08a', { roughness: 0.3, metalness: 0.2 }) : M('#5f696b', { roughness: 0.6 }); const b = mesh(new THREE.SphereGeometry(1, 14, 10), m, 0, 0.045, 0); b.scale.set(0.15, 0.035, 0.055); g.add(b); const t = mesh(new THREE.ConeGeometry(0.045, 0.07, 4), m, -0.17, 0.045, 0); t.rotation.z = -Math.PI / 2; t.scale.z = 0.3; g.add(t);
  if (!bright) for (let i = 0; i < 7; i++) { const s = mesh(new THREE.ConeGeometry(0.006, 0.08, 4), M('#9aa3a0'), -0.09 + i * 0.03, 0.1, 0); s.rotation.z = (i - 3) * -0.12; g.add(s); } return g; }
export function makeLantern2(s = 1) { const g = new THREE.Group(); g.add(cyl(0.05 * s, 0.06 * s, 0.03 * s, IRON, 0, -0.2 * s, 0, 10), cyl(0.06 * s, 0.03 * s, 0.05 * s, IRON, 0, -0.03 * s, 0, 10)); const gl = mesh(new THREE.SphereGeometry(0.05 * s, 12, 10), new THREE.MeshStandardMaterial({ color: '#2a2016', emissive: '#ffad55', emissiveIntensity: 3 }), 0, -0.12 * s, 0, false); gl.scale.y = 1.4; g.add(gl); const l = new THREE.PointLight('#ffae5a', 2.6, 7, 1.6); l.position.y = -0.12 * s; g.add(l); g.userData.light = l; return g; }
// hatch wheel on a round door
export function makeWheelDoor(r = 1.1) { const g = new THREE.Group(), m = M('#3f4c4e', { metalness: 0.7, roughness: 0.45 }); const d = cyl(r, r, 0.14, m, 0, 0, 0, 32); d.rotation.x = Math.PI / 2; g.add(d); const rim = mesh(new THREE.TorusGeometry(r, 0.07, 8, 40), IRON); g.add(rim); const w = new THREE.Group(); w.add(mesh(new THREE.TorusGeometry(r * 0.38, 0.03, 8, 28), IRON)); for (let i = 0; i < 4; i++) { const s = box(r * 0.76, 0.035, 0.035, IRON, 0, 0, 0); s.rotation.z = i * Math.PI / 4; w.add(s); } w.position.z = 0.16; g.add(w); g.userData.wheel = w; return g; }
export function makeLadder(h, w = 0.5) { const g = new THREE.Group(); for (const s of [-1, 1]) g.add(cyl(0.025, 0.025, h, IRON, s * w / 2, h / 2, 0, 6)); for (let y = 0.3; y < h; y += 0.3) { const r = cyl(0.018, 0.018, w, IRON, 0, y, 0, 6); r.rotation.z = Math.PI / 2; g.add(r); } return g; }
// soft additive glow card (window light, light shaft)
export function glow(color, sx, sy, op = 1) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex(), color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.set(sx, sy, 1); return s; }

// a straight piece of rope between two points: const r = ropeSeg(); link(r, a, b) each frame
export const ropeSeg = () => cyl(0.02, 0.02, 1, M('#c9b07a', { roughness: 0.95, metalness: 0 }), 0, 0, 0, 6);
export function link(m, a, b) { const d = b.clone().sub(a); m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(1, d.length(), 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); }
// lay a figure on its side, feet at (x, z), head toward +x, face toward +z; y = the surface it lies on
export function lieSide(f, x, y, z, p = {}) { f.root.rotation.set(0, 0, -Math.PI / 2); f.root.position.set(x, y + 0.13 * f.S, z); pose(f, mix({ legL: { hx: -0.5, kx: 0.9 }, legR: { hx: -0.3, kx: 0.6 }, armL: { sx: -0.7, sz: 0.1, ex: -1.1 }, armR: { sx: -0.4, sz: 0.1, ex: -0.9 }, headRoll: 0.2 }, p)); }
export const hide = (...fs) => fs.forEach(f => { (f.root || f).visible = false; if (f.pole) f.pole.visible = false; });
export const gripPos = (f, sd) => { const v = new THREE.Vector3(); f.root.updateMatrixWorld(true); f.limbs[sd].grip.getWorldPosition(v); return v; };
export const shake = (cam, t, a) => { cam.position.x += Math.sin(t * 47) * a; cam.position.y += Math.sin(t * 61 + 1) * a; };

// ---------- shot plumbing ----------
// play({ id: { set: () => S, init(S) -> state, update(S, u, k, state, t) } }); u = seconds into the shot, k = u / length
export function play(shots) {
  const sh = shots[SUB]; if (!sh) throw new Error('no shot ' + SUB); const S = sh.set(); const X = (sh.init && sh.init(S)) || {};
  // rusted metal walls take almost no light, so interiors glow faintly in their own colour: readable on a phone without lifting the picture afterwards
  if (S.lift) S.sc.traverse(m => { const a = m.material; if (a && a.isMeshStandardMaterial && a.map && a.metalness > 0.1 && !a.userData.lift) { a.userData.lift = 1; a.emissive.set(S.lift); a.emissiveIntensity = S.liftK || 0.09; a.metalness = 0.1; } });
  // tracking camera: the mover's place at mid-shot is the reference, so the framing there is unchanged and the camera travels with the walker before and after it
  MOVER = null; S.tick(T0 + D / 2); sh.update(S, D / 2, 0.5, X, T0 + D / 2); const ref = MOVER && sh.track !== false && { f: MOVER, p: MOVER.root.position.clone() };
  mount({ update(t) { const u = t - T0; S.st.grade.uniforms.fade.value = 0; S.tick(t); MOVER = null; sh.update(S, u, clamp01(u / D), X, t); if (ref) S.cam.position.addScaledVector(ref.f.root.position.clone().sub(ref.p), sh.track ?? 0.8); S.st.render(t); } });
}
