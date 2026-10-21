# Série vitrine : les 6 souvenirs de l'exemple de Léa (SAMPLE dans index.html), style carte ancienne, FLUX.2 klein 9b (Cloudflare, quota gratuit).
# Depuis la racine : python3 tests-ia/generer_vitrine.py   (environ 6 x 1 500 neurons, tient dans le quota gratuit d'une journée)
# Références : uniquement nos propres dessins (la vignette de l'objet + les personnages présents). Jamais de photo.
# Jeton lu dans CLOUDFLARE_API_TOKEN (jamais écrit). Une scène déjà présente n'est jamais relancée ; arrêt à la première erreur.
import json, os, sys, io, re, uuid, base64, urllib.request, urllib.error
from PIL import Image
MODEL = "@cf/black-forest-labs/flux-2-klein-9b"
R, OUT = "tests-ia/references/", "tests-ia/resultats-vitrine/"

def site_prompt(key):  # consigne du style, lue dans DRAW (index.html)
    block = open("index.html", encoding="utf-8").read()
    block = block[block.index("const DRAW = {"):block.index("const drawOf")]
    m = re.search(r"\n  " + key + r": \{.*?prompt: (['\"])((?:(?!\1).|\\.)*)\1 \}", block, re.S)
    if not m: sys.exit("style introuvable : " + key)
    return m.group(2).replace("\\'", "'")

STYLE = site_prompt("carte")
PEOPLE = {  # mêmes personnages que nos dessins de référence
 "lea": ("Léa", "a baby girl, fair skin, a few brown hairs, pink onesie"),
 "maman": ("Maman", "a woman of about 35, long chestnut hair, round glasses, blue sweater, grey trousers"),
 "papa": ("Papa", "a man of about 38, short brown hair, short beard, glasses, grey sweater, brown trousers"),
}
# clé : (vignette de style, personnes présentes, âge de Léa, scène)
SCENES = {
 "1-premier-sourire": ("berceau", ["lea", "maman"], "1 month old",
   "Night scene: Maman stands next to a wooden rocking cradle with a blue blanket, holding baby Léa in her arms; Léa smiles. A small grey toy rabbit sits in the cradle. Crescent moon and small stars above."),
 "2-bapteme": ("chapelle", ["lea", "maman", "papa"], "3 months old",
   "Baptism: a small stone chapel with a blue roof and a bell tower; Maman and Papa stand side by side in front of it, Maman holds baby Léa in her arms. Two small golden rings above, a few flowers."),
 "3-premier-voyage": ("voilier", ["lea", "papa"], "4 months old",
   "First trip to Lisbon: a small sailing ship with red sails on gentle waves; Papa stands on the deck holding baby Léa in his arms. A small compass star and two seagulls in the sky."),
 "4-rencontre-moka": ("chiot", ["lea"], "8 months old, sitting",
   "Meeting Moka: baby Léa sits on the grass facing a friendly brown puppy named Moka with one white patch on its ear; a small ball and a food bowl nearby."),
 "5-premier-noel": ("maison", ["lea", "maman", "papa"], "9 months old",
   "First Christmas: a small yellow house with a pink roof and a decorated Christmas tree in the garden; Maman and Papa stand in front of the house, Maman holds Léa in her arms."),
 "6-premiers-pas": ("premiers-pas", ["lea", "maman"], "11 months old, standing",
   "First steps: little Léa takes her first steps on a wooden floor, pulling a pink wooden duck toy on wheels; Maman kneels a little further with open arms."),
}
acc, tok = os.environ["CLOUDFLARE_ACCOUNT_ID"], os.environ["CLOUDFLARE_API_TOKEN"]
logf = OUT + "resultats.json"
os.makedirs(OUT, exist_ok=True)
log = json.load(open(logf)) if os.path.exists(logf) else {}
def png480(name):
    b = io.BytesIO(); Image.open(R + name + ".png").convert("RGB").resize((480, 480), Image.LANCZOS).save(b, "PNG"); return b.getvalue()
for k, (vig, who, age, scene) in SCENES.items():
    if os.path.exists(OUT + k + ".png"): print("déjà fait", k); continue
    refs = ["style-" + vig] + ["perso-" + p for p in who]
    chars = " ".join(f"{PEOPLE[p][0]}: {PEOPLE[p][1]}" + (f", {age}." if p == "lea" else ".") for p in who)
    n = len(who)
    refdesc = (f"Reference images: input image 0 shows our illustration style and the object to draw (match its linework, colours and parchment background, but redraw it for this scene); "
               + "; ".join(f"input image {i + 1} shows {PEOPLE[p][0]}" for i, p in enumerate(who)) + ". Match their hair, glasses, beard and clothing colours.")
    count = f"Exactly {n} {'person' if n == 1 else 'people'}: " + ", ".join(PEOPLE[p][0] for p in who) + ". Do not add anyone else."
    prompt = "\n".join([STYLE + " Small simple stylised characters with minimal faces, never photorealistic, no numbers.",
                        "Characters: " + chars, refdesc, scene, count, "Square image, single small vignette centred on plain parchment, full body characters."])
    bd = uuid.uuid4().hex; body = b""
    for nm, v in {"prompt": prompt, "width": "768", "height": "768"}.items():
        body += f"--{bd}\r\nContent-Disposition: form-data; name=\"{nm}\"\r\n\r\n{v}\r\n".encode()
    for i, r in enumerate(refs):
        body += f"--{bd}\r\nContent-Disposition: form-data; name=\"input_image_{i}\"; filename=\"{r}.png\"\r\nContent-Type: image/png\r\n\r\n".encode() + png480(r) + b"\r\n"
    body += f"--{bd}--\r\n".encode()
    req = urllib.request.Request(f"https://api.cloudflare.com/client/v4/accounts/{acc}/ai/run/{MODEL}", data=body,
        headers={"Authorization": f"Bearer {tok}", "Content-Type": f"multipart/form-data; boundary={bd}"})
    try:
        d = json.load(urllib.request.urlopen(req, timeout=300))
    except urllib.error.HTTPError as e:
        print("ERREUR", k, e.code, e.read().decode()[:800]); sys.exit(1)
    img = (d.get("result") or {}).get("image")
    if not img: print("PAS D'IMAGE", k, json.dumps(d)[:800]); sys.exit(1)
    open(OUT + k + ".png", "wb").write(base64.b64decode(img))
    log[k] = {"model": MODEL, "taille": "768x768", "references": refs, "prompt": prompt, "fichier": OUT + k + ".png"}
    json.dump(log, open(logf, "w"), ensure_ascii=False, indent=2)
    print("OK", k)
