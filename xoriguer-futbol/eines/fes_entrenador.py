"""L'app Entrenador (2.13): la mateixa web que Xoriguer Futbol en mode entrenador (<html data-mode="entrenador">).

  python eines/fes_entrenador.py      -> entrenador/index.html, entrenador/manifest.json i icons/entrenador-*.png

entrenador/index.html es fa a partir d'index.html (no l'editis a mà): <base href="../"> perquè agafi els mateixos
css/, js/ i icons/. construeix.py el torna a fer abans d'empaquetar i proves/prova.mjs mira que estigui al dia.
"""
import json
import re
from pathlib import Path

from PIL import Image, ImageDraw

AQUI = Path(__file__).resolve().parent.parent
TARONJA, TARONJA2, CREMA, FONS = (255, 168, 46), (242, 101, 15), (246, 239, 226), (30, 42, 59)


def pagina(html, base=True):
    """index.html -> el de l'app Entrenador (amb base: per a la web, a la carpeta entrenador/)."""
    s = html.replace('<html lang="ca">', '<html lang="ca" data-mode="entrenador">', 1)
    assert 'data-mode="entrenador"' in s, 'no trobo <html lang="ca">'
    s = re.sub(r'<title>[^<]*</title>', '<title>Xoriguer Entrenador</title>', s, count=1)
    s = s.replace('name="apple-mobile-web-app-title" content="Futbol"', 'name="apple-mobile-web-app-title" content="Entrenador"')
    if base:
        s = s.replace('<head>', '<head>\n<base href="../">', 1)
        s = s.replace('href="manifest.json"', 'href="entrenador/manifest.json"', 1)
        s = re.sub(r'(?i)<!doctype html>', lambda m: m.group(0) + "\n<!-- Generat per eines/fes_entrenador.py a partir d'index.html: no l'editis -->", s, count=1)
    s = s.replace('icons/icon-192.png', 'icons/entrenador-192.png').replace('icons/apple-touch-icon.png', 'icons/entrenador-192.png')
    return s


def xiulet(im):
    """Un xiulet crema en un cercle taronja, a baix a la dreta (dins la zona segura de les icones adaptatives)."""
    n = im.size[0]
    k = n / 512
    big = Image.new('RGBA', (n * 4, n * 4), (0, 0, 0, 0))
    d = ImageDraw.Draw(big)
    K = 4 * k
    cx, cy, r = 360 * K, 360 * K, 80 * K
    d.ellipse((cx - r - 10 * K, cy - r - 10 * K, cx + r + 10 * K, cy + r + 10 * K), fill=FONS + (255,))
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=TARONJA2 + (255,))
    # el xiulet: cos rodó + broquet + anella
    bx, by, br = cx - 8 * K, cy + 12 * K, 30 * K
    d.ellipse((bx - br, by - br, bx + br, by + br), fill=CREMA + (255,))
    d.rounded_rectangle((bx - 4 * K, by - br, bx + 50 * K, by - br + 22 * K), radius=7 * K, fill=CREMA + (255,))
    d.ellipse((bx - 10 * K, by - 10 * K, bx + 10 * K, by + 10 * K), fill=TARONJA2 + (255,))
    d.ellipse((bx - 46 * K, by - 58 * K, bx - 20 * K, by - 32 * K), outline=CREMA + (255,), width=round(6 * K))
    im.alpha_composite(big.resize((n, n), Image.LANCZOS))
    return im


def icones():
    ic = AQUI / 'icons'
    for nom, desti, mida in (('maskable-512.png', 'entrenador-maskable-512.png', 512), ('icon-512.png', 'entrenador-512.png', 512), ('icon-512.png', 'entrenador-192.png', 192)):
        im = Image.open(ic / nom).convert('RGBA').resize((512, 512), Image.LANCZOS)
        xiulet(im).resize((mida, mida), Image.LANCZOS).save(ic / desti, optimize=True)


def manifest():
    m = json.loads((AQUI / 'manifest.json').read_text(encoding='utf-8'))
    m.update(name='Xoriguer Entrenador', short_name='Entrenador', start_url='./', scope='./', id='./',
             description="L'app dels entrenadors del club: convocatòries, partit en directe, resultats i assistència, sincronitzats amb el club.")
    m['icons'] = [{'src': '../icons/entrenador-192.png', 'sizes': '192x192', 'type': 'image/png', 'purpose': 'any'},
                  {'src': '../icons/entrenador-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any'},
                  {'src': '../icons/entrenador-maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]
    return json.dumps(m, ensure_ascii=False, indent=2) + '\n'


def fes(icons=True):
    d = AQUI / 'entrenador'
    d.mkdir(exist_ok=True)
    (d / 'index.html').write_text(pagina((AQUI / 'index.html').read_text(encoding='utf-8')), encoding='utf-8', newline='\n')
    (d / 'manifest.json').write_text(manifest(), encoding='utf-8', newline='\n')
    if icons:
        icones()


if __name__ == '__main__':
    fes()
    print('Fet: entrenador/index.html, entrenador/manifest.json, icons/entrenador-*.png')
