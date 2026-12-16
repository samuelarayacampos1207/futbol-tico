"""
Ordena y revisa el archivo histórico (js/historia.js): un solo nombre por club y por jugador, un solo
formato de marcador y las finales que le faltan a Wikipedia, tomadas de los resultados de ESPN.

historia.py lo usa antes de guardar. A mano:
  py revisar_historia.py            solo revisa; termina con error si encuentra algo
  py revisar_historia.py arreglar   aplica los arreglos al archivo que ya está guardado
"""

import json
import re
import sys
import unicodedata
from collections import defaultdict
from pathlib import Path

ARCHIVO = Path(__file__).parent / "js" / "historia.js"

# Como lo escribe la fuente -> como se llama en el sitio. Los prefijos (A.D., C.S., F.C.) se quitan solos
CLUBES = {
    "L.D. Alajuelense": "Alajuelense", "Deportivo Saprissa": "Saprissa", "Municipal Pérez Zeledón": "Pérez Zeledón",
    "CS Uruguay": "Uruguay de Coronado", "C.S. Uruguay": "Uruguay de Coronado", "Uruguay": "Uruguay de Coronado", "UCR": "Universidad de Costa Rica",
    "M. Puntarenas": "Municipal Puntarenas", "M.Puntarenas": "Municipal Puntarenas", "Puntarenas F.C.": "Puntarenas FC", "Santos": "Santos de Guápiles",
    "Municipal Liberia": "Liberia", "Municipal Grecia": "Grecia", "Guadalupe F.C.": "Guadalupe FC", "Jicaral Sercoba": "Jicaral",
    "Sporting San José": "Sporting", "Escorpiones Belén": "Escorpiones", "Inter de San Carlos": "Inter SC",
    "Deportivo México": "Barrio México",  # su nombre de entonces
    "Orión FC": "Orión", "Orión Fútbol Club": "Orión", "Limón Fútbol Club": "Limón",
}
SIN_PREFIJO = re.compile(r"^(?:A\.\s?D\.M\.|[ACU]\.\s?D\.?(?=\W)|C\.\s?S\.?(?=\W))[\s.]*|^C\.S\.(?=\w)|\s+F\.\s?C\.$")
CON_PREFIJO = {"Costa Rica": "C.S. Costa Rica", "México": "C.S. México"}  # sin él se confunden con otra cosa
JUGADORES = {"Yendrick Ruíz": "Yendrick Ruiz", "Alejandro Morera": "Alejandro Morera Soto", "Juan Arguedas": "Juan Carlos Arguedas", "Rafael Madrigal": "Rafael Ángel Madrigal",
             "Rafael Meza": "Rafael Meza Ivancovich", "José Meza": "Rafael Meza Ivancovich", "José Rafael Meza Ivancovich": "Rafael Meza Ivancovich"}
# Se parecen, pero son distintos
DISTINTOS = [{"Municipal Puntarenas", "Puntarenas FC"}, {"Generaleña", "AS Puma Generaleña"}, {"Limonense", "Gimnástica Limonense"}, {"Limón", "Limonense"}, {"San Carlos", "Inter SC"}, {"José Soto", "José Luis Soto"}]
MARCADOR = re.compile(r"^\d+-\d+(?:, \d+-\d+)*(?: \(\d+-\d+ pen\.\))?$")


def club(nombre, torneo=""):
    n = re.sub(r"\s+", " ", nombre).strip()
    if n == "Puntarenas":  # el de antes de 2004 es el Municipal; el actual, Puntarenas FC
        return "Puntarenas FC" if int(re.search(r"\d{4}", torneo)[0]) >= 2004 else "Municipal Puntarenas"
    if n in CLUBES:
        return CLUBES[n]
    corto = SIN_PREFIJO.sub("", n)
    return CON_PREFIJO.get(corto, CLUBES.get(corto, corto))


def jugador(nombre):
    n = nombre.strip(" |,")
    return JUGADORES.get(n, n)


def largo(t):
    return re.sub(r"^([AICV])\. ", lambda m: {"A": "Apertura ", "C": "Clausura ", "I": "Invierno ", "V": "Verano "}[m[1]], t)


def marcador(s):
    s = s.replace("–", "-").replace("—", "-")
    return re.sub(r"\((\d+)\s*[:-]\s*(\d+)\s*p(?:en)?\.\)", r"(\1-\2 pen.)", s).strip()


def unificar(h):
    """Cambia h. Se puede aplicar varias veces: lo ya ordenado queda igual"""
    p = h["palmares"]
    for c in p["campeones"]:
        c["campeon"], c["sub"], c["final"] = club(c["campeon"], c["torneo"]), club(c["sub"], c["torneo"]), marcador(c["final"])
        goles = re.findall(r"([^(),]+)\(([^)]*)\)", c["goleador"])
        if goles:
            c["goleador"] = ", ".join(f"{jugador(n)} ({' y '.join(club(x, c['torneo']) for x in q.split(' y '))})" for n, q in goles)
    for x in p["acumulada"]:
        x["equipo"] = club(x["equipo"])
    for lista in ("goleadores", "juegos", "ganadores", "botines"):
        for x in p[lista]:
            x["nombre"] = jugador(x["nombre"])
            if "club" in x:
                x["club"] = ", ".join(club(q, "1990") for q in x["club"].split(", "))
    h["equipos"] = {i: n if i == "17529" else club(n, "2010") for i, n in h["equipos"].items()}

    # Finales que Wikipedia deja en blanco: la última serie entre el campeón y el subcampeón
    numeros = defaultdict(set)
    for i, n in h["equipos"].items():
        numeros[n].add(i)
    for c in p["campeones"]:
        if c["final"] or largo(c["torneo"]) not in h["torneos"]:
            continue
        t, pareja = h["torneos"].index(largo(c["torneo"])), (numeros[c["campeon"]], numeros[c["sub"]])
        suyos = [x for x in h["partidos"] if x[5] == t]
        serie = [x for x in suyos if h["fases"][x[6]] == "final" and ((x[1] in pareja[0] and x[2] in pareja[1]) or (x[2] in pareja[0] and x[1] in pareja[1]))][-2:]
        if len(serie) == 2:
            de = lambda x: (x[3], x[4]) if x[1] in pareja[0] else (x[4], x[3])
            c["final"] = ", ".join("{}-{}".format(*de(x)) for x in serie)
            if len(serie[-1]) > 8:
                pen = serie[-1][7:9] if serie[-1][1] in pareja[0] else serie[-1][8:6:-1]
                c["final"] += " ({}-{} pen.)".format(*pen)
        elif any(h["fases"][x[6]] == "cuadrangular" for x in suyos):
            c["final"] = "Cuadrangular"
    return h


def llano(s):
    return re.sub(r"[^a-z ]", "", unicodedata.normalize("NFD", s.lower()).encode("ascii", "ignore").decode()).strip()


def revisar(h):
    """Lista de problemas: nombres repetidos con otra escritura, campos vacíos y marcadores con otro formato"""
    p, problemas, clubes, jugadores = h["palmares"], [], set(h["equipos"].values()), set()
    for c in p["campeones"]:
        clubes |= {c["campeon"], c["sub"]}
        for n, q in re.findall(r"([^(),]+)\(([^)]*)\)", c["goleador"]):
            jugadores.add(n.strip())
            clubes |= set(q.split(" y "))
        problemas += [f"{c['torneo']}: falta {k}" for k in ("campeon", "sub", "goleador", "goles") if not c[k]]
        if c["final"] not in ("", "Cuadrangular") and not MARCADOR.match(c["final"]):
            problemas.append(f"{c['torneo']}: marcador con otro formato, {c['final']}")
        if not c["final"] and largo(c["torneo"]) in h["torneos"]:
            problemas.append(f"{c['torneo']}: falta la final")
    for lista in ("acumulada", "goleadores", "juegos", "ganadores", "botines"):
        for x in p[lista]:
            jugadores |= {x["nombre"]} if "nombre" in x else set()
            clubes |= {x["equipo"]} if "equipo" in x else set(x["club"].split(", ")) if "club" in x else set()
            problemas += [f"{lista}: falta {k} en {x}" for k, v in x.items() if v in (None, "")]
    quitar = r"\b(?:fc|cs|ad|cd|ud|municipal|deportivo|deportiva|club|futbol|de|m)\b"
    for nombres, clave in ((clubes, lambda n: set(re.sub(quitar, "", llano(re.sub(r"\.", "", n))).split())), (jugadores, lambda n: set(llano(n).split()))):
        orden = sorted(nombres)
        for i, a in enumerate(orden):
            for b in orden[i + 1:]:
                x, y = clave(a), clave(b)
                if x and y and (x <= y or y <= x) and {a, b} not in DISTINTOS and not ({a, b} & {"C.S. Costa Rica", "C.S. México"}):
                    problemas.append(f"¿El mismo con dos nombres? {a} / {b}")
    return problemas


def main():
    texto = ARCHIVO.read_text(encoding="utf-8")
    cabeza, h = texto[:texto.index("{")], json.loads(texto[texto.index("{"):texto.rindex("}") + 1])
    if "arreglar" in sys.argv[1:]:
        unificar(h)
        ARCHIVO.write_text(cabeza + json.dumps(h, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    problemas = revisar(h)
    print("\n".join(f"::warning::{x}" for x in problemas) or "Historia en orden: sin nombres repetidos, campos vacíos ni marcadores con otro formato")
    return 1 if problemas else 0


if __name__ == "__main__":
    sys.exit(main())
