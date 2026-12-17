// The Last Lighthouse — shared world kit. Everything is deterministic in t (seconds).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export { THREE };
export const W = 1920, H = 1080;

// ---------- deterministic noise ----------
export function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash2(x, y) { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
export function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
export function fbm(x, y, o = 5) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f + i * 17.3, y * f - i * 9.1); f *= 2; a *= 0.5; } return s; }
export const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
export const ease2 = x => { x = Math.min(1, Math.max(0, x)); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const lerp = (a, b, k) => a + (b - a) * k;
export const clamp01 = x => Math.min(1, Math.max(0, x));

const GLSL_NOISE = `
float hash12(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hash12(i),hash12(i+vec2(1,0)),u.x),mix(hash12(i+vec2(0,1)),hash12(i+vec2(1,1)),u.x),u.y);}
float fbm2(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
`;

// ---------- palette (locked grade) ----------
export const PAL = {
  skyTop: new THREE.Color('#0d2328'), skyHor: new THREE.Color('#47686a'),
  fog: new THREE.Color('#33585b'), seaDeep: new THREE.Color('#06191c'), seaCrest: new THREE.Color('#1d4f53'), foam: new THREE.Color('#d2e6e2'),
  rim: new THREE.Color('#5fe0d4'), amber: new THREE.Color('#ffb24a'), amberDeep: new THREE.Color('#ff8a1f'),
  body: new THREE.Color('#17191c'), rock: new THREE.Color('#5d6c72'), moss: new THREE.Color('#2b3a2c'), pine: new THREE.Color('#14261f'),
};

// ---------- canvas textures ----------
function canvasTex(w, h, draw, repeat = [1, 1], srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function noiseFill(g, w, h, fn) { const id = g.getImageData(0, 0, w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [r, gg, b] = fn(x, y); const i = (y * w + x) * 4; id.data[i] = r; id.data[i + 1] = gg; id.data[i + 2] = b; id.data[i + 3] = 255; } g.putImageData(id, 0, 0); }
// tileable fbm sample
const tfbm = (x, y, w, h, s) => { const fx = x / w, fy = y / h; const a = fbm(x * s, y * s), b = fbm((x - w) * s, y * s), c = fbm(x * s, (y - h) * s), d = fbm((x - w) * s, (y - h) * s); return lerp(lerp(a, b, fx), lerp(c, d, fx), fy); };

export const TEX = {};
export function buildTextures() {
  const R = rng(7);
  TEX.stone = canvasTex(512, 512, (g, w, h) => {
    noiseFill(g, w, h, (x, y) => { const n = tfbm(x, y, w, h, 0.02), m = tfbm(x + 300, y + 100, w, h, 0.05); const v = 40 + n * 150 + m * 40; const moss = Math.max(0, tfbm(x + 900, y, w, h, 0.012) - 0.55) * 3; return [v * (1 - moss * .5) + 0, v * 1.0 * (1 - moss * .2) + moss * 10, v * 1.08 * (1 - moss * .45)]; });
    g.lineCap = 'round';
    for (let i = 0; i < 70; i++) { let x = R() * w, y = R() * h; g.strokeStyle = `rgba(10,14,16,${0.35 + R() * 0.4})`; g.lineWidth = 0.6 + R() * 1.8; g.beginPath(); g.moveTo(x, y); const n = 4 + R() * 10; let a = R() * 6.28; for (let k = 0; k < n; k++) { a += (R() - .5) * 1.2; x += Math.cos(a) * 9; y += Math.sin(a) * 9; g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${40 + R() * 20},${60 + R() * 30},${35 + R() * 15},${R() * 0.5})`; const x = R() * w, y = R() * h; if (tfbm(x + 900, y, w, h, .012) > .5) g.fillRect(x, y, 1 + R() * 3, 1 + R() * 3); }
  }, [18, 18]);
  TEX.tower = canvasTex(512, 1024, (g, w, h) => {
    noiseFill(g, w, h, (x, y) => { const n = tfbm(x, y, w, h, 0.03); const streak = Math.pow(vnoise(x * 0.09, 3.1) * vnoise(x * 0.31, 7.7), 1.4) * (0.3 + y / h); const v = 205 - n * 40 - streak * 120 - Math.pow(y / h, 3) * 40; return [v * .93, v * .98, v]; });
    g.strokeStyle = 'rgba(60,70,72,0.25)'; g.lineWidth = 1.5; for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); const off = (y / 32) % 2 ? 0 : 32; for (let x = off; x < w; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); } }
    for (let i = 0; i < 120; i++) { const x = R() * w, y = R() * h * .8; const gr = g.createLinearGradient(x, y, x, y + 60 + R() * 200); gr.addColorStop(0, 'rgba(70,80,80,0.35)'); gr.addColorStop(1, 'rgba(70,80,80,0)'); g.fillStyle = gr; g.fillRect(x, y, 1 + R() * 3, 260); }
  }, [3, 1]);
  TEX.wood = canvasTex(512, 512, (g, w, h) => {
    const pw = 64; for (let p = 0; p < w / pw; p++) { const base = 70 + R() * 25; noiseFill; for (let x = p * pw; x < (p + 1) * pw; x++) for (let y = 0; y < h; y += 1) { } }
    noiseFill(g, w, h, (x, y) => { const p = Math.floor(x / 64); const b = 60 + hash2(p, 3) * 30; const grain = Math.sin((x * 0.9 + vnoise(x * .05, y * .01 + p * 7) * 14) * 1.3) * 6 + vnoise(x * 0.2, y * 0.02 + p) * 18; const wet = tfbm(x, y, w, h, .01) * 25; const v = b + grain - wet; return [v * 1.0, v * 0.92, v * 0.8]; });
    for (let p = 0; p <= w / 64; p++) { g.fillStyle = 'rgba(8,10,10,0.9)'; g.fillRect(p * 64 - 2, 0, 4, h); for (let y = 30; y < h; y += 256) { g.fillStyle = '#3a3633'; g.beginPath(); g.arc(p * 64 + 12, y, 3, 0, 7); g.arc(p * 64 + 52, y, 3, 0, 7); g.fill(); g.fillStyle = 'rgba(140,70,30,0.5)'; g.fillRect(p * 64 + 10, y, 4, 14); } }
  }, [1, 1]);
  const rust = (paint) => canvasTex(512, 512, (g, w, h) => {
    const pc = new THREE.Color(paint); noiseFill(g, w, h, (x, y) => { const n = tfbm(x, y, w, h, 0.02); const r = Math.max(0, tfbm(x + 50, y + 20, w, h, 0.03) - 0.52) * 4 + Math.max(0, vnoise(x * .08, y * .004) - .7) * 2 * (y / h); const k = Math.min(1, r); const base = [pc.r * 255 * (0.8 + n * .4), pc.g * 255 * (0.8 + n * .4), pc.b * 255 * (0.8 + n * .4)]; const ru = [120 + n * 40, 62 + n * 20, 30]; return base.map((v, i) => lerp(v, ru[i], k)); });
  }, [1, 1]);
  TEX.hull = rust('#5d6e66'); TEX.drum = rust('#7a5a33'); TEX.tank = rust('#55665e'); TEX.shed = rust('#6c6f6a'); TEX.radio = rust('#4a5a3a');
  TEX.slate = canvasTex(256, 256, (g, w, h) => { noiseFill(g, w, h, (x, y) => { const v = 38 + tfbm(x, y, w, h, .05) * 30; return [v, v * 1.05, v * 1.1]; }); g.strokeStyle = 'rgba(0,0,0,.6)'; for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }, [4, 4]);
}

// ---------- body material with directional teal rim ----------
export function bodyMaterial(rim = { color: PAL.rim, strength: 1.4 }) {
  const m = new THREE.MeshStandardMaterial({ color: PAL.body, roughness: 0.5, metalness: 0.0 });
  m.userData.rim = { value: rim.color.clone() }; m.userData.rimS = { value: rim.strength }; m.userData.rimDir = { value: new THREE.Vector3(-0.55, 0.55, 0.2).normalize() };
  m.onBeforeCompile = (s) => {
    s.uniforms.rimColor = m.userData.rim; s.uniforms.rimStrength = m.userData.rimS; s.uniforms.rimDir = m.userData.rimDir;
    s.fragmentShader = 'uniform vec3 rimColor; uniform float rimStrength; uniform vec3 rimDir;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float fr = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)),0.,1.), 2.6);
        float side = smoothstep(-0.15, 0.6, dot(normal, rimDir));
        totalEmissiveRadiance += rimColor * fr * side * rimStrength; }`);
  };
  return m;
}

// ---------- the stickman rig ----------
const EYE_FRAG = `
uniform vec3 eyeCol; uniform float ex, ey, ew, eh, lid, tilt, open, slope;
varying vec3 vDir;
#include <fog_pars_fragment>
float eye(vec2 p, float side){
  vec2 q = p - vec2(side*ex, ey); float outer = q.x*side;
  float a = tilt*side; q = mat2(cos(a),-sin(a),sin(a),cos(a))*q;
  float h = eh*open;
  float e = (q.x*q.x)/(ew*ew) + (q.y*q.y)/(h*h);
  float lidY = h*(1.0-2.0*lid);
  return (e<1.0 && q.y < lidY + slope*outer) ? 1.0 : 0.0;
}
void main(){
  vec3 d = normalize(vDir);
  vec2 p = vec2(atan(d.x, d.z), asin(clamp(d.y,-1.,1.)));
  float m = max(eye(p,1.0), eye(p,-1.0));
  if(m<0.5 || d.z<0.0) discard;
  gl_FragColor = vec4(eyeCol,1.0);
  #include <fog_fragment>
}`;
const EYE_VERT = `varying vec3 vDir;
#include <fog_pars_vertex>
void main(){ vDir = position; vec4 mvPosition = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*mvPosition;
#include <fog_vertex>
}`;

function seg(mat, r0, r1, len) { // tapered limb along -Y, pivot at top, joint sphere at top
  const g = new THREE.Group();
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, len, 20, 1, true), mat); cyl.position.y = -len / 2; cyl.castShadow = true; g.add(cyl);
  const j = new THREE.Mesh(new THREE.SphereGeometry(r0, 20, 14), mat); j.castShadow = true; g.add(j);
  const end = new THREE.Group(); end.position.y = -len; g.add(end); g.userData.end = end; return g;
}

export function makeFigure(kind = 'keeper', opts = {}) {
  const cfg = { keeper: { H: 1.8, hf: 0.29, eyeS: 1.0 }, mara: { H: 0.99, hf: 0.32, eyeS: 1.12 }, wife: { H: 1.656, hf: 0.29, eyeS: 1.0 } }[kind];
  const mat = opts.mat || bodyMaterial(opts.rim);
  const Hh = cfg.H, headD = Hh * cfg.hf, headR = headD / 2;
  const legL = Hh * (kind === 'mara' ? 0.33 : 0.36), torsoL = Hh - headD - legL + headD * 0.06;
  const rs = headD * 0.31, rh = headD * 0.27; // shoulder / hip radius (width 58% / 47% of head)
  const limbK = kind === 'mara' ? 0.8 : 1;
  const root = new THREE.Group(); root.name = kind;
  const hips = new THREE.Group(); hips.position.y = legL; root.add(hips);
  // torso lathe
  const T = torsoL, prof = [];
  const ctl = [[0.001, -0.02], [rh * 0.85, 0.0], [rh, T * 0.12], [rh * 1.02, T * 0.35], [rs * 0.97, T * 0.72], [rs, T * 0.84], [rs * 0.82, T * 0.95], [rs * 0.4, T * 1.0], [0.001, T * 1.01]];
  const curve = new THREE.SplineCurve(ctl.map(([x, y]) => new THREE.Vector2(x, y))); curve.getPoints(40).forEach(p => prof.push(p));
  const torsoG = new THREE.LatheGeometry(prof, 36); torsoG.scale(1, 1, 0.86);
  const torso = new THREE.Mesh(torsoG, mat); torso.castShadow = true;
  const spine = new THREE.Group(); hips.add(spine); spine.add(torso);
  // head
  const headPivot = new THREE.Group(); headPivot.position.y = T - headD * 0.06; spine.add(headPivot);
  const head = new THREE.Mesh(new THREE.SphereGeometry(headR, 48, 32), mat); head.position.y = headR; head.castShadow = true; headPivot.add(head);
  if (kind === 'wife') { const bun = new THREE.Mesh(new THREE.SphereGeometry(headR * 0.5, 24, 16), mat); bun.position.set(0, headR * 1.78, -headR * 0.5); headPivot.add(bun); }
  const eyeU = { eyeCol: { value: new THREE.Color(opts.eyeColor || '#f4f7f6') }, ex: { value: 0.30 }, ey: { value: 0.10 }, ew: { value: 0.135 * cfg.eyeS }, eh: { value: 0.30 * cfg.eyeS }, lid: { value: 0 }, tilt: { value: 0 }, open: { value: 1 }, slope: { value: 0 } };
  const eyeMat = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, eyeU]), vertexShader: EYE_VERT, fragmentShader: EYE_FRAG, fog: true });
  const eyes = new THREE.Mesh(new THREE.SphereGeometry(headR * 1.012, 64, 48, 0, Math.PI, 0.6, 1.9), eyeMat); eyes.position.y = headR; headPivot.add(eyes);
  // arms
  const armR0 = 0.074 * limbK, armR1 = 0.062 * limbK, ua = Hh * 0.17, fa = Hh * 0.155;
  const legR0 = 0.095 * limbK, legR1 = 0.078 * limbK, th = legL * 0.5, sh = legL * 0.5 - 0.035 * limbK;
  const limbs = {};
  for (const s of [1, -1]) {
    const side = s > 0 ? 'L' : 'R';
    const sho = new THREE.Group(); sho.position.set(s * (rs + armR0 * 0.15), T * 0.84, 0); spine.add(sho);
    const up = seg(mat, armR0, armR0 * 0.95, ua); sho.add(up);
    const fo = seg(mat, armR0 * 0.95, armR1, fa); up.userData.end.add(fo);
    const hand = new THREE.Group(); fo.userData.end.add(hand);
    const palm = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), mat); palm.scale.set(0.078 * limbK, 0.1 * limbK, 0.062 * limbK); palm.position.y = -0.06 * limbK; palm.castShadow = true; hand.add(palm);
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.028 * limbK, 0.04 * limbK, 6, 12), mat); thumb.position.set(-s * 0.06 * limbK, -0.05 * limbK, 0.035 * limbK); thumb.rotation.z = s * 0.7; thumb.rotation.x = -0.4; hand.add(thumb);
    const grip = new THREE.Group(); grip.position.y = -0.1 * limbK; hand.add(grip);
    const hip = new THREE.Group(); hip.position.set(s * rh * 0.5, 0.05, 0); hips.add(hip);
    const thigh = seg(mat, legR0, legR0 * 0.92, th); hip.add(thigh);
    const shin = seg(mat, legR0 * 0.92, legR1, sh); thigh.userData.end.add(shin);
    const ankle = new THREE.Group(); shin.userData.end.add(ankle);
    const fg = new THREE.SphereGeometry(1, 28, 16); const pa = fg.attributes.position; for (let i = 0; i < pa.count; i++) pa.setY(i, Math.max(pa.getY(i), -0.45)); fg.computeVertexNormals();
    const foot = new THREE.Mesh(fg, mat); foot.scale.set(0.1 * limbK, 0.075 * limbK, 0.17 * limbK); foot.position.set(0, -0.035 * limbK + 0.0338 * limbK - 0.0, 0.05 * limbK); foot.castShadow = true; ankle.add(foot);
    limbs[side] = { sho, up, fo, hand, grip, hip, thigh, shin, ankle };
  }
  const fig = { root, hips, spine, headPivot, head, eyes, eyeU: eyeMat.uniforms, mat, limbs, kind, H: Hh, headR, legL, footY: 0 };
  // ground offset: foot bottom relative to ankle
  fig.ankleH = -(-0.035 * limbK + 0.0338 * limbK - 0.45 * 0.075 * limbK); // distance ankle->sole
  fig.legLen = th + sh;
  hips.position.y = fig.legLen + fig.ankleH;
  fig.restHipY = hips.position.y;
  pose(fig, {}); return fig;
}

// pose: all angles radians. eye: {open,lid,tilt,ew,eh}
export function pose(f, p) {
  const L = f.limbs;
  f.root.position.y = p.y ?? f.root.position.y;
  f.hips.position.y = f.restHipY + (p.bob || 0);
  f.hips.rotation.set(0, p.hipYaw || 0, p.hipRoll || 0);
  f.spine.rotation.set(p.lean || 0, p.twist || 0, p.sideLean || 0);
  f.headPivot.rotation.set(p.headPitch || 0, p.headYaw || 0, p.headRoll || 0);
  for (const s of ['L', 'R']) {
    const k = s === 'L' ? 1 : -1, a = p['arm' + s] || {}, l = p['leg' + s] || {};
    L[s].up.rotation.set(a.sx ?? 0.05, 0, (a.sz ?? 0.12) * k);
    L[s].fo.rotation.set(a.ex ?? -0.15, 0, 0);
    L[s].hand.rotation.set(a.hx ?? 0, a.hy ?? 0, a.hz ?? 0);
    L[s].thigh.rotation.set(l.hx ?? 0, 0, (l.hz ?? 0.02) * k);
    L[s].shin.rotation.set(l.kx ?? 0, 0, 0);
    L[s].ankle.rotation.set(l.ax ?? 0, 0, 0);
  }
  const e = p.eye || {}, u = f.eyeU;
  u.open.value = e.open ?? 1; u.lid.value = e.lid ?? 0; u.tilt.value = e.tilt ?? 0; u.slope.value = e.slope ?? 0;
}

// walk cycle values for phase (radians). amt 0..1, heavy = slower stride
// o.legLen (pass fig.legLen): hips drop as the legs spread, so both feet touch the ground at contact instead of floating
export const walkSpeed = (fig, rate, amt = 1) => 2 * fig.legLen * Math.sin(0.42 * amt) * rate / Math.PI; // m/s that matches the stride at `rate` rad/s: no foot slide
export function walkPose(phase, amt = 1, o = {}) {
  const s = Math.sin(phase), c = Math.cos(phase);
  const leg = (ph) => { const sp = Math.sin(ph), cp = Math.cos(ph); return { hx: -sp * 0.42 * amt, kx: Math.max(0, cp) * 0.75 * amt + 0.05, ax: (sp * 0.15 - Math.max(0, cp) * 0.25) * amt }; };
  return {
    bob: o.legLen ? -o.legLen * (1 - Math.cos(0.42 * amt)) * Math.abs(s) : (-Math.abs(c) * 0.035 + 0.01) * amt, hipRoll: s * 0.03 * amt, hipYaw: s * 0.06 * amt, twist: -s * 0.08 * amt,
    lean: (o.lean ?? 0.08), legL: leg(phase), legR: leg(phase + Math.PI),
    armL: o.armL || { sx: s * 0.35 * amt, ex: -0.25 - Math.max(0, s) * 0.3 * amt, sz: 0.14 }, armR: o.armR || { sx: -s * 0.35 * amt, ex: -0.25 - Math.max(0, -s) * 0.3 * amt, sz: 0.14 },
    headPitch: o.headPitch ?? 0.0, headYaw: o.headYaw ?? 0, eye: o.eye,
  };
}

// ---------- props ----------
export function makeLantern(scale = 1, small = false) {
  const g = new THREE.Group();
  const brass = new THREE.MeshStandardMaterial({ color: small ? '#6b5a3a' : '#9a7434', roughness: 0.35, metalness: 0.85 });
  const glass = new THREE.MeshStandardMaterial({ color: '#ffd9a0', emissive: '#ffad55', emissiveIntensity: 1.6, transparent: true, opacity: 0.55, roughness: 0.1 });
  const s = scale;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.07 * s, 0.08 * s, 0.035 * s, 20), brass); base.position.y = -0.21 * s; g.add(base);
  const glob = new THREE.Mesh(new THREE.SphereGeometry(0.06 * s, 20, 14), glass); glob.scale.y = 1.45; glob.position.y = -0.12 * s; g.add(glob);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.018 * s, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff1c8' })); flame.scale.y = 1.8; flame.position.y = -0.13 * s; g.add(flame);
  for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.006 * s, 0.006 * s, 0.17 * s, 6), brass); const a = i * Math.PI / 2 + 0.4; r.position.set(Math.cos(a) * 0.072 * s, -0.12 * s, Math.sin(a) * 0.072 * s); g.add(r); }
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.075 * s, 0.06 * s, 20), brass); cap.position.y = -0.02 * s; g.add(cap);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.045 * s, 0.006 * s, 8, 24, Math.PI), brass); handle.position.y = 0.0; g.add(handle);
  const light = new THREE.PointLight('#ffae5a', small ? 1.6 : 2.4, small ? 5 : 8, 1.6); light.position.y = -0.13 * s; g.add(light);
  g.userData = { light, glass, flame };
  return g;
}

// ---------- lighting rig / renderer ----------
export function makeStage({ fogDensity = 0.0042, exposure = 1.0, bloom = 0.55 } = {}) {
  const canvas = document.getElementById('c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setSize(W, H, false); renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = exposure;
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(PAL.fog.clone(), fogDensity);
  const camera = new THREE.PerspectiveCamera(38, W / H, 0.05, 7000);
  const hemi = new THREE.HemisphereLight('#6e9da0', '#0c1a1b', 1.1); scene.add(hemi);
  const key = new THREE.DirectionalLight('#a9cfd2', 1.6); key.position.set(-60, 80, -40); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.camera.near = 1; key.shadow.camera.far = 300; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
  const sc = key.shadow.camera; sc.left = -30; sc.right = 30; sc.top = 30; sc.bottom = -30; scene.add(key); scene.add(key.target);
  const fill = new THREE.DirectionalLight('#7fa9ad', 0.9); fill.position.set(40, 30, 80); scene.add(fill);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), bloom, 0.6, 0.82); composer.addPass(bloomPass);
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, time: { value: 0 }, vign: { value: 0.55 }, grain: { value: 0.035 }, fade: { value: 0 }, memory: { value: 0 }, lift: { value: new THREE.Color('#0b2226') } },
    vertexShader: 'varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float time, vign, grain, fade, memory; uniform vec3 lift; varying vec2 vUv;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){ vec4 c=texture2D(tDiffuse,vUv); vec2 q=vUv-.5; q.x*=1.6;
        if(memory>0.0){ vec3 b=vec3(0.); for(int i=0;i<12;i++){ float a=float(i)*0.5236; b+=texture2D(tDiffuse, vUv+vec2(cos(a),sin(a))*0.009*(0.2+length(q))).rgb; } b/=12.;
          c.rgb=mix(c.rgb, b, memory*smoothstep(0.12,0.65,length(q))); c.rgb=mix(c.rgb, c.rgb*vec3(1.18,0.97,0.72)+vec3(0.06,0.035,0.0), memory*0.7); }
        float v=1.0-vign*smoothstep(0.35,1.05,length(q));
        c.rgb = c.rgb*v + lift*0.06*(1.0-c.rgb);
        c.rgb += (h(vUv*vec2(1920.,1080.)+fract(time*7.13)*91.)-.5)*grain;
        c.rgb *= 1.0-fade; gl_FragColor=c; }`,
  });
  composer.addPass(grade); composer.addPass(new OutputPass());
  return { renderer, scene, camera, hemi, key, fill, composer, bloomPass, grade, render: (t) => { grade.uniforms.time.value = t; composer.render(); } };
}

// ---------- sky ----------
export function makeSky(o = {}) {
  const u = { time: { value: 0 }, top: { value: (o.top || PAL.skyTop).clone() }, hor: { value: (o.hor || PAL.skyHor).clone() }, cloud: { value: o.cloud ?? 0.85 }, flash: { value: 0 }, flashPos: { value: new THREE.Vector2(0.3, 0.25) }, stars: { value: o.stars ?? 0 }, wind: { value: o.wind ?? 1 }, warm: { value: 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: GLSL_NOISE + `uniform float time, cloud, flash, stars, wind, warm; uniform vec3 top, hor; uniform vec2 flashPos; varying vec3 vP;
      void main(){ vec3 d=normalize(vP); float y=max(d.y,0.0);
        vec3 col=mix(hor, top, pow(y,0.55));
        vec2 p=d.xz/(d.y+0.12)*1.6; p+=vec2(time*0.025*wind, time*0.01*wind);
        float n=fbm2(p*0.9), n2=fbm2(p*2.3+n*1.5-time*0.03*wind);
        float cl=smoothstep(0.35,0.85,n*0.7+n2*0.5)*cloud;
        vec3 ccol=mix(hor*0.75, top*1.35, n2) ;
        col=mix(col, ccol, cl*smoothstep(-0.02,0.25,d.y));
        float st=step(0.9975,hash12(floor(d.xz/(d.y+0.3)*420.)))*stars*smoothstep(0.08,0.4,d.y)*(1.0-cl);
        col+=vec3(st*0.9);
        float fl=flash*exp(-length(d.xz/(d.y+0.15)-flashPos*3.0)*0.9)*(0.4+cl);
        col+=vec3(0.55,0.75,0.8)*fl;
        col+= vec3(1.0,0.55,0.2)*warm*pow(1.0-y,6.0)*0.35;
        col=mix(col, hor*0.92, smoothstep(0.05,-0.04,d.y));
        gl_FragColor=vec4(col,1.0); }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), m); mesh.renderOrder = -10; mesh.frustumCulled = false;
  mesh.userData.u = u; return mesh;
}

// ---------- sea ----------
// waves: sum of directional sines, evaluated identically in JS (for floating objects) and GLSL
const WAVES = [[0.9, 0.3, 46, 0.7], [0.6, 0.8, 24, 0.45], [-0.3, 1.0, 14, 0.25], [0.95, -0.25, 8.5, 0.13], [0.2, 0.9, 5.2, 0.07]];
export function waveH(x, z, t, amp = 1) { let h = 0; for (const [dx, dz, L, a] of WAVES) { const k = 6.2832 / L, sp = Math.sqrt(9.8 / k); h += a * amp * Math.sin((dx * x + dz * z) * k / Math.hypot(dx, dz) - sp * k * t); } return h; }
export function makeSea(o = {}) {
  const u = { time: { value: 0 }, amp: { value: o.amp ?? 1 }, deep: { value: PAL.seaDeep.clone() }, crest: { value: PAL.seaCrest.clone() }, foamC: { value: PAL.foam.clone() }, skyC: { value: PAL.skyHor.clone() }, foamAmt: { value: o.foam ?? 1 },
    lampPos: { value: new THREE.Vector3(0, 30, 0) }, lampOn: { value: 0 }, shore: { value: o.shoreTex || null }, shoreBox: { value: new THREE.Vector4(-70, -70, 140, 140) }, rain: { value: o.rain ?? 0 } };
  const wv = WAVES.map(w => `wv(p, vec2(${w[0].toFixed(3)},${w[1].toFixed(3)}), ${w[2].toFixed(2)}, ${w[3].toFixed(3)}, h, g);`).join('\n');
  const m = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, u]), fog: true, lights: false,
    vertexShader: `uniform float time, amp; uniform sampler2D shore; uniform vec4 shoreBox; varying vec3 vW; varying vec3 vN; varying float vH;
      #include <fog_pars_vertex>
      float ampL, dCam; void wv(vec2 p, vec2 d, float L, float a, inout float h, inout vec2 g){ d=normalize(d); float amp=ampL*smoothstep(L*14.0, L*5.0, dCam); // far grid is sparse: drop waves it would alias
 float k=6.2832/L; float sp=sqrt(9.8/k); float ph=dot(d,p)*k-sp*k*time; h+=a*amp*sin(ph); g+=d*k*a*amp*cos(ph); }
      void main(){ vec4 w=modelMatrix*vec4(position,1.0); vec2 p=w.xz; float h=0.; vec2 g=vec2(0.); dCam=length(p-cameraPosition.xz);
        vec2 suv=(p-shoreBox.xy)/shoreBox.zw; float sh=(suv.x>0.&&suv.x<1.&&suv.y>0.&&suv.y<1.)?texture2D(shore,suv).r:0.; ampL=amp*(1.0-0.75*sh);
        ${wv}
        w.y+=h; vH=h; vW=w.xyz; vN=normalize(vec3(-g.x,1.0,-g.y));
        vec4 mvPosition=viewMatrix*w; gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: GLSL_NOISE + `uniform float time, amp, foamAmt, lampOn, rain; uniform vec3 deep, crest, foamC, skyC, lampPos; uniform sampler2D shore; uniform vec4 shoreBox; varying vec3 vW; varying vec3 vN; varying float vH;
      #include <fog_pars_fragment>
      void main(){
        vec2 np=vW.xz*0.35+vec2(time*0.3,time*0.1);
        vec3 n=normalize(vN+vec3(vn(np)-0.5,0.,vn(np+7.3)-0.5)*0.22 + vec3(vn(vW.xz*2.0-time)-.5,0.,vn(vW.xz*2.0+time+3.)-.5)*0.12*(1.0+rain));
        vec3 V=normalize(cameraPosition-vW);
        float fr=min(pow(1.0-max(dot(n,V),0.0),4.0)*0.8+0.04, 0.5);
        float hh=clamp(vH/(1.2*max(amp,1.1))*0.5+0.5+(fbm2(vW.xz*0.06+vec2(time*0.02,3.))-0.5)*0.55,0.,1.); // calm seas keep low crest contrast; noise breaks the regular wave trains into patches
        vec3 col=mix(deep, crest, smoothstep(0.35,1.0,hh));
        col=mix(col, skyC*0.72, fr);
        // foam: crests + streaks + shoreline
        float fn=fbm2(vW.xz*0.18+vec2(time*0.12,-time*0.05));
        vec2 fp=vW.xz*0.22+vec2(fn*2.2, time*0.05);
        float streak=pow(1.0-abs(fbm2(fp)*2.0-1.0), 9.0);
        float streak2=pow(1.0-abs(fbm2(fp*2.3+5.)*2.0-1.0), 12.0);
        float crest=smoothstep(0.68,0.98,hh+fn*0.25-0.1)*smoothstep(0.32,0.68,fbm2(vW.xz*0.015+vec2(time*0.01,0.)));
        float foam=(crest*(0.25+0.9*max(streak,streak2)) + (streak*0.22+streak2*0.12))*foamAmt;
        col*=0.78+0.45*fbm2(vW.xz*0.03+time*0.01);
        vec2 suv=(vW.xz-shoreBox.xy)/shoreBox.zw;
        if(suv.x>0.&&suv.x<1.&&suv.y>0.&&suv.y<1.){ float s=texture2D(shore,suv).r; float band=sin(s*14.0-time*1.6+fn*4.)*0.5+0.5; float s2=s*s*s; foam+=s2*(0.4+0.6*band)*smoothstep(0.35,0.75,fn+s*0.4)*1.2; foam+=smoothstep(0.9,0.98,s)*0.8;}
        foam=clamp(foam,0.,1.);
        col=mix(col, foamC*(0.45+0.4*hh), foam*0.85);
        // warm lamp glints
        vec3 L=normalize(lampPos-vW); vec3 R=reflect(-V,n);
        float sp=pow(max(dot(R,L),0.),180.0)*lampOn; col+=vec3(1.0,0.62,0.25)*sp*2.2;
        float spec=pow(max(dot(R,normalize(vec3(-0.5,0.6,-0.4))),0.),60.0); col+=skyC*spec*0.35;
        gl_FragColor=vec4(col,1.0);
        #include <fog_fragment>
      }` });
  const geo = new THREE.PlaneGeometry(2, 2, 360, 360); geo.rotateX(-Math.PI / 2);
  { const pa = geo.attributes.position; const sq = u => Math.sign(u) * (Math.abs(u) * 0.12 + Math.pow(Math.abs(u), 2.6) * 0.88) * 2600; for (let i = 0; i < pa.count; i++) { pa.setX(i, sq(pa.getX(i))); pa.setZ(i, sq(pa.getZ(i))); } }
  const mesh = new THREE.Mesh(geo, m); mesh.userData.u = m.uniforms; mesh.frustumCulled = false; mesh.receiveShadow = false;
  return mesh;
}

// ---------- terrain helpers ----------
export function heightMesh(w, d, nx, nz, hfn, colfn, mat) {
  const g = new THREE.PlaneGeometry(w, d, nx, nz); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, hfn(x, z)); }
  g.computeVertexNormals(); const n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const c = colfn(p.getX(i), p.getY(i), p.getZ(i), n.getY(i)); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return new THREE.Mesh(g, mat);
}

// Grey Rock island. Locked layout: lighthouse at (0,·,0); cottage attached east (+x); fuel shed NW; rain tanks W; jetty on south (+z).
export const ISLAND = { plateau: 5.0 };
function coastR(a) { const south = Math.abs(Math.atan2(Math.sin(a - 1.5708), Math.cos(a - 1.5708))); return 27 + (vnoise(Math.cos(a) * 2 + 5, Math.sin(a) * 2 + 5) - 0.5) * 12 + (vnoise(Math.cos(a) * 5, Math.sin(a) * 5) - 0.5) * 5 - (south < 0.4 ? (0.4 - south) * 8 : 0); }
export function islandH(x, z) {
  const r = Math.hypot(x, z), a = Math.atan2(z, x), R = coastR(a);
  const k = r / R; let h;
  const n = fbm(x * 0.12 + 50, z * 0.12 + 50, 4), nb = fbm(x * 0.45, z * 0.45, 3);
  if (k < 0.42) h = ISLAND.plateau + (n - 0.5) * 0.35 * smooth(k / 0.42);
  else h = ISLAND.plateau * (1 - smooth((k - 0.42) / 0.65)) * 1.05 + (n - 0.5) * 2.6 + (nb - 0.5) * 0.9 - 1.6 * smooth((k - 0.8) / 0.4);
  // jetty landing: gentle slope south
  const jx = Math.abs(x - 2.5), jz = z;
  if (jx < 5 && jz > 8 && jz < 28) { const tgt = lerp(ISLAND.plateau, 1.1, clamp01((jz - 10) / 12)); h = lerp(h, tgt, (1 - smooth(jx / 5)) * 0.85); }
  return Math.max(h, -4);
}
const smooth = x => ease(clamp01(x));
export function shoreTexture() { // signed proximity to coast, for sea foam
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); const id = g.createImageData(N, N);
  const raw = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = -70 + 140 * i / N, z = -70 + 140 * j / N; raw[j * N + i] = islandH(x, z) > -0.2 ? 1 : 0; }
  // distance falloff via repeated blur
  let a = raw; for (let it = 0; it < 6; it++) { const b = new Float32Array(N * N); for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { let s = 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) s += a[(j + dj) * N + i + di]; b[j * N + i] = Math.max(s / 9, raw[j * N + i]); } a = b; }
  let b2 = raw; for (let it = 0; it < 14; it++) { const b = new Float32Array(N * N); for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { b[j * N + i] = Math.max(raw[j * N + i], (b2[(j - 1) * N + i] + b2[(j + 1) * N + i] + b2[j * N + i - 1] + b2[j * N + i + 1]) * 0.245); } b2 = b; }
  for (let k = 0; k < N * N; k++) { const v = raw[k] ? 0 : Math.min(1, b2[k] * 1.6); id.data[k * 4] = id.data[k * 4 + 1] = id.data[k * 4 + 2] = v * 255; id.data[k * 4 + 3] = 255; }
  g.putImageData(id, 0, 0); const t = new THREE.CanvasTexture(c); t.flipY = false; return t;
}

export function makeIsland() {
  const grp = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: TEX.stone, vertexColors: true, roughness: 0.88, metalness: 0.0 });
  const m = heightMesh(110, 110, 220, 220, islandH, (x, y, z, ny) => { const moss = clamp01((ny - 0.75) * 3) * clamp01(y / 2) * (0.4 + fbm(x * 0.2, z * 0.2) * 0.8); const wet = clamp01(1 - y / 1.5); const c = new THREE.Color().setRGB(0.17, 0.2, 0.22).lerp(new THREE.Color(0.1, 0.15, 0.1), moss); c.multiplyScalar(1 - wet * 0.45); return c; }, mat);
  m.receiveShadow = true; m.castShadow = true; grp.add(m);
  // boulders round the edge (foreground detail)
  const R = rng(11); let bg = new THREE.IcosahedronGeometry(1, 4); bg.deleteAttribute('normal'); bg.deleteAttribute('uv'); bg = mergeVertices(bg); const bp = bg.attributes.position;
  for (let i = 0; i < bp.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(bp, i); const n = 0.6 + fbm(v.x * 2.3 + 3 + v.z * 0.7, v.y * 2.3 - v.z * 1.3, 4) * 0.8 + (vnoise(v.x * 6 + v.z * 3, v.y * 6) - 0.5) * 0.12; v.multiplyScalar(n); bp.setXYZ(i, v.x, v.y, v.z); } bg.computeVertexNormals();
  const bm = new THREE.MeshStandardMaterial({ color: '#59666b', roughness: 0.5, metalness: 0.05, flatShading: false });
  for (let i = 0; i < 46; i++) { const a = R() * 6.283, rr = coastR(a) * (0.86 + R() * 0.22); const x = Math.cos(a) * rr, z = Math.sin(a) * rr; if (Math.abs(x - 2.5) < 4 && z > 10) continue; const b = new THREE.Mesh(bg, bm); const s = 0.5 + R() * 1.6; b.scale.set(s * (0.8 + R() * 0.6), s * (0.5 + R() * 0.5), s * (0.8 + R() * 0.6)); b.rotation.set(R() * 3, R() * 3, R() * 3); b.position.set(x, islandH(x, z) - s * 0.25, z); b.castShadow = b.receiveShadow = true; grp.add(b); }
  return grp;
}

export function makeLighthouse() {
  const g = new THREE.Group(); const base = ISLAND.plateau - 0.2;
  const prof = []; const Ht = 22; for (let i = 0; i <= 20; i++) { const y = i / 20 * Ht; prof.push(new THREE.Vector2(lerp(3.3, 2.2, Math.pow(i / 20, 0.9)), y)); }
  const towerM = new THREE.MeshStandardMaterial({ map: TEX.tower, roughness: 0.55, color: '#e2e6e3' });
  const tower = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), towerM); tower.castShadow = tower.receiveShadow = true; tower.position.y = base; g.add(tower);
  const black = new THREE.MeshStandardMaterial({ color: '#141617', roughness: 0.45, metalness: 0.4 });
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 3.9, 0.9, 48), new THREE.MeshStandardMaterial({ map: TEX.stone, color: '#9aa4a6', roughness: 0.5 })); plinth.position.y = base + 0.2; plinth.castShadow = plinth.receiveShadow = true; g.add(plinth);
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 2.4, 0.5, 48), black); deck.position.y = base + Ht + 0.1; deck.castShadow = true; g.add(deck);
  const railTop = new THREE.Mesh(new THREE.TorusGeometry(3.05, 0.05, 6, 64), black); railTop.rotation.x = Math.PI / 2; railTop.position.y = base + Ht + 1.4; g.add(railTop);
  const railMid = railTop.clone(); railMid.position.y = base + Ht + 0.85; railMid.scale.setScalar(1); g.add(railMid);
  for (let i = 0; i < 36; i++) { const a = i / 36 * 6.283; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.1, 5), black); p.position.set(Math.cos(a) * 3.05, base + Ht + 0.9, Math.sin(a) * 3.05); g.add(p); }
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.9, 32), black); lampBase.position.y = base + Ht + 0.8; g.add(lampBase);
  const glassM = new THREE.MeshStandardMaterial({ color: '#9ec3c4', transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.3, emissive: '#ffb04a', emissiveIntensity: 0, depthWrite: false });
  const glassC = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 2.8, 32, 1, true), glassM); glassC.position.y = base + Ht + 2.65; g.add(glassC);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; const mu = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.8, 0.08), black); mu.position.set(Math.cos(a) * 1.8, base + Ht + 2.65, Math.sin(a) * 1.8); g.add(mu); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.06, 6, 48), black); ring.rotation.x = Math.PI / 2; ring.position.y = base + Ht + 2.0; g.add(ring);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.15, 1.7, 32), black); roof.position.y = base + Ht + 4.9; roof.castShadow = true; g.add(roof);
  const vent = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), black); vent.position.y = base + Ht + 5.9; g.add(vent);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 5), black); rod.position.y = base + Ht + 6.7; g.add(rod);
  // lens: faceted prism drum
  const lensTex = canvasTex(64, 256, (c, w, h) => { for (let y = 0; y < h; y++) { const k = (y % 16) / 16; const v = 150 + 105 * Math.pow(Math.sin(k * 3.14), 0.5); c.fillStyle = `rgb(${v},${v * 0.78},${v * 0.45})`; c.fillRect(0, y, w, 1); } const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(0,0,0,.4)'); gr.addColorStop(.5, 'rgba(255,255,255,.2)'); gr.addColorStop(1, 'rgba(0,0,0,.4)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }, [8, 1]);
  const lensM = new THREE.MeshStandardMaterial({ map: lensTex, emissiveMap: lensTex, color: '#8a6d40', emissive: '#ffb24a', emissiveIntensity: 0.0, roughness: 0.15, metalness: 0.6 });
  const lens = new THREE.Group(); lens.position.y = base + Ht + 2.6; g.add(lens); const bulls = [];
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 1.9, 24, 1), lensM); drum.scale.set(1, 1, 1);
  for (const y of [-0.98, 0.98]) { const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.08, 24), new THREE.MeshStandardMaterial({ color: '#6b5428', roughness: 0.3, metalness: 0.9 })); cap.position.y = y; lens.add(cap); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const bull = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffcf8a', emissiveIntensity: 0, roughness: 0.05, transparent: true, opacity: 0.9 })); bull.scale.z = 0.35; bull.position.set(Math.cos(a) * 0.86, 0, Math.sin(a) * 0.86); bull.lookAt(0, 0, 0); lens.add(bull); bulls.push(bull); } lens.add(drum);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff0cf' })); lens.add(core);
  // beams (two opposite panels)
  const beamM = new THREE.ShaderMaterial({ uniforms: { inten: { value: 0 }, col: { value: new THREE.Color('#ffc977') } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){vUv=uv; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.0); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'uniform float inten; uniform vec3 col; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float along=vUv.y; float edge=pow(abs(dot(vN,vV)),1.5); float a=pow(along,2.2)*edge*inten*0.33; gl_FragColor=vec4(col*a,a);}' });
  const beams = new THREE.Group(); beams.position.copy(lens.position); g.add(beams);
  for (const s of [1, -1]) { const cg = new THREE.ConeGeometry(14, 260, 32, 1, true); cg.translate(0, -130, 0); cg.rotateZ(s * Math.PI / 2); const b = new THREE.Mesh(cg, beamM); b.frustumCulled = false; beams.add(b); }
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex(), color: '#ffbf70', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); glow.scale.setScalar(14); glow.position.copy(lens.position); g.add(glow);
  const light = new THREE.PointLight('#ffb35c', 0, 14, 2); light.position.copy(lens.position); g.add(light);
  // door + small windows
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, 0.3), new THREE.MeshStandardMaterial({ color: '#1b2224', roughness: 0.6 })); door.position.set(0, base + 1.1, 3.25); g.add(door);
  const winM = new THREE.MeshStandardMaterial({ color: '#10181a', emissive: '#ffae55', emissiveIntensity: 0.0 });
  const wins = []; for (const [y, a] of [[7, 0.3], [12, 3.4], [17, 0.9]]) { const r = lerp(3.3, 2.2, y / 22) + 0.02; const w = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, 0.2), winM); w.position.set(Math.sin(a) * r, base + y, Math.cos(a) * r); w.rotation.y = a; g.add(w); wins.push(w); }
  const lh = { group: g, lens, beams, beamM, lensM, glassM, glow, light, core, winM, topY: lens.position.y, base, Ht };
  lh.set = (on, t, rot = 0.35) => { // on: 0..1
    beamM.uniforms.inten.value = on; lensM.emissiveIntensity = 2.6 * on; bulls.forEach(b => b.material.emissiveIntensity = 3.5 * on); glassM.emissiveIntensity = 0.5 * on; glow.material.opacity = on; light.intensity = 25 * on; core.visible = on > 0.02; core.material.color.setRGB(1, 0.94, 0.81).multiplyScalar(on);
    lens.rotation.y = t * rot; beams.rotation.y = t * rot;
  };
  return lh;
}
let _radial; export function radialTex() { if (_radial) return _radial; _radial = canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.15, 'rgba(255,255,255,.6)'); gr.addColorStop(0.5, 'rgba(255,255,255,.1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); }, [1, 1], false); return _radial; }

export function makeCottage() {
  const g = new THREE.Group(); const y0 = ISLAND.plateau - 0.1;
  const wallM = new THREE.MeshStandardMaterial({ map: TEX.stone, color: '#b9c1c3', roughness: 0.55 });
  const w = 8, d = 5, h = 3.2; const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallM); body.position.set(3.2 + w / 2, y0 + h / 2, 0); body.castShadow = body.receiveShadow = true; g.add(body);
  const roofShape = new THREE.Shape([new THREE.Vector2(-d / 2 - 0.3, 0), new THREE.Vector2(d / 2 + 0.3, 0), new THREE.Vector2(0, 1.9)]);
  const rg = new THREE.ExtrudeGeometry(roofShape, { depth: w + 0.5, bevelEnabled: false }); rg.rotateY(Math.PI / 2);
  const roof = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ map: TEX.slate, color: '#3b444b', roughness: 0.8 })); roof.position.set(3.2 - 0.25, y0 + h, 0); roof.castShadow = true; g.add(roof);
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.2, 0.7), wallM); chim.position.set(3.2 + w - 1.2, y0 + h + 1.4, -0.9); chim.castShadow = true; g.add(chim);
  const winM = new THREE.MeshStandardMaterial({ color: '#1a1a18', emissive: '#ffad52', emissiveIntensity: 1.6 });
  const windows = [];
  for (const x of [5.2, 9.2]) { const wi = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.2, 0.12), winM); wi.position.set(x, y0 + 1.7, d / 2 + 0.01); g.add(wi); const fr = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.25), wallM); fr.position.set(x, y0 + 1.05, d / 2 + 0.05); g.add(fr); windows.push(wi);
    const cross = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.2, 0.16), new THREE.MeshStandardMaterial({ color: '#222' })); cross.position.copy(wi.position); g.add(cross); const cr2 = cross.clone(); cr2.scale.set(1, 1, 1); cr2.rotation.z = Math.PI / 2; cr2.scale.y = 0.95; g.add(cr2); }
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.1, 0.12), new THREE.MeshStandardMaterial({ map: TEX.wood, color: '#5a6a6c' })); door.position.set(7.2, y0 + 1.05, d / 2 + 0.02); g.add(door);
  const pl = new THREE.PointLight('#ffa64d', 6, 9, 1.5); pl.position.set(7.2, y0 + 1.6, d / 2 + 1.0); g.add(pl);
  // smoke
  const smoke = makeSmoke(); smoke.position.set(3.2 + w - 1.2, y0 + h + 2.6, -0.9); g.add(smoke);
  return { group: g, winM, light: pl, smoke };
}

export function makeSmoke() {
  const N = 40; const geo = new THREE.BufferGeometry(); const seed = new Float32Array(N); for (let i = 0; i < N; i++) seed[i] = i / N; geo.setAttribute('seed', new THREE.BufferAttribute(seed, 1)); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  const m = new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, wind: { value: new THREE.Vector2(3, 0.5) }, amt: { value: 1 }, map: { value: radialTex() } }, transparent: true, depthWrite: false, fog: false,
    vertexShader: 'attribute float seed; uniform float time; uniform vec2 wind; varying float vA; void main(){ float k=fract(seed+time*0.12); vec3 p=vec3(wind.x*k*k*4.0+sin(seed*40.+time)*0.3, k*5.0, wind.y*k*4.0); vA=(1.0-k)*smoothstep(0.,0.1,k); vec4 mv=modelViewMatrix*vec4(p,1.0); gl_Position=projectionMatrix*mv; gl_PointSize=(1.0+k*5.0)*900.0/(-mv.z); }',
    fragmentShader: 'uniform sampler2D map; uniform float amt; varying float vA; void main(){ float a=texture2D(map,gl_PointCoord).a; gl_FragColor=vec4(vec3(0.55,0.62,0.63),a*vA*0.28*amt);}' });
  const p = new THREE.Points(geo, m); p.frustumCulled = false; p.userData.u = m.uniforms; return p;
}

export function makeOutbuildings() {
  const g = new THREE.Group(); const y0 = ISLAND.plateau;
  // fuel store shed NW
  const shed = new THREE.Mesh(new THREE.BoxGeometry(4, 2.4, 3), new THREE.MeshStandardMaterial({ map: TEX.shed, roughness: 0.6, metalness: 0.4 })); shed.position.set(-8, y0 + 1.1, -7); shed.rotation.y = 0.3; shed.castShadow = shed.receiveShadow = true; g.add(shed);
  const sroof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.15, 3.4), new THREE.MeshStandardMaterial({ map: TEX.drum, roughness: 0.6, metalness: 0.5 })); sroof.position.set(-8, y0 + 2.4, -7); sroof.rotation.set(0.12, 0.3, 0); g.add(sroof);
  const drumG = new THREE.CylinderGeometry(0.3, 0.3, 0.9, 20); const drumM = new THREE.MeshStandardMaterial({ map: TEX.drum, roughness: 0.55, metalness: 0.5 });
  for (let i = 0; i < 5; i++) { const dr = new THREE.Mesh(drumG, drumM); dr.position.set(-5.6 + (i % 3) * 0.65, y0 + 0.45, -5.2 - Math.floor(i / 3) * 0.65); dr.castShadow = true; g.add(dr); }
  // rain tanks W
  const tankM = new THREE.MeshStandardMaterial({ map: TEX.tank, roughness: 0.5, metalness: 0.45 });
  for (const [x, z] of [[-9, 2.5], [-9.5, 5.6]]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 2.6, 28), tankM); t.position.set(x, y0 + 1.3, z); t.castShadow = t.receiveShadow = true; g.add(t); const lid = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.4, 28), tankM); lid.position.set(x, y0 + 2.8, z); g.add(lid); }
  return g;
}

// jetty on the south side: deck from (2.5, ·, 14) out to z=40
export const JETTY = { x: 2.5, z0: 15, z1: 36, y: 1.5, w: 2.4 };
export function makeJetty() {
  const g = new THREE.Group(); const J = JETTY;
  const plankM = new THREE.MeshStandardMaterial({ map: TEX.wood, color: '#8b8d86', roughness: 0.4 });
  const n = Math.round((J.z1 - J.z0) / 0.32); const R = rng(3);
  for (let i = 0; i < n; i++) { const z = J.z0 + i * 0.32; if (islandH(J.x, z) > J.y - 0.15) continue; const y = Math.max(J.y, islandH(J.x, z) + 0.05); if (y > J.y + 0.01 && z < 22) { } const p = new THREE.Mesh(new THREE.BoxGeometry(J.w, 0.08, 0.28), plankM); p.position.set(J.x + (R() - .5) * 0.04, Math.min(Math.max(J.y, islandH(J.x, z) + 0.06), 6) , z); p.rotation.y = (R() - .5) * 0.02; p.castShadow = p.receiveShadow = true; g.add(p); }
  const postM = new THREE.MeshStandardMaterial({ map: TEX.wood, color: '#5c5a52', roughness: 0.5 });
  for (let z = J.z0 + 3; z <= J.z1; z += 3) for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 6, 10), postM); p.position.set(J.x + s * (J.w / 2 + 0.05), J.y - 2.6, z); p.castShadow = true; g.add(p); }
  // bollards + rope
  const ropeM = new THREE.MeshStandardMaterial({ color: '#8c7a5a', roughness: 0.9 });
  for (const z of [30, 37]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.5, 12), postM); b.position.set(J.x - J.w / 2 + 0.2, J.y + 0.3, z); g.add(b); }
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.06, 8, 24), ropeM); coil.rotation.x = Math.PI / 2; coil.position.set(J.x + 0.6, J.y + 0.1, 33); g.add(coil);
  return g;
}

// The supply boat. Locked design. Origin at waterline, bow toward -z.
export function makeBoat() {
  const g = new THREE.Group();
  const L = 9, B = 2.8, D = 1.5;
  const nu = 40, nv = 16; const pos = [], uv = [], idx = [];
  for (let i = 0; i <= nu; i++) { const u = i / nu; const z = (u - 0.5) * L; const bowK = u < 0.3 ? Math.pow(u / 0.3, 0.55) : 1; const sternK = u > 0.9 ? 1 - (u - 0.9) * 1.2 : 1; const hw = B / 2 * bowK * sternK; const sheer = D + (u < 0.25 ? (0.25 - u) * 2.0 : 0) ;
    for (let j = 0; j <= nv; j++) { const v = j / nv; const a = (v - 0.5) * Math.PI; // -90..90 deg around keel
      const x = Math.sin(a) * hw; const yb = -Math.cos(a) * (0.9 * (0.4 + 0.6 * bowK)); const y = lerp(yb, sheer - 0.9, Math.pow(Math.abs(Math.sin(a)), 6));
      pos.push(x, y + 0.2, z); uv.push(v, u * 3); } }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); hg.setIndex(idx); hg.computeVertexNormals();
  const hullM = new THREE.MeshStandardMaterial({ map: TEX.hull, roughness: 0.5, metalness: 0.35, side: THREE.DoubleSide });
  const hull = new THREE.Mesh(hg, hullM); hull.castShadow = hull.receiveShadow = true; g.add(hull);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, L * 0.92), new THREE.MeshStandardMaterial({ map: TEX.wood, color: '#6a6458' })); for (const s of [-1, 1]) { const r = rail.clone(); r.position.set(s * B / 2 * 0.97, D - 0.68, 0.3); g.add(r); }
  const deckM = new THREE.MeshStandardMaterial({ map: TEX.wood, color: '#7d7b72', roughness: 0.45 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(B * 0.9, 0.08, L * 0.72), deckM); deck.position.set(0, 0.35, 0.7); deck.receiveShadow = true; g.add(deck);
  const fd = [], fi = []; for (let i = 0; i <= 12; i++) { const a = i * (nv + 1), b = a + nv; fd.push(pos[a * 3], pos[a * 3 + 1] - 0.03, pos[a * 3 + 2], pos[b * 3], pos[b * 3 + 1] - 0.03, pos[b * 3 + 2]); if (i < 12) fi.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fd, 3)); fg.setIndex(fi); fg.computeVertexNormals(); const fore = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ color: '#4a4a44', roughness: 0.6, side: THREE.DoubleSide })); fore.receiveShadow = true; g.add(fore); // foredeck: keeps the sea out of the bow
  // wheelhouse
  const whM = new THREE.MeshStandardMaterial({ map: TEX.hull, color: '#c8d0c8', roughness: 0.55, metalness: 0.3 });
  const wh = new THREE.Group(); wh.position.set(0, 0.39, 0.2); g.add(wh);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.0, 1.7), whM); back.position.y = 0.5; back.castShadow = true; wh.add(back);
  const glassM = new THREE.MeshStandardMaterial({ color: '#2a4446', roughness: 0.05, metalness: 0.6, transparent: true, opacity: 0.55, emissive: '#ffb050', emissiveIntensity: 0.25 });
  const glassF = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.75, 0.05), glassM); glassF.position.set(0, 1.4, -0.84); wh.add(glassF);
  for (const s of [-1, 1]) { const gs = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.75, 1.6), glassM); gs.position.set(s * 0.93, 1.4, 0); wh.add(gs); const pst = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8, 0.1), whM); pst.position.set(s * 0.93, 1.4, -0.84); wh.add(pst); }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 2.0), whM); roof.position.y = 1.83; roof.castShadow = true; wh.add(roof);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.0, 8), whM); mast.position.set(0.5, 2.8, 0.4); wh.add(mast);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.03, 8, 24), new THREE.MeshStandardMaterial({ map: TEX.wood, color: '#6b5034' })); wheel.position.set(0, 1.05, -0.62); wheel.rotation.x = -0.35; wh.add(wheel);
  const radio = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.22, 0.25), new THREE.MeshStandardMaterial({ map: TEX.radio, roughness: 0.6 })); radio.position.set(0.6, 1.1, -0.65); wh.add(radio);
  const cabinLamp = new THREE.PointLight('#ffad55', 3, 6, 1.6); cabinLamp.position.set(0, 1.6, 0); wh.add(cabinLamp);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffd59a' })); bulb.position.set(0.6, 1.72, -0.55); wh.add(bulb);
  // stern fuel drums + rope coil
  const drumM = new THREE.MeshStandardMaterial({ map: TEX.drum, roughness: 0.55, metalness: 0.5 });
  for (let i = 0; i < 4; i++) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.85, 18), drumM); d.position.set(-0.75 + i * 0.5, 0.82, 3.3); d.castShadow = true; g.add(d); }
  const lash = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.025, 6, 32), new THREE.MeshStandardMaterial({ color: '#8c7a5a' })); lash.scale.set(1.1, 0.35, 1); lash.position.set(0, 0.95, 3.3); g.add(lash);
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.06, 8, 24), new THREE.MeshStandardMaterial({ color: '#8c7a5a', roughness: 0.9 })); coil.rotation.x = Math.PI / 2; coil.position.set(0.6, 0.45, -2.5); g.add(coil);
  return { group: g, cabinLamp, glassM, wheel, radio };
}

// mainland ridges: steep blue-grey cliffs with pine forest; layers fade into mist
export function makeMainland(o = {}) {
  const g = new THREE.Group(); const R = rng(o.seed || 21);
  const layers = o.layers || [{ z: -650, h: 60, w: 2600, x: 0 }, { z: -900, h: 95, w: 3400, x: 150 }, { z: -1250, h: 150, w: 4400, x: -200 }];
  const rockM = new THREE.MeshStandardMaterial({ map: TEX.stone, vertexColors: true, roughness: 0.6 });
  const pineGeo = (() => { const parts = []; const tr = new THREE.CylinderGeometry(0.12, 0.2, 2, 5); tr.translate(0, 1, 0); parts.push(tr); for (let i = 0; i < 4; i++) { const c = new THREE.ConeGeometry(1.5 - i * 0.3, 2.8 - i * 0.3, 7); c.translate(0, 2 + i * 1.6 + 1.2, 0); parts.push(c); } return mergeGeos(parts); })();
  const pineM = new THREE.MeshStandardMaterial({ color: PAL.pine, roughness: 0.9 });
  layers.forEach((L, li) => {
    const D = 120; const hf = (x, z) => { const front = clamp01((z + D / 2) / 22); const edge = Math.pow(1 - front, 1) ; const ridge = fbm((x + L.x) * 0.006 + li * 10, li, 4); const top = L.h * (0.55 + ridge * 0.9); const cliff = top * smooth(1 - (z + D / 2 - (fbm(x * 0.03, li * 3, 3) * 10)) / 26 + 0.0); const back = top * (1 + clamp01(-(z + 30) / 60) * 0.3); const hh = z > -D / 2 + 30 ? Math.min(back, cliff + (1 - smooth((z + D / 2 + 30) / 30)) * 0 ) : back; return Math.max(-3, hh + fbm(x * 0.08, z * 0.08, 3) * 3 - 1.5); };
    const hfn = (x, z) => { const zf = -z; // front at local z=+D/2 facing camera (+z)
      const ridge = fbm((x + L.x) * 0.005 + li * 10, li + 0.5, 4); const top = L.h * (0.55 + ridge * 0.9);
      const dist = (D / 2 - z) + (fbm(x * 0.02 + li, 3.3, 3) - 0.5) * 18; // distance back from shore
      const cliff = smooth((dist - 4) / 10); const rise = 1 + clamp01((dist - 20) / 80) * 0.35;
      return -3 + (top + 3) * cliff * rise + (fbm(x * 0.07, z * 0.07 + li * 9, 3) - 0.5) * 4 * cliff; };
    const m = heightMesh(L.w, D, Math.round(L.w / 6), 40, hfn, (x, y, z, ny) => { const flat = clamp01((ny - 0.6) * 3); const c = new THREE.Color(0.36, 0.42, 0.47).lerp(new THREE.Color(0.12, 0.19, 0.15), flat * 0.9); return c; }, rockM);
    m.position.set(L.x, 0, L.z); m.receiveShadow = false; g.add(m);
    // pines on flat top
    const count = Math.round(L.w * 1.0); const inst = new THREE.InstancedMesh(pineGeo, pineM, count); const M = new THREE.Matrix4(); let k = 0;
    for (let i = 0; i < count * 3 && k < count; i++) { const x = (R() - 0.5) * L.w, z = (R() - 0.5) * D; const y = hfn(x, z); const yx = hfn(x + 1, z), yz = hfn(x, z + 1); const slope = Math.hypot(yx - y, yz - y); if (slope > 0.5 || y < 3) continue; if (fbm(x * 0.01 + li, z * 0.01, 2) < 0.38) continue; const s = 2.4 + R() * 2.0 + li * 1.2; M.compose(new THREE.Vector3(x + L.x, y - 0.3, z + L.z), new THREE.Quaternion().setFromEuler(new THREE.Euler((R() - .5) * 0.08, R() * 6, (R() - .5) * 0.08)), new THREE.Vector3(s * (0.7 + R() * 0.3), s * (0.9 + R() * 0.7), s * (0.7 + R() * 0.3))); inst.setMatrixAt(k++, M); }
    inst.count = k; g.add(inst);
  });
  return g;
}
function mergeGeos(list) { let n = 0, ni = 0; for (const g of list) { n += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; } const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), idx = []; let off = 0; for (const g of list) { const ng = g.index ? g : g; pos.set(g.attributes.position.array, off * 3); nor.set(g.attributes.normal.array, off * 3); if (g.index) for (const i of g.index.array) idx.push(i + off); else for (let i = 0; i < g.attributes.position.count; i++) idx.push(i + off); off += g.attributes.position.count; } const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setIndex(idx); return out; }

// mist bands between layers: vertical soft sheets
export function makeMist(bands) {
  const g = new THREE.Group(); const ms = [];
  for (const b of bands) {
    const m = new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, col: { value: PAL.fog.clone().multiplyScalar(b.bright ?? 1.15) }, op: { value: b.op ?? 0.6 }, sp: { value: b.speed ?? 1 }, seed: { value: b.seed ?? 1 } }, transparent: true, depthWrite: false, fog: false,
      vertexShader: 'varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: GLSL_NOISE + 'uniform float time, op, sp, seed; uniform vec3 col; varying vec2 vUv; void main(){ vec2 p=vec2(vUv.x*10.0+time*0.02*sp+seed*7., vUv.y*1.6); float n=fbm2(p+vec2(fbm2(p*1.3-time*0.01*sp),0.)); float v=smoothstep(0.0,0.35,vUv.y)*smoothstep(1.0,0.4,vUv.y + (n-0.5)*0.5); float a=v*smoothstep(0.25,0.75,n)*op; a*=smoothstep(0.,0.08,vUv.x)*smoothstep(1.,0.92,vUv.x); gl_FragColor=vec4(col,a);}' });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(b.w, b.h), m); mesh.position.set(b.x || 0, b.y, b.z); mesh.rotation.y = b.ry || 0; mesh.renderOrder = 2; g.add(mesh); ms.push(m);
  }
  g.userData.tick = (t) => ms.forEach(m => m.uniforms.time.value = t); return g;
}

// rain streaks around a moving centre, fully shader-driven (deterministic)
export function makeRain(o = {}) {
  const N = o.count || 9000, box = o.box || new THREE.Vector3(60, 40, 60);
  const pos = new Float32Array(N * 2 * 3), end = new Float32Array(N * 2), R = rng(5);
  for (let i = 0; i < N; i++) { const x = R() * box.x, y = R() * box.y, z = R() * box.z; for (let e = 0; e < 2; e++) { pos.set([x, y, z], (i * 2 + e) * 3); end[i * 2 + e] = e; } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('endp', new THREE.BufferAttribute(end, 1));
  const m = new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, center: { value: new THREE.Vector3() }, box: { value: box }, vel: { value: o.vel || new THREE.Vector3(-9, -26, 2) }, len: { value: o.len ?? 0.045 }, op: { value: o.op ?? 0.5 }, col: { value: new THREE.Color(o.color || '#b9dcdc') } }, transparent: true, depthWrite: false, fog: false,
    vertexShader: 'attribute float endp; uniform float time, len; uniform vec3 center, box, vel; varying float vE; void main(){ vec3 p=position+vel*time; p=mod(p-(center-box*0.5), box)+(center-box*0.5); p-=vel*len*endp; vE=endp; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}',
    fragmentShader: 'uniform vec3 col; uniform float op; varying float vE; void main(){ gl_FragColor=vec4(col, op*(1.0-vE*0.7)); }' });
  const ls = new THREE.LineSegments(geo, m); ls.frustumCulled = false; ls.renderOrder = 5; ls.userData.u = m.uniforms; return ls;
}

// spray bursts from shoreline points
export function makeSpray(points, o = {}) {
  const per = 22, N = points.length * per; const pos = new Float32Array(N * 3), seed = new Float32Array(N * 2), R = rng(9);
  points.forEach((p, k) => { for (let i = 0; i < per; i++) { const j = k * per + i; pos.set([p.x, p.y, p.z], j * 3); seed[j * 2] = R(); seed[j * 2 + 1] = k * 0.37 + R() * 0.15; } });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('sd', new THREE.BufferAttribute(seed, 2));
  const m = new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, wind: { value: new THREE.Vector3(-4, 0, 1) }, map: { value: radialTex() }, amt: { value: o.amt ?? 1 }, period: { value: o.period ?? 4.5 } }, transparent: true, depthWrite: false, fog: false,
    vertexShader: 'attribute vec2 sd; uniform float time, period; uniform vec3 wind; varying float vA; void main(){ float ph=fract(time/period+sd.y); float k=ph*2.2; float a=sd.x*6.283; vec3 v=vec3(cos(a)*2.0, 5.0+sd.x*6.0, sin(a)*2.0)+wind*1.5; vec3 p=position+v*k+vec3(0.,-4.9*k*k,0.)+wind*k*k; vA=(1.0-ph)*step(ph,0.45)*smoothstep(0.,0.04,ph); vec4 mv=modelViewMatrix*vec4(p,1.0); gl_Position=projectionMatrix*mv; gl_PointSize=(4.0+k*9.0)*700.0/(-mv.z); }',
    fragmentShader: 'uniform sampler2D map; uniform float amt; varying float vA; void main(){ float a=texture2D(map,gl_PointCoord).a; gl_FragColor=vec4(0.78,0.88,0.88,a*a*a*vA*amt*0.22); }' });
  const pts = new THREE.Points(geo, m); pts.frustumCulled = false; pts.userData.u = m.uniforms; return pts;
}

// ---------- assemble Grey Rock ----------
export function buildGreyRock(stage, o = {}) {
  const { scene } = stage; buildTextures();
  const sky = makeSky(o.sky); scene.add(sky);
  const open = o.island === false;
  const shore = open ? new THREE.DataTexture(new Uint8Array(4), 1, 1) : shoreTexture(); shore.needsUpdate = true;
  const sea = makeSea({ amp: o.amp ?? 1, shoreTex: shore, foam: o.foam ?? 1, rain: o.rainAmt ?? 0 }); scene.add(sea);
  let island = null, lh = null, cot = null;
  if (!open) { island = makeIsland(); scene.add(island); lh = makeLighthouse(); scene.add(lh.group); cot = makeCottage(); scene.add(cot.group); scene.add(makeOutbuildings()); scene.add(makeJetty()); }
  const boat = makeBoat(); boat.group.position.set(JETTY.x + 3.0, 0, 30.5); boat.group.rotation.y = 0.04; scene.add(boat.group);
  const main = makeMainland(); main.position.set(0, 0, 0); scene.add(main);
  const mist = makeMist([{ z: -580, y: 14, w: 3400, h: 55, op: 0.5 }, { z: -830, y: 26, w: 4200, h: 80, op: 0.55 }, { z: -1150, y: 40, w: 5200, h: 120, op: 0.6 }, { z: -220, y: 4, w: 1800, h: 16, op: 0.3, x: -300 }]); scene.add(mist);
  const sprayPts = []; if (!open) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + 0.2; const r = coastR(a) * 0.98; sprayPts.push(new THREE.Vector3(Math.cos(a) * r, 0.5, Math.sin(a) * r)); }
  const spray = makeSpray(sprayPts, { amt: o.spray ?? 1 }); scene.add(spray);
  sea.userData.u.lampPos.value.set(0, lh ? lh.topY : 30, 0);
  const world = { sky, sea, island, lh, cot, boat, main, mist, spray, shore };
  world.tick = (t, cam) => { if (cam) { sea.position.x = Math.round(cam.position.x / 8) * 8; sea.position.z = Math.round(cam.position.z / 8) * 8; } sky.userData.u.time.value = t; sea.userData.u.time.value = t; mist.userData.tick(t); spray.userData.u.time.value = t; if (cot) cot.smoke.userData.u.time.value = t; boat.group.position.y = waveH(boat.group.position.x, boat.group.position.z, t, sea.userData.u.amp.value) * 0.6 - 0.1; boat.group.rotation.z = Math.sin(t * 0.9) * 0.04 * sea.userData.u.amp.value; boat.group.rotation.x = Math.sin(t * 0.7 + 1) * 0.025 * sea.userData.u.amp.value; };
  return world;
}

// window.renderAt plumbing
export function mount(shot) { window.SHOT = shot; window.renderAt = (t) => { shot.update(t); return true; }; window.READY = true; }

// two-bone arm IK: put the grip of arm `side` ('L'|'R') at world point `target`. Call after pose().
export function reachArm(f, side, target) {
  const L = f.limbs[side]; f.root.updateMatrixWorld(true);
  const d = L.sho.parent.worldToLocal(target.clone()).sub(L.sho.position);
  const a = L.up.userData.end.position.length(), b = L.fo.userData.end.position.length() + Math.abs(L.grip.position.y);
  const len = Math.min(d.length(), (a + b) * 0.999);
  const e = Math.PI - Math.acos(Math.min(1, Math.max(-1, (a * a + b * b - len * len) / (2 * a * b))));
  const al = Math.acos(Math.min(1, Math.max(-1, (a * a + len * len - b * b) / (2 * a * len))));
  const z = Math.asin(Math.max(-1, Math.min(1, d.x / d.length())));
  const phi = Math.atan2(d.z, -d.y);
  L.up.rotation.set(-(phi - al), 0, z); L.fo.rotation.set(-e, 0, 0);
  return d.length() <= a + b;
}

// rising steam/vapour wisps; amt 0..1 fades it out
export function makeSteam(o = {}) {
  const N = o.count || 26; const geo = new THREE.BufferGeometry(); const seed = new Float32Array(N); for (let i = 0; i < N; i++) seed[i] = i / N;
  geo.setAttribute('seed', new THREE.BufferAttribute(seed, 1)); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  const m = new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, amt: { value: 1 }, rise: { value: o.rise ?? 0.28 }, size: { value: o.size ?? 0.05 }, col: { value: new THREE.Color(o.color || '#e9eeec') }, map: { value: radialTex() } }, transparent: true, depthWrite: false, fog: false,
    vertexShader: 'attribute float seed; uniform float time, rise, size; varying float vA; void main(){ float k=fract(seed+time*0.35); float w=sin(seed*91.+time*2.3+k*5.)*0.25*rise*k; vec3 p=vec3(w, k*rise, cos(seed*53.+time*1.7)*0.15*rise*k); vA=(1.0-k)*smoothstep(0.,0.15,k); vec4 mv=modelViewMatrix*vec4(p,1.0); gl_Position=projectionMatrix*mv; gl_PointSize=size*(1.0+k*2.5)*1080.0/(-mv.z); }',
    fragmentShader: 'uniform sampler2D map; uniform float amt; uniform vec3 col; varying float vA; void main(){ float a=texture2D(map,gl_PointCoord).a; gl_FragColor=vec4(col,a*a*a*vA*0.22*amt);}' });
  const p = new THREE.Points(geo, m); p.frustumCulled = false; p.renderOrder = 6; p.userData.u = m.uniforms; return p;
}

// night / dusk / day looks for exteriors (locked grade: teal-cold, warm only from lamps)
export const LOOKS = {
  day: { top: '#1d3d42', hor: '#7a9796', fog: '#3b5e61', skyC: '#5f7e7f', hemi: 1.5, key: 1.3, fill: 1.0, exp: 1.12 },
  dusk: { top: '#0c2227', hor: '#3e5c5e', fog: '#26403f', skyC: '#3a5658', hemi: 0.9, key: 0.8, fill: 0.6, exp: 1.05 },
  night: { top: '#03090b', hor: '#122326', fog: '#0d1b1d', skyC: '#1a2d30', hemi: 0.42, key: 0.45, fill: 0.25, exp: 1.0 },
  storm: { top: '#0d2328', hor: '#3c5a5c', fog: '#2a4547', skyC: '#33585b', hemi: 1.0, key: 1.0, fill: 0.6, exp: 1.0 },
};
export function applyLook(st, w, name, o = {}) {
  const L = LOOKS[name]; st.scene.fog.color.set(L.fog); if (o.fog != null) st.scene.fog.density = o.fog;
  w.sky.userData.u.top.value.set(L.top); w.sky.userData.u.hor.value.set(L.hor); w.sky.userData.u.stars.value = o.stars ?? 0; w.sky.userData.u.cloud.value = o.cloud ?? 0.85;
  w.sea.userData.u.skyC.value.set(L.skyC); st.hemi.intensity = L.hemi; st.key.intensity = L.key; st.fill.intensity = L.fill; st.renderer.toneMappingExposure = L.exp;
  if (name === 'night') { st.hemi.color.set('#36585c'); st.key.color.set('#7fa4ab'); }
}
