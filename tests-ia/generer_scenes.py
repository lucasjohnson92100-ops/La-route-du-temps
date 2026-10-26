# Six TABLEAUX complets (la famille dans son décor, avec le contexte précis de chaque souvenir de Léa), en UNE seule génération
# Lucid Origin (Leonardo, sur Cloudflare, gratuit) pour que la famille reste la même d'un tableau à l'autre.
# Puis découpage des 6 cases, détourage du fond blanc, et affiche de Léa avec ces tableaux à la place des dessins.
# Depuis la racine : python3 tests-ia/generer_scenes.py   (jeton lu dans CLOUDFLARE_API_TOKEN, jamais écrit)
# Une planche déjà générée n'est jamais refaite : supprimer resultats-scenes/planche.jpg pour recommencer.
# Personnages fictifs décrits par le texte : jamais de photo de personne réelle.
import json, os, sys, base64, subprocess, urllib.request, urllib.error
from collections import deque
import numpy as np
from PIL import Image, ImageFilter
OUT = "tests-ia/resultats-scenes/"
W, H, COLS, ROWS = 2304, 1536, 3, 2
MAMAN = "Maman: a slim woman of about 35, long straight chestnut-brown hair past her shoulders, round thin-rimmed glasses, soft blue cable-knit sweater, grey trousers, brown ankle boots"
PAPA = "Papa: a stocky man of about 38, short brown hair, short neat brown beard, round thin-rimmed glasses, grey knitted sweater, brown trousers, brown shoes"
LEA = "Léa: their baby girl, a few wisps of light brown hair, chubby cheeks, pink onesie"
# (clé de l'icône du souvenir dans index.html, titre, scène précise) : mêmes souvenirs et mêmes détails que l'exemple SAMPLE
SCENES = [
 ("cradle", "Premier sourire, 20 avril 2025",
  "night in a cosy nursery: Maman stands beside a wooden rocking cradle with a soft blue blanket, holding one-month-old Léa in her arms; Léa gives her very first smile; a small grey plush rabbit sits in the cradle; moonlight and a crescent moon through the window"),
 ("chapel", "Baptême, 8 juin 2025",
  "a sunny June morning in front of the open wooden door of a small stone chapel with a pale blue roof and a little bell tower: Maman holds three-month-old Léa, dressed in a white christening gown, Papa stands close beside them with his arm around Maman; flowers along the path"),
 ("ship", "Premier voyage à Lisbonne, 14 juillet 2025",
  "summer on the deck of a small wooden sailing boat with two red sails, arriving in Lisbon: Papa holds four-month-old Léa in a little sun hat, both looking at the hills of Lisbon with orange roofs and a yellow tram in the distance; seagulls in the sky"),
 ("puppy", "Rencontre avec Moka, 8 novembre 2025",
  "an autumn afternoon in the neighbour's garden with falling orange leaves: eight-month-old Léa sits on the grass and reaches out a hand to Moka, a friendly brown puppy with one white patch on its ear, who sniffs her hand; a small red ball nearby"),
 ("house", "Premier Noël, 25 décembre 2025",
  "a snowy Christmas day in front of a small yellow house with a pink roof and a green door: a decorated Christmas tree with lights in the front garden; Maman holds nine-month-old Léa, who wears a pink knitted bonnet, Papa beside them; light snowflakes falling"),
 ("steps", "Premiers pas, 14 février 2026",
  "a bright living room with a wooden floor: eleven-month-old Léa, standing on her own, takes her very first steps holding the string of a pink wooden pull-along duck toy; Maman kneels a little further away with open arms and a delighted smile"),
]
PROMPT = (
 "Six small illustrated scenes for a keepsake poster, arranged in a clean grid of 3 columns and 2 rows on plain white paper, with wide white margins between them. "
 "Each scene is a complete little tableau painted as a soft rounded vignette whose edges fade gently into the white paper, no frames, no borders, no text, no captions, no numbers, no signature. "
 f"The same family appears in the scenes and must look exactly identical every time (same faces, hair, glasses, beard, clothes, proportions). {MAMAN}. {PAPA}. {LEA}. "
 "Only the people named in a scene appear in it, nobody else. "
 + " ".join(f"Scene {i + 1} ({'top' if i < 3 else 'bottom'} row, {['left', 'middle', 'right'][i % 3]}): {s[2]}." for i, s in enumerate(SCENES)) + " "
 "Style: soft antique map illustration, fine sepia ink linework with gentle watercolor washes in muted sage green, dusty rose, faded teal and warm ochre, warm and tender, "
 "slightly stylised natural proportions, simple friendly faces with small eyes and rosy cheeks, babies held securely and naturally, neat hands with five fingers, one consistent drawing style for all six scenes.")

os.makedirs(OUT + "detoure", exist_ok=True)
planche = OUT + "planche.jpg"
if os.path.exists(planche):
    print("déjà générée :", planche)
else:
    acc, tok = os.environ["CLOUDFLARE_ACCOUNT_ID"], os.environ["CLOUDFLARE_API_TOKEN"]
    body = json.dumps({"prompt": PROMPT, "width": W, "height": H, "num_steps": 30, "seed": 21}).encode()
    req = urllib.request.Request(f"https://api.cloudflare.com/client/v4/accounts/{acc}/ai/run/@cf/leonardo/lucid-origin", data=body,
                                 headers={"Authorization": f"Bearer {tok}", "Content-Type": "application/json"})
    try:
        d = json.load(urllib.request.urlopen(req, timeout=300))
    except urllib.error.HTTPError as e:
        print("ERREUR", e.code, e.read().decode()[:600]); sys.exit(1)
    img = (d.get("result") or {}).get("image")
    if not img: print("PAS D'IMAGE", json.dumps(d)[:500]); sys.exit(1)
    open(planche, "wb").write(base64.b64decode(img))
    json.dump({"model": "@cf/leonardo/lucid-origin", "taille": f"{W}x{H}", "steps": 30, "seed": 21, "prompt": PROMPT,
               "scenes": [{"icone": s[0], "titre": s[1], "scene": s[2]} for s in SCENES]}, open(OUT + "resultats.json", "w"), ensure_ascii=False, indent=2)
    print("OK planche")

# Découpage des 6 cases : le blanc du papier devient transparent ; on garde le tableau (les grandes formes), pas les traces isolées.
src = Image.open(planche).convert("RGB"); cw, ch = src.width // COLS, src.height // ROWS
for i, (icon, titre, _) in enumerate(SCENES):
    cell = src.crop(((i % COLS) * cw, (i // COLS) * ch, (i % COLS + 1) * cw, (i // COLS + 1) * ch))
    im = np.asarray(cell).astype(float)
    bg = np.median(np.concatenate([im[:12, :12].reshape(-1, 3), im[:12, -12:].reshape(-1, 3), im[-12:, :12].reshape(-1, 3), im[-12:, -12:].reshape(-1, 3)]), axis=0)
    a = np.clip((np.sqrt(((im - bg) ** 2).sum(2)) - 10) / 30, 0, 1)
    s = 4; m = a[::s, ::s] > 0.2; h, w = m.shape; lab = np.zeros((h, w), int); sizes = [0]
    for y in range(h):
        for x in range(w):
            if m[y, x] and not lab[y, x]:
                n = len(sizes); lab[y, x] = n; q = deque([(y, x)]); c = 0
                while q:
                    cy, cx = q.popleft(); c += 1
                    for dy in (-3, -2, -1, 0, 1, 2, 3):
                        for dx in (-3, -2, -1, 0, 1, 2, 3):
                            ny, nx = cy + dy, cx + dx
                            if 0 <= ny < h and 0 <= nx < w and m[ny, nx] and not lab[ny, nx]: lab[ny, nx] = n; q.append((ny, nx))
                sizes.append(c)
    if len(sizes) == 1: print("case vide :", titre); continue
    keep = [j for j in range(1, len(sizes)) if sizes[j] >= 0.03 * max(sizes[1:])]
    km = np.kron(np.isin(lab, keep), np.ones((s, s)))[:im.shape[0], :im.shape[1]]
    km = np.asarray(Image.fromarray((km * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(11))) / 255
    al = (a * km * 255).astype(np.uint8); ys, xs = np.where(al > 30)
    cell.putalpha(Image.fromarray(al))
    c = cell.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)); cw2, ch2 = c.size; side = max(cw2, ch2)
    sq = Image.new("RGBA", (side, side), (0, 0, 0, 0)); sq.paste(c, ((side - cw2) // 2, (side - ch2) // 2))
    sq.resize((600, 600), Image.LANCZOS).save(OUT + f"detoure/{icon}.png")
    print("découpé", titre)

# Affiche de Léa : chaque souvenir montre son tableau (famille comprise), sans personnage ajouté par le code
subprocess.run(["node", "tests-ia/composer_scenes.js", OUT + "detoure", OUT + "affiche.png"], check=True,
               env={**os.environ, "NODE_PATH": subprocess.run(["npm", "root", "-g"], capture_output=True, text=True).stdout.strip()})
