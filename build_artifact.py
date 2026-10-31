#!/usr/bin/env python3
"""Fabrique la version « artefact » (page publiée sur claude.ai) du site.

L'artefact ajoute lui-même <!doctype>, <html>, <head> et <body> : on ne garde que le titre,
la feuille de police, le style et le contenu.

Usage :
  python3 build_artifact.py                  page unique : créateur + précommande (deux vues, #precommande)
  python3 build_artifact.py index.html       une seule page du site, telle quelle
  python3 build_artifact.py precommande.html idem

Dans la page unique, les liens entre les deux pages du site (precommande.html / index.html) deviennent des
ancres (#precommande / #), la feuille de style de la précommande est préfixée par #pre-view pour ne pas déborder
sur le créateur, et son script ne démarre qu'à la première ouverture de la vue."""
import pathlib
import re
import sys

here = pathlib.Path(__file__).parent
out_dir = here / '.artifact'


def split(path):
    html = (here / path).read_text(encoding='utf8')
    head = html.split('<head>', 1)[1].split('</head>', 1)[0]
    body = html.split('<body>', 1)[1].split('</body>', 1)[0]
    head = re.sub(r'\s*<meta charset[^>]*>|\s*<meta name="viewport"[^>]*>', '', head)
    return head.strip(), body.strip()


def prefix_css(css, pre):
    """Préfixe tous les sélecteurs d'une feuille de style plate ; retire les variables racine, les @keyframes et les thèmes."""
    out, i, n = [], 0, len(css)

    def block(j):  # position de l'accolade fermante qui correspond à celle ouverte en j
        d = 0
        while j < n:
            d += (css[j] == '{') - (css[j] == '}')
            if d == 0:
                return j
            j += 1
        raise ValueError('accolade non fermée')

    while i < n:
        m = re.compile(r'\s*(/\*.*?\*/)?\s*', re.S).match(css, i)
        i = m.end()
        if i >= n:
            break
        j = css.index('{', i)
        sel, k = css[i:j].strip(), block(j)
        body = css[j + 1:k]
        i = k + 1
        if sel.startswith('@media'):
            inner = prefix_css(body, pre)
            if inner.strip():
                out.append(f'{sel}{{{inner}}}')
        elif sel.startswith('@keyframes') or ':root' in sel:
            continue  # les animations et les couleurs viennent du créateur
        elif sel in ('*, *:before, *:after', '*,*:before,*:after') or sel.startswith('*'):
            out.append(','.join(f'{pre} {s.strip()}' for s in sel.split(',')) + f'{{{body}}}')
        else:
            sels = []
            for s in sel.split(','):
                s = s.strip()
                if s == '[hidden]':
                    continue
                sels.append(pre + s[4:] if s == 'body' or s.startswith('body ') else f'{pre} {s}')
            if sels:
                out.append(','.join(sels) + f'{{{body}}}')
    return '\n'.join(out)


def combined():
    chead, cbody = split('index.html')
    phead, pbody = split('precommande.html')
    pstyle = re.search(r'<style>(.*?)</style>', phead, re.S).group(1)
    pstyle = prefix_css(pstyle, '#pre-view') + '\n#pre-view{--sans:system-ui,-apple-system,"Segoe UI",sans-serif;font:16px/1.6 var(--sans)}'
    pscript = re.search(r'<script>(.*)</script>', pbody, re.S).group(1)
    pbody = pbody.replace(f'<script>{pscript}</script>', '')
    # liens entre les deux pages : ancres dans la page unique
    cbody = cbody.replace('href="precommande.html"', 'href="#precommande"')
    pbody = pbody.replace('href="index.html"', 'href="#"')
    router = r"""
(() => {
  const vc = document.getElementById('v-creator'), vp = document.getElementById('v-pre');
  let started = false;
  const show = () => {
    const h = decodeURIComponent(location.hash.slice(1)), t = h && document.getElementById(h);
    const pre = h === 'precommande' || (!!t && vp.contains(t)); // une ancre de la précommande (#reserver…) ouvre la précommande
    vc.hidden = pre; vp.hidden = !pre;
    if (pre && !started) { started = true; window.__initPre(); }
    if (pre && (h === 'precommande' || !t)) window.scrollTo(0, 0);
    else if (t) t.scrollIntoView();
    document.title = pre ? 'Précommandes La route du temps' : 'La route du temps';
  };
  addEventListener('hashchange', show);
  show();
})();
"""
    body = (f'<div id="v-creator">\n{cbody}\n</div>\n<div id="pre-view"><div id="v-pre" hidden>\n{pbody}\n</div></div>\n'
            f'<script>window.__initPre = () => {{\n{pscript}\n}};</script>\n<script>{router}</script>')
    head = chead.replace('</style>', f'\n/* ---- vue précommande ---- */\n{pstyle}\n</style>', 1)
    return head + '\n' + body + '\n'


out_dir.mkdir(exist_ok=True)
arg = sys.argv[1] if len(sys.argv) > 1 else 'combined'
if arg == 'combined':
    target, text = out_dir / 'la-route-du-temps.html', combined()
else:
    head, body = split(arg)
    target, text = out_dir / arg, head + '\n' + body + '\n'
target.write_text(text, encoding='utf8')
print(target, target.stat().st_size, 'octets')
