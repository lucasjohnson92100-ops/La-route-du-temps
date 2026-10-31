# Pose les textes (titre, dates, noms des souvenirs) sur un tableau généré : repère les étiquettes vides dessinées par l'IA
# (rectangles clairs bordés d'un trait), met le titre dans la plus haute et la plus large (le cartouche), puis attribue
# les autres aux souvenirs du bas vers le haut. Les textes sont écrits par le code, jamais par l'IA.
# Panneaux : si textes.json a une liste « panneaux » ([{"index": n° du souvenir en partant de 0, "texte": "Lisbonne"}]), le nom est aussi
# posé sur le panneau vierge de ce souvenir : on cherche, près de son étiquette, la planche rectangulaire (vue de face, bord fin, intérieur
# uni) la plus grande, même légèrement penchée, et le texte suit son inclinaison. Si aucune planche n'est trouvée, le nom est signalé et
# listé dans <sortie>-panneaux-a-placer.txt, jamais posé au hasard.
# Depuis la racine : python3 tests-ia/poser_textes.py <tableau.png> <textes.json> <sortie.png>
# textes.json : {"titre": "...", "sous_titre": "...", "souvenirs": [{"date": "...", "titre": "..."}, ...], "panneaux": [...]} (du premier au dernier)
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
    if cv2.cvtColor(np.asarray(im)[y + h // 5: y + h - h // 5, x + w // 12: x + w - w // 12], cv2.COLOR_RGB2HSV)[..., 1].mean() > 55: continue   # étiquette = papier crème ; une planche colorée n'en est pas une
    boxes.append((x, y, w, h))
# un même cadre est souvent trouvé deux fois (bord intérieur et extérieur) : on garde le plus grand
boxes.sort(key=lambda b: -b[2] * b[3]); kept = []
for b in boxes:
    if all(not (abs(b[0] - k[0]) < k[2] * 0.3 and abs(b[1] - k[1]) < k[3] * 0.6) for k in kept): kept.append(b)
kept.sort(key=lambda b: b[1])
if not kept and not T.get("panneaux"): sys.exit("aucune étiquette trouvée")
cart = max(kept[:2], key=lambda b: b[2]) if kept and kept[0][1] < H * 0.15 else None   # cartouche : tout en haut
labels = sorted([b for b in kept if b is not cart], key=lambda b: -b[1])        # du bas vers le haut
print(f"cartouche : {'oui' if cart else 'non'} ; étiquettes : {len(labels)} ; souvenirs : {len(T.get('souvenirs', []))}")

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
if cart and T.get("titre"):
    x, y, w, h = cart; m = h * 0.12
    write((x + w * 0.05, y + m, w * 0.9, h - 2 * m), [(T["titre"], False, 0.62)] + ([(T["sous_titre"], True, 0.38)] if T.get("sous_titre") else []))
for b, s in zip(labels, T.get("souvenirs", [])):
    x, y, w, h = b; m = h * 0.1
    write((x + w * 0.04, y + m, w * 0.92, h - 2 * m), [(s["date"], True, 0.42), (s["titre"], False, 0.58)])
if T.get("souvenirs") and len(labels) != len(T["souvenirs"]): print("ATTENTION : le nombre d'étiquettes ne correspond pas au nombre de souvenirs, à vérifier")

# 3. Panneaux : planches vierges repérées dans les vignettes
def board_candidates():
    taken = [b for b in kept]                                   # étiquettes et cartouche : jamais des panneaux
    out = []
    for c in cnts:
        (cx, cy), (rw, rh), _ = cv2.minAreaRect(c)
        L, S = max(rw, rh), min(rw, rh)
        if S < 6 or L < 0.05 * W or not 0.0006 * W * H <= L * S <= 0.15 * W * H or not 1.25 <= L / S <= 5: continue   # ni lucarne minuscule, ni cadre qui prend toute l'image
        if cv2.contourArea(c) < 0.7 * L * S or not 4 <= len(cv2.approxPolyDP(c, 0.03 * cv2.arcLength(c, True), True)) <= 8: continue
        box = cv2.boxPoints(cv2.minAreaRect(c))
        zone = lambda k: ((box - [cx, cy]) * k + [cx, cy]).astype(np.int32)       # le rectangle agrandi ou réduit autour de son centre
        inner = np.zeros(g.shape, np.uint8); cv2.fillConvexPoly(inner, zone(0.7), 255)
        ring = np.zeros(g.shape, np.uint8); cv2.fillConvexPoly(ring, zone(1.5), 255); cv2.fillConvexPoly(ring, zone(1.15), 0)
        rgb = np.asarray(im); pin, pr = rgb[inner > 0], rgb[ring > 0]
        if len(pin) < 20 or len(pr) < 20: continue
        std = float(pin.std(axis=0).mean()); contrast = float(np.abs(pin.mean(axis=0) - pr.mean(axis=0)).max())
        big = L * S > 0.004 * W * H                              # une grande planche peut être en bois veiné et peu contrastée ; une petite doit être nette
        if std > (28 if big else 16) or contrast < (7 if big else 10): continue   # planche à l'intérieur uni, qui se distingue de ce qui l'entoure
        if any(abs(cx - (x + w / 2)) < w * 0.6 and abs(cy - (y + h / 2)) < h * 0.8 for x, y, w, h in taken): continue
        e1, e2 = box[1] - box[0], box[2] - box[1]; v = e1 if np.linalg.norm(e1) >= np.linalg.norm(e2) else e2    # le long côté
        ang = (float(np.degrees(np.arctan2(v[1], v[0]))) + 90) % 180 - 90                                     # inclinaison dans (-90, 90]
        if abs(ang) > 30: continue                               # une planche est posée droite : on écarte fenêtres et volets
        out.append(dict(cx=cx, cy=cy, L=L, S=S, ang=ang, lum=float(pin.mean()), std=std, score=L * S / (1 + std / 8)))
    out.sort(key=lambda b: -b["score"]); ded = []
    for b in out:                                                # un même cadre est trouvé deux fois (bord intérieur et extérieur)
        if all(abs(b["cx"] - k["cx"]) > k["L"] * 0.35 or abs(b["cy"] - k["cy"]) > k["S"] * 0.8 for k in ded): ded.append(b)
    return ded

def write_sign(b, text):
    lw, sh = int(b["L"] * 0.8), int(b["S"] * 0.7)
    path = "tests-ia/polices/IMFellEnglish-Regular.ttf"; words = text.split(); layer = Image.new("RGBA", (int(b["L"]), int(b["S"])), (0, 0, 0, 0)); ld = ImageDraw.Draw(layer)
    for nl in (1, 2):                                            # une ligne si elle reste lisible, sinon deux
        rows = [text] if nl == 1 or len(words) < 2 else [" ".join(words[: len(words) // 2]), " ".join(words[len(words) // 2:])]
        for size in range(int(sh / nl), 5, -1):
            f = ImageFont.truetype(path, size)
            if max(ld.textlength(r, font=f) for r in rows) <= lw and size * 1.15 * nl <= sh: break
        if size >= sh * 0.42 or nl == 2 or len(words) < 2: break
    col = (74, 54, 35, 255) if b["lum"] > 150 else (244, 232, 200, 255)
    for i, r in enumerate(rows): ld.text((b["L"] / 2, b["S"] / 2 + (i - (len(rows) - 1) / 2) * size * 1.15), r, font=f, fill=col, anchor="mm")
    layer = layer.rotate(-b["ang"], expand=True, resample=Image.BICUBIC)
    im.paste(layer, (int(b["cx"] - layer.width / 2), int(b["cy"] - layer.height / 2)), layer)

missing = []
if T.get("panneaux"):
    cands = board_candidates(); used = set()
    for sg in sorted(T["panneaux"], key=lambda t: t["index"]):
        lab = labels[sg["index"]] if sg["index"] < len(labels) else None
        def prox(b): return max(0.15, 1 - np.hypot(b["cx"] - (lab[0] + lab[2] / 2), b["cy"] - (lab[1] + lab[3] / 2)) / (0.5 * W)) if lab else 0.5
        ok = [(b["score"] * prox(b), i) for i, b in enumerate(cands) if i not in used and (not lab or prox(b) > 0.15)]
        if not ok: missing.append(sg); print(f"PANNEAU « {sg['texte']} » (souvenir {sg['index'] + 1}) : aucune planche vierge trouvée"); continue
        _, i = max(ok); used.add(i); write_sign(cands[i], sg["texte"]); b = cands[i]
        print(f"panneau « {sg['texte']} » (souvenir {sg['index'] + 1}) : planche en ({b['cx']:.0f}, {b['cy']:.0f}), {b['L']:.0f}×{b['S']:.0f}, inclinée de {b['ang']:.1f}°")
    if missing: open(out[:-4] + "-panneaux-a-placer.txt", "w", encoding="utf-8").write("\n".join(f"souvenir {m['index'] + 1} : {m['texte']}" for m in missing) + "\n")
im.save(out); print("affiche :", out)
