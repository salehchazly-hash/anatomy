// Scene 1 interiors. sub: A pour / B mugs / C memory / E coffee cold / F radios die / G dead dial
import { THREE, makeStage, mount, makeFigure, pose, walkPose, reachArm, ease2, clamp01, lerp } from '../world.js';
import { buildCottage, makeMug } from '../sets.js';
const sub = new URLSearchParams(location.search).get('sub');
const st = makeStage({ exposure: 1.0, bloom: 0.45 }); const sc = st.scene; sc.fog.density = 0;
st.hemi.intensity = 0; st.key.intensity = 0; st.fill.intensity = 0.15;
const C = buildCottage(sc); const TY = C.tableY;
const K = makeFigure('keeper', { rim: { color: new THREE.Color('#5fd6cc'), strength: 0.9 } }); sc.add(K.root);
const hisMug = makeMug('#2f4a63'), herMug = makeMug('#e8dcc4'); sc.add(hisMug, herMug);
hisMug.position.set(-0.32, TY, 0.02); herMug.position.set(0.16, TY, -0.06);
const cam = st.camera;
const P = (x, y, z) => new THREE.Vector3(x, y, z);
const camMove = (t, t0, t1, a, b, la, lb, fov = 35) => { const k = ease2(clamp01((t - t0) / (t1 - t0))); cam.position.lerpVectors(a, b, k); cam.lookAt(new THREE.Vector3().lerpVectors(la, lb, k)); cam.fov = fov; cam.updateProjectionMatrix(); };
const stand = (extra = {}) => pose(K, Object.assign({ armL: { sx: 0.02, sz: 0.12, ex: -0.12 }, armR: { sx: 0.02, sz: 0.12, ex: -0.12 }, eye: { open: 1 } }, extra));
const sit = (extra = {}) => pose(K, Object.assign({ bob: 0.4 - K.restHipY, legL: { hx: -1.45, kx: 1.3, ax: 0.2 }, legR: { hx: -1.45, kx: 1.3, ax: 0.2 }, armL: { sx: -0.6, sz: 0.1, ex: -0.9 }, armR: { sx: -0.6, sz: 0.1, ex: -0.9 } }, extra));
const breathe = t => Math.sin(t * 1.6) * 0.012;

let wife = null;
if (sub === 'C') { // memory: warm golden morning that used to be
  wife = makeFigure('wife', { rim: { color: new THREE.Color('#ffc27a'), strength: 1.1 } }); sc.add(wife.root);
  K.mat.userData.rim.value.set('#ffc27a');
  C.winMat.uniforms.top.value.set('#ffe2b0'); C.winMat.uniforms.bot.value.set('#c98a4a'); C.winMat.uniforms.rain.value = 0; C.winMat.uniforms.gain.value = 1.6;
  C.sun.color.set('#ffc98a'); C.sun.intensity = 1.3; C.winFill.color.set('#ffc07a'); C.winFill.intensity = 3; C.hemi.color.set('#d9a46a'); C.hemi.intensity = 0.45;
  st.grade.uniforms.memory.value = 1; st.bloomPass.strength = 0.9;
}
if (sub === 'G') { C.radios.forEach(r => r.userData.dialM.emissiveIntensity = 0); C.radioLight.color.set('#8fb6b9'); C.radioLight.intensity = 1.6; C.radioLight.distance = 4; }

mount({ update(t) {
  for (const o of [C.winMat.uniforms.time, hisMug.userData.steam.userData.u.time, herMug.userData.steam.userData.u.time, C.potSteam.userData.u.time]) o.value = t;
  const fl = 0.85 + 0.15 * Math.sin(t * 13) * Math.sin(t * 7.3 + 1); C.fireLight.intensity = 6 * fl; C.fireM.emissiveIntensity = 2.2 * fl;
  C.setClock(6 * 60 + 13 + (t + 40) / 60);
  if (sub === 'A') { // 0-4.3: he sets down the second cup
    K.root.position.set(-0.05, 0, -0.66); K.root.rotation.y = 0.05;
    stand({ lean: 0.22, headPitch: 0.28, bob: breathe(t), eye: { open: 0.95, lid: 0.05 } });
    const k = ease2(clamp01((t - 0.4) / 1.9)), back = ease2(clamp01((t - 2.6) / 1.2));
    const held = P(0.32, 1.02, -0.32).lerp(P(0.16, TY + 0.06, -0.06), k);
    if (t < 2.4) { reachArm(K, 'L', held); K.limbs.L.grip.getWorldPosition(herMug.position); herMug.position.y -= 0.06; }
    else { herMug.position.set(0.16, TY, -0.06); reachArm(K, 'L', P(0.16, TY + 0.06, -0.06).lerp(P(0.3, 0.85, -0.45), back)); }
    reachArm(K, 'R', P(-0.32, TY + 0.06, 0.02).lerp(P(-0.36, 0.8, -0.4), 0.0 + back * 0));
    herMug.userData.steam.userData.u.amt.value = clamp01((t - 1.6) / 1.5);
    camMove(t, 0, 4.6, P(1.5, 1.55, 1.85), P(1.0, 1.38, 1.45), P(0.0, 0.95, -0.3), P(0.0, 0.92, -0.25), 36);
  } else if (sub === 'B') { // 4.3-6.9: two cups, two steams
    K.root.position.set(-0.05, 0, -0.95); stand({ lean: 0.05, headPitch: 0.35, bob: breathe(t), eye: { open: 0.95, lid: 0.1 } });
    camMove(t, 4.0, 7.2, P(-0.75, 0.98, 1.05), P(0.6, 0.98, 1.0), P(-0.08, 0.86, -0.1), P(-0.05, 0.86, -0.1), 30);
  } else if (sub === 'C') { // 6.9-14.6: memory — her at the window, then the two of you
    wife.root.position.set(0.05, 0, -1.45); wife.root.rotation.y = Math.PI - 0.15;
    pose(wife, { headPitch: -0.05, headRoll: 0.04, bob: breathe(t + 1) });
    const mugAt = P(0.05, 1.12, -1.25); reachArm(wife, 'L', mugAt.clone().add(P(0.06, 0, 0))); reachArm(wife, 'R', mugAt.clone().add(P(-0.06, 0, 0)));
    herMug.position.set(0.05, 1.06, -1.24); hisMug.visible = false;
    const k = ease2(clamp01((t - 10.6) / 2.6));
    const kx = lerp(1.6, 0.62, k), kz = lerp(-0.6, -1.38, k);
    K.root.position.set(kx, 0, kz); K.root.rotation.y = lerp(-2.2, Math.PI + 0.12, k);
    const wp = walkPose(t * 4.2, (k > 0 && k < 1) ? 0.6 : 0, { lean: 0.04, headPitch: 0.0 }); pose(K, wp);
    if (k >= 1) pose(K, { headYaw: -0.25 + Math.sin(t) * 0.03, headPitch: -0.04 }); // side by side at the window
    camMove(t, 6.7, 15.0, P(1.9, 1.5, 1.7), P(1.25, 1.45, 0.95), P(0.1, 1.3, -1.6), P(0.35, 1.3, -1.6), 34);
  } else if (sub === 'E') { // 19.1-21.9: her coffee goes cold; he sits with it
    K.root.position.set(0.35, 0, -0.68); K.root.rotation.y = 0;
    sit({ lean: 0.18, headPitch: 0.42, headRoll: 0.06, eye: { open: 0.9, lid: 0.35, slope: -0.9 } });
    reachArm(K, 'L', P(0.42, TY + 0.03, -0.28)); reachArm(K, 'R', P(0.2, TY + 0.03, -0.3));
    herMug.userData.steam.userData.u.amt.value = 1 - clamp01((t - 19.3) / 1.9);
    hisMug.userData.steam.userData.u.amt.value = 0.25;
    C.winMat.uniforms.gain.value = lerp(1.2, 1.6, clamp01((t - 19) / 3)); // time passing
    camMove(t, 18.8, 22.2, P(-0.05, 0.98, 1.4), P(-0.2, 0.98, 1.22), P(0.15, 0.95, -0.3), P(0.18, 0.98, -0.35), 34);
  } else if (sub === 'F') { // 21.9-31.3: 6:14, every radio speaks — then one by one they stop
    K.root.position.set(0.35, 0, -0.68);
    const turn = ease2(clamp01((t - 22.3) / 0.8));
    const offs = [27.6, 28.6, 29.6, 30.35];
    C.radios.forEach((r, i) => { const on = t < offs[i] ? 1 : Math.max(0, 1 - (t - offs[i]) / 0.18); r.userData.dialM.emissiveIntensity = 1.8 * on * (0.9 + 0.1 * Math.sin(t * 40 + i)); r.userData.needle.position.x = -r.userData.w * 0.2 + Math.sin(t * 3 + i) * 0.01 * on; });
    const lit = C.radios.reduce((s, r) => s + r.userData.dialM.emissiveIntensity / 1.8, 0); C.radioLight.intensity = 0.8 * lit;
    const shock = clamp01((t - 22.4) / 0.4), fade = clamp01((t - 27.5) / 3);
    sit({ lean: lerp(0.18, -0.04, turn), headYaw: lerp(0, 1.15, turn), headPitch: lerp(0.4, -0.05, turn) + fade * 0.08, twist: 0.35 * turn,
      eye: { open: lerp(0.9, 1.15, shock) - fade * 0.12, lid: lerp(0.35, 0, shock) } });
    reachArm(K, 'L', P(0.42, TY + 0.03, -0.28)); reachArm(K, 'R', P(0.2, TY + 0.03, -0.3));
    herMug.userData.steam.userData.u.amt.value = 0; hisMug.userData.steam.userData.u.amt.value = 0.15;
    camMove(t, 21.6, 31.6, P(1.05, 1.42, 1.75), P(1.6, 1.5, 1.35), P(2.6, 1.42, 0.0), P(2.85, 1.55, 0.25), 38);
  } else if (sub === 'G') { // 31.3-38.2: he turns the dial of a dead radio
    K.root.position.set(2.3, 0, 0.32); K.root.rotation.y = Math.PI / 2 + 0.2;
    stand({ lean: 0.1, headPitch: 0.15, headYaw: -0.1, bob: breathe(t), eye: { open: 0.9, lid: 0.2, slope: -0.6 } });
    const r = C.radios[1]; const knob = new THREE.Vector3(); r.children[r.children.length - 1].getWorldPosition(knob);
    reachArm(K, 'L', knob.clone().add(P(-0.02, -0.01, 0.0)));
    r.userData.needle.position.x = -r.userData.w * 0.2 + Math.sin((t - 31.3) * 0.5) * r.userData.w * 0.18;
    const slump = ease2(clamp01((t - 36.2) / 1.6)); K.spine.rotation.x += slump * 0.08; K.headPivot.rotation.x += slump * 0.15;
    herMug.userData.steam.userData.u.amt.value = 0; hisMug.userData.steam.userData.u.amt.value = 0;
    camMove(t, 31.0, 38.5, P(1.3, 1.62, -0.95), P(1.5, 1.58, -0.8), P(2.8, 1.38, 0.25), P(2.82, 1.4, 0.3), 40);
  }
  st.render(t);
} });
