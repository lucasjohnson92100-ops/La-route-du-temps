# Tableau complet en 4K avec Nano Banana Pro (Gemini 3 Pro Image) directement chez Google, puis pose des textes par le code.
# Nécessite la facturation activée sur le projet Google de la clé (environ 0,24 $ l'image en 4K, au tarif connu).
# Depuis la racine : python3 tests-ia/tableau_gemini.py <tableau-couple | fichier.json> [pro|flash] [1K|2K|4K]
#   - un nom : prompt dans tests-ia/prompts/<nom>.md (bloc « Prompt »), textes dans tests-ia/prompts/<nom>.json, format 3:4
#   - un fichier .json exporté par le site (bouton « Télécharger le prompt et les textes », ou tests-ia/exporter_tableau.js) :
#     prompt construit à partir du créateur d'avatar, format de l'affiche et textes y sont déjà
#   - sorties : tests-ia/resultats-tableaux/<nom>-gemini-<modèle>-<taille>.png puis …-avec-textes.png
# Clé lue dans GEMINI_API_KEY (jamais écrite). Une image déjà présente n'est jamais refaite (pas de dépense en double).
import base64, json, os, re, subprocess, sys, urllib.request, urllib.error
arg = sys.argv[1] if len(sys.argv) > 1 else "tableau-couple"
modele = {"pro": "gemini-3-pro-image", "flash": "gemini-3.1-flash-image"}[sys.argv[2] if len(sys.argv) > 2 else "pro"]
taille = sys.argv[3] if len(sys.argv) > 3 else "4K"
OUT = "tests-ia/resultats-tableaux/"; os.makedirs(OUT, exist_ok=True)
if arg.endswith(".json"):
    spec = json.load(open(arg, encoding="utf-8"))
    nom, prompt, aspect = os.path.basename(arg)[:-5], spec["prompt"], spec.get("aspect", "3:4")
    textes = f"{OUT}{nom}-textes.json"
    json.dump({**spec["textes"], "panneaux": spec.get("panneaux", [])}, open(textes, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
else:
    nom, aspect, textes = arg, "3:4", f"tests-ia/prompts/{arg}.json"
    md = open(f"tests-ia/prompts/{nom}.md", encoding="utf-8").read()
    prompt = re.search(r"## Prompt.*?```\n(.*?)```", md, re.S).group(1).strip()
img = f"{OUT}{nom}-gemini-{modele.split('-')[1]}-{modele.split('-')[2]}-{taille}.png"
if os.path.exists(img):
    print("déjà générée :", img)
else:
    body = {"contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": aspect, "imageSize": taille}}}
    req = urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{modele}:generateContent", data=json.dumps(body).encode(),
                                 headers={"Content-Type": "application/json", "x-goog-api-key": os.environ["GEMINI_API_KEY"]})
    try:
        d = json.load(urllib.request.urlopen(req, timeout=600))
    except urllib.error.HTTPError as e:
        msg = e.read().decode()
        if e.code == 429: sys.exit("REFUSÉ (429) : quota à 0, la facturation n'est pas encore active sur le projet Google. " + msg[:200])
        sys.exit(f"ERREUR {e.code} {msg[:400]}")
    parts = [p for c in d.get("candidates", []) for p in c.get("content", {}).get("parts", []) if "inlineData" in p]
    if not parts: sys.exit("PAS D'IMAGE " + json.dumps(d)[:400])
    open(img, "wb").write(base64.b64decode(parts[0]["inlineData"]["data"]))
    json.dump({"model": modele, "taille": taille, "format": aspect, "prompt": prompt, "usage": d.get("usageMetadata")},
              open(img[:-4] + ".json", "w"), ensure_ascii=False, indent=2)
    print("OK", img)
subprocess.run([sys.executable, "tests-ia/poser_textes.py", img, textes, img[:-4] + "-avec-textes.png"], check=True)
