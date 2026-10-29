# Pose les textes (titre, dates, noms des souvenirs) sur un tableau généré : repère les étiquettes vides dessinées par l'IA
# (rectangles clairs bordés d'un trait), met le titre dans la plus haute et la plus large (le cartouche), puis attribue
# les autres aux souvenirs du bas vers le haut. Les textes sont écrits par le code, jamais par l'IA.
# Depuis la racine : python3 tests-ia/poser_textes.py <tableau.png> <textes.json> <sortie.png>
# textes.json : {"titre": "...", "sous_titre": "...", "souvenirs": [{"date": "...", "titre": "..."}, ...]} (du premier au dernier)
# Nécessite OpenCV et Pillow : pip install opencv-python-headless pillow. Police du site (IM Fell English, licence OFL) dans tests-ia/polices/.
import json, sys
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
src, textes, out = sys.argv[1:4]
T = json.load(open(textes, encoding="utf-8"))
im = Image.open(src).convert("RGB"); W, H = im.size
g = cv2.cvtColor(np.asarray(im), cv2.COLOR_RGB2GRAY)

# 1. Étiquettes vides : contours fermés à 4 coins, plus larges que hautes, intérieur clair et uni
lines = cv2.adaptiveThreshold(g, 255, cv2.ADAPTIVE_THRESH_MEAN_C, cv2.THRESH_BINARY_INV, 15, 8)
cnts, _ = cv2.findContours(lines, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
boxes = []
for c in cnts:
    x, y, w, h = cv2.boundingRect(c)
    if w < W * 0.06 or h < H * 0.012 or w * h > W * H * 0.08 or w < 1.6 * h: continue
    poly = cv2.approxPolyDP(c, 0.02 * cv2.arcLength(c, True), True)
    if not 4 <= len(poly) <= 8 or cv2.contourArea(c) < 0.75 * w * h: continue
    inner = g[y + h // 5: y + h - h // 5, x + w // 12: x + w - w // 12]
    if inner.size == 0 or inner.mean() < 200 or inner.std() > 14: continue
    boxes.append((x, y, w, h))
# un même cadre est souvent trouvé deux fois (bord intérieur et extérieur) : on garde le plus grand
boxes.sort(key=lambda b: -b[2] * b[3]); kept = []
for b in boxes:
    if all(not (abs(b[0] - k[0]) < k[2] * 0.3 and abs(b[1] - k[1]) < k[3] * 0.6) for k in kept): kept.append(b)
kept.sort(key=lambda b: b[1])
if not kept: sys.exit("aucune étiquette trouvée")
cart = max(kept[:2], key=lambda b: b[2]) if kept[0][1] < H * 0.15 else None   # cartouche : tout en haut
labels = sorted([b for b in kept if b is not cart], key=lambda b: -b[1])        # du bas vers le haut
print(f"cartouche : {'oui' if cart else 'non'} ; étiquettes : {len(labels)} ; souvenirs : {len(T['souvenirs'])}")

# 2. Textes, à la police du site, centrés et ajustés à chaque étiquette
d = ImageDraw.Draw(im); INK = (74, 54, 35)
def fit(text, box_w, box_h, italic=False, maxfrac=0.62):
    path = f"tests-ia/polices/IMFellEnglish-{'Italic' if italic else 'Regular'}.ttf"
    for size in range(max(int(box_h * maxfrac), 7), 6, -1):
        f = ImageFont.truetype(path, size)
        if d.textlength(text, font=f) <= box_w * 0.9: return f
    return ImageFont.truetype(path, 7)
def write(box, lines):  # lines : [(texte, italique, part de hauteur)]
    x, y, w, h = box; tot = sum(p for _, _, p in lines); cy = y
    for text, it, p in lines:
        hh = h * p / tot; f = fit(text, w, hh, it, 0.78)
        d.text((x + w / 2, cy + hh / 2), text, font=f, fill=INK, anchor="mm"); cy += hh
if cart:
    x, y, w, h = cart; m = h * 0.12
    write((x + w * 0.05, y + m, w * 0.9, h - 2 * m), [(T["titre"], False, 0.62)] + ([(T["sous_titre"], True, 0.38)] if T.get("sous_titre") else []))
for b, s in zip(labels, T["souvenirs"]):
    x, y, w, h = b; m = h * 0.1
    write((x + w * 0.04, y + m, w * 0.92, h - 2 * m), [(s["date"], True, 0.42), (s["titre"], False, 0.58)])
if len(labels) != len(T["souvenirs"]): print("ATTENTION : le nombre d'étiquettes ne correspond pas au nombre de souvenirs, à vérifier")
im.save(out); print("affiche :", out)
