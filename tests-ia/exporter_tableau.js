// Exporte le prompt du tableau complet tel que le site le construit (créateur d'avatar + souvenirs + style + format).
// Depuis la racine : NODE_PATH=$(npm root -g) node tests-ia/exporter_tableau.js [etat.json] [sortie.json]
//   - etat.json : état d'une commande (l'objet S du site) ; sans lui, la famille d'exemple du site (Léa, Maman, Papa)
//   - sortie : tests-ia/prompts/famille-exemple.json par défaut ; à passer ensuite à tests-ia/tableau_gemini.py
// Le même fichier s'obtient sur le site, étape « Style et finition », bouton « Télécharger le prompt et les textes ».
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const [etat, sortie = 'tests-ia/prompts/famille-exemple.json'] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined });
  const pg = await b.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('file://' + path.resolve(__dirname, '../index.html')); await pg.waitForTimeout(500);
  const spec = await pg.evaluate((st) => { S = st ? { ...blank(), ...st } : SAMPLE(); return tableauSpec(S); }, etat ? JSON.parse(fs.readFileSync(etat, 'utf8')) : null);
  await b.close();
  if (errs.length) { console.error(errs); process.exit(1); }
  fs.writeFileSync(sortie, JSON.stringify(spec, null, 2) + '\n'); console.log('écrit :', sortie, `(${spec.aspect}, style ${spec.style}, ${spec.textes.souvenirs.length} souvenirs)`);
})();
