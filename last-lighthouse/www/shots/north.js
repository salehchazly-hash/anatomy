// Mara's station on the northern coast: cove, stone beach, small stone house, a tower no taller than a church.
// Scenes 4 (night, from the sea), 10 (the meeting, fog then clearing), 11 (exterior), 12 (the small lamp, the answering lights).
import { THREE, makeStage, buildGreyRock, applyLook, mount, makeRain, makeFigure, pose, walkPose, reachArm, ease2, clamp01, lerp, heightMesh, fbm, rng, makeLantern, radialTex, TEX, PAL } from '../world.js';
import { loadFonts, makeHUD, dayCard, sos, makeFarLight, camMove, V } from '../props.js';
await loadFonts();
const sub = new URLSearchParams(location.search).get('sub');
const S10 = ['beach', 'maraFar', 'maraClose', 'walk', 'lift', 'laugh', 'wide'].includes(sub), S12 = ['climb', 'turning', 'answer', 'sosFar', 'faces', 'chain', 'final'].includes(sub);
const look = S10 ? 'dusk' : sub === 'station' ? 'dusk' : 'night';
const st = makeStage({ fogDensity: 0.004, exposure: 1.1 });
const w = buildGreyRock(st, { island: false, amp: S10 ? 0.45 : 0.35, foam: 0.15, sky: { cloud: S12 ? 0.12 : 0.55, wind: 0.6 } });
applyLook(st, w, look, { fog: S10 ? 0.006 : 0.0025, cloud: S12 ? 0.12 : 0.55, stars: S12 || sub === 'far' || sub === 'close' ? 1 : 0 });
if (look === 'dusk') { st.hemi.intensity = 1.1; st.key.intensity = 0.9; }
w.boat.group.visible = S10 || sub === 'station'; w.boat.group.position.set(3.5, -0.2, 8); w.boat.group.rotation.set(-0.05, 0.25, 0.06); w.boat.cabinLamp.intensity = 0.3;
const hud = makeHUD(st);
// --- land: cove beach rising to a plateau, rocky arms either side, pines behind
const gh = (x, z) => { let h = Math.min(3.6, 0.5 - z * 0.35) + (fbm(x * 0.15, z * 0.15, 3) - 0.5) * 0.5; const arm = Math.max(0, Math.abs(x) - 13); h += arm * 0.55 * (0.7 + fbm(x * 0.05, z * 0.05, 3)) * clamp01((10 - z) / 8); if (z < -12) h += (fbm(x * 0.03 + 4, z * 0.03, 4) - 0.3) * 3 * clamp01((-12 - z) / 10); return Math.max(-3, h); };
const land = heightMesh(160, 120, 200, 150, (x, z) => gh(x, z + 40), (x, y, z, ny) => { const beach = clamp01(1 - y / 1.2); return new THREE.Color(0.2, 0.23, 0.24).lerp(new THREE.Color(0.12, 0.17, 0.13), clamp01((ny - 0.8) * 4) * clamp01(y - 1)).lerp(new THREE.Color(0.28, 0.29, 0.28), beach * 0.6); }, new THREE.MeshStandardMaterial({ map: TEX.stone, vertexColors: true, roughness: 0.9 }));
land.position.z = 40; land.receiveShadow = true; st.scene.add(land);
const R = rng(31), stoneM = new THREE.MeshStandardMaterial({ color: '#5e6a6c', roughness: 0.55 }), sg = new THREE.IcosahedronGeometry(1, 2);
for (let i = 0; i < 90; i++) { const x = (R() - 0.5) * 24, z = 3 - R() * 7; const s = 0.12 + R() * 0.3; const m = new THREE.Mesh(sg, stoneM); m.scale.set(s * 1.4, s * 0.6, s); m.position.set(x, gh(x, z) + s * 0.2, z); m.rotation.y = R() * 6; m.castShadow = true; st.scene.add(m); }
const ROCK = V(-3.2, 0, -3.5); ROCK.y = gh(ROCK.x, ROCK.z); const rock = new THREE.Mesh(sg, stoneM); rock.scale.set(1.1, 0.75, 0.9); rock.position.copy(ROCK); rock.castShadow = true; st.scene.add(rock); const ROCKTOP = ROCK.y + 0.68;
const pineM = new THREE.MeshStandardMaterial({ color: PAL.pine, roughness: 0.9 }); const pg = new THREE.ConeGeometry(1, 3.2, 7); pg.translate(0, 1.6, 0);
for (let i = 0; i < 170; i++) { const x = (R() - 0.5) * 120, z = -22 - R() * 50; if (Math.abs(x) < 9 && z > -28) continue; const s = 1.2 + R() * 1.6; const p = new THREE.Mesh(pg, pineM); p.scale.set(s, s * (1.6 + R()), s); p.position.set(x, gh(x, z) - 0.2, z); st.scene.add(p); }
// --- house + small tower
const wallM = new THREE.MeshStandardMaterial({ map: TEX.stone, color: '#a8afaf', roughness: 0.7 }), dark = new THREE.MeshStandardMaterial({ color: '#141617', roughness: 0.45, metalness: 0.4 });
const HP = V(5.5, 0, -15); HP.y = gh(HP.x, HP.z) - 0.2; const house = new THREE.Group(); house.position.copy(HP); st.scene.add(house);
const hb = new THREE.Mesh(new THREE.BoxGeometry(5, 2.8, 4), wallM); hb.position.y = 1.4; hb.castShadow = hb.receiveShadow = true; house.add(hb);
const roofG = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-2.3, 0), new THREE.Vector2(2.3, 0), new THREE.Vector2(0, 1.5)]), { depth: 5.3, bevelEnabled: false }); roofG.rotateY(Math.PI / 2); const roof = new THREE.Mesh(roofG, new THREE.MeshStandardMaterial({ map: TEX.slate, color: '#3b444b' })); roof.position.set(-2.65, 2.8, 0); house.add(roof);
const winM = new THREE.MeshStandardMaterial({ color: '#1a1a18', emissive: '#ffad52', emissiveIntensity: 1.5 }); for (const x of [-1.2, 1.2]) { const wi = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, 0.1), winM); wi.position.set(x, 1.5, 2.01); house.add(wi); }
const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.9, 0.1), new THREE.MeshStandardMaterial({ map: TEX.wood, color: '#5a6a6c' })); door.position.set(0, 0.95, 2.02); house.add(door);
const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 9, 6), dark); mast.position.set(2.0, 6.5, -1); house.add(mast); for (const y of [4, 7, 10]) { const x = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 0.04), dark); x.position.set(2.0, y, -1); house.add(x); }
const houseLight = new THREE.PointLight('#ffa64d', 4, 8, 1.6); houseLight.position.set(0, 1.6, 3); house.add(houseLight);
const TP = V(-5.5, 0, -14); TP.y = gh(TP.x, TP.z) - 0.2; const tower = new THREE.Group(); tower.position.copy(TP); st.scene.add(tower);
const TH = 8; const tw = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.5, TH, 32), new THREE.MeshStandardMaterial({ map: TEX.tower, color: '#d9dcd7', roughness: 0.6 })); tw.position.y = TH / 2; tw.castShadow = tw.receiveShadow = true; tower.add(tw);
const deck = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.3, 0.3, 32), dark); deck.position.y = TH + 0.1; tower.add(deck);
const rail = new THREE.Mesh(new THREE.TorusGeometry(1.68, 0.035, 6, 48), dark); rail.rotation.x = Math.PI / 2; rail.position.y = TH + 1.15; tower.add(rail);
for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.9, 5), dark); p.position.set(Math.cos(a) * 1.68, TH + 0.7, Math.sin(a) * 1.68); tower.add(p); }
const glassM = new THREE.MeshStandardMaterial({ color: '#9ec3c4', transparent: true, opacity: 0.25, roughness: 0.05, emissive: '#ffb04a', emissiveIntensity: 0, depthWrite: false });
const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.2, 16, 1, true), glassM); glass.position.y = TH + 0.85; tower.add(glass);
const troof = new THREE.Mesh(new THREE.ConeGeometry(1.0, 0.8, 16), dark); troof.position.y = TH + 1.85; tower.add(troof);
const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), new THREE.MeshBasicMaterial({ color: '#fff0cf' })); bulb.position.y = TH + 0.85; tower.add(bulb);
const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex(), color: '#ffbf70', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); glow.scale.setScalar(3); glow.position.y = TH + 0.85; tower.add(glow);
const lampL = new THREE.PointLight('#ffb35c', 0, 10, 2); lampL.position.y = TH + 0.85; tower.add(lampL);
const beamM = new THREE.ShaderMaterial({ uniforms: { inten: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){vUv=uv; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.0); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv;}',
  fragmentShader: 'uniform float inten; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float a=pow(vUv.y,2.4)*pow(abs(dot(vN,vV)),1.5)*inten*0.3; gl_FragColor=vec4(vec3(1.0,0.8,0.5)*a,a);}' });
const beam = new THREE.Group(); beam.position.y = TH + 0.85; tower.add(beam); { const cg = new THREE.ConeGeometry(6, 140, 24, 1, true); cg.translate(0, -70, 0); cg.rotateZ(Math.PI / 2); beam.add(new THREE.Mesh(cg, beamM)); }
const setLamp = (on, rot) => { bulb.visible = on > 0.02; glow.material.opacity = on; lampL.intensity = 18 * on; glassM.emissiveIntensity = 0.6 * on; beamM.uniforms.inten.value = on; beam.rotation.y = rot; };
const GAL = TH + 0.25; // gallery floor (tower local)
// --- the far lights to the south (the answer, then the chain)
const south = makeFarLight('#ffc070', 40); south.position.set(60, 6, 900); st.scene.add(south); south.userData.set(0);
const chain = Array.from({ length: 9 }, (_, i) => { const l = makeFarLight(i % 2 ? '#ffd29a' : '#ffbf6e', 34 + i * 4); l.position.set(-160 - i * 90 + (i % 2) * 40, 5, 300 + i * 260); st.scene.add(l); l.userData.set(0); return l; });
// --- cast
const K = makeFigure('keeper'), M = makeFigure('mara'); st.scene.add(K.root, M.root);
const mlamp = makeLantern(0.75, true); st.scene.add(mlamp);
const rain = makeRain({ count: 5000, op: 0.12, vel: new THREE.Vector3(-3, -20, 1) }); rain.visible = S10; st.scene.add(rain);
const cam = st.camera, P = V, cm = (...a) => camMove(cam, ...a);
const groundAt = (f, x, z) => f.root.position.set(x, gh(x, z), z);
const holdLamp = (lift = 0) => { // both hands, the way a child holds a candle in a blackout
  M.root.updateMatrixWorld(true); const y = lerp(0.5, 0.88, lift), z = lerp(0.2, 0.3, lift);
  mlamp.position.copy(M.root.localToWorld(P(0, y - 0.03, z))); reachArm(M, 'L', M.root.localToWorld(P(0.045, y, z))); reachArm(M, 'R', M.root.localToWorld(P(-0.045, y, z)));
  mlamp.userData.light.intensity = 1.6;
};
const towerW = (x, y, z) => tower.localToWorld(P(x, y, z));

mount({ update(t) {
  w.tick(t, cam); rain.userData.u.time.value = t; rain.userData.u.center.value.copy(cam.position);
  let cards = [], on = 0, rot = 0; K.root.visible = M.root.visible = mlamp.visible = true;
  if (sub === 'far' || sub === 'close') { // scene 4: her station from the sea at night, a window and a lamp in her hands
    K.root.visible = false; groundAt(M, 0.5, HP.z + 2.6); M.root.rotation.y = 0; pose(M, { headPitch: -0.05, eye: { open: 1, lid: 0.1 } }); holdLamp(0);
    if (sub === 'far') cm(t, 191.3, 203.0, P(10, 3, 70), P(6, 4, 46), P(0, 3, -12), P(1, 3, -13), 34);
    else cm(t, 202.4, 208.2, P(2.6, HP.y + 1.3, HP.z + 7), P(1.9, HP.y + 1.2, HP.z + 5.6), P(0.5, HP.y + 0.8, HP.z + 2.6), P(0.5, HP.y + 0.8, HP.z + 2.6), 36);
  } else if (sub === 'beach') { // 526-537 DAY 225: the cold, stones under his boots, fog breaking like a curtain
    cards.push(dayCard('DAY 225', t, 526.3, 529.7)); M.root.visible = mlamp.visible = false;
    st.scene.fog.density = lerp(0.06, 0.008, ease2(clamp01((t - 531.6) / 3.2)));
    const k = clamp01((t - 526) / 8); groundAt(K, lerp(2.5, 1.4, k), lerp(4.5, 0.6, k)); K.root.rotation.y = Math.PI - 0.1; pose(K, walkPose(t * 3.2, k < 1 ? 0.8 : 0, { lean: 0.2, headPitch: lerp(0.4, -0.05, ease2(clamp01((t - 532) / 2))), eye: { open: 0.85, lid: 0.3 } }));
    cm(t, 525.7, 537.3, P(2.6, 0.9, 2.6), P(4.2, 2.4, 5.0), P(1.6, 0.4, 1.0), P(-1.5, 1.8, -5), 42);
  } else if (['maraFar', 'maraClose', 'walk', 'lift', 'laugh', 'wide'].includes(sub)) {
    groundAt(K, 1.2, 0.4); K.root.rotation.y = Math.PI - 0.35; pose(K, { lean: 0.05, eye: { open: 1, lid: 0.1 } });
    if (sub === 'maraFar' || sub === 'maraClose') { M.root.position.set(ROCK.x, ROCKTOP, ROCK.z); M.root.rotation.y = 0.55; pose(M, { headPitch: 0.05, eye: { open: 1.05, lid: 0.05 } }); holdLamp(0);
      if (sub === 'maraFar') cm(t, 536.7, 546.3, P(2.0, 2.4, 2.4), P(1.7, 2.35, 1.8), P(-3, ROCKTOP + 0.6, -3.5), P(-3.1, ROCKTOP + 0.6, -3.6), 36);
      else { pose(M, { headPitch: -0.08, headYaw: 0.05, eye: { open: 1.1, lid: 0.12, slope: 0.15 } }); holdLamp(0); cm(t, 545.7, 557.7, P(-1.9, ROCKTOP + 0.9, -1.4), P(-2.3, ROCKTOP + 0.8, -2.2), P(-3.1, ROCKTOP + 0.75, -3.4), P(-3.15, ROCKTOP + 0.78, -3.45), 34); }
    } else if (sub === 'walk') { // she walks, slowly; she never runs
      const k = ease2(clamp01((t - 558.2) / 10.5)); const p = P(ROCK.x + 0.6, 0, ROCK.z + 0.8).lerp(P(0.45, 0, -0.45), k); groundAt(M, p.x, p.z);
      const off = clamp01((t - 557.6) / 0.8); if (t < 558) M.root.position.set(lerp(ROCK.x, ROCK.x + 0.6, off), lerp(ROCKTOP, M.root.position.y, off), lerp(ROCK.z, ROCK.z + 0.8, off));
      M.root.rotation.y = Math.atan2(1.2 - p.x, 0.4 - p.z); pose(M, walkPose(t * 3.4, k > 0 && k < 1 ? 0.55 : 0, { lean: 0.04, headPitch: -0.12, eye: { open: 1.05, lid: 0.1 } })); holdLamp(0);
      K.root.rotation.y = Math.atan2(p.x - 1.2, p.z - 0.4); pose(K, { lean: 0.05, headPitch: 0.25, eye: { open: 1, lid: 0.05 } });
      cm(t, 557.1, 578.5, P(6, 2.6, -1.5), P(4.2, 1.9, 1.8), P(-1.5, 1.8, -2), P(0.8, 1.1, 0.0), 40);
    } else { // she stands before him with the lamp
      groundAt(M, 0.45, -0.45); M.root.rotation.y = Math.atan2(0.75, 0.85); K.root.rotation.y = Math.atan2(-0.75, -0.85);
      const lift = sub === 'lift' ? ease2(clamp01((t - 578.6) / 2.2)) : 1;
      pose(M, { lean: -0.05 * lift, headPitch: lerp(-0.1, -0.35, lift), eye: { open: 1.05, lid: 0.1, tilt: sub === 'lift' ? 0.1 * clamp01((t - 586) / 1) : 0.12 } }); holdLamp(lift);
      if (sub === 'laugh') { const lg = clamp01((t - 594) / 0.6) * clamp01((601 - t) / 1.5), sh = Math.sin(t * 13) * lg; pose(K, { lean: -0.08 * lg + sh * 0.02, headPitch: 0.3 - 0.45 * lg, bob: sh * 0.012, eye: { open: 0.9, lid: 0.45 * lg, tilt: 0.25 * lg }, armL: { sx: 0.05, sz: 0.18 + sh * 0.03, ex: -0.3 }, armR: { sx: 0.05, sz: 0.18 - sh * 0.03, ex: -0.3 } }); }
      else pose(K, { lean: 0.12, headPitch: 0.45, eye: { open: 1, lid: 0.1 } });
      const G = gh(0.8, -0.2); if (sub === 'lift') w.sea.position.y = -0.4; if (sub === 'lift') cm(t, 577.9, 589.1, P(-1.7, G + 1.0, 1.5), P(-1.4, G + 0.95, 1.2), P(0.8, G + 0.85, 0), P(0.8, G + 0.95, 0), 38);
      else if (sub === 'laugh') cm(t, 588.5, 600.3, P(-0.8, G + 1.5, 1.8), P(-0.5, G + 1.6, 2.6), P(1.0, G + 1.4, 0.3), P(0.8, G + 1.2, 0.0), 38);
      else cm(t, 599.7, 609.7, P(-4, 2.2, 6), P(-10, 9, 22), P(0.8, 0.8, -0.1), P(0, 2, -6), 40);
    }
  } else if (sub === 'station') { // 609.4-620.6 the small stone house above the cove; the lamp dark for a week
    const k = clamp01((t - 609.5) / 11); const a = P(1.5, 0, -2).lerp(P(2.8, 0, HP.z + 3.2), k), b = a.clone().add(P(-0.9, 0, 0.3));
    groundAt(K, a.x, a.z); groundAt(M, b.x, b.z); K.root.rotation.y = M.root.rotation.y = Math.PI - 0.1; pose(K, walkPose(t * 3, 0.7, { lean: 0.12 })); pose(M, walkPose(t * 3.6, 0.55, { lean: 0.04 })); holdLamp(0);
    cm(t, 609.1, 620.9, P(10, 2.5, 8), P(7, 4, 4), P(0, 3, -10), P(-2, 6, -14), 40);
  } else { // scene 12, on the little tower
    const kp = towerW(0.35, GAL, 1.25), mp = towerW(-0.55, GAL, 1.2); K.root.position.copy(kp); M.root.position.copy(mp); K.root.rotation.y = M.root.rotation.y = 0.1;
    pose(K, { lean: 0.03, eye: { open: 1, lid: 0.1 } }); pose(M, { headPitch: -0.1, eye: { open: 1.05 } }); holdLamp(0); mlamp.userData.light.intensity = 0.8;
    const LIT = 679.0; on = ease2(clamp01((t - LIT) / 1.2)); rot = 0.4 * Math.max(0, t - LIT - 0.5) + 2.6;
    if (sub === 'climb') { reachArm(K, 'R', towerW(0.2, TH + 0.85, 0.75)); pose(K, { lean: 0.1, headPitch: 0.15, headYaw: 0.3, eye: { open: 1, lid: 0.1 } }); K.root.rotation.y = Math.PI + 0.3; K.root.position.copy(towerW(0.3, GAL, 1.2)); reachArm(K, 'R', towerW(0.12, TH + 0.85, 0.7));
      cm(t, 674.2, 680.5, P(TP.x + 3.2, TP.y + TH + 1.8, TP.z + 3.0), P(TP.x + 2.6, TP.y + TH + 1.6, TP.z + 3.2), P(TP.x, TP.y + TH + 0.9, TP.z + 0.6), P(TP.x, TP.y + TH + 0.9, TP.z + 0.6), 42);
    } else if (sub === 'turning') { cm(t, 679.9, 693.9, P(TP.x - 1.2, TP.y + TH + 1.9, TP.z - 1.0), P(TP.x + 14, TP.y + TH + 8, TP.z + 26), P(TP.x, TP.y + TH + 1, TP.z + 6), P(TP.x, TP.y + TH, TP.z), 44);
    } else if (sub === 'answer' || sub === 'sosFar') { // far south a light answers; three long, three short, three long
      const a = sub === 'answer' ? clamp01((t - 705.0) / 1.6) : 0; south.userData.set(sub === 'sosFar' ? 0.1 + 0.9 * sos(t, 708.2, 1, 0.4) : a * (0.75 + 0.25 * Math.sin(t * 2)));
      pose(K, { lean: 0.02, headPitch: -0.02, eye: { open: lerp(1, 1.18, a), lid: 0 } }); rot = sub === 'answer' ? rot : 0.4 * (708 - LIT) + 2.6;
      if (sub === 'answer') cm(t, 693.3, 708.2, P(TP.x - 0.15, TP.y + TH + 1.85, TP.z - 0.05), P(TP.x - 0.05, TP.y + TH + 1.8, TP.z + 0.25), P(30, 4, 400), P(50, 5, 800), 40);
      else cm(t, 707.6, 712.3, P(TP.x + 2.4, TP.y + TH + 1.5, TP.z + 4.6), P(TP.x + 2.2, TP.y + TH + 1.45, TP.z + 4.8), P(55, 6, 800), P(58, 6, 800), 30);
    } else if (sub === 'faces') { // look at Mara: she is already smiling
      south.userData.set(0.8); pose(M, { headPitch: -0.12, headYaw: 0.25, eye: { open: 1.0, lid: 0.15, tilt: 0.28 } }); holdLamp(0); pose(K, { headYaw: -0.55, headPitch: 0.3, eye: { open: 1.05, lid: 0.05 } });
      cm(t, 711.7, 721.1, P(TP.x - 0.3, TP.y + TH + 1.1, TP.z + 3.2), P(TP.x - 0.1, TP.y + TH + 1.15, TP.z + 2.9), P(TP.x - 0.2, TP.y + TH + 0.9, TP.z + 1.2), P(TP.x - 0.1, TP.y + TH + 1.0, TP.z + 1.2), 38);
    } else { // the chain of lights, then the final pull back into the dark
      south.userData.set(0.8); if (sub === 'final') chain.forEach(l => l.scale.setScalar(70)); chain.forEach((l, i) => l.userData.set(clamp01((t - 724.5 - i * 1.15) / 0.8) * (0.7 + 0.3 * Math.sin(t * 1.7 + i))));
      if (sub === 'chain') cm(t, 720.5, 736.9, P(TP.x + 6, TP.y + TH + 5, TP.z - 4), P(TP.x + 40, TP.y + 60, TP.z - 60), P(TP.x, TP.y + TH, TP.z + 20), P(-200, 0, 900), 46);
      else { cm(t, 736.3, 752, P(TP.x + 40, TP.y + 60, TP.z - 60), P(TP.x + 90, TP.y + 130, TP.z - 170), P(-200, 0, 900), P(-260, 0, 1000), 46); st.grade.uniforms.fade.value = ease2(clamp01((t - 749.4) / 2.4)); }
    }
  }
  setLamp(on, rot); hud.set(cards);
  st.key.target.position.set(cam.position.x * 0.5, 0, cam.position.z * 0.5); st.key.position.set(st.key.target.position.x - 40, 70, st.key.target.position.z - 30);
  st.render(t);
} });
