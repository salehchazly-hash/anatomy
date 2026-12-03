// Scene 1 exteriors, dawn, UNEASY weather. sub: D glide / H fog / J lamp lit / K mainland / L final wide
import { THREE, makeStage, buildGreyRock, mount, makeRain, makeFigure, pose, reachArm, ease2, clamp01, lerp } from '../world.js';
const sub = new URLSearchParams(location.search).get('sub');
const st = makeStage({ fogDensity: 0.0014, exposure: 1.12 });
const w = buildGreyRock(st, { amp: 0.8, foam: 0.55, spray: 0.6, sky: { cloud: 0.9, wind: 1.3, top: new THREE.Color('#1d3d42'), hor: new THREE.Color('#7a9796') } });
w.sea.userData.u.skyC.value.set('#5f7e7f');
st.hemi.intensity = 1.5; st.key.intensity = 1.3; st.fill.intensity = 1.0;
const rain = makeRain({ count: 7000, op: 0.18, vel: new THREE.Vector3(-6, -22, 2) }); st.scene.add(rain);
const lh = w.lh, DECK = lh.base + lh.Ht + 0.35, ROOM = lh.base + lh.Ht + 1.25;
const K = makeFigure('keeper'); st.scene.add(K.root); K.root.visible = false;
const cam = st.camera, P = (x, y, z) => new THREE.Vector3(x, y, z);
const camMove = (t, t0, t1, a, b, la, lb, fov = 38) => { const k = ease2(clamp01((t - t0) / (t1 - t0))); cam.position.lerpVectors(a, b, k); cam.lookAt(new THREE.Vector3().lerpVectors(la, lb, k)); cam.fov = fov; cam.updateProjectionMatrix(); };
const LIT = 44.2; // "you light the lamp"
const lampOn = t => ease2(clamp01((t - LIT) / 1.4));
const lensT = t => { const x = Math.max(0, t - LIT - 0.4); return 0.35 * (x - 1.5 * (1 - Math.exp(-x / 1.5))); }; // lens eases up to its slow working speed

mount({ update(t) {
  w.tick(t, cam); rain.userData.u.time.value = t;
  const on = sub === 'D' || sub === 'H' ? 0 : lampOn(t);
  lh.set(on * 0.55, 0); lh.lens.rotation.y = lh.beams.rotation.y = lensT(t);
  w.sea.userData.u.lampOn.value = on;
  if (sub === 'D') { // 14.6-19.1 low glide toward the island at dawn; mainland faint far behind
    camMove(t, 14.3, 19.4, P(70, 3.2, 95), P(52, 4.5, 72), P(0, 9, -20), P(-4, 10, -30), 40);
  } else if (sub === 'H') { // 38.2-41.1 silence rolling in like fog
    st.scene.fog.density = lerp(0.0016, 0.012, ease2(clamp01((t - 38.0) / 3.2)));
    camMove(t, 37.9, 41.4, P(-38, 3.5, 40), P(-34, 3.8, 34), P(0, 10, 0), P(0, 11, 0), 40);
  } else if (sub === 'J') { // 43.6-50.4 he lights the great lens in daylight, then does not know what else to do
    K.root.visible = true; K.root.position.set(0.0, ROOM, 1.42); K.root.rotation.y = Math.PI;
    const after = ease2(clamp01((t - 46.8) / 1.5));
    pose(K, { lean: lerp(0.2, 0.0, after), headPitch: lerp(0.1, -0.15, after) + after * 0.25 * clamp01((t - 48.5) / 1), eye: { open: lerp(0.95, 1.05, clamp01((t - LIT) / 0.5)) - after * 0.1, lid: after * 0.3, slope: -0.6 * after } });
    const reach = 1 - ease2(clamp01((t - LIT - 0.3) / 0.9));
    reachArm(K, 'R', P(-0.3, ROOM + 0.75, 0.8).lerp(P(-0.25, ROOM + 0.55, 1.05), 1 - reach));
    if (after > 0) { K.spine.rotation.x += after * 0.06; K.limbs.L.up.rotation.x = 0.05; }
    camMove(t, 43.3, 50.7, P(3.6, DECK + 1.5, 3.9), P(2.4, DECK + 1.3, 4.6), P(0, ROOM + 0.8, 0.6), P(0, ROOM + 0.75, 0.8), 40);
  } else if (sub === 'K') { // 50.4-56.3 through the glass: mainland, no smoke, no boats, no lights
    st.scene.fog.density = 0.0011;
    K.root.visible = true; K.root.position.set(0.15, DECK, -2.55); K.root.rotation.y = Math.PI;
    pose(K, { lean: 0.06, headPitch: -0.02, eye: { open: 0.92, lid: 0.15 } });
    reachArm(K, 'L', P(-0.25, DECK + 1.05, -2.98)); reachArm(K, 'R', P(0.55, DECK + 1.05, -2.98));
    camMove(t, 50.1, 56.6, P(0.75, ROOM + 1.35, -1.2), P(0.6, ROOM + 1.4, -1.35), P(-3, DECK - 9, -60), P(-2, DECK - 11, -60), 46); // inside the lamp room: through the glass
  } else if (sub === 'L') { // 56.3-61.1 final wide: the turning lamp, the empty world
    K.root.visible = true; K.root.position.set(0.15, DECK, -2.55); K.root.rotation.y = Math.PI;
    pose(K, { lean: 0.06, eye: { open: 0.92, lid: 0.15 } }); reachArm(K, 'L', P(-0.25, DECK + 1.05, -2.98)); reachArm(K, 'R', P(0.55, DECK + 1.05, -2.98));
    camMove(t, 56.0, 61.4, P(9, DECK + 4, 12), P(55, DECK + 18, 95), P(0, DECK, -4), P(0, 12, -40), 40);
  }
  rain.userData.u.center.value.copy(cam.position);
  st.key.target.position.set(cam.position.x * 0.5, 0, cam.position.z * 0.5); st.key.position.set(st.key.target.position.x - 40, 70, st.key.target.position.z - 30);
  st.render(t);
} });
