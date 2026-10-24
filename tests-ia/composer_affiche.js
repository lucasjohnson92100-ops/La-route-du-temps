// Pose les objets détourés de resultats-objets/detoure/ sur l'affiche de Léa (à la place de nos vignettes) et capture les deux versions.
// Depuis la racine : NODE_PATH=$(npm root -g) node tests-ia/composer_affiche.js
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const pg = await b.newPage({ viewport: { width: 1300, height: 1000 }, deviceScaleFactor: 2 });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('file://' + process.cwd() + '/index.html'); await pg.waitForTimeout(1500);
  const map = { cradle: 'berceau', ship: 'voilier', puppy: 'chiot', house: 'maison', steps: 'premiers-pas', chapel: 'chapelle' };
  const data = Object.fromEntries(Object.entries(map).map(([k, f]) => [k, 'data:image/png;base64,' + fs.readFileSync(`tests-ia/resultats-objets/detoure/${f}.png`).toString('base64')]));
  for (const [mode, out] of [['ia', 'affiche-objets-ia'], ['actuel', 'affiche-actuelle']]) {
    if (mode === 'actuel') { await pg.reload(); await pg.waitForTimeout(1500); }
    await pg.evaluate(([data, mode]) => {
      if (mode === 'ia') for (const [k, u] of Object.entries(data)) VIG[k].body = `<image href="${u}" x="0" y="0" width="240" height="240"/>`;
      S = SAMPLE(); S.step = 6; S.maxStep = 6; renderJourney(); update({});
    }, [data, mode]);
    await pg.waitForTimeout(3000);
    await (await pg.$('#poster')).screenshot({ path: `tests-ia/resultats-objets/${out}.png` });
  }
  console.log('erreurs', errs); await b.close();
})();
