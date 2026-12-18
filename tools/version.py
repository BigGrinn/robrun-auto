#!/usr/bin/env python3
"""Ajoute ?v=<version> aux scripts, feuilles de style, images et imports du site,
pour que le navigateur recharge tout après chaque mise à jour. Lancer avant chaque commit."""
import re, sys, time, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
v = sys.argv[1] if len(sys.argv) > 1 else time.strftime('%Y%m%d%H%M%S')
def bump(text, pattern):
    return re.sub(pattern, lambda m: m.group(1) + m.group(2) + '?v=' + v + m.group(4), text)
files = [root / 'index.html', *sorted((root / 'js').glob('*.js')), root / 'css' / 'style.css']
for f in files:
    s = f.read_text(encoding='utf-8')
    n = s
    # imports et chargements locaux : './x.js', "js/app.js", url(../assets/x.webp), `assets/cards/${k}.webp`
    n = bump(n, r"""((?:from|import)\s*\(?\s*['"])(\./[\w./-]+?\.js)(\?v=[\w]+)?(['"])""")
    n = bump(n, r"""((?:src|href)=")((?:js|css)/[\w./-]+?\.(?:js|css))(\?v=[\w]+)?(")""")
    n = bump(n, r"""(url\()(\.\./assets/[\w./-]+?\.webp)(\?v=[\w]+)?(\))""")
    n = bump(n, r"""(`)(assets/cards/\$\{k\}\.webp)(\?v=[\w]+)?(`)""")
    if n != s:
        f.write_text(n, encoding='utf-8'); print('version', v, '→', f.relative_to(root))
