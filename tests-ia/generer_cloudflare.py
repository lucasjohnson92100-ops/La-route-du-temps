# Génère les 3 scènes de test avec FLUX.2 dev sur Cloudflare Workers AI (quota gratuit), une par appel.
# Depuis la racine : CLOUDFLARE_ACCOUNT_ID=... python3 tests-ia/generer_cloudflare.py [dev|klein-4b|klein-9b]
# dev (défaut) -> resultats-flux2/ ; klein-4b / klein-9b (modèles plus légers, moins de neurons) -> resultats-<nom>/.
# Jeton lu dans CLOUDFLARE_API_TOKEN (jamais écrit). Une scène déjà présente n'est jamais relancée.
import json, os, sys, io, uuid, base64, urllib.request, urllib.error
from PIL import Image
VARIANT = sys.argv[1] if len(sys.argv) > 1 else "dev"
if VARIANT not in ("dev", "klein-4b", "klein-9b"): sys.exit("modèle inconnu : " + VARIANT)
MODEL = "@cf/black-forest-labs/flux-2-" + VARIANT
STEPS = 20 if VARIANT == "dev" else None  # les klein ont un nombre d'étapes fixe
R, OUT = "tests-ia/references/", "tests-ia/resultats-flux2/" if VARIANT == "dev" else f"tests-ia/resultats-{VARIANT}/"
STYLE = "Soft antique map illustration style: hand-drawn fine sepia ink linework with gentle watercolor washes in muted sage green, dusty rose, faded teal and warm ochre, plain parchment background, subject centered and small like a map ornament, small simple stylised characters with minimal faces, never photorealistic, no text, no letters, no numbers."
CHARS = ("Characters (keep exactly the same look in every scene): "
 "Léa: a 3-month-old baby girl, fair skin, a few brown hairs, pink onesie. "
 "Maman: a woman of about 35, long chestnut hair, round glasses, blue sweater, grey trousers. "
 "Papa: a man of about 38, short brown hair, beard, glasses, grey sweater, brown trousers.")
NAMES = {"style-berceau": "our illustration style (match its linework, colours and parchment background)",
         "style-maison": "our illustration style (match its linework, colours and parchment background)",
         "perso-lea": "Léa", "perso-maman": "Maman", "perso-papa": "Papa"}
SCENES = {
 "a-berceau": (["style-berceau", "perso-lea", "perso-maman"], "Scene: Maman holds baby Léa in her arms, standing in front of a wooden cradle. Only these two people."),
 "b-chapelle": (["style-maison", "perso-lea", "perso-maman", "perso-papa"], "Scene: Papa and Maman standing side by side in front of a small chapel, Léa held in Papa's arms. Exactly three people."),
 "c-maison": (["style-maison", "perso-lea", "perso-maman", "perso-papa"], "Scene: Papa, Maman and Léa (held in Maman's arms) in front of a small yellow house. Exactly three people."),
}
acc, tok = os.environ["CLOUDFLARE_ACCOUNT_ID"], os.environ["CLOUDFLARE_API_TOKEN"]
logf = OUT + "resultats.json"
os.makedirs(OUT, exist_ok=True)
log = json.load(open(logf)) if os.path.exists(logf) else {}
def png480(name):
    b = io.BytesIO(); Image.open(R + name + ".png").convert("RGB").resize((480, 480), Image.LANCZOS).save(b, "PNG"); return b.getvalue()
for k, (refs, scene) in SCENES.items():
    if os.path.exists(OUT + k + ".png"): print("déjà fait", k); continue
    refdesc = "Reference images: " + "; ".join(f"input image {i} shows {NAMES[r]}" for i, r in enumerate(refs)) + "."
    if len(refs) == 4: refdesc += " Match the characters' hair, glasses, beard and clothing colours."
    prompt = "\n".join([STYLE, CHARS, refdesc, scene, "Square image, single small vignette centred on plain parchment."])
    fields = {"prompt": prompt, "width": "768", "height": "768"}
    if STEPS: fields["steps"] = str(STEPS)
    bd = uuid.uuid4().hex; body = b""
    for n, v in fields.items():
        body += f"--{bd}\r\nContent-Disposition: form-data; name=\"{n}\"\r\n\r\n{v}\r\n".encode()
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
    log[k] = {"model": MODEL, "taille": "768x768", "steps": STEPS, "references": refs, "prompt": prompt, "fichier": OUT + k + ".png"}
    json.dump(log, open(logf, "w"), ensure_ascii=False, indent=2)
    print("OK", k)
