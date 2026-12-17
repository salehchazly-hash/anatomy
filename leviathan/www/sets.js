// The Leviathan: sets. Each build*() makes its own stage and returns S = { st, sc, cam, tick(t), add(...), focus(p), ... }.
import { THREE, makeStage, buildTextures, TEX, PAL, makeSky, makeSea, heightMesh, makeSteam, makeMist, fbm, vnoise, rng, ease, lerp, clamp01, radialTex } from './world.js';
import { V, M, box, cyl, IRON, BRASS, makeBugs, makeShells, makeCrowd, makeLampRow, makeStalk, makeJar, makeVial, makeCase, makeWheelDoor, makeLadder, makeFish, glow } from './lev.js';
const smooth = x => ease(clamp01(x));
const tex = (t, rx, ry) => { const c = t.clone(); c.repeat.set(rx, ry); c.needsUpdate = true; return c; };
const plane = (w, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); o.rotation.x = -Math.PI / 2; o.position.set(x, y, z); o.receiveShadow = true; return o; };

function base(o, sun = V(-0.4, 1, 0.5), span = 14) {
  const st = makeStage(o); buildTextures(); const S = { st, sc: st.scene, cam: st.camera, ticks: [], sunDir: sun.normalize() };
  S.tick = t => { for (const f of S.ticks) f(t); };
  S.add = (...fs) => { for (const f of fs) { S.sc.add(f.root || f); if (f.pole) S.sc.add(f.pole); } return fs[0]; };
  const c = st.key.shadow.camera; c.left = c.bottom = -span; c.right = c.top = span; c.far = 400; c.updateProjectionMatrix();
  S.focus = p => { st.key.target.position.copy(p); st.key.position.copy(p).addScaledVector(S.sunDir, 150); }; S.focus(V(0, 0, 0)); return S;
}
function noiseTex(seed, thr = 0.5) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), id = g.createImageData(256, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const v = clamp01((fbm(x * 0.05 + seed, y * 0.05, 4) - thr + 0.25) * 2.2) * 255, i = (y * 256 + x) * 4; id.data[i] = id.data[i + 1] = id.data[i + 2] = 255; id.data[i + 3] = v; } g.putImageData(id, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }

// ================= the shore: sea at +z, land at -z; the Leviathan slides along +x offshore =================
export const SHIP = { R: 40, cy: -26, cz: 66, hatchA: 0, hatchB: 150 }; // hull circle in the y/z plane; near side meets the water at z = cz - 30.4
export const beachH = (x, z) => z > 0 ? -z * 0.02 - smooth((z - 45) / 30) * 8 : -z * 0.055 + smooth((-z - 22) / 30) * (fbm(x * 0.03 + 9, z * 0.05, 4) * 7 - 1.2) + (fbm(x * 0.2, z * 0.2, 3) - 0.5) * 0.12;
const hullZ = y => SHIP.cz - Math.sqrt(SHIP.R * SHIP.R - (y - SHIP.cy) ** 2); // z of the shore-side hull skin at height y
export function buildShore(o = {}) {
  const dawn = !!o.dawn, green = o.green || 0;
  const dark = !dawn && !!o.bugs; // colour clock: clear day until the swarm is in the shot
  const S = base({ fogDensity: o.fog ?? (dawn ? 0.006 : dark ? 0.013 : 0.008), exposure: dawn ? 1.2 : dark ? 1.25 : 1.15, bloom: 0.5 }, dawn ? V(0.9, 0.28, -0.25) : V(-0.3, 1, 0.6), 22); const { st, sc } = S;
  const sky = makeSky({ cloud: dawn ? 0.55 : 0.95, top: new THREE.Color(dawn ? '#1b3a44' : dark ? '#0d2328' : '#1d3d42'), hor: new THREE.Color(dawn ? '#8fa9a0' : dark ? '#4e7072' : '#7a9796') }); sc.add(sky); sky.userData.u.warm.value = dawn ? 1.4 : 0;
  sc.fog.color.set(dawn ? '#5f8580' : dark ? '#3b6264' : '#5b8082'); st.hemi.intensity = dawn ? 1.5 : dark ? 1.35 : 1.7; st.key.intensity = dawn ? 2.2 : dark ? 1.1 : 1.7; if (dawn) st.key.color.set('#ffd6a0'); st.fill.intensity = 0.8;
  const stx = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); stx.needsUpdate = true;
  const sea = makeSea({ amp: 0.22, shoreTex: stx, foam: 0.9 }); sea.userData.u.skyC.value.set(dawn ? '#7d9a94' : '#456769'); sc.add(sea);
  const sand = new THREE.Color('#77807c'), wet = new THREE.Color('#3d4a4b'), dead = new THREE.Color('#5c6258'), grass = new THREE.Color('#4f9a3a');
  const land = heightMesh(520, 200, 400, 180, (x, z) => beachH(x, z - 70), (x, y, z) => { const zz = z - 70, d = smooth((-zz - 20) / 25); const c = sand.clone().lerp(wet, smooth(1 - (-zz) / 7)).lerp(dead, d * 0.8).lerp(grass, d * green * (0.55 + 0.45 * fbm(x * 0.08, zz * 0.08, 3))); return c.multiplyScalar(0.8 + 0.4 * fbm(x * 0.5, zz * 0.5, 2)); }, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  land.position.z = -70; land.receiveShadow = true; sc.add(land);
  if (green) { const R = rng(31), n = 5000, bl = new THREE.ConeGeometry(0.05, 0.6, 3); bl.translate(0, 0.3, 0); const im = new THREE.InstancedMesh(bl, M('#62b048', { roughness: 0.8, metalness: 0, emissive: '#1f5a14', emissiveIntensity: 0.5 }), n), A = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); let k = 0;
    while (k < n) { const x = (R() - 0.5) * 300, z = -24 - R() * R() * 110, s = 0.6 + R() * 1.2; e.set((R() - 0.5) * 0.5, R() * 6, (R() - 0.5) * 0.5); A.compose(V(x, beachH(x, z) - 0.03, z), q.setFromEuler(e), V(s, s, s)); im.setMatrixAt(k++, A); } sc.add(im); }
  // the ruin, seen from outside (inside is buildRuin)
  const ruin = new THREE.Group(), wm = new THREE.MeshStandardMaterial({ map: tex(TEX.stone, 2, 1), color: '#aab3b2', roughness: 0.8 }); for (const [x, z, w, h, r] of [[-3.5, 0, 0.4, 3.4, 0], [3.5, 0, 0.4, 2.2, 0], [-1.9, -3, 3.6, 3.0, 1], [2.1, -3, 3.2, 1.6, 1], [-2.4, 3, 2.6, 2.8, 1], [2.6, 3, 2.2, 3.3, 1]]) ruin.add(box(r ? w : 0.4, h, r ? 0.4 : 6.4, wm, x, h / 2, z));
  ruin.position.set(-14, beachH(-14, -31) - 0.2, -31); sc.add(ruin);
  // the Leviathan
  const lev = new THREE.Group(), L = 720, prof = []; for (let i = 0; i <= 48; i++) { const u = i / 48; prof.push(new THREE.Vector2(Math.max(0.01, SHIP.R * Math.pow(Math.sin(Math.PI * u), 0.3)), (u - 0.5) * L)); }
  const hg = new THREE.LatheGeometry(prof, 72); hg.rotateZ(Math.PI / 2); const hull = new THREE.Mesh(hg, new THREE.MeshStandardMaterial({ map: tex(TEX.hull, 8, 36), color: '#6f8284', roughness: 0.55, metalness: 0.45 })); hull.position.set(0, SHIP.cy, SHIP.cz); hull.castShadow = hull.receiveShadow = true; lev.add(hull);
  const wy = 8.5, wz = hullZ(wy), wn = Math.atan2(wy - SHIP.cy, SHIP.cz - wz), wins = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5, 0.8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.9, 0.85), side: THREE.DoubleSide }), 110), A = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(wn - Math.PI / 2, Math.PI, 0)); let wi = 0;
  for (let i = 0; i < 110; i++) { if (i % 9 === 4) continue; A.compose(V((i - 55) * 5.2, wy, wz - 0.06), q, V(1, 1, 1)); wins.setMatrixAt(wi++, A); } wins.count = wi; wins.frustumCulled = false; lev.add(wins); S.wins = wins; wins.visible = o.wins !== false;
  const hatches = [SHIP.hatchA, SHIP.hatchB].map(hx => { const g = new THREE.Group(), z = hullZ(1.6); g.position.set(hx, 0, z); g.add(box(3.4, 3.2, 0.5, M('#07090a', { metalness: 0 }), 0, 1.6, 0.9)); for (const s of [-1, 1]) g.add(box(0.25, 3.3, 0.5, IRON, s * 1.8, 1.6, 0.6)); g.add(box(3.9, 0.25, 0.5, IRON, 0, 3.3, 0.9));
    const door = new THREE.Group(); door.position.set(0, 0.12, 0.15); door.add(box(3.3, 3.1, 0.14, M('#4a595b', { metalness: 0.6 }), 0, 1.55, 0)); for (let i = 0; i < 5; i++) door.add(box(3.3, 0.05, 0.05, IRON, 0, 0.4 + i * 0.6, -0.09)); g.add(door); const l = new THREE.PointLight('#ffae5a', 1.2, 9, 1.6); l.position.set(0, 2.3, 0.6); g.add(l); g.userData = { door, open: k => { door.rotation.x = -k * 1.63; } }; lev.add(g); return g; });
  // rope trailing from hatch B, floating astern (-x)
  const rc = new THREE.CatmullRomCurve3([V(SHIP.hatchB - 1.2, 0.5, hullZ(1.6) + 0.2), V(SHIP.hatchB - 2.5, 0.06, hullZ(1.6) - 1.5), V(SHIP.hatchB - 7, 0.04, hullZ(1.6) - 2.4), V(SHIP.hatchB - 13, 0.04, hullZ(1.6) - 2.0)]); const rope = new THREE.Mesh(new THREE.TubeGeometry(rc, 40, 0.04, 6), M('#a08a5c', { roughness: 0.95, metalness: 0 })); lev.add(rope); S.ropeEnd = V(SHIP.hatchB - 13, 0.1, hullZ(1.6) - 2.0);
  const wk = noiseTex(3, 0.5); wk.repeat.set(60, 1); const wake = plane(L * 0.9, 7, new THREE.MeshBasicMaterial({ map: wk, color: '#d2e6e2', transparent: true, opacity: 0.6, depthWrite: false }), 0, 0.22, hullZ(0) - 2.5); lev.add(wake);
  // top deck with a rail and round hatches (dawn)
  const deck = new THREE.Group(); deck.add(box(300, 0.4, 9, M('#465456', { metalness: 0.5 }), 0, 13.95, SHIP.cz - 12)); const rz = SHIP.cz - 16.3; for (let x = -40; x <= 40; x += 2) deck.add(cyl(0.035, 0.035, 1.1, IRON, x, 14.7, rz, 6)); for (const y of [14.75, 15.25]) deck.add(box(80, 0.05, 0.05, IRON, 0, y, rz));
  S.lids = []; for (let i = 0; i < 9; i++) { const hx = (i - 4) * 9, g = new THREE.Group(); g.position.set(hx, 14.16, SHIP.cz - 11); g.add(cyl(0.75, 0.75, 0.12, M('#05070a'), 0, 0.03, 0, 20)); const lid = new THREE.Group(); lid.position.set(0, 0.08, 0.75); const d = cyl(0.8, 0.8, 0.08, M('#55666a', { metalness: 0.6 }), 0, 0, -0.75, 20); lid.add(d); g.add(lid); deck.add(g); S.lids.push(lid); }
  lev.add(deck); sc.add(lev); S.deckY = 14.16; S.railZ = rz; S.deckZ = SHIP.cz - 12;
  // tide sheet for the dawn scene: reach = metres up the sand
  const sw = noiseTex(8, 0.42); sw.repeat.set(30, 2); const swash = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: sw, color: '#dbeeea', transparent: true, opacity: 0.75, depthWrite: false })); swash.visible = false; sc.add(swash);
  S.swash = reach => { swash.visible = true; const zc = (3 - reach) / 2; swash.scale.set(400, 3 + reach, 1); swash.position.set(0, -zc * 0.055 + 0.07, zc); swash.rotation.x = -Math.PI / 2 + Math.atan(0.055); sw.offset.y = reach * 0.03; };
  // sand that shivers before they come
  const R = rng(17), np = 6000, pp = new Float32Array(np * 3), ps = []; for (let i = 0; i < np; i++) { const x = (R() - 0.5) * 120, z = -24 - R() * 40; ps.push([x, beachH(x, z), z, R() * 6.3]); } const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const grains = new THREE.Points(pg, new THREE.PointsMaterial({ color: '#b9c4bd', size: 0.03, transparent: true, opacity: 0.55 })); grains.frustumCulled = false; grains.visible = false; sc.add(grains);
  S.shiver = (amt, t) => { grains.visible = amt > 0; for (let i = 0; i < np; i++) { const p = ps[i]; pp[i * 3] = p[0]; pp[i * 3 + 1] = p[1] + 0.02 + Math.abs(Math.sin(t * 31 + p[3])) * 0.16 * amt * (0.4 + 0.6 * vnoise(p[0] * 0.1 + t * 0.6, p[2] * 0.1)); pp[i * 3 + 2] = p[2]; } pg.attributes.position.needsUpdate = true; };
  const mist = makeMist([{ z: -75, y: 7, w: 500, h: 22, op: dawn ? 0.25 : 0.55 }, { z: 20, y: 5, w: 500, h: 16, op: dawn ? 0.15 : 0.4, seed: 3 }]); sc.add(mist);
  S.bugs = makeBugs(o.bugs || 1); sc.add(S.bugs);
  S.lev = lev; S.hatches = hatches; S.sea = sea; S.ground = beachH; S.ruin = ruin; S.hullZ = hullZ; S.shipX = x => { lev.position.x = x; wk.offset.x = -x * 0.01; }; S.wake = wake;
  S.ticks.push(t => { sky.userData.u.time.value = t; sea.userData.u.time.value = t; mist.userData.tick(t); sea.position.x = Math.round(S.cam.position.x / 8) * 8; sea.position.z = Math.round(S.cam.position.z / 8) * 8; });
  return S;
}

// ================= the ruin: a dead clinic. Door to the sea at +z, shelves on -x, table at centre, rotten floor near the door =================
export function buildRuin(o = {}) {
  const S = base({ fogDensity: 0.03, exposure: 1.3, bloom: 0.6 }, V(0.25, 0.5, 1), 8); const { st, sc } = S; sc.background = new THREE.Color('#40686a'); sc.fog.color.set('#2c4a4d'); st.hemi.intensity = 0.95; st.key.intensity = 1.6; st.fill.intensity = 0.45;
  const wm = new THREE.MeshStandardMaterial({ map: tex(TEX.stone, 2, 1), color: '#9aa5a4', roughness: 0.85 }), fm = new THREE.MeshStandardMaterial({ map: tex(TEX.wood, 2, 2), color: '#7d7a70', roughness: 0.7 });
  sc.add(plane(8, 7, fm, 0, 0, 0)); sc.add(box(8, 3.4, 0.3, wm, 0, 1.7, -3.5), box(0.3, 3.4, 7, wm, -4, 1.7, 0), box(0.3, 3.4, 2.4, wm, 4, 1.7, -2.3), box(0.3, 1.1, 2.2, wm, 4, 0.55, 0), box(0.3, 3.4, 2.4, wm, 4, 1.7, 2.3));
  sc.add(box(2.6, 3.4, 0.3, wm, -2.7, 1.7, 3.5), box(2.6, 3.4, 0.3, wm, 2.7, 1.7, 3.5), box(2.8, 0.9, 0.3, wm, 0, 2.95, 3.5)); // door gap 2.8 wide in the +z wall
  for (const x of [-2.5, 0, 2.5]) sc.add(box(0.22, 0.26, 7.2, fm, x, 3.3, 0)); S.beam = V(0, 3.17, 1.2); sc.add(box(8, 0.22, 0.26, fm, 0, 3.3, 1.2));
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'); g.fillStyle = '#b8bdb6'; g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgba(150,60,50,0.55)'; g.fillRect(100, 40, 56, 176); g.fillRect(40, 100, 176, 56); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${150 + (i * 7) % 60},${160 + (i * 3) % 50},${150 + (i * 5) % 50},0.5)`; g.fillRect((i * 53) % 256, (i * 97) % 256, 4 + i % 9, 3 + i % 6); }
  const cross = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(cv), color: '#7f8884', roughness: 0.9 })); cross.position.set(1.4, 2.0, -3.34); sc.add(cross);
  const sm = M('#4b5556', { metalness: 0.5 }); for (const y of [0.5, 1.2, 1.9]) { sc.add(box(0.5, 0.05, 4.4, sm, -3.6, y, -0.6)); for (let i = 0; i < 7; i++) if ((i * 7 + y * 10) % 5 > 1) sc.add(cyl(0.05, 0.05, 0.2 + (i % 3) * 0.06, M('#62706f', { roughness: 0.3 }), -3.6, y + 0.14, -2.5 + i * 0.62, 8)); } for (const z of [-2.8, 1.6]) sc.add(box(0.5, 2.1, 0.06, sm, -3.6, 1.05, z));
  sc.add(box(1.5, 0.07, 0.8, fm, -0.6, 0.86, -1.6)); for (const [x, z] of [[-1.25, -1.9], [0.05, -1.9], [-1.25, -1.3], [0.05, -1.3]]) sc.add(box(0.07, 0.86, 0.07, fm, x, 0.43, z));
  S.kase = makeCase(); S.kase.position.set(-0.6, 0.895, -1.6); sc.add(S.kase); S.tableY = 0.895;
  const hole = plane(0.7, 0.7, new THREE.MeshBasicMaterial({ color: '#020303' }), 1.6, 0.012, 1.7); hole.visible = false; sc.add(hole); S.hole = hole;
  const out = glow('#9fd0cc', 7, 6, 0.55); out.position.set(0, 1.6, 4.6); sc.add(out); const ray = glow('#9fd0cc', 3.5, 5, 0.16); ray.position.set(0.2, 1.3, 2.2); sc.add(ray);
  const dl = new THREE.PointLight('#8fc4c4', 5, 9, 1.4); dl.position.set(0, 2, 2.9); sc.add(dl);
  const R = rng(5), n = 260, dp = new Float32Array(n * 3), ds = []; for (let i = 0; i < n; i++) ds.push([(R() - 0.5) * 7, R() * 3, (R() - 0.5) * 6, R() * 6]); const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: '#cfe2dc', size: 0.012, transparent: true, opacity: 0.5 })); sc.add(dust);
  S.ticks.push(t => { for (let i = 0; i < n; i++) { const d = ds[i]; dp[i * 3] = d[0] + Math.sin(t * 0.2 + d[3]) * 0.2; dp[i * 3 + 1] = (d[1] - t * 0.02 + 30) % 3; dp[i * 3 + 2] = d[2] + Math.cos(t * 0.17 + d[3]) * 0.2; } dg.attributes.position.needsUpdate = true; });
  S.focus(V(0, 0, 0)); return S;
}

// ================= the nest: a hollow under the ruin, one crack of daylight =================
export function buildNest(o = {}) {
  const S = base({ fogDensity: 0.05, exposure: 1.35, bloom: 0.7 }, V(0.1, 1, 0.15), 7); const { st, sc } = S; sc.background = new THREE.Color('#050b0c'); sc.fog.color.set('#0b1719'); st.hemi.intensity = 0.8; st.key.intensity = 0.0; st.fill.intensity = 0.5;
  const gh = (x, z) => Math.pow(Math.hypot(x, z) / 7, 2.4) * 3 + (fbm(x * 0.5, z * 0.5, 3) - 0.5) * 0.3; S.ground = gh;
  const gm = new THREE.MeshStandardMaterial({ map: tex(TEX.stone, 4, 4), color: '#7d8a8c', roughness: 0.9 }); const fl = heightMesh(20, 20, 80, 80, gh, () => new THREE.Color(1, 1, 1), new THREE.MeshStandardMaterial({ map: gm.map, vertexColors: false, color: '#7d8a8c', roughness: 0.9 })); fl.receiveShadow = true; sc.add(fl);
  let dg = new THREE.IcosahedronGeometry(8.5, 5); const dp = dg.attributes.position; for (let i = 0; i < dp.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(dp, i), n = 1 + (fbm(v.x * 0.4 + 3, v.y * 0.4 + v.z * 0.3, 4) - 0.5) * 0.5; dp.setXYZ(i, v.x * n, Math.max(-1, v.y * 0.62 * n), v.z * n); } dg.computeVertexNormals(); const dome = new THREE.Mesh(dg, new THREE.MeshStandardMaterial({ map: gm.map, color: '#59676a', roughness: 0.95, side: THREE.BackSide })); sc.add(dome);
  const sun = new THREE.SpotLight('#d9f2ea', 170, 16, 0.2, 0.6, 1.3); sun.position.set(0.9, 8, 0.4); sun.target.position.set(0, 0, 0); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sc.add(sun, sun.target);
  const cg = new THREE.ConeGeometry(1.5, 8, 24, 1, true); cg.translate(0, -4, 0); const shaft = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: '#bfe6dc', transparent: true, opacity: 0.018, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); shaft.position.set(0.9, 8, 0.4); shaft.rotation.z = -0.11; sc.add(shaft); const crack = glow('#e6fff6', 1.6, 0.5, 1); crack.position.set(0.9, 5.25, 0.4); sc.add(crack);
  sc.add(makeShells(o.shells || 420, R => { const a = R() * 6.3, r = 0.7 + Math.pow(R(), 0.7) * 5.2; return V(Math.cos(a) * r, gh(Math.cos(a) * r, Math.sin(a) * r) + 0.05 + R() * R() * 0.5, Math.sin(a) * r); }));
  S.stalk = makeStalk(true, 0.5); S.stalk.position.set(0, gh(0, 0), 0); sc.add(S.stalk); const gl = new THREE.PointLight('#7fe05a', 0.5, 2.5, 1.5); gl.position.set(0, 0.6, 0.2); sc.add(gl); S.stalkLight = gl;
  // a small bird: body and two wings; flap 0..1
  const bird = new THREE.Group(), bm = M('#6a7d80', { metalness: 0 }); const bb = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), bm); bb.scale.set(0.03, 0.03, 0.055); bird.add(bb); const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.03, 0.1, 0, 0, 0, 0, -0.03], 3)); wg.computeVertexNormals(); const wings = [1, -1].map(s => { const w = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: '#6a7d80', side: THREE.DoubleSide })); w.scale.x = s; bird.add(w); return w; }); bird.userData.flap = a => wings.forEach((w, i) => w.rotation.z = (i ? -1 : 1) * a); bird.visible = false; sc.add(bird); S.bird = bird;
  S.focus(V(0, 0, 0)); return S;
}

// ================= ship interiors =================
// a steel hall along z, centred on the origin: ribs, pipes, optional water on the floor
function hall(S, { w, h, len, rib = 2.5, tint = '#8a9a9c', water = 0, floorTint }) {
  const sc = S.sc, wm = new THREE.MeshStandardMaterial({ map: tex(TEX.shed, len / 5, h / 3), color: tint, roughness: 0.6, metalness: 0.12 }), fm = new THREE.MeshStandardMaterial({ map: tex(TEX.tank, w / 3, len / 3), color: floorTint || tint, roughness: 0.5, metalness: 0.2 }), em = new THREE.MeshStandardMaterial({ map: tex(TEX.shed, w / 4, h / 3), color: tint, roughness: 0.6, metalness: 0.12 });
  sc.add(plane(w, len, fm, 0, 0, 0)); const ce = plane(w, len, wm, 0, h, 0); ce.rotation.x = Math.PI / 2; sc.add(ce);
  for (const s of [-1, 1]) { const wl = new THREE.Mesh(new THREE.PlaneGeometry(len, h), wm); wl.position.set(s * w / 2, h / 2, 0); wl.rotation.y = -s * Math.PI / 2; wl.receiveShadow = true; sc.add(wl); const e = new THREE.Mesh(new THREE.PlaneGeometry(w, h), em); e.position.set(0, h / 2, s * len / 2); e.rotation.y = s > 0 ? Math.PI : 0; sc.add(e); }
  const n = Math.floor(len / rib) + 1, post = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, h, 0.3), IRON, n * 2), beam = new THREE.InstancedMesh(new THREE.BoxGeometry(w, 0.3, 0.3), IRON, n), A = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { const z = -len / 2 + i * rib + 0.2; A.makeTranslation(-w / 2 + 0.11, h / 2, z); post.setMatrixAt(i * 2, A); A.makeTranslation(w / 2 - 0.11, h / 2, z); post.setMatrixAt(i * 2 + 1, A); A.makeTranslation(0, h - 0.15, z); beam.setMatrixAt(i, A); } post.castShadow = beam.castShadow = true; sc.add(post, beam);
  for (const [x, r] of [[-w * 0.3, 0.11], [-w * 0.22, 0.06], [w * 0.33, 0.14]]) { const p = cyl(r, r, len, M('#4d5b5d', { metalness: 0.7, roughness: 0.4 }), x, h - 0.5 - r, 0, 10); p.rotation.x = Math.PI / 2; sc.add(p); }
  if (water) { S.water = plane(w, len, new THREE.MeshStandardMaterial({ color: '#0a2226', roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.86 }), 0, water, 0); sc.add(S.water); }
}
function interior(o, bg = '#1c3a40') { const S = base(o, V(0.15, 1, 0.3), 12); S.sc.background = new THREE.Color(bg); S.sc.fog.color.set(bg); S.st.hemi.groundColor.set(bg).multiplyScalar(2.2); S.lift = /^#2a/.test(bg) ? '#d39a6a' : '#86bcc1'; return S; } // bounce light from below, or walls and ceilings go black

// ---- the bottom: ballast deck. Aisle along z, flooded; people on low platforms both sides; lamp row on the -x wall; wheel door at the far (-z) end; Maryam's mat at (4.6, ., 2)
export function buildBallast(o = {}) {
  const S = interior({ fogDensity: 0.016, exposure: 1.5, bloom: 0.5 }); const { st, sc } = S; st.hemi.intensity = 3; st.hemi.color.set('#6fa5aa'); st.key.intensity = 1.5; st.fill.intensity = 1.2;
  hall(S, { w: 14, h: 3.3, len: 70, rib: 2.2, water: 0.08, tint: '#6f8386' }); S.PY = 0.26;
  const pm = new THREE.MeshStandardMaterial({ map: tex(TEX.wood, 1, 8), color: '#6b6f68', roughness: 0.8 }); for (const s of [-1, 1]) sc.add(box(3.4, S.PY, 70, pm, s * 5.2, S.PY / 2, 0));
  const R = rng(o.seed || 3), list = []; for (let z = -33; z < 33; z += 0.95) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const x = s * (3.9 + k * 0.95 + R() * 0.4), zz = z + R() * 0.6; if (R() < 0.22 || (x > 2.6 && zz > -0.6 && zz < 4.8) || (x < -2.5 && Math.abs(zz - 1) < 1.8 && k === 2)) continue; list.push({ x, y: S.PY, z: zz, ry: -s * Math.PI / 2 + (R() - 0.5) * 1.4, s: 0.75 + R() * 0.3, sit: R() < 0.78 }); }
  sc.add(makeCrowd(list));
  const mat = box(1.8, 0.07, 0.8, M('#4a5c5c', { roughness: 1, metalness: 0 }), 4.6, S.PY + 0.035, 2); sc.add(mat, box(0.4, 0.1, 0.5, M('#6a7c7a', { roughness: 1, metalness: 0 }), 5.25, S.PY + 0.1, 2)); S.mat = V(4.6, S.PY + 0.07, 2);
  S.lamps = makeLampRow({ s: 1.5, power: 1.5, reach: 10 }); S.lamps.position.set(-6.8, 2.3, 1); S.lamps.rotation.y = Math.PI / 2; sc.add(S.lamps);
  S.door = makeWheelDoor(1.15); S.door.position.set(0, 1.45, -34.8); sc.add(S.door); const dl = new THREE.PointLight('#6fb0b6', 4, 14, 1.4); dl.position.set(0, 2.6, -31); sc.add(dl);
  const lad = makeLadder(3.3); lad.position.set(-6.4, 0, 9); lad.rotation.y = Math.PI / 2; sc.add(lad); S.ladder = V(-6.2, 0, 9);
  for (const z of [-12, 4, 18]) { const l = new THREE.PointLight('#5f9da3', 3.2, 16, 1.3); l.position.set(0, 2.9, z); sc.add(l); }
  if (o.memory) { st.grade.uniforms.memory.value = 1; const w = new THREE.PointLight('#ffb060', 5, 7, 1.4); w.position.set(4.2, 1.6, 2.8); sc.add(w); }
  return S;
}

// ---- the engine deck: the great shaft across the back, furnace slots behind it, the chained lever at (5, ., 1.5), floor grating at (-3, ., 3), ceiling hatch and ladder at (-6.5, ., -1)
export function buildEngine(o = {}) {
  const S = interior({ fogDensity: 0.014, exposure: 1.4, bloom: 0.65 }, '#2a211c'); const { st, sc } = S; st.hemi.intensity = 2.5; st.key.intensity = 1.2; st.fill.intensity = 1;
  hall(S, { w: 20, h: 7, len: 28, rib: 3.5, tint: '#7b8788' });
  const sm = M('#6c787a', { metalness: 0.85, roughness: 0.3 }), shaft = new THREE.Group(); const sb = cyl(1.2, 1.2, 20, sm, 0, 0, 0, 28); sb.rotation.z = Math.PI / 2; shaft.add(sb);
  for (const x of [-7, -2.3, 2.3, 7]) { const f = cyl(1.65, 1.65, 0.35, sm, x, 0, 0, 28); f.rotation.z = Math.PI / 2; shaft.add(f); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; shaft.add(box(0.5, 0.16, 0.16, IRON, x, Math.cos(a) * 1.45, Math.sin(a) * 1.45)); } } for (let i = 0; i < 3; i++) shaft.add(box(18, 0.07, 0.3, M('#8a5a2a', { metalness: 0.6 }), 0, Math.cos(i * 2.1) * 1.2, Math.sin(i * 2.1) * 1.2));
  shaft.position.set(0, 1.9, -8); sc.add(shaft); S.shaft = shaft; for (const x of [-9.3, -4.6, 0, 4.6, 9.3]) sc.add(box(1.0, 1.4, 2.2, M('#3a4648', { metalness: 0.6 }), x, 0.7, -8));
  const hot = new THREE.MeshStandardMaterial({ color: '#2a1208', emissive: '#ff6a1a', emissiveIntensity: 2.6 }); S.hot = hot; for (const x of [-6, 0, 6]) sc.add(box(2.6, 0.5, 0.1, hot, x, 4.6, -13.9), box(2.6, 0.18, 0.1, hot, x, 5.4, -13.9));
  S.heat = [-7, 7].map(x => { const l = new THREE.PointLight('#ff7a2a', 26, 24, 1.3); l.position.set(x, 4.4, -11.5); sc.add(l); return l; }); const fr = new THREE.PointLight('#ffb070', 5, 16, 1.4); fr.position.set(0, 4, 6); sc.add(fr);
  S.steam = [-4.6, 4.6].map(x => { const s = makeSteam({ rise: 2.4, size: 0.5, color: '#d8c4b0', count: 30 }); s.position.set(x, 1.5, -6.8); sc.add(s); return s; });
  // grating in the floor, lifts on a hinge
  const gt = document.createElement('canvas'); gt.width = gt.height = 128; const gg = gt.getContext('2d'); gg.fillStyle = '#10181a'; gg.fillRect(0, 0, 128, 128); gg.strokeStyle = '#7b898b'; gg.lineWidth = 5; for (let i = 0; i <= 128; i += 16) { gg.beginPath(); gg.moveTo(i, 0); gg.lineTo(i, 128); gg.moveTo(0, i); gg.lineTo(128, i); gg.stroke(); }
  sc.add(plane(1.5, 1.5, new THREE.MeshBasicMaterial({ color: '#020405' }), -3, 0.012, 3)); const grate = new THREE.Group(); grate.position.set(-3, 0.03, 2.25); const gp = plane(1.5, 1.5, new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(gt), metalness: 0.6, roughness: 0.5, side: THREE.DoubleSide }), 0, 0, 0.75); grate.add(gp); sc.add(grate); S.grate = grate; S.grateAt = V(-3, 0, 3);
  // the lever: rusted, chained to a ring in the floor. pull(k) swings it over
  const rust = M('#7a4a2a', { metalness: 0.5, roughness: 0.7 }), lv = new THREE.Group(); lv.position.set(5, 0.25, 1.5); lv.add(box(0.1, 3.0, 0.1, rust, 0, 1.5, 0)); const knob = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), IRON); knob.position.y = 3.05; lv.add(knob); sc.add(lv, box(0.9, 0.25, 0.7, IRON, 5, 0.125, 1.5)); lv.rotation.x = 0.28; S.lever = lv; S.pull = k => { lv.rotation.x = lerp(0.28, -0.75, k); };
  const chain = new THREE.Group(); for (let i = 0; i < 9; i++) { const l = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.016, 6, 10), rust); l.position.set(5, 0.12 + i * 0.105, 2.0 - i * 0.012); l.rotation.y = i % 2 ? Math.PI / 2 : 0; l.rotation.x = 0.1; chain.add(l); } sc.add(chain); S.chain = chain;
  const lad = makeLadder(7, 0.55); lad.position.set(-6.5, 0, -1); sc.add(lad); const ch = plane(1.1, 1.1, new THREE.MeshBasicMaterial({ color: '#020405' }), -6.5, 6.98, -0.6); ch.rotation.x = Math.PI / 2; sc.add(ch); S.ladder = V(-6.5, 0, -0.55);
  // brass speaking tube down from the ceiling; its mouth is where the stalks fall from
  const tb = cyl(0.07, 0.07, 3.2, BRASS, 1.2, 5.4, 2.2, 10); const mo = cyl(0.07, 0.18, 0.3, BRASS, 1.2, 3.7, 2.2, 14); sc.add(tb, mo); S.mouth = V(1.2, 3.55, 2.2);
  S.lamps = makeLampRow({ s: 1.7, power: 1.2, reach: 9 }); S.lamps.position.set(4.6, 3.6, -5.2); sc.add(S.lamps);
  S.ticks.push(t => S.steam.forEach(s => s.userData.u.time.value = t));
  S.spin = a => { shaft.rotation.x = a; };
  return S;
}

// ---- the top: the Captain's room. Window wall at z=-5 (sea, low sun, far coast); table at centre; lamp row and speaking tubes on the -x wall; door on the +x wall at z=2.
// o.dine = the elite's table instead of the Captain's
export function buildTop(o = {}) {
  const S = base({ fogDensity: 0.0007, exposure: 1.05, bloom: 0.65 }, V(0.42, 0.2, -1), 11); const { st, sc } = S; sc.fog.color.set('#6f8f8c'); st.hemi.intensity = 2.2; st.hemi.groundColor.set('#6b5a44'); S.lift = '#cfae82'; st.key.color.set('#ffc98a'); st.key.intensity = 3.0; st.fill.intensity = 0.3; st.fill.position.set(-20, 30, 60);
  const sky = makeSky({ cloud: 0.6, top: new THREE.Color('#16323a'), hor: new THREE.Color('#9fb0a2') }); sky.userData.u.warm.value = 2.2; sc.add(sky);
  const stx = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); stx.needsUpdate = true; const sea = makeSea({ amp: 0.6, shoreTex: stx, foam: 0.6 }); sea.position.y = -11; sea.userData.u.skyC.value.set('#a9b59f'); sc.add(sea);
  const sun = glow('#ffd49a', 520, 520, 1); sun.position.set(560, 70, -1400); sc.add(sun); const core = glow('#fff1d6', 120, 120, 1); core.position.copy(sun.position); sc.add(core);
  const coast = heightMesh(3600, 60, 300, 4, (x, z) => 6 + fbm(x * 0.004, 2, 4) * 34, () => new THREE.Color('#1d2f2e'), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); coast.position.set(-200, -11, -1250); sc.add(coast); S.coast = V(-200, 8, -1250);
  const wm = new THREE.MeshStandardMaterial({ map: tex(TEX.shed, 3, 1), color: '#8f9c9a', roughness: 0.55, metalness: 0.35 }), fm = new THREE.MeshStandardMaterial({ map: tex(TEX.wood, 3, 3), color: '#8a7a66', roughness: 0.45 }), W = 13, Hh = 4.4;
  sc.add(plane(W, 10, fm, 0, 0, 0)); const ce = plane(W, 10, wm, 0, Hh, 0); ce.rotation.x = Math.PI / 2; sc.add(ce);
  sc.add(box(0.3, Hh, 10, wm, -W / 2, Hh / 2, 0), box(0.3, Hh, 10, wm, W / 2, Hh / 2, 0), box(W, Hh, 0.3, wm, 0, Hh / 2, 5)); sc.add(box(W, 0.75, 0.35, wm, 0, 0.375, -5), box(W, 0.55, 0.35, wm, 0, Hh - 0.275, -5)); for (let x = -W / 2; x <= W / 2 + 0.01; x += W / 8) sc.add(box(0.16, Hh, 0.3, IRON, x, Hh / 2, -5));
  S.door = V(W / 2 - 0.2, 0, 2); sc.add(box(0.12, 2.5, 1.3, M('#39464a', { metalness: 0.6 }), W / 2 - 0.2, 1.25, 2));
  const tm = new THREE.MeshStandardMaterial({ map: tex(TEX.wood, 1, 1), color: '#6a5642', roughness: 0.4 }); S.TY = 0.98;
  if (o.dine) { sc.add(box(7, 0.08, 1.3, tm, 0, S.TY - 0.04, -1.5)); for (const x of [-3.2, 3.2]) for (const z of [-2, -1]) sc.add(box(0.1, S.TY - 0.08, 0.1, tm, x, (S.TY - 0.08) / 2, z)); for (let i = 0; i < 7; i++) { const f = makeFish(true); f.scale.setScalar(1.5); f.position.set(-2.7 + i * 0.9, S.TY, -1.5 + (i % 2 ? 0.2 : -0.2)); f.rotation.y = i; sc.add(f, cyl(0.2, 0.17, 0.02, M('#d9d3c4', { roughness: 0.3 }), f.position.x, S.TY + 0.005, f.position.z, 20)); } }
  else { sc.add(box(2.8, 0.08, 1.2, tm, 0, S.TY - 0.04, -1)); for (const x of [-1.3, 1.3]) for (const z of [-1.5, -0.5]) sc.add(box(0.09, S.TY - 0.08, 0.09, tm, x, (S.TY - 0.08) / 2, z));
    const dr = new THREE.Group(); dr.position.set(0.7, S.TY - 0.33, -1.25); dr.add(box(0.7, 0.03, 0.6, tm, 0, 0, 0), box(0.7, 0.25, 0.04, tm, 0, 0.11, -0.3), box(0.06, 0.03, 0.03, BRASS, 0, 0.12, -0.33)); sc.add(dr); S.drawer = dr; S.slide = k => { dr.position.z = -1.25 - k * 0.5; };
    S.jar = makeJar(); S.jar.scale.setScalar(0.72); dr.add(S.jar); S.jar.position.set(0, 0.02, 0);
    // the log: rows of years, each with marks and one small many-legged shape
    const bc = document.createElement('canvas'); bc.width = 1024; bc.height = 512; const g = bc.getContext('2d'); g.fillStyle = '#d9cfb4'; g.fillRect(0, 0, 1024, 512); g.fillStyle = '#b9ad90'; g.fillRect(508, 0, 8, 512); g.strokeStyle = '#2a2622'; g.fillStyle = '#2a2622'; g.lineWidth = 3;
    for (let r = 0; r < 11; r++) { const y = 40 + r * 42, x0 = r < 6 ? 40 : 552, yy = r < 6 ? y : 40 + (r - 6) * 42; for (let i = 0; i < 9 + (r * 5) % 6; i++) { g.beginPath(); g.moveTo(x0 + i * 17, yy); g.lineTo(x0 + i * 17 + 5, yy + 24); g.stroke(); } const bx = x0 + 380, by = yy + 12; g.beginPath(); g.ellipse(bx, by, 16, 8, 0, 0, 7); g.fill(); for (let l = -2; l <= 2; l++) { g.beginPath(); g.moveTo(bx + l * 6, by - 6); g.lineTo(bx + l * 8, by - 16); g.moveTo(bx + l * 6, by + 6); g.lineTo(bx + l * 8, by + 16); g.stroke(); } g.fillStyle = '#3c8a2e'; g.fillRect(x0 + 300, yy + 2, 5, 22); g.fillStyle = '#2a2622'; }
    S.book = new THREE.Group(); S.book.add(box(0.9, 0.035, 0.46, M('#3a2a20', { metalness: 0 }), 0, 0.018, 0)); const pg = plane(0.86, 0.43, new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(bc), roughness: 0.9 }), 0, 0.037, 0); S.book.add(pg); S.book.position.set(-0.5, S.TY, -0.95); S.book.visible = false; sc.add(S.book);
    S.vial = makeVial(); S.vial.scale.setScalar(1.6); S.vial.position.set(0.25, S.TY, -0.75); S.vial.visible = false; sc.add(S.vial); S.kase = makeCase(); S.kase.position.set(-0.3, S.TY, -0.9); S.kase.visible = false; sc.add(S.kase); }
  S.lamps = makeLampRow({ s: 1.3, power: 0.9, reach: 7 }); S.lamps.position.set(-W / 2 + 0.3, 2.5, -2.2); S.lamps.rotation.y = Math.PI / 2; sc.add(S.lamps);
  // speaking tubes: eight brass pipes, each with a cap on a hinge; S.caps[i].rotation.z opens
  S.caps = []; S.tubes = V(-W / 2 + 0.45, 1.55, 2.4); for (let i = 0; i < 8; i++) { const z = 1.0 + i * 0.4; sc.add(cyl(0.05, 0.05, 1.5, BRASS, -W / 2 + 0.28, 0.75, z, 10)); const m = cyl(0.05, 0.11, 0.22, BRASS, -W / 2 + 0.4, 1.55, z, 12); m.rotation.z = -Math.PI / 2; sc.add(m); const cap = new THREE.Group(); cap.position.set(-W / 2 + 0.52, 1.67, z); const c = cyl(0.115, 0.115, 0.02, BRASS, 0, -0.12, 0, 12); c.rotation.z = Math.PI / 2; cap.add(c); sc.add(cap); S.caps.push(cap); }
  S.sea = sea; S.ticks.push(t => { sky.userData.u.time.value = t; sea.userData.u.time.value = t; }); S.focus(V(0, 0, 0)); return S;
}

// ---- the middle decks. kind: 'corridor' (side door at +x z=-2, end door at -z opens to sunlight), 'racks' (enforcers' poles), 'stair' (carriers), 'chart' (locked room, grille to the last lamp), 'airlock' (wet, inside the hatch)
export function buildMid(kind = 'corridor', o = {}) {
  const S = interior({ fogDensity: 0.014, exposure: 1.5, bloom: 0.55 }, '#1d383c'); const { st, sc } = S; st.hemi.intensity = 3; st.hemi.color.set('#6fa5aa'); st.key.intensity = 1.5; st.fill.intensity = 1.2;
  const dims = { corridor: [3.2, 2.9, 30], racks: [9, 3.4, 24], stair: [5, 6, 22], chart: [3.6, 2.7, 5], airlock: [5, 3.1, 9] }[kind]; hall(S, { w: dims[0], h: dims[1], len: dims[2], rib: kind === 'chart' ? 1.25 : 2.5, tint: '#7d9092' }); const w = dims[0], h = dims[1], len = dims[2];
  const cool = (x, y, z, i = 3, d = 12) => { const l = new THREE.PointLight('#6fb0b6', i, d, 1.4); l.position.set(x, y, z); sc.add(l); return l; };
  S.lamps = makeLampRow({ s: 1.0, power: 1.3, reach: 7 }); sc.add(S.lamps);
  if (kind === 'corridor') { cool(0, 2.6, 6); cool(0, 2.6, -6); S.lamps.position.set(-w / 2 + 0.25, 2.1, 2); S.lamps.rotation.y = Math.PI / 2;
    sc.add(box(0.1, 2.3, 1.1, M('#33413f', { metalness: 0.6 }), w / 2 - 0.12, 1.15, -2)); S.sideDoor = V(w / 2 - 0.3, 0, -2); // end door: swings open on warm light
    const door = new THREE.Group(); door.position.set(-0.7, 0, -len / 2 + 0.3); door.add(box(1.4, 2.4, 0.1, M('#3b494b', { metalness: 0.6 }), 0.7, 1.2, 0)); sc.add(door); const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.74, 0.45) })); pane.position.set(0, 1.2, -len / 2 + 0.12); sc.add(pane); const sl = new THREE.SpotLight('#ffc27a', 0, 26, 0.5, 0.7, 1.0); sl.position.set(0, 2.0, -len / 2 + 0.5); sl.target.position.set(0, 1.0, 0); sl.castShadow = true; sc.add(sl, sl.target); const ray = glow('#ffcf90', 5, 6, 0); ray.position.set(0, 1.4, -len / 2 + 1.5); sc.add(ray);
    S.open = k => { door.rotation.y = -k * 1.9; pane.visible = k > 0.01; sl.intensity = 30 * k; ray.material.opacity = 0.12 * k; }; S.open(0); S.endDoor = V(0, 0, -len / 2 + 0.6); }
  if (kind === 'racks') { cool(0, 3, 0, 5, 16); cool(0, 3, -8, 4, 14); S.lamps.position.set(0, 2.6, -len / 2 + 0.3); for (const s of [-1, 1]) { sc.add(box(0.2, 0.08, 16, IRON, s * 4.1, 1.5, -2), box(0.3, 0.1, 16, IRON, s * 4.0, 0.05, -2)); for (let i = 0; i < 26; i++) { const p = new THREE.Group(); p.add(cyl(0.022, 0.022, 2.4, IRON, 0, 1.2, 0, 6)); const hk = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 6, 12, Math.PI * 1.25), IRON); hk.position.set(0.11, 2.4, 0); hk.rotation.z = -0.3; p.add(hk); p.position.set(s * 4.02, 0.05, -9.5 + i * 0.6); p.rotation.set(0, s > 0 ? Math.PI : 0, s * 0.1); sc.add(p); } } }
  if (kind === 'stair') { cool(0, 5, 2, 5, 16); cool(0, 5.5, -7, 4, 14); S.lamps.position.set(-w / 2 + 0.25, 3.2, -2); S.lamps.rotation.y = Math.PI / 2; const sm = M('#566668', { metalness: 0.6 }); S.stepY = z => clamp01((4 - z) / 12) * 3.6; for (let i = 0; i < 30; i++) sc.add(box(w - 0.6, 0.12, 0.42, sm, 0, (i + 1) * 0.12 - 0.06, 4 - (i + 0.5) * 0.4)); sc.add(box(w - 0.6, 0.12, 6, sm, 0, 3.54, -11)); for (const s of [-1, 1]) { const r = box(0.05, 0.05, 12.6, IRON, s * (w / 2 - 0.4), 2.75, -2); r.rotation.x = Math.atan2(3.6, 12); sc.add(r); } }
  if (kind === 'chart') { cool(0, 2.4, 0.5, 2.2, 7); const tm = new THREE.MeshStandardMaterial({ map: tex(TEX.wood, 1, 1), color: '#6a5a48' }); sc.add(box(1.5, 0.06, 0.8, tm, -0.9, 0.9, -1.6), box(0.08, 0.9, 0.08, tm, -1.5, 0.45, -1.9), box(0.08, 0.9, 0.08, tm, -0.3, 0.45, -1.9));
    const cc = document.createElement('canvas'); cc.width = 256; cc.height = 180; const g = cc.getContext('2d'); g.fillStyle = '#b9b199'; g.fillRect(0, 0, 256, 180); g.strokeStyle = '#3c4a48'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= 256; x += 8) g.lineTo(x, 90 + Math.sin(x * 0.05) * 30 + Math.sin(x * 0.17) * 12); g.stroke(); g.setLineDash([4, 5]); g.beginPath(); g.moveTo(10, 150); g.bezierCurveTo(80, 120, 160, 170, 246, 140); g.stroke(); const ch = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.05), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(cc), roughness: 0.9 })); ch.position.set(-0.9, 1.75, -2.44); sc.add(ch);
    // grille high in the +x wall; the deck's lamp row burns beyond it
    sc.add(box(0.05, 0.7, 1.5, M('#020405'), w / 2 - 0.02, 2.0, -0.6)); for (let i = 0; i < 6; i++) sc.add(cyl(0.02, 0.02, 0.7, IRON, w / 2 - 0.08, 2.0, -1.25 + i * 0.26, 6)); S.lamps.scale.setScalar(0.42); S.lamps.position.set(w / 2 - 0.06, 2.0, -0.6); S.lamps.rotation.y = -Math.PI / 2;
    sc.add(box(1.0, 2.2, 0.1, M('#33413f', { metalness: 0.6 }), 0.6, 1.1, len / 2 - 0.08)); S.doorAt = V(0.6, 0, len / 2 - 0.2); }
  if (kind === 'airlock') { cool(0, 2.8, 1, 4, 10); S.sc.children.forEach(c => { if (c.material && c.material.map && c.rotation.x === -Math.PI / 2) c.material.roughness = 0.15; }); S.door = makeWheelDoor(1.2); S.door.position.set(0, 1.5, -len / 2 + 0.2); sc.add(S.door); S.lamps.visible = false; const cg = makeLampRow({ s: 1.2, power: 0 }); cg.visible = false; const warm = new THREE.PointLight('#ffae5a', 16, 11, 1.4); warm.position.set(1.8, 2.5, 0.5); sc.add(warm); const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.9, 0.9) })); bulb.position.copy(warm.position); sc.add(bulb);
    const R = rng(8), n = 60, dp = new Float32Array(n * 3), ds = []; for (let i = 0; i < n; i++) ds.push([(R() - 0.5) * 4, R() * 3, (R() - 0.5) * 6, 1.5 + R() * 2]); const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); sc.add(new THREE.Points(dg, new THREE.PointsMaterial({ color: '#bfe0dc', size: 0.03, transparent: true, opacity: 0.8 }))); S.ticks.push(t => { for (let i = 0; i < n; i++) { const d = ds[i]; dp[i * 3] = d[0]; dp[i * 3 + 1] = 3 - ((d[1] + t * d[3]) % 3); dp[i * 3 + 2] = d[2]; } dg.attributes.position.needsUpdate = true; }); }
  return S;
}
