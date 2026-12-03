// The chart: a dark relief of the coast, Grey Rock in the south, Mara's station 600 miles north. No lettering, only lights.
import { THREE, makeStage, mount, heightMesh, fbm, clamp01, lerp, ease2, buildTextures, TEX } from '../world.js';
import { loadFonts, makeHUD, makeFarLight, camMove, V } from '../props.js';
await loadFonts();
const sub = new URLSearchParams(location.search).get('sub');
const st = makeStage({ fogDensity: 0.0032, exposure: 1.1, bloom: 0.8 }); buildTextures();
const sc = st.scene; sc.fog.color.set('#081619'); sc.background = new THREE.Color('#081619');
st.hemi.intensity = 1.7; st.hemi.color.set('#4d7479'); st.key.intensity = 1.6; st.key.position.set(-80, 120, 60); st.fill.intensity = 0.2;
const coastX = z => -14 + (fbm(z * 0.012, 3.3, 4) - 0.5) * 34 + Math.sin(z * 0.11) * 3.5 + Math.sin(z * 0.37) * 1.4;
const bump = (x, z, cx, cz, r, h) => { const d = Math.hypot(x - cx, z - cz) / r; return d < 1 ? h * (1 - d * d) : 0; };
const ISL = [[0, 0, 2.2, 1.6], [-2, -248, 3, 1.5], [6, -262, 2.4, 1.2], [-6, -275, 3.4, 1.8], [10, -284, 2, 1], [2, -232, 2.2, 1.1], [-9, -258, 2.5, 1.3]];
const hfn = (x, z) => { const c = coastX(z), inland = c - x; let h = inland > 0 ? Math.min(9, inland * 0.45) * (0.45 + fbm(x * 0.03, z * 0.03, 4)) + 0.4 : -1.2;
  for (const [cx, cz, r, hh] of ISL) h = Math.max(h, bump(x, z, cx, cz, r, hh) - 0.3); return h; };
const land = heightMesh(420, 820, 210, 410, (x, z) => hfn(x, z - 150), (x, y, z) => new THREE.Color(0.2, 0.25, 0.26).lerp(new THREE.Color(0.11, 0.17, 0.14), clamp01(y / 6)), new THREE.MeshStandardMaterial({ map: TEX.stone, vertexColors: true, roughness: 0.9 }));
land.position.set(0, 0, -150); sc.add(land);
// chart water: flat, faint grid
const gc = document.createElement('canvas'); gc.width = gc.height = 512; const g = gc.getContext('2d'); g.fillStyle = '#0f2a2e'; g.fillRect(0, 0, 512, 512); g.strokeStyle = 'rgba(140,190,190,0.16)'; g.lineWidth = 2; for (let i = 0; i <= 512; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); }
const gt = new THREE.CanvasTexture(gc); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(26, 52); gt.anisotropy = 8;
const water = new THREE.Mesh(new THREE.PlaneGeometry(420, 820), new THREE.MeshStandardMaterial({ map: gt, roughness: 0.35, metalness: 0.2 })); water.rotation.x = -Math.PI / 2; water.position.set(0, 0, -150); sc.add(water);
const GR = V(0, 2.2, 0), MA = V(coastX(-300) - 2, hfn(coastX(-300) - 2, -300) + 1.2, -300);
const grL = makeFarLight('#ffbf6e', 16), maL = makeFarLight('#ffc98a', 16); grL.position.copy(GR); maL.position.copy(MA); sc.add(grL, maL);
const boatL = makeFarLight('#fff0d8', 4); sc.add(boatL); boatL.userData.set(0);
const path = new THREE.CatmullRomCurve3([V(2, 0.6, 3), V(14, 0.6, -60), V(16, 0.6, -150), V(12, 0.6, -220), V(16, 0.6, -268), V(MA.x + 6, 0.6, -296)]);
const dots = new THREE.Points(new THREE.BufferGeometry().setFromPoints(path.getSpacedPoints(160)), new THREE.PointsMaterial({ color: '#ffcf8a', size: 0.45, transparent: true, opacity: 0, fog: false }));
sc.add(dots);
const hud = makeHUD(st), cam = st.camera, P = V;
const scr = p => { cam.updateMatrixWorld(); const v = p.clone().project(cam); return [v.x * 0.5 + 0.5, 0.5 - v.y * 0.5, v.z < 1]; };
const num = (text, p, a, dy = -0.05) => { const [x, y, vis] = scr(p); return { text, a: vis ? a : 0, x, y: y + dy, size: 54, spacing: 6 }; };

mount({ update(t) {
  const pulse = (ph) => 0.75 + 0.25 * Math.sin(t * 2.2 + ph); let cards = [];
  grL.userData.set(pulse(0)); maL.userData.set(0); dots.material.opacity = 0; boatL.userData.set(0);
  if (sub === 'north') { // 179.2-191.6 six hundred miles north, a radio station on a coast
    maL.userData.set(clamp01((t - 183.5) / 1.5) * pulse(1));
    const k = ease2(clamp01((t - 179) / 12.5)); cam.position.set(lerp(30, 22, k), lerp(26, 34, k), lerp(30, -255, k)); cam.lookAt(lerp(-2, MA.x, k), 0, lerp(-30, -300, k)); cam.fov = 46; cam.updateProjectionMatrix();
  } else if (sub === 'two') { // 222.8-228.5 two lights keeping the oldest promises
    maL.userData.set(pulse(1)); camMove(cam, t, 222.5, 228.8, P(120, 210, -60), P(128, 225, -110), P(-5, 0, -140), P(-5, 0, -160), 50);
  } else if (sub === 'counts') { // 368.3-379.3 two counts running side by side across dark water
    maL.userData.set(pulse(1)); const bp = path.getPointAt(0.36 + (t - 368) * 0.002); boatL.position.copy(bp); boatL.userData.set(0.9); dots.material.opacity = 0.5;
    const join = ease2(clamp01((t - 376) / 2.5)); grL.userData.set(pulse(0) * (1 - 0.6 * join));
    camMove(cam, t, 368.0, 379.6, P(70, 140, -60), P(85, 175, -110), P(5, 0, -150), P(0, 0, -175), 48);
    cards.push(num('215', bp, clamp01((t - 368.8) / 0.8)), num(t < 372.6 ? '211' : '212', MA, clamp01((t - 369.4) / 0.8)));
  } else if (sub === 'chart') { // 484.2-496.8 she knows every cove, every boat, every fuel drum on her coast
    maL.userData.set(pulse(1)); const bp = path.getPointAt(0.86); boatL.position.copy(bp); boatL.userData.set(0.8); dots.material.opacity = 0.45;
    camMove(cam, t, 483.9, 497.1, P(40, 30, -230), P(28, 22, -262), P(-6, 0, -270), P(MA.x, 0, -296), 46);
  }
  hud.set(cards); st.render(t);
} });
