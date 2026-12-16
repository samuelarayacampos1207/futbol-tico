"""Descarga de Highlightly las estadísticas de cada partido terminado:
  - por equipo (posesión, tiros, esquinas...) -> js/estadisticas-partidos.js
  - por jugador (asistencias, paradas, pases clave...) -> js/jugadores-partidos.json, partido por partido,
    y la suma del torneo -> js/estadisticas-jugadores.js, que es lo que lee el sitio

Necesita una clave gratuita de https://highlightly.net (plan Basic: 100 consultas al día).
En GitHub la toma del secreto HIGHLIGHTLY_API_KEY. En la computadora:

    py -X utf8 estadisticas_partidos.py --copiada

toma la clave de lo último que copiaste, sin mostrarla ni guardarla.
Cada partido se consulta al terminar y otra vez unas horas después, por si la fuente corrigió algo.
"""
import getpass
import json
import os
import pathlib
import re
import subprocess
import sys
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone

import nombres

AQUI = pathlib.Path(__file__).parent
DATOS, SALIDA = AQUI / "js" / "datos.js", AQUI / "js" / "estadisticas-partidos.js"
JUG_PARTIDOS, JUG_SUMA = AQUI / "js" / "jugadores-partidos.json", AQUI / "js" / "estadisticas-jugadores.js"
BASE = "https://soccer.highlightly.net"
LIGA = 138646  # Primera División de Costa Rica
TOPE = 85      # consultas por ejecución; el plan gratis da 100 al día
RESERVA = 5    # deja siempre algunas sin usar
INTENTOS = 4   # veces que se busca un partido sin estadísticas antes de darlo por perdido, una por día
RECIENTE = timedelta(days=10)  # los más viejos se buscan una sola vez: la fuente ya no los va a completar
CR = timezone(timedelta(hours=-6))
FORMA = re.compile(r"[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}")
CAMPOS = {  # nombre en la fuente -> nombre corto en el archivo
    "Possession": "pos", "Shots on target": "arco", "Shots off target": "fuera", "Blocked shots": "bloq", "Corners": "esq",
    "Attacks": "ata", "Offsides": "fj", "Free Kicks": "tl", "Fouls": "fal", "Yellow cards": "am", "Red cards": "ro",
    "Throw-Ins": "sb", "Goal Kicks": "sm", "Goalkeeper saves": "ataj",
}
CAMPOS_JUG = {  # lo mismo, por jugador
    "goalsScored": "go", "assists": "as", "goalsSaved": "pa", "goalsConceded": "gr", "shotsTotal": "ti", "shotsOnTarget": "ta",
    "passesKey": "pc", "passesSuccessful": "pb", "passesTotal": "pt", "dribblesSuccessful": "re", "tacklesTotal": "en",
    "interceptionsTotal": "in", "duelsWon": "dg", "duelsTotal": "dt", "fouledOthers": "fc", "fouledByOthers": "fr",
}
CLUBES = [  # parte del nombre -> número de ESPN. "inter" va antes que "san carlos"
    ("inter", "131790"), ("saprissa", "858"), ("alajuel", "2057"), ("cartagin", "7239"), ("heredia", "862"), ("san carlos", "859"),
    ("puntarenas", "7237"), ("zeledon", "7234"), ("sporting", "20705"), ("belen", "132447"), ("escorpion", "132447"),
]


class SinCupo(Exception):
    pass


def llano(texto):
    return "".join(c for c in unicodedata.normalize("NFD", texto.lower()) if not unicodedata.combining(c))


def club(nombre):
    n = llano(nombre)
    return next((i for parte, i in CLUBES if parte in n), None)


class Fuente:
    def __init__(self, clave):
        self.clave, self.usadas, self.quedan = clave, 0, 100

    def pedir(self, ruta, **q):
        if self.usadas >= TOPE or self.quedan <= RESERVA:
            raise SinCupo
        self.usadas += 1
        url = BASE + ruta + ("?" + urllib.parse.urlencode(q) if q else "")
        with urllib.request.urlopen(urllib.request.Request(url, headers={"x-rapidapi-key": self.clave, "User-Agent": "futbol-tico"}), timeout=30) as f:
            try:
                self.quedan = int(f.headers.get("x-ratelimit-requests-remaining") or self.quedan)
            except ValueError:
                pass
            return json.load(f)


def leer_js(ruta, nombre):
    if not ruta.exists():
        return {}
    texto = ruta.read_text(encoding="utf-8")
    return json.JSONDecoder().raw_decode(texto[re.search(rf"const {nombre}\s*=\s*", texto).end():])[0]


def guardar(datos):
    filas = ",\n".join(f'"{k}":{json.dumps(v, separators=(",", ":"))}' for k, v in sorted(datos.items()))
    SALIDA.write_text("/* Generado por estadisticas_partidos.py con datos de Highlightly: no hay que editarlo a mano */\n"
                      f"const ESTADISTICAS = {{\n{filas}\n}};\n", encoding="utf-8", newline="\n")


def limpiar(r):
    """Si no hay ni un ataque ni un tiro al arco, la fuente no llevó esa cuenta: se quitan esos datos."""
    if not any(r[q].get(k) for q in "lv" for k in ("ata", "arco")):
        for q in "lv":
            for k in ("ata", "arco", "fuera", "bloq", "fj"):
                r[q].pop(k, None)
    return r


def resumir(respuesta):
    """Pasa la respuesta de la fuente a {"l": {...}, "v": {...}}. None si viene vacía o incompleta."""
    equipos = respuesta if isinstance(respuesta, list) else respuesta.get("data", [])
    if len(equipos) != 2:
        return None
    r = {}
    for lado, e in zip("lv", equipos):
        s = {CAMPOS[x["displayName"]]: x["value"] for x in e.get("statistics", []) if x.get("displayName") in CAMPOS and x.get("value") is not None}
        if "pos" in s:
            s["pos"] = round(s["pos"] * 100)
        r[lado] = {k: int(v) for k, v in s.items()}
    return limpiar(r) if r["l"] and r["v"] and any(r["l"].values()) else None


def inicio(p):
    return datetime.fromisoformat(f"{p['fecha']}T{p['hora']}:00").replace(tzinfo=CR)


def calendario(fuente, partidos):
    """Los partidos de la temporada en la fuente: (local, visita) -> [(fecha, partido)]."""
    primero = min(p["fecha"] for p in partidos)
    temporada = int(primero[:4]) - (int(primero[5:7]) < 7)  # va de julio a mayo
    todos, desde = [], 0
    while True:
        r = fuente.pedir("/matches", leagueId=LIGA, season=temporada, limit=100, offset=desde)
        todos += r["data"]
        desde += 100
        if not r["data"] or desde >= r["pagination"]["totalCount"]:
            break
    indice, raros = {}, set()
    for m in todos:
        nombres = m["homeTeam"]["name"], m["awayTeam"]["name"]
        ids = tuple(map(club, nombres))
        raros |= {n for n, i in zip(nombres, ids) if not i}
        indice.setdefault(ids, []).append((datetime.fromisoformat(m["date"].replace("Z", "+00:00")), m))
    if raros:
        print("Equipos sin reconocer (agrégalos en CLUBES si son del torneo):", ", ".join(sorted(raros)))
    return indice


def otra_vez(d, p, ahora):
    """Si vale la pena volver a buscar un partido que vino vacío."""
    return d["x"] < INTENTOS and d.get("d") != f"{ahora:%Y-%m-%d}" and ahora - inicio(p) < RECIENTE


def vacio(d, ahora):
    return {"x": (d or {}).get("x", 0) + 1, "d": f"{ahora:%Y-%m-%d}"}


def del_partido(indice, p):
    """El mismo partido en la fuente, o None. Tienen que coincidir los equipos, la fecha y el marcador."""
    cerca = [(abs(f - inicio(p)), m) for f, m in indice.get((p["local"], p["visita"]), []) if abs(f - inicio(p)) < timedelta(days=2)]
    if not cerca:
        return print("Sin pareja en la fuente:", p["fecha"], p["local"], p["visita"])
    m = min(cerca, key=lambda c: c[0])[1]
    marcador = re.findall(r"\d+", (m["state"].get("score") or {}).get("current") or "")
    if marcador[:2] != [str(p["golesLocal"]), str(p["golesVisita"])]:
        return print("Marcador distinto, no se usa:", p["fecha"], p["local"], p["visita"], marcador)
    return m


# ---------- por jugador ----------
def buscar_jugador(x, candidatos, dorsales):
    """El número de ESPN de un jugador de la fuente, o None si no hay uno claro."""
    for nombre in filter(None, (x.get("fullName"), x.get("name"))):
        partes = [t for t in re.split(r"[^a-z]+", llano(nombre)) if t]
        if not partes:
            continue
        iguales = [i for i, n in candidatos.items() if n == set(partes)]
        # "Keyshwen Arboine" y "Keyshwen Kermey Arboine Peterkin"
        if not iguales:
            iguales = [i for i, n in candidatos.items() if min(len(n), len(partes)) > 1 and (n <= set(partes) or set(partes) <= n)]
        # "K. Arboine": la inicial y el apellido; el dorsal desempata
        if not iguales and len(partes[0]) == 1 and len(partes) > 1:
            iguales = [i for i, n in candidatos.items() if set(partes[1:]) <= n and any(t[0] == partes[0] for t in n - set(partes[1:]))]
        if len(iguales) > 1 and x.get("shirtNumber") is not None:
            iguales = [i for i in iguales if dorsales.get(i) == str(x["shirtNumber"])]
        if len(iguales) == 1:
            return iguales[0]
    return None


def resumir_jugadores(respuesta, p, plantilla):
    """Pasa la respuesta a {"número de ESPN": {...}}. Quien no aparece en ESPN queda con su nombre."""
    r, completos = {}, nombres.completos(plantilla)
    for e in respuesta if isinstance(respuesta, list) else respuesta.get("data", []):
        equipo = club(e["team"]["name"])
        if equipo not in (p["local"], p["visita"]):
            continue
        lado = "local" if equipo == p["local"] else "visita"
        al = (p.get("alineaciones") or {}).get(lado) or {}
        ids = set(al.get("titulares", []) + al.get("suplentes", [])) | {i for i, j in plantilla.items() if j["equipo"] == equipo}
        candidatos = {i: {t for t in re.split(r"[^a-z]+", llano(completos[i])) if t} for i in ids if i in plantilla}
        dorsales = {i: str(plantilla[i].get("dorsal")) for i in candidatos}
        for x in e.get("players", []):
            s = (x.get("statistics") or [{}])[0]
            d = {corto: int(s[largo]) for largo, corto in CAMPOS_JUG.items() if s.get(largo)}
            if x.get("minutesPlayed"):
                d["mi"] = int(x["minutesPlayed"])
            if not d:
                continue
            try:
                d["no"] = float(x.get("matchRating") or 0) or None
            except ValueError:
                d["no"] = None
            i = buscar_jugador(x, candidatos, dorsales)
            r[i or f"{equipo}:{x['name']}"] = {"e": equipo} | {k: v for k, v in d.items() if v is not None}
    # Sin un solo tiro, pase o parada, la fuente solo tiene la lista de quienes jugaron
    return r if any(k in d for d in r.values() for k in ("ti", "pt", "pa", "as")) else None


def sumar_jugadores(guardados, plantilla):
    """La suma del torneo. "con" dice en cuántos partidos trae la fuente cada dato."""
    total, con, por_equipo, partidos = {}, {}, {}, 0
    for d in guardados.values():
        if "j" not in d:
            continue
        partidos += 1
        for e in {x["e"] for x in d["j"].values()}:
            por_equipo[e] = por_equipo.get(e, 0) + 1
        for k in {k for x in d["j"].values() for k in x if k != "e"}:
            con[k] = con.get(k, 0) + 1
        for i, x in d["j"].items():
            t = total.setdefault(i, {"id": i, "e": x["e"], "pj": 0, "np": 0} | ({} if i in plantilla else {"id": "", "nombre": i.split(":", 1)[-1]}))
            t["pj"] += 1
            t["np"] += "no" in x
            for k, v in x.items():
                if k != "e":
                    t[k] = round(t.get(k, 0) + v, 2)
    JUG_SUMA.write_text("/* Generado por estadisticas_partidos.py con datos de Highlightly: no hay que editarlo a mano */\nconst ESTADISTICAS_JUG = "
                        + json.dumps({"partidos": partidos, "equipos": por_equipo, "con": con, "jugadores": list(total.values())}, ensure_ascii=False, separators=(",", ":"))
                        .replace('{"id"', '\n{"id"') + ";\n", encoding="utf-8", newline="\n")
    return partidos, con


def actualizar_jugadores(fuente, indice, partidos, plantilla, ahora):
    guardados = json.loads(JUG_PARTIDOS.read_text(encoding="utf-8")) if JUG_PARTIDOS.exists() else {}
    revisado = guardados.pop("sin_cobertura", None)
    guardados = {k: v for k, v in guardados.items() if k in {p["id"] for p in partidos}}
    # Si la fuente no lleva esta liga por jugador, se vuelve a probar una vez por semana
    esperar = revisado and ahora - datetime.fromisoformat(revisado) < timedelta(days=7)
    # Unas horas después del partido, para bajar la versión ya corregida
    faltan = [] if esperar else sorted((p for p in partidos if p["estado"] == "finalizado" and ahora - inicio(p) > timedelta(hours=5)
                     and (p["id"] not in guardados or "x" in guardados[p["id"]] and otra_vez(guardados[p["id"]], p, ahora))), key=inicio, reverse=True)
    nuevos = vacios = 0
    try:
        for p in faltan:
            indice = indice or calendario(fuente, partidos)
            m = del_partido(indice, p)
            if not m:
                continue
            try:
                r = resumir_jugadores(fuente.pedir(f"/box-score/{m['id']}"), p, plantilla)
            except urllib.error.HTTPError as e:
                if e.code != 404:
                    raise
                r = None
            if r:
                guardados[p["id"]], nuevos = {"j": r}, nuevos + 1
                suma = {lado: sum(x.get("go", 0) for x in r.values() if x["e"] == p[lado]) for lado in ("local", "visita")}
                if suma["local"] > p["golesLocal"] or suma["visita"] > p["golesVisita"]:
                    print("Ojo, más goles por jugador que en el marcador:", p["fecha"], p["id"], suma)
            else:
                guardados[p["id"]], vacios = vacio(guardados.get(p["id"]), ahora), vacios + 1
                if vacios >= 10 and not any("j" in d for d in guardados.values()):
                    guardados = {"sin_cobertura": ahora.isoformat(timespec="seconds")}
                    print("La fuente no tiene datos por jugador de esta liga. Se prueba de nuevo en una semana.")
                    break
        else:
            if esperar:
                guardados["sin_cobertura"] = revisado
    except SinCupo:
        print("Jugadores: se acabaron las consultas de hoy, el resto se descarga en la próxima pasada.")
    finally:
        JUG_PARTIDOS.write_text("{\n" + ",\n".join(f"{json.dumps(k)}:{json.dumps(v, ensure_ascii=False, separators=(',', ':'))}" for k, v in sorted(guardados.items())) + "\n}\n", encoding="utf-8", newline="\n")
        total, con = sumar_jugadores({k: v for k, v in guardados.items() if isinstance(v, dict)}, plantilla)
    sueltos = {i for v in guardados.values() if isinstance(v, dict) for i in v.get("j", {}) if ":" in i}
    print(f"Jugadores: {nuevos} partidos descargados, {vacios} sin datos. En total hay {total}. Partidos con cada dato: {con}."
          + (f" Sin pareja en ESPN: {len(sueltos)} ({', '.join(sorted(sueltos)[:12])})." if sueltos else ""))


def actualizar(fuente):
    todo = leer_js(DATOS, "DATOS")
    partidos, ahora = todo["partidos"], datetime.now(CR)
    indice = actualizar_equipos(fuente, partidos, ahora)
    actualizar_jugadores(fuente, indice, partidos, todo["jugadores"], ahora)
    print(f"Consultas usadas: {fuente.usadas}; quedan hoy: {fuente.quedan}.")


def actualizar_equipos(fuente, partidos, ahora):
    datos = leer_js(SALIDA, "ESTADISTICAS")
    datos = {k: v for k, v in datos.items() if k in {p["id"] for p in partidos}}

    def falta(p):
        d = datos.get(p["id"])
        if p["estado"] != "finalizado":
            return False
        if not d:
            return True
        if "x" in d:
            return otra_vez(d, p, ahora)
        return "ok" not in d and ahora - inicio(p) > timedelta(hours=12)

    pendientes = sorted(filter(falta, partidos), key=inicio, reverse=True)
    if not pendientes:
        return print("Estadísticas al día: no hay partidos pendientes.")
    nuevos, sin, indice = 0, 0, None
    try:
        indice = calendario(fuente, partidos)
        for p in pendientes:
            m = del_partido(indice, p)
            if not m:
                continue
            motivo = "la respuesta vino vacía o con un solo equipo"
            try:
                r = resumir(fuente.pedir(f"/statistics/{m['id']}"))
            except urllib.error.HTTPError as e:
                if e.code != 404:
                    raise
                r, motivo = None, "la fuente no las tiene"
            if r:
                datos[p["id"]] = r | ({"ok": 1} if ahora - inicio(p) > timedelta(hours=12) else {})
                nuevos += 1
            elif "l" in datos.get(p["id"], {}):
                datos[p["id"]]["ok"] = 1  # la segunda revisión vino vacía: se queda la primera
            else:
                datos[p["id"]] = vacio(datos.get(p["id"]), ahora)
                sin += 1
                print("Sin estadísticas:", p["fecha"], m["homeTeam"]["name"], "-", m["awayTeam"]["name"], f"({motivo})")
    except SinCupo:
        print("Se acabaron las consultas de hoy: lo que falta se descarga en la próxima pasada.")
    finally:
        guardar(datos)
    completos = sum("l" in d for d in datos.values())
    print(f"{nuevos} partidos descargados, {sin} sin estadísticas. En total hay {completos} de {sum(p['estado'] == 'finalizado' for p in partidos)}.")
    return indice


def copiada():
    r = subprocess.run(["powershell", "-NoProfile", "-Command", "Get-Clipboard -Raw"], capture_output=True, text=True)
    return r.stdout or ""


def main():
    if "--copiada" not in sys.argv:
        clave = os.environ.get("HIGHLIGHTLY_API_KEY", "").strip()
        if not clave:
            return print("Falta el secreto HIGHLIGHTLY_API_KEY: no se actualizan las estadísticas.")
        try:
            return actualizar(Fuente(clave))
        except urllib.error.HTTPError as e:
            return print(f"::warning::Highlightly respondió con error {e.code}; se conservan las estadísticas anteriores.")
        except (urllib.error.URLError, TimeoutError) as e:
            return print("::warning::Sin conexión con Highlightly:", getattr(e, "reason", e))
    print("Copia tu clave en la página de Highlightly y vuelve aquí. No hay que pegar nada.\n")
    while True:
        escrito = getpass.getpass("Presiona solamente Enter cuando la hayas copiado: ")
        hay = FORMA.search(escrito) or FORMA.search(copiada())
        if not hay:
            print("No encontré una clave en lo último que copiaste. Cópiala de nuevo.\n")
            continue
        print("Clave encontrada. Descargando, tarda cerca de un minuto...\n")
        try:
            actualizar(Fuente(hay.group(0)))
            return print("\nListo. Ya puedes volver a la conversación.")
        except urllib.error.HTTPError as e:
            print(f"Highlightly respondió con error {e.code}." + (" No aceptó la clave: copia la más reciente." if e.code in (401, 403) else "") + "\n")
        except (urllib.error.URLError, TimeoutError) as e:
            print("No hubo conexión:", getattr(e, "reason", e), "\n")


if __name__ == "__main__":
    main()
