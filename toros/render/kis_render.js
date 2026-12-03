// KIŞ SABAHI full video render: HTTP server + Playwright → ffmpeg
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.otf': 'font/otf', '.ttf': 'font/ttf',
};

const server = http.createServer((req, res) => {
  let fp = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (fp.endsWith('/')) fp += 'index.html';
  if (!fs.existsSync(fp)) { res.writeHead(404); return res.end('404'); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' });
  fs.createReadStream(fp).pipe(res);
});

server.listen(0, async () => {
  const port = server.address().port;
  const FPS = 60;
  const DUR = 59;
  const TOTAL = FPS * DUR; // 3540 frames
  const outPath = path.resolve(ROOT, 'out/kis_sabahi.mp4');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });

  console.log(`Server on port ${port}`);
  console.log(`Rendering ${TOTAL} frames (${DUR}s @ ${FPS}fps) → ${outPath}`);

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('console', m => { if (m.type() === 'error') console.log('[page]', m.text()); });
  page.on('pageerror', e => console.error('[pageerror]', e.message));

  await page.goto(`http://127.0.0.1:${port}/render/kis.html`);
  await page.evaluate(() => window.ready);
  console.log('Assets loaded, starting render…');

  const ff = spawn('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-f', 'image2pipe', '-framerate', String(FPS),
    '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '16',
    '-pix_fmt', 'yuv420p', '-r', String(FPS),
    outPath,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });

  const t0 = Date.now();
  for (let f = 0; f < TOTAL; f++) {
    const t = f / FPS;
    const b64 = await page.evaluate(t => {
      window.render(t);
      return document.getElementById('c').toDataURL('image/jpeg', 0.95).split(',')[1];
    }, t);
    const buf = Buffer.from(b64, 'base64');
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (f % 300 === 0) {
      const elapsed = ((Date.now() - t0) / 1000).toFixed(0);
      const pct = ((f / TOTAL) * 100).toFixed(1);
      const eta = f > 0 ? (((Date.now() - t0) / f) * (TOTAL - f) / 1000).toFixed(0) : '?';
      console.log(`frame ${f}/${TOTAL} (${pct}%) ${elapsed}s elapsed, ETA ${eta}s`);
    }
  }

  ff.stdin.end();
  await new Promise(r => ff.on('close', r));

  const elapsed = ((Date.now() - t0) / 1000).toFixed(0);
  console.log(`Done! ${elapsed}s total → ${outPath}`);

  await browser.close();
  server.close();
});
