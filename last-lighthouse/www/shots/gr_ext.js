// Grey Rock exteriors for scenes 2-6. Absolute film time. sub picks the shot.
import { THREE, makeStage, buildGreyRock, applyLook, mount, makeRain, makeFigure, pose, walkPose, reachArm, ease2, clamp01, lerp, islandH, JETTY, waveH } from '../world.js';
import { loadFonts, makeHUD, dayCard, cardA, sos, makeShortwave, makeGulls, makeNest, makeTownLights, camMove, V } from '../props.js';
await loadFonts();
const sub = new URLSearchParams(location.search).get('sub');
// weather per shot: [look, sea amp, rain opacity, fog density, cloud, stars]
const CFG = {
  n9: ['day', 0.6, 0, 0.0012, 0.6], towns: ['dusk', 0.5, 0, 0.0007, 0.5], dayWide: ['day', 0.6, 0, 0.0012, 0.6], fuel: ['day', 0.6, 0, 0.0014, 0.6], tanks: ['day', 0.6, 0, 0.0014, 0.6],
  fish: ['day', 0.6, 0, 0.0014, 0.6], gulls: ['day', 0.6, 0, 0.0014, 0.6], nightLamp: ['night', 0.6, 0, 0.0016, 0.5, 0.6], lampRoom: ['night', 0.6, 0, 0.0016, 0.5, 0.5], sos: ['night', 0.6, 0, 0.0012, 0.4, 0.6],
  stormJetty: ['storm', 1.5, 0.35, 0.004, 1.0], caseWash: ['storm', 1.0, 0.12, 0.003, 0.95], lightning: ['night', 1.1, 0.25, 0.0022, 1.0],
  flashback: ['night', 0.6, 0, 0.0014, 0.5, 0.5], stars: ['night', 0.5, 0, 0.0009, 0.15, 1.0], boat: ['dusk', 0.6, 0, 0.0016, 0.7],
  lampDark: ['night', 0.9, 0.12, 0.0018, 0.85, 0.2], depart: ['night', 0.8, 0.08, 0.0022, 0.8, 0.3], darkrock: ['night', 0.5, 0, 0.0016, 0.5, 0.7],
}[sub];
const [look, amp, rainOp, fog, cloud, stars = 0] = CFG;
const st = makeStage({ fogDensity: fog, exposure: 1.1 });
const w = buildGreyRock(st, { amp, foam: amp < 0.9 ? 0.18 : 0.5 + amp * 0.3, spray: Math.min(1.2, amp * 0.8), rainAmt: rainOp, sky: { cloud, wind: 0.6 + amp } });
applyLook(st, w, look, { fog, cloud, stars });
const hud = makeHUD(st);
const rain = makeRain({ count: 7000, op: rainOp, vel: new THREE.Vector3(-6 * amp, -22, 2) }); rain.visible = rainOp > 0; st.scene.add(rain);
const lh = w.lh, DECK = lh.base + lh.Ht + 0.35, ROOM = lh.base + lh.Ht + 1.25, PL = 5.0;
const K = makeFigure('keeper'); st.scene.add(K.root);
const cam = st.camera, P = V, cm = (...a) => camMove(cam, ...a);
const stand = (x = {}) => pose(K, Object.assign({ armL: { sx: 0.02, sz: 0.12, ex: -0.12 }, armR: { sx: 0.02, sz: 0.12, ex: -0.12 }, eye: { open: 1 } }, x));
const onRail = () => { K.root.position.set(0.15, DECK, -2.55); K.root.rotation.y = Math.PI; stand({ lean: 0.06, eye: { open: 0.92, lid: 0.15 } }); reachArm(K, 'L', P(-0.25, DECK + 1.05, -2.98)); reachArm(K, 'R', P(0.55, DECK + 1.05, -2.98)); };
const gy = (x, z) => islandH(x, z);
// cottage windows: warm at night, dark by day
w.cot.winM.emissiveIntensity = look === 'day' ? 0.25 : 1.6; w.cot.light.intensity = look === 'day' ? 0 : 6;
let extra = {};
if (sub === 'towns') extra.towns = makeTownLights([
  { pos: [-420, 2.5, -592], n: 18, spread: 26, off: 71.2, dur: 0.6 }, { pos: [-140, 2.5, -592], n: 14, spread: 20, off: 71.6, dur: 0.6 }, { pos: [260, 2.5, -592], n: 16, spread: 22, off: 72.0, dur: 0.5 }, { pos: [520, 2.5, -592], n: 12, spread: 18, off: 72.3, dur: 0.3 },
  { pos: [40, 3, -591], n: 90, spread: 120, off: 73.5, dur: 0.9 }, { pos: [-640, 3, -591], n: 60, spread: 90, off: 73.9, dur: 0.7 },
  { pos: [-560, 9, -590], line: [-60, 9, -590], n: 40, off: 74.7, dur: 0.5 }, { pos: [100, 9, -590], line: [640, 9, -590], n: 44, off: 75.0, dur: 0.6 }]);
if (extra.towns) { extra.towns.userData.u.size.value = 2.6; st.scene.add(extra.towns); }
if (sub === 'caseWash') { extra.radio = makeShortwave(); extra.radio.userData.lid.rotation.x = 0; st.scene.add(extra.radio); }
if (sub === 'gulls') { extra.gulls = makeGulls(9, P(-6, 10, 10), 10); st.scene.add(extra.gulls); extra.nest = makeNest(); extra.nest.position.set(-6, gy(-6, 9) + 0.02, 9); st.scene.add(extra.nest); }
if (sub === 'fish') { // hand line + fish
  extra.line = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1, 4), new THREE.MeshBasicMaterial({ color: '#cfd6d3' })); st.scene.add(extra.line);
  const f = new THREE.Group(); const fm = new THREE.MeshStandardMaterial({ color: '#8fa3a6', metalness: 0.6, roughness: 0.3 }); const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 10), fm); b.scale.set(0.45, 0.7, 2.2); f.add(b); const tl = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.16, 4), fm); tl.rotation.x = Math.PI / 2; tl.position.z = 0.3; tl.scale.x = 0.3; f.add(tl); extra.fish = f; st.scene.add(f);
  extra.bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.32, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#5d6b6a', metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide })); extra.bucket.position.set(JETTY.x + 0.7, JETTY.y + 0.2, 34.4); st.scene.add(extra.bucket);
}
if (sub === 'stormJetty') { // the old mooring torn apart: snapped posts and loose planks in the surge
  const pm = new THREE.MeshStandardMaterial({ color: '#5c5a52', roughness: 0.5 }); extra.debris = [];
  for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(i < 3 ? new THREE.CylinderGeometry(0.14, 0.16, 3.2, 8) : new THREE.BoxGeometry(2.2, 0.08, 0.28), pm); m.userData = { x: -4 + i * 1.9, z: 40 + (i % 3) * 2.2, s: i * 1.3 }; st.scene.add(m); extra.debris.push(m); }
}
const lensFree = (t, t0) => 0.35 * Math.max(0, t - t0);

mount({ update(t) {
  w.tick(t, cam); rain.userData.u.time.value = t; for (const o of Object.values(extra)) if (o.userData?.tick) o.userData.tick(t);
  let on = look === 'day' ? 0 : 1, rot = lensFree(t, 0), cards = [];
  K.root.visible = true;
  if (sub === 'n9') { // 61.1-64.4 DAY 9: island in cold daylight, the keeper a speck on the gallery
    onRail(); on = 0; cards.push(dayCard('DAY 9', t, 61.4, 64.2));
    cm(t, 60.9, 64.6, P(-60, 4, 70), P(-50, 6, 58), P(0, 16, 0), P(0, 18, -2), 34);
  } else if (sub === 'towns') { // 64.4-76.1 the grid dies in order: small towns, cities, the lines
    onRail(); on = 0; extra.towns.userData.u.time.value = t; K.root.rotation.y = Math.PI + 0.05;
    pose(K, { lean: 0.06, headPitch: lerp(0, 0.06, clamp01((t - 71) / 4)), eye: { open: 0.92, lid: 0.15 + clamp01((t - 72) / 4) * 0.15, slope: -0.4 * clamp01((t - 73) / 3) } });
    reachArm(K, 'L', P(-0.25, DECK + 1.05, -2.98)); reachArm(K, 'R', P(0.55, DECK + 1.05, -2.98));
    cm(t, 64.1, 76.4, P(1.25, DECK + 1.6, -1.55), P(0.95, DECK + 1.5, -1.95), P(-40, 20, -600), P(-20, 16, -600), 44);
  } else if (sub === 'dayWide') { // 76.1-79.2 built for exactly this: low hero angle, rising
    onRail(); on = 0; cm(t, 75.8, 79.5, P(16, PL + 0.8, 14), P(15, PL + 6, 15), P(0, 12, 0), P(0, 20, 0), 46);
  } else if (sub === 'fuel') { // 79.2-82.1 drums in the fuel store
    K.root.position.set(-6.1, gy(-6.1, -3.8), -3.8); K.root.rotation.y = -2.6; stand({ lean: 0.12, headPitch: 0.3 });
    reachArm(K, 'R', P(-5.65, PL + 0.92, -5.0)); pose; cm(t, 78.9, 82.4, P(-2.4, PL + 1.3, -2.2), P(-2.9, PL + 1.2, -3.4), P(-6, PL + 0.6, -5.6), P(-6.2, PL + 0.6, -5.8), 40);
  } else if (sub === 'tanks') { // 82.1-85.4 rain tanks; card "11,000 LITRES"
    K.root.position.set(-7.2, gy(-7.2, 3.6), 3.6); K.root.rotation.y = -1.8; stand({ lean: 0.04, headPitch: -0.12, headYaw: 0.1 });
    reachArm(K, 'L', P(-7.75, PL + 1.6, 2.95).add(P(0, Math.max(0, Math.sin((t - 82.6) * 9)) * 0.05 * clamp01(83.6 - t), 0)));
    cards.push({ text: '11,000 LITRES', a: cardA(t, 82.6, 85.2), x: 0.5, y: 0.84, size: 60, spacing: 12 });
    cm(t, 81.8, 85.7, P(-3.2, PL + 1.5, 7.8), P(-3.8, PL + 1.9, 7.0), P(-9, PL + 1.6, 3.6), P(-9.2, PL + 1.7, 3.8), 42);
  } else if (sub === 'fish') { // 85.4-88.4 the sea gives you fish
    const J = JETTY, hy = J.y + 0.05; K.root.position.set(J.x, hy, 34.6); K.root.rotation.y = 0.15;
    const pull = ease2(clamp01((t - 85.6) / 2.2));
    stand({ lean: 0.1, headPitch: 0.25 - pull * 0.15, eye: { open: 1, lid: 0.05 } });
    const hand = P(J.x + 0.15, hy + lerp(1.0, 1.45, pull), 35.05); reachArm(K, 'R', hand); reachArm(K, 'L', hand.clone().add(P(-0.08, -0.12, 0)));
    const water = P(J.x + 0.5, waveH(J.x + 0.5, 37.5, t, amp) * 0.8, 37.5); const fishP = water.clone().lerp(hand.clone().add(P(0, -0.6, 0.3)), pull); fishP.y += Math.sin(t * 9) * 0.03;
    extra.fish.position.copy(fishP); extra.fish.rotation.set(Math.PI / 2 - 0.2, 0, Math.sin(t * 14) * 0.5 * pull);
    const mid = hand.clone().add(fishP).multiplyScalar(0.5); extra.line.position.copy(mid); extra.line.scale.y = hand.distanceTo(fishP); extra.line.lookAt(fishP); extra.line.rotateX(Math.PI / 2);
    cm(t, 85.1, 88.7, P(J.x + 3.2, hy + 1.2, 36.6), P(J.x + 2.8, hy + 1.35, 36.9), P(J.x + 0.2, hy + 0.9, 35), P(J.x + 0.3, hy + 1.0, 35.3), 40);
  } else if (sub === 'gulls') { // 88.4-90.8 the rock gives you gulls' eggs
    const n = extra.nest.position; K.root.position.set(n.x + 0.9, gy(n.x + 0.9, n.z - 0.4), n.z - 0.4); K.root.rotation.y = -2.1;
    pose(K, { bob: -0.45, lean: 0.5, headPitch: 0.4, legL: { hx: -1.3, kx: 1.9, ax: 0.4 }, legR: { hx: -0.4, kx: 1.9, ax: -0.4 }, eye: { open: 0.95 } });
    reachArm(K, 'L', n.clone().add(P(0.05, 0.08 + ease2(clamp01((t - 89.4) / 1)) * 0.15, 0.04)));
    cm(t, 88.1, 91.1, P(n.x - 1.1, n.y + 1.3, n.z + 1.5), P(n.x - 1.6, n.y + 1.0, n.z + 2.4), P(n.x + 0.2, n.y + 0.1, n.z), P(n.x - 1, n.y + 6, n.z - 6), 46);
  } else if (sub === 'nightLamp') { // 99.9-104.6 every night the lamp for a world that is not coming
    onRail(); K.root.position.set(0, ROOM, 1.42); K.root.rotation.y = 0; stand({ lean: 0.04, headPitch: -0.1 });
    cm(t, 99.6, 104.9, P(52, 6, 64), P(44, 10, 52), P(0, 22, 0), P(0, 24, 0), 36);
  } else if (sub === 'lampRoom') { // 104.6-111.3 at midnight he swings the great lens to face the mainland
    const stop = ease2(clamp01((t - 105.5) / 3.5)); rot = lerp(0.35 * (t - 100), Math.PI / 2 + Math.PI * 12, stop); // eases onto north
    K.root.position.set(0.95, ROOM, 1.1); K.root.rotation.y = Math.PI + 0.7; stand({ lean: 0.12, headPitch: 0.05, eye: { open: 1, lid: 0.1 } });
    const ring = new THREE.Vector3(Math.cos(-rot) * 0.88, lh.topY - 0.9, Math.sin(-rot) * 0.88);
    reachArm(K, 'R', P(0.45, lh.topY - 0.95, 0.75)); reachArm(K, 'L', P(0.75, lh.topY - 0.95, 0.35));
    on = lerp(0.55, 1, clamp01((t - 109.84) / 0.25)); // the flash ramps up; a one-frame step read as a flicker
    cm(t, 104.3, 111.6, P(2.6, DECK + 1.6, 2.5), P(2.2, DECK + 1.35, 3.0), P(0, lh.topY - 0.2, 0), P(0.2, lh.topY - 0.3, 0), 44);
  } else if (sub === 'sos') { // 111.3-120.9 three long, three short, three long, toward the dark mainland
    rot = Math.PI / 2; K.root.position.set(0.9, ROOM, 1.05); K.root.rotation.y = Math.PI + 0.7; stand({ lean: 0.1 }); reachArm(K, 'R', P(0.45, lh.topY - 0.95, 0.75));
    on = 0.15 + 0.85 * sos(t, 111.5, 2); cards.push({ text: 'S.O.S.', a: cardA(t, 112.0, 114.5), x: 0.5, y: 0.84, size: 66, spacing: 26 });
    cm(t, 111.0, 121.2, P(18, DECK + 6, 26), P(26, DECK + 12, 44), P(0, lh.topY, -20), P(-6, lh.topY - 6, -120), 42);
  } else if (sub === 'stormJetty') { // 120.9-125.6 DAY 61: the storm takes the mooring apart
    K.root.visible = false; cards.push(dayCard('DAY 61', t, 121.1, 124.6)); on = 0.6;
    extra.debris.forEach((m, i) => { const u = m.userData, x = u.x + Math.sin(t * 0.4 + u.s) * 1.2, z = u.z + (t - 120) * 0.25; m.position.set(x, waveH(x, z, t, amp) * 0.9, z); m.rotation.set(i < 3 ? 1.3 + Math.sin(t + u.s) * 0.3 : Math.sin(t * 0.8 + u.s) * 0.4, u.s, Math.sin(t * 1.1 + u.s) * 0.3); });
    cm(t, 120.6, 125.9, P(12, 2.6, 46), P(9, 3.4, 43), P(2, 1.2, 33), P(0, 1.5, 36), 42);
  } else if (sub === 'caseWash') { // 125.6-131.6 a gift: a shortwave in a sealed case, military green, on the stones
    const c = P(9.5, 0, 21.5); c.y = gy(c.x, c.z) + 0.02; extra.radio.position.copy(c); extra.radio.rotation.set(0.12, 0.6, 0.05);
    const walk = clamp01((t - 126.2) / 3.0), kp = P(9.0, 0, 17.0).lerp(P(9.2, 0, 20.6), walk); K.root.position.set(kp.x, gy(kp.x, kp.z), kp.z); K.root.rotation.y = 0.1;
    if (walk < 1) pose(K, walkPose(t * 4.5, Math.min(1, (1 - walk) * 5), { lean: 0.15 + 0.05 * walk, headPitch: 0.35 + 0.15 * walk }));
    else { const k = ease2(clamp01((t - 129.3) / 1.1)); pose(K, { bob: -0.35 * k, lean: 0.2 + 0.4 * k, headPitch: 0.5, legL: { hx: -0.9 * k, kx: 1.5 * k }, legR: { hx: -0.2 * k, kx: 1.2 * k }, eye: { open: 1.1, lid: 0 } }); const hp = K.root.position; reachArm(K, 'L', P(hp.x - 0.28, hp.y + 0.8, hp.z).lerp(c.clone().add(P(-0.15, 0.25, 0)), k)); reachArm(K, 'R', P(hp.x + 0.28, hp.y + 0.8, hp.z).lerp(c.clone().add(P(0.15, 0.25, 0)), k)); }
    cm(t, 125.3, 131.9, P(13.2, c.y + 1.0, 25.6), P(12.2, c.y + 1.2, 24.2), P(9.3, c.y + 1.2, 20.0), P(9.2, c.y + 0.7, 20.6), 44);
  } else if (sub === 'lightning') { // 156-160.5 counting seconds between the flash and the thunder
    K.root.position.set(0, ROOM, 1.42); K.root.rotation.y = 0; stand({ headPitch: -0.15 }); rot = lensFree(t, 0);
    const fl = Math.max(Math.exp(-Math.max(0, t - 156.7) * 7) * (t > 156.7), Math.exp(-Math.max(0, t - 158.2) * 9) * (t > 158.2) * 0.7);
    w.sky.userData.u.flash.value = fl * 2.5; w.sky.userData.u.flashPos.value.set(-0.2, -0.5); st.hemi.intensity = 0.42 + fl * 2.5;
    cm(t, 155.7, 160.8, P(-70, 8, -40), P(-64, 9, -30), P(0, 20, 0), P(0, 21, 0), 34);
  } else if (sub === 'flashback') { // 207.9-213 and yours, an old lamp on a rock, flashing back
    onRail(); on = 0.2 + 0.8 * sos(t, 209.0, 1, 0.42); rot = Math.PI / 2;
    cm(t, 207.6, 213.3, P(-40, 3, -70), P(-34, 4, -62), P(0, 24, 0), P(0, 25, 0), 34);
  } else if (sub === 'stars') { // 213-217.8 she teaches you the names of the northern stars
    onRail(); K.root.rotation.y = Math.PI + 0.2; pose(K, { lean: -0.05, headPitch: -0.55, eye: { open: 1.05 } }); reachArm(K, 'L', P(-0.25, DECK + 1.05, -2.98)); reachArm(K, 'R', P(0.55, DECK + 1.05, -2.98));
    on = 0; cm(t, 212.7, 218.1, P(2.4, DECK + 1.5, -0.5), P(2.3, DECK + 1.4, -0.75), P(-3, DECK + 8, -14), P(-4, DECK + 12, -16), 50);
  } else if (sub === 'boat') { // 228.5-237.4 the supply boat: forty miles of winter sea in her
    const J = JETTY; K.root.position.set(J.x - 0.2, J.y + 0.05, 29.5); K.root.rotation.y = Math.PI / 2 + 0.2; stand({ lean: 0.05, headPitch: 0.1, eye: { open: 0.95, lid: 0.2 } });
    reachArm(K, 'R', P(J.x + 0.8, J.y + 0.95, 29.9));
    cm(t, 228.2, 237.7, P(14, 3.5, 26), P(12, 2.6, 38), P(5, 1.6, 30), P(4, 1.8, 30), 40);
  } else if (sub === 'lampDark') { // 251-259.8 day 214: the lamp goes dark
    onRail(); K.root.position.set(0, ROOM, 1.42); K.root.rotation.y = 0; stand({ lean: 0.1, headPitch: 0.15, eye: { open: 0.85, lid: 0.3, slope: -0.5 } });
    cards.push(dayCard('DAY 214', t, 251.5, 254.6)); const off = ease2(clamp01((t - 257.4) / 1.3)); on = 1 - off; rot = 0.35 * (t - 240) - 0.35 * off * 0;
    st.hemi.intensity = lerp(0.42, 0.25, off);
    cm(t, 250.7, 260.1, P(30, 12, 40), P(24, 14, 32), P(0, 24, 0), P(0, 25, 0), 36);
  } else if (sub === 'depart') { // 274.4-284 tracking to wide: the boat leaves the dark rock, steering north
    K.root.visible = false; on = 0; w.cot.winM.emissiveIntensity = 0; w.cot.light.intensity = 0;
    const k = clamp01((t - 274.0) / 11), B = w.boat.group; const a = lerp(0, 1.4, k);
    B.position.set(lerp(5.5, -38, ease2(k)), B.position.y, 30.5 + Math.sin(a) * 16 - k * 6); B.rotation.y = lerp(0.04, 1.2, ease2(k));
    w.boat.cabinLamp.intensity = 4;
    const bp = B.position, near = ease2(clamp01((t - 277.5) / 6.5));
    cam.position.set(bp.x + lerp(7, 40, near), lerp(2.8, 26, near), bp.z + lerp(4, 60, near)); cam.lookAt(lerp(bp.x, -10, near), lerp(1.8, 10, near), lerp(bp.z, 0, near)); cam.fov = 40; cam.updateProjectionMatrix();
  } else if (sub === 'darkrock') { // 284-289.6 worlds do not end when the lights go out: the dark tower behind
    K.root.visible = false; on = 0; w.cot.winM.emissiveIntensity = 0; w.cot.light.intensity = 0; w.cot.smoke.visible = false; w.boat.group.visible = false;
    cm(t, 283.7, 289.9, P(-110, 3, 120), P(-120, 3.5, 135), P(0, 15, 0), P(0, 15, 0), 30);
  }
  lh.set(on, 0, 0); lh.lens.rotation.y = lh.beams.rotation.y = rot; w.sea.userData.u.lampOn.value = on;
  hud.set(cards);
  rain.userData.u.center.value.copy(cam.position);
  st.key.target.position.set(cam.position.x * 0.5, 0, cam.position.z * 0.5); st.key.position.set(st.key.target.position.x - 40, 70, st.key.target.position.z - 30);
  st.render(t);
} });
