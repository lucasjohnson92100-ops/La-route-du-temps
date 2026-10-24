# Personnages générés par l'IA, une seule fois chacun, pour être réutilisés sur toute l'affiche (même image = même personnage).
# 1) Lucid Origin (Leonardo, sur Cloudflare, gratuit) : Maman, Papa, Léa bébé, et les poses « porte Léa » (même description, même graine).
# 2) FLUX.2 klein 9b : « Maman porte Léa » avec les images générées de Maman et de Léa comme références.
# Depuis la racine : python3 tests-ia/generer_persos.py   (jeton lu dans CLOUDFLARE_API_TOKEN, jamais écrit ; arrêt à la première erreur)
# Personnages fictifs, décrits par le texte : jamais de photo de personne réelle.
import json, os, re, sys, io, uuid, base64, urllib.request, urllib.error
from PIL import Image
OUT = "tests-ia/resultats-persos/"
LOOK = ("Full-body character illustration for a keepsake poster, facing the viewer, isolated on a plain white background, only a small soft shadow under the feet, "
        "no scenery, no text, no letters. Hand-drawn fine sepia ink linework with gentle watercolor washes in muted colours, soft antique map illustration style, "
        "warm and charming, slightly stylised natural proportions, simple friendly face with small dot eyes and rosy cheeks, neat hands with five fingers.")
MAMAN = "a slim woman of about 35 with long straight chestnut-brown hair falling past her shoulders, round thin-rimmed glasses, wearing a soft blue knitted sweater, grey trousers and brown ankle boots"
PAPA = "a stocky man of about 38 with short brown hair, a short neat brown beard, round thin-rimmed glasses, wearing a grey knitted sweater, brown trousers and brown shoes"
LEA = "a 3-month-old baby girl with a few wisps of brown hair and chubby cheeks, wearing a pink onesie"
LUCID = {
 "maman": f"A single character: {MAMAN}, standing relaxed, arms by her sides. {LOOK}",
 "papa": f"A single character: {PAPA}, standing relaxed, arms by his sides. {LOOK}",
 "lea-bebe": f"A single character: {LEA}, sitting on the ground, smiling. {LOOK}",
 "maman-porte-lea": f"Two characters only: {MAMAN}, standing and holding {LEA} securely against her chest with both arms, the baby's head resting on her shoulder. {LOOK}",
 "papa-porte-lea": f"Two characters only: {PAPA}, standing and holding {LEA} securely against his chest with both arms, the baby's head resting on his shoulder. {LOOK}",
}
acc, tok = os.environ["CLOUDFLARE_ACCOUNT_ID"], os.environ["CLOUDFLARE_API_TOKEN"]
logf = OUT + "resultats.json"
os.makedirs(OUT, exist_ok=True)
log = json.load(open(logf)) if os.path.exists(logf) else {}
def call(model, data, ctype):
    req = urllib.request.Request(f"https://api.cloudflare.com/client/v4/accounts/{acc}/ai/run/{model}", data=data, headers={"Authorization": f"Bearer {tok}", "Content-Type": ctype})
    try:
        d = json.load(urllib.request.urlopen(req, timeout=300))
    except urllib.error.HTTPError as e:
        print("ERREUR", model, e.code, e.read().decode()[:600]); sys.exit(1)
    img = (d.get("result") or {}).get("image")
    if not img: print("PAS D'IMAGE", json.dumps(d)[:500]); sys.exit(1)
    return base64.b64decode(img)
def save(k, data, model, prompt, refs=()):
    ext = ".png" if data[:4] == b"\x89PNG" else ".jpg"
    open(OUT + k + ext, "wb").write(data)
    log[k] = {"model": model, "prompt": prompt, "references": list(refs), "fichier": OUT + k + ext}
    json.dump(log, open(logf, "w"), ensure_ascii=False, indent=2); print("OK", k)
done = lambda k: any(os.path.exists(OUT + k + e) for e in (".png", ".jpg"))
for k, prompt in LUCID.items():
    if done(k): print("déjà fait", k); continue
    body = json.dumps({"prompt": prompt, "width": 768, "height": 1024, "num_steps": 25, "seed": 7}).encode()
    save(k, call("@cf/leonardo/lucid-origin", body, "application/json"), "@cf/leonardo/lucid-origin", prompt)
# klein 9b avec nos personnages générés comme références
k = "maman-porte-lea-klein-ref"
if not done(k):
    refs = [log["maman"]["fichier"], log["lea-bebe"]["fichier"]]
    prompt = ("Input image 0 shows Maman, input image 1 shows baby Léa: keep exactly their faces, hair, glasses and clothes, and the same drawing style. "
              "Draw Maman standing and holding baby Léa securely against her chest with both arms, the baby's head on her shoulder. Only these two characters, "
              "full body, isolated on a plain white background, no text.")
    bd = uuid.uuid4().hex; body = b""
    for n, v in {"prompt": prompt, "width": "768", "height": "1024"}.items():
        body += f"--{bd}\r\nContent-Disposition: form-data; name=\"{n}\"\r\n\r\n{v}\r\n".encode()
    for i, f in enumerate(refs):
        b = io.BytesIO(); Image.open(f).convert("RGB").resize((384, 512)).save(b, "PNG")
        body += f"--{bd}\r\nContent-Disposition: form-data; name=\"input_image_{i}\"; filename=\"{i}.png\"\r\nContent-Type: image/png\r\n\r\n".encode() + b.getvalue() + b"\r\n"
    body += f"--{bd}--\r\n".encode()
    save(k, call("@cf/black-forest-labs/flux-2-klein-9b", body, f"multipart/form-data; boundary={bd}"), "@cf/black-forest-labs/flux-2-klein-9b", prompt, refs)
