#!/bin/sh
# Essai complet sur de vraies images : génère les deux images de test (Lucid Origin, quota gratuit Cloudflare), puis pose le nom d'un panneau
# sur chacune. Depuis la racine : sh tests-ia/relancer_panneaux.sh   (sort avec un code d'erreur tant que le quota n'est pas revenu)
set -e
python3 tests-ia/generer_panneaux_test.py
for n in panneau-seul route-panneaux; do
  [ -f tests-ia/resultats-panneaux/$n.jpg ] || { echo "image manquante : $n (quota ?)"; exit 1; }
  echo '{"panneaux": [{"index": 0, "texte": "Lisbonne"}]}' > tests-ia/resultats-panneaux/$n-textes.json
  python3 tests-ia/poser_textes.py tests-ia/resultats-panneaux/$n.jpg tests-ia/resultats-panneaux/$n-textes.json tests-ia/resultats-panneaux/$n-resultat.png || true
done
