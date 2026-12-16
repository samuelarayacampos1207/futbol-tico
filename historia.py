"""
Descarga lo que casi no cambia y genera js/historia.js:
  - resultados de la Primera División desde la temporada 2010-11 (ESPN)
  - campeones, goleadores y récords desde 1921 (Wikipedia en español, CC BY-SA)
  - ficha de cada jugador actual: trayectoria y estadísticas internacionales (ESPN)

Uso:   py historia.py      (tarda 1 o 2 minutos; con una vez por semana alcanza)
Si una fuente falla o viene incompleta, no toca el archivo anterior.
"""

import json
import re
import sys
import urllib.parse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from pathlib import Path

import revisar_historia
from actualizar import BASE, HORA_CR, SALIDA as DATOS_JS, TEMPORADA, bajar, estado_de, numero

PRIMERA = 2010
# Nombres que ESPN trae sin tilde o a medias.
NOMBRES = {"12003": "Belén", "11056": "Limón", "913": "Santos de Guápiles", "13418": "Uruguay de Coronado",
           "17529": "Generaleña", "7244": "Universidad de Costa Rica",
           "20982": "Guanacasteca", "22296": "Santa Ana", "859": "San Carlos"}
MISMO_CLUB = {"9533": "7244"}  # ESPN tiene a la UCR con dos ids
SALIDA = Path(__file__).parent / "js" / "historia.js"
ATLETA = "https://site.web.api.espn.com/apis/common/v3/sports/soccer/crc.1/athletes"
WIKI = "https://es.wikipedia.org/w/api.php?"


# ---------- ESPN: resultados desde 2010 ----------
def torneo_de(nombre, anio):
    n = (nombre or "").lower()
    for clave, titulo, suma in (("invierno", "Invierno", 0), ("apertura", "Apertura", 0),
                                ("verano", "Verano", 1), ("clausura", "Clausura", 1)):
        if clave in n:
            fase = ("semifinal" if "semi" in n else "cuartos" if "quarter" in n or "cuarto" in n
                    else "cuadrangular" if "cuadrangular" in n else "final" if "final" in n else "regular")
            return f"{titulo} {anio + suma}", fase
    return None, None


def temporada(anio, semillas):
    """Parte de los clubes actuales y sigue a sus rivales hasta cubrir toda la liga de ese año."""
    vistos, cola, eventos, nombres = set(), list(semillas), {}, {}
    while cola:
        with ThreadPoolExecutor(8) as ex:
            lotes = list(ex.map(lambda t: bajar(f"{BASE}/teams/{t}/schedule?season={anio}").get("events", []), cola))
        vistos.update(cola)
        for e in (e for lote in lotes for e in lote):
            eventos[e["id"]] = e
            for c in e["competitions"][0]["competitors"]:
                nombres[c["team"]["id"]] = c["team"]["displayName"]
        cola = [t for t in nombres if t not in vistos]
    filas = []
    for e in eventos.values():
        torneo, fase = torneo_de(e.get("seasonType", {}).get("name"), anio)
        c = e["competitions"][0]
        if not torneo or estado_de(c.get("status", {})) != "finalizado":
            continue
        lados = {x["homeAway"]: x for x in c["competitors"]}
        l, v = lados["home"], lados["away"]
        gl, gv = numero(l.get("score")), numero(v.get("score"))
        if gl is None or gv is None:
            continue
        fecha = datetime.fromisoformat(e["date"].replace("Z", "+00:00")).astimezone(HORA_CR).strftime("%Y-%m-%d")
        fila = [fecha, l["team"]["id"], v["team"]["id"], gl, gv, torneo, fase]
        pen = [numero(x["score"].get("shootoutScore")) if isinstance(x.get("score"), dict) else None for x in (l, v)]
        if None not in pen:
            fila += pen
        filas.append(fila)
    return filas, nombres


# ---------- Wikipedia ----------
def limpiar(s):
    s = re.sub(r"<ref[^>]*/>|<ref.*?</ref>", "", s, flags=re.S)
    s = re.sub(r"\[\[(?:Archivo|File|Imagen):[^\]]*\]\]", "", s)
    s = re.sub(r"\{\{[^{}]*\}\}", "", s)
    s = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", r"\1", s)
    s = re.sub(r"<br\s*/?>", ", ", s)
    s = re.sub(r"<[^>]+>|'{2,}|&nbsp;", " ", s)
    return re.sub(r"\s+", " ", s).replace(" ,", ",").replace("( ", "(").replace(" )", ")").strip(" ,")


def partir(linea):
    """Separa por || sin cortar dentro de enlaces o plantillas."""
    return re.split(r"\|\|(?![^\[]*\]\])", linea)


def tabla_wiki(texto):
    """Filas de la primera tabla del texto, con las celdas rowspan repetidas."""
    ini = texto.index('{| class="sortable"')
    texto = re.sub(r"<ref[^>]*/>|<ref.*?</ref>", "", texto[ini:texto.index("\n|}", ini)], flags=re.S)
    filas, arrastre = [], {}
    for bloque in re.split(r"\n\|-[^\n]*", texto)[1:]:
        celdas = []
        for linea in bloque.split("\n"):
            if linea.startswith("!"):
                celdas = []
                break
            if linea.startswith("|"):
                celdas += partir(linea[1:])
            elif celdas:
                celdas[-1] += " " + linea
        if not celdas:
            continue
        fila, col = [], 0
        pendientes = iter(celdas)
        while True:
            if col in arrastre:
                valor, faltan = arrastre[col]
                fila.append(valor)
                arrastre[col] = (valor, faltan - 1)
                if faltan <= 1:
                    del arrastre[col]
                col += 1
                continue
            celda = next(pendientes, None)
            if celda is None:
                break
            m = re.match(r"^((?:\s*[\w-]+\s*=\s*(?:\"[^\"]*\"|[^\s|\"]+))+)\s*\|(?!\|)", celda)
            atributos = m.group(1) if m else ""
            valor = limpiar(celda[m.end():] if m else celda)
            r = re.search(r"rowspan\s*=\s*\"?(\d+)", atributos)
            if r and int(r.group(1)) > 1:
                arrastre[col] = (valor, int(r.group(1)) - 1)
            fila.append(valor)
            col += 1
        filas.append(fila)
    return filas


def entero(s):
    m = re.search(r"-?\d+", (s or "").replace("−", "-").replace(" ", ""))
    return int(m.group()) if m else None


def wikipedia():
    q = urllib.parse.urlencode({"action": "parse", "page": "Primera División de Costa Rica", "prop": "wikitext",
                                "redirects": 1, "format": "json", "formatversion": 2})
    t = bajar(WIKI + q)["parse"]["wikitext"]
    desde = lambda titulo: t[re.search(r"\n=+\s*" + re.escape(titulo), t).start():]
    sin_num = lambda s: re.sub(r"\s*\(\d+\)\s*$", "", s)

    campeones = []
    for titulo, i_gol in (("Campeones por año", 5), ("Campeonatos cortos", 7)):
        for f in tabla_wiki(desde(titulo)):
            if len(f) > i_gol + 1 and entero(f[0]) and f[2]:
                campeones.append({"n": entero(f[0]), "torneo": f[1], "campeon": sin_num(f[2]),
                                  "final": "" if f[3] in ("-", "–") else f[3], "sub": sin_num(f[4]),
                                  "goleador": f[i_gol], "goles": entero(f[i_gol + 1])})
    acumulada = [{"equipo": f[1], "desde": entero(f[2]), "torneos": entero(f[4]), "titulos": entero(f[5]) or 0,
                  **{k: entero(f[i]) for k, i in zip(("pj", "pg", "pe", "pp", "gf", "gc"), range(6, 12))},
                  "pts": entero(f[13])} for f in tabla_wiki(desde("Tabla acumulada")) if len(f) >= 14]
    goleadores = [{"nombre": f[1], "goles": entero(f[2]), "pj": entero(f[3])}
                  for f in tabla_wiki(desde("Goleadores")) if len(f) >= 4 and entero(f[2])]
    juegos = [{"nombre": f[1], "pj": entero(f[2]), "periodo": f[3]}
              for f in tabla_wiki(desde("Jugadores con más juegos")) if len(f) >= 4 and entero(f[2])]
    ganadores = [{"nombre": f[1], "club": f[2], "titulos": entero(f[3])}
                 for f in tabla_wiki(desde("Jugadores con más campeonatos")) if len(f) >= 4 and entero(f[3])]
    botines = [{"nombre": f[1], "club": f[2], "titulos": entero(f[3]), "cuando": f[4]}
               for f in tabla_wiki(desde("Jugadores con más títulos de goleador")) if len(f) >= 5 and entero(f[3])]
    return {"campeones": campeones, "acumulada": acumulada, "goleadores": goleadores,
            "juegos": juegos, "ganadores": ganadores, "botines": botines}


# ---------- ESPN: ficha de cada jugador ----------
def ficha(jid):
    try:
        base = bajar(f"{ATLETA}/{jid}").get("athlete", {})
        bio = bajar(f"{ATLETA}/{jid}/bio")
        est = bajar(f"{ATLETA}/{jid}/overview").get("statistics") or {}
    except RuntimeError:
        return jid, None
    f = {}
    if base.get("displayDOB"):
        d, m, a = base["displayDOB"].split("/")  # ESPN da día/mes/año
        f["nacio"] = f"{int(a):04d}-{int(m):02d}-{int(d):02d}"
    alto = re.match(r"(\d+)' (\d+)", base.get("displayHeight") or "")
    if alto:
        f["altura"] = round((int(alto[1]) * 12 + int(alto[2])) * 2.54)
    if base.get("citizenship"):
        f["pais"] = base["citizenship"]
    clubes = [[h["displayName"], h.get("seasons", "")] for h in bio.get("teamHistory", [])]
    if clubes:
        f["clubes"] = clubes
    nombres = est.get("names", [])
    # En la liga local ESPN devuelve ceros falsos, por eso solo se usan los otros torneos.
    otros = [{"torneo": s["displayName"], **{n: numero(v) or 0 for n, v in zip(nombres, s["stats"])}}
             for s in est.get("splits", []) if s.get("leagueSlug") != "crc.1"]
    if otros:
        f["torneos"] = otros
    return jid, f


def main():
    texto = DATOS_JS.read_text(encoding="utf-8")
    datos = json.loads(texto[texto.index("{"):texto.rindex("}") + 1])
    semillas = [e["id"] for e in datos["equipos"]]

    partidos, nombres = [], {}
    for anio in range(PRIMERA, TEMPORADA + 1):
        filas, n = temporada(anio, semillas)
        partidos += filas
        nombres.update(n)
        print(f"Temporada {anio}-{(anio + 1) % 100:02d}: {len(filas)} partidos, {len(n)} clubes")
    for f in partidos:
        f[1], f[2] = MISMO_CLUB.get(f[1], f[1]), MISMO_CLUB.get(f[2], f[2])
    for viejo in MISMO_CLUB:
        nombres.pop(viejo, None)
    partidos.sort(key=lambda f: f[0])
    torneos = list(dict.fromkeys(f[5] for f in partidos))
    fases = ["regular", "cuartos", "cuadrangular", "semifinal", "final"]
    for f in partidos:
        f[5], f[6] = torneos.index(f[5]), fases.index(f[6])

    print("Descargando palmares de Wikipedia...")
    wiki = wikipedia()
    print({k: len(v) for k, v in wiki.items()})
    print("Titulos:", Counter(c["campeon"] for c in wiki["campeones"]).most_common(6))

    print(f"Descargando fichas de {len(datos['jugadores'])} jugadores...")
    with ThreadPoolExecutor(10) as ex:
        resultados = list(ex.map(ficha, datos["jugadores"]))
    fallidas = sum(f is None for _, f in resultados)

    problemas = []
    if len(partidos) < 3000:
        problemas.append(f"solo {len(partidos)} partidos historicos")
    if len(wiki["campeones"]) < 120 or not all(wiki.values()):
        problemas.append("tablas de Wikipedia incompletas")
    if fallidas > len(resultados) * .1:
        problemas.append(f"{fallidas} fichas fallidas")
    if problemas:
        print("No se actualiza js/historia.js:", "; ".join(problemas))
        return 1

    salida = {"actualizado": datetime.now(HORA_CR).strftime("%Y-%m-%d"), "equipos": {**nombres, **{k: v for k, v in NOMBRES.items() if k in nombres}}, "torneos": torneos,
              "fases": fases, "partidos": partidos, "palmares": wiki, "fichas": {j: f for j, f in resultados if f}}
    revisar_historia.unificar(salida)
    for problema in revisar_historia.revisar(salida):  # no frena: se corrige en revisar_historia.py
        print(f"::warning::{problema}")
    SALIDA.write_text("/* Generado por historia.py: no editar a mano. Palmares: Wikipedia en espanol, CC BY-SA 4.0. */\nconst HISTORIA = "
                      + json.dumps(salida, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(f"Listo: {len(partidos)} partidos, {len(salida['fichas'])} fichas -> {SALIDA}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
