// Kitchen interiors at night: Grey Rock (scenes 2-5) and Mara's station (scene 11, subs starting "n_").
import { THREE, makeStage, mount, makeFigure, pose, reachArm, ease2, clamp01, lerp, makeLantern } from '../world.js';
import { buildCottage, makeMug } from '../sets.js';
import { loadFonts, makeHUD, dayCard, makeShortwave, makeMic, cord, makeLogbook, camMove, V } from '../props.js';
await loadFonts();
const sub = new URLSearchParams(location.search).get('sub'), north = sub.startsWith('n_');
const st = makeStage({ exposure: 1.0, bloom: 0.5 }); const sc = st.scene; sc.fog.density = 0;
st.hemi.intensity = 0; st.key.intensity = 0; st.fill.intensity = 0.12;
const C = buildCottage(sc), TY = C.tableY, P = V, cam = st.camera, cm = (...a) => camMove(cam, ...a);
// night: window dark, no daylight; warmth from lantern + stove only
C.winMat.uniforms.top.value.set('#16292d'); C.winMat.uniforms.bot.value.set('#071012'); C.winMat.uniforms.gain.value = 1.0; C.winMat.uniforms.rain.value = north ? 0 : 0.6;
C.sun.intensity = 0; C.winFill.intensity = 1.2; C.winFill.color.set('#4f7c82'); C.hemi.intensity = 0.12; C.radios.forEach(r => r.userData.dialM.emissiveIntensity = 0); C.radioLight.intensity = 0;
const hud = makeHUD(st);
const K = makeFigure('keeper', { rim: { color: new THREE.Color('#5fd6cc'), strength: 0.9 } }); sc.add(K.root);
const lamp = makeLantern(1); lamp.position.set(0.52, TY + 0.21, 0.22); sc.add(lamp);
const radio = makeShortwave(); radio.position.set(-0.22, TY, 0.08); radio.rotation.y = Math.PI; sc.add(radio);
const mic = makeMic(); mic.position.set(0.02, TY + 0.05, -0.16); sc.add(mic); sc.add(cord(P(-0.1, TY + 0.1, -0.08), P(0.02, TY + 0.01, -0.16), 0.02));
const book = makeLogbook({ seed: north ? 8 : 5 }); book.position.set(0.36, TY, -0.02); sc.add(book); // faces the camera across the table
const pencil = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.15, 6), new THREE.MeshStandardMaterial({ color: '#c99a3c' })); sc.add(pencil); pencil.visible = false;
const sit = (f, x = {}) => pose(f, Object.assign({ bob: 0.4 - f.restHipY, legL: { hx: -1.45, kx: 1.3, ax: 0.2 }, legR: { hx: -1.45, kx: 1.3, ax: 0.2 }, armL: { sx: -0.6, sz: 0.1, ex: -0.9 }, armR: { sx: -0.6, sz: 0.1, ex: -0.9 } }, x));
const breathe = t => Math.sin(t * 1.6) * 0.012;
K.root.position.set(0.35, 0, -0.68); K.root.rotation.y = 0;
// a point on the open book's right page, u,v in 0..1 of the page texture (book is turned to face the keeper)
const pageAt = (u, v) => { const [PW, PD] = book.userData.size; return book.localToWorld(P((u - 0.5) * PW, 0.035, (v - 0.5) * PD)); };
const glide = (f, t) => { let u = 0, v = 0; for (let i = 0; i < 8; i++) { const [a, b] = f(t - i * 0.035); u += a / 8; v += b / 8; } return [u, v]; };
const holdPencil = (u, v, t) => { const tip = pageAt(u, v); reachArm(K, 'R', tip.clone().add(P(0.02, 0.07 + Math.abs(Math.sin(t * 9)) * 0.006, 0.01))); pencil.visible = true; pencil.position.copy(tip).add(P(0.01, 0.06, 0.0)); pencil.rotation.set(0.3, 0, 0.35); };
const LAST = [ // Grey Rock's last entry, word for word, as it is spoken
  { lines: ['Lamp extinguished, 0400.'], x: 770, y: 170, size: 50, from: 260.1, to: 264.6 },
  { lines: ['Keeper departed north.'], x: 770, y: 240, size: 50, from: 265.0, to: 266.5 },
  { lines: ['If you find this rock,', 'light her again.'], x: 770, y: 320, size: 50, lh: 64, from: 266.5, to: 269.6 },
  { lines: ['She works.'], x: 770, y: 470, size: 50, from: 270.4, to: 271.5 },
  { lines: ['They all still work,', 'if someone stays.'], x: 770, y: 545, size: 50, lh: 64, from: 271.5, to: 273.9 }];
let M = null, mugs = [];
if (north) { // Mara's station: same stone kitchen, her father's radios dead on the shelf
  M = makeFigure('mara', { rim: { color: new THREE.Color('#5fd6cc'), strength: 0.9 } }); sc.add(M.root); M.root.position.set(-0.35, 0, 0.62); M.root.rotation.y = Math.PI;
  radio.visible = mic.visible = false; lamp.position.set(-0.55, TY + 0.21, -0.1);
  mugs = [makeMug('#2f4a63'), makeMug('#c9b48f')]; mugs[0].position.set(0.25, TY, -0.25); mugs[1].position.set(-0.3, TY, 0.22); sc.add(...mugs);
  const plateM = new THREE.MeshStandardMaterial({ color: '#d9d3c4', roughness: 0.4 }), beanM = new THREE.MeshStandardMaterial({ color: '#8a3b1e', roughness: 0.5 }), breadM = new THREE.MeshStandardMaterial({ color: '#b78a52', roughness: 0.9 });
  for (const [x, z] of (sub === 'n_his' || sub === 'n_writes') ? [[0.5, -0.32], [-0.55, 0.42]] : [[0.05, -0.22], [-0.12, 0.2]]) { const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.015, 24), plateM); pl.position.set(x, TY + 0.008, z); sc.add(pl); const b = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 8, 0, 6.3, 0, 1.2), beanM); b.scale.y = 0.35; b.position.set(x + 0.02, TY + 0.016, z); sc.add(b); const br = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.03, 0.05), breadM); br.position.set(x - 0.05, TY + 0.03, z + 0.03); br.rotation.y = 0.4; sc.add(br); }
  if (sub !== 'n_meal') { book.position.set(-0.02, TY, 0.08); book.rotation.y = 0; }
}
const fbook = north && sub === 'n_father' ? makeLogbook({ seed: 21, cover: '#1f2a3a', paper: '#d8caa6' }) : null;
if (fbook) { fbook.position.set(0.02, TY, -0.02); sc.add(fbook); book.visible = false; }
if (sub === 'stove') { radio.position.set(-1.85, 0.42, -0.75); radio.rotation.y = -1.9; const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.42, 16), new THREE.MeshStandardMaterial({ color: '#5a4636' })); stool.position.set(-1.85, 0.21, -0.75); sc.add(stool); }
if (sub === 'towel' || sub === 'stove') radio.userData.lid.rotation.x = 0;
let batt = null; if (sub === 'cables') { batt = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.25), new THREE.MeshStandardMaterial({ color: '#2d3332', roughness: 0.5, metalness: 0.3 })); batt.position.set(-0.35, 0.15, 0.75); sc.add(batt); for (const [dx, c] of [[-0.1, '#7a1d14'], [0.1, '#1a1a1a']]) { const cb = cord(P(-0.35 + dx, 0.31, 0.72), P(-0.25 + dx * 0.5, TY + 0.12, 0.25), 0.05); cb.material.color.set(c); sc.add(cb); } }
const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.12), new THREE.MeshStandardMaterial({ color: '#8d8a7c', roughness: 1 })); cloth.visible = false; sc.add(cloth);

mount({ update(t) {
  if (sub === 'n_meal') t += 0.002; // shortcut: one frame at exactly t=621.35 renders a black slab (cause not found, not geometry/shadows); nudge off it, remove once found
  for (const o of [C.winMat.uniforms.time, C.potSteam.userData.u.time, ...mugs.map(m => m.userData.steam.userData.u.time)]) o.value = t;
  const fl = 0.85 + 0.15 * Math.sin(t * 13) * Math.sin(t * 7.3 + 1); C.fireLight.intensity = 4 * fl; C.fireM.emissiveIntensity = 2.0 * fl; lamp.userData.light.intensity = 2.4 * (0.95 + 0.05 * Math.sin(t * 17));
  C.setClock(23 * 60 + 40 + t / 60); pencil.visible = false; cloth.visible = false;
  const scope = (mode, beat = 0.95, a = 1) => radio.userData.scope(t, mode, beat, a);
  let cards = [];
  sit(K, { lean: 0.15, headPitch: 0.3, bob: 0.4 - K.restHipY + breathe(t), eye: { open: 0.95, lid: 0.15 } });
  if (sub === 'log') { // 90.8-99.9 every night you write the day down
    scope('off'); sit(K, { lean: 0.1, headPitch: 0.6, eye: { open: 0.9, lid: 0.35 } });
    const B = [{ lines: ['Day 9.', 'Lamp lit. Sea calm.', 'No ships.'], x: 770, y: 190, size: 54, lh: 70, from: 93.2, to: 99.3 }];
    book.userData.write(t, B); const uv = glide(tt => { const k = Math.min(0.9999, clamp01((tt - 93.2) / 6.1)); return [0.56 + ((k * 3) % 1) * 0.36, 0.2 + Math.floor(k * 3) * 0.07]; }, t); holdPencil(uv[0], uv[1], t); reachArm(K, 'L', pageAt(0.25, 0.6));
    cm(t, 90.5, 100.2, P(0.5, TY + 0.6, 0.62), P(0.42, TY + 0.48, 0.45), P(0.36, TY, -0.05), P(0.36, TY, -0.02), 38);
  } else if (sub === 'towel') { // 131.6-133.1 you dry it
    scope('off'); K.root.position.set(-0.2, 0, -0.62); sit(K, { lean: 0.3, headPitch: 0.5 });
    const c = P(-0.22 + Math.sin(t * 5) * 0.08, TY + 0.25, 0.05 + Math.cos(t * 5) * 0.05); reachArm(K, 'R', c); reachArm(K, 'L', P(-0.42, TY + 0.15, 0.0)); cloth.visible = true; cloth.position.copy(c).add(P(0, -0.02, 0));
    cm(t, 131.3, 133.4, P(0.9, 1.4, 1.2), P(0.75, 1.3, 1.05), P(-0.22, TY + 0.12, 0.05), P(-0.22, TY + 0.12, 0.05), 34);
  } else if (sub === 'stove') { // 133.1-134.6 three days by the stove
    scope('off'); K.root.visible = false; C.setClock((t - 133.1) * 60 * 30);
    C.setClock((t - 133.1) * 60 * 20); cm(t, 132.8, 136.5, P(-0.7, 1.0, 0.9), P(-0.95, 0.9, 0.6), P(-1.9, 0.5, -0.8), P(-1.9, 0.5, -0.8), 38);
  } else if (sub === 'cables') { // 134.6-136.2 charged from the lamp battery
    scope('static', 1, clamp01((t - 135.3) / 0.4)); K.root.visible = false;
    cm(t, 134.3, 136.5, P(0.6, 0.45, 1.5), P(0.4, 0.6, 1.35), P(-0.3, 0.4, 0.4), P(-0.25, 0.6, 0.2), 40);
  } else if (sub === 'static') { // 136.2-145 the fourth night: static, dead channels... a voice
    scope(t < 141.6 ? 'static' : 'count', 0.95, 1); const lean = ease2(clamp01((t - 141.4) / 1.5));
    sit(K, { lean: 0.25 + lean * 0.12, headPitch: 0.25, headYaw: -0.1, eye: { open: lerp(0.9, 1.15, lean), lid: lerp(0.3, 0, lean) } });
    const knob = radio.localToWorld(P(0.08, 0.08, 0.17)); reachArm(K, 'R', knob.clone().add(P(0.02 * Math.sin(t * 0.7) * (1 - lean), 0, -0.02)));
    cm(t, 135.9, 145.3, P(-0.95, 1.3, -0.75), P(-0.75, 1.2, -0.55), P(-0.1, TY + 0.15, 0.0), P(0.0, 1.0, -0.3), 40);
  } else if (sub === 'count') { // 145-156 a child counting, patiently
    scope('count', 0.95, 1); sit(K, { lean: 0.38, headPitch: 0.15, eye: { open: 1.12, lid: 0 } }); reachArm(K, 'L', P(-0.05, TY + 0.03, -0.1)); reachArm(K, 'R', P(-0.02, TY + 0.03, -0.2));
    cm(t, 144.7, 156.3, P(-0.17, TY + 0.2, -0.42), P(-0.55, 1.15, 0.3), P(-0.15, TY + 0.15, -0.08), P(0.3, 1.25, -0.6), 34);
  } else if (sub === 'hour') { // 160.5-172.2 you hold your breath for an hour; the clock races, he does not move
    scope('count', 0.95, 1); C.setClock(60 * 23 + 45 + (t - 160.5) * 5.2); sit(K, { lean: 0.38, headPitch: 0.15, bob: 0.4 - K.restHipY, eye: { open: 1.05, lid: 0.05 } });
    reachArm(K, 'L', P(-0.05, TY + 0.03, -0.1)); reachArm(K, 'R', P(-0.02, TY + 0.03, -0.2));
    cm(t, 160.2, 172.5, P(0.1, 1.95, 1.7), P(0.5, 1.5, 1.5), P(2.98, 1.9, 0.3), P(1.3, 1.15, -0.2), 48);
  } else if (sub === 'hello') { // 172.2-176 he keys the microphone, hand shaking: hello?
    scope('count', 0.95, 1); const lift = ease2(clamp01((t - 172.5) / 1.4)), sh = 0.006 * Math.sin(t * 31) + 0.004 * Math.sin(t * 47);
    const mp = P(0.02, TY + 0.05, -0.16).lerp(P(0.18, 1.32, -0.45), lift).add(P(sh, sh * 0.7, 0)); mic.position.copy(mp); mic.rotation.set(-0.5 * lift, 0.3 * lift, 0);
    reachArm(K, 'R', mp.clone().add(P(0.02, -0.03, -0.02))); sit(K, { lean: 0.2, headPitch: 0.05, eye: { open: 1, lid: 0.1 } }); reachArm(K, 'R', mp.clone().add(P(0.02, -0.03, -0.02)));
    cm(t, 171.9, 176.3, P(0.95, 1.35, 0.6), P(0.8, 1.35, 0.4), P(0.15, 1.2, -0.4), P(0.2, 1.3, -0.5), 34);
  } else if (sub === 'name') { // 176-179.2 DAY 100: her name is Mara
    scope('count', 1.1, 1); cards.push(dayCard('DAY 100', t, 176.3, 179.0)); sit(K, { lean: 0.2, headPitch: 0.1, headRoll: 0.06, eye: { open: 1, lid: 0.15, tilt: 0.1 } });
    reachArm(K, 'R', P(0.02, TY + 0.1, -0.16));
    cm(t, 175.7, 179.5, P(-1.0, 1.85, 1.5), P(-0.8, 1.8, 1.3), P(0.1, 1.1, -0.3), P(0.12, 1.1, -0.35), 36);
  } else if (sub === 'slate') { // 217.8-222.8 you read her the logbook
    scope('count', 1.2, 0.9); book.position.set(0.25, 1.15, -0.32); book.rotation.set(-1.2, Math.PI, 0); book.userData.write(t, [{ lines: ['Day 99.', 'Wind north-west.', 'Lamp lit.'], x: 770, y: 190, size: 54, lh: 70, from: 0, to: 1 }]);
    sit(K, { lean: 0.05, headPitch: 0.35, eye: { open: 0.95, lid: 0.25 } }); reachArm(K, 'L', P(0.42, 1.12, -0.28)); reachArm(K, 'R', P(0.08, 1.12, -0.3));
    cm(t, 217.5, 223.1, P(1.3, 1.35, 0.5), P(1.2, 1.3, 0.75), P(0.2, 1.1, -0.4), P(0.2, 1.1, -0.4), 38);
  } else if (sub === 'fuelcount') { // 237.4-251 her counting slows like a clock; then he decides
    const slow = clamp01((t - 238) / 8); scope('count', lerp(1.0, 2.6, slow), lerp(1, 0.6, slow));
    const up = ease2(clamp01((t - 247.0) / 2.2)); sit(K, { lean: lerp(0.35, 0.05, up) + slow * 0.1 * (1 - up), headPitch: lerp(0.55, -0.05, up), eye: { open: lerp(0.85, 1.05, up), lid: lerp(0.4, 0.05, up), slope: lerp(-0.8, 0, up) } });
    cm(t, 237.1, 251.3, P(1.4, 1.2, 1.0), P(0.9, 1.15, 0.6), P(0.3, 1.0, -0.6), P(0.35, 1.15, -0.65), 38);
  } else if (sub === 'lastline') { // 259.8-274.4 the last line in the Grey Rock log
    scope('off'); C.fireLight.intensity *= 0.35; sit(K, { lean: 0.1, headPitch: 0.6, eye: { open: 0.85, lid: 0.4, slope: -0.6 } });
    book.userData.write(t, LAST); const uv = glide(tt => { const blk = LAST.find(b => tt < b.to) || LAST[LAST.length - 1]; const k = clamp01((tt - blk.from) / (blk.to - blk.from)); return [0.56 + k * 0.34, (blk.y - 40) / 1000 + 0.02]; }, t);
    holdPencil(uv[0], uv[1], t); reachArm(K, 'L', pageAt(0.25, 0.6));
    cm(t, 259.5, 274.7, P(0.48, TY + 0.6, 0.62), P(0.4, TY + 0.46, 0.45), P(0.36, TY, -0.05), P(0.36, TY, -0.02), 36);
  } else if (sub === 'n_meal') { // 620.6-630.2 tinned beans, dry bread, the last coffee, made for two
    scope('off'); sit(M, { bob: 0.52 - M.restHipY + breathe(t + 2), lean: 0.12, headPitch: 0.2, eye: { open: 1, lid: 0.1 } }); reachArm(M, 'R', P(-0.32, TY + 0.06, 0.24));
    sit(K, { lean: 0.15, headPitch: 0.25, eye: { open: 0.95, lid: 0.2, tilt: 0.12 } }); reachArm(K, 'L', P(0.28, TY + 0.06, -0.25));
    cm(t, 620.3, 630.5, P(1.8, 1.35, 0.6), P(1.4, 1.2, 0.2), P(0, 0.9, 0), P(-0.05, 0.9, -0.05), 38);
  } else if (sub === 'n_father') { // 630.2-642.2 her father's last entry
    sit(M, { bob: 0.52 - M.restHipY, lean: 0.2, headPitch: 0.4 }); reachArm(M, 'L', P(-0.1, TY + 0.05, 0.12)); sit(K, { lean: 0.3, headPitch: 0.55, eye: { open: 0.9, lid: 0.25, slope: -0.5 } });
    fbook.userData.write(t, [{ font: 'Keeper', lines: ['Keep counting.', 'Somebody is listening.'], x: 760, y: 260, size: 56, lh: 80, shake: 9, color: '#2a2a30', from: 0, to: 0.1 }]);
    cm(t, 629.9, 642.5, P(0.25, TY + 0.6, 0.45), P(0.1, TY + 0.38, 0.22), P(0.05, TY, 0.0), P(0.12, TY, -0.02), 34);
  } else if (sub === 'n_his' || sub === 'n_writes') { // 642.2-662 his last Grey Rock line; 662-674.5 she writes the first line of the new book
    const W = sub === 'n_writes', B = LAST.map(b => Object.assign({}, b, { from: 0, to: 0.1 }));
    if (W) B.push({ font: 'Child', lines: ['Day 1. The keeper arrived.', 'We are two.'], x: 770, y: 720, size: 50, lh: 66, color: '#24305a', from: 665.6, to: 673.7 });
    book.userData.write(t, B);
    sit(M, { bob: 0.52 - M.restHipY, lean: W ? 0.35 : 0.25, headPitch: 0.5, eye: { open: 1, lid: 0.05 } }); sit(K, { lean: 0.25, headPitch: 0.45, eye: { open: 0.95, lid: 0.2, tilt: W ? 0.12 : 0 } });
    if (W) { const k = clamp01((t - 665.6) / 8.1); const tip = book.localToWorld(P((-0.5 + 0.56 + (k * 2 % 1) * 0.3 - 0.5) * 0, 0, 0)); const uv = glide(tt => { const k = Math.min(0.9999, clamp01((tt - 665.6) / 8.1)); return [0.56 + ((k * 2) % 1) * 0.34, 0.68 + Math.floor(k * 2) * 0.065]; }, t); const pp = pageAt(uv[0], uv[1]); reachArm(M, 'R', pp.clone().add(P(0, 0.05, 0))); pencil.visible = true; pencil.position.copy(pp).add(P(0, 0.06, 0)); pencil.rotation.set(0.3, 0, -0.35); }
    else reachArm(M, 'L', pageAt(0.85, 0.3).add(P(0, 0.03, 0)));
    if (W) cm(t, 661.7, 674.8, P(0.15, 1.45, 0.7), P(-0.2, 1.1, 0.5), P(-0.02, TY, 0.0), P(0.0, TY, 0.05), 34);
    else cm(t, 641.9, 662.3, P(0.45, TY + 0.6, 0.5), P(0.3, TY + 0.45, 0.38), P(-0.1, 0.85, 0.1), P(-0.02, TY, 0.02), 36);
  }
  hud.set(cards); st.render(t);
} });
