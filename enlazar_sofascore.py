"""Relaciona cada partido del sitio (número de ESPN) con su página en Sofascore.

Se usa a mano, una vez por torneo, cuando Sofascore ya publicó el calendario:

    py -X utf8 enlazar_sofascore.py lista.txt

lista.txt lleva un partido por línea: número, dirección, fecha, local y visita, separados por "|":

    17669118|deportivo-saprissa-ld-alajuelense/xGcszGc|12/12/26|Saprissa|Alajuelense

Los datos se copian de la dirección de cada partido en sofascore.com. Los enlaces que
ya existen se conservan. No descarga nada de Sofascore.
"""
import json
import pathlib
import re
import sys
from datetime import date

AQUI = pathlib.Path(__file__).parent
SALIDA = AQUI / "js" / "sofascore-enlaces.js"
CLUBES = {  # nombre en Sofascore -> número de ESPN
    "San Carlos": "859", "Alajuelense": "2057", "Cartaginés": "7239", "Escorpiones": "132447",
    "Herediano": "862", "Inter SC": "131790", "Puntarenas FC": "7237", "Pérez Zeledón": "7234",
    "Saprissa": "858", "Sporting FC": "20705",
}


def leer_js(ruta, nombre):
    if not ruta.exists():
        return {}
    texto = ruta.read_text(encoding="utf-8")
    inicio = re.search(rf"const {nombre}\s*=\s*", texto).end()
    return json.JSONDecoder().raw_decode(texto[inicio:])[0]


def main(lista):
    partidos = leer_js(AQUI / "js" / "datos.js", "DATOS")["partidos"]
    enlaces = leer_js(SALIDA, "SOFASCORE")
    for linea in pathlib.Path(lista).read_text(encoding="utf-8").splitlines():
        if not linea.strip():
            continue
        numero, direccion, dia, local, visita = (x.strip() for x in linea.split("|"))
        d, m, a = map(int, dia.split("/"))
        dia = date(2000 + a, m, d)
        if local not in CLUBES or visita not in CLUBES:
            print("Club desconocido:", linea)
            continue
        # el mismo cruce puede repetirse en la fase final: gana el de la fecha más cercana
        iguales = [p for p in partidos if p["local"] == CLUBES[local] and p["visita"] == CLUBES[visita]]
        cerca = sorted((abs((date.fromisoformat(p["fecha"]) - dia).days), p["id"]) for p in iguales)
        if not cerca or cerca[0][0] > 3:
            print("Sin pareja en el sitio:", linea)
            continue
        enlaces[cerca[0][1]] = [int(numero), direccion]
    repetidos = len(enlaces) - len({n for n, _ in enlaces.values()})
    faltan = [p for p in partidos if p["id"] not in enlaces]
    for p in faltan:
        print("Partido sin enlace:", p["fecha"], p["local"], p["visita"])
    filas = ",\n".join(f'"{k}":{json.dumps(v, ensure_ascii=False, separators=(",", ":"))}' for k, v in sorted(enlaces.items()))
    SALIDA.write_text("/* Generado por enlazar_sofascore.py: partido en ESPN -> partido en Sofascore */\n"
                      f"const SOFASCORE = {{\n{filas}\n}};\n", encoding="utf-8", newline="\n")
    print(f"{len(enlaces)} enlaces, {len(faltan)} partidos sin enlace, {repetidos} repetidos")


if __name__ == "__main__":
    main(sys.argv[1])
