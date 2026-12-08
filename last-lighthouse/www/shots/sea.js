// Open sea, scenes 6-9: the supply boat heading north (-z), coast to the west. Absolute film time.
import { THREE, makeStage, buildGreyRock, applyLook, mount, makeRain, makeMist, makeFigure, pose, ease2, clamp01, lerp, reachArm, waveH } from '../world.js';
import { loadFonts, makeHUD, dayCard, cardA, sos, makeShortwave, makeMic, makeGauge, makeIslet, makeFarLight, camMove, V } from '../props.js';
await loadFonts();
const sub = new URLSearchParams(location.search).get('sub');
const CFG = { // look, amp, rain, fog, cloud, stars, shot start
  radio: ['night', 0.5, 0, 0.004, 0.4, 0.8, 289.6], mic: ['night', 0.5, 0, 0.004, 0.4, 0.8, 298.4], night: ['night', 0.5, 0, 0.0016, 0.35, 1.0, 307.6],
  nightWide: ['storm', 1.4, 0.3, 0.004, 1, 0, 316.8], hull: ['storm', 1.5, 0.35, 0.004, 1, 0, 327.0], wheelMic: ['storm', 1.4, 0.3, 0.005, 1, 0, 342.5], radioCount: ['storm', 1.4, 0.3, 0.005, 1, 0, 359.2],
  stormWall: ['storm', 1.6, 0.3, 0.003, 1, 0, 379.3], lashed: ['storm', 2.1, 0.55, 0.008, 1, 0, 396.7], radioDies: ['storm', 2.1, 0.55, 0.008, 1, 0, 412.2], feet: ['storm', 2.0, 0.5, 0.008, 1, 0, 424.5],
  flashes: ['storm', 2.0, 0.5, 0.008, 1, 0, 436.4], glint: ['storm', 1.8, 0.45, 0.006, 1, 0, 446.0],
  gauge: ['storm', 1.3, 0.25, 0.005, 1, 0, 456.2], islands: ['storm', 1.2, 0.2, 0.0045, 1, 0, 465.0], wheel: ['storm', 1.3, 0.25, 0.005, 1, 0, 474.4], lastCall: ['storm', 1.3, 0.25, 0.005, 1, 0, 496.8],
  silent: ['storm', 1.2, 0.2, 0.005, 1, 0, 508.6], lightAhead: ['storm', 1.1, 0.15, 0.006, 1, 0, 520.5],
}[sub];
const [look, amp, rainOp, fog, cloud, stars, T0] = CFG;
const st = makeStage({ fogDensity: fog, exposure: 1.05 });
const w = buildGreyRock(st, { island: false, amp, foam: amp < 0.9 ? 0.15 : 0.45 + amp * 0.25, rainAmt: rainOp, sky: { cloud, wind: 0.6 + amp } });
applyLook(st, w, look, { fog, cloud, stars });
if (look === 'storm') { st.hemi.intensity = 0.55; st.key.intensity = 0.45; st.renderer.toneMappingExposure = 0.95; }
w.main.rotation.y = Math.PI / 2; w.mist.rotation.y = Math.PI / 2; w.main.position.x = -200; // the coast lies off to the west
const hud = makeHUD(st);
const rain = makeRain({ count: 8000, op: rainOp, vel: new THREE.Vector3(-7 * amp, -24, 3) }); rain.visible = rainOp > 0; st.scene.add(rain);
const B = w.boat.group, WH = P => B.localToWorld(P.clone());
w.boat.radio.visible = false; w.boat.cabinLamp.intensity = 0.7; w.boat.cabinLamp.distance = 3; w.boat.glassM.emissiveIntensity = 0.08;
const radio = makeShortwave(); radio.position.set(0.62, 1.32, -0.48); radio.scale.setScalar(0.85); B.add(radio);
const oil = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.3), new THREE.MeshStandardMaterial({ color: '#6b6a4c', roughness: 0.4, metalness: 0.1 })); oil.position.set(0.62, 1.3, -0.48); B.add(oil); // oilcloth wrap under it
const mic = makeMic(); B.add(mic);
const gauge = makeGauge(); gauge.position.set(-0.45, 1.41, -0.5); gauge.rotation.x = -1.15; B.add(gauge);
const K = makeFigure('keeper', { rim: { color: new THREE.Color('#5fd6cc'), strength: 1.0 } }); B.add(K.root); K.root.position.set(0, 0.39, 0.08); K.root.rotation.y = Math.PI;
const far = makeFarLight('#ffc070', 26); st.scene.add(far); far.userData.set(0);
let wall = null; if (sub === 'stormWall') { wall = makeMist([0, 1, 2, 3].map(i => ({ z: 0, y: 30 + i * 12, w: 2600, h: 120 + i * 40, op: 0.95, bright: 0.65 - i * 0.05, speed: 3, seed: i * 3.1 }))); st.scene.add(wall); }
const islets = []; if (sub === 'islands') for (const [x, z, r, h, s] of [[-60, -40, 22, 9, 1], [45, -90, 16, 7, 2], [-30, -160, 30, 12, 3], [70, -200, 20, 8, 4], [-90, -110, 18, 10, 5], [20, 30, 14, 6, 6]]) { const i = makeIslet(s, r, h); i.userData.p = [x, z]; islets.push(i); st.scene.add(i); }
let rope = null; if (sub === 'lashed' || sub === 'radioDies' || sub === 'feet' || sub === 'flashes') { rope = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.018, 6, 30, Math.PI * 1.6), new THREE.MeshStandardMaterial({ color: '#8c7a5a', roughness: 0.9 })); rope.position.set(0, 1.83 - 0.39, -0.42); B.add(rope); }
const wheelW = () => WH(V(0, 1.44, -0.42));
const atWheel = (x = {}) => { pose(K, Object.assign({ lean: 0.08, headPitch: 0.0, eye: { open: 1, lid: 0.1 } }, x)); const c = wheelW(); reachArm(K, 'L', WH(V(0.2, 1.5, -0.38))); reachArm(K, 'R', WH(V(-0.2, 1.5, -0.38))); };
const camB = (t, t0, t1, a, b, la, lb, fov) => camMove(st.camera, t, t0, t1, WH(a), WH(b), WH(la), WH(lb), fov); // camera rides with the boat
const cam = st.camera;

mount({ update(t) {
  const lt = t - T0; B.position.x = 0; B.position.z = -lt * 3.2; B.rotation.y = 0;
  w.tick(t, cam); B.position.y = waveH(0, B.position.z, t, amp) * 0.85 + 0.18 * amp; B.rotation.x = Math.sin(t * 0.7) * 0.05 * amp; // pitch into the swell
  rain.userData.u.time.value = t; let cards = [], beat = 1, mode = 'count', ra = 1;
  mic.position.set(0.9, 1.25, -0.4); mic.rotation.set(0, 0, 0); far.userData.set(0);
  if (sub === 'radio') { // 289.6-298.4 the radio in its bracket: the counting
    atWheel(); camB(t, 289.3, 298.7, V(0.25, 1.65, -0.05), V(0.35, 1.6, -0.15), V(0.62, 1.4, -0.48), V(0.62, 1.42, -0.48), 36);
  } else if (sub === 'mic' || sub === 'wheelMic' || sub === 'lastCall') { // he keys the microphone and speaks north
    const s0 = sub === 'mic' ? 298.4 : sub === 'wheelMic' ? 342.5 : 496.8, lift = ease2(clamp01((t - s0 - 0.6) / 1.4));
    const mp = V(0.9, 1.25, -0.4).lerp(V(0.12, 1.98, -0.12), lift); mic.position.copy(mp); mic.rotation.set(0.5 * lift, Math.PI, 0);
    pose(K, { lean: 0.05, headPitch: 0.08, eye: { open: 1, lid: sub === 'lastCall' ? 0.25 : 0.1 } }); reachArm(K, 'L', WH(V(0.2, 1.5, -0.38))); reachArm(K, 'R', WH(mp.clone().add(V(0.0, -0.06, 0))));
    if (sub === 'lastCall') { cards.push({ text: 'FUEL: 1 DAY', a: cardA(t, 497.0, 501.0), x: 0.5, y: 0.84, size: 62, spacing: 14 }); ra = lerp(1, 0.55, clamp01((t - 497) / 10)); }
    if (sub === 'mic') camB(t, 298.1, 307.9, V(0.7, 1.95, -0.9), V(0.55, 1.9, -0.75), V(0, 1.8, 0.05), V(0.05, 1.85, 0.05), 40);
    else camB(t, s0 - 0.3, s0 + 12.2, V(-0.75, 2.0, -1.7), V(-0.55, 1.95, -1.35), V(0.05, 1.8, 0), V(0.1, 1.8, 0), 40);
  } else if (sub === 'night') { // 307.6-316.8 the first night at sea; DAY 215
    atWheel(); cards.push(dayCard('DAY 215', t, 312.6, 315.8)); w.boat.cabinLamp.intensity = 1.5;
    camB(t, 307.3, 317.1, V(26, 6, 30), V(34, 12, 42), V(0, 1.5, -2), V(0, 2, -8), 36);
  } else if (sub === 'nightWide' || sub === 'stormWall') { // dark road north; then the silent grey wall
    atWheel({ headPitch: -0.05 });
    if (wall) { cards.push(dayCard('DAY 219', t, 379.6, 382.9)); const k = ease2(clamp01((t - 380) / 15)); wall.position.set(0, 0, B.position.z - lerp(700, 120, k)); wall.userData.tick(t); wall.children.forEach((m, i) => m.material.uniforms.op.value = 0.6 + 0.35 * k);
      st.scene.fog.density = lerp(0.003, 0.009, k); camB(t, 379.0, 397.0, V(-8, 4.5, 16), V(-6, 3.2, 11), V(0, 6, -60), V(0, 5, -40), 44); }
    else camB(t, 316.5, 327.3, V(-14, 7, 20), V(-20, 12, 34), V(0, 1.5, -4), V(0, 2, -14), 40);
  } else if (sub === 'hull') { // 327-342.5 tracking to wide: the old hull groans through the swell
    atWheel(); const k = ease2(clamp01((t - 333) / 9.5));
    cam.position.copy(WH(V(lerp(7, 28, k), lerp(4.8, 18, k), lerp(-3, 30, k)))); cam.lookAt(WH(V(0, lerp(0.8, 1, k), lerp(-2.0, -8, k)))); cam.fov = 44; cam.updateProjectionMatrix();
  } else if (sub === 'radioCount' || sub === 'silent') { // two counts across dark water / the counting stops
    atWheel({ headYaw: -0.4, headPitch: 0.15, eye: { open: 1.05 } });
    if (sub === 'silent') { mode = 'static'; ra = 0.55; atWheel({ headYaw: -0.4, headPitch: 0.15, eye: { open: lerp(1, 1.18, clamp01((t - 515) / 3)), lid: 0 } }); }
    camB(t, T0 - 0.3, T0 + 12.2, V(0.15, 1.75, 0.0), V(0.3, 1.65, -0.1), V(0.62, 1.4, -0.48), V(0.55, 1.5, -0.4), 40);
  } else if (sub === 'lashed') { // 396.7-412.2 bow into the waves; he lashes the wheel
    B.rotation.x = Math.sin(t * 0.9) * 0.14; atWheel({ lean: 0.25, headPitch: 0.3, eye: { open: 0.95, lid: 0.25 } });
    rope.scale.setScalar(lerp(0.4, 1, clamp01((t - 399) / 4))); camB(t, 396.4, 412.5, V(-0.8, 1.75, -0.75), V(-0.75, 1.85, -0.3), V(0, 1.45, -0.42), V(0, 1.7, -0.1), 46);
  } else if (sub === 'radioDies') { // 412.2-424.5 in the worst of it the radio dies
    B.rotation.x = Math.sin(t * 0.9) * 0.14; mode = t < 413.6 ? 'static' : 'off'; ra = t < 413.6 ? 1 - Math.max(0, Math.sin(t * 40)) * clamp01((t - 412.8) / 0.8) : 0;
    atWheel({ headYaw: -0.5, headPitch: 0.2, eye: { open: 0.9, lid: lerp(0.1, 0.35, clamp01((t - 417) / 4)), slope: -0.7 * clamp01((t - 417) / 4) } });
    camB(t, 411.9, 424.8, V(0.45, 1.9, 0.6), V(0.3, 1.85, 0.55), V(0.62, 1.4, -0.48), V(0.1, 1.75, -0.2), 46);
  } else if (sub === 'feet' || sub === 'flashes') { // he hears it through the hull, through the soles of his feet
    const p = sos(t, 432.6, 1, 0.42); B.position.y += p * 0.015; atWheel({ headPitch: 0.35, headRoll: 0.1, eye: { open: 1.1, lid: 0 } });
    if (sub === 'feet') camB(t, 424.2, 432.7, V(0.5, 0.55, -0.2), V(0.45, 0.5, 0.0), V(0, 0.45, 0.1), V(0, 0.45, 0.15), 40);
    else camB(t, 436.1, 446.3, V(0.4, 1.9, -1.4), V(0.25, 1.85, -1.6), V(0, 1.85, 0.05), V(0, 1.9, 0.05), 38);
  } else if (sub === 'glint') { // 446-456.2 her lamp, 600 miles off, catches the wheelhouse glass once
    const g = Math.exp(-Math.pow((t - 453.6) / 0.35, 2)); w.boat.glassM.emissiveIntensity = 0.08 + g * 1.3; far.position.copy(WH(V(-60, 3, -600))); far.userData.set(g * 0.9);
    const turn = ease2(clamp01((t - 454.2) / 1.5)); atWheel({ headYaw: 0, eye: { open: 1 + g * 0.2 } }); w.boat.wheel.rotation.z = turn * 1.2;
    camB(t, 445.7, 456.5, V(-0.4, 1.95, 1.6), V(-0.25, 1.9, 1.2), V(0, 1.7, -2), V(0, 1.7, -3), 42);
  } else if (sub === 'gauge') { // 456.2-465 DAY 224: the tank has a quarter left
    atWheel(); cards.push(dayCard('DAY 224', t, 457.4, 460.8)); gauge.userData.set(0.25 + Math.sin(t * 3) * 0.008);
    camB(t, 455.9, 465.3, V(-0.42, 1.72, -0.22), V(-0.45, 1.64, -0.3), V(-0.45, 1.41, -0.5), V(-0.45, 1.41, -0.5), 38);
  } else if (sub === 'islands') { // 465-474.4 a maze of dead islands
    atWheel(); islets.forEach(i => i.position.set(i.userData.p[0], -1, B.position.z + i.userData.p[1] + 60));
    camB(t, 464.7, 474.7, V(18, 30, 40), V(12, 38, 20), V(0, 0, -30), V(0, 0, -80), 44);
  } else if (sub === 'wheel') { // 474.4-484.2 the arithmetic, one more time: a different answer
    const up = ease2(clamp01((t - 479) / 2)); atWheel({ lean: lerp(0.2, 0.02, up), headPitch: lerp(0.35, -0.05, up), eye: { open: lerp(0.85, 1.05, up), lid: lerp(0.35, 0.05, up), slope: lerp(-0.6, 0, up) } });
    camB(t, 474.1, 484.5, V(-0.7, 1.85, -1.6), V(-0.5, 1.8, -1.35), V(0, 1.8, 0), V(0, 1.85, 0), 40);
  } else if (sub === 'lightAhead') { // 520.5-526 follow my light: tracking to wide toward a light in the fog
    atWheel({ eye: { open: 1.1 } }); far.position.copy(WH(V(-20, 6, -260))); far.userData.set(0.6 + 0.4 * Math.sin(t * 1.4));
    const k = ease2(clamp01((t - 521) / 5)); cam.position.copy(WH(V(lerp(0.7, 6, k), lerp(3.0, 9, k), lerp(3.4, 14, k)))); cam.lookAt(WH(V(-6, 3, -120))); cam.fov = 42; cam.updateProjectionMatrix();
  }
  if (sub !== 'gauge') gauge.userData.set(sub === 'lastCall' || sub === 'silent' || sub === 'lightAhead' ? 0.08 : 0.25);
  radio.userData.scope(t, mode, beat, ra);
  hud.set(cards); rain.userData.u.center.value.copy(cam.position);
  st.key.target.position.set(cam.position.x, 0, cam.position.z); st.key.position.set(cam.position.x - 40, 70, cam.position.z - 30);
  st.render(t);
} });
