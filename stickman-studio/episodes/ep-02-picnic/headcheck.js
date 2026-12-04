// Halal dev check (3D): render frames in headless Chrome and assert that every head is still plain after the whole
// frame is drawn (three.js scene + captions + symbols): Stick's head disc stays ink (kind 'ink'), Dot's ink or his own teal hood (kind 'hood'), and
// Ember's body, which is his head, stays plain orange (kind 'orange': orange shades or shadow only), i.e. no prop,
// butterfly, leaf, sign, symbol or caption ever shows on a head. film.js publishes HEAD_DISCS each frame.
// Times: every 0.1 s, plus every frame where props pass near heads (the sign and sail 31.9-37 s, the stack,
// butterfly, fall and leaf 53-62 s, Ember's tumble 92.5-96 s). While Ember rolls or tumbles (56-58 s, 92.5-96 s) a black mark
// with his orange body on all four sides (his feet seen end-on) also counts as a hit: two such marks read as eyes. Heads under 7 px radius (14 px across, far figures in wide shots) are skipped: too small to show anything.
// Usage: CHROME_PATH=../../scripts/chrome-webgl.sh node headcheck.js [16:9|9:16]   (exit 1 on a hit)
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const fmt = process.argv[2] || '16:9';
const S = require('./score.js');
const set = new Set();
for (let t = 0; t < S.DURATION; t += 0.1) set.add(+t.toFixed(3));
for (const [a, b] of [[31.9, 37], [53, 62], [92.5, 96]]) for (let f = Math.round(a * S.FPS); f < b * S.FPS; f++) set.add(+(f / S.FPS).toFixed(4));
const times = [...set].sort((a, b) => a - b);
const html = fs.readFileSync('index.html', 'utf8').replace('</body>', `<pre id="r">pending</pre><script>
(function wait() {
  if (!window.READY) return setTimeout(wait, 50);
  const T = ${JSON.stringify(times)}, out = [], seen = { n: 0, lit: 0, frames: 0 }, cv = document.getElementById('c'), k = 0.5;
  for (const t of T) {
    window.renderAt(t, 'none', k);
    const x = cv.getContext('2d');
    { const a = x.getImageData(0, 0, cv.width, cv.height).data; let s = 0, c = 0; for (let i = 0; i < a.length; i += 4 * 97) { s += a[i] + a[i + 1] + a[i + 2]; c++; } seen.frames++; if (s / c / 3 > 90) seen.lit++; } // the WebGL picture really drew (sand/sky, not the black clear)
    for (const d of globalThis.HEAD_DISCS || []) {
      if (d.r < 7) continue; // a head under 14 px across (a far figure in a wide shot): nothing can read there
      const r = d.r * k, x0 = Math.round(d.c[0] * k - r), y0 = Math.round(d.c[1] * k - r), n = Math.max(1, Math.round(2 * r));
      // a head partly off the frame: test the part that shows
      const ax = Math.max(0, x0), ay = Math.max(0, y0), bx = Math.min(cv.width, x0 + n), by = Math.min(cv.height, y0 + n);
      if (bx - ax < 2 || by - ay < 2) continue; // wholly off frame
      const cw = bx - ax, px = x.getImageData(ax, ay, cw, by - ay).data;
      let bad = 0, tot = 0, marks = 0;
      for (let j = ay - y0; j < by - y0; j++) for (let i = ax - x0; i < bx - x0; i++) {
        if ((i - r) ** 2 + (j - r) ** 2 > r * r) continue;
        const o = ((j - (ay - y0)) * cw + (i - (ax - x0))) * 4; tot++;
        const R = px[o], G = px[o + 1], B = px[o + 2];
        const ink = Math.max(R, G, B) <= 95, teal = G > R + 40 && B > R + 25; // 'hood': Dot's head may show his own teal hood
        if (d.kind === 'orange' ? !(Math.max(R, G, B) < 70 || (R > G && G >= B && R - B > 40)) : !(ink || (d.kind === 'hood' && teal))) bad++;
      }
      if (d.kind === 'orange' && ((t >= 56 && t <= 58) || (t >= 92.5 && t <= 96))) { // black marks inside his orange body
        const orange = (i, j) => { if (i < 0 || j < 0 || i >= cw || j >= by - ay) return false; const o = (j * cw + i) * 4; return px[o] > px[o + 1] && px[o + 1] >= px[o + 2] && px[o] - px[o + 2] > 40; };
        const w = Math.max(3, Math.round(r * 0.6));
        for (let j = 0; j < by - ay; j++) for (let i = 0; i < cw; i++) {
          const o = (j * cw + i) * 4; if (Math.max(px[o], px[o + 1], px[o + 2]) >= 70) continue;
          const hit = (di, dj) => { for (let q = 1; q <= w; q++) if (orange(i + di * q, j + dj * q)) return true; return false; };
          if (hit(1, 0) && hit(-1, 0) && hit(0, 1) && hit(0, -1)) marks++;
        }
      }
      if (tot < 8) continue; // a sliver at the edge: too little shows to read
      seen.n++;
      if (bad / tot > 0.03 || marks >= 4) out.push({ t, who: d.who, frac: +Math.max(bad / tot, marks / tot).toFixed(2), marks });
    }
  }
  document.getElementById('r').textContent = 'RESULT' + JSON.stringify(out) + 'SEEN' + JSON.stringify(seen) + 'END';
})();
</script></body>`);
const file = path.join(__dirname, '.headcheck.html');
fs.writeFileSync(file, html);
(() => { try {
  const dom = execFileSync(process.env.CHROME_PATH || 'google-chrome', ['--headless=new', '--disable-gpu', '--no-sandbox', '--allow-file-access-from-files',
    '--virtual-time-budget=3600000', '--run-all-compositor-stages-before-draw', '--dump-dom', `file://${file}?format=${fmt}`], { maxBuffer: 1 << 28, timeout: 1800000, stdio: ['ignore', 'pipe', 'ignore'] }).toString();
  const m = /RESULT(\[.*?\])SEEN(\{.*?\})END/.exec(dom);
  if (!m) { console.log('headcheck: no result (page did not finish)'); process.exitCode = 2; return; }
  const hits = JSON.parse(m[1]);
  const seen = JSON.parse(m[2]);
  console.log(`headcheck ${fmt}: ${times.length} frames, ${seen.n} head discs checked (${seen.lit}/${seen.frames} frames lit), ${hits.length} hits`);
  // a blank or failed WebGL frame would pass silently: demand that the heads were actually drawn
  if (seen.n === 0 || seen.lit < seen.frames * 0.85) { console.log('headcheck: heads not drawn (WebGL blank?)'); process.exitCode = 2; return; }
  // hits grouped into runs per head (gap < 0.15 s), worst coverage in each
  const runs = [];
  for (const h of hits) { const r = runs.find((x) => x.who === h.who && h.t - x.b < 0.15); if (r) { r.b = h.t; r.n++; r.max = Math.max(r.max, h.frac); } else runs.push({ who: h.who, a: h.t, b: h.t, n: 1, max: h.frac }); }
  for (const r of runs) console.log(`  ${r.a.toFixed(2)}-${r.b.toFixed(2)} s  ${r.who}  ${r.n} frames, up to ${Math.round(r.max * 100)}% of the head disc covered`);
  process.exitCode = hits.length ? 1 : 0;
} finally { fs.rmSync(file, { force: true }); } })();
