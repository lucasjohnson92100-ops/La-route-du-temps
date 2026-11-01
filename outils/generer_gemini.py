#!/usr/bin/env python3
"""Génère une image avec Gemini (Nano Banana). Demande la facturation activée sur le projet Google : aucun modèle d'image n'a de palier gratuit par l'API.
Usage : python3 -I outils/generer_gemini.py prompt.txt sortie.png [format [modèle]]      (format par défaut 3:4, modèle gemini-3-pro-image)
Variable d'environnement : GEMINI_API_KEY (envoyée dans l'en-tête x-goog-api-key, jamais affichée)."""
import base64, json, os, sys, urllib.error, urllib.request

prompt_file, out = sys.argv[1], sys.argv[2]
ratio = sys.argv[3] if len(sys.argv) > 3 else '3:4'
model = sys.argv[4] if len(sys.argv) > 4 else 'gemini-3-pro-image'
body = {'contents': [{'parts': [{'text': open(prompt_file, encoding='utf8').read()}]}], 'generationConfig': {'responseModalities': ['IMAGE'], 'imageConfig': {'aspectRatio': ratio}}}
req = urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent', data=json.dumps(body).encode(),
                             headers={'Content-Type': 'application/json', 'x-goog-api-key': os.environ['GEMINI_API_KEY']})
try:
    r = json.load(urllib.request.urlopen(req, timeout=240))
except urllib.error.HTTPError as e:
    sys.exit(f'HTTP {e.code} : {e.read().decode()[:500]}')
for c in r.get('candidates', []):
    for part in c.get('content', {}).get('parts', []):
        d = part.get('inlineData') or part.get('inline_data')
        if d:
            open(out, 'wb').write(base64.b64decode(d['data'])); print('image enregistrée :', out); sys.exit(0)
sys.exit('aucune image dans la réponse : ' + json.dumps(r)[:400])
