# Détoure des images sur fond uni : la couleur des coins devient transparente, les bords restent doux,
# l'objet est recadré au plus juste puis posé en bas d'un carré 480 x 480 (format attendu par l'affiche).
# Depuis la racine : python3 tests-ia/detourer.py <dossier de sortie> <image> [<image> …]   (nom de sortie = nom de l'image, en .png)
import os, sys
import numpy as np
from PIL import Image, ImageFilter
out, files = sys.argv[1], sys.argv[2:]
os.makedirs(out, exist_ok=True)
for f in files:
    im = np.asarray(Image.open(f).convert("RGB")).astype(float)
    corners = np.concatenate([im[:20, :20].reshape(-1, 3), im[:20, -20:].reshape(-1, 3), im[-20:, :20].reshape(-1, 3), im[-20:, -20:].reshape(-1, 3)])
    a = np.clip((np.sqrt(((im - np.median(corners, axis=0)) ** 2).sum(axis=2)) - 10) / 25, 0, 1)
    alpha = Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(3))
    rgba = Image.open(f).convert("RGB"); rgba.putalpha(alpha)
    ys, xs = np.where(np.asarray(alpha) > 40); m = 16
    c = rgba.crop((max(xs.min() - m, 0), max(ys.min() - m, 0), min(xs.max() + m, im.shape[1]), min(ys.max() + m, im.shape[0])))
    w, h = c.size; s = max(w, h); sq = Image.new("RGBA", (s, s), (0, 0, 0, 0)); sq.paste(c, ((s - w) // 2, s - h))
    name = os.path.splitext(os.path.basename(f))[0].replace("1-chapelle-objet-lucid", "chapelle")
    sq.resize((480, 480), Image.LANCZOS).save(os.path.join(out, name + ".png")); print("détouré", name)
