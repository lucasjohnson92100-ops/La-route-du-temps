#!/usr/bin/env python3
"""Variante pour la route décorée « un an de bébé » (assets/route-bebe.jpg). Pose les vignettes IA (assets/ia/*.png) sur la route dessinée au crayon (assets/route-crayon.jpg), ajoute titre, dates et cadre.
Usage : python3 -I outils/composer_route_ia.py sortie.png      (les 7 clairières de la route sont rangées de bas en haut, gauche/droite en alternance)"""
import math, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
FOND = '--fond' in sys.argv; ARGS = [a for a in sys.argv[1:] if a != '--fond']   # --fond : route seule (sans titre, vignettes ni étiquettes) + positions des 7 emplacements, pour le site
random.seed(7); np.random.seed(7)
K, TOP, BOT = 2, 125, 62                      # agrandissement, bandeau du titre (px d'origine)
src = Image.open('assets/route-bebe.jpg').convert('RGB')
W, H = src.size                      # 848 x 1264
arr = np.asarray(src, dtype=float)
patch = arr[420:440, 60:100]; paper = patch.reshape(-1, 3).mean(0); sd = patch.reshape(-1, 3).std(0).mean()
Wk, Hk = W * K, (H + TOP + BOT) * K
bg = np.clip(paper + np.random.normal(0, sd, (Hk, Wk, 1)) * np.ones(3), 0, 255)
bg = np.asarray(Image.fromarray(bg.astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6)), dtype=float)
canvas = Image.fromarray(bg.astype(np.uint8))
inner = src.crop((60, 60, 708, 1316)).resize((648 * K, 1256 * K), Image.LANCZOS)
canvas.paste(inner, (60 * K, (60 + TOP) * K))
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
a, b, hh = 22 * K, 34 * K, (H + TOP + BOT) * K
for e, c in ((a, (110, 110, 114)),):
    wob(e, e, Wk - e, e, 2, c); wob(Wk - e, e, Wk - e, hh - e, 2, c); wob(Wk - e, hh - e, e, hh - e, 2, c); wob(e, hh - e, e, e, 2, c)
dots(b, b, Wk - b, b, 9 * K, 1.5 * K, (120, 120, 124)); dots(Wk - b, b, Wk - b, hh - b, 9 * K, 1.5 * K, (120, 120, 124))
dots(Wk - b, hh - b, b, hh - b, 9 * K, 1.5 * K, (120, 120, 124)); dots(b, hh - b, b, b, 9 * K, 1.5 * K, (120, 120, 124))
def ctext(x, y, t, font, col=ink, spacing=0):
    w = d.textlength(t, font=font); d.text((x * K - w / 2, y * K), t, font=font, fill=col)
# titre
if not FOND:
    ctext(W / 2, 40, 'La première année de Léa', F('Regular', 46))
    ctext(W / 2, 96, 'du 12 mars 2025 au 12 mars 2026', F('Italic', 25), (110, 110, 114))
def ornament(y):
    x0, x1 = W / 2 - 150, W / 2 + 150
    d.line([(x0 * K, y * K), ((W / 2 - 14) * K, y * K)], fill=(120, 120, 124), width=2); d.line([((W / 2 + 14) * K, y * K), (x1 * K, y * K)], fill=(120, 120, 124), width=2)
    c = (W / 2 * K, y * K); r = 9 * K; d.polygon([(c[0], c[1] - r), (c[0] + r * .3, c[1] - r * .3), (c[0] + r, c[1]), (c[0] + r * .3, c[1] + r * .3), (c[0], c[1] + r), (c[0] - r * .3, c[1] + r * .3), (c[0] - r, c[1]), (c[0] - r * .3, c[1] - r * .3)], outline=(120, 120, 124), width=2)
if not FOND: ornament(150)
# les 7 souvenirs : (fichier, date, titre sur 1 ou 2 lignes, centre du disque dans l'image d'origine) ; clairières d'origine à effacer : OLD
OLD = [(537, 1160), (259, 981), (429, 804), (565, 821), (238, 591), (555, 390), (442, 347), (228, 287)]
S = [('01-premier-sourire', '24 avril 2025', ['Premier sourire'], (604, 1090), (0, 0)),
     ('02-bapteme', '8 juin 2025', ['Baptême'], (150, 985), (0, 0)),
     ('03-bain-de-mer', '19 juillet 2025', ['Premier bain', 'de mer'], (612, 820), (0, 0)),
     ('04-premiere-dent', '14 septembre 2025', ['Première dent'], (150, 715), (0, 0)),
     ('05-moka', '8 novembre 2025', ['Rencontre', 'avec Moka'], (610, 528), (0, 0)),
     ('06-premier-noel', '25 décembre 2025', ['Premier Noël'], (160, 450), (0, 0)),
     ('07-premier-anniversaire', '12 mars 2026', ['Le premier', 'anniversaire'], (596, 276), (0, 0))]
# la lune endormie est déplacée en haut à droite, où il y a de la place : on la découpe avant d'effacer l'ancien emplacement
MOVES = [((100, 280, 196, 400), (562, 40), None, 'lune'), ((488, 168, 568, 300), (262, 50), None, 'montgolfiere'), ((606, 88, 695, 250), (452, 26), 100, 'ballons'), ((615, 455, 697, 562), (150, 228), None, 'cerfvolant'), ((92, 62, 238, 214), (92, 62), None, 'mobile')]   # lune, montgolfière, ballons (ficelles qui s'effacent), cerf-volant   # (boîte d'origine, nouvel emplacement) : lune endormie, montgolfière
m0 = Image.new('L', canvas.size, 0); m0d = ImageDraw.Draw(m0)
for ox, oy in OLD: m0d.ellipse(((ox - 56) * K, (oy + TOP - 56) * K, (ox + 56) * K, (oy + TOP + 56) * K), fill=255)
canvas.paste(Image.fromarray(bg.astype(np.uint8)), (0, 0), m0.filter(ImageFilter.GaussianBlur(3)))   # d'abord les clairières vides, pour qu'aucun bout de cercle ne suive les éléments déplacés
patches = [(np.asarray(canvas.crop((x0 * K, (y0 + TOP) * K, x1 * K, (y1 + TOP) * K)), dtype=float), to) for (x0, y0, x1, y1), to, _f, _n in MOVES]
m = Image.new('L', canvas.size, 0); md = ImageDraw.Draw(m)
for (x0, y0, x1, y1), _, _f, _n in MOVES: md.rectangle((x0 * K, (y0 + TOP) * K, x1 * K, (y1 + TOP) * K), fill=255)
ERASE = [(85, 470, 200, 625), (70, 635, 205, 740), (85, 845, 150, 925), (95, 945, 180, 1015), (92, 1032, 135, 1072), (115, 1060, 270, 1135), (88, 748, 150, 815),
         (615, 455, 695, 560), (610, 575, 700, 670), (630, 800, 700, 862), (595, 875, 695, 970), (575, 1045, 690, 1135), (485, 165, 570, 300), (540, 90, 695, 322), (80, 1095, 130, 1138), (528, 128, 562, 162)]
for x0, y0, x1, y1 in ERASE: md.rectangle(((x0 + 60 - 60) * K, (y0 + TOP - 60 + 60) * K, (x1 + 0) * K, (y1 + TOP) * K), fill=255)
for ox, oy in OLD: md.ellipse(((ox - 56) * K, (oy + TOP - 56) * K, (ox + 56) * K, (oy + TOP + 56) * K), fill=255)
canvas.paste(Image.fromarray(bg.astype(np.uint8)), (0, 0), m.filter(ImageFilter.GaussianBlur(3)))
SPR = []
for (mp, (tx, ty0)), (_b, _t, fade, name) in zip(patches, MOVES):
    if fade:  # le bas du motif (ficelles) se fond dans le papier
        g = np.clip((mp.shape[0] / K - fade) , 1, None); ramp = np.clip(1 - (np.arange(mp.shape[0])[:, None, None] / K - fade) / (mp.shape[0] / K - fade) * 1.0, 0, 1); ramp = np.where(np.arange(mp.shape[0])[:, None, None] / K < fade, 1.0, ramp); mp = paper + (mp - paper) * ramp
    if FOND:  # pour le site : chaque élément mobile devient une image à part (posée en « produit »), que la page fait flotter
        out_png = ARGS[0].rsplit('.', 1)[0] + '-' + name + '.png'; lum = mp.mean(axis=2); pl = float(np.mean(paper)); al = np.clip((pl - 4 - lum) / (pl - 80), 0, 1) ** 0.85   # trait de crayon sur fond transparent : pas besoin de fusion « produit » dans la page
        Image.fromarray(np.dstack([np.full(lum.shape, 62), np.full(lum.shape, 62), np.full(lum.shape, 66), al * 255]).astype(np.uint8), 'RGBA').save(out_png, optimize=True)
        SPR.append({'name': name, 'x': tx, 'y': ty0 + TOP, 'w': mp.shape[1] // K, 'h': mp.shape[0] // K}); continue
    px0, py0 = tx * K, (ty0 + TOP) * K
    tgt = np.asarray(canvas.crop((px0, py0, px0 + mp.shape[1], py0 + mp.shape[0])), dtype=float)
    canvas.paste(Image.fromarray(np.clip(tgt * mp / paper, 0, 255).astype(np.uint8)), (px0, py0))   # « produit » : seul le trait passe
d = ImageDraw.Draw(canvas)
D = 192
def halo(x, y, t, font, col):  # texte cerné de papier : lisible même sur un décor
    w = d.textlength(t, font=font); d.text((x * K - w / 2, y * K), t, font=font, fill=col, stroke_width=4, stroke_fill=tuple(int(c) for c in paper))
for n, date, lignes, (cx, cy), (lx, ly) in ([] if FOND else S):
    v = Image.open(f'assets/ia/{n}.png').convert('RGBA').resize((D * K, D * K), Image.LANCZOS)
    x, y = (cx - D / 2) * K, (cy + TOP - D / 2) * K
    base = np.asarray(canvas.crop((int(x), int(y), int(x) + D * K, int(y) + D * K)), dtype=float)
    al = np.asarray(v, dtype=float)[:, :, 3:4] / 255; rgb = np.asarray(v, dtype=float)[:, :, :3]
    pap = bg[int(y):int(y) + D * K, int(x):int(x) + D * K]            # le disque est opaque : il recouvre la route au lieu de la laisser transparaître
    canvas.paste(Image.fromarray((base * (1 - al) + pap * rgb / 255 * al).astype(np.uint8)), (int(x), int(y)))
    d = ImageDraw.Draw(canvas)
    ty = cy + TOP + D / 2 - 6
    halo(cx + lx, ty + ly, date, F('Italic', 17), (100, 100, 104))
    for i, t in enumerate(lignes): halo(cx + lx, ty + ly + 19 + 24 * i, t, F('Regular', 23), ink)
# départ et arrivée
if not FOND: ctext(W / 2, H + TOP - 2, 'Naissance · 12 mars 2025', F('Regular', 22))
out = ARGS[0] if ARGS else 'affiche-route.png'
if FOND:
    import json
    canvas = canvas.convert('RGB').resize((1000, round(1000 * canvas.size[1] / canvas.size[0])), Image.LANCZOS); canvas.save(out, quality=84, optimize=True)
    print(json.dumps({'sprites': SPR, 'w': W, 'h': H + TOP + BOT, 'D': D, 'slots': [[cx, cy + TOP, lx, ly] for _, _, _, (cx, cy), (lx, ly) in S]}))   # coordonnées en unités d'origine (largeur 768)
else: canvas.save(out, optimize=True)
print(out, canvas.size)
