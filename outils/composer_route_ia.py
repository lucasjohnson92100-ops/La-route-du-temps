#!/usr/bin/env python3
"""Pose les vignettes IA (assets/ia/*.png) sur la route dessinée au crayon (assets/route-crayon.jpg), ajoute titre, dates et cadre.
Usage : python3 -I outils/composer_route_ia.py sortie.png      (les 7 clairières de la route sont rangées de bas en haut, gauche/droite en alternance)"""
import math, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
random.seed(7); np.random.seed(7)
K, TOP = 2, 110                      # agrandissement, bandeau du titre (px d'origine)
src = Image.open('assets/route-crayon.jpg').convert('RGB')
W, H = src.size                      # 848 x 1264
arr = np.asarray(src, dtype=float)
patch = arr[1185:1222, 70:140]; paper = patch.reshape(-1, 3).mean(0); sd = patch.reshape(-1, 3).std(0).mean()
Wk, Hk = W * K, (H + TOP) * K
bg = np.clip(paper + np.random.normal(0, sd, (Hk, Wk, 1)) * np.ones(3), 0, 255)
bg = np.asarray(Image.fromarray(bg.astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6)), dtype=float)
canvas = Image.fromarray(bg.astype(np.uint8))
inner = src.crop((58, 48, 800, 1215)).resize((742 * K, 1167 * K), Image.LANCZOS)
canvas.paste(inner, (58 * K, (48 + TOP) * K))
d = ImageDraw.Draw(canvas)
ink = (86, 86, 90)
F = lambda n, s: ImageFont.truetype(f'/usr/share/fonts/truetype/liberation/LiberationSerif-{n}.ttf', int(s * K))
def wob(x0, y0, x1, y1, w, col, step=None):
    n = int(max(abs(x1 - x0), abs(y1 - y0)) / 3)
    pts = [(x0 + (x1 - x0) * i / n + random.uniform(-.7, .7) * K, y0 + (y1 - y0) * i / n + random.uniform(-.7, .7) * K) for i in range(n + 1)]
    d.line(pts, fill=col, width=w)
def dots(x0, y0, x1, y1, gap, r, col):
    n = int(math.hypot(x1 - x0, y1 - y0) / gap)
    for i in range(n + 1):
        x, y = x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n; d.ellipse((x - r, y - r, x + r, y + r), fill=col)
# cadre : trait fin tremblé + rang de petits points, sur toute la hauteur
a, b, hh = 30 * K, 44 * K, (H + TOP) * K
for e, c in ((a, (110, 110, 114)),):
    wob(e, e, Wk - e, e, 2, c); wob(Wk - e, e, Wk - e, hh - e, 2, c); wob(Wk - e, hh - e, e, hh - e, 2, c); wob(e, hh - e, e, e, 2, c)
dots(b, b, Wk - b, b, 9 * K, 1.5 * K, (120, 120, 124)); dots(Wk - b, b, Wk - b, hh - b, 9 * K, 1.5 * K, (120, 120, 124))
dots(Wk - b, hh - b, b, hh - b, 9 * K, 1.5 * K, (120, 120, 124)); dots(b, hh - b, b, b, 9 * K, 1.5 * K, (120, 120, 124))
def ctext(x, y, t, font, col=ink, spacing=0):
    w = d.textlength(t, font=font); d.text((x * K - w / 2, y * K), t, font=font, fill=col)
# titre
ctext(W / 2, 40, 'La première année de Léa', F('Regular', 54))
ctext(W / 2, 108, 'du 12 mars 2025 au 12 mars 2026', F('Italic', 25), (110, 110, 114))
def ornament(y):
    x0, x1 = W / 2 - 150, W / 2 + 150
    d.line([(x0 * K, y * K), ((W / 2 - 14) * K, y * K)], fill=(120, 120, 124), width=2); d.line([((W / 2 + 14) * K, y * K), (x1 * K, y * K)], fill=(120, 120, 124), width=2)
    c = (W / 2 * K, y * K); r = 9 * K; d.polygon([(c[0], c[1] - r), (c[0] + r * .3, c[1] - r * .3), (c[0] + r, c[1]), (c[0] + r * .3, c[1] + r * .3), (c[0], c[1] + r), (c[0] - r * .3, c[1] + r * .3), (c[0] - r, c[1]), (c[0] - r * .3, c[1] - r * .3)], outline=(120, 120, 124), width=2)
ornament(152)
# les 7 souvenirs : (fichier, date, titre sur 1 ou 2 lignes, centre du disque dans l'image d'origine) ; clairières d'origine à effacer : OLD
OLD = [(368, 955), (620, 925), (160, 770), (683, 612), (190, 540), (615, 395), (260, 310)]
S = [('01-premier-sourire', '24 avril 2025', ['Premier sourire'], (140, 1005)),
     ('02-bapteme', '8 juin 2025', ['Baptême'], (712, 985)),
     ('03-bain-de-mer', '19 juillet 2025', ['Premier bain', 'de mer'], (122, 790)),
     ('04-premiere-dent', '14 septembre 2025', ['Première dent'], (722, 655)),
     ('05-moka', '8 novembre 2025', ['Rencontre', 'avec Moka'], (128, 525)),
     ('06-premier-noel', '25 décembre 2025', ['Premier Noël'], (708, 365)),
     ('07-premier-anniversaire', '12 mars 2026', ['Le premier', 'anniversaire'], (138, 262))]
# on efface les clairières vides : le papier d'origine les remplace
m = Image.new('L', canvas.size, 0); md = ImageDraw.Draw(m)
for ox, oy in OLD: md.ellipse(((ox - 58) * K, (oy + TOP - 58) * K, (ox + 58) * K, (oy + TOP + 58) * K), fill=255)
canvas.paste(Image.fromarray(bg.astype(np.uint8)), (0, 0), m.filter(ImageFilter.GaussianBlur(3)))
d = ImageDraw.Draw(canvas)
D = 134                               # diamètre des disques (px d'origine)
gray = np.asarray(canvas.convert('L'), dtype=float)
for n, date, lignes, (cx, cy) in S:   # fil pointillé du disque jusqu'au bord de la route (premier trait rencontré en allant vers le centre)
    sgn = 1 if cx < W / 2 else -1; row = int((cy + TOP) * K); xs = int((cx + sgn * D / 2) * K)
    xe = next((x for x in range(xs, int(W / 2 * K), sgn) if gray[row - 2:row + 3, x].min() < 150), None)
    if xe is not None and abs(xe - xs) > 14 * K: dots(xs + sgn * 6 * K, row, xe - sgn * 8 * K, row, 8 * K, 1.4 * K, (130, 130, 134))
    v = Image.open(f'assets/ia/{n}.png').convert('RGBA').resize((D * K, D * K), Image.LANCZOS)
    x, y = (cx - D / 2) * K, (cy + TOP - D / 2) * K
    base = np.asarray(canvas.crop((int(x), int(y), int(x) + D * K, int(y) + D * K)), dtype=float)
    al = np.asarray(v, dtype=float)[:, :, 3:4] / 255; rgb = np.asarray(v, dtype=float)[:, :, :3]
    mult = base * rgb / 255                                        # « produit » : le papier de l'image prend celui de l'affiche
    canvas.paste(Image.fromarray((base * (1 - al) + mult * al).astype(np.uint8)), (int(x), int(y)))
    d = ImageDraw.Draw(canvas)
    ty = cy + TOP + D / 2 - 2
    ctext(cx, ty, date, F('Italic', 15), (110, 110, 114))
    for i, t in enumerate(lignes): ctext(cx, ty + 17 + 21 * i, t, F('Regular', 20))
# départ et arrivée
ctext(W / 2, 1195 + TOP - 6, 'Naissance · 12 mars 2025', F('Regular', 22))
out = sys.argv[1] if len(sys.argv) > 1 else 'affiche-route.png'
canvas.save(out, optimize=True); print(out, canvas.size)
