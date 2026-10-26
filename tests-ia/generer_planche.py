# Planche complète en UNE seule génération Lucid Origin (Leonardo, sur Cloudflare, gratuit) : toute la famille et toutes les poses
# dans la même image, pour que les personnages restent identiques. Puis découpage des 6 cases, détourage, et affiche de Léa.
# Depuis la racine : python3 tests-ia/generer_planche.py   (jeton lu dans CLOUDFLARE_API_TOKEN, jamais écrit)
# Une planche déjà générée n'est jamais refaite : supprimer resultats-planche/planche.jpg pour recommencer.
# Personnages fictifs décrits par le texte : jamais de photo de personne réelle.
import json, os, sys, base64, subprocess, urllib.request, urllib.error
from collections import deque
import numpy as np
from PIL import Image, ImageFilter
OUT = "tests-ia/resultats-planche/"
W, H, COLS, ROWS = 2048, 1152, 3, 2
MAMAN = "Maman, a slim woman of about 35 with long straight chestnut-brown hair past her shoulders, round thin-rimmed glasses, a soft blue cable-knit sweater, grey trousers, brown ankle boots"
PAPA = "Papa, a stocky man of about 38 with short brown hair, a short neat brown beard, round thin-rimmed glasses, a grey knitted sweater, brown trousers, brown shoes"
LEA = "Léa, a baby girl with a few wisps of light brown hair and chubby cheeks, in a full-length pink onesie covering her legs and feet"
CASES = [  # dans l'ordre de lecture : ligne du haut puis ligne du bas, de gauche à droite
 ("maman", "Maman standing alone, relaxed, arms by her sides"),
 ("papa", "Papa standing alone, relaxed, arms by his sides"),
 ("lea-bebe", "baby Léa alone, sitting on the ground, smiling"),
 ("maman-porte-lea", "Maman standing, holding baby Léa securely in both arms against her chest, the baby's head near her shoulder"),
 ("papa-porte-lea", "Papa standing, holding baby Léa securely in both arms against his chest, the baby's head near his shoulder"),
 ("maman-papa-main", "Maman and Papa standing side by side holding hands"),
]
PROMPT = (
 "A character model sheet for a hand-drawn keepsake poster: a clean grid of 6 separate small illustrations, 3 columns and 2 rows, "
 "each one isolated and centred in its own cell with generous white space around it, all on one plain white background, no frames, no borders, no text, no labels, no numbers, no signature. "
 f"The same three characters appear in every cell and must look exactly identical each time (same faces, hair, glasses, beard, clothes, proportions): {MAMAN}; {PAPA}; {LEA}. "
 "Cells, top row left to right: " + "; ".join(c[1] for c in CASES[:3]) + ". Bottom row left to right: " + "; ".join(c[1] for c in CASES[3:]) + ". "
 "Every figure is full body, facing the viewer, standing on nothing but a small soft shadow. "
 "Style: soft antique map illustration, fine sepia ink linework with gentle watercolor washes in muted colours, warm and charming, slightly stylised natural proportions, "
 "simple friendly faces with small eyes and rosy cheeks, neat hands with five fingers, one consistent drawing style for the whole sheet.")

os.makedirs(OUT + "detoure", exist_ok=True)
planche = OUT + "planche.jpg"
if os.path.exists(planche):
    print("déjà générée :", planche)
else:
    acc, tok = os.environ["CLOUDFLARE_ACCOUNT_ID"], os.environ["CLOUDFLARE_API_TOKEN"]
    body = json.dumps({"prompt": PROMPT, "width": W, "height": H, "num_steps": 30, "seed": 11}).encode()
    req = urllib.request.Request(f"https://api.cloudflare.com/client/v4/accounts/{acc}/ai/run/@cf/leonardo/lucid-origin", data=body,
                                 headers={"Authorization": f"Bearer {tok}", "Content-Type": "application/json"})
    try:
        d = json.load(urllib.request.urlopen(req, timeout=300))
    except urllib.error.HTTPError as e:
        print("ERREUR", e.code, e.read().decode()[:600]); sys.exit(1)
    img = (d.get("result") or {}).get("image")
    if not img: print("PAS D'IMAGE", json.dumps(d)[:500]); sys.exit(1)
    open(planche, "wb").write(base64.b64decode(img))
    json.dump({"model": "@cf/leonardo/lucid-origin", "taille": f"{W}x{H}", "steps": 30, "seed": 11, "prompt": PROMPT, "cases": [c[0] for c in CASES]},
              open(OUT + "resultats.json", "w"), ensure_ascii=False, indent=2)
    print("OK planche")

# Découpage : chaque case de la grille, fond blanc rendu transparent, on garde la plus grande forme (le personnage), pas les traces parasites.
src = Image.open(planche).convert("RGB"); cw, ch = src.width // COLS, src.height // ROWS
for i, (k, _) in enumerate(CASES):
    cell = src.crop(((i % COLS) * cw, (i // COLS) * ch, (i % COLS + 1) * cw, (i // COLS + 1) * ch))
    im = np.asarray(cell).astype(float)
    bg = np.median(np.concatenate([im[:12, :12].reshape(-1, 3), im[:12, -12:].reshape(-1, 3), im[-12:, :12].reshape(-1, 3), im[-12:, -12:].reshape(-1, 3)]), axis=0)
    a = np.clip((np.sqrt(((im - bg) ** 2).sum(2)) - 16) / 28, 0, 1)
    s = 4; m = a[::s, ::s] > 0.3; h, w = m.shape; lab = np.zeros((h, w), int); sizes = [0]
    for y in range(h):
        for x in range(w):
            if m[y, x] and not lab[y, x]:
                n = len(sizes); lab[y, x] = n; q = deque([(y, x)]); c = 0
                while q:
                    cy, cx = q.popleft(); c += 1
                    for dy in (-2, -1, 0, 1, 2):
                        for dx in (-2, -1, 0, 1, 2):
                            ny, nx = cy + dy, cx + dx
                            if 0 <= ny < h and 0 <= nx < w and m[ny, nx] and not lab[ny, nx]: lab[ny, nx] = n; q.append((ny, nx))
                sizes.append(c)
    if len(sizes) == 1: print("case vide :", k); continue
    keep = [j for j in range(1, len(sizes)) if sizes[j] >= 0.15 * max(sizes[1:])]
    km = np.kron(np.isin(lab, keep), np.ones((s, s)))[:im.shape[0], :im.shape[1]]
    km = np.asarray(Image.fromarray((km * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))) / 255
    al = (a * km * 255).astype(np.uint8); ys, xs = np.where(al > 40)
    cell.putalpha(Image.fromarray(al))
    cell.crop((xs.min() - 4, ys.min() - 4, xs.max() + 4, ys.max() + 4)).save(OUT + f"detoure/{k}.png")
    print("découpé", k)

# Affiche de Léa : objets générés + personnages de la planche
subprocess.run(["node", "tests-ia/composer.js", OUT + "detoure", OUT + "affiche.png"], check=True,
               env={**os.environ, "NODE_PATH": subprocess.run(["npm", "root", "-g"], capture_output=True, text=True).stdout.strip()})
