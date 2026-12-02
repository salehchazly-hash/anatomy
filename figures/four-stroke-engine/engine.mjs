// The engine model and every part that moves. Pure: the build and the page both
// call makeEngine(k, G, P), so the drawing at rest and in motion come from one source.
// World units are millimetres: crank axis along x at the origin, cylinder up z.

export const E = {
  R: 43, // crank throw (stroke 86)
  L: 143, // connecting rod, centre to centre
  BORE: 43, // bore radius (86 mm)
  PR: 42.4, // piston radius
  CROWN: 32, // wrist pin to crown
  SKIRT: 30, // wrist pin to skirt bottom
  DECK: 219,
  RIDGE: 219 + 43 * Math.tan((20 * Math.PI) / 180),
  TILT: (20 * Math.PI) / 180,
  SEAT_Y: 21.5,
  CAM_S: 128, // seat to cam centre along the valve axis
  BASE: 16, // cam base circle
  CR: 10, // compression ratio
  IVO: 710, IVC: 220, EVO: 500, EVC: 10, SPARK: 348,
  LIFT_I: 9.5, LIFT_E: 9,
  VR_I: 16, VR_E: 14,
};
E.SEAT_Z = E.DECK + E.SEAT_Y * Math.tan(E.TILT);
E.AREA = (Math.PI * 4.3 * 4.3) / 10; // cc per mm of piston travel
E.SWEPT = E.AREA * 2 * E.R; // 499.6 cc
E.CLEAR = E.SWEPT / (E.CR - 1);

const RAD = Math.PI / 180;
const wrap = (deg) => ((deg % 720) + 720) % 720;
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export const pinOf = (deg) => [E.R * Math.sin(deg * RAD), E.R * Math.cos(deg * RAD)];
export function wristZ(deg) {
  const [y, z] = pinOf(deg);
  return z + Math.sqrt(E.L * E.L - y * y);
}
export const volume = (deg) => E.CLEAR + E.AREA * (E.R + E.L - wristZ(deg));

// Designed valve lift over the crank cycle (sin² ramp across the open window).
function designLift(deg, open, close, most) {
  const span = wrap(close - open);
  const d = wrap(deg - open);
  return d < span ? most * Math.sin((Math.PI * d) / span) ** 2 : 0;
}

export const VALVES = ["intake", "exhaust"].map((kind) => {
  const side = kind === "intake" ? 1 : -1;
  const axis = [0, side * Math.sin(E.TILT), Math.cos(E.TILT)];
  const seat = [0, side * E.SEAT_Y, E.SEAT_Z];
  const cam = [0, seat[1] + axis[1] * E.CAM_S, seat[2] + axis[2] * E.CAM_S];
  const follow = Math.atan2(-axis[1], -axis[2]); // body angle convention: (y, z) = (sin, cos)
  const most = kind === "intake" ? E.LIFT_I : E.LIFT_E;
  const [open, close] = kind === "intake" ? [E.IVO, E.IVC] : [E.EVO, E.EVC];
  // Cam profile: the radius facing the follower at crank angle θ is base + designed lift.
  const N = 180;
  const profile = Array.from({ length: N }, (_, i) => {
    const psi = (i / N) * Math.PI * 2;
    const rho = E.BASE + designLift((2 * (follow - psi)) / RAD, open, close, most);
    return [rho * Math.sin(psi), rho * Math.cos(psi)];
  });
  // True lift: how far the drawn lobe pushes a flat bucket along the valve axis.
  const lift = Array.from({ length: 720 }, (_, deg) => {
    const turn = (deg * RAD) / 2;
    const c = Math.cos(turn), s = Math.sin(turn);
    let reach = -Infinity;
    for (const [y, z] of profile) {
      const wy = y * c + z * s; // rotate body angle by +turn in the (sin, cos) convention
      const wz = -y * s + z * c;
      reach = Math.max(reach, -(wy * axis[1] + wz * axis[2]));
    }
    return Math.max(0, reach - E.BASE);
  });
  return { kind, side, axis, seat, cam, profile, lift, most, radius: kind === "intake" ? E.VR_I : E.VR_E };
});

// Timing as the drawn cams really give it (the flat bucket opens earlier than the design ramp).
const edges = (v) => {
  const out = [];
  for (let d = 0; d < 720; d++) if ((v.lift[d] > 0.2) !== (v.lift[(d + 719) % 720] > 0.2)) out.push(d);
  return out; // [close, open] in crank order
};
[E.IVC_TRUE, E.IVO_TRUE] = edges(VALVES[0]);
[E.EVC_TRUE, E.EVO_TRUE] = edges(VALVES[1]);

export function liftAt(valve, deg) {
  const d = wrap(deg);
  const i = Math.floor(d);
  const f = d - i;
  return valve.lift[i] * (1 - f) + valve.lift[(i + 1) % 720] * f;
}

export function strokeOf(deg) {
  return ["Intake", "Compression", "Power", "Exhaust"][Math.floor(wrap(deg) / 180)];
}

// A plain Otto-cycle pressure trace: part throttle, polytropic 1.3, burn 348°–385°.
export function burnOf(deg) {
  const d = wrap(deg);
  return d < 300 ? 0 : smooth(E.SPARK, 386, d);
}
export function pressure(deg) {
  const d = wrap(deg);
  const v = volume(d);
  const inlet = 0.9;
  if (d < E.IVC_TRUE) return d < 30 ? inlet + 0.2 * (1 - smooth(0, 30, d)) : inlet;
  if (d < E.EVO_TRUE) {
    const comp = inlet * (volume(E.IVC_TRUE) / v) ** 1.3;
    return comp * (1 + 3 * burnOf(d));
  }
  const blow = inlet * (volume(E.IVC_TRUE) / volume(E.EVO_TRUE)) ** 1.3 * 4;
  if (d < 560) return blow + (1.12 - blow) * smooth(E.EVO_TRUE, 560, d);
  return d < 700 ? 1.12 : 1.12 + (inlet + 0.2 - 1.12) * smooth(700, 720, d);
}

export function makeEngine(k, G, P) {
  const V = G.viewOf(P);
  const at = (p) => k.iso(p, P);
  const S = (paths, style) => k.solidSvg(paths, style);
  const Ln = (d, style) => k.lineSvg(d, style);
  const FX = (o) => G.frameOf(o, [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  const ring = (cy, cz, r, n = 48, from = 0, to = Math.PI * 2) =>
    Array.from({ length: n }, (_, i) => {
      const a = from + ((to - from) * i) / (n - (to - from >= Math.PI * 2 - 1e-6 ? 0 : 1));
      return [cy + r * Math.sin(a), cz + r * Math.cos(a)];
    });
  const hull2 = (points) => G.hullOf(points);
  const hullPath = (points3) => k.pathOf(hull2(points3.map(at)), true);
  // Points of the part of a z-axis-like round part that lies in front of the cut (x ≥ 0).
  const frontRound = (F, s0, s1, r) => {
    const out = [];
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      for (const s of [s0, s1]) {
        const p = G.pointOf(F, s, r, a);
        if (p[0] >= -1e-6) out.push(p);
      }
    }
    for (const s of [s0, s1]) {
      // where the rim crosses the cut plane
      for (const sign of [1, -1]) {
        const p = G.add3(G.add3(F.o, G.mul3(F.a, s)), G.mul3(G.unit3(G.cross3(F.a, [1, 0, 0])), sign * r));
        out.push(p);
      }
    }
    return out;
  };
  const prismFront = (polygon, x1) => polygon.flatMap(([y, z]) => [[0, y, z], [x1, y, z]]);

  function crank(deg) {
    const [py, pz] = pinOf(deg);
    const t = deg * RAD;
    const web = hull2([
      ...ring(py, pz, 30, 32),
      ...ring(0, 0, 32, 32),
      ...ring(0, 0, 60, 24, t + Math.PI - 1.15, t + Math.PI + 1.15),
    ]);
    const W = FX([0, 0, 0]);
    let svg = S(G.prismOf(W, web, -34, -14, P), { tone: "mid" });
    // balance drillings on the counterweight face
    const cw = [-Math.sin(t) * 44, -Math.cos(t) * 44];
    const side = [Math.cos(t), -Math.sin(t)];
    svg += Ln([-1, 1].map((s) => G.circleOf(FX([-14, cw[0] + side[0] * 14 * s, cw[1] + side[1] * 14 * s]), 0, 4.5, P, 20)).join(""), { tone: "lo" });
    svg += Ln(G.circleOf(FX([-14, 0, 0]), 0, 26, P, 48), { tone: "faint" });
    svg += S(G.disc(-14, 11, 21, FX([0, py, pz]), P), { tone: "hi" });
    return { svg, front: [] };
  }

  function rod(deg) {
    const [py, pz] = pinOf(deg);
    const zp = wristZ(deg);
    const shape = hull2([...ring(py, pz, 33, 40), ...ring(0, zp, 15, 24)]);
    let svg = S(G.prismOf(FX([0, 0, 0]), shape, -11, 11, P), { tone: "hi" });
    // I-beam channel, split line and cap bolts, all on the front face x = 11
    const dir = [-py / Math.hypot(-py, zp - pz), (zp - pz) / Math.hypot(-py, zp - pz)];
    const nrm = [dir[1], -dir[0]];
    const on = (along, across) => at([11, py + dir[0] * along + nrm[0] * across, pz + dir[1] * along + nrm[1] * across]);
    const L = Math.hypot(-py, zp - pz);
    svg += Ln(k.pathOf([on(40, -8), on(L - 26, -5), on(L - 26, 5), on(40, 8)], true), { tone: "faint" });
    svg += Ln(k.pathOf([on(6, -33), on(6, 33)]), { tone: "lo" });
    svg += k.dotsSvg([on(1, -24), on(1, 24)], { size: 0.7, tone: "mid" });
    svg += Ln(G.circleOf(FX([11, 0, zp]), 0, 8, P, 24), { tone: "lo" });
    svg += S(G.disc(11, 14, 21, FX([0, py, pz]), P), { tone: "hi" });
    svg += Ln(G.circleOf(FX([14, py, pz]), 0, 3, P, 16), { tone: "lo" });
    return { svg, front: [prismFront(shape, 11), frontRound(FX([0, py, pz]), 0, 14, 21)] };
  }

  function piston(deg) {
    const zp = wristZ(deg);
    const z0 = zp - E.SKIRT;
    const z1 = zp + E.CROWN;
    let svg = S(k.cylinder(0, 0, E.PR, z0, z1 - z0, P, 72, 0.8), { tone: "hi", lit: true, crease: "lo" });
    svg += Ln([5, 9.5, 14].map((d) => k.sideArc(0, 0, E.PR, z1 - d, P, 48)).join(""), { tone: "lo" });
    svg += Ln(k.ring(0, 0, E.PR - 6, z1, P, 64), { tone: "faint" });
    const F = G.frameOf([0, 0, zp], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
    svg += Ln(G.circleOf(F, Math.sqrt(E.PR * E.PR - 100), 10, P, 28), { tone: "mid" });
    svg += Ln(G.circleOf(F, Math.sqrt(E.PR * E.PR - 49), 6.2, P, 24), { tone: "lo" });
    const Fz = G.frameOf([0, 0, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
    return { svg, front: [frontRound(Fz, z0, z1, E.PR)] };
  }

  function spring(F, s0, s1, r, turns) {
    const back = [];
    const front = [];
    const n = turns * 20;
    let run = null;
    let side = null;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const a = t * turns * Math.PI * 2;
      const p = G.pointOf(F, s0 + (s1 - s0) * t, r, a);
      const facing = G.dot3(G.radialOf(F, a), V) > 0;
      if (facing !== side) {
        if (run) (side ? front : back).push(run);
        run = run ? [run[run.length - 1]] : [];
        side = facing;
      }
      run.push(at(p));
    }
    (side ? front : back).push(run);
    const draw = (list, tone) => `<g style="stroke-width:1.5px">${Ln(list.map((pts) => k.pathOf(pts)).join(""), { tone })}</g>`;
    return { back: draw(back, "lo"), front: draw(front, "mid") };
  }

  function valve(v, deg) {
    const d = liftAt(v, deg);
    const F = G.frameAlong(G.add3(v.seat, G.mul3(v.axis, -d)), v.axis);
    const Fs = G.frameAlong(v.seat, v.axis);
    const R = v.radius;
    const coil = spring(Fs, 66, 92 - d, 10, 5.5);
    let svg = coil.back;
    // stem first, then the head over it: one lathe would hull the pair into a cone
    svg += S(G.disc(17, 95, 3.2, F, P), { tone: "hi" });
    svg += S(G.solidOf([[0, R], [1.8, R], [3.6, R - 3.4, 1], [7, 7.5, 1], [12, 4.4, 1], [17.5, 3.2]], F, P), { tone: "hi" });
    svg += S(G.disc(64, 66, 12.5, Fs, P), { tone: "mid" });
    svg += coil.front;
    svg += S(G.disc(92, 95, 11, F, P), { tone: "mid" });
    svg += S(G.disc(96, 112, 14, F, P), { tone: "hi" });
    svg += Ln(G.circleOf(F, 112, 10, P, 32), { tone: "faint" });
    return { svg, front: [frontRound(F, 0, 95, R), frontRound(F, 96, 112, 14)] };
  }

  function cam(v, deg) {
    const turn = (deg * RAD) / 2;
    const c = Math.cos(turn), s = Math.sin(turn);
    const lobe = hull2(v.profile.map(([y, z]) => [y * c + z * s, -y * s + z * c]));
    const F = FX([0, v.cam[1], v.cam[2]]);
    let svg = S(G.disc(-24, -6, 11, F, P), { tone: "mid" });
    svg += S(G.prismOf(F, lobe, -6, 6, P), { tone: "hi" });
    svg += Ln(G.circleOf(F, 6, E.BASE - 3, P, 48), { tone: "faint" });
    svg += S(G.disc(6, 16, 11, F, P), { tone: "mid" });
    // a keyway mark on the shaft end turns with the cam
    const key = [Math.sin(turn) * 7, Math.cos(turn) * 7];
    svg += Ln(k.pathOf([at([16, v.cam[1], v.cam[2]]), at([16, v.cam[1] + key[0], v.cam[2] + key[1]])]), { tone: "hi" });
    svg += k.dotsSvg([at([16, v.cam[1], v.cam[2]])], { size: 0.6, tone: "hi" });
    return { svg, front: [prismFront(lobe.map(([y, z]) => [y + v.cam[1], z + v.cam[2]]), 6), frontRound(F, 6, 16, 11)] };
  }

  // Timing drive behind the engine: the crank pulley has half the cam pulleys' radius,
  // so the cams turn once for every two crank turns.
  const BELT_X = -97;
  const PULLEYS = [
    { y: 0, z: 0, r: 20, rate: 1 },
    ...VALVES.map((v) => ({ y: v.cam[1], z: v.cam[2], r: 40, rate: 0.5 })),
  ];
  function pulleys(deg) {
    let svg = "";
    for (const p of [...PULLEYS].sort((a, b) => G.dot3([0, a.y, a.z], V) - G.dot3([0, b.y, b.z], V))) {
      const F = FX([BELT_X, p.y, p.z]);
      const turn = deg * RAD * p.rate;
      svg += S(G.disc(-6, 6, p.r, F, P), { tone: "mid" });
      svg += k.fadedSvg(G.ribsOf(F, -6, 6, p.r, p.r > 30 ? 60 : 30, P, { phase: turn, fade: [0.1, 0.55] }), { tone: "lo" });
      svg += Ln(G.circleOf(F, 6, p.r - 4, P, 64) + G.circleOf(F, 6, p.r * 0.32, P, 32), { tone: "faint" });
      if (p.r > 30) {
        const holes = [0, 1, 2, 3, 4].map((i) => {
          const a = turn + (i / 5) * Math.PI * 2;
          return G.circleOf(FX([BELT_X, p.y + Math.sin(a) * 23, p.z + Math.cos(a) * 23]), 6, 7, P, 24);
        });
        svg += Ln(holes.join(""), { tone: "lo" });
      }
      const mark = [Math.sin(turn) * (p.r - 4), Math.cos(turn) * (p.r - 4)];
      svg += k.dotsSvg([at([BELT_X + 6, p.y + mark[0], p.z + mark[1]])], { size: 0.9, tone: "hi" });
    }
    return svg;
  }

  function gas(deg) {
    const crown = wristZ(deg) + E.CROWN;
    const pts = [[-43, crown], [43, crown], [43, E.DECK], [0, E.RIDGE], [-43, E.DECK]];
    return k.pathOf(pts.map(([y, z]) => at([0, y, z])), true);
  }

  function frame(deg) {
    const parts = [crank(deg), rod(deg), piston(deg), ...VALVES.map((v) => valve(v, deg)), ...VALVES.map((v) => cam(v, deg))];
    return {
      svg: parts.map((p, i) => `<g data-name="${["crank", "rod", "piston", "valve.intake", "valve.exhaust", "cam.intake", "cam.exhaust"][i]}">${p.svg}</g>`).join(""),
      front: parts.flatMap((p) => p.front).map(hullPath).join(""),
      belt: pulleys(deg),
      gas: gas(deg),
    };
  }

  return { frame, gas, PULLEYS, BELT_X, frontRound, hullPath, FX, ring };
}
