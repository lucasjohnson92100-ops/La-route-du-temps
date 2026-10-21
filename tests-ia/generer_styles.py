# Teste plusieurs styles de dessin sur une même scène, avec FLUX.2 klein 9b (Cloudflare, quota gratuit).
# Depuis la racine : python3 tests-ia/generer_styles.py
# Seules les références des personnages sont envoyées : le style vient uniquement du prompt.
# Jeton lu dans CLOUDFLARE_API_TOKEN (jamais écrit). Un style déjà présent n'est jamais relancé ; arrêt à la première erreur.
import json, os, sys, io, uuid, base64, urllib.request, urllib.error
from PIL import Image
MODEL = "@cf/black-forest-labs/flux-2-klein-9b"
R, OUT = "tests-ia/references/", "tests-ia/resultats-styles/"
COMMON = "subject centered and small like an ornament on a plain light background, small simple stylised characters with minimal faces, never photorealistic, no text, no letters, no numbers."
STYLES = {
 "carte-ancienne": ("Carte ancienne douce", "Soft antique map illustration style: hand-drawn fine sepia ink linework with gentle watercolor washes in muted sage green, dusty rose, faded teal and warm ochre, plain parchment background"),
 "aquarelle": ("Aquarelle lumineuse", "Loose bright watercolor painting style: soft wet-on-wet washes, visible paper grain, light pencil underdrawing, fresh pastel colours with luminous whites, plain white watercolor paper background"),
 "crayons": ("Crayons de couleur", "Children's book colored pencil drawing style: visible pencil strokes and texture, warm cosy colours, gentle hatching for shadows, plain cream paper background"),
 "gravure": ("Linogravure", "Linocut print style: bold carved black outlines, flat areas of only three ink colours (deep blue, terracotta, mustard), slight print texture and imperfect registration, plain off-white paper background"),
 "trait": ("Trait minimaliste", "Minimalist modern line art style: single continuous fine black ink line, very few flat pastel colour accents, lots of empty space, plain white background"),
}
CHARS = ("Characters (keep exactly the same look): "
 "Léa: a 3-month-old baby girl, fair skin, a few brown hairs, pink onesie. "
 "Maman: a woman of about 35, long chestnut hair, round glasses, blue sweater, grey trousers. "
 "Papa: a man of about 38, short brown hair, beard, glasses, grey sweater, brown trousers.")
REFS = ["perso-lea", "perso-maman", "perso-papa"]
SCENE = "Scene: Papa, Maman and Léa (held in Maman's arms) standing in front of a small yellow house. Exactly three people, full body."
acc, tok = os.environ["CLOUDFLARE_ACCOUNT_ID"], os.environ["CLOUDFLARE_API_TOKEN"]
logf = OUT + "resultats.json"
os.makedirs(OUT, exist_ok=True)
log = json.load(open(logf)) if os.path.exists(logf) else {}
def png480(name):
    b = io.BytesIO(); Image.open(R + name + ".png").convert("RGB").resize((480, 480), Image.LANCZOS).save(b, "PNG"); return b.getvalue()
for k, (nom, style) in STYLES.items():
    if os.path.exists(OUT + k + ".png"): print("déjà fait", k); continue
    refdesc = "Reference images (character design only, ignore their drawing style): input image 0 shows Léa; input image 1 shows Maman; input image 2 shows Papa. Match their hair, glasses, beard and clothing colours."
    prompt = "\n".join([style + ", " + COMMON, CHARS, refdesc, SCENE, "Square image, single small vignette."])
    bd = uuid.uuid4().hex; body = b""
    for n, v in {"prompt": prompt, "width": "768", "height": "768"}.items():
        body += f"--{bd}\r\nContent-Disposition: form-data; name=\"{n}\"\r\n\r\n{v}\r\n".encode()
    for i, r in enumerate(REFS):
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
    log[k] = {"style": nom, "model": MODEL, "taille": "768x768", "references": REFS, "prompt": prompt, "fichier": OUT + k + ".png"}
    json.dump(log, open(logf, "w"), ensure_ascii=False, indent=2)
    print("OK", k)
