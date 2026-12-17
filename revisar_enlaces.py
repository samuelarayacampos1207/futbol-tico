"""
Revisa que todo enlace interno, imagen y archivo de las páginas exista, y que cada página tenga lo que piden los buscadores.

Uso:  py revisar_enlaces.py            solo lo de adentro, sin internet
      py revisar_enlaces.py --fuera    también prueba las fuentes de los clubes (tarda; algunos medios bloquean robots)
"""

import html
import json
import re
import sys
import urllib.error
import urllib.request
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit

RAIZ = Path(__file__).parent
SITIO = "https://futboltico.pages.dev/"
FUERA = {"pruebas", "docs", "cloudflare", "node_modules", "fuentes"}


def existe(ruta):
    f = RAIZ / unquote(ruta).lstrip("/")
    return f.is_file() or (f / "index.html").is_file()


def main():
    malos, titulos, descripciones, jsonld = defaultdict(set), Counter(), Counter(), Counter()
    paginas = [p for p in RAIZ.rglob("*.html") if p.relative_to(RAIZ).parts[0] not in FUERA and p.name != "plantilla.html" and not p.name.startswith("google")]
    for p in paginas:
        t, ruta = p.read_text(encoding="utf-8"), "/" + p.relative_to(RAIZ).as_posix().replace("index.html", "")
        for u in re.findall(r'(?:href|src)="([^"]+)"', t) + re.findall(r'(?:og:image"|og:url") content="([^"]+)"', t):
            u = urljoin(SITIO.rstrip("/") + ruta, html.unescape(u))
            if u.startswith(SITIO) and not existe(urlsplit(u).path):
                malos[urlsplit(u).path].add(ruta)
        if p.name == "404.html":
            continue
        titulo = re.search(r"<title>(.*?)</title>", t)[1]
        titulos[titulo] += 1
        descripciones[re.search(r'name="description" content="([^"]*)"', t)[1]] += 1
        for falta, patron in {"canonical": 'rel="canonical"', "hreflang": 'hreflang="x-default"', "imagen": 'property="og:image"', "h1": "<h1"}.items():
            if patron not in t:
                malos["falta " + falta].add(ruta)
        for x in re.findall(r'<script type="application/ld\+json">(.*?)</script>', t, re.S):
            d = json.loads(x)
            for y in d if isinstance(d, list) else [d]:
                jsonld[y.get("@type")] += 1
    for u in re.findall(r"<loc>(.*?)</loc>", (RAIZ / "sitemap.xml").read_text(encoding="utf-8")):
        if not existe(urlsplit(u).path):
            malos["mapa del sitio: " + u].add("sitemap.xml")
    for nombre, c in (("título", titulos), ("descripción", descripciones)):
        for x, n in c.items():
            if n > 1:
                malos[f"{nombre} repetido {n} veces: {x[:90]}"].add("")
    for m, donde in sorted(malos.items()):
        print("MAL:", m, "en", ", ".join(sorted(donde)[:4]), f"y {len(donde) - 4} más" if len(donde) > 4 else "")
    print(f"{len(paginas)} páginas, {len(malos)} problemas. Datos para buscadores:", dict(jsonld))

    if "--fuera" in sys.argv:
        urls = sorted({u for f in (RAIZ / "clubes").glob("*-*.json") for u in re.findall(r'"(https?://[^"]+)"', f.read_text(encoding="utf-8"))})

        def probar(u):
            try:
                with urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0 (revisor de enlaces)"}), timeout=20) as r:
                    return u, r.status
            except urllib.error.HTTPError as x:
                return u, x.code
            except Exception as x:
                return u, type(x).__name__
        with ThreadPoolExecutor(8) as ex:
            for u, r in ex.map(probar, urls):
                if r != 200:
                    print("caído" if r in (404, 410) else "sin confirmar", r, u)
        print(f"{len(urls)} fuentes probadas")
    return bool(malos)


if __name__ == "__main__":
    sys.exit(main())
