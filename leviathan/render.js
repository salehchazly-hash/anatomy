// usage: node render.js <shot> still <t> <out.png>
//        node render.js <shot> video <t0> <t1> <out.mp4> [fps]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const ROOT = __dirname;
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
(async () => {
  const [shot, mode, ...rest] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.error('[page]', m.text().slice(0, 300)); });
  p.on('pageerror', e => console.error('[pageerror]', e.message));
  await p.route('http://ll.local/**', r => { const u = new URL(r.request().url()); const f = path.join(ROOT, decodeURIComponent(u.pathname)); if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ status: 200, body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); });
  await p.goto('http://ll.local/www/index.html?shot=' + shot);
  await p.waitForFunction(() => window.READY || window.ERR, null, { timeout: 120000 });
  const err = await p.evaluate(() => window.ERR); if (err) { console.error(err); process.exit(1); }
  if (mode === 'still') {
    const [t, out] = rest; const t0 = Date.now();
    await p.evaluate(t => window.renderAt(t), +t); console.error('frame ms', Date.now() - t0);
    await p.screenshot({ path: out }); await b.close(); return;
  }
  const [a, z, out, fpsS] = rest; const fps = +(fpsS || 24); const n = Math.round((+z - +a) * fps);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const T0 = Date.now();
  for (let i = 0; i < n; i++) {
    const t = +a + i / fps;
    const url = await p.evaluate(t => { window.renderAt(t); return document.getElementById('c').toDataURL('image/jpeg', 0.94); }, t);
    if (!ff.stdin.write(Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 24 === 0) console.error(`${shot} ${i}/${n} ${((Date.now() - T0) / (i + 1)).toFixed(0)}ms/f`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
