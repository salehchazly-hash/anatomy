// Interior sets. Cottage kitchen: floor centre at origin, north wall (window) at z=-2, radio shelf on east wall (x=+3).
import { THREE, TEX, buildTextures, rng, makeSteam, radialTex } from './world.js';

const GLSL_H = 'float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}';
// window glass: sky gradient seen through rain, droplets sliding down
export function windowMat(o = {}) {
  return new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, top: { value: new THREE.Color(o.top || '#7fa3a5') }, bot: { value: new THREE.Color(o.bot || '#3d5e61') }, gain: { value: o.gain ?? 1.4 }, rain: { value: o.rain ?? 1 } }, fog: false,
    vertexShader: 'varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: GLSL_H + `uniform float time, gain, rain; uniform vec3 top, bot; varying vec2 vUv;
      void main(){ vec3 c=mix(bot, top, smoothstep(0.1,0.9,vUv.y)); float sea=smoothstep(0.42,0.40,vUv.y); c=mix(c, bot*0.55, sea);
        float d=0.; for(int k=0;k<3;k++){ vec2 g=vec2(vUv.x*(14.+float(k)*6.), vUv.y*3.); float col=floor(g.x); float sp=0.25+h1(vec2(col,float(k)))*0.6; float y=fract(vUv.y*2.+time*sp*rain+h1(vec2(col,9.))); vec2 q=vec2(fract(g.x)-0.5, (y-0.5)*3.); d+=smoothstep(0.18,0.0,length(q))*step(0.5,h1(vec2(col,float(k)+3.))); }
        float st=0.; for(int j=0;j<40;j++){ vec2 pp=vec2(h1(vec2(float(j),1.)), h1(vec2(float(j),2.))); st+=smoothstep(0.012,0.0,length((vUv-pp)*vec2(1.6,1.)))*0.7; }
        c=c*(1.0-0.3*(d+st)*rain)+vec3(0.9,1.0,1.0)*0.05*d*rain;
        gl_FragColor=vec4(c*gain,1.0); }` });
}

function box(w, h, d, mat, x, y, z, cast = true) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; return m; }

export function makeMug(color) {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.05 });
  const prof = [[0.0, 0], [0.04, 0], [0.043, 0.004], [0.046, 0.1], [0.04, 0.1], [0.038, 0.012], [0.0, 0.012]].map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), m); body.castShadow = true; g.add(body);
  const h = new THREE.Mesh(new THREE.TorusGeometry(0.027, 0.007, 8, 16, Math.PI * 1.2), m); h.position.set(0.05, 0.055, 0); h.rotation.z = -Math.PI * 0.6; g.add(h);
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.039, 24), new THREE.MeshStandardMaterial({ color: '#1b0f08', roughness: 0.15 })); coffee.rotation.x = -Math.PI / 2; coffee.position.y = 0.085; g.add(coffee);
  const steam = makeSteam({ size: 0.13, count: 16, rise: 0.3 }); steam.position.y = 0.1; g.add(steam); g.userData.steam = steam; return g;
}

export function makeRadio(w, h, d, paint) {
  const g = new THREE.Group();
  const cab = new THREE.MeshStandardMaterial({ map: paint === 'wood' ? TEX.wood : TEX.radio, color: paint === 'wood' ? '#7a5a3c' : '#9aa38f', roughness: 0.55, metalness: paint === 'wood' ? 0 : 0.35 });
  g.add(box(w, h, d, cab, 0, h / 2, 0));
  const dialM = new THREE.MeshStandardMaterial({ color: '#2a2016', emissive: '#ffb14f', emissiveIntensity: 1.8 });
  const dial = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, h * 0.22, 0.01), dialM); dial.position.set(-w * 0.12, h * 0.68, d / 2 + 0.003); g.add(dial);
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.004, h * 0.2, 0.012), new THREE.MeshBasicMaterial({ color: '#c0301c' })); needle.position.set(-w * 0.2, h * 0.68, d / 2 + 0.008); g.add(needle);
  const grille = new THREE.Mesh(new THREE.CircleGeometry(Math.min(w, h) * 0.24, 24), new THREE.MeshStandardMaterial({ color: '#16130f', roughness: 0.9 })); grille.position.set(w * 0.22, h * 0.32, d / 2 + 0.003); g.add(grille);
  for (let i = 0; i < 2; i++) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 14), new THREE.MeshStandardMaterial({ color: '#d8cfb8', roughness: 0.4 })); k.rotation.x = Math.PI / 2; k.position.set(-w * 0.32 + i * w * 0.22, h * 0.25, d / 2 + 0.01); g.add(k); }
  g.userData = { dialM, needle, w }; return g;
}

export function buildCottage(scene) {
  buildTextures();
  const set = new THREE.Group(); scene.add(set);
  const W = 6, D = 4, H = 2.7;
  const wallM = new THREE.MeshStandardMaterial({ map: TEX.stone.clone(), color: '#b8bdb6', roughness: 0.9 }); wallM.map.repeat.set(3, 2); wallM.map.needsUpdate = true;
  const walls = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), [wallM, wallM, new THREE.MeshStandardMaterial({ color: '#2b2622', roughness: 0.9 }), new THREE.MeshStandardMaterial({ map: TEX.wood, color: '#6c5b49', roughness: 0.6 }), wallM, wallM]);
  walls.position.y = H / 2; walls.receiveShadow = true; set.add(walls);
  const floorTex = TEX.wood.clone(); floorTex.repeat.set(4, 3); floorTex.needsUpdate = true;
  walls.material[3] = new THREE.MeshStandardMaterial({ map: floorTex, color: '#7d6a55', roughness: 0.55 });
  walls.material = walls.material.map(m => { m = m.clone(); m.side = THREE.BackSide; return m; });
  const beamM = new THREE.MeshStandardMaterial({ map: TEX.wood, color: '#3d3128', roughness: 0.7 });
  for (let x = -2.4; x <= 2.4; x += 1.2) set.add(box(0.14, 0.16, D, beamM, x, H - 0.08, 0, false));
  // north window
  const winMat = windowMat(); const win = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.1), winMat); win.position.set(0.2, 1.5, -D / 2 + 0.03); set.add(win);
  const frameM = new THREE.MeshStandardMaterial({ map: TEX.wood, color: '#5b5048', roughness: 0.6 });
  set.add(box(1.45, 0.08, 0.12, frameM, 0.2, 2.07, -D / 2 + 0.06)); set.add(box(1.5, 0.08, 0.25, frameM, 0.2, 0.93, -D / 2 + 0.1));
  for (const x of [-0.48, 0.2, 0.88]) set.add(box(0.06, 1.1, 0.1, frameM, x, 1.5, -D / 2 + 0.06));
  set.add(box(1.3, 0.05, 0.08, frameM, 0.2, 1.5, -D / 2 + 0.06));
  // table + chairs
  const tableM = new THREE.MeshStandardMaterial({ map: TEX.wood, color: '#8a7058', roughness: 0.8 });
  set.add(box(1.3, 0.05, 0.85, tableM, 0, 0.74, 0));
  for (const [x, z] of [[-0.58, -0.36], [0.58, -0.36], [-0.58, 0.36], [0.58, 0.36]]) set.add(box(0.06, 0.72, 0.06, tableM, x, 0.36, z));
  const chairs = [];
  for (const [x, z, ry] of [[-0.35, 0.72, Math.PI], [0.35, -0.72, 0]]) { const c = new THREE.Group(); c.add(box(0.44, 0.04, 0.42, tableM, 0, 0.36, 0)); c.add(box(0.44, 0.5, 0.04, tableM, 0, 0.62, -0.2)); for (const [a, b] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]]) c.add(box(0.04, 0.36, 0.04, tableM, a, 0.18, b)); c.position.set(x, 0, z); c.rotation.y = ry; set.add(c); chairs.push(c); }
  // stove (west wall)
  const iron = new THREE.MeshStandardMaterial({ color: '#1c1d1e', roughness: 0.45, metalness: 0.7 });
  const stove = new THREE.Group(); stove.position.set(-2.45, 0, -1.2); set.add(stove);
  stove.add(box(0.7, 0.75, 0.6, iron, 0, 0.375, 0)); stove.add(box(0.78, 0.05, 0.68, iron, 0, 0.77, 0));
  const fireM = new THREE.MeshStandardMaterial({ color: '#2a0f05', emissive: '#ff7a1e', emissiveIntensity: 2.2 }); const fire = box(0.3, 0.2, 0.02, fireM, 0.36, 0.3, 0, false); fire.rotation.y = Math.PI / 2; stove.add(fire);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2, 16), iron); pipe.position.set(-0.15, 1.75, -0.1); stove.add(pipe);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.2, 20), new THREE.MeshStandardMaterial({ color: '#4c5a5c', roughness: 0.35, metalness: 0.7 })); pot.position.set(0.1, 0.9, 0.1); stove.add(pot);
  const potSteam = makeSteam({ rise: 0.45, size: 0.16, count: 16 }); potSteam.position.set(0.1, 1.0, 0.1); stove.add(potSteam);
  const fireLight = new THREE.PointLight('#ff8a35', 6, 6, 1.6); fireLight.position.set(-2.0, 0.5, -1.2); set.add(fireLight);
  // radio shelf (east wall) + wall clock
  const shelf = box(0.34, 0.04, 2.0, tableM, W / 2 - 0.17, 1.35, 0.3); set.add(shelf);
  const radios = [[0.42, 0.28, 0.22, 'green'], [0.34, 0.24, 0.2, 'wood'], [0.5, 0.3, 0.24, 'green'], [0.3, 0.22, 0.18, 'wood']].map(([w, h, d, p], i) => { const r = makeRadio(w, h, d, p); r.position.set(W / 2 - 0.17, 1.37, -0.45 + i * 0.5); r.rotation.y = -Math.PI / 2; set.add(r); return r; });
  const radioLight = new THREE.PointLight('#ffae55', 2.5, 2.5, 1.6); radioLight.position.set(W / 2 - 0.6, 1.6, 0.3); set.add(radioLight);
  const clock = new THREE.Group(); clock.position.set(W / 2 - 0.02, 2.0, 0.3); clock.rotation.y = -Math.PI / 2; set.add(clock);
  clock.add(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 40).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ map: TEX.wood, color: '#4a3a2c' })));
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.145, 40), new THREE.MeshStandardMaterial({ color: '#e6e0cf', roughness: 0.6 })); face.position.z = 0.021; clock.add(face);
  const inkM = new THREE.MeshBasicMaterial({ color: '#1d1a16' });
  for (let i = 0; i < 12; i++) { const tk = new THREE.Mesh(new THREE.BoxGeometry(0.008, i % 3 ? 0.018 : 0.03, 0.002), inkM); const a = i / 12 * Math.PI * 2; tk.position.set(Math.sin(a) * 0.125, Math.cos(a) * 0.125, 0.023); tk.rotation.z = -a; clock.add(tk); }
  const hand = (len, wd) => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(wd, len, 0.003), inkM); m.position.y = len / 2; g.add(m); g.position.z = 0.025; clock.add(g); return g; };
  const hourH = hand(0.075, 0.012), minH = hand(0.11, 0.008), secH = hand(0.12, 0.003); secH.children[0].material = new THREE.MeshBasicMaterial({ color: '#9b2a1a' });
  const setClock = (minutes) => { minH.rotation.z = -minutes / 60 * Math.PI * 2; hourH.rotation.z = -minutes / 720 * Math.PI * 2; secH.rotation.z = -Math.floor(minutes * 60) / 60 * Math.PI * 2; };
  // door (south-east), coat-free hook rail, a lantern on a peg (unlit by day)
  set.add(box(0.9, 2.0, 0.06, frameM, 1.8, 1.0, D / 2 - 0.03));
  // lights: cool window key with shadows, soft fill
  const hemi = new THREE.HemisphereLight('#6f9396', '#2a221c', 0.55); set.add(hemi);
  const sun = new THREE.DirectionalLight('#a8cbd0', 1.6); sun.position.set(0.6, 3.2, -6); sun.target.position.set(0, 0.6, 0.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 14 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; set.add(sun); set.add(sun.target);
  const winFill = new THREE.SpotLight('#9cc3c6', 6, 7, 0.7, 0.9, 1.5); winFill.position.set(0.2, 1.6, -1.8); winFill.target.position.set(0.2, 0.6, 1); set.add(winFill); set.add(winFill.target);
  return { set, winMat, radios, radioLight, fire, fireM, fireLight, potSteam, chairs, setClock, hemi, sun, winFill, W, D, H, tableY: 0.765 };
}

// lighthouse tower interior: spiral stone stair round a central column. Step k at angle k*STEP_A, height k*RISE.
export const STAIR = { R: 2.7, col: 0.32, n: 64, A: Math.PI * 2 / 16, rise: 0.2 };
export function buildStair(scene) {
  buildTextures();
  const set = new THREE.Group(); scene.add(set); const S = STAIR;
  const wallTex = TEX.tower.clone(); wallTex.repeat.set(4, 3); wallTex.needsUpdate = true;
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(S.R, S.R, S.n * S.rise + 4, 48, 1, true), new THREE.MeshStandardMaterial({ map: wallTex, color: '#cfd5d2', roughness: 0.85, side: THREE.BackSide })); wall.position.y = (S.n * S.rise) / 2; wall.receiveShadow = true; set.add(wall);
  const stoneM = new THREE.MeshStandardMaterial({ map: TEX.stone, color: '#8d9493', roughness: 0.7 });
  const col = new THREE.Mesh(new THREE.CylinderGeometry(S.col, S.col, S.n * S.rise + 4, 24), stoneM); col.position.y = (S.n * S.rise) / 2; col.castShadow = col.receiveShadow = true; set.add(col);
  const shape = new THREE.Shape(); const a0 = -S.A * 0.55, a1 = S.A * 0.55; shape.moveTo(Math.cos(a0) * S.col, Math.sin(a0) * S.col); shape.lineTo(Math.cos(a0) * S.R, Math.sin(a0) * S.R); shape.absarc(0, 0, S.R, a0, a1, false); shape.lineTo(Math.cos(a1) * S.col, Math.sin(a1) * S.col);
  const stepG = new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false, curveSegments: 6 }); stepG.rotateX(-Math.PI / 2);
  for (let k = 0; k < S.n; k++) { const s = new THREE.Mesh(stepG, stoneM); s.position.y = k * S.rise; s.rotation.y = -k * S.A; s.castShadow = s.receiveShadow = true; set.add(s); }
  // iron handrail on the wall side
  const pts = []; for (let k = 0; k <= S.n; k += 0.5) { const a = -k * S.A; pts.push(new THREE.Vector3(Math.cos(a) * (S.R - 0.12), k * S.rise + 0.95, -Math.sin(a) * (S.R - 0.12))); }
  set.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.022, 6), new THREE.MeshStandardMaterial({ color: '#1e2122', roughness: 0.4, metalness: 0.8 })));
  // slit windows with cold daylight
  const slitM = new THREE.MeshBasicMaterial({ color: '#cfe6e6' });
  for (let i = 0; i < 4; i++) { const a = i * 2.3 + 0.6, y = 1.8 + i * 3.1; const sl = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.9), slitM); sl.position.set(Math.cos(a) * (S.R - 0.02), y, -Math.sin(a) * (S.R - 0.02)); sl.lookAt(0, y, 0); set.add(sl);
    const l = new THREE.PointLight('#a9d0d3', 4, 7, 1.4); l.position.set(Math.cos(a) * (S.R - 0.4), y, -Math.sin(a) * (S.R - 0.4)); set.add(l); }
  set.add(new THREE.HemisphereLight('#7b9fa2', '#24201c', 0.6));
  return { set, stepPos: (k, r = 1.5) => { const a = -k * S.A; return new THREE.Vector3(Math.cos(a) * r, k * S.rise + 0.12, -Math.sin(a) * r); }, stepAngle: k => -k * S.A };
}
