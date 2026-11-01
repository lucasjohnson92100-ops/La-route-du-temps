#!/usr/bin/env python3
"""Prépare des vignettes générées par IA pour l'affiche : détecte le cercle dessiné, le recadre au carré, et rend l'extérieur transparent
(bord doux), pour que l'image se pose sur n'importe quel fond. Usage : python3 outils/preparer_vignettes.py dossier_entree dossier_sortie [taille]"""
import pathlib, sys
import numpy as np
from PIL import Image, ImageFilter

src, dst = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
size = int(sys.argv[3]) if len(sys.argv) > 3 else 512
dst.mkdir(parents=True, exist_ok=True)
# Cercles repérés à la main (centre x, centre y, rayon en pixels de l'image d'origine 768 x 768) : la détection automatique se trompe
# quand un bord de page, des fleurs ou un chien dépassent du cercle. Sans entrée ici, la détection automatique s'applique.
CERCLES = {'01-premier-sourire': (384, 384, 350), '02-bapteme': (384, 384, 350), '03-bain-de-mer': (384, 384, 344), '04-premiere-dent': (384, 384, 342),
           '05-moka': (384, 384, 344), '06-premier-noel': (384, 384, 345), '07-premier-anniversaire': (384, 384, 346)}
for f in sorted(src.glob('*.jpg')):
    im = Image.open(f).convert('RGB')
    a = np.asarray(im.convert('L').filter(ImageFilter.GaussianBlur(1.2)), dtype=float)
    border = np.concatenate([a[:12].ravel(), a[-12:].ravel(), a[:, :12].ravel(), a[:, -12:].ravel()])
    paper = np.median(border)
    ink = a < paper - 38                       # le trait et les ombres, pas le grain du papier
    cols, rows = ink.sum(0), ink.sum(1)
    xs, ys = np.where(cols > 3)[0], np.where(rows > 3)[0]
    if f.stem in CERCLES:
        cx, cy, r = CERCLES[f.stem]
        r += 10
    else:
        x0, x1, y0, y1 = np.percentile(xs, 0.5), np.percentile(xs, 99.5), np.percentile(ys, 0.5), np.percentile(ys, 99.5)
        cx, cy, r = (x0 + x1) / 2, (y0 + y1) / 2, max(x1 - x0, y1 - y0) / 2 + 8
    r = min(r, cx, cy, im.width - cx, im.height - cy)
    box = (int(cx - r), int(cy - r), int(cx + r), int(cy + r))
    crop = im.crop(box).resize((size, size), Image.LANCZOS).convert('L').convert('RGB')  # aucune couleur : le modèle en laisse parfois passer (un chien brun)
    yy, xx = np.mgrid[:size, :size]; d = np.hypot(xx - size / 2, yy - size / 2) / (size / 2)
    alpha = np.clip((1.0 - d) / 0.06, 0, 1)    # bord doux sur les 6 % extérieurs
    rgb = np.clip(np.asarray(crop, dtype=float) * 255.0 / paper, 0, 255).astype(np.uint8)  # le papier de l'image devient blanc : posé en « produit » sur l'affiche, il prend la teinte du papier de l'affiche
    out = np.dstack([rgb, (alpha * 255).astype(np.uint8)])
    Image.fromarray(out, 'RGBA').save(dst / (f.stem + '.png'), optimize=True)
    print(f.name, 'cercle', box, 'papier', int(paper))
