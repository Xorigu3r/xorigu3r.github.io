"""Llista els textos en català de l'app que encara no tenen traducció a js/idioma.js.
Ús: python eines/claus_idioma.py          (llista)
    python eines/claus_idioma.py --json   (els que falten, en JSON)"""
import re, os, json, sys
sys.stdout.reconfigure(encoding="utf-8")
from html.parser import HTMLParser
ARREL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
llegeix = lambda f: open(os.path.join(ARREL, f), encoding='utf-8').read()
claus = []
def af(t):
    t = t.strip()
    if t and t not in claus and re.search('[A-Za-zÀ-ÿ]', t):
        claus.append(t)
class P(HTMLParser):
    def __init__(s):
        super().__init__(); s.pila = []; s.salta = 0
    def handle_starttag(s, tag, attrs):
        a = dict(attrs)
        sk = tag in ('script', 'style', 'svg') or 'data-t' in a
        if sk: s.salta += 1
        s.pila.append((tag, sk))
        for k in ('placeholder', 'title', 'aria-label'):
            if k in a: af(a[k])
    def handle_endtag(s, tag):
        while s.pila:
            t, sk = s.pila.pop()
            if sk: s.salta -= 1
            if t == tag: break
    def handle_data(s, d):
        if not s.salta: af(d)
body = llegeix('index.html')
P().feed(body[body.index('<body'):])
js = llegeix('js/app.js') + llegeix('js/gestio.js')   # gestio.js: vent, SEPA, marxa i assemblea (1.3.0)
for m in re.finditer(r"\bT\('((?:[^'\\]|\\.)*)'", js):
    af(re.sub(r"\\(.)", r"\1", m.group(1)))
# textos de js/club.js que l'app passa per T(): cel, dificultat, avisos del temps i punts cardinals
club = llegeix('js/club.js')
for m in re.finditer(r"\['\w+', '([^']+)'\]|\[(?:\d+|Infinity), '([^']+)'\]|a\.push\('((?:[^'\\]|\\.)*)'\)", club):
    af(re.sub(r"\\(.)", r"\1", m.group(1) or m.group(2) or m.group(3)))
for v in re.search(r"VENTS = \[([^\]]+)\]", club).group(1).replace("'", "").split(','):
    af(v.strip())
idi = llegeix('js/idioma.js')
falten = [c for c in claus if json.dumps(c, ensure_ascii=False) + ':' not in idi]
if '--json' in sys.argv:
    print(json.dumps(falten, ensure_ascii=False, indent=0))
else:
    print('\n'.join(falten))
    print('--', len(claus), 'textos,', len(falten), 'sense traduir')
