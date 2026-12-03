const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const MIME = {'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.otf':'font/otf'};

const server = http.createServer((req, res) => {
  let fp = path.join(ROOT, decodeURIComponent(req.url));
  if (fp.endsWith('/')) fp += 'index.html';
  if (!fs.existsSync(fp)) { res.writeHead(404); return res.end('404'); }
  res.writeHead(200, {'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream'});
  fs.createReadStream(fp).pipe(res);
});

server.listen(0, async () => {
  const port = server.address().port;
  console.log('Server on port', port);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('console', m => console.log('[page]', m.text()));
  page.on('pageerror', e => console.error('[pageerror]', e.message));
  await page.goto(`http://127.0.0.1:${port}/render/kis.html`);
  await page.evaluate(() => window.ready);
  const outDir = path.resolve(ROOT, 'out/kis_preview');
  fs.mkdirSync(outDir, { recursive: true });
  // sample one frame from each of the 11 scenes
  for (const t of [1, 3, 7, 9, 13, 15, 19, 20, 24, 26, 30, 31, 36, 38, 42, 44, 48, 50, 53, 54, 57, 58]) {
    const b64 = await page.evaluate(t => { window.render(t); return document.getElementById('c').toDataURL('image/png').split(',')[1]; }, t);
    const fp = path.join(outDir, `t${t.toFixed(1)}.png`);
    fs.writeFileSync(fp, Buffer.from(b64, 'base64'));
    console.log('Saved', fp);
  }
  await browser.close();
  server.close();
  console.log('Done');
});
