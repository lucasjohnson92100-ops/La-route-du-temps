// Planches de dessins en noir et blanc, trait fin, rendues par le moteur de dessin du site (aucune IA, aucun quota).
// Depuis la racine : NODE_PATH=$(npm root -g) node planches/rendre_planches.js [rayon d'amincissement des vignettes, 0.5 par défaut] [--couleur]
// --couleur : les mêmes planches avec les couleurs du site (papier parchemin, encre sépia, lavis) → planche-couleur-*.png
// (les personnages ont des traits plus fins à l'origine : amincissement de 0.22 seulement)
// Sorties : planches/planche-*.png (noir et blanc) ou planche-couleur-*.png (3000 × 4000 px, à imprimer en 30 × 40 cm à 250 dpi).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2), couleur = args.includes('--couleur'), thinVig = args.find((a) => /^[\d.]+$/.test(a)) || '0.5', thinPers = '0.22';
const PAGES = ['vignettes', 'personnages', 'coiffures-barbes', 'tenues'];
(async () => {
  const b = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined }); const errs = [];
  const pg = await b.newPage({ viewport: { width: 1000, height: 1333 }, deviceScaleFactor: 3 });
  pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await pg.goto('file://' + path.resolve(__dirname, '../index.html')); await pg.waitForTimeout(600);
  for (const nom of PAGES) {
    await pg.evaluate(([nom, thin, couleur]) => {
      const INK = couleur ? '#5a432b' : '#1a1816', PAPER = couleur ? '#f6ecd2' : '#ffffff';
      // trait noir seul : le lavis clair disparaît, le tracé est aminci
      const filter = `<svg width="0" height="0" style="position:absolute"><defs><filter id="fin" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 .1 0 0 0 0 .1 0 0 0 0 .1 -.2125 -.7154 -.0721 0 1"/><feComponentTransfer result="l"><feFuncA type="table" tableValues="0 0 .1 1 1 1"/></feComponentTransfer><feComposite in="l" in2="SourceAlpha" operator="in" result="c"/><feMorphology in="c" operator="erode" radius="${thin}"/></filter></defs></svg>`;
      let n = 0;
      const cell = (inner, vb, label, w = 200) => `<figure style="margin:0;text-align:center;width:${w}px"><svg viewBox="${vb}" style="width:${w}px;display:block"><g${couleur ? '' : ' filter="url(#fin)"'}>${inner}</g></svg><figcaption>${label}</figcaption></figure>`;
      const lum = (h) => (0.2125 * parseInt(h.slice(1, 3), 16) + 0.7154 * parseInt(h.slice(3, 5), 16) + 0.0721 * parseInt(h.slice(5, 7), 16)) / 255;
      const inked = (svg) => couleur ? svg : svg.replace(/stroke="(#[0-9a-fA-F]{6})" stroke-opacity="([^"]*)" stroke-width="([\d.]+)"/g, (m, c, o, w) => (lum(c) < 0.72 && +w <= 2.1 ? `stroke="${INK}" stroke-opacity="${o}" stroke-width="${w}"` : m)); // traits fins teintés (cheveux, sourcils…) : en encre ; les mèches épaisses restent des aplats clairs
      const dm = couleur ? { skin: 's2', haircolor: 'brun', top: 'bleu', bottom: 'gris', shoecolor: 'marron' } : { skin: 's1', haircolor: 'gris', top: 'blanc', bottom: 'gris', shoecolor: 'gris' };
      const dw = couleur ? { skin: 's2', haircolor: 'chatain', top: 'rose', bottom: 'gris', shoecolor: 'marron' } : dm;
      const man = (a, cat = 'adulte') => inked(personBody(newPerson({ sex: 'Masculin', ...dm, ...a }), cat, 'p' + n++ + '-', INK, PAPER));
      const wom = (a, cat = 'adulte') => inked(personBody(newPerson({ sex: 'Féminin', ...dw, ...a }), cat, 'p' + n++ + '-', INK, PAPER));
      const grid = (cells, cols, gap = 14) => `<div style="display:grid;grid-template-columns:repeat(${cols},auto);gap:${gap}px 6px;justify-content:center">${cells.join('')}</div>`;
      const section = (t, body) => `<h2>${t}</h2>${body}`;
      let title = '', body = '';
      if (nom === 'vignettes') {
        title = 'Les vignettes';
        body = grid(Object.keys(VIG).map((k, i) => cell(tint(VIG[k].body, 'v' + i + '-', INK, PAPER, []), '0 0 240 240', VIG[k].label, 226)), 4, 70);
      } else if (nom === 'personnages') {
        title = 'Les personnages, à chaque âge';
        const ages = [['bebe', 'Bébé'], ['enfant', 'Enfant'], ['ado', 'Adolescent·e'], ['adulte', 'Adulte'], ['senior', 'Senior']];
        body = section('Elle', grid(ages.map(([c, l]) => cell(wom({ hairstyle: 'Longs', topkind: 'Pull', outfit: 'Jupe', shoes: 'Bottines' }, c), '0 0 240 240', l, 176)), 5))
          + section('Lui', grid(ages.map(([c, l]) => cell(man({ hairstyle: 'Courts', topkind: 'Chemise', outfit: 'Pantalon', shoes: 'Ville', beard: c === 'adulte' || c === 'senior' ? 'Courte' : 'Non' }, c), '0 0 240 240', l, 176)), 5))
          + section('Ensemble', grid([cell(wom({ hairstyle: 'Chignon', topkind: 'Veste', outfit: 'Robe longue' }), '0 0 240 240', 'Maman', 190), cell(man({ hairstyle: 'Raie sur le côté', beard: 'Moustache guidon', topkind: 'Costume' }), '0 0 240 240', 'Papa', 190), cell(man({ hairstyle: 'Dreadlocks', topkind: 'Sweat à capuche', outfit: 'Jogging', shoes: 'Baskets' }, 'ado'), '0 0 240 240', 'Grand frère', 190), cell(wom({ hairstyle: 'Couettes', topkind: 'Marinière', outfit: 'Salopette', shoes: 'Baskets' }, 'enfant'), '0 0 240 240', 'Petite sœur', 190)], 4))
          + section("La famille d'exemple du site", grid(SAMPLE().people.map((q) => (couleur ? q : { ...q, a: { ...q.a, haircolor: 'gris', top: 'blanc', bottom: 'gris', shoecolor: 'gris' } })).map((p) => cell(inked(personBody(p, catAt(p, '2025-06-08') || 'adulte', 'p' + n++ + '-', INK, PAPER)), '0 0 240 240', p.a.name + ' · ' + p.a.link, 215)), 3));
      } else if (nom === 'coiffures-barbes') {
        title = 'Coiffures et barbes';
        const H = ['Très courts', 'En brosse', 'Courts', 'Raie sur le côté', 'Coupe garçonne', 'Carré court', 'Mi-longs', 'Longs', 'Ondulés', 'Bouclés', 'Frisés', 'Dreadlocks', 'Tresses', 'Natte', 'Couettes', 'Queue de cheval', 'Chignon', 'Dégarni', 'Chauve'];
        const BE = ['Non', 'Trois jours', 'Courte', 'Longue', 'Collier de barbe', 'Favoris', 'Bouc', 'Moustache', 'Moustache guidon'];
        body = section('Coiffures', grid(H.map((h) => cell(wom({ hairstyle: h }), '60 14 120 104', h, 152)), 5, 8))
          + section('Barbes et moustaches', grid(BE.map((x) => cell(man({ beard: x, hairstyle: 'Courts' }), '70 18 100 90', x, 152)), 5, 8));
      } else {
        title = 'Tenues';
        const T = ['Pull', 'Col roulé', 'Marinière', 'T-shirt', 'Débardeur', 'Polo', 'Chemise', 'Gilet', 'Veste', 'Costume', 'Sweat à capuche', 'Doudoune', 'Manteau'];
        const B = ['Pantalon', 'Jean', 'Jogging', 'Short', 'Salopette', 'Jupe', 'Jupe longue', 'Robe', 'Robe longue'];
        const C = ['Baskets', 'Bottines', 'Bottes', 'Ville', 'Escarpins', 'Sandales'];
        body = section('Hauts', grid(T.map((x, i) => cell(man({ topkind: x, hairstyle: 'Courts', ...(couleur && { top: DRESSY[(i * 3 + 2) % DRESSY.length] }) }), '48 46 144 126', x, 150)), 6, 10))
          + section('Bas', grid(B.map((x, i) => cell(wom({ outfit: x, hairstyle: 'Mi-longs', ...(couleur && { top: DRESSY[(i * 2 + 1) % DRESSY.length], bottom: DRESSY[(i * 2 + 1) % DRESSY.length] }) }), '20 92 200 130', x, 168)), 5, 10))
          + section('Chaussures', grid(C.map((x, i) => cell(wom({ shoes: x, outfit: 'Jupe', hairstyle: 'Courts', ...(couleur && { shoecolor: ['marron', 'noir', 'blanc', 'rouge', 'bleu', 'jaune'][i] }) }), '70 160 100 56', x, 140)), 6, 10));
      }
      document.body.className = '';
      document.body.innerHTML = `${filter}<style>@font-face{font-family:Fell;src:url(tests-ia/polices/IMFellEnglish-Regular.ttf)}@font-face{font-family:Fell;font-style:italic;src:url(tests-ia/polices/IMFellEnglish-Italic.ttf)}
        body{margin:0;background:${PAPER};color:${INK};font-family:Fell,serif}.pl{box-sizing:border-box;width:1000px;height:1333px;padding:56px 44px;border:1px solid ${INK};outline:1px solid ${INK};outline-offset:-10px;background:${PAPER};overflow:hidden}
        h1{font-weight:400;font-size:44px;text-align:center;margin:0 0 6px}.sub{text-align:center;font-style:italic;font-size:17px;margin-bottom:26px}h2{font-weight:400;font-style:italic;font-size:24px;margin:22px 0 10px;border-bottom:.6px solid ${INK};padding-bottom:3px}
        figcaption{font-size:15px;margin-top:2px}</style><div class="pl"><h1>${title}</h1><div class="sub">La route du temps · ${couleur ? 'dessins en couleur' : 'dessins au trait fin'}</div>${body}</div>`;
    }, [nom, nom === 'vignettes' ? thinVig : thinPers, couleur]);
    await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(400);
    await pg.locator('.pl').screenshot({ path: path.join(__dirname, `planche-${couleur ? 'couleur-' : ''}${nom}.png`) });
    console.log('planche-' + (couleur ? 'couleur-' : '') + nom + '.png');
  }
  console.log('erreurs', errs); await b.close();
})();
