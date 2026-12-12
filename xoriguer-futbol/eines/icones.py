"""Icones de Xoriguer Futbol: el falcó a dalt i una pilota de futbol a sota (com les altres apps Xoriguer).

  python eines/icones.py      -> icons/ (simbol, icon-192/512, maskable-512, apple-touch-icon, favicon-64)

El falcó es treu de LOGOS-XORIGUER/XoriguerQR/falco.png. Es dibuixa a 2048 px i es redueix.
"""
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

AQUI = Path(__file__).resolve().parent.parent
DOC = AQUI.parent
FALCO = DOC / "LOGOS-XORIGUER" / "XoriguerQR" / "falco.png"
ICONS = AQUI / "icons"

N = 2048
CREMA = (246, 239, 226, 255)
TARONJA = (255, 168, 46, 255)
TARONJA2 = (242, 101, 15, 255)
BLAU = (35, 51, 73, 255)          # #233349, el fons de les icones de FIT
FONS1, FONS2 = (46, 68, 98), (30, 44, 64)


def degradat(n, radi=None):
    """Quadrat de fons (degradat diagonal suau); amb radi, cantonades arrodonides."""
    g = Image.new("RGBA", (n, n))
    px = g.load()
    for y in range(n):
        for x in range(n):
            t = (x + y) / (2 * n - 2)
            px[x, y] = tuple(round(FONS1[i] + (FONS2[i] - FONS1[i]) * t) for i in range(3)) + (255,)
    if radi:
        m = Image.new("L", (n * 2, n * 2), 0)
        ImageDraw.Draw(m).rounded_rectangle((0, 0, n * 2 - 1, n * 2 - 1), radius=radi * 2, fill=255)
        g.putalpha(m.resize((n, n), Image.LANCZOS))
    return g


def gira(punts, cx, cy, graus):
    a = math.radians(graus)
    c, s = math.cos(a), math.sin(a)
    return [(cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c) for x, y in punts]


def pilota(n):
    """Pilota de futbol (crema amb pentàgons blaus) que surt disparada, amb ratlles de velocitat."""
    im = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx, cy, R = n * 0.60, n * 0.50, n * 0.34
    # ratlles de velocitat a l'esquerra
    for k, (dy, ll) in enumerate([(-0.20, 0.20), (-0.07, 0.34), (0.07, 0.28), (0.20, 0.16)]):
        y = cy + n * dy
        x1 = cx - math.sqrt(max(R * R - (n * dy) ** 2, 0)) - n * 0.04
        d.line((x1 - n * ll, y, x1, y), fill=CREMA if k == 1 else (TARONJA if k % 2 == 0 else TARONJA2), width=round(n * 0.026))
    # pilota
    capa = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    c = ImageDraw.Draw(capa)
    c.ellipse((cx - R, cy - R, cx + R, cy + R), fill=CREMA)
    def penta(px, py, r, rot):
        return [(px + r * math.cos(math.radians(rot + 72 * i)), py + r * math.sin(math.radians(rot + 72 * i))) for i in range(5)]
    rp = R * 0.30
    centre = penta(cx, cy, rp, -90)
    c.polygon(centre, fill=BLAU)
    w = round(n * 0.016)
    fora = []
    for i in range(5):                                 # pentàgons de la vora, davant de cada costat del central
        a2 = math.radians(-90 + 72 * i + 36)
        pp = penta(cx + R * 1.0 * math.cos(a2), cy + R * 1.0 * math.sin(a2), rp * 0.82, math.degrees(a2) + 180)
        c.polygon(pp, fill=BLAU)
        fora.append(pp)
    for i, (vx, vy) in enumerate(centre):
        a = math.radians(-90 + 72 * i)                 # costura que surt de cada vèrtex fins a la cruïlla
        jx, jy = cx + R * 0.62 * math.cos(a), cy + R * 0.62 * math.sin(a)
        c.line((vx, vy, jx, jy), fill=BLAU, width=w)
        for k, idx in ((i, 1), ((i - 1) % 5, 4)):     # de la cruïlla als dos pentàgons veïns (fa els hexàgons)
            qx, qy = fora[k][idx]
            c.line((jx, jy, qx, qy), fill=BLAU, width=w)
        c.line((jx, jy, cx + R * 1.05 * math.cos(a), cy + R * 1.05 * math.sin(a)), fill=BLAU, width=w)
    # retalla al cercle i vora taronja
    m = Image.new("L", (n, n), 0)
    ImageDraw.Draw(m).ellipse((cx - R, cy - R, cx + R, cy + R), fill=255)
    capa.putalpha(Image.composite(capa.getchannel("A"), Image.new("L", (n, n), 0), m))
    im.alpha_composite(capa)
    d.ellipse((cx - R, cy - R, cx + R, cy + R), outline=TARONJA, width=round(n * 0.022))
    return im


def simbol(n):
    """Falcó a dalt + motiu a sota, sobre transparent (el que fan servir totes les mides)."""
    im = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    f = Image.open(FALCO).convert("RGBA")
    fw = round(n * 0.70); fh = round(f.size[1] * fw / f.size[0])
    f = f.resize((fw, fh), Image.LANCZOS)
    im.alpha_composite(f, ((n - fw) // 2, round(n * 0.02)))
    m = pilota(round(n * 0.74))
    im.alpha_composite(m, ((n - m.size[0]) // 2 + round(n * 0.02), round(n * 0.22)))
    return im.crop(im.getbbox())


def posa(fons, s, ocupa):
    n = fons.size[0]
    w, h = s.size
    k = n * ocupa / max(w, h)
    s = s.resize((round(w * k), round(h * k)), Image.LANCZOS)
    fons.alpha_composite(s, ((n - s.size[0]) // 2, (n - s.size[1]) // 2))
    return fons


def main():
    ICONS.mkdir(exist_ok=True)
    s = simbol(N)
    s.resize((512, round(512 * s.size[1] / s.size[0])), Image.LANCZOS).save(ICONS / "simbol.png", optimize=True)
    gran = posa(degradat(1024, radi=225), s, 0.78)
    gran.resize((512, 512), Image.LANCZOS).save(ICONS / "icon-512.png", optimize=True)
    gran.resize((192, 192), Image.LANCZOS).save(ICONS / "icon-192.png", optimize=True)
    posa(degradat(1024), s, 0.62).resize((512, 512), Image.LANCZOS).save(ICONS / "maskable-512.png", optimize=True)
    posa(degradat(720), s, 0.76).resize((180, 180), Image.LANCZOS).convert("RGB").save(ICONS / "apple-touch-icon.png", optimize=True)
    posa(degradat(256, radi=48), s, 0.92).resize((64, 64), Image.LANCZOS).save(ICONS / "favicon-64.png", optimize=True)
    print("icones ->", ICONS)


if __name__ == "__main__":
    main()
