#!/usr/bin/env python3
"""Génère les 7 vignettes de « la première année de Léa » en crayon, une par une, avec Leonardo Phoenix sur Cloudflare Workers AI.
Usage : python3 -I outils/generer_vignettes.py @cf/leonardo/phoenix-1.0 0,1,2,3,4,5,6 [dossier_de_sortie]
Variables d'environnement : CLOUDFLARE_API_TOKEN (permission Workers AI) et CLOUDFLARE_ACCOUNT_ID.
Chaque scène ne décrit que les personnages présents (sinon le modèle ajoute des personnes) et ne contient ni titre ni date (il les recopie en lettres)."""
import base64, json, os, sys, time, urllib.error, urllib.request
STYLE = ("Very fine graphite pencil drawing on off-white sketchbook paper, completely uncoloured (no colour anywhere, not even on clothes, everything in soft greys of graphite): delicate thin light grey pencil lines, never heavy black outlines, "
         "light hatching and cross-hatching, soft smudged shading, slightly wobbly imperfect strokes with visible pencil pressure, fine paper grain, truly handmade, never digital. "
         "A single small round vignette, centred, its edges fading softly into blank paper, generous empty margins around it.")
CHARS = ("The family, always the same: baby girl Léa with short dark hair in a simple pale onesie; her mother with long dark hair, round glasses and a knitted sweater; "
         "her father with short dark hair, a short beard, round glasses and a chunky knitted sweater. Small simple figures with gentle faces, never photorealistic.")
END = " No text, no letters, no numbers, no border, no frame."
M = "the mother (long dark hair, round glasses, knitted sweater)"
F = "the father (short dark hair, short beard, round glasses, chunky knitted sweater)"
B = "the baby girl (short dark hair, simple pale onesie)"
SCENES = [
 ("01-premier-sourire", f"Cast: only {M} and {B}, a newborn. Scene: the mother holds the sleeping newborn baby in her arms beside a wooden cradle with a small blanket and a stuffed rabbit; soft daylight from a window; a crescent moon and a few small stars."),
 ("02-bapteme", f"Cast: exactly three people: {M} holding the 2-month-old {B} lying in her arms, wrapped in a long white christening gown, and {F} standing close beside them. Scene: they stand in front of a small village chapel with a bell tower; white peonies in the foreground. The baby is carried, never standing."),
 ("03-bain-de-mer", "Cast: only the father (short dark hair, short beard, round glasses) and the baby girl, one single baby. The father wears a short-sleeved t-shirt and swim shorts, no sweater, no coat; the baby wears a tiny one-piece swimsuit and a little sun hat. Scene: on a summer beach the father stands knee-deep in calm shallow water and holds the baby girl in his arms, both looking at the small waves; two seagulls, the low sun on the horizon."),
 ("04-premiere-dent", f"Cast: only {M} and {B}, a 6-month-old baby. Scene: the mother sits on a soft rug in a living room; the baby sits in front of her and chews a wooden teething ring; a few soft toys around them."),
 ("05-moka", f"Cast: only {B}, sitting, plus a friendly brown dog with a white patch on one ear. No adult in the picture. Scene: in a garden the baby girl sits on the grass and reaches out a hand to the dog, which sits calmly facing her; a bowl and a ball beside them."),
 ("06-premier-noel", f"Cast: exactly three people: {M} holding the 9-month-old {B} in her arms, and {F} beside them with an arm around them. Scene: the three of them stand outside a cosy small house with a smoking chimney; behind them a decorated Christmas tree glows in the window; a little snow. The baby is carried, never standing on her own."),
 ("07-premier-anniversaire", f"Cast: {M}, {F} and {B}, a one-year-old sitting in a high chair. Scene: the three of them around a kitchen table with a two-tier birthday cake topped with a single lit candle; a little confetti."),
]
OUT = sys.argv[3] if len(sys.argv) > 3 else 'exemples/vignettes-ia'


def run(model, idx, w=768, h=768):
    name, scene = SCENES[idx]
    body = {"prompt": f"{STYLE} {scene} Small simple figures with gentle faces, never photorealistic.{END}", "width": w, "height": h, "num_steps": 28, "guidance": 7,
            "negative_prompt": "caption, handwriting, date, title, colour, color, pink, red, blue, yellow, green, painting, watercolor, black ink, heavy outlines, thick lines, photograph, 3d render, text, letters, numbers, border, frame, signature, extra people, duplicate"}
    req = urllib.request.Request(f"https://api.cloudflare.com/client/v4/accounts/{os.environ['CLOUDFLARE_ACCOUNT_ID']}/ai/run/{model}", data=json.dumps(body).encode(),
                                 headers={'Authorization': 'Bearer ' + os.environ['CLOUDFLARE_API_TOKEN'], 'Content-Type': 'application/json'})
    try:
        resp = urllib.request.urlopen(req, timeout=240); raw = resp.read(); ct = resp.headers.get('content-type', '')
    except urllib.error.HTTPError as e:
        print(name, 'HTTP', e.code, e.read().decode()[:400]); return False
    out = f"{OUT}/{name}.jpg"
    if 'json' in ct:
        r = json.loads(raw); img = (r.get('result') or {}).get('image')
        if not img: print(name, 'réponse inattendue', json.dumps(r)[:300]); return False
        raw = base64.b64decode(img)
    open(out, 'wb').write(raw); print(name, 'ok', len(raw), 'octets', ct); return True
if __name__ == '__main__':
    model = sys.argv[1]
    for i in [int(x) for x in sys.argv[2].split(',')]:
        if not run(model, i): sys.exit(1)
