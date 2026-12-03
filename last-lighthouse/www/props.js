// Props, on-screen cards and signal timing shared by scenes 2-12.
import { THREE, TEX, rng, radialTex, heightMesh, fbm, vnoise, clamp01, ease, ease2, PAL, W, H } from './world.js';
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export function camMove(cam, t, t0, t1, a, b, la, lb, fov = 38) { const k = ease2(clamp01((t - t0) / (t1 - t0))); cam.position.lerpVectors(a, b, k); cam.lookAt(new THREE.Vector3().lerpVectors(la, lb, k)); cam.fov = fov; cam.updateProjectionMatrix(); }

// ---------- fonts ----------
export async function loadFonts() {
  const f = [['Keeper', '/node_modules/@fontsource/caveat/files/caveat-latin-400-normal.woff2'], ['Child', '/node_modules/@fontsource/patrick-hand/files/patrick-hand-latin-400-normal.woff2']];
  for (const [n, u] of f) { const ff = new FontFace(n, `url(${u})`); await ff.load(); document.fonts.add(ff); }
}

// ---------- on-screen text (day cards, counts, S.O.S.) drawn over the graded frame ----------
export function makeHUD(st) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, toneMapped: false })));
  let items = [], key = '';
  const R = rng(77), specks = Array.from({ length: 260 }, () => [R(), R(), R()]);
  const draw = () => {
    g.clearRect(0, 0, W, H);
    for (const it of items) {
      g.save(); g.globalAlpha = it.a; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `${it.size || 64}px Georgia, 'DejaVu Serif', serif`; if (g.letterSpacing !== undefined) g.letterSpacing = `${it.spacing ?? 14}px`;
      g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 18; g.fillStyle = it.color || '#ffc46b';
      g.fillText(it.text, it.x * W, it.y * H); g.restore();
      // weathered edges: knock tiny flecks out of the letters
      g.save(); g.globalCompositeOperation = 'destination-out'; const wdt = (it.size || 64) * it.text.length * 0.75;
      for (const [a, b, r] of specks) { g.globalAlpha = 0.5 + r * 0.5; g.beginPath(); g.arc(it.x * W + (a - 0.5) * wdt, it.y * H + (b - 0.5) * (it.size || 64), 0.6 + r * 1.8, 0, 7); g.fill(); }
      g.restore();
    }
    tex.needsUpdate = true;
  };
  const hud = {
    // fade an item in and out across [t0,t1]
    set(list) { items = list.filter(i => i.a > 0.002); const k = JSON.stringify(items.map(i => [i.text, i.a.toFixed(3), i.x, i.y])); if (k !== key) { key = k; draw(); } },
    render() { if (!items.length) return; const r = st.renderer; r.autoClear = false; r.render(scene, cam); r.autoClear = true; },
  };
  const base = st.render; st.render = (t) => { base(t); hud.render(); };
  return hud;
}
export const cardA = (t, t0, t1, f = 0.6) => clamp01(Math.min((t - t0) / f, (t1 - t) / f));
export const dayCard = (text, t, t0, t1) => ({ text, a: cardA(t, t0, t1), x: 0.5, y: 0.84, size: 66, spacing: 18 });

// ---------- "three long, three short, three long" ----------
const PAT = [0.62, 0.62, 0.62, 0.2, 0.2, 0.2, 0.62, 0.62, 0.62], GAP = 0.28, WORD = 0.55;
export const SOS_LEN = PAT.reduce((s, d) => s + d + GAP, 0) + WORD * 2;
export function sos(t, t0, repeat = 1, k = 0.42) { // 1 while the lamp is uncovered; k scales the pattern's tempo
  let x = (t - t0) / k; if (x < 0) return 0; const total = SOS_LEN + 1.6; if (x > total * repeat) return 0; x %= total;
  for (let i = 0; i < 9; i++) { if (i === 3 || i === 6) { if (x < WORD) return 0; x -= WORD; } const d = PAT[i]; if (x < d) return Math.min(1, x / 0.05, (d - x) / 0.05); x -= d; if (x < GAP) return 0; x -= GAP; }
  return 0;
}

// ---------- shortwave radio (military-green sealed case) with live scope ----------
export function makeShortwave() {
  const g = new THREE.Group();
  const caseM = new THREE.MeshStandardMaterial({ map: TEX.radio, color: '#7f8f62', roughness: 0.6, metalness: 0.25 });
  const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
  box(0.46, 0.24, 0.3, caseM, 0, 0.12, 0);
  const lid = new THREE.Group(); lid.position.set(0, 0.24, -0.15); g.add(lid); const lb = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.03, 0.3), caseM); lb.position.set(0, 0, 0.15); lid.add(lb); lid.rotation.x = -1.9;
  const panel = new THREE.MeshStandardMaterial({ color: '#2a2d24', roughness: 0.7 }); box(0.42, 0.2, 0.01, panel, 0, 0.12, 0.151);
  for (const x of [-0.17, 0.17]) { const cl = box(0.04, 0.03, 0.02, new THREE.MeshStandardMaterial({ color: '#555', metalness: 0.8, roughness: 0.4 }), x, 0.235, 0.15); }
  const sc = document.createElement('canvas'); sc.width = 256; sc.height = 96; const sg = sc.getContext('2d');
  const scopeTex = new THREE.CanvasTexture(sc); scopeTex.colorSpace = THREE.SRGBColorSpace;
  const scopeM = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffffff', emissiveMap: scopeTex, emissiveIntensity: 1.6 });
  const scope = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.075), scopeM); scope.position.set(-0.07, 0.15, 0.157); g.add(scope);
  for (let i = 0; i < 3; i++) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.02, 14), new THREE.MeshStandardMaterial({ color: '#c9c2ad', roughness: 0.4 })); k.rotation.x = Math.PI / 2; k.position.set(0.08 + i * 0.05, 0.08, 0.16); g.add(k); }
  const lamp = new THREE.PointLight('#ffb35a', 0.8, 1.6, 1.5); lamp.position.set(0, 0.16, 0.3); g.add(lamp);
  const R = rng(3);
  // mode: 'off' | 'static' | 'count' ; beat: seconds per counted number ; a: brightness 0..1
  g.userData.scope = (t, mode = 'static', beat = 1, a = 1) => {
    sg.fillStyle = '#0b0a06'; sg.fillRect(0, 0, 256, 96); scopeM.emissiveIntensity = 1.6 * a; lamp.intensity = 0.8 * a;
    if (mode === 'off' || a <= 0) { scopeTex.needsUpdate = true; return; }
    sg.strokeStyle = 'rgba(255,190,100,0.25)'; sg.lineWidth = 1; for (let x = 0; x < 256; x += 32) { sg.beginPath(); sg.moveTo(x, 0); sg.lineTo(x, 96); sg.stroke(); }
    sg.strokeStyle = '#ffc27a'; sg.lineWidth = 2.2; sg.shadowColor = '#ffae55'; sg.shadowBlur = 6; sg.beginPath();
    const ph = (t / beat) % 1, pulse = mode === 'count' ? Math.exp(-ph * 5) * (ph < 0.45 ? 1 : 0.2) : 0;
    for (let x = 0; x <= 256; x += 2) {
      const nz = (Math.sin(x * 1.7 + t * 61) * Math.sin(x * 0.31 - t * 17) + (vnoise(x * 0.3, t * 30) - 0.5)) * 9;
      const env = Math.exp(-Math.pow((x - 128) / 70, 2));
      const v = nz * (mode === 'count' ? 0.35 : 1) + Math.sin(x * 0.42 + t * 40) * 30 * pulse * env;
      x ? sg.lineTo(x, 48 + v) : sg.moveTo(x, 48 + v);
    }
    sg.stroke(); sg.shadowBlur = 0; scopeTex.needsUpdate = true;
  };
  g.userData.scope(0, 'off'); g.userData.lid = lid;
  return g;
}

export function makeMic() {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: '#2b2e2a', roughness: 0.55, metalness: 0.3 });
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.1, 0.035), m); b.castShadow = true; g.add(b);
  const gr = new THREE.Mesh(new THREE.CircleGeometry(0.022, 16), new THREE.MeshStandardMaterial({ color: '#555', roughness: 0.8 })); gr.position.set(0, 0.015, 0.018); g.add(gr);
  const key = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.035, 0.01), new THREE.MeshStandardMaterial({ color: '#9a8f78' })); key.position.set(0.037, 0, 0); g.add(key);
  return g;
}
export function cord(a, b, sag = 0.15) { // simple hanging cable between two world points
  const mid = a.clone().lerp(b, 0.5); mid.y -= sag;
  return new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 24, 0.006, 5), new THREE.MeshStandardMaterial({ color: '#1a1a1a', roughness: 0.6 }));
}

// ---------- logbook: open book with handwriting revealed over time ----------
export function makeLogbook(o = {}) {
  const g = new THREE.Group(); const PW = 0.42, PD = 0.3;
  const cover = new THREE.Mesh(new THREE.BoxGeometry(PW + 0.03, 0.02, PD + 0.02), new THREE.MeshStandardMaterial({ color: o.cover || '#3a2a1e', roughness: 0.7 })); cover.position.y = 0.01; cover.castShadow = true; g.add(cover);
  const c = document.createElement('canvas'); c.width = 1400; c.height = 1000; const cg = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const pages = new THREE.Mesh(new THREE.BoxGeometry(PW, 0.012, PD), [0, 0, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }), 0, 0, 0].map(m => m || new THREE.MeshStandardMaterial({ color: '#d9ccb0' })));
  pages.position.y = 0.026; pages.receiveShadow = true; g.add(pages);
  const R = rng(o.seed || 5);
  const paper = () => {
    cg.fillStyle = o.paper || '#e3d6b8'; cg.fillRect(0, 0, 1400, 1000);
    for (let i = 0; i < 400; i++) { cg.fillStyle = `rgba(120,90,50,${R() * 0.05})`; cg.beginPath(); cg.arc(R() * 1400, R() * 1000, R() * 30, 0, 7); cg.fill(); }
    const gr = cg.createLinearGradient(640, 0, 760, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(60,40,20,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); cg.fillStyle = gr; cg.fillRect(640, 0, 120, 1000);
    cg.strokeStyle = 'rgba(70,90,130,0.25)'; cg.lineWidth = 2; for (let y = 120; y < 980; y += 62) { cg.beginPath(); cg.moveTo(40, y); cg.lineTo(660, y); cg.moveTo(740, y); cg.lineTo(1360, y); cg.stroke(); }
  };
  const scribble = (x, y, w) => { cg.strokeStyle = 'rgba(30,30,45,0.75)'; cg.lineWidth = 2.2; cg.beginPath(); cg.moveTo(x, y); for (let k = 0; k < w; k += 9) cg.lineTo(x + k, y - 6 + Math.sin(k * 0.35 + R() * 2) * 7 * R()); cg.stroke(); };
  // blocks: [{font:'Keeper'|'Child', lines:[...], x, y, size, color, shake, from, to}] — characters revealed between from..to (seconds)
  let blocks = [], fillerOn = o.filler ?? true, key = '';
  const draw = (t) => {
    paper();
    if (fillerOn) for (let y = 110; y < 980; y += 62) { if (y > 560) break; scribble(60, y, 260 + R() * 320); }
    for (const b of blocks) {
      const total = b.lines.join('').length, shown = Math.floor(total * clamp01((t - b.from) / (b.to - b.from)));
      let n = shown; cg.fillStyle = b.color || '#1f2238'; cg.textBaseline = 'alphabetic';
      b.lines.forEach((ln, i) => { const part = ln.slice(0, Math.max(0, n)); n -= ln.length; if (!part) return; let x = b.x; const y = b.y + i * (b.lh || 62);
        for (const ch of part) { const sz = b.size || 46; cg.font = `${sz}px ${b.font || 'Keeper'}`; cg.save(); const jx = b.shake ? (vnoise(x * 0.3, i) - 0.5) * b.shake : 0, jy = b.shake ? (vnoise(x * 0.17, i + 9) - 0.5) * b.shake : 0; cg.translate(x + jx, y + jy); cg.rotate(b.shake ? (vnoise(x, y) - 0.5) * 0.12 : 0); cg.fillText(ch, 0, 0); cg.restore(); x += cg.measureText(ch).width; } });
    }
    tex.needsUpdate = true;
  };
  g.userData.write = (t, bl, filler = true) => { blocks = bl; fillerOn = filler; const k = bl.map(b => Math.floor(b.lines.join('').length * clamp01((t - b.from) / (b.to - b.from)))).join(',') + filler; if (k !== key) { key = k; draw(t); } };
  g.userData.write(0, []);
  g.userData.size = [PW, PD];
  return g;
}

// ---------- fuel gauge (no lettering: coloured ticks, red low zone) ----------
export function makeGauge() {
  const g = new THREE.Group();
  const c = document.createElement('canvas'); c.width = c.height = 256; const cg = c.getContext('2d');
  cg.fillStyle = '#e4dcc6'; cg.beginPath(); cg.arc(128, 128, 124, 0, 7); cg.fill();
  for (let i = 0; i <= 8; i++) { const a = Math.PI * (0.75 + 1.5 * i / 8); cg.strokeStyle = i < 2 ? '#b8261b' : '#222'; cg.lineWidth = i % 4 === 0 ? 8 : 4; cg.beginPath(); cg.moveTo(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92); cg.lineTo(128 + Math.cos(a) * 116, 128 + Math.sin(a) * 116); cg.stroke(); }
  cg.strokeStyle = '#b8261b'; cg.lineWidth = 10; cg.beginPath(); cg.arc(128, 128, 104, Math.PI * 0.75, Math.PI * 1.12); cg.stroke();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 32).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#3b3f3d', metalness: 0.8, roughness: 0.35 })); g.add(rim);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.068, 32), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 })); face.position.z = 0.016; g.add(face);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.07, 32), new THREE.MeshStandardMaterial({ color: '#cfe', transparent: true, opacity: 0.12, roughness: 0.05 })); glass.position.z = 0.02; g.add(glass);
  const needle = new THREE.Group(); needle.position.z = 0.018; g.add(needle); const nm = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.058, 0.002), new THREE.MeshBasicMaterial({ color: '#1a1a1a' })); nm.position.y = 0.027; needle.add(nm);
  g.userData.set = (level) => { needle.rotation.z = -(Math.PI * (0.75 + 1.5 * level) - Math.PI * 1.5); }; // level 0..1 (0 = empty, left)
  g.userData.set(1); return g;
}

// ---------- gulls, eggs, islets, town lights, far signal lights ----------
export function makeGulls(n, center, rad) {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: '#d9dedb', roughness: 0.7 }); const dm = new THREE.MeshStandardMaterial({ color: '#4a5052' }); const R = rng(17); const birds = [];
  for (let i = 0; i < n; i++) { const b = new THREE.Group(); const body = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), m); body.scale.set(0.7, 0.7, 2.0); b.add(body);
    const wings = []; for (const s of [1, -1]) { const wg = new THREE.Group(); const wm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.012, 0.16), m); wm.position.x = s * 0.28; wg.add(wm); const tip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.013, 0.12), dm); tip.position.x = s * 0.5; wg.add(tip); b.add(wg); wings.push([wg, s]); }
    b.userData = { wings, ph: R() * 6.28, r: rad * (0.6 + R() * 0.6), h: center.y + R() * 6, sp: 0.25 + R() * 0.2 }; birds.push(b); g.add(b); }
  g.userData.tick = (t) => birds.forEach(b => { const u = b.userData, a = t * u.sp + u.ph; b.position.set(center.x + Math.cos(a) * u.r, u.h + Math.sin(t * 0.7 + u.ph) * 1.2, center.z + Math.sin(a) * u.r); b.rotation.set(0, -a, Math.sin(t + u.ph) * 0.25); u.wings.forEach(([w, s]) => w.rotation.z = s * Math.sin(t * 7 + u.ph) * 0.55); });
  return g;
}
export function makeNest() {
  const g = new THREE.Group(); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.06, 8, 20), new THREE.MeshStandardMaterial({ color: '#5b4a35', roughness: 1 })); ring.rotation.x = Math.PI / 2; g.add(ring);
  const em = new THREE.MeshStandardMaterial({ color: '#cfc6a8', roughness: 0.6 }); [[0, 0], [0.07, 0.05], [-0.06, 0.05]].forEach(([x, z]) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 10), em); e.scale.y = 1.3; e.position.set(x, 0.03, z); g.add(e); });
  return g;
}
export function makeIslet(seed, r, h) {
  const g = new THREE.Group(); const R = rng(seed);
  const m = heightMesh(r * 2.6, r * 2.6, 60, 60, (x, z) => { const d = Math.hypot(x, z) / r; return Math.max(-3, h * (1 - d * d) + (fbm(x * 0.06 + seed, z * 0.06, 4) - 0.5) * h * 0.6); }, (x, y, z, ny) => new THREE.Color(0.2, 0.24, 0.26).lerp(new THREE.Color(0.1, 0.15, 0.11), clamp01((ny - 0.7) * 3)), new THREE.MeshStandardMaterial({ map: TEX.stone, vertexColors: true, roughness: 0.85 }));
  g.add(m);
  const pm = new THREE.MeshStandardMaterial({ color: PAL.pine, roughness: 0.9 });
  if (seed >= 0) return g; // dead islands: bare rock
  for (let i = 0; i < Math.round(r * 0.8); i++) { const x = (R() - 0.5) * r, z = (R() - 0.5) * r; const d = Math.hypot(x, z) / r; if (d > 0.6) continue; const y = h * (1 - d * d); const s = 1 + R() * 1.5; const p = new THREE.Mesh(new THREE.ConeGeometry(1.4 * s, 7 * s, 7), pm); p.position.set(x, y + 3 * s, z); g.add(p); }
  return g;
}
// clusters of warm points that die in order: groups [{pos:[x,y,z], n, spread, off}]
export function makeTownLights(groups) {
  const R = rng(41), pos = [], off = [], seed = [];
  for (const gp of groups) for (let i = 0; i < gp.n; i++) { const [x, y, z] = gp.line ? gp.pos.map((v, k) => v + (gp.line[k] - v) * (i / gp.n)) : gp.pos; pos.push(x + (gp.line ? 0 : (R() - 0.5) * gp.spread), y + (R() - 0.5) * (gp.line ? 0.5 : gp.spread * 0.15), z + (gp.line ? 0 : (R() - 0.5) * gp.spread * 0.4)); off.push(gp.off + (gp.line ? i / gp.n * (gp.dur || 0.8) : R() * (gp.dur || 0.8))); seed.push(R()); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('off', new THREE.Float32BufferAttribute(off, 1)); geo.setAttribute('sd', new THREE.Float32BufferAttribute(seed, 1));
  const m = new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, map: { value: radialTex() }, size: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: 'attribute float off, sd; uniform float time, size; varying float vA; void main(){ float dying=smoothstep(off-1.2,off,time); float fl=1.0-dying*step(0.5,fract(sin((time*13.+sd*91.))*43758.))*0.8; vA=(1.0-step(off,time))*fl*(0.6+0.4*sd); vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv; gl_PointSize=size*(3.0+sd*5.0)*600.0/(-mv.z)+2.0; }',
    fragmentShader: 'uniform sampler2D map; varying float vA; void main(){ float a=texture2D(map,gl_PointCoord).a; gl_FragColor=vec4(vec3(1.0,0.7,0.35)*a*vA, a*vA); }' });
  const p = new THREE.Points(geo, m); p.frustumCulled = false; p.userData.u = m.uniforms; return p;
}
// a distant signal lamp: glow sprite whose strength you set each frame
export function makeFarLight(color = '#ffbf6e', scale = 30) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.scale.setScalar(scale); s.userData.set = (a) => { s.material.opacity = a; s.visible = a > 0.01; }; return s;
}
