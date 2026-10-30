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

Poses (`groupOf()` et options de `personBody()`) : un bébé de moins d'un an, ou avec la posture « Dans les bras », est porté par le premier adulte du souvenir (sauf pour les premiers pas) ; avec « Main dans la main », les voisins se tiennent vraiment la main (le point de rencontre des mains est calculé). Sur l'affiche, le groupe se place à côté du dessin, vers l'extérieur, et le dessin (réduit à 80 %) se décale vers la route ; un adulte mesure environ 80 % de la hauteur du dessin, et le groupe est réduit d'un bloc s'il ne tient pas dans la colonne (`groupOf(e, V, avail)`).

Personnages : étape facultative, avec un créateur d'avatar en six onglets (`PSECS`, questions `PQ` dans `index.html`) : Identité (prénom, lien, sexe, date de naissance ou tranche d'âge), Silhouette (taille, corpulence, teinte de peau), Visage (forme, couleur des yeux, sourcils, lunettes rondes, rectangulaires, papillon ou solaires, barbe de trois jours, courte, longue, bouc ou moustache, signe visible), Cheveux (11 coiffures dont mi-longs, frisés, tresses, queue de cheval, dégarni ; frange ; couleur), Tenue (pull, t-shirt, chemise, veste, sweat à capuche ; pantalon, jean, short, jupe, robe ; chaussures et leur couleur) et Accessoires (chapeau, bonnet, casquette, nœud, écharpe ; boucles d'oreilles, collier, montre, sac ; détail libre). Les choix de forme (visage, coiffure, lunettes, barbe, accessoire) s'affichent avec un aperçu du visage (`visChip()`), les valeurs par défaut sont cochées, un lien tire au sort l'apparence (`randomLook()`). Le personnage se dessine en direct (`personBody()`, taille selon `figOf()`), et toutes les réponses partent dans la description envoyée à l'illustrateur ou au modèle d'images (`personDesc()`, en français et en anglais). Les anciennes valeurs (« Oui » pour les lunettes, « Barbe », « Robe ou jupe ») sont reprises automatiquement (`LEGACY`).

Photos de référence : adultes uniquement, avec case de consentement, 2 photos de 5 Mo au maximum, jamais imprimées. Les photos de personnes de moins de 18 ans sont refusées (`isChild()`) et supprimées si la date de naissance change. Dans la maquette, la photo reste sur l'appareil (aucun envoi). Les textes de politique sont à faire valider (RGPD : consentement, durée de conservation, hébergeur, sous-traitants éventuels). Aucune photo n'est envoyée à un service d'IA.

Toise de croissance (format `toise`, 30 × 100 cm, 59 € indicatifs) : la route monte à droite d'une règle graduée de 50 à 140 cm (à accrocher à 50 cm du sol), jusqu'à 12 souvenirs ; les tailles déjà mesurées (date + cm) sont imprimées sur la règle avec l'âge de l'enfant. Saisie à l'étape Format.

Styles de dessin (`DRAW` dans `index.html`, étape Style) : Carte ancienne douce (par défaut), Trait minimaliste noir et blanc, Aquarelle lumineuse, BD réaliste en couleurs, Livre pour enfants. Le style choisi change la consigne envoyée à l'illustrateur ou au modèle d'images (`brief()`, aussi la façon de décrire les personnages) et part avec la commande (`S.draw`). Affiche : la taille des souvenirs s'adapte à la place disponible (de 4 cm à 7 cm, calcul dans `poster()` : la vignette, ses personnages et son texte ne touchent jamais le souvenir suivant du même côté), et un paysage de carte accompagne la route (`scenery()` : prairie le long du chemin, collines boisées en bas à droite).

Seuls les dessins des souvenirs sont demandés à l'illustrateur ou au modèle d'images ; la route, le cadre, les décors et les textes restent dessinés par le code et suivent le style choisi : couleurs (`drawTheme()` : noir sur blanc pour le trait, papier clair pour l'aquarelle, encre noire et couleurs franches pour la BD, tons vifs pour le livre pour enfants) et filtre SVG sur la route et les décors (`drawFilter()`), jamais sur les textes ni sur la règle de la toise. Bords vieillis seulement en carte ancienne. Dans l'aperçu, les dessins des souvenirs restent nos vignettes, avec le même filtre pour donner une idée du rendu. Même prix pour tous les styles. `python3 tests-ia/generer_styles.py` teste ces mêmes consignes avec un modèle d'images.

Modèles par type d'événement (`TPL` dans `index.html`) : Nuit étoilée (naissance : étoiles, nuages, lune, route en pointillés), Deux chemins (couple : deux routes qui se rejoignent, cœurs et fleurs), Les années (anniversaire : bornes des âges placées selon les dates, ballons, guirlande de fanions), Vers le grand jour (mariage : colombes, coins fleuris, arche à l'arrivée), Carte au trésor (autre : sentier pointillé, montagnes, vagues, rose des vents, croix finale). Le modèle suit l'occasion et peut être changé à l'étape Style ; la galerie de l'accueil montre un exemple de chacun.

Animations (motion design) : l'affiche se dessine (route tracée, souvenirs et arbres qui apparaissent quand la route passe, petit cœur voyageur sur l'affiche d'accueil), chaque nouveau souvenir « pousse » sur l'aperçu, transitions orientées entre étapes, frise d'étapes cliquable, retour visuel sur chaque choix, jauges de détails animées, inclinaison de l'affiche sous la souris, apparition au défilement, confettis à la commande. Tout est désactivé si le système demande de réduire les animations.

Les textes et les dates sont écrits par le code, jamais par une IA d'images.

Test local : `python3 -m http.server 8000`, puis http://localhost:8000/ (créateur) et http://localhost:8000/precommande.html.

## Page de précommande

`precommande.html` : page pour tester la demande et le prix avant le lancement (produits et prix envisagés, galerie des modèles, formulaire : e-mail, occasion, produits, prix jugé juste pour un 30 × 40, échéance, consentement).

- En ligne (Netlify) : le formulaire est un formulaire Netlify Forms (`data-netlify="true"`, anti-robot `bot-field`). Activer la détection des formulaires dans les réglages du site Netlify ; les réponses arrivent dans l'onglet Formulaires.
- En artefact claude.ai : les réponses vont dans la base de l'artefact (`precommandes/<id de la personne>`), et un tableau des résultats n'est visible que par le propriétaire. Seules les personnes de l'organisation peuvent y écrire : pour le public, utiliser la version Netlify.
- Les affiches de la page viennent de `assets/`, régénérés par `export_posters.js` (`NODE_PATH=$(npm root -g) node export_posters.js`) après un changement du dessin.
- `python3 build_artifact.py precommande.html` fabrique la version artefact dans `.artifact/`.
