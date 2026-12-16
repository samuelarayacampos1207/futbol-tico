"""
Probabilidades de clasificar y de descender: juega muchas veces, con azar, los partidos que faltan.

Cómo funciona (también se explica en la página de la tabla):
1. Con los goles a favor y en contra de cada club en la temporada saca qué tan bien ataca y defiende frente al
   promedio. Como son pocos partidos, acerca a todos hacia el promedio (PESO partidos imaginarios normales).
2. Los goles de cada partido salen al azar según esas fuerzas y la ventaja de jugar en casa (modelo de Poisson).
3. Repite el resto de la temporada VECES veces y cuenta en cuántas quedó cada club entre los clasificados o de último.

El azar parte siempre de la misma semilla, así que con los mismos datos sale el mismo resultado.
Si todavía no está el calendario del Clausura, supone lo que dice el formato: todos contra todos, en casa y fuera.
No se ejecuta aparte: lo usa generar_paginas.py. No toma en cuenta lesiones, fichajes ni quién es favorito.
"""

import math
import random
from bisect import bisect

VECES = 10000
PESO = 8


def _acumulada(media):
    """Probabilidad acumulada de 0, 1, 2… goles"""
    p, suma, lista = math.exp(-media), 0, []
    for k in range(11):
        suma += p
        lista.append(suma)
        p *= media / (k + 1)
    return lista[:-1]


def calcular(tabla, anterior, faltan, media_casa, media_fuera, clasifican, sancionados, otro_torneo):
    """tabla y anterior: filas con equipo, pj, gf, gc y pts. faltan: [(local, visita)] de la fase regular en curso.
    otro_torneo: falta jugar completo el segundo torneo de la temporada. Devuelve {club: {"clas": %, "desc": %}}"""
    ids = [r["equipo"] for r in tabla]
    if not ids or sum(r["pj"] for r in tabla) < 3 * len(ids) and not anterior:
        return {}  # muy pocos partidos para decir algo
    actual, antes = {r["equipo"]: r for r in tabla}, {r["equipo"]: r for r in anterior}
    suma = {i: {k: actual[i][k] + antes.get(i, {}).get(k, 0) for k in ("pj", "gf", "gc", "pts")} for i in ids}
    media = sum(x["gf"] for x in suma.values()) / max(1, sum(x["pj"] for x in suma.values()))
    fuerza = {i: ((x["gf"] + PESO * media) / ((x["pj"] + PESO) * media), (x["gc"] + PESO * media) / ((x["pj"] + PESO) * media)) for i, x in suma.items()}
    curvas = lambda a, b: (a, b, _acumulada(media_casa * fuerza[a][0] * fuerza[b][1]), _acumulada(media_fuera * fuerza[b][0] * fuerza[a][1]))
    ahora = [curvas(a, b) for a, b in faltan]
    luego = [curvas(a, b) for a in ids for b in ids if a != b] if otro_torneo else []
    azar = random.Random(1921).random
    clas, desc = dict.fromkeys(ids, 0), dict.fromkeys(ids, 0)
    orden = lambda i, x: (-x[0], i in sancionados, -x[1], -x[2], azar())

    def jugar(partidos, x):
        for a, b, ca, cb in partidos:
            ga, gb = bisect(ca, azar()), bisect(cb, azar())
            xa, xb = x[a], x[b]
            xa[0] += 3 if ga > gb else ga == gb
            xb[0] += 3 if gb > ga else ga == gb
            xa[1] += ga - gb
            xb[1] += gb - ga
            xa[2] += ga
            xb[2] += gb

    for _ in range(VECES):
        x = {i: [actual[i]["pts"], actual[i]["gf"] - actual[i]["gc"], actual[i]["gf"]] for i in ids}
        jugar(ahora, x)
        if ahora:
            for i in sorted(ids, key=lambda i: orden(i, x[i]))[:clasifican]:
                clas[i] += 1
        jugar(luego, x)
        for i, r in antes.items():
            if i in x:
                x[i][0] += r["pts"]
                x[i][1] += r["gf"] - r["gc"]
                x[i][2] += r["gf"]
        desc[max(ids, key=lambda i: orden(i, x[i]))] += 1
    return {i: {**({"clas": round(100 * clas[i] / VECES, 1)} if ahora else {}), **({"desc": round(100 * desc[i] / VECES, 1)} if luego or ahora else {})} for i in ids}
