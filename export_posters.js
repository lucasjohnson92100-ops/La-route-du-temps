// Exporte des affiches d'exemple en SVG autonomes (assets/), à partir du moteur de dessin d'index.html.
// Usage : NODE_PATH=$(npm root -g) node export_posters.js [--routes] [--style=aquarelle]   (Chromium via Playwright)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = __dirname;
const routes = process.argv.includes('--routes');
const server = http.createServer((req, res) => fs.readFile(path.join(root, decodeURIComponent(req.url.split('?')[0]) === '/' ? 'index.html' : decodeURIComponent(req.url.split('?')[0])), (e, b) => { res.writeHead(e ? 404 : 200); res.end(b); })).listen(0, async () => {
  let browser;
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    await page.goto(`http://localhost:${server.address().port}/`, { waitUntil: 'domcontentloaded' });
    if (routes) {
      const draw = process.argv.find(arg => arg.startsWith('--style='))?.slice(8) || 'aquarelle';
      const illustrated = await page.evaluate(style => {
        if (!Toiles.drawings.includes(style)) throw Error('Style inconnu');
        return Object.fromEntries(Toiles.keys.map(key => [key, Toiles.example(key, style)]));
      }, draw);
      const folder = path.join(root, 'assets', 'routes');
      for (const [key, svg] of Object.entries(illustrated)) {
        await page.evaluate(async (markup) => {
          const sheet = document.createElement('div');
          sheet.id = 'export-sheet';
          sheet.style.width = '480px';
          sheet.innerHTML = markup;
          sheet.firstElementChild.setAttribute('width', '480');
          sheet.firstElementChild.style.display = 'block';
          document.body.replaceChildren(sheet);
          await Promise.all([...sheet.querySelectorAll('image')].map((element) => {
            const image = new Image();
            image.src = element.getAttribute('href');
            return image.decode();
          }));
          await document.fonts.ready;
        }, svg);
        const poster = page.locator('#export-sheet > svg');
        await poster.screenshot({ path: path.join(folder, `modele-${key}.jpg`), quality: 90 });
      }
      console.log(Object.keys(illustrated).join(', '));
      return;
    }
    const out = await page.evaluate(() => {
      const r = {};
      for (const k of Object.keys(TPL)) r['affiche-' + k] = poster(example(k), { intro: true });
      const t = { ...example('anniversaire'), format: 'toise', title: 'Le chemin de Jade', names: 'Jade', start: '2018-05-04', end: '2026-05-04',
        events: [['2019-06-01', 'Premiers pas', 'steps'], ['2021-09-01', "Entrée à l'école", 'school'], ['2023-07-10', 'Premier voyage', 'ship'], ['2025-05-04', 'Le chiot Pistache', 'puppy']].map(([date, title, icon]) => ({ date, title, icon, a: {} })),
        measures: [{ date: '2020-05-04', cm: 92 }, { date: '2022-05-04', cm: 108 }, { date: '2024-05-04', cm: 121 }] };
      r.toise = poster(t, { intro: true });
      return r;
    });
    for (const [k, svg] of Object.entries(out)) fs.writeFileSync(path.join(root, 'assets', k + '.svg'), svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" '));
    console.log(Object.keys(out).join(', '));
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    server.close();
  }
});
