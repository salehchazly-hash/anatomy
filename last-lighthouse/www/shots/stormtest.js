import { THREE, makeStage, buildGreyRock, mount, makeRain, makeFigure, pose, walkPose, makeLantern, JETTY, ease2, lerp, clamp01 } from '../world.js';
const st = makeStage({ fogDensity: 0.0026, exposure: 1.0 });
const w = buildGreyRock(st, { amp: 1.45, foam: 1.25, spray: 1.4, rainAmt: 1, sky: { cloud: 1.0, wind: 2.2 } });
const rain = makeRain({ count: 16000, op: 0.42, vel: new THREE.Vector3(-11, -24, 4), box: new THREE.Vector3(50, 34, 50) }); st.scene.add(rain);
const rainNear = makeRain({ count: 2500, op: 0.55, vel: new THREE.Vector3(-11, -24, 4), box: new THREE.Vector3(8, 8, 8), len: 0.03 }); st.scene.add(rainNear);
const K = makeFigure('keeper'); st.scene.add(K.root);
const lantern = makeLantern(1.1); K.limbs.R.grip.add(lantern);
// rope rail along the east edge of the jetty (foreground parallax)
const ropeM = new THREE.MeshStandardMaterial({ color: '#7d6c4e', roughness: 0.85 });
const pts = []; for (let z = JETTY.z0 + 3; z <= JETTY.z1; z += 3) { pts.push(new THREE.Vector3(JETTY.x + JETTY.w / 2 + 0.05, JETTY.y + 0.95, z)); pts.push(new THREE.Vector3(JETTY.x + JETTY.w / 2 + 0.05, JETTY.y + 0.72, z + 1.5)); }
const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 200, 0.025, 6), ropeM); st.scene.add(rope);
const postM = new THREE.MeshStandardMaterial({ color: '#4d4a43', roughness: 0.55 });
for (let z = JETTY.z0 + 3; z <= JETTY.z1; z += 3) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 1.1, 10), postM); p.position.set(JETTY.x + JETTY.w / 2 + 0.05, JETTY.y + 0.5, z); p.castShadow = true; st.scene.add(p); }

const DECK = JETTY.y + 0.04, cam = st.camera;
const v = new THREE.Vector3(), look = new THREE.Vector3();
mount({ update(t) {
  w.tick(t, cam); w.lh.set(1, t, 0.45);
  // walk south along the jetty toward the boat, slowed by wind
  const speed = 0.85, z = 22.6 + t * speed, ph = t * 4.9;
  K.root.position.set(JETTY.x - 0.2, DECK, z); K.root.rotation.y = 0.03 * Math.sin(t * 0.7);
  const gust = 0.5 + 0.5 * Math.sin(t * 1.3) * Math.sin(t * 0.47 + 1);
  const p = walkPose(ph, 0.85, { lean: 0.15 + gust * 0.06, headPitch: 0.2, eye: { open: 0.9, lid: 0.16, slope: 0.25 },
    armR: { sx: -0.22 + Math.sin(ph) * 0.06, sz: 0.2, ex: -0.45 }, armL: { sx: Math.sin(ph) * 0.25, sz: 0.22 + gust * 0.08, ex: -0.4 } });
  p.sideLean = -0.04 * gust; pose(K, p);
  lantern.rotation.set(-0.2 + Math.sin(ph * 0.5 + 0.6) * 0.18, 0, 0.25 * gust + Math.sin(t * 3.1) * 0.08); // pendulum + wind
  lantern.userData.light.intensity = 2.6 + Math.sin(t * 23) * 0.15 + Math.sin(t * 37) * 0.1;
  // lightning: one distant glow inside the cloud
  const fl = Math.max(0, 1 - Math.abs(t - 6.6) / 0.12) + 0.6 * Math.max(0, 1 - Math.abs(t - 6.9) / 0.1);
  w.sky.userData.u.flash.value = fl * 1.4; w.sky.userData.u.flashPos.value.set(-0.25, -0.45); st.hemi.intensity = 1.1 + fl * 0.9;
  // camera: tracking 3/4 front (0-4.5s) -> smooth pull back & up to wide (4.5-10s)
  const k = ease2(clamp01((t - 4.2) / 5.8));
  v.set(K.root.position.x + 2.9, DECK + 1.55, z + 3.6);
  const wide = new THREE.Vector3(26, 19, z + 34);
  cam.position.lerpVectors(v, wide, k);
  cam.position.y += Math.sin(t * 1.7) * 0.03 * (1 - k);
  look.set(K.root.position.x, DECK + 1.15, z).lerp(new THREE.Vector3(1, 9, 4), k);
  cam.lookAt(look);
  cam.fov = lerp(34, 40, k); cam.updateProjectionMatrix();
  for (const r of [rain, rainNear]) { r.userData.u.time.value = t; r.userData.u.center.value.copy(cam.position); }
  st.key.target.position.set(K.root.position.x, 0, z); st.key.position.set(K.root.position.x - 30, 50, z - 25);
  st.render(t);
} });
