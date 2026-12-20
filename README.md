# La route du temps

Affiches illustrées et toises de croissance personnalisées : une route relie deux dates, avec un petit dessin pour chaque souvenir.

**Mise en ligne (Netlify)** : importer ce dépôt, sans dossier de base ni commande de construction ; dossier publié `.`, fonctions `functions`. Activer la détection des formulaires (Forms) pour recevoir les inscriptions de `precommande.html`.

Maquette d'une affiche illustrée : une route relie une date de début à une date de fin, et chaque souvenir est dessiné le long du chemin. Style visé : carte ancienne douce.

- `index.html` : page unique (HTML, CSS, JS) avec le parcours en 7 étapes (occasion, pour qui, dates, personnages, format, souvenirs, style et commande) et l'aperçu de l'affiche en direct.
- `functions/order.js` : réception des commandes (à relier à e-mail, base de données et paiement).

Les dessins de l'affiche sont les vignettes de `vignettes/` (11 pour l'instant : naissance, premiers pas, voyage, mariage, animal, maison, anniversaire, diplôme, concert, amour, école). `python3 vignettes/build.py` régénère les fichiers SVG, la planche `vignettes.html` et la copie des dessins dans `index.html` (entre les repères `VIGNETTES:BEGIN/END`). Pour ajouter un dessin : une fonction dans `build.py`, puis relancer le script. La génération par IA reste à tester pour les événements sur mesure.

Capacité selon le format (un souvenir tous les 58 unités de route, 1 cm = 20 unités, donc textes et dessins gardent la même taille réelle) :
21 × 30 cm : 4 souvenirs · 30 × 40 cm : 7 · 50 × 70 cm : 18. Le format est choisi avant les souvenirs ; le calcul est dans `maxEvents()`.

Personnalisation par souvenir : chaque souvenir peut être détaillé par des questions (communes : qui, où, ambiance, détail à ne pas oublier ; propres au dessin : par exemple nom et pelage de l'animal, destination et transport, parfum du gâteau). Les réponses servent à deux choses : recolorer le dessin dans l'aperçu (`recolor()`), et rédiger un brief + un texte (`brief()`) transmis à l'illustrateur ou au modèle d'images, dont le résultat est relu avant impression. Les questions sont dans `SPECIFIC` et `COMMON` (`index.html`).

L’étape facultative **Personnages** accepte jusqu’à six adultes avec leur accord et trois personnages par souvenir. Le choix du style reste celui de l’affiche. Les personnages des anciens brouillons restent consultables.

Chaque série accepte une à quatre photos de 24 Mo chacune au maximum. Deux vues ou plus aident à conserver la ressemblance. Sur chaque photo, sélectionnez un prénom et repérez les deux yeux puis la bouche. Utilisez **+ Personne** pour repérer les autres visages. Le repérage est manuel. Le site ne cherche pas à identifier les personnes automatiquement.

Les photos entières restent en mémoire le temps du repérage. Les recadrages individuels restent disponibles dans l’onglet jusqu’au rechargement. Vérifiez chaque vue, notamment les personnes voisines qui n’ont pas été repérées. Seuls les dessins validés sont enregistrés avec le brouillon. Le fichier téléchargé contient des données personnelles et doit rester privé.

Toise de croissance (format `toise`, 30 × 100 cm, 59 € indicatifs) : la route monte à droite d'une règle graduée de 50 à 140 cm (à accrocher à 50 cm du sol), jusqu'à 12 souvenirs ; les tailles déjà mesurées (date + cm) sont imprimées sur la règle avec l'âge de l'enfant. Saisie à l'étape Format.

Modèles par type d'événement (`TPL` dans `index.html`) : Nuit étoilée (naissance : étoiles, nuages, lune, route en pointillés), Deux chemins (couple : deux routes qui se rejoignent, cœurs et fleurs), Les années (anniversaire : bornes des âges placées selon les dates, ballons, guirlande de fanions), Vers le grand jour (mariage : colombes, coins fleuris, arche à l'arrivée), Carte au trésor (autre : sentier pointillé, montagnes, vagues, rose des vents, croix finale). Le modèle suit l'occasion et peut être changé à l'étape Style ; la galerie de l'accueil montre un exemple de chacun.

Animations (motion design) : l'affiche se dessine (route tracée, souvenirs et arbres qui apparaissent quand la route passe, petit cœur voyageur sur l'affiche d'accueil), chaque nouveau souvenir « pousse » sur l'aperçu, transitions orientées entre étapes, frise d'étapes cliquable, retour visuel sur chaque choix, jauges de détails animées, inclinaison de l'affiche sous la souris, apparition au défilement, confettis à la commande. Tout est désactivé si le système demande de réduire les animations.

Ordre et sens : les souvenirs sont rangés par date (ceux sans date restent à la fin, le rangement se fait quand on quitte le champ date, jamais pendant la frappe). Le premier est posé au départ de la route et les suivants s'échelonnent jusqu'à l'arrivée. La route peut monter (départ en bas) ou descendre (départ en haut) : choix à l'étape Style, `dir` dans l'état ; la toise monte toujours.

Dates de naissance : une date n'est retenue que si elle est complète et comprise entre 1900 et aujourd'hui (`plausible()`), sinon la saisie au clavier de l'année (« 0002 », « 0020 »…) transformait la personne en senior.

Les textes et les dates sont écrits par le code, jamais par une IA d'images.

Test local : `python3 -m http.server 8000`, puis http://localhost:8000/ (créateur) et http://localhost:8000/precommande.html.

## Dossier d’illustration avec ChatGPT

1. Vérifiez les visages à l’étape **Personnages** puis validez. Dans **Vos portraits**, préparez le ZIP des références ou la planche JPEG après avoir confirmé les autorisations. Le lien direct `/#photo` donne aussi accès aux portraits.
2. Joignez le fichier et la consigne à une conversation ChatGPT. Le site prépare les recadrages, les codes et la direction artistique. ChatGPT réalise les dessins. Dans **Importer**, collez un portrait ou choisissez les dessins nommés `P01.png`, `P02.png` et vérifiez les correspondances. Les codes suivent l’ordre des personnages au moment de l’export.
3. Sélectionnez les personnes dans chaque souvenir. À l’étape 7, préparez le dossier complet de l’affiche. Pour créer les scènes dans ChatGPT à partir des portraits approuvés, les photos sont facultatives et exclues par défaut. Le lien `/#dossier` permet d’ouvrir un dossier complet à part.
4. Transférez manuellement le ZIP et la consigne dans ChatGPT. Faites valider les portraits `P01`, `P02`, puis utilisez-les pour dessiner les souvenirs `S01`, `S02` dans l’ordre chronologique. Les codes correspondent à cette exportation. Gardez ce dossier si vous modifiez le parcours.
5. Dans **Dessins**, collez une image ou importez les fichiers PNG, JPEG ou WebP, seuls ou par lot. Vérifiez les correspondances avant validation. Enregistrez le nouveau ZIP dans **Dossier**, puis téléchargez le PNG dans **Affiche**.

Le configurateur ne transmet aucune photo à un service d’IA. Les dessins validés d’un brouillon local sont enregistrés dans IndexedDB sur cet appareil. Un ZIP reçu reste en mémoire uniquement, jusqu’à sa fermeture. Gardez une copie du ZIP de travail à chaque validation. Son import restaure une vue pour illustrer et exporter le tableau, sans modifier le formulaire d’origine.

`archive.js` lit les fichiers ZIP avec ou sans compression Deflate et écrit des archives sans compression. `dossier.js` prépare les consignes, contrôle les données, intègre les dessins et exporte l’image. Pour vérifier ce parcours, exécutez `node outils/test_dossier.cjs` et `node outils/test_groupes.cjs`.

## Page de précommande

`precommande.html` : page pour tester la demande et le prix avant le lancement (produits et prix envisagés, galerie des modèles, formulaire : e-mail, occasion, produits, prix jugé juste pour un 30 × 40, échéance, consentement).

- En ligne (Netlify) : le formulaire est un formulaire Netlify Forms (`data-netlify="true"`, anti-robot `bot-field`). Activer la détection des formulaires dans les réglages du site Netlify ; les réponses arrivent dans l'onglet Formulaires.
- En artefact claude.ai : les réponses vont dans la base de l'artefact (`precommandes/<id de la personne>`), et un tableau des résultats n'est visible que par le propriétaire. Seules les personnes de l'organisation peuvent y écrire : pour le public, utiliser la version Netlify.
- Les affiches de la page viennent de `assets/`, régénérés par `export_posters.js` (`NODE_PATH=$(npm root -g) node export_posters.js`) après un changement du dessin.
- `python3 build_artifact.py` fabrique l'artefact claude.ai en **page unique** (créateur + précommande, deux vues : adresse de l'artefact et `#precommande`) ; `python3 build_artifact.py index.html` ou `precommande.html` fabrique une seule page. Sur Netlify, ce sont deux pages reliées entre elles (`index.html`, `precommande.html`).
- Droits à déclarer à la publication de l'artefact : `downloads`, `user`, et `db` avec les règles `precommandes` (lecture `admin`, écriture `owner`) et `precommandes/{self}` (lecture et écriture `interact`).

## Historique de la fusion

Fusion avec la version publiée de l'artefact (style de dessin, avatar détaillé, parcours plus clair, prompt du tableau complet) : `index.html` contient désormais ces ajouts et les correctifs d'ordre, de sens et de date de naissance. L'artefact est fabriqué à partir de ce fichier (`build_artifact.py`) : toujours modifier `index.html` dans le dépôt, puis republier, pour éviter que deux versions divergent.

## Style « Crayon de papier, fait main »

Sixième style de dessin (`DRAW.crayon`) : graphite gris très fin, sans aucune couleur, trait qui tremble, hachures et grain de papier. Dans l'aperçu, c'est un filtre SVG appliqué à nos vignettes et à nos personnages (`drawFilter`, `drawTheme`) ; dans le prompt d'IA, c'est la description détaillée de `POSTER_STYLE.crayon`.

Exemple complet : `exemples/premier-anniversaire-crayon.md` (prompt de la première année d'un bébé, 7 souvenirs, 3 personnages, 30 × 40 cm) et `exemples/premier-anniversaire-crayon-apercu.png` (rendu par le moteur du site, pas par une IA).
Le prompt est celui de `tableauSpec()` ; les réponses libres du client (en français) doivent être traduites en anglais avant l'envoi au modèle d'images.

## Générer une affiche par IA

- `outils/generer_cloudflare.py` : FLUX.2 dev sur Cloudflare Workers AI, quota gratuit (quelques images par jour). Prompt court (moins de 2 000 caractères) : `exemples/premier-anniversaire-crayon-prompt-flux.txt`.
- `outils/generer_gemini.py` : Gemini 3 Pro Image, demande la facturation Google. Prompt complet : `exemples/premier-anniversaire-crayon-prompt-complet.txt`.
- Résultats de la première année de Léa en crayon : `exemples/premier-anniversaire-crayon-flux-essai1.png` et `essai2.png`.

Constat : une seule génération de l'affiche entière ne tient pas le nombre de scènes (6 ou 8 vignettes au lieu de 7) et dessine parfois des couleurs. Piste retenue : une image par souvenir, avec les mêmes personnages décrits, assemblées ensuite par le site, qui pose les textes.

### Vignettes IA, une par souvenir

`outils/generer_vignettes.py` génère les 7 vignettes de la première année de Léa avec Leonardo Phoenix 1.0 (Cloudflare Workers AI) ; résultats dans `exemples/vignettes-ia/` (planche : `planche.png`). Enseignements : décrire seulement les personnages présents dans chaque scène, ne mettre ni titre ni date dans la scène (le modèle les écrit), ne pas nommer de couleurs pour les vêtements dans un style sans couleur.

### Assembler des dessins IA sur la route

Un souvenir peut porter un dessin fourni (`e.img`, chemin ou adresse d'une image) : il remplace la vignette vectorielle et les personnages du site, et se pose en mode « produit » sur le papier (`mix-blend-mode: multiply`). Préparer les images avec `outils/preparer_vignettes.py` (recadrage du cercle, extérieur transparent, niveaux de gris, papier ramené au blanc). L'exemple `SAMPLE_IA()` (bouton « Voir un exemple dessiné par IA » sur l'accueil) assemble les 7 vignettes de `assets/ia/` ; rendu final : `exemples/premiere-annee-lea-affiche-crayon-ia.png`.

## Ancien parcours « Dessiner ce souvenir » (désactivé dans le configurateur)

Dans l'étape « Souvenirs », chaque souvenir déplié a un bloc **Dessin de ce souvenir** : le bouton envoie la scène (en anglais, tirée du brief : personnages, détails, éléments du décor ; jamais de photo, de nom, de titre ni de date) à `POST /api/dessiner`, puis le navigateur nettoie l'image (papier → blanc, bords fondus, gris seuls pour les styles sans couleur) et la pose sur la route. « Revenir à la vignette » remet le dessin vectoriel.

- Serveur : `functions/dessiner.mjs` (Netlify Function v2, Leonardo Phoenix sur Cloudflare Workers AI). Les consignes de style et le prompt négatif sont côté serveur ; le client n'envoie que la scène et la clé du style.
- Variables d'environnement Netlify : `CLOUDFLARE_API_TOKEN` (permission Workers AI), `CLOUDFLARE_ACCOUNT_ID`. Facultatives : `DESSIN_OFF=1` (coupe la génération), `ALLOWED_ORIGINS` (liste d'origines séparées par des virgules).
- Garde-fous : 12 requêtes par minute et par IP (`config.rateLimit`), 12 essais par visite côté page, 10 000 neurones gratuits par jour côté Cloudflare. Phoenix peut dépasser 10 s : prévoir une fonction avec délai étendu si Netlify coupe (le serveur abandonne à 24 s).
- Hors du site publié (ouverture du fichier, artefact claude.ai) le bouton répond que le dessin n'est disponible que sur le site publié.
- Les images générées ne sont pas gardées dans le brouillon du navigateur (trop lourdes) ; elles sont à régénérer si l'on revient plus tard.

## Affiche « route au crayon » (vignettes IA posées sur une route dessinée)

`python3 -I outils/composer_route_ia.py sortie.png` pose les 7 vignettes de `assets/ia/` dans les clairières de la route dessinée au crayon (`assets/route-crayon.jpg`), efface les clairières vides, ajoute titre, dates, fils pointillés et cadre. Exemple : `exemples/premiere-annee-lea-route-crayon.png`. Le prompt de la route est dans l'historique de la conversation : route verticale en S, sept clairières vides, sans texte ni personnage.

Variante « un an de bébé » (route décorée : berceau, empreintes, guirlandes, ballons, mobile…) : `python3 -I outils/composer_route_bebe.py sortie.png` avec `assets/route-bebe.jpg` (8 clairières, 7 utilisées). Exemple : `exemples/premiere-annee-lea-route-bebe.png`.

## Format « Route illustrée 30 × 60 cm » (dans le site)

La galerie `/#modeles` et la page de précommande partagent le même sélecteur. Dans `toiles.js`, `Toiles.compose` place les illustrations, les souvenirs et les légendes sur un même modèle pour l’aperçu et le PNG. Les cinq occasions sont disponibles en aquarelle, crayon, trait noir, carte ancienne, BD et livre jeunesse. Les fichiers de fond ont un répertoire par style sous `assets/routes/`, sauf le graphite qui se trouve à la racine. Les vignettes de chaque style sont dans `assets/evenements/`.

L’aquarelle est proposée en premier. Le choix reste modifiable dans le créateur. Les dessins importés restent associés à leur style. `node outils/test_toiles.cjs` vérifie les 30 combinaisons et les compositions de zéro à sept souvenirs. L’utilitaire de génération des exemples JPEG accepte `--routes --style=crayon`.

**Motion design de la route** : le décor mobile (lune, montgolfière, ballons, cerf-volant, mobile) est découpé par `composer_route_bebe.py --fond` en images à part (`assets/route-bebe-fond-*.png`). Sur la page d'accueil, la route se dévoile du berceau vers le gâteau, les médaillons s'ouvrent au passage, puis le décor flotte, la bougie vacille et des étoiles scintillent (classes `.intro` et `.anim`, désactivées si le visiteur a demandé moins d'animations).

## Collection de routes illustrées au graphite

Le format 30 × 60 cm est disponible pour les cinq occasions. Dans l’étape Style, les décors peuvent être interchangés. Les fonds sans texte sont dans `assets/routes/` et les dates, titres et souvenirs sont dessinés par `routePoster()`. Le décor animé historique sert à l’affiche d’accueil.

| Modèle | Fond |
| --- | --- |
| Nuit étoilée | Berceau, lune, cerf-volant et premier gâteau |
| Deux chemins | Deux sentiers se rejoignent et mènent à une maison |
| Les années | Cheval à bascule, bornes du chemin et gâteau d’anniversaire |
| Vers le grand jour | Portail fleuri, alliances, colombes et arche |
| Carte au trésor | Boussole, rivière, montagnes et coffre |

Les fonds ont été générés à partir de la référence graphite du projet. La composition réserve deux colonnes de papier pour les médaillons, le haut pour le titre et le bas pour le départ. La précommande utilise des images JPG des exemples. Pour les régénérer depuis le moteur du créateur : `NODE_PATH=$(npm root -g) node export_posters.js --routes`, avec Chromium installé pour Playwright (ou son chemin dans `CHROMIUM`).

Voir [l’audit et le reste à faire](AUDIT.md) pour le passage en ligne et la commercialisation.

## Ancien aperçu des personnages pendant la saisie

Dans l’étape Personnages, le champ « Décrivez son apparence » interprète localement les traits courants en français, notamment l’âge, les cheveux, le visage, les lunettes et les vêtements. Le dessin vectoriel se met à jour à chaque saisie. Les réglages manuels ont priorité sur les traits déduits. Sur l’affiche, le même avatar est dessiné à l’âge du souvenir lorsqu’il y est associé. Une image de souvenir générée repasse à cet aperçu si son brief change.

Le bouton « Générer le portrait détaillé » utilise la même fonction `/api/dessiner` que les souvenirs, avec `kind: 'portrait'`. Le portrait sert de référence visuelle pendant la visite. La requête de portrait contient les traits normalisés, sans le texte libre, le prénom ni les photos. La description est reprise avec le brouillon local.
