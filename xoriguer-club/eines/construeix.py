"""Construeix Xoriguer Club per a Windows i Android a partir de la web (l'app és la mateixa a tot arreu).

  python eines/construeix.py            -> tot
  python eines/construeix.py windows    -> només dist/XoriguerClub-Instalador.exe
  python eines/construeix.py android    -> només dist/XoriguerClub.apk

L'APK (release, signada amb ~/android-tools/claus/club.properties) PORTA la web dins (no carrega res d'Internet): funciona sense connexió i les dades no surten de l'aparell.
S'actualitza sola sense reinstal·lar (xoriguer-actualitza.js + XoriguerActualitza.java, versio.json a
xoriguer.dev/versions/club/). Les icones es fan amb eines/icones.py.
"""
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw

AQUI = Path(__file__).resolve().parent.parent
DOC = AQUI.parent
EMP = AQUI / "empaquetar"
DIST = AQUI / "dist"
TOOLS = Path.home() / "android-tools"
APKS = DOC / "XoriguerAPKs"          # plantilles natives (pont, actualitza, obliga, avís) i package.json de Capacitor
QR = DOC / "Xoriguer-QR"              # d'on es copien els node_modules la primera vegada (mateixes versions)
PKG = "cat.xoriguer.club"
NOM_ICONA = "Club"                     # nom sota la icona d'Android: sense «Xoriguer»
VERSIO_NOM, VERSIO_CODI = "1.3.1", 5   # el codi només puja si canvia la part nativa (1.2.0: avisos del club)
APP = "club"                         # versions/<APP>/versio.json
FITXER = "XoriguerClub.apk"
FONS = "#1E2A3B"                      # Blau pissarra
FONS_ICONA = "#263850"                # el color mitjà del degradat de icons/maskable-512.png
WEB = ["index.html", "manifest.json", "xoriguer-actualitza.js", "css", "js", "marca", "icons", "servidor/worker.js"]   # manual/ només a la web
DENS = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}
# Signatura de l'APK (release des de la 1.3.0: sense «debuggable», ningú no en pot treure les dades per USB). La clau és fora
# del repo, com a les altres apps: ~/android-tools/claus/club.properties (+ xoriguer-club.jks; vegeu LLEGEIX_ME.txt d'allà).
# És una còpia de la clau de debug amb què es va signar la 1.2.0: si fos una altra, la 1.3.0 no s'instal·laria per sobre
# (caldria desinstal·lar i es perdrien les dades de l'aparell). CERT: la de la 1.2.0, per comprovar-ho en acabar.
CLAU = TOOLS / "claus" / "club.properties"
CERT = "109f4d308911a1982e64e14bcfb9f73eae262a1bffbc3a877bba23b249c00b27"
SIGNA = """    // Clau de signatura (fora del repo): ~/android-tools/claus/club.properties. Sense el fitxer, la de debug.
    def propsClau = new File(System.getProperty("user.home"), "android-tools/claus/club.properties")
    signingConfigs {
        xoriguer {
            if (propsClau.exists()) {
                def p = new Properties()
                propsClau.withInputStream { p.load(it) }
                storeFile file(p['storeFile'])
                storePassword p['storePassword']
                keyAlias p['keyAlias']
                keyPassword p['keyPassword']
            }
        }
    }
"""


def run(cmd, cwd, env=None):
    print("  $", " ".join(map(str, cmd)))
    r = subprocess.run(cmd, cwd=cwd, env=env, shell=(os.name == "nt"))
    if r.returncode:
        raise SystemExit(f"Ha fallat: {' '.join(map(str, cmd))}")


def copia_www(dest):
    if dest.exists():
        shutil.rmtree(dest)
    dest.mkdir(parents=True)
    for f in WEB:
        o = AQUI / f
        (dest / f).parent.mkdir(parents=True, exist_ok=True)
        (shutil.copytree if o.is_dir() else shutil.copy2)(o, dest / f)


def node_modules(dest, origen):
    if not (dest / "node_modules").exists():
        if (origen / "node_modules").exists():
            print("  copiant node_modules de", origen)
            shutil.copytree(origen / "node_modules", dest / "node_modules", symlinks=True)
        else:
            run(["npm", "install", "--no-audit", "--no-fund"], dest)


# ------------------------------------------------------------------ icones (de icons/, les mateixes de la web)
def simbol(n, ocupa):
    """El símbol (icons/simbol.png) centrat en un quadrat transparent de n px, amb amplada = ocupa·n."""
    s = Image.open(AQUI / "icons" / "simbol.png").convert("RGBA")
    w = round(n * ocupa); h = round(s.size[1] * w / s.size[0])
    s = s.resize((w, h), Image.LANCZOS)
    im = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    im.alpha_composite(s, ((n - w) // 2, (n - h) // 2))
    return im


def icones_escriptori(e):
    gran = Image.open(AQUI / "icons" / "icon-512.png").convert("RGBA")
    gran.save(e / "icona.png")
    mides = [16, 24, 32, 48, 64, 128, 256]
    gran.resize((256, 256), Image.LANCZOS).save(e / "icona.ico", format="ICO", sizes=[(m, m) for m in mides])


# ------------------------------------------------------------------ Windows (Electron, com Xoriguer Pàdel)
def windows():
    print("== Windows (instal·lador)")
    e = EMP / "escriptori"
    copia_www(e / "www")
    icones_escriptori(e)
    pj = json.loads((e / "package.json").read_text(encoding="utf-8"))
    pj["version"] = VERSIO_NOM
    (e / "package.json").write_text(json.dumps(pj, ensure_ascii=False, indent=2), encoding="utf-8")
    node_modules(e, DOC / "Xoriguer-Fit" / "empaquetar" / "escriptori")
    run(["npx", "electron-builder", "--win", "nsis"], e)
    DIST.mkdir(exist_ok=True)
    shutil.copy2(DIST / "escriptori" / "XoriguerClub-Instalador.exe", DIST / "XoriguerClub-Instalador.exe")
    print("  ->", DIST / "XoriguerClub-Instalador.exe")


def icones_android(res):
    mask = Image.open(AQUI / "icons" / "maskable-512.png").convert("RGBA")
    for d, k in DENS.items():
        mp = res / f"mipmap-{d}"
        mp.mkdir(exist_ok=True)
        n = round(48 * k)
        # clàssica: quadrat arrodonit; rodona: cercle
        q = mask.resize((n, n), Image.LANCZOS)
        m = Image.new("L", (n * 4, n * 4), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, n * 4 - 1, n * 4 - 1), radius=n * 4 * 0.22, fill=255)
        r = q.copy(); r.putalpha(m.resize((n, n), Image.LANCZOS)); r.save(mp / "ic_launcher.png", optimize=True)
        m = Image.new("L", (n * 4, n * 4), 0); ImageDraw.Draw(m).ellipse((0, 0, n * 4 - 1, n * 4 - 1), fill=255)
        r = q.copy(); r.putalpha(m.resize((n, n), Image.LANCZOS)); r.save(mp / "ic_launcher_round.png", optimize=True)
        # adaptativa (108 dp; zona segura de 66 dp)
        f = round(108 * k)
        simbol(f, 0.56).save(mp / "ic_launcher_foreground.png", optimize=True)
        Image.new("RGB", (f, f), FONS_ICONA).save(mp / "ic_launcher_background.png", optimize=True)
        # pantalla d'inici d'Android 12+
        dr = res / f"drawable-{d}"; dr.mkdir(exist_ok=True)
        simbol(round(288 * k), 0.50).save(dr / "splash_icona.png", optimize=True)
    xml = ('<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
           '    <background android:drawable="@mipmap/ic_launcher_background" />\n'
           '    <foreground android:drawable="@mipmap/ic_launcher_foreground" />\n</adaptive-icon>\n')
    (res / "mipmap-anydpi-v26").mkdir(exist_ok=True)
    for f in ("ic_launcher.xml", "ic_launcher_round.xml"):
        (res / "mipmap-anydpi-v26" / f).write_text(xml, encoding="utf-8")
    (res / "values" / "ic_launcher_background.xml").write_text(
        f'<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">{FONS_ICONA}</color>\n</resources>\n', encoding="utf-8")
    (res / "values" / "xoriguer_inici.xml").write_text(
        f'<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="xoriguer_inici_fons">{FONS}</color>\n</resources>\n', encoding="utf-8")
    st = res / "values" / "styles.xml"
    s = st.read_text(encoding="utf-8")
    nou = ('<style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">\n'
           '        <item name="android:background">@drawable/splash</item>\n'
           '        <item name="windowSplashScreenBackground">@color/xoriguer_inici_fons</item>\n'
           '        <item name="windowSplashScreenAnimatedIcon">@drawable/splash_icona</item>\n'
           '        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>\n'
           '    </style>')
    st.write_text(re.sub(r'<style name="AppTheme\.NoActionBarLaunch"[^>]*>.*?</style>', nou, s, flags=re.S), encoding="utf-8")
    # splash.png (Android < 12): el fons de l'app amb el falcó al mig (treu el logo de Capacitor)
    for p in res.glob("drawable*/splash.png"):
        w, h = Image.open(p).size
        im = Image.new("RGBA", (w, h), FONS)
        c = simbol(min(w, h), 0.42)
        im.alpha_composite(c, ((w - c.size[0]) // 2, (h - c.size[1]) // 2))
        im.convert("RGB").save(p, optimize=True)


# ------------------------------------------------------------------ Android
def android():
    print("== Android (APK)")
    d = EMP / "android"
    d.mkdir(parents=True, exist_ok=True)
    copia_www(d / "www")
    pj = json.loads((APKS / "package.json").read_text(encoding="utf-8"))
    pj["name"] = "xoriguer-" + APP + "-android"
    (d / "package.json").write_text(json.dumps(pj, indent=2), encoding="utf-8")
    (d / "capacitor.config.json").write_text(json.dumps({
        "appId": PKG, "appName": NOM_ICONA, "webDir": "www",
        # sense depuració remota de la WebView (chrome://inspect): ningú no pot llegir les dades de l'app per USB
        "android": {"backgroundColor": FONS, "adjustMarginsForEdgeToEdge": "auto", "webContentsDebuggingEnabled": False},
    }, ensure_ascii=False, indent=2), encoding="utf-8")
    node_modules(d, QR / "android")
    if not (d / "android").exists():
        run(["npx", "cap", "add", "android"], d)
    run(["npx", "cap", "sync", "android"], d)

    a = d / "android" / "app"
    main = a / "src" / "main"
    java = main / "java" / Path(*PKG.split("."))
    java.mkdir(parents=True, exist_ok=True)
    pl = APKS / "plantilla"
    for f in ("XoriguerActualitza.java", "XoriguerPont.java"):
        (java / f).write_text((pl / f).read_text(encoding="utf-8").replace("__PKG__", PKG), encoding="utf-8")
    (java / "MainActivity.java").write_text(
        f"package {PKG};\n\nimport android.os.Bundle;\nimport com.getcapacitor.BridgeActivity;\n\n"
        "public class MainActivity extends BridgeActivity {\n"
        "    @Override\n    public void onCreate(Bundle savedInstanceState) {\n"
        "        registerPlugin(XoriguerPont.class);\n        registerPlugin(XoriguerActualitza.class);\n        registerPlugin(AvisosClub.class);\n        super.onCreate(savedInstanceState);\n    }\n}\n",
        encoding="utf-8")
    # avisos del club (1.2.0): AvisosClub (connector) i AvisosJob (cada 15 minuts va a buscar els avisos a la bústia del servidor,
    # directament o pel pont del club si el servidor no respon)
    for f in ("AvisosClub.java", "AvisosJob.java"):
        (java / f).write_text((AQUI / "eines" / "android" / f).read_text(encoding="utf-8").replace("__PKG__", PKG), encoding="utf-8")
    shutil.copy2(pl / "xoriguer-pont.js", main / "assets" / "xoriguer-pont.js")   # baixades (<a download>) i compartir
    sys.path.insert(0, str(pl))
    from tria import posa_tria   # «tria un fitxer» amb Xoriguer Arxius
    posa_tria(java, PKG, main)
    from avis import posa_avis   # XoriguerPont necessita AvisApk.java (sense drecera: ja hi ha XoriguerActualitza)
    posa_avis(java, PKG, main, drecera=False)

    # permisos: Internet (versió nova, temps previst, mapa i servidor del club)
    man = (main / "AndroidManifest.xml").read_text(encoding="utf-8")
    man = re.sub(r'\s*<uses-permission android:name="(?!android.permission.INTERNET)[^"]+" />', "", man)
    # i els avisos del club: notificacions (a Android 13+ el permís es demana amb «Activa els avisos»), la feina periòdica
    # (sobreviu a reiniciar el mòbil) i el seu servei
    perms = "".join(f'\n    <uses-permission android:name="android.permission.{p}" />' for p in ("POST_NOTIFICATIONS", "RECEIVE_BOOT_COMPLETED"))
    man = man.replace('<uses-permission android:name="android.permission.INTERNET" />', '<uses-permission android:name="android.permission.INTERNET" />' + perms, 1)
    # sense còpia de seguretat d'Android (adb backup / còpia al núvol): les dades de l'app no surten del mòbil
    man = re.sub(r'android:allowBackup="true"', 'android:allowBackup="false"', man)
    if 'android:allowBackup=' not in man:
        man = man.replace("<application", '<application android:allowBackup="false"', 1)
    if "AvisosJob" not in man:
        man = man.replace("</application>", '    <service android:name=".AvisosJob" android:permission="android.permission.BIND_JOB_SERVICE" android:exported="false" />\n    </application>', 1)
    (main / "AndroidManifest.xml").write_text(man, encoding="utf-8")
    from obliga import posa_obliga   # actualització obligatòria de l'APK: després dels permisos
    posa_obliga(java, PKG, main, APP)

    g = (a / "build.gradle").read_text(encoding="utf-8")
    g = re.sub(r"versionCode \d+", f"versionCode {VERSIO_CODI}", g)
    g = re.sub(r'versionName "[^"]*"', f'versionName "{VERSIO_NOM}"', g)
    if "androidx.webkit:webkit" not in g:
        g = g.replace("dependencies {", 'dependencies {\n    implementation "androidx.webkit:webkit:1.12.1"', 1)
    if "signingConfigs" not in g:
        g, n = re.subn(r"\n(\s*)buildTypes \{\s*\n(\s*)release \{\s*\n",
                       lambda m: "\n" + SIGNA + m.group(0)[1:] + m.group(2) + "    signingConfig propsClau.exists() ? signingConfigs.xoriguer : signingConfigs.debug\n", g, count=1)
        if not n:
            raise SystemExit("No trobo buildTypes/release a build.gradle")
    (a / "build.gradle").write_text(g, encoding="utf-8")
    icones_android(main / "res")

    env = dict(os.environ, JAVA_HOME=str(TOOLS / "jdk"), ANDROID_HOME=str(TOOLS / "sdk"))
    dd = d / "android"
    if not CLAU.exists():
        print("  COMPTE: no hi ha", CLAU, "-> la release es signa amb la clau de debug d'aquest ordinador")
    run([str(dd / "gradlew.bat") if os.name == "nt" else "./gradlew", "assembleRelease", "--no-daemon", "-q"], dd, env)
    DIST.mkdir(exist_ok=True)
    shutil.copy2(a / "build" / "outputs" / "apk" / "release" / "app-release.apk", DIST / FITXER)
    comprova_apk(DIST / FITXER, env)
    print("  ->", DIST / FITXER)


def comprova_apk(apk, env):
    """La signatura ha de ser la de la 1.2.0 (si no, no s'instal·la per sobre) i l'APK no pot ser «debuggable»."""
    bt = sorted((TOOLS / "sdk" / "build-tools").iterdir())[-1]
    ext = ".bat" if os.name == "nt" else ""
    r = subprocess.run([str(bt / ("apksigner" + ext)), "verify", "--print-certs", str(apk)], env=env, capture_output=True, text=True, shell=(os.name == "nt"))
    cert = re.search(r"certificate SHA-256 digest: ([0-9a-f]+)", r.stdout or "")
    if r.returncode or not cert:
        raise SystemExit("L'APK no està ben signada:\n" + (r.stdout or "") + (r.stderr or ""))
    if cert.group(1) != CERT:
        print("  COMPTE: l'APK té una signatura diferent de la 1.2.0 (" + cert.group(1)[:16] + "...): no s'instal·larà per sobre; caldrà desinstal·lar l'app.")
    r = subprocess.run([str(bt / ("aapt2.exe" if os.name == "nt" else "aapt2")), "dump", "badging", str(apk)], env=env, capture_output=True, text=True)
    if "application-debuggable" in (r.stdout or ""):
        raise SystemExit("L'APK és «debuggable»: no es pot publicar")
    print("  signatura", cert.group(1)[:16] + "...", "(la de la 1.2.0)" if cert.group(1) == CERT else "", "· no debuggable")


if __name__ == "__main__":
    que = sys.argv[1:] or ["windows", "android"]
    if "windows" in que:
        windows()
    if "android" in que:
        android()
