// Halal dev check (3D): render every frame in headless Chrome and assert that every Stick/Dot head disc is still
// plain ink after the whole frame is drawn (three.js scene + captions + symbols), i.e. nothing (spray, hood, hand,
// symbol or caption) shows on a head. film.js publishes HEAD_DISCS: each head sphere projected to the screen.
// Usage: CHROME_PATH=../../scripts/chrome-webgl.sh node headcheck.js [16:9|9:16]   (exit 1 on a hit)
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const fmt = process.argv[2] || '16:9';
const S = require('./score.js');
const times = [];
for (let f = 0; f < S.DURATION * S.FPS; f++) times.push(+(f / S.FPS).toFixed(4));
const html = fs.readFileSync('index.html', 'utf8').replace('</body>', `<pre id="r">pending</pre><script>
(function wait() {
  if (!window.READY) return setTimeout(wait, 50);
  const T = ${JSON.stringify(times)}, out = [], seen = { n: 0, lit: 0, frames: 0 }, cv = document.getElementById('c'), k = 0.5;
  for (const t of T) {
    window.renderAt(t, 'none', k);
    const x = cv.getContext('2d');
    { const a = x.getImageData(0, 0, cv.width, cv.height).data; let s = 0, c = 0; for (let i = 0; i < a.length; i += 4 * 97) { s += a[i] + a[i + 1] + a[i + 2]; c++; } seen.frames++; if (s / c / 3 > 90) seen.lit++; } // the WebGL picture really drew (sand/sky, not the black clear)
    for (const d of globalThis.HEAD_DISCS || []) {
      const r = d.r * k, x0 = Math.round(d.c[0] * k - r), y0 = Math.round(d.c[1] * k - r), n = Math.max(1, Math.round(2 * r));
      if (x0 < 0 || y0 < 0 || x0 + n > cv.width || y0 + n > cv.height) continue; // off frame
      const px = x.getImageData(x0, y0, n, n).data;
      let bad = 0, tot = 0;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        if ((i - r) ** 2 + (j - r) ** 2 > r * r) continue;
        const o = (j * n + i) * 4; tot++;
        if (Math.max(px[o], px[o + 1], px[o + 2]) > 95) bad++;
      }
      seen.n++;
      if (bad / tot > 0.03) out.push({ t, who: d.who, frac: +(bad / tot).toFixed(2) });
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
  for (const h of hits.slice(0, 60)) console.log(`  ${h.t.toFixed(3)} s  ${h.who}  ${Math.round(h.frac * 100)}% of the head disc covered`);
  process.exitCode = hits.length ? 1 : 0;
} finally { fs.rmSync(file, { force: true }); } })();
