import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../../kit/iso-kit.mjs";
import * as G from "../../kit/lathe.mjs";
import { tubePieces, tubeSvg } from "../../kit/tube.mjs";
import { kitScript } from "../../scripts/inline-kit.mjs";
import { E, VALVES, makeEngine, volume, pressure, strokeOf } from "./engine.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--light") ? "light" : "dark";
const WIDTH = 600;
const HEIGHT = 600;
const REST = 372; // a few degrees after top dead centre on the power stroke

// Plans in world mm. The engine is a half-section: every casting is cut at x = 0.
const PLATE = { x: -150, y: -175, w: 240, d: 425, r: 8 };
const PLATE_TOP = -150;
const BACK = -62; // back face of the castings
const SUMP = { z0: -125, z1: -60, y: 88 };
const CASE = { z0: -60, z1: 95, y: 100 };
const BLOCK = { z0: 95, z1: E.DECK, y: 75 };
const HEAD = { z0: E.DECK, z1: 322, y: 82 };
const COVER = { z0: 322, z1: 392, y: 100 };
const slabPlan = (y) => ({ x: BACK, y: -y, w: -BACK, d: 2 * y, r: 3 });

const P = k.fitProjection(
  [
    ...k.boxCorners(PLATE, PLATE_TOP - 20, PLATE_TOP),
    [16, 0, 424],
    [-97, 65, 392],
    [-97, -65, 392],
    [-55, 212, 312],
    [0, -160, 272],
  ],
  WIDTH,
  HEIGHT,
  { pad: 28, azimuth: 32 },
);
const V = G.viewOf(P);
const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const Ln = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const byDepth = (list, of = (p) => p) => [...list].sort((a, b) => G.dot3(of(a), V) - G.dot3(of(b), V));
const ENG = makeEngine(k, G, P);
const FX = ENG.FX;
const FY = (o) => G.frameOf(o, [0, 1, 0], [1, 0, 0], [0, 0, 1]);
const FZ = (o) => G.frameOf(o, [0, 0, 1], [1, 0, 0], [0, 1, 0]);

// ---------- the section: openings cut into the castings, in the plane x = 0 ----------
const yz = (pts) => pts.map(([y, z]) => [0, y, z]);
const along = (v, s, w) => [v.seat[1] + v.axis[1] * s + v.axis[2] * w, v.seat[2] + v.axis[2] * s - v.axis[1] * w];
const slot = (v, s0, s1, half) => [along(v, s0, -half), along(v, s1, -half), along(v, s1, half), along(v, s0, half)];
const OPENINGS = [
  [[-E.BORE, 60], [E.BORE, 60], [E.BORE, E.DECK], [0, E.RIDGE], [-E.BORE, E.DECK]],
  ENG.ring(0, 0, 82, 72),
  [[-SUMP.y + 5, SUMP.z0 + 6], [SUMP.y - 5, SUMP.z0 + 6], [SUMP.y - 5, -40], [-SUMP.y + 5, -40]],
  [[-94, 322], [94, 322], [94, 384], [-94, 384]],
  [[-7, E.RIDGE - 1], [7, E.RIDGE - 1], [7, 258], [-7, 258]],
  [[-12, 256], [12, 256], [12, 322], [-12, 322]],
  ...VALVES.flatMap((v) => {
    const R = v.radius;
    const e1 = along(v, 0, R);
    const e2 = along(v, 0, -R);
    const inner = v.side > 0 ? e2 : e1;
    const outer = v.side > 0 ? e1 : e2;
    const throat = [inner[0] + v.axis[1] * 20, inner[1] + v.axis[2] * 20];
    const port = [inner, throat, [v.side * HEAD.y, 292], [v.side * HEAD.y, 254], outer];
    return [port, slot(v, 0, 66, 3.8), slot(v, 62, 104, 15.5)];
  }),
  ...[1, -1].map((s) => [[s * 50, 110], [s * 64, 110], [s * 64, 208], [s * 50, 208]]),
  ...[1, -1].map((s) => ENG.ring(s * 78, 30, 5, 20)),
].map((pts) => G.hullOf(pts));
const openPath = OPENINGS.map((pts) => k.pathOf(yz(pts).map(at), true)).join("");

// The cut face of a casting: the x = 0 face, drawn in the section tone.
const cutFace = (y, z0, z1) => `<path class="eng-cut" d="${k.pathOf(yz([[-y + 0.6, z0 + 0.6], [y - 0.6, z0 + 0.6], [y - 0.6, z1 - 0.6], [-y + 0.6, z1 - 0.6]]).map(at), true)}"/>`;

// ---------- static drawing ----------
function plate() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, PLATE_TOP - 20, 12, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(PLATE, 26), ([x, y]) => [x, y, 0])) {
    out.push(S(k.cylinder(x, y, 9, PLATE_TOP - 20, 2, P, 32), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 7, PLATE_TOP - 18, 6, P, 32), { tone: "mid" }));
  }
  out.push(S(k.slabOf(PLATE, PLATE_TOP - 12, 12, P, 8, 1.6), { tone: "mid" }));
  out.push(Ln(k.planOutline(k.insetPlan(PLATE, 6), PLATE_TOP, P), { tone: "lo" }));
  const screws = k.corners(PLATE, 12);
  out.push(Ln(screws.map(([x, y]) => k.ring(x, y, 2.8, PLATE_TOP, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => at([x, y, PLATE_TOP])), { size: 0.55 }));
  // ruler strip along the front edge, every 10 mm, a major every 50
  const strip = { x: PLATE.x + PLATE.w - 18, y: PLATE.y + 40, w: 9, d: 330, r: 1 };
  out.push(S(k.slabOf(strip, PLATE_TOP, 0.8, P, 3), { tone: "lo", crease: "none" }));
  const ticks = k.topTicks(strip.y + 5, strip.y + strip.d - 5, 10, 5, strip.x + 0.8, PLATE_TOP + 0.8, [2.6, 4.6], P, "y");
  out.push(Ln(ticks.minor, { tone: "lo" }), Ln(ticks.major, { tone: "mid" }));
  out.push(D([at([strip.x + 4.5, strip.y + 2, PLATE_TOP + 0.8]), at([strip.x + 4.5, strip.y + strip.d - 2, PLATE_TOP + 0.8])], { size: 0.45 }));
  // label plate
  const label = { x: PLATE.x + PLATE.w - 56, y: PLATE.y + 14, w: 30, d: 20, r: 1.5 };
  out.push(S(k.slabOf(label, PLATE_TOP, 1, P, 4), { tone: "lo", crease: "none" }));
  out.push(Ln(k.planOutline(k.insetPlan(label, 2), PLATE_TOP + 1, P, 4), { tone: "faint" }));
  out.push(Ln([[6, 14], [11, 12], [16, 8]].map(([dx, len]) => k.lineOnTop([label.x + dx, label.y + 4], [label.x + dx, label.y + 4 + len], PLATE_TOP + 1, P)).join(""), { tone: "lo", free: true }));
  out.push(D([at([label.x + 24, label.y + 4, PLATE_TOP + 1]), at([label.x + 24, label.y + 16, PLATE_TOP + 1])], { size: 0.45 }));
  return out.join("");
}

// Engine mounts: a pedestal on the plate, a rubber puck and an ear bolted to the crankcase.
function mount(side) {
  const y0 = side > 0 ? CASE.y : -CASE.y - 46;
  const ped = { x: -52, y: side > 0 ? CASE.y + 4 : -CASE.y - 48, w: 44, d: 44, r: 3 };
  const cy = ped.y + ped.d / 2;
  const out = [];
  out.push(S(k.slabOf(ped, PLATE_TOP, -78 - PLATE_TOP, P, 4, 0.8), { tone: "mid" }));
  out.push(D(k.corners(ped, 6).map(([x, y]) => at([x, y, -78])), { size: 0.5 }));
  out.push(Ln(k.sideSeam(ped, PLATE_TOP + 10, P, 4), { tone: "faint" }));
  out.push(S(k.cylinder(-30, cy, 13, -78, 16, P, 40), { tone: "lo" }));
  out.push(Ln(k.sideArc(-30, cy, 13, -70, P, 40), { tone: "faint" }));
  const foot = { x: -48, y: side > 0 ? CASE.y : -CASE.y - 46, w: 36, d: 46, r: 2 };
  out.push(S(k.slabOf(foot, -62, 10, P, 3, 0.5), { tone: "mid" }));
  out.push(S(k.cylinder(-30, cy, 5, -52, 3, P, 6), { tone: "mid" }));
  const ear = { x: -48, y: side > 0 ? CASE.y : -CASE.y - 12, w: 36, d: 12, r: 1.5 };
  out.push(S(k.slabOf(ear, -52, 72, P, 3, 0.5), { tone: "mid" }));
  out.push(Ln([-6, 12].map((z) => k.sideRing([-36, ear.y + ear.d, z], 3.4, "y", P) + k.sideRing([-24, ear.y + ear.d, z], 3.4, "y", P)).join(""), { tone: "lo" }));
  return out.join("");
}

// Exhaust: header off the hidden side, a catalytic converter, then down to the stand's extractor.
const EX_Y = -132;
function exhaust() {
  const out = [];
  const ex = { x: -26, y: EX_Y - 26, w: 52, d: 52, r: 26 };
  out.push(S(k.cylinder(0, EX_Y, 30, PLATE_TOP, 30, P, 72, 0.8), { tone: "mid" }));
  out.push(Ln(k.sideArc(0, EX_Y, 30, PLATE_TOP + 8, P, 64), { tone: "faint" }));
  out.push(S(k.cylinder(0, EX_Y, 34, PLATE_TOP + 30, 4, P, 72, 0.6), { tone: "mid" }));
  out.push(D(G.dotsOf(FZ([0, EX_Y, 0]), PLATE_TOP + 34, 29, 8, P, { all: true }), { size: 0.5 }));
  const route = G.fillet([[0, -HEAD.y - 4, 272], [0, EX_Y, 272], [0, EX_Y, 72]], 34, 10);
  const lower = [[0, EX_Y, -6], [0, EX_Y, PLATE_TOP + 34]];
  const pieces = [...tubePieces(route, 13, P, { maxLength: 40 }), ...tubePieces(lower, 13, P, { maxLength: 60 })];
  for (const piece of byDepth(pieces, (p) => p.mid)) out.push(tubeSvg(piece, { tone: "mid" }));
  // flange on the head and flanges either side of the converter
  out.push(S(G.disc(-4, 0, 22, FY([0, -HEAD.y, 272]), P), { tone: "mid" }));
  out.push(D([[0, 17], [Math.PI, 17]].map(([a, r]) => at([Math.sin(a) * r, -HEAD.y - 4, 272 + Math.cos(a) * r])), { size: 0.5 }));
  const can = [[0, 18], [3, 18], [12, 26, 1], [16, 27, 1], [62, 27, 1], [66, 26, 1], [75, 18], [78, 18]];
  out.push(S(G.solidOf(can, FZ([0, EX_Y, -6]), P), { tone: "hi", inner: Ln(G.arcOf(FZ([0, EX_Y, -6]), 39, 27, P), { tone: "faint" }) }));
  out.push(D(G.dotsOf(FZ([0, EX_Y, -6]), 78, 15, 6, P, { all: true }), { size: 0.45 }));
  // heat shield bands
  out.push(Ln([24, 54].map((s) => G.arcOf(FZ([0, EX_Y, -6]), s, 27.2, P)).join(""), { tone: "lo" }));
  return out.join("");
}

function castings() {
  const out = [];
  const sump = slabPlan(SUMP.y);
  out.push(S(k.slabOf(sump, SUMP.z0, SUMP.z1 - SUMP.z0, P, 4, 0.6), { tone: "mid", inner: Ln(k.sideSeam(sump, SUMP.z1 - 4, P, 4), { tone: "faint" }) }));
  // cooling fins on the visible side of the pan
  out.push(cutFace(SUMP.y, SUMP.z0, SUMP.z1));
  out.push(Ln([-52, -42, -32, -22, -12].map((x) => k.segment([x, SUMP.y, SUMP.z0], [x, SUMP.y, SUMP.z1], P)).join(""), { tone: "lo" }));
  out.push(S(G.disc(0, 4, 7, FY([-30, SUMP.y, SUMP.z0 + 14]), P), { tone: "mid" }));
  out.push(Ln(G.circleOf(FY([-30, SUMP.y, SUMP.z0 + 14]), 4, 3.6, P, 6), { tone: "lo" }));

  const crank = slabPlan(CASE.y);
  out.push(S(k.slabOf(crank, CASE.z0, CASE.z1 - CASE.z0, P, 4, 0.6), { tone: "mid" }));
  out.push(cutFace(CASE.y, CASE.z0, CASE.z1));
  out.push(D([-50, -36, -22, -8].map((x) => at([x, CASE.y, CASE.z0 + 5])), { size: 0.5 }));
  // oil filter on the crankcase side
  const OF = FY([-30, CASE.y, 60]);
  out.push(S(G.disc(0, 4, 16, OF, P), { tone: "mid" }));
  out.push(S(G.solidOf([[4, 19], [8, 21, 1], [44, 21, 1], [48, 19], [50, 12]], OF, P), { tone: "hi" }));
  out.push(k.fadedSvg(G.ribsOf(OF, 8, 18, 21, 36, P, { fade: [0.1, 0.55], seams: true }), { tone: "lo" }));
  return out.join("");
}

function block() {
  const out = [];
  const plan = slabPlan(BLOCK.y);
  out.push(S(k.slabOf(plan, BLOCK.z0, BLOCK.z1 - BLOCK.z0, P, 4, 0.6), { tone: "mid", inner: Ln(k.sideSeam(plan, BLOCK.z1 - 1.5, P, 4), { tone: "lo" }) }));
  out.push(cutFace(BLOCK.y, BLOCK.z0, BLOCK.z1));
  out.push(Ln([-48, -30, -12].map((x) => k.segment([x, BLOCK.y, BLOCK.z0], [x, BLOCK.y, BLOCK.z1 - 1.5], P)).join(""), { tone: "faint" }));
  out.push(S(G.disc(0, 2.4, 9, FY([-38, BLOCK.y, 160]), P), { tone: "mid" }));
  out.push(Ln(G.circleOf(FY([-38, BLOCK.y, 160]), 2.4, 6, P, 32), { tone: "faint" }));
  out.push(k.faceTextSvg(k.sideMatrix([-24, BLOCK.y], 128, P, "right"), "500 cc", { size: 7, tone: "lo" }));
  return out.join("");
}

function head() {
  const out = [];
  const plan = slabPlan(HEAD.y);
  out.push(S(k.slabOf(plan, HEAD.z0, HEAD.z1 - HEAD.z0, P, 4, 0.6), { tone: "mid" }));
  out.push(cutFace(HEAD.y, HEAD.z0, HEAD.z1));
  out.push(D([-52, -12].flatMap((x) => [at([x, HEAD.y, HEAD.z0 + 8]), at([x, HEAD.y, HEAD.z1 - 8])]), { size: 0.5 }));
  return out.join("");
}

function cover() {
  const out = [];
  const plan = slabPlan(COVER.y);
  out.push(S(k.slabOf(plan, COVER.z0, COVER.z1 - COVER.z0, P, 4, 0.8), { tone: "mid", inner: Ln(k.sideSeam(plan, COVER.z0 + 6, P, 4), { tone: "faint" }) }));
  out.push(cutFace(COVER.y, COVER.z0, COVER.z1));
  out.push(Ln(k.planOutline({ x: BACK + 6, y: -COVER.y + 6, w: -BACK - 6 - 0.01, d: 2 * COVER.y - 12, r: 3 }, COVER.z1, P, 4), { tone: "faint" }));
  out.push(D([-50, -20].flatMap((x) => [at([x, COVER.y - 10, COVER.z1]), at([x, -COVER.y + 10, COVER.z1])]), { size: 0.5 }));
  // oil filler cap
  out.push(S(k.cylinder(-34, 52, 12, COVER.z1, 3, P, 40), { tone: "mid" }));
  out.push(S(k.cylinder(-34, 52, 10, COVER.z1 + 3, 6, P, 40, 0.5), { tone: "mid" }));
  out.push(Ln(k.knurl(-34, 52, 10, COVER.z1 + 3, COVER.z1 + 9, 30, P), { tone: "lo" }));
  return out.join("");
}

// The inside of the section: dark cavities, the curved back of the bore, oil in the pan.
function cavities() {
  const out = [`<g class="eng-cav">`];
  out.push(`<path class="eng-cav-edge" d="${openPath}"/>`);
  out.push(`<path class="eng-cav-fill" d="${openPath}"/>`);
  // back half of the bore, shaded by facing
  const steps = 36;
  const strips = [[], [], [], []];
  for (let i = 0; i < steps; i++) {
    const a0 = Math.PI / 2 + (i / steps) * Math.PI;
    const a1 = Math.PI / 2 + ((i + 1) / steps) * Math.PI;
    const am = (a0 + a1) / 2;
    const n = [-Math.cos(am), -Math.sin(am), 0];
    if (G.dot3(n, V) <= 0) continue;
    const tone = G.toneOf(n, P);
    const q = [[a0, 60], [a1, 60], [a1, E.DECK], [a0, E.DECK]].map(([a, z]) => at([E.BORE * Math.cos(a), E.BORE * Math.sin(a), z]));
    strips[Math.min(3, tone)].push(k.pathOf(q, true));
  }
  strips.forEach((list, i) => out.push(`<path class="eng-cav-s${i}" d="${list.join("")}"/>`));
  // the bore's bottom edge and the crank chamber's back wall
  out.push(Ln(k.pathOf(Array.from({ length: 25 }, (_, i) => { const a = Math.PI / 2 + (i / 24) * Math.PI; return at([E.BORE * Math.cos(a), E.BORE * Math.sin(a), 95]); })), { tone: "lo" }));
  // oil: the free surface at z = -96 back to the pan wall, and the cut face below it
  const oil = -96;
  out.push(`<path class="eng-oil-top" d="${k.pathOf([[0, -83, oil], [0, 83, oil], [-40, 83, oil], [-40, -83, oil]].map(at), true)}"/>`);
  out.push(`<path class="eng-oil" d="${k.pathOf([[0, -83, oil], [0, 83, oil], [0, 83, SUMP.z0 + 6], [0, -83, SUMP.z0 + 6]].map(at), true)}"/>`);
  out.push(Ln(k.pathOf([at([0, -83, oil]), at([0, 83, oil])]), { tone: "lo" }));
  // main bearing and cam bearing caps on the back wall
  out.push(S(G.disc(-40, -34, 36, FX([0, 0, 0]), P), { tone: "lo" }));
  out.push(S(G.disc(-40, -34, 27, FX([0, 0, 0]), P), { tone: "mid" }));
  for (const v of VALVES) {
    const cap = { x: -40, y: v.cam[1] - 22, w: 14, d: 44, r: 2 };
    out.push(S(k.slabOf(cap, COVER.z0, v.cam[2] + 18 - COVER.z0, P, 3, 0.4), { tone: "lo" }));
    out.push(D([at([-33, v.cam[1] - 15, v.cam[2] + 18]), at([-33, v.cam[1] + 15, v.cam[2] + 18])], { size: 0.5 }));
  }
  out.push("</g>");
  return out.join("");
}

// Spark plug, boot and coil on the cylinder axis.
const PLUG = FZ([0, 0, 0]);
function plug() {
  const out = [];
  out.push(S(G.disc(E.RIDGE - 3, E.RIDGE, 2.2, PLUG, P), { tone: "hi" }));
  out.push(S(G.disc(E.RIDGE, 258, 7, PLUG, P), { tone: "mid" }));
  out.push(Ln(Array.from({ length: 9 }, (_, i) => G.arcOf(PLUG, E.RIDGE + 3 + i * 2.2, 7, P)).join(""), { tone: "lo" }));
  const hex = Array.from({ length: 6 }, (_, i) => [Math.cos((i * Math.PI) / 3 + 0.3) * 9, Math.sin((i * Math.PI) / 3 + 0.3) * 9]);
  out.push(S(k.extrude(hex, 258, 9, P, { bevel: 0.4 }), { tone: "mid" }));
  const ins = [[267, 5.5], [270, 5.5, 1], [272, 4.8, 1], [274, 5.5, 1], [277, 4.8, 1], [279, 5.5, 1], [282, 4.8, 1], [284, 5.5, 1], [296, 5]];
  out.push(S(G.solidOf(ins, PLUG, P), { tone: "hi" }));
  out.push(S(G.solidOf([[296, 9], [300, 9.5, 1], [380, 9.5, 1], [392, 10]], PLUG, P), { tone: "lo" }));
  return out.join("");
}
function coil() {
  const out = [];
  const coil = { x: -18, y: -16, w: 36, d: 32, r: 4 };
  out.push(S(k.slabOf(coil, COVER.z1, 26, P, 5, 0.8), { tone: "mid", inner: Ln(k.sideSeam(coil, COVER.z1 + 8, P, 5), { tone: "faint" }) }));
  const plugIn = { x: -6, y: 16, w: 12, d: 9, r: 1.5 };
  out.push(S(k.slabOf(plugIn, COVER.z1 + 9, 12, P, 3, 0.4), { tone: "lo" }));
  out.push(D([at([-12, -10, COVER.z1 + 26]), at([12, 10, COVER.z1 + 26])], { size: 0.5 }));
  return out.join("");
}
const plugFront = [ENG.frontRound(PLUG, E.RIDGE - 3, 300, 10)].map(ENG.hullPath).join("");

// Intake: runner, injector on its fuel rail, throttle body and air box.
const RUN_Z = 272;
function intake() {
  const out = [];
  const box = { x: -56, y: 150, w: 100, d: 62, r: 8 };
  out.push(`<path class="iso-halo" d="${k.haloOf(box, 232, 4, P)}" style="opacity:.25"/>`);
  out.push(S(k.slabOf(box, 232, 80, P, 8, 1.2), { tone: "mid", inner: Ln(k.sideSeam(box, 286, P, 8), { tone: "lo" }) }));
  out.push(Ln(k.planOutline(k.insetPlan(box, 8), 312, P, 8), { tone: "faint" }));
  for (const x of [-30, 18]) out.push(S(k.slabOf({ x: x - 4, y: box.y + box.d, w: 8, d: 3, r: 1 }, 280, 12, P, 2), { tone: "lo" }));
  out.push(D(k.corners(k.insetPlan(box, 8), 6).map(([x, y]) => at([x, y, 312])), { size: 0.5 }));
  // snorkel on the air box top
  out.push(S(k.cylinder(-20, 181, 14, 312, 18, P, 48, 0.6), { tone: "mid" }));
  out.push(`<path class="eng-cav-fill" d="${G.circleOf(FZ([-20, 181, 330]), 0, 10.5, P, 48)}"/>`);
  out.push(Ln(G.circleOf(FZ([-20, 181, 330]), 0, 10.5, P, 48), { tone: "lo" }));
  // throttle body with its lever and sensor
  const TB = FY([0, 132, RUN_Z]);
  out.push(S(G.disc(0, 18, 22, TB, P), { tone: "mid" }));
  out.push(S(G.disc(18, 22, 25, TB, P), { tone: "mid" }));
  out.push(S(k.slabOf({ x: 20, y: 136, w: 10, d: 10, r: 2 }, RUN_Z - 6, 14, P, 3, 0.4), { tone: "lo" }));
  out.push(S(k.slabOf({ x: -8, y: 138, w: 16, d: 6, r: 1.5 }, RUN_Z + 20, 6, P, 3), { tone: "hi" }));
  // runner from the head flange to the throttle body
  const RN = FY([0, HEAD.y, RUN_Z]);
  out.push(S(G.disc(0, 4, 24, RN, P), { tone: "mid" }));
  out.push(D(G.dotsOf(RN, 4, 19, 4, P, { phase: Math.PI / 4, fade: [0.04, 0.42] }), { size: 0.5 }));
  out.push(S(G.disc(4, 50, 16, RN, P), { tone: "hi" }));
  // fuel rail on a bracket from the head, injector down into the runner
  out.push(S(k.slabOf({ x: -38, y: HEAD.y, w: 10, d: 18, r: 1 }, 300, 16, P, 2, 0.4), { tone: "lo" }));
  out.push(S(G.disc(-44, 6, 6.5, FX([0, 106, 323]), P), { tone: "mid" }));
  out.push(S(G.disc(6, 10, 7.5, FX([0, 106, 323]), P), { tone: "mid" }));
  const INJ = FZ([0, 106, 0]);
  out.push(S(G.solidOf([[RUN_Z + Math.sqrt(16 * 16 - 16), 4], [298, 4], [299, 5.5, 1], [312, 5.5, 1], [313, 6.5]], INJ, P), { tone: "hi" }));
  out.push(S(G.disc(313, 316.5, 6.5, INJ, P), { tone: "mid" }));
  return out.join("");
}

// Moving parts: one group whose content the page rebuilds every frame.
const first = ENG.frame(REST);
const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label:
    "A single-cylinder four-stroke petrol engine cut in half on a display stand. The crankshaft turns, the connecting rod drives the piston up and down the bore, a timing belt turns two camshafts at half crank speed, and each cam opens its valve: intake, compression, power when the spark plug fires, and exhaust.",
  body: [
    `<defs><clipPath id="eng-clip"><path d="${openPath}"/><path data-part="front" d="${first.front}"/></clipPath>`,
    `<clipPath id="eng-open"><path d="${openPath}"/></clipPath>`,
    `<clipPath id="eng-plug"><path d="${openPath}"/><path d="${plugFront}"/></clipPath></defs>`,
    `<g data-name="plate">${plate()}</g>`,
    `<g data-name="mount.back">${mount(-1)}</g>`,
    `<g data-name="exhaust">${exhaust()}</g>`,
    `<g data-part="belt">${first.belt}</g>`,
    `<g data-name="sump">${castings()}</g>`,
    `<g data-name="mount.front">${mount(1)}</g>`,
    `<g data-name="block">${block()}</g>`,
    `<g data-name="head">${head()}</g>`,
    `<g data-name="cover">${cover()}</g>`,
    `<g clip-path="url(#eng-open)">${cavities()}<path data-part="gas" class="eng-gas" d="${first.gas}"/></g>`,
    `<g clip-path="url(#eng-clip)" data-part="mech">${first.svg}</g>`,
    `<g data-name="plug" clip-path="url(#eng-plug)">${plug()}</g>`,
    `<g data-name="coil">${coil()}</g>`,
    `<circle data-part="spark" class="eng-spark" cx="${at([0, 0, E.RIDGE - 4])[0].toFixed(1)}" cy="${at([0, 0, E.RIDGE - 4])[1].toFixed(1)}" r="5"/>`,
    `<g data-name="intake">${intake()}</g>`,
  ],
});

// Colours are inherited custom properties so they also reach clones inside <use> (the printed sheets).
const CSS = `
.iso{--eng-cav:#080808;--eng-cut:#202020;--eng-s0:#060606;--eng-s1:#090909;--eng-s2:#0c0c0c;--eng-s3:#0f0f0f;--eng-oil:#1d1a12;--eng-oil-top:#26221a;--eng-gas:#ffa94d;--eng-gas-blend:screen;--eng-spark:#fff}
.iso[data-theme="light"]{--eng-cav:#cfcfca;--eng-cut:#ffffff;--eng-s0:#c2c2bd;--eng-s1:#c8c8c3;--eng-s2:#cecec9;--eng-s3:#d4d4cf;--eng-oil:#cfc6ae;--eng-oil-top:#ddd5bf;--eng-gas:#f08c2e;--eng-gas-blend:multiply;--eng-spark:#2a6cff}
.eng-cut{fill:var(--eng-cut)}
.eng-cav-fill{fill:var(--eng-cav)}
.eng-cav-edge{fill:none;stroke:var(--anatomy-lo);stroke-width:1.2px}
.eng-cav-s0{fill:var(--eng-s0)}.eng-cav-s1{fill:var(--eng-s1)}.eng-cav-s2{fill:var(--eng-s2)}.eng-cav-s3{fill:var(--eng-s3)}
.eng-oil{fill:var(--eng-oil)}.eng-oil-top{fill:var(--eng-oil-top)}
.eng-gas{fill:var(--eng-gas);opacity:0;mix-blend-mode:var(--eng-gas-blend)}
.eng-spark{fill:var(--eng-spark);opacity:0;filter:blur(1.5px)}
`;

const MODEL = readFileSync(join(HERE, "engine.mjs"), "utf8").replace(/^export /gm, "");
const latheSource = readFileSync(join(HERE, "..", "..", "kit", "lathe.mjs"), "utf8").replace(/^import .*$/m, "").replace(/^export /gm, "");
const latheScript = `const G = (() => {${latheSource}\nreturn { viewOf, frameAlong, frameOf, pointOf, disc, prismOf, circleOf, solidOf, ribsOf, hullOf, radialOf, dot3, add3, mul3, unit3, cross3 };})();\n`;
const LIVE = readFileSync(join(HERE, "live.js"), "utf8").replace("__DATA__", JSON.stringify({ P, REST }));

const body = `<style>${CSS}</style>` + k.plateHtml({
  fig: "Fig 1",
  title: "Four-stroke engine",
  hint: "Hover to turn the crank · ← → step",
  readout: `${strokeOf(REST)} · ${REST % 720}° · ${volume(REST).toFixed(0)} cc · ${pressure(REST).toFixed(0)} bar`,
  keys: [
    { mark: "lit", label: "Piston: the one part that turns pressure into motion" },
    { mark: "raised", label: "Valves and cams: the cams turn once per two crank turns" },
    { mark: "dim", label: "Cut faces of the castings, with the bore and ports open" },
  ],
  caption:
    `A ${E.SWEPT.toFixed(0)} cc cylinder (86 mm bore, 86 mm stroke, ${E.CR}:1 compression) cut in half. Two crank turns make one cycle. Intake: the piston falls with the intake valve open and draws in air and fuel. Compression: both valves shut and the charge is squeezed to a tenth of its volume. Power: the plug fires ${720 - E.SPARK - 360}° before top dead centre, pressure peaks near 43 bar and drives the piston down. Exhaust: the exhaust valve opens and the rising piston pushes the burnt gas out. The belt's crank pulley is half the size of the cam pulleys, so each valve opens once per cycle; the cams open the intake ${720 - E.IVO_TRUE}° before top dead centre and the exhaust ${540 - E.EVO_TRUE}° before bottom dead centre.`,
  body: `<div class="iso-stage" tabindex="0" role="slider" aria-label="Engine crank angle: arrow keys turn the crank 15 degrees" aria-valuemin="0" aria-valuemax="719" aria-valuenow="${REST}">${svg}</div>`,
});

const name = theme === "light" ? "four-stroke-engine-light.html" : "four-stroke-engine.html";
writeFileSync(join(HERE, name), k.pageHtml({ title: "Four-stroke engine", theme, body, script: kitScript() + latheScript + MODEL + LIVE }));
console.log("wrote", name, (svg.length / 1024).toFixed(0) + " KB svg,", (first.svg.length / 1024).toFixed(0) + " KB moving");
