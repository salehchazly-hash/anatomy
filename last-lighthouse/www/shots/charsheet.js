import { THREE, makeStage, mount, makeFigure, pose, makeLantern, buildTextures, TEX, PAL, makeSky } from '../world.js';
const st = makeStage({ fogDensity: 0.0, exposure: 1.1, bloom: 0.4 });
buildTextures();
const sc = st.scene; sc.fog.density = 0;
const sky = makeSky({ cloud: 0.0, top: new THREE.Color('#0e2a2e'), hor: new THREE.Color('#2f5254') }); sc.add(sky);
const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 64), new THREE.MeshStandardMaterial({ map: TEX.stone, color: '#6b7a7e', roughness: 0.75 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; sc.add(floor);
TEX.stone.repeat.set(8, 8);
st.key.position.set(-6, 10, 8); st.key.intensity = 1.6; st.key.target.position.set(0, 0, 0); const s2 = st.key.shadow.camera; s2.left = -8; s2.right = 8; s2.top = 8; s2.bottom = -8;
st.fill.position.set(6, 4, 10); st.fill.intensity = 0.7;

const holdLamp = (f, lamp) => { // both hands in front holding a lamp
  pose(f, { armL: { sx: -0.75, sz: -0.38, ex: -0.95, hz: 0.3 }, armR: { sx: -0.75, sz: -0.38, ex: -0.95, hz: -0.3 }, headPitch: 0.12, eye: { open: 1 } });
  f.root.updateMatrixWorld(true);
  const a = new THREE.Vector3(), b = new THREE.Vector3(); f.limbs.L.grip.getWorldPosition(a); f.limbs.R.grip.getWorldPosition(b);
  lamp.position.copy(f.root.worldToLocal(a.add(b).multiplyScalar(0.5))); lamp.position.y += 0.02; f.root.add(lamp);
};
const cast = [];
function add(kind, x, ry, setup) { const f = makeFigure(kind); f.root.position.set(x, 0, 0); f.root.rotation.y = ry; sc.add(f.root); setup && setup(f); cast.push(f); return f; }
// keeper: front, 3/4, side
const keeperPose = f => { pose(f, { armR: { sx: -0.35, sz: 0.1, ex: -0.55 }, armL: { sx: 0.05, sz: 0.14, ex: -0.15 } }); const l = makeLantern(1.1); f.limbs.R.grip.add(l); l.position.y = 0.0; };
add('keeper', -4.3, 0, keeperPose);
add('keeper', -2.8, -0.7, keeperPose);
add('keeper', -1.3, -Math.PI / 2, keeperPose);
// mara front + side, small lamp held with both hands
add('mara', 0.3, 0, f => holdLamp(f, makeLantern(0.75, true)));
add('mara', 1.4, -Math.PI / 2, f => holdLamp(f, makeLantern(0.75, true)));
// wife, memory light: warm soft
const wife = add('wife', 3.4, -1.15, f => pose(f, { armL: { sx: -0.1, sz: 0.1, ex: -0.35 }, armR: { sx: -0.1, sz: 0.1, ex: -0.35 }, headRoll: 0.05 }));
const warm = new THREE.SpotLight('#ffb15e', 40, 12, 0.5, 0.8, 1.2); warm.position.set(4.5, 5, 4); warm.target = wife.root; sc.add(warm);
wife.mat.userData.rim.value.set('#ffc27a');
const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: (await import('../world.js')).radialTex(), color: '#ff9f45', transparent: true, opacity: 0.35, depthWrite: false })); halo.scale.set(3.2, 3.2, 1); halo.position.set(3.4, 1.0, -1.2); sc.add(halo);
// height lines
const lineM = new THREE.LineBasicMaterial({ color: '#6fbfb8', transparent: true, opacity: 0.35 });
for (const y of [1.8, 0.99, 1.656]) { const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-5, y, -0.4), new THREE.Vector3(4.3, y, -0.4)]); sc.add(new THREE.Line(g, lineM)); }

document.getElementById('ov').innerHTML = `
<div style="position:absolute;left:60px;top:42px;color:#ffcf8a;font-size:34px;letter-spacing:4px">THE LAST LIGHTHOUSE — CHARACTER SHEET</div>
<div style="position:absolute;left:60px;top:90px;color:#9fd3cc;font-size:19px;letter-spacing:1px">One rig system · charcoal-black body · teal rim · two white oval eyes only · no mouth, no pupils, no brows, no clothing</div>
${[['THE KEEPER — front', 150], ['3/4', 520], ['side · brass storm lantern', 700], ['MARA — 55%', 1000], ['side · lamp in both hands', 1180], ['THE WIFE — memory only', 1500]].map(([t, x]) => `<div style="position:absolute;left:${x}px;top:1000px;color:#cfe7e3;font-size:20px;white-space:nowrap">${t}</div>`).join('')}
<div style="position:absolute;right:60px;top:42px;color:#6fbfb8;font-size:17px;text-align:right">height lines: Keeper 100% · Wife 92% · Mara 55%</div>`;

const cam = st.camera; cam.fov = 22; cam.updateProjectionMatrix();
mount({ update(t) { cam.position.set(-0.35, 1.15, 13.5); cam.lookAt(-0.35, 1.0, 0); st.render(t); } });
