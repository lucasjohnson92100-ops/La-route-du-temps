// Rend les références (nos vignettes + Léa, Maman, Papa) en PNG 512x512. Un fichier déjà présent n'est jamais réécrit.
// Depuis la racine : python3 -m http.server 8765 &, puis NODE_PATH=$(npm root -g) node tests-ia/references.js
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const pg = await b.newPage({ viewport: { width: 512, height: 512 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  const out = 'tests-ia/references/';
  const shot = async (svg, name) => {
    if (fs.existsSync(out + name)) return;
    await pg.setContent(`<html><body style="margin:0;background:#f4e8c8;width:512px;height:512px;display:flex;align-items:center;justify-content:center">${svg}</body></html>`);
    await pg.evaluate(() => { const s = document.querySelector('svg'); s.setAttribute('width', 460); s.setAttribute('height', 460); });
    await pg.screenshot({ path: out + name, clip: { x: 0, y: 0, width: 512, height: 512 } });
  };
  for (const v of ['berceau', 'maison', 'chapelle', 'voilier', 'chiot', 'premiers-pas']) await shot(fs.readFileSync('vignettes/' + v + '.svg', 'utf8'), 'style-' + v + '.png');
  const page2 = await b.newPage();
  page2.on('pageerror', e => errs.push(e.message));
  await page2.goto('http://localhost:8765/index.html'); await page2.waitForTimeout(800);
  const svgs = await page2.evaluate(() => { const [lea, maman, papa] = SAMPLE().people; return { lea: personThumb(lea, '2025-06-12'), maman: personThumb(maman), papa: personThumb(papa) }; });
  for (const [k, s] of Object.entries(svgs)) await shot(s, 'perso-' + k + '.png');
  console.log('errors:', errs);
  await b.close();
})();
