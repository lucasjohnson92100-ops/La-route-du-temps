#!/usr/bin/env python3
"""Génère une image avec FLUX.2 sur Cloudflare Workers AI (quota gratuit : quelques images par jour).
Usage : python3 -I outils/generer_cloudflare.py prompt.txt sortie.png [largeur hauteur [modèle]]
Variables d'environnement : CLOUDFLARE_API_TOKEN (permission Workers AI) et CLOUDFLARE_ACCOUNT_ID. Aucun secret n'est écrit nulle part.
FLUX lit environ 500 jetons : garder le prompt sous 2 000 caractères (la fin serait coupée)."""
import base64, json, os, sys, urllib.error, urllib.request, uuid

prompt_file, out = sys.argv[1], sys.argv[2]
w, h = (sys.argv[3], sys.argv[4]) if len(sys.argv) > 4 else ('768', '1024')
model = sys.argv[5] if len(sys.argv) > 5 else '@cf/black-forest-labs/flux-2-dev'
fields = {'prompt': open(prompt_file, encoding='utf8').read().strip(), 'width': w, 'height': h}
bd = uuid.uuid4().hex
body = b''.join(f'--{bd}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode() for k, v in fields.items()) + f'--{bd}--\r\n'.encode()
url = f"https://api.cloudflare.com/client/v4/accounts/{os.environ['CLOUDFLARE_ACCOUNT_ID']}/ai/run/{model}"
req = urllib.request.Request(url, data=body, headers={'Authorization': 'Bearer ' + os.environ['CLOUDFLARE_API_TOKEN'], 'Content-Type': f'multipart/form-data; boundary={bd}'})
try:
    r = json.loads(urllib.request.urlopen(req, timeout=280).read())
except urllib.error.HTTPError as e:
    sys.exit(f'HTTP {e.code} : {e.read().decode()[:500]}')
img = (r.get('result') or {}).get('image')
if not img:
    sys.exit(json.dumps(r)[:500])
open(out, 'wb').write(base64.b64decode(img))
print('image enregistrée :', out)
