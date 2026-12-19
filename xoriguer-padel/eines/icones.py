"""Icones de Xoriguer Pàdel: el falcó a dalt i una pala amb la pilota a sota (com les altres apps Xoriguer).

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


def pala(n):
    """Pala de pàdel inclinada, amb la pilota al costat. Retorna una capa RGBA n×n."""
    im = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx, cy = n * 0.47, n * 0.40          # centre del cap de la pala
    W, H = n * 0.42, n * 0.46            # amplada i alçada del cap
    ang = -32
    # cap: forma de pala (corba superior rodona, base que s'estreny cap al coll)
    cap = []
    for i in range(181):
        t = math.radians(180 + i)                  # semicercle superior
        cap.append((cx + W / 2 * math.cos(t), cy - H * 0.08 + H * 0.42 * math.sin(t)))
    for i in range(1, 91):
        t = i / 90                                  # costats que baixen i s'estrenyen
        x = cx + W / 2 * (1 - 0.55 * t ** 2.2)
        cap.append((x, cy - H * 0.08 + H * 0.58 * t))
    cap += [(2 * cx - x, y) for x, y in reversed(cap[181:])]
    cap = gira(cap, cx, cy, ang)
    d.polygon(cap, fill=TARONJA2)
    # cara interior (crema) una mica més petita
    inner = [(cx + (x - cx) * 0.86, cy + (y - cy) * 0.86) for x, y in cap]
    d.polygon(inner, fill=CREMA)
    # forats
    r = n * 0.017
    for fy in range(-5, 5):
        for fx in range(-5, 6):
            x, y = cx + fx * n * 0.052 + (n * 0.026 if fy % 2 else 0), cy - H * 0.06 + fy * n * 0.046
            if ((x - cx) / (W * 0.37)) ** 2 + ((y - cy + H * 0.08) / (H * 0.36)) ** 2 < 1:
                (x2, y2), = gira([(x, y)], cx, cy, ang)
                d.ellipse((x2 - r, y2 - r, x2 + r, y2 + r), fill=BLAU)
    # coll i mànec
    base = cy - H * 0.08 + H * 0.58
    coll = gira([(cx - W * 0.10, base - n * 0.01), (cx + W * 0.10, base - n * 0.01), (cx + W * 0.07, base + n * 0.07), (cx - W * 0.07, base + n * 0.07)], cx, cy, ang)
    d.polygon(coll, fill=TARONJA2)
    manec = gira([(cx - n * 0.032, base + n * 0.06), (cx + n * 0.032, base + n * 0.06), (cx + n * 0.032, base + n * 0.25), (cx - n * 0.032, base + n * 0.25)], cx, cy, ang)
    d.polygon(manec, fill=TARONJA)
    for k in range(5):
        y = base + n * (0.09 + k * 0.032)
        d.line(gira([(cx - n * 0.032, y), (cx + n * 0.032, y + n * 0.018)], cx, cy, ang), fill=TARONJA2, width=round(n * 0.008))
    tap = gira([(cx - n * 0.04, base + n * 0.245), (cx + n * 0.04, base + n * 0.245), (cx + n * 0.04, base + n * 0.27), (cx - n * 0.04, base + n * 0.27)], cx, cy, ang)
    d.polygon(tap, fill=CREMA)
    # pilota (a baix a l'esquerra, acabada de picar) amb ratlles de velocitat
    bx, by, br = n * 0.17, n * 0.80, n * 0.10
    for k, (off, ll) in enumerate([(-0.045, 0.13), (0.0, 0.20), (0.045, 0.12)]):
        ux, uy = math.cos(math.radians(-40)), math.sin(math.radians(-40))     # cap amunt a la dreta
        px_, py_ = -uy * n * off, ux * n * off
        x0, y0 = bx + ux * (br + n * 0.03) + px_, by + uy * (br + n * 0.03) + py_
        d.line((x0, y0, x0 + ux * n * ll, y0 + uy * n * ll), fill=CREMA if k == 1 else TARONJA, width=round(n * 0.014))
    d.ellipse((bx - br, by - br, bx + br, by + br), fill=TARONJA)
    w = round(n * 0.014)
    d.arc((bx - br * 1.9, by - br * 1.0, bx + br * 0.1, by + br * 1.0), -55, 55, fill=CREMA, width=w)
    d.arc((bx - br * 0.1, by - br * 1.0, bx + br * 1.9, by + br * 1.0), 125, 235, fill=CREMA, width=w)
    return im


def simbol(n):
    """Falcó a dalt + motiu a sota, sobre transparent (el que fan servir totes les mides)."""
    im = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    f = Image.open(FALCO).convert("RGBA")
    fw = round(n * 0.70); fh = round(f.size[1] * fw / f.size[0])
    f = f.resize((fw, fh), Image.LANCZOS)
    im.alpha_composite(f, ((n - fw) // 2, round(n * 0.02)))
    m = pala(round(n * 0.74))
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
