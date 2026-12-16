"""
Revisa las fichas de los clubes (clubes/*.json) y los planteles de js/datos.js.

Uso:  py revisar_clubes.py

Error (hay que arreglarlo, termina con código 1): dato sin fuente, fuente sin definir o sin usar, texto sin
inglés o sin español, campo vacío, técnico con un título que el club no ganó, rival que no existe,
nombre mal escrito en clubes/jugadores.json.
Aviso (viene así de ESPN; el sitio ya lo resuelve o lo omite): número repetido en un plantel,
nombre sin tilde o demasiado largo que todavía no está en clubes/jugadores.json.
"""

import json
import re
import sys
import unicodedata
from collections import defaultdict

import nombres
from generar_paginas import EQ, JUG, RAIZ, campeonatos

# Apellidos y nombres que en español siempre llevan tilde, diéresis o eñe
CON_TILDE = {"alvarez", "avila", "calderon", "chavarria", "cordoba", "cortes", "davila", "diaz", "dominguez", "fernandez", "garcia", "gomez", "gonzalez", "gutierrez",
             "hernandez", "jimenez", "leon", "lopez", "marin", "martinez", "mejia", "mendez", "munoz", "nuñez", "nunez", "ordoñez", "perez", "quiros", "ramirez", "renteria",
             "rios", "rodriguez", "sanchez", "solis", "suarez", "vasquez", "zuñiga", "adrian", "andres", "angel", "cesar", "fabian", "german", "ivan", "jesus", "joaquin", "jose",
             "julian", "martin", "matias", "nicolas", "oscar", "ramon", "raul", "ruben", "saul", "sebastian"}
LARGO = 4  # palabras: más que esto es un nombre legal, no el deportivo
FECHA = re.compile(r"^\d{4}(-\d{2}-\d{2})?$")
SECCIONES = ("fundacion", "historia", "notaCopas", "estadio", "notaRivales")
LISTAS = ("hitos", "copas", "idolos", "entrenadores")


def sin_tilde(nombre):
    """Palabras que deberían llevar tilde y no la llevan"""
    return [p for p in nombre.split() if p.lower() in CON_TILDE]


def recorrer(x, ruta=""):
    """Cada objeto de la ficha, con el camino para encontrarlo"""
    if isinstance(x, dict):
        yield ruta, x
        for k, v in x.items():
            yield from recorrer(v, f"{ruta}/{k}")
    elif isinstance(x, list):
        for n, v in enumerate(x):
            yield from recorrer(v, f"{ruta}[{n}]")


def revisar_ficha(f):
    definidas, usadas, fallas = f.get("fuentes") or {}, set(), []
    for ruta, x in recorrer(f):
        for k, v in x.items():
            if v in ("", [], {}) or (v is None and k not in ("rival", "marcador")):
                fallas.append(f"{ruta}/{k}: vacío")
        if ("es" in x) != ("en" in x):
            fallas.append(f"{ruta}: falta el texto en {'inglés' if 'es' in x else 'español'}")
        elif isinstance(x.get("es"), list) and len(x["es"]) != len(x["en"]):
            fallas.append(f"{ruta}: no hay los mismos párrafos en los dos idiomas")
        if isinstance(x.get("fuentes"), list):
            usadas |= set(x["fuentes"])
    for k in SECCIONES:
        if k in f and not f[k].get("fuentes"):
            fallas.append(f"/{k}: sin fuente")
    for k in LISTAS:
        fallas += [f"/{k}[{n}]: sin fuente" for n, x in enumerate(f.get(k, [])) if not x.get("fuentes")]
    fallas += [f"/fuentes: falta definir «{k}»" for k in sorted(usadas - set(definidas))]
    fallas += [f"/fuentes/{k}: no se usa" for k in sorted(set(definidas) - usadas)]
    for k, x in definidas.items():
        if not all(x.get(c) for c in ("medio", "titulo", "url", "consultado")) or not x.get("url", "").startswith("https://"):
            fallas.append(f"/fuentes/{k}: necesita medio, titulo, url (https) y consultado")
    for ruta, v in (("/fundacion/fecha", (f.get("fundacion") or {}).get("fecha")), ("/estadio/inaugurado", (f.get("estadio") or {}).get("inaugurado"))):
        if v and not FECHA.match(v):
            fallas.append(f"{ruta}: «{v}» tiene que ser AAAA o AAAA-MM-DD")
    if f.get("id") not in EQ:
        return fallas + [f"/id: {f.get('id')} no está en el torneo"]
    ganados = {c["torneo"] for c in campeonatos(f["id"])}
    fallas += [f"/entrenadores: el club no ganó {t} ({x['nombre']})" for x in f.get("entrenadores", []) for t in x["titulos"] if t not in ganados]
    fallas += [f"/rivales: no existe {r}" for r in f.get("rivales", []) if r not in EQ or r == f["id"]]
    return fallas


def main():
    errores, avisos, vistos = [], [], set()
    for archivo in sorted((RAIZ / "clubes").glob("*-*.json")):
        try:
            f = json.loads(archivo.read_text(encoding="utf-8"))
        except ValueError as error:
            errores.append(f"{archivo.name}: mal escrito ({error})")
            continue
        vistos.add(f.get("id"))
        errores += [f"{archivo.name}{x}" for x in revisar_ficha(f)]
    errores += [f"{EQ[i]['nombre']}: no tiene ficha en clubes/" for i in EQ if i not in vistos]

    for i, x in nombres.leer().items():
        n = x.get("nombre") or ""
        if len(n.split()) < 2 or len(n.split()) > LARGO or sin_tilde(n) or n != unicodedata.normalize("NFC", n.strip()):
            errores.append(f"jugadores.json {i}: revisar el nombre «{n}»")
        if x.get("segun") not in ("wikipedia", "tildes", "resumen"):
            errores.append(f"jugadores.json {i}: falta «segun»")

    numeros = defaultdict(list)
    corregidos = nombres.corregir({i: dict(j) for i, j in JUG.items()})
    for i, j in corregidos.items():
        if j["equipo"] not in EQ:
            continue
        if j.get("dorsal"):
            numeros[j["equipo"], str(j["dorsal"])].append(j["nombre"])
        if sin_tilde(j["nombre"]) or (len([p for p in j["nombre"].split() if p[0].isupper()]) >= LARGO and i not in nombres.leer()):
            avisos.append(f"{EQ[j['equipo']]['corto']}: agregar a clubes/jugadores.json {i} «{j['nombre']}»")
        if not j.get("posicion"):
            avisos.append(f"{EQ[j['equipo']]['corto']}: {j['nombre']} no tiene posición")
    avisos += [f"{EQ[e]['corto']}: el número {n} lo tienen {' y '.join(xs)}" for (e, n), xs in numeros.items() if len(xs) > 1]

    for x in avisos:
        print(f"::warning::{x}")
    for x in errores:
        print(f"::error::{x}")
    print(f"{len(vistos)} fichas y {len(JUG)} jugadores: {len(errores)} errores, {len(avisos)} avisos")
    return bool(errores)


if __name__ == "__main__":
    sys.exit(main())
