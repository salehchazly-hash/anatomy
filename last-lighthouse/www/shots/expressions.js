import { THREE, makeStage, mount, makeFigure, pose, makeSky } from '../world.js';
const st = makeStage({ exposure: 1.1, bloom: 0.3 }); const sc = st.scene; sc.fog.density = 0;
sc.add(makeSky({ cloud: 0, top: new THREE.Color('#0e2a2e'), hor: new THREE.Color('#2f5254') }));
st.key.position.set(-3, 5, 6); st.fill.position.set(4, 2, 8);
const states = [
  ['neutral', { open: 1 }, 0, 0],
  ['shock — wide', { open: 1.18 }, 0, -0.05],
  ['grief / exhaustion — half-lowered', { open: 0.92, lid: 0.3, slope: -1.1 }, 0.22, 0.1],
  ['determination — narrowed, tilted in', { open: 0.85, lid: 0.25, slope: 0.7 }, -0.06, 0],
  ['wonder — soft and round', { open: 0.85, ew: 1.25 }, -0.12, -0.06],
];
const figs = states.map(([n, e, pitch, roll], i) => { const f = makeFigure('keeper'); f.root.position.set((i - 2) * 1.05, 0, 0); sc.add(f.root); pose(f, { headPitch: pitch, headRoll: roll, eye: e }); if (e.ew) f.eyeU.ew.value *= e.ew; return f; });
const m = makeFigure('mara'); m.root.position.set(2.95, 0, 0); sc.add(m.root); pose(m, { eye: { open: 1 }, headRoll: 0.08 });
document.getElementById('ov').innerHTML = `<div style="position:absolute;left:60px;top:42px;color:#ffcf8a;font-size:30px;letter-spacing:4px">EYE-ONLY ACTING — all emotion from eye shape, head angle and posture</div>` +
  states.map(([n], i) => `<div style="position:absolute;left:${[155,495,815,1160,1500][i]-140}px;top:180px;width:280px;text-align:center;color:#cfe7e3;font-size:19px">${n}</div>`).join('') +
  `<div style="position:absolute;left:1665px;top:180px;width:200px;text-align:center;color:#cfe7e3;font-size:19px">Mara — larger head, larger rounder eyes</div>`;
const cam = st.camera; cam.fov = 20; cam.updateProjectionMatrix();
mount({ update(t) { cam.position.set(0.42, 1.45, 9.6); cam.lookAt(0.42, 1.2, 0); st.render(t); } });
