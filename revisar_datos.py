"""
Revisa que los datos del torneo cuadren antes de publicarlos.

Uso:  py revisar_datos.py

Error (termina con código 1): algo que no puede ser cierto, como una tabla que no suma o un partido sin equipo.
Aviso: algo raro que viene así de la fuente; el sitio lo muestra como está o lo omite.
"""

import json
import re
import sys
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path

from generar_paginas import D, EQ, H, JUG, PARTIDOS, PROB, REGLAMENTO, TABLA

errores, avisos = [], []
CR = timezone(timedelta(hours=-6))


def error(si, texto):
    if si:
        errores.append(texto)


def aviso(si, texto):
    if si:
        avisos.append(texto)


def revisar_tabla(filas, nombre, partidos=None):
    for r in filas:
        q = f"{nombre}, {EQ.get(r['equipo'], {}).get('corto', r['equipo'])}"
        error(r["equipo"] not in EQ, f"{q}: equipo desconocido")
        error(r["pj"] != r["pg"] + r["pe"] + r["pp"], f"{q}: los partidos no suman")
        error(r["pts"] != 3 * r["pg"] + r["pe"], f"{q}: {r['pts']} puntos, pero 3×{r['pg']} + {r['pe']} = {3 * r['pg'] + r['pe']}")
    error(sum(r["gf"] for r in filas) != sum(r["gc"] for r in filas), f"{nombre}: los goles a favor y en contra no suman lo mismo")
    error(sum(r["pg"] for r in filas) != sum(r["pp"] for r in filas), f"{nombre}: hay distinta cantidad de ganados y perdidos")
    error(len({r["equipo"] for r in filas}) != len(filas), f"{nombre}: un equipo repetido")
    orden = [-r["pts"] for r in filas]
    error(orden != sorted(orden), f"{nombre}: no está ordenada por puntos")
    if partidos is None:
        return
    cuenta = defaultdict(lambda: [0, 0, 0])
    for p in partidos:
        # si hubo una decisión de la Unafut, en la tabla vale ese marcador
        gl, gv = REGLAMENTO["resueltos"].get(p["id"], {}).get("marcador", (p["golesLocal"], p["golesVisita"]))
        for k, a, b in (("local", gl, gv), ("visita", gv, gl)):
            x = cuenta[p[k]]
            x[0] += 1
            x[1] += a
            x[2] += b
    for r in filas:
        # la tabla y el calendario de ESPN se actualizan con minutos de diferencia: no impide publicar
        aviso(cuenta[r["equipo"]] != [r["pj"], r["gf"], r["gc"]], f"{nombre}, {EQ[r['equipo']]['corto']}: la tabla dice {r['pj']} partidos y {r['gf']}-{r['gc']}; los resultados, {cuenta[r['equipo']]}")


def main():
    fin = [p for p in PARTIDOS if p["estado"] == "finalizado"]
    revisar_tabla(TABLA, "Tabla", [p for p in fin if p["fase"] == "regular"])
    revisar_tabla(D.get("anterior", []), "Tabla anterior")

    error(len({p["id"] for p in PARTIDOS}) != len(PARTIDOS), "Partidos: un id repetido")
    for p in PARTIDOS:
        q = f"Partido {p['id']} ({p['fecha']})"
        if p["local"] not in EQ or p["visita"] not in EQ or p["local"] == p["visita"]:
            error(True, f"{q}: equipos inválidos")
            continue
        error(not re.fullmatch(r"\d{4}-\d\d-\d\d", p["fecha"]) or not re.fullmatch(r"\d\d:\d\d", p["hora"]), f"{q}: fecha u hora mal escrita")
        goles = (p["golesLocal"], p["golesVisita"])
        error(p["estado"] in ("finalizado", "en_vivo") and None in goles, f"{q}: sin marcador")
        error(p["estado"] == "programado" and goles != (None, None), f"{q}: tiene marcador sin haberse jugado")
        aviso(not p["estadio"], f"{q}: sin estadio")
        if p["estado"] == "finalizado":
            lado = Counter(x["equipo"] for x in p["eventos"] if x["tipo"] == "gol")
            aviso((lado["local"], lado["visita"]) != goles, f"{q}: marcador {goles[0]}-{goles[1]}, pero hay {lado['local']} y {lado['visita']} goles con autor")
            if p["fase"] != "regular" and p.get("penalesLocal") is not None:
                error(p["penalesLocal"] == p["penalesVisita"], f"{q}: penales empatados")
        for x in p["eventos"]:
            error(x["jugador"] not in JUG, f"{q}: un evento con un jugador que no existe")
        for al in (p.get("alineaciones") or {}).values():
            ids = al["titulares"] + al["suplentes"]
            error(len(ids) != len(set(ids)), f"{q}: un jugador repetido en la alineación")
            error(len(al["titulares"]) > 11, f"{q}: más de 11 titulares")

    for j, x in JUG.items():
        error(not x["nombre"].strip() or x["nombre"] == "?", f"Jugador {j}: sin nombre")
        error(x["equipo"] not in EQ, f"Jugador {x['nombre']}: equipo desconocido")
        aviso(x["edad"] is not None and not 14 <= x["edad"] <= 48, f"Jugador {x['nombre']}: {x['edad']} años")
    for t, n in Counter((x["equipo"], x["dorsal"]) for x in JUG.values() if x["dorsal"]).items():
        aviso(n > 1, f"{EQ[t[0]]['corto']}: el número {t[1]} está repetido ({n} jugadores); el sitio no lo muestra")

    for e in EQ.values():
        error(not all(e[k] for k in ("nombre", "corto", "sigla", "color")), f"Equipo {e['id']}: un campo vacío")
    for clave, total in (("clas", 100 * D["torneo"]["clasifican"]), ("desc", 100)):
        v = [x[clave] for x in PROB.values() if clave in x]
        error(bool(v) and abs(sum(v) - total) > 1.5, f"Probabilidades: «{clave}» suma {sum(v):.1f} y debería sumar {total}")

    for x in H["partidos"]:
        if x[3] < 0 or x[4] < 0 or x[1] == x[2]:
            error(True, f"Archivo: partido imposible {x[:5]}")
    viejo = datetime.now(CR) - datetime.strptime(D["actualizado"], "%Y-%m-%d %H:%M").replace(tzinfo=CR)
    aviso(viejo > timedelta(hours=12), f"Los datos tienen {viejo.total_seconds() / 3600:.0f} horas")
    notas = json.loads(Path("js/noticias.json").read_text(encoding="utf-8"))["noticias"]
    for n in notas:
        error(not n["t"].strip() or not n["u"].startswith("http"), f"Noticia sin título o sin enlace: {n}")
    error(len({n["u"] for n in notas}) != len(notas), "Noticias: un enlace repetido")

    for t, lista in (("ERROR", errores), ("aviso", avisos)):
        for x in lista:
            print(f"{t}: {x}")
    print(f"{len(errores)} errores, {len(avisos)} avisos. Partidos: {len(PARTIDOS)}, jugadores: {len(JUG)}, archivo: {len(H['partidos'])}, noticias: {len(notas)}")
    return bool(errores)


if __name__ == "__main__":
    sys.exit(main())
