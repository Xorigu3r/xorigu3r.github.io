"""Icones de Xoriguer Club: el falcó a dalt i una bicicleta de carretera a sota (com les altres apps Xoriguer).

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


def bici(n):
    """Bicicleta de carretera de perfil (rodes, quadre i manillar de corba). Retorna una capa RGBA n×n."""
    im = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    r = n * 0.205                          # radi de les rodes
    gr = round(n * 0.040)                  # gruix del pneumàtic
    ra, rb = (n * 0.235, n * 0.66), (n * 0.765, n * 0.66)     # eixos (darrere, davant)
    for cx, cy in (ra, rb):
        d.ellipse((cx - r, cy - r, cx + r, cy + r), outline=TARONJA, width=gr)
        d.ellipse((cx - r * 0.80, cy - r * 0.80, cx + r * 0.80, cy + r * 0.80), outline=TARONJA2, width=max(2, round(n * 0.010)))
        for k in range(12):                # radis
            a = math.radians(k * 30 + 8)
            d.line((cx, cy, cx + math.cos(a) * r * 0.80, cy + math.sin(a) * r * 0.80), fill=(246, 239, 226, 150), width=max(1, round(n * 0.004)))
        d.ellipse((cx - n * 0.022, cy - n * 0.022, cx + n * 0.022, cy + n * 0.022), fill=CREMA)
    # quadre: moviment central, seient i direcció
    mc = (n * 0.46, n * 0.66)
    seient = (n * 0.40, n * 0.395)
    dir_ = (n * 0.665, n * 0.405)
    g = round(n * 0.034)
    def linia(p, q, col=CREMA, w=g):
        d.line((p, q), fill=col, width=w)
        for x, y in (p, q):
            d.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), fill=col)
    linia(ra, mc); linia(ra, seient); linia(mc, seient); linia(seient, dir_); linia(mc, dir_)
    linia(dir_, rb, CREMA, round(g * 0.85))                        # forquilla
    # tija i selló
    tija = (n * 0.385, n * 0.335)
    linia(seient, tija, CREMA, round(g * 0.8))
    d.rounded_rectangle((n * 0.32, n * 0.312, n * 0.455, n * 0.346), radius=n * 0.017, fill=TARONJA2)
    # potència i manillar de corba
    pot = (n * 0.655, n * 0.36)
    linia(dir_, pot, CREMA, round(g * 0.8))
    m0 = (n * 0.715, n * 0.355)
    linia(pot, m0, CREMA, round(g * 0.8))
    d.arc((n * 0.67, n * 0.355, n * 0.78, n * 0.47), -90, 120, fill=TARONJA, width=round(g * 0.9))
    # plat i biela
    d.ellipse((mc[0] - n * 0.055, mc[1] - n * 0.055, mc[0] + n * 0.055, mc[1] + n * 0.055), outline=TARONJA, width=round(n * 0.018))
    linia(mc, (mc[0] + n * 0.03, mc[1] + n * 0.085), TARONJA2, round(n * 0.022))
    return im


def simbol(n):
    """Falcó a dalt + motiu a sota, sobre transparent (el que fan servir totes les mides)."""
    im = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    f = Image.open(FALCO).convert("RGBA")
    fw = round(n * 0.70); fh = round(f.size[1] * fw / f.size[0])
    f = f.resize((fw, fh), Image.LANCZOS)
    im.alpha_composite(f, ((n - fw) // 2, round(n * 0.02)))
    m = bici(round(n * 0.80))
    im.alpha_composite(m, ((n - m.size[0]) // 2, round(n * 0.13)))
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
