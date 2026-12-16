"""
Busca la foto de cada jugador y genera js/fotos.js (guarda enlaces, no copia las imágenes).

Fuentes, en orden: TheSportsDB, Wikimedia Commons (vía Wikidata) y ESPN.
Solo acepta una foto si es el mismo id de ESPN, o si coinciden la fecha de nacimiento
y al menos dos palabras del nombre. Ante la duda, el jugador se queda sin foto.

Uso:   py fotos.py      (la primera vez tarda unos 20 minutos por el límite de TheSportsDB;
                         después solo busca a los jugadores nuevos)
"""

import json
import re
import sys
import time
import unicodedata
import urllib.parse
from datetime import datetime, timedelta
from pathlib import Path

import nombres
from actualizar import HORA_CR, SALIDA as DATOS_JS, bajar

SALIDA = Path(__file__).parent / "js" / "fotos.js"
HISTORIA_JS = DATOS_JS.parent / "historia.js"
TSDB = "https://www.thesportsdb.com/api/v1/json/123/searchplayers.php?p="
ATLETA = "https://site.web.api.espn.com/apis/common/v3/sports/soccer/crc.1/athletes/"
REINTENTAR = timedelta(days=60)
MAX_BUSQUEDAS = int(sys.argv[1]) if len(sys.argv) > 1 else 1000
# Ids de jugadores cuya foto no sirve (no se ve la cara, es de otra persona, etc.)
EXCLUIR = {"207757", "310348", "3109139"}  # tomadas de lejos: no se distingue la cara


def leer(ruta):
    if not ruta.exists():
        return {}
    t = ruta.read_text(encoding="utf-8")
    ini = re.search(r"const \w+ = ", t).end()
    return json.loads(t[ini:t.rindex("}") + 1])


def palabras(nombre):
    n = unicodedata.normalize("NFD", nombre or "").encode("ascii", "ignore").decode().lower()
    return {p for p in re.findall(r"[a-z]+", n) if len(p) > 2}


def mismo(nombre, nacio, otro, otra_fecha):
    return bool(nacio) and nacio == (otra_fecha or "")[:10] and len(palabras(nombre) & palabras(otro)) >= 2


def sparql(q):
    return bajar("https://query.wikidata.org/sparql?format=json&query=" + urllib.parse.quote(q))["results"]["bindings"]


def wikidata(jug):
    """{id de ESPN: archivo de Commons}"""
    hallados = {}
    todos = list(jug)
    for k in range(0, len(todos), 150):
        ids = " ".join(f'"{i}"' for i in todos[k:k + 150])
        for r in sparql(f"SELECT ?e ?img WHERE {{ VALUES ?e {{ {ids} }} ?p wdt:P3681 ?e; wdt:P18 ?img. }}"):
            hallados[r["e"]["value"]] = r["img"]["value"]
    fechas, filas = sorted({f'"{j["nacio"]}T00:00:00Z"^^xsd:dateTime' for j in jug.values() if j["nacio"]}), []
    for k in range(0, len(fechas), 50):
        filas += sparql("SELECT ?pLabel ?img ?dob WHERE { VALUES ?dob { " + " ".join(fechas[k:k + 50]) + " } ?p wdt:P569 ?dob; wdt:P106 wd:Q937857; wdt:P18 ?img. "
                        'SERVICE wikibase:label { bd:serviceParam wikibase:language "es,en,mul". } }')
        time.sleep(1)
    for i, j in jug.items():
        for r in filas:
            if i not in hallados and mismo(j["nombre"], j["nacio"], r["pLabel"]["value"], r["dob"]["value"]):
                hallados[i] = r["img"]["value"]
    return {i: urllib.parse.unquote(u.rsplit("/", 1)[1]) for i, u in hallados.items()}


def commons(archivo):
    q = urllib.parse.urlencode({"action": "query", "titles": "File:" + archivo, "prop": "imageinfo", "iiprop": "url|extmetadata",
                                "iiurlwidth": 500, "format": "json", "formatversion": 2})
    info = bajar("https://commons.wikimedia.org/w/api.php?" + q)["query"]["pages"][0].get("imageinfo")
    if not info:
        return None
    m = info[0].get("extmetadata", {})
    autor = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", m.get("Artist", {}).get("value", ""))).strip()[:60] or "autor no indicado"
    return {"url": info[0].get("thumburl") or info[0]["url"], "credito": f"{autor}, {m.get('LicenseShortName', {}).get('value', '')}, Wikimedia Commons",
            "enlace": info[0]["descriptionurl"]}


def thesportsdb(j):
    n = j["nombre"].split()
    variantes = [j["nombre"]] + ([f"{n[0]} {n[2]}"] if len(n) >= 4 else [f"{n[0]} {n[1]}"] if len(n) == 3 else [])
    for v in variantes:
        time.sleep(2.2)  # el plan gratis permite 30 consultas por minuto
        try:
            lista = bajar(TSDB + urllib.parse.quote(v)).get("player") or []
        except RuntimeError:
            time.sleep(30)
            continue
        for p in lista:
            if p.get("strSport") == "Soccer" and mismo(j["nombre"], j["nacio"], p.get("strPlayer"), p.get("dateBorn")):
                url = p.get("strCutout") or p.get("strRender") or p.get("strThumb")
                if url:
                    return {"url": url + "/small" if not p.get("strCutout") else url, "recorte": bool(p.get("strCutout") or p.get("strRender")),
                            "credito": "TheSportsDB", "enlace": f"https://www.thesportsdb.com/player/{p['idPlayer']}"}
    return None


def main():
    datos, fichas, previo = leer(DATOS_JS), leer(HISTORIA_JS).get("fichas", {}), leer(SALIDA)
    fotos, revisado = previo.get("fotos", {}), previo.get("revisado", {})
    hoy = datetime.now(HORA_CR)
    completos = nombres.completos(datos["jugadores"])
    jug = {i: {"nombre": completos[i], "nacio": fichas.get(i, {}).get("nacio")} for i, j in datos["jugadores"].items()}
    goles = {}
    for p in datos["partidos"]:
        for e in p["eventos"]:
            if e["tipo"] == "gol":
                goles[e["jugador"]] = goles.get(e["jugador"], 0) + 1

    vence = (hoy - REINTENTAR).strftime("%Y-%m-%d")
    pendientes = [i for i in sorted(jug, key=lambda i: -goles.get(i, 0)) if i not in fotos and revisado.get(i, "") < vence]
    print(f"{len(fotos)} fotos guardadas, {len(pendientes)} jugadores por buscar")
    if pendientes:
        archivos = wikidata({i: jug[i] for i in pendientes})
        print(f"Wikimedia Commons: {len(archivos)}")
        for i in pendientes[:MAX_BUSQUEDAS]:
            f = thesportsdb(jug[i]) if jug[i]["nacio"] else None
            if not f and i in archivos:
                f = commons(archivos[i])
            if not f:
                h = bajar(ATLETA + i).get("athlete", {}).get("headshot")
                if h:
                    f = {"url": h["href"], "recorte": True, "credito": "ESPN", "enlace": f"https://www.espn.com/soccer/player/_/id/{i}"}
            if f:
                fotos[i] = f
                print(" ", jug[i]["nombre"], "->", f["credito"].encode("ascii", "replace").decode(), flush=True)
            revisado[i] = hoy.strftime("%Y-%m-%d")

    fotos = {i: f for i, f in fotos.items() if i in jug and i not in EXCLUIR}
    SALIDA.write_text("/* Generado por fotos.py: no editar a mano. */\nconst FOTOS = "
                      + json.dumps({"fotos": fotos, "revisado": revisado}, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(f"Listo: {len(fotos)} de {len(jug)} jugadores con foto")
    return 0


if __name__ == "__main__":
    sys.exit(main())
