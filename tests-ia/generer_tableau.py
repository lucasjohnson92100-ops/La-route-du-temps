# Génère un tableau complet (affiche entière) à partir d'un prompt rédigé dans tests-ia/prompts/<nom>.md (bloc de code « Prompt »).
# Lucid Origin (Leonardo, sur Cloudflare, gratuit), portrait 3:4. Depuis la racine : python3 tests-ia/generer_tableau.py tableau-couple
# Jeton lu dans CLOUDFLARE_API_TOKEN (jamais écrit). Une image déjà présente n'est jamais refaite.
import json, os, re, sys, base64, urllib.request, urllib.error
nom = sys.argv[1] if len(sys.argv) > 1 else "tableau-couple"
md = open(f"tests-ia/prompts/{nom}.md", encoding="utf-8").read()
prompt = re.search(r"## Prompt.*?```\n(.*?)```", md, re.S).group(1).strip()
OUT = f"tests-ia/resultats-tableaux/"; os.makedirs(OUT, exist_ok=True)
f = OUT + f"{nom}-lucid.jpg"
if os.path.exists(f): sys.exit("déjà fait : " + f)
acc, tok = os.environ["CLOUDFLARE_ACCOUNT_ID"], os.environ["CLOUDFLARE_API_TOKEN"]
body = json.dumps({"prompt": prompt, "width": 1536, "height": 2048, "num_steps": 30, "seed": 5}).encode()
req = urllib.request.Request(f"https://api.cloudflare.com/client/v4/accounts/{acc}/ai/run/@cf/leonardo/lucid-origin", data=body,
                             headers={"Authorization": f"Bearer {tok}", "Content-Type": "application/json"})
try:
    d = json.load(urllib.request.urlopen(req, timeout=300))
except urllib.error.HTTPError as e:
    sys.exit(f"ERREUR {e.code} {e.read().decode()[:400]}")
open(f, "wb").write(base64.b64decode(d["result"]["image"]))
json.dump({"model": "@cf/leonardo/lucid-origin", "taille": "1536x2048", "steps": 30, "seed": 5, "prompt": prompt}, open(OUT + f"{nom}-lucid.json", "w"), ensure_ascii=False, indent=2)
print("OK", f, len(prompt), "caractères de prompt")
