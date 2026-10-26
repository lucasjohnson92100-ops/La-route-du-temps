// Affiche de Léa où chaque souvenir est un tableau complet (famille comprise) : les dessins sont remplacés par les PNG
// d'un dossier (nommés comme les icônes : cradle, chapel, ship, puppy, house, steps) et aucun personnage n'est ajouté par le code.
// Depuis la racine : NODE_PATH=$(npm root -g) node tests-ia/composer_scenes.js <dossier des tableaux> <image de sortie>
const { chromium } = require('playwright'); const fs = require('fs');
const [dir, outFile] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const pg = await b.newPage({ viewport: { width: 1300, height: 1000 }, deviceScaleFactor: 2 });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('file://' + process.cwd() + '/index.html'); await pg.waitForTimeout(1500);
  const T = {};
  for (const k of ['cradle', 'chapel', 'ship', 'puppy', 'house', 'steps']) { const f = `${dir}/${k}.png`; if (fs.existsSync(f)) T[k] = 'data:image/png;base64,' + fs.readFileSync(f).toString('base64'); }
  await pg.evaluate((T) => {
    for (const [k, u] of Object.entries(T)) VIG[k].body = `<image href="${u}" x="0" y="0" width="240" height="240"/>`;
    S = SAMPLE(); S.events.forEach((e) => { if (T[e.icon]) e.people = []; }); // la famille est déjà dans le tableau
    S.step = 6; S.maxStep = 6; renderJourney(); update({});
  }, T);
  await pg.waitForTimeout(3000);
  await (await pg.$('#poster')).screenshot({ path: outFile });
  console.log('affiche :', outFile, 'tableaux :', Object.keys(T).length, 'erreurs', errs); await b.close();
})();
