# Test « meilleure qualité » sur Cloudflare Workers AI : modèles Leonardo (Lucid Origin, Phoenix 1.0), 1024 x 1024.
# Depuis la racine : python3 tests-ia/generer_qualite.py   (environ 8 000 neurons, quota gratuit d'une journée)
# Ces modèles ne prennent pas d'image de référence : tout passe par le texte. Jamais de photo de personne.
# Jeton lu dans CLOUDFLARE_API_TOKEN (jamais écrit). Une image déjà présente n'est jamais relancée ; arrêt à la première erreur.
import json, os, re, sys, base64, urllib.request, urllib.error
OUT = "tests-ia/resultats-qualite/"

def site_prompt(key):  # consigne du style, lue dans DRAW (index.html)
    block = open("index.html", encoding="utf-8").read()
    block = block[block.index("const DRAW = {"):block.index("const drawOf")]
    m = re.search(r"\n  " + key + r": \{.*?prompt: (['\"])((?:(?!\1).|\\.)*)\1 \}", block, re.S)
    return m.group(2).replace("\\'", "'")

STYLE = site_prompt("carte")
FAMILY = ("A family of exactly three: Maman, a slim woman of about 35 with long straight chestnut hair, round glasses, a blue sweater and grey trousers; "
          "Papa, a stocky man of about 38 with short brown hair, a short brown beard, round glasses, a grey sweater and brown trousers; "
          "Léa, a 3-month-old baby girl with a few brown hairs, in a pink onesie. No other people.")
POSE = ("Maman holds baby Léa securely against her chest with both arms, Léa's head resting on her shoulder; "
        "Papa stands close beside them with one arm around Maman's shoulders. Natural anatomy, five fingers per hand, both feet on the ground.")
TESTS = {
 # 1. Objet seul (sans personnage) : ce que l'IA réussit le mieux ; nos personnages seraient posés devant par le code.
 "1-chapelle-objet-lucid": ("@cf/leonardo/lucid-origin", 25,
   "A small isolated vignette of a tiny stone chapel with a pale blue slate roof, a little bell tower with a cross, an arched wooden door, "
   "two golden wedding rings floating above and a few small flowers at its base, standing on a small patch of grass. No people. " + STYLE),
 # 2. Scène avec personnages qui se touchent : le cas le plus difficile.
 "2-famille-maison-lucid": ("@cf/leonardo/lucid-origin", 25,
   "A small isolated vignette: " + FAMILY + " " + POSE + " They stand in front of a small yellow house with a pink tiled roof, a green door and a little chimney. "
   "Small stylised characters with simple friendly faces, full body, never photorealistic. " + STYLE),
 "3-famille-maison-phoenix": ("@cf/leonardo/phoenix-1.0", 25,
   "A small isolated vignette: " + FAMILY + " " + POSE + " They stand in front of a small yellow house with a pink tiled roof, a green door and a little chimney. "
   "Small stylised characters with simple friendly faces, full body, never photorealistic. " + STYLE),
}
acc, tok = os.environ["CLOUDFLARE_ACCOUNT_ID"], os.environ["CLOUDFLARE_API_TOKEN"]
logf = OUT + "resultats.json"
os.makedirs(OUT, exist_ok=True)
log = json.load(open(logf)) if os.path.exists(logf) else {}
for k, (model, steps, prompt) in TESTS.items():
    if any(os.path.exists(OUT + k + ext) for ext in (".png", ".jpg")): print("déjà fait", k); continue
    body = json.dumps({"prompt": prompt, "width": 1024, "height": 1024, "num_steps": steps, "seed": 7}).encode()
    req = urllib.request.Request(f"https://api.cloudflare.com/client/v4/accounts/{acc}/ai/run/{model}", data=body,
        headers={"Authorization": f"Bearer {tok}", "Content-Type": "application/json"})
    try:
        r = urllib.request.urlopen(req, timeout=300); raw = r.read(); ctype = r.headers.get("Content-Type", "")
    except urllib.error.HTTPError as e:
        print("ERREUR", k, e.code, e.read().decode()[:800]); sys.exit(1)
    if "json" in ctype:  # Lucid Origin : image en base64 dans du JSON
        img = (json.loads(raw).get("result") or {}).get("image")
        if not img: print("PAS D'IMAGE", k, raw[:500]); sys.exit(1)
        data, ext = base64.b64decode(img), ".png" if base64.b64decode(img)[:4] == b"\x89PNG" else ".jpg"
    else:  # Phoenix : image JPEG directement
        data, ext = raw, ".jpg"
    open(OUT + k + ext, "wb").write(data)
    log[k] = {"model": model, "taille": "1024x1024", "steps": steps, "references": [], "prompt": prompt, "fichier": OUT + k + ext}
    json.dump(log, open(logf, "w"), ensure_ascii=False, indent=2)
    print("OK", k, ext)
