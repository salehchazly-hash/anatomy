// look tests: one still per set, cast lined up in it. node render.js "test&sub=shore" still 1 out.png
import { play, V, cast, fig, pose, P, mix, staff, cam2, makeCup, makeStalk, curl } from '../lev.js';
import { buildShore, buildRuin, buildNest, buildBallast, buildEngine, buildTop, buildMid } from '../sets.js';
const line = (S, x0, y, z, ry = 0) => { const names = ['zayd', 'maryam', 'harith', 'safiya', 'captain', 'old', 'enforcer']; const fs = names.map((n, i) => { const f = cast(n); f.root.position.set(x0 + i * 0.95, y, z); f.root.rotation.y = ry; S.add(f); return f; }); fs[2].bandage.visible = true; const st = makeStalk(); st.position.set(0, 0.1, 0.2); fs[0].coil.add(st); return fs; };
const upd = fs => (S, u, k, X, t) => { fs().forEach((f, i) => { pose(f, mix(P.stand(t, i), i === 6 ? { eye: P.hard } : {})); if (f.pole) staff(f); }); };
const mk = (set, a, b, la, at) => { let fs; return { set, init(S) { fs = line(S, ...at); }, update(S, u, k, X, t) { upd(() => fs)(S, u, k, X, t); cam2(S.cam, k, a, b, la, la); } }; };
play({
  shore: { set: () => buildShore({ bugs: 60 }), init(S) { this.fs = line(S, -3, 0, -6, 0); S.focus(V(0, 0, -6)); }, update(S, u, k, X, t) { this.fs.forEach((f, i) => { f.root.position.y = S.ground(f.root.position.x, -6); pose(f, P.stand(t, i)); if (f.pole) staff(f); }); for (let i = 0; i < 60; i++) { const x = -20 + (i % 12) * 3.3, z = -26 + Math.floor(i / 12) * 3; S.bugs.userData.place(i, x, S.ground(x, z), z, 0.2, t * 9 + i); } S.bugs.userData.done(60); S.shipX(-40 + t * 2); S.hatches[0].userData.open(1); cam2(S.cam, k, V(4, 1.7, 6), V(5, 1.9, 7), V(0, 1.2, -8), V(0, 1.2, -8)); } },
  ship: { set: () => buildShore(), update(S, u, k, X, t) { S.shipX(-60); S.hatches[1].userData.open(1); cam2(S.cam, k, V(-30, 3, -8), V(-30, 3, -8), V(60, 8, 50), V(60, 8, 50)); } },
  dawn: { set: () => buildShore({ dawn: 1, green: 1, bugs: 300 }), init(S) { this.fs = line(S, -3, S.deckY, S.railZ + 0.8, Math.PI); S.focus(V(0, S.deckY, S.railZ)); }, update(S, u, k, X, t) { this.fs.forEach((f, i) => { pose(f, P.stand(t, i)); if (f.pole) staff(f); }); for (let i = 0; i < 300; i++) { const x = -60 + (i * 7.31) % 120, z = -3 - (i * 3.7) % 5; S.bugs.userData.place(i, x, S.ground(x, z), z, 0, t * 9 + i); } S.bugs.userData.done(300); S.swash(2); S.lids.forEach(l => l.rotation.x = 1.9); cam2(S.cam, k, V(6, S.deckY + 2.4, S.deckZ + 6), V(6, S.deckY + 2.4, S.deckZ + 6), V(0, S.deckY - 3, -30), V(0, S.deckY - 3, -30)); } },
  ruin: mk(() => buildRuin(), V(2.5, 1.7, 2.6), V(2.5, 1.7, 2.6), V(-0.5, 1.1, -1.2), [-3, 0, -0.3, 0.4]),
  nest: mk(() => buildNest(), V(1.5, 1.5, 3.6), V(1.5, 1.5, 3.6), V(0, 0.7, 0), [-2.6, 0.3, -1.2, 0.4]),
  ballast: mk(() => buildBallast(), V(1.5, 1.7, 9), V(1.5, 1.7, 9), V(0, 1.1, 0), [-3, 0.08, 3, 0]),
  engine: mk(() => buildEngine(), V(2, 3.2, 8), V(2, 3.2, 8), V(0, 1.8, -3), [-3, 0, 3, 0]),
  top: mk(() => buildTop(), V(3.5, 1.9, 4.2), V(3.5, 1.9, 4.2), V(0, 1.3, -2), [-3.4, 0, 0.6, 0.3]),
  top2: mk(() => buildTop(), V(3.5, 1.9, -3.6), V(3.5, 1.9, -3.6), V(-4, 1.4, 1.5), [-3.4, 0, 0.6, 2.6]),
  dine: mk(() => buildTop({ dine: 1 }), V(1, 2.4, 4.2), V(1, 2.4, 4.2), V(0, 1.1, -2), [-3.4, 0, -2.6, 0]),
  corridor: { set: () => buildMid('corridor'), init(S) { this.fs = line(S, -1, 0, -4, 0).slice(0, 3); }, update(S, u, k, X, t) { S.open(1); cam2(S.cam, k, V(0.6, 1.7, 5), V(0.6, 1.7, 5), V(0, 1.3, -6), V(0, 1.3, -6)); } },
  racks: mk(() => buildMid('racks'), V(2, 1.8, 9), V(2, 1.8, 9), V(0, 1.3, -2), [-3, 0, 1, 0]),
  stair: mk(() => buildMid('stair'), V(1.6, 2.2, 9), V(1.6, 2.2, 9), V(0, 2.2, -4), [-2, 0, 5.5, 0]),
  chart: mk(() => buildMid('chart'), V(-1.3, 1.6, 2.1), V(-1.3, 1.6, 2.1), V(0.9, 1.3, -1), [-1, 0, -0.6, 0.5]),
  airlock: mk(() => buildMid('airlock'), V(1.6, 1.7, 3.8), V(1.6, 1.7, 3.8), V(0, 1.2, -2), [-2, 0, -0.5, 0.2]),
});
