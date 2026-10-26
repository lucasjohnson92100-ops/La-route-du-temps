# Objets seuls (sans personnage) des souvenirs de Léa, avec Lucid Origin (Leonardo, sur Cloudflare Workers AI, quota gratuit).
# Nos personnages seraient posés devant par le code. Environ 2 900 neurons par image : 3 images par jour en gratuit.
# Depuis la racine : python3 tests-ia/generer_objets.py   (relancer les jours suivants : les images déjà faites ne sont jamais refaites)
# Jeton lu dans CLOUDFLARE_API_TOKEN (jamais écrit). Arrêt à la première erreur (quota compris).
import json, os, re, sys, base64, urllib.request, urllib.error
MODEL, OUT = "@cf/leonardo/lucid-origin", "tests-ia/resultats-objets/"

def site_prompt(key):  # consigne du style, lue dans DRAW (index.html)
    block = open("index.html", encoding="utf-8").read()
    block = block[block.index("const DRAW = {"):block.index("const drawOf")]
    m = re.search(r"\n  " + key + r": \{.*?prompt: (['\"])((?:(?!\1).|\\.)*)\1 \}", block, re.S)
    return m.group(2).replace("\\'", "'")

STYLE = site_prompt("carte")
NOPEOPLE = "No people, no hands, no faces, no animals other than those described."
OBJETS = {  # mêmes détails que l'exemple de Léa (SAMPLE dans index.html) ; v2 du 26/10 pour berceau, voilier et canard (anciens : *-v1.jpg)
 "berceau": "a small wooden rocking cradle with a soft blue blanket; a tiny grey plush toy rabbit, much smaller than the cradle, lies inside under the blanket; a crescent moon and a few small stars above",
 "voilier": "a small wooden sailing ship with two plain red sails floating on gentle blue-green sea waves, no land and no grass around it, a small compass star and two seagulls in the sky; the sails, hull and sky carry no writing, no letters, no symbols",
 "chiot": "a friendly sitting brown puppy with one white patch on its ear, a small red ball and a food bowl beside it",
 "maison": "a small yellow house with a pink tiled roof, a green door, a little chimney with a curl of smoke, and a decorated Christmas tree in the front garden",
 "premiers-pas": "a pink wooden pull-along duck toy on four little wheels, its single pull string lying in a neat straight line in front of it, standing on a small patch of light wooden floorboards, no stones, no pebbles",
}
acc, tok = os.environ["CLOUDFLARE_ACCOUNT_ID"], os.environ["CLOUDFLARE_API_TOKEN"]
logf = OUT + "resultats.json"
os.makedirs(OUT, exist_ok=True)
log = json.load(open(logf)) if os.path.exists(logf) else {}
for k, desc in OBJETS.items():
    if os.path.exists(OUT + k + ".jpg"): print("déjà fait", k); continue
    ground = "" if k == "voilier" else ", standing on a small patch of grass or ground"  # le voilier est sur la mer
    prompt = f"A small isolated vignette of {desc}{ground}. {NOPEOPLE} No text, no letters, no numbers, no symbols, no signature anywhere. {STYLE}"
    body = json.dumps({"prompt": prompt, "width": 1024, "height": 1024, "num_steps": 25, "seed": 8}).encode()
    req = urllib.request.Request(f"https://api.cloudflare.com/client/v4/accounts/{acc}/ai/run/{MODEL}", data=body,
        headers={"Authorization": f"Bearer {tok}", "Content-Type": "application/json"})
    try:
        d = json.load(urllib.request.urlopen(req, timeout=300))
    except urllib.error.HTTPError as e:
        print("ERREUR", k, e.code, e.read().decode()[:600]); sys.exit(1)
    img = (d.get("result") or {}).get("image")
    if not img: print("PAS D'IMAGE", k, json.dumps(d)[:500]); sys.exit(1)
    open(OUT + k + ".jpg", "wb").write(base64.b64decode(img))
    log[k] = {"model": MODEL, "taille": "1024x1024", "steps": 25, "prompt": prompt, "fichier": OUT + k + ".jpg"}
    json.dump(log, open(logf, "w"), ensure_ascii=False, indent=2)
    print("OK", k)
