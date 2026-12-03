// Halal dev check: render frames in headless Chrome and assert that every Stick/Dot head disc is still plain
// ink after the whole frame is drawn, i.e. no prop, creature, shell, symbol or caption is drawn on a head.
// Times: every frame 100–110 s, every 0.1 s elsewhere. Usage: node headcheck.js [16:9|9:16]   (exit 1 on a hit)
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const fmt = process.argv[2] || '16:9';
const S = require('./score.js');
const times = [];
for (let t = 0; t < 100; t += 0.1) times.push(+t.toFixed(3));
for (let f = 100 * S.FPS; f < 110 * S.FPS; f++) times.push(+(f / S.FPS).toFixed(4));
const html = fs.readFileSync('index.html', 'utf8').replace('</body>', `<pre id="r">pending</pre><script>
(function wait() {
  if (!window.READY) return setTimeout(wait, 50);
  const T = ${JSON.stringify(times)}, out = [], cv = document.getElementById('c'), k = 0.5;
  for (const t of T) {
    window.renderAt(t, 'none', k);
    const x = cv.getContext('2d');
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
      if (bad / tot > 0.03) out.push({ t, who: d.who, frac: +(bad / tot).toFixed(2) });
    }
  }
  document.getElementById('r').textContent = 'RESULT' + JSON.stringify(out);
})();
</script></body>`);
const file = path.join(__dirname, '.headcheck.html');
fs.writeFileSync(file, html);
(() => { try {
  const dom = execFileSync(process.env.CHROME_PATH || 'google-chrome', ['--headless=new', '--disable-gpu', '--no-sandbox', '--allow-file-access-from-files',
    '--virtual-time-budget=3600000', '--run-all-compositor-stages-before-draw', '--dump-dom', `file://${file}?format=${fmt}`], { maxBuffer: 1 << 28, timeout: 1800000, stdio: ['ignore', 'pipe', 'ignore'] }).toString();
  const m = /RESULT(\[.*?\])/.exec(dom);
  if (!m) { console.log('headcheck: no result (page did not finish)'); process.exitCode = 2; return; }
  const hits = JSON.parse(m[1]);
  console.log(`headcheck ${fmt}: ${times.length} frames, ${hits.length} hits`);
  for (const h of hits.slice(0, 60)) console.log(`  ${h.t.toFixed(3)} s  ${h.who}  ${Math.round(h.frac * 100)}% of the head disc covered`);
  process.exitCode = hits.length ? 1 : 0;
} finally { fs.rmSync(file, { force: true }); } })();
