# Images de test pour la pose des noms sur les panneaux : affiches avec des panneaux vierges (Lucid Origin, Cloudflare, gratuit).
# Depuis la racine : python3 tests-ia/generer_panneaux_test.py   (jeton lu dans CLOUDFLARE_API_TOKEN, jamais écrit)
import json, os, sys, base64, urllib.request, urllib.error
OUT = "tests-ia/resultats-panneaux/"; os.makedirs(OUT, exist_ok=True)
STYLE = "soft antique map illustration, fine sepia ink linework with gentle watercolor washes, warm parchment paper, no text, no letters, no words"
P = {
 "route-panneaux": f"A keepsake poster drawn as a soft antique map: a winding dotted path climbs from the bottom to the top, with three small round scene vignettes on the sides. In each vignette, a roadside wooden signpost with one plain, completely blank rectangular board, seen from the front, no lettering on it, a couple standing beside it, a historic tower in the background. Empty cream cartouche at the top. {STYLE}",
 "panneau-seul": f"A small round vignette: a man and a woman standing beside a large roadside town-entrance sign, a plain flat white rectangular board with a thin dark border, seen straight from the front, completely blank, on two posts; colourful houses with tiled roofs and a stone tower behind them. {STYLE}",
}
acc, tok = os.environ["CLOUDFLARE_ACCOUNT_ID"], os.environ["CLOUDFLARE_API_TOKEN"]
for nom, prompt in P.items():
    f = OUT + nom + ".jpg"
    if os.path.exists(f): print("déjà fait :", f); continue
    req = urllib.request.Request(f"https://api.cloudflare.com/client/v4/accounts/{acc}/ai/run/@cf/leonardo/lucid-origin", headers={"Authorization": f"Bearer {tok}", "Content-Type": "application/json"},
        data=json.dumps({"prompt": prompt, "width": 1536 if nom == "panneau-seul" else 1152, "height": 1536 if nom == "panneau-seul" else 1536, "num_steps": 30, "seed": 11}).encode())
    try: d = json.load(urllib.request.urlopen(req, timeout=300))
    except urllib.error.HTTPError as e: print("REFUSÉ", e.code, e.read().decode()[:160]); continue
    open(f, "wb").write(base64.b64decode(d["result"]["image"])); print("OK", f)
