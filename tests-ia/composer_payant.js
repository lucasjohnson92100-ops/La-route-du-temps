// Affiche de Léa : objets générés (Lucid Origin) + personnages de Nano Banana Pro (fiche + « Maman porte Léa »).
// Depuis la racine : NODE_PATH=$(npm root -g) node tests-ia/composer_payant.js. Sans « Papa porte Léa » (limite du compte), Papa est dessiné seul.
const { chromium } = require('playwright'); const fs = require('fs');
const uri = (f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
const size = (f) => { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const pg = await b.newPage({ viewport: { width: 1300, height: 1000 }, deviceScaleFactor: 2 });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('file://' + process.cwd() + '/index.html'); await pg.waitForTimeout(1500);
  const objets = { cradle: 'berceau', ship: 'voilier', puppy: 'chiot', house: 'maison', steps: 'premiers-pas', chapel: 'chapelle' };
  const O = Object.fromEntries(Object.entries(objets).map(([k, f]) => [k, uri(`tests-ia/resultats-objets/detoure/${f}.png`)]));
  const P = Object.fromEntries(['maman', 'papa', 'lea-bebe', 'maman-porte-lea'].map((k) => { const f = `tests-ia/resultats-payant/detoure/${k}.png`; return [k, { u: uri(f), wh: size(f) }]; }));
  await pg.evaluate(([O, P]) => {
    for (const [k, u] of Object.entries(O)) VIG[k].body = `<image href="${u}" x="0" y="0" width="240" height="240"/>`;
    personBody = (p, cat, pre, ink, paper, o = {}) => { // personnage généré : même image partout, pieds en bas de la case
      const n = (p.a.name || '').toLowerCase(), key = o.carry ? `${n}-porte-lea` : n === 'léa' ? 'lea-bebe' : n;
      const im = P[key] || P[n]; if (!im) return '';
      const h = key === 'lea-bebe' && P[key] ? 80 : 226, w = (h * im.wh[0]) / im.wh[1];
      return `<image href="${im.u}" x="${120 - w / 2}" y="${232 - h}" width="${w}" height="${h}"/>`;
    };
    S = SAMPLE(); S.step = 6; S.maxStep = 6; renderJourney(); update({});
  }, [O, P]);
  await pg.waitForTimeout(3000);
  await (await pg.$('#poster')).screenshot({ path: 'tests-ia/resultats-payant/affiche-payant.png' });
  console.log('erreurs', errs); await b.close();
})();
