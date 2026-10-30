# Test de la pose des noms sur les panneaux, SANS image générée avec panneaux (aucun quota disponible) : on prend une affiche réelle
# (tests-ia/resultats-tableaux/tableau-couple-nanobanana2.png, avec ses fenêtres, toits et étiquettes qui servent de pièges) et on y peint
# soi-même trois planches vierges à des endroits plausibles (une sable, une verte penchée, une bleue). C'est un test de la détection
# et du dessin du texte, pas une preuve de ce que fera le modèle d'images.
# Depuis la racine : python3 tests-ia/tester_panneaux.py   → tests-ia/resultats-panneaux/test-synthetique*.png
import json, os, subprocess, sys
from PIL import Image, ImageDraw
OUT = "tests-ia/resultats-panneaux/"; os.makedirs(OUT, exist_ok=True)
im = Image.open("tests-ia/resultats-tableaux/tableau-couple-nanobanana2.png").convert("RGB")
INK = (74, 54, 35)
def planche(cx, cy, w, h, fill, ang=0):
    L = Image.new("RGBA", (w + 40, h + 80), (0, 0, 0, 0)); d = ImageDraw.Draw(L); ox, oy = 20, 8
    for px in (ox + w * 0.2, ox + w * 0.8): d.rectangle([px - 2, oy + h, px + 2, oy + h + 60], fill=INK + (255,))   # deux poteaux
    d.rectangle([ox, oy, ox + w, oy + h], fill=fill + (255,), outline=INK + (255,), width=2)
    L = L.rotate(ang, expand=True, resample=Image.BICUBIC); im.paste(L, (int(cx - L.width / 2), int(cy - L.height / 2 + 30)), L)
planche(130, 1040, 70, 26, (232, 214, 160))            # souvenir 1 : dans la vignette du bas à gauche
planche(250, 705, 76, 28, (163, 190, 150), ang=4)      # souvenir 3 : au bord de la route, vignette Cinque Terre
planche(255, 288, 70, 26, (150, 178, 205))             # souvenir 6 : devant l'immeuble
src = OUT + "test-synthetique.png"; im.save(src)
T = json.load(open("tests-ia/prompts/tableau-couple.json", encoding="utf-8"))
T["panneaux"] = [{"index": 0, "texte": "Verona"}, {"index": 2, "texte": "Cinque Terre"}, {"index": 5, "texte": "Paris"}]
json.dump(T, open(OUT + "test-synthetique-textes.json", "w", encoding="utf-8"), ensure_ascii=False)
subprocess.run([sys.executable, "tests-ia/poser_textes.py", src, OUT + "test-synthetique-textes.json", OUT + "test-synthetique-resultat.png"], check=True)
