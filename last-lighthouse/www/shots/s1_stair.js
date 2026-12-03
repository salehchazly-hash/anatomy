// Scene 1 shot I (41.0-43.6): "You climb the tower" — up the spiral stair, camera looking up the stairwell
import { THREE, makeStage, mount, makeFigure, pose, walkPose, ease2, clamp01 } from '../world.js';
import { buildStair } from '../sets.js';
const st = makeStage({ exposure: 1.1, bloom: 0.4 }); const sc = st.scene; sc.fog.density = 0.02; sc.fog.color.set('#2c4447');
st.hemi.intensity = 0.6; st.key.intensity = 0; st.fill.intensity = 0;
const S = buildStair(sc);
const W = new URLSearchParams(location.search).get('sub') === 'W'; // memory: his wife's footsteps on the tower stairs
const K = makeFigure(W ? 'wife' : 'keeper', W ? { rim: { color: new THREE.Color('#ffc27a'), strength: 1.1 } } : {}); sc.add(K.root);
if (W) { st.grade.uniforms.memory.value = 1; st.bloomPass.strength = 0.9; sc.fog.color.set('#5a4630'); st.hemi.color.set('#d9a46a'); st.hemi.intensity = 0.9; const wl = new THREE.PointLight('#ffb870', 6, 10, 1.6); wl.position.set(0, 14, 0); sc.add(wl); }
const cam = st.camera;
mount({ update(t) {
  const k = W ? 20 + (t - 432.0) * 1.7 : 9 + (t - 40.7) * 2.1; // steps climbed
  const p = S.stepPos(k, 1.45); K.root.position.copy(p); K.root.rotation.y = S.stepAngle(k);
  const wp = walkPose(k * Math.PI, 1, { lean: 0.22, headPitch: -0.05, eye: { open: 1, lid: 0.1 } });
  wp.legL.hx *= 1.4; wp.legR.hx *= 1.4; wp.legL.kx *= 1.6; wp.legR.kx *= 1.6; // stair stride: higher knees
  pose(K, wp);
  // camera rises slowly a few steps below him on the inner side, looking up the turn
  const kc = k - (W ? 2.5 : 5.5); const c = S.stepPos(kc, 1.0); cam.position.set(c.x, c.y + (W ? 0.35 : 1.0), c.z);
  const look = S.stepPos(k + (W ? 0.3 : 1.5), 1.6); cam.lookAt(look.x, look.y + (W ? 0.3 : 1.2), look.z); cam.fov = 58; cam.updateProjectionMatrix();
  st.render(t);
} });
