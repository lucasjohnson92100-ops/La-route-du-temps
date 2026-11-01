// Rend l'affiche de l'exemple « dessiné par IA » (SAMPLE_IA) en PNG 1800 x 2400, à partir d'index.html et des images de assets/ia/.
// Usage : NODE_PATH=$(npm root -g) node outils/rendre_affiche_ia.js sortie.png   (Chromium via Playwright, CHROMIUM pour son chemin)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = process.argv[2] || 'affiche-ia.png';
const types = { '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.js': 'text/javascript' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(req.url.split('?')[0]) === '/' ? 'index.html' : decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(f, (e, b) => { res.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); res.end(b); });
}).listen(0, async () => {
  const base = `http://localhost:${server.address().port}/`;
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
  const p = await b.newPage({ viewport: { width: 900, height: 1200 }, deviceScaleFactor: 3 });
  await p.goto(base, { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(800);
  const svg = await p.evaluate(() => { S = SAMPLE_IA(); return poster(S, { intro: false }); });
  await p.setContent(`<base href="${base}"><body style="margin:0;background:#fff"><div id="w" style="width:600px">${svg}</div></body>`);
  await p.waitForFunction(() => [...document.images].every((i) => i.complete), { timeout: 5000 }).catch(() => {});
  await p.waitForTimeout(1200);
  await p.locator('#w').screenshot({ path: out });
  console.log('affiche enregistrée :', out);
  await b.close(); server.close();
});
