#!/usr/bin/env python3
"""Imatges per compartir (og:image, 1200x630) en WhatsApp i xarxes.

Composició de la plantilla d'El Trabajo que Reconecta (document 107), amb la marca d'aquesta web:
panell blau petroli #084859, ratlla verd sàlvia, Lora al títol i Inter a la resta (src/fonts).

Ús:  python3 -I tools/genera-og-targeta.py     (cal Playwright, /usr/bin/google-chrome i Pillow)

Escriu src/img/compartir/msat-<id>-es.jpg (menys de 300 KB) i després cal executar build.py.
Cada pàgina diu quina imatge fa servir amb "og": {"file": ..., "alt": ...} (data/pages/<adreça>.json,
o "home" de data/site.json). Les pàgines sense "og" fan servir la de la portada.
Si es canvia una imatge ja publicada, cal un nom nou (p. ex. -v2): WhatsApp guarda l'antiga.
"""
import base64, html, io, tempfile
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

SRC = Path(__file__).resolve().parent.parent / "src"
OUT = SRC / "img" / "compartir"
PW = 610  # amplada de la foto

# id, foto (src/img/fotos), focus horitzontal %, etiqueta, títol, línia de secció
ITEMS = [
    ("inicio", "01-cuando-meditar-no-calma.jpg", 40, "Sesiones individuales · Online", "Mindfulness, yoga y psicoterapia sensibles al trauma", "mindfulnesssensiblealtrauma.com"),
    ("mindfulness", "02-mindfulness.jpg", 52, "Con Aleix Boronat · Online", "Mindfulness sensible al trauma", "Sesiones · Mindfulness"),
    ("yoga", "03-yoga.jpg", 60, "Con Anna Viñas · Online", "Yoga sensible al trauma", "Sesiones · Yoga"),
    ("psicoterapia", "04-psicoterapia.jpg", 57, "Aleix Boronat y Anna Viñas", "Psicoterapia Humanista Sensible al Trauma", "Sesiones · Psicoterapia"),
    ("quienes-somos", "01-cuando-meditar-no-calma.jpg", 40, "Quiénes somos", "Aleix Boronat y Anna Viñas", "mindfulnesssensiblealtrauma.com"),
    ("reservar", "04-psicoterapia.jpg", 57, "Reservar", "Pedir una sesión", "Sesiones online"),
]


def photo(name, fx):
    im = Image.open(SRC / "img" / "fotos" / name).convert("RGB")
    W, H = im.size
    w = round(H * PW / 630)
    x = min(max(round(fx / 100 * W - w / 2), 0), W - w)
    im = im.crop((x, 0, x + w, H)).resize((PW, 630), Image.LANCZOS)
    b = io.BytesIO()
    im.save(b, "JPEG", quality=92)
    return "data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode()


HTML = """<html><head><meta charset="utf-8"><style>
@font-face{font-family:T;src:url(file://%(f)s/lora-600.woff);font-weight:600}
@font-face{font-family:S;src:url(file://%(f)s/inter-600.woff);font-weight:600}
@font-face{font-family:S;src:url(file://%(f)s/inter-500.woff);font-weight:500}
body{margin:0;width:1200px;height:630px;background:#084859;position:relative;overflow:hidden}
.ph{position:absolute;right:0;top:0;width:610px;height:630px;background:url(%(img)s) center/cover}
.t{position:absolute;left:52px;top:56px;width:500px;color:#fff}
.k{font:600 19px/1.4 S;letter-spacing:.06em;color:#dceee9;text-transform:uppercase;white-space:nowrap}
.bar{width:72px;height:5px;background:#8ba491;margin:24px 0 32px}
h1{font:600 %(fs)dpx/1.16 T;margin:0;letter-spacing:-.01em;text-wrap:balance}
.b{position:absolute;left:52px;bottom:44px;display:flex;align-items:center;gap:18px;color:#fff}
.lg{width:54px;height:54px;border-radius:50%%;background:#fff;padding:9px;box-sizing:border-box}
.lg img{width:36px;height:36px;display:block}
.b b{font:600 23px/1.2 S;display:block;white-space:nowrap}.b span{font:500 18px/1.4 S;color:#dceee9}
</style></head><body><div class=ph></div><div class=t><div class=k>%(k)s</div><div class=bar></div><h1>%(t)s</h1></div>
<div class=b><div class=lg><img src="file://%(logo)s"></div><div><b>Mindfulness Sensible al Trauma</b><span>%(s)s</span></div></div></body></html>"""


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p, tempfile.TemporaryDirectory() as td:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--allow-file-access-from-files"])
        pg = b.new_page(viewport={"width": 1200, "height": 630})
        tmp = Path(td) / "og.html"
        for ident, foto, fx, k, t, s in ITEMS:
            fs = 50 if len(t) < 40 else 42 if len(t) < 60 else 36
            tmp.write_text(HTML % dict(f=SRC / "fonts", img=photo(foto, fx), k=html.escape(k), t=html.escape(t),
                                       s=html.escape(s), fs=fs, logo=SRC / "img" / "logo-512.png"), encoding="utf-8")
            pg.goto(tmp.as_uri())
            pg.evaluate("document.fonts.ready")
            pg.wait_for_timeout(500)
            im = Image.open(io.BytesIO(pg.screenshot())).convert("RGB")
            f = OUT / f"msat-{ident}-es.jpg"
            for q in (88, 84, 80, 76, 72):
                im.save(f, "JPEG", quality=q, optimize=True, progressive=True)
                if f.stat().st_size < 290_000:
                    break
            print(f.name, f.stat().st_size)
        b.close()


if __name__ == "__main__":
    main()
