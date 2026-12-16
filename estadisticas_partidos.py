"""Descarga las estadísticas de cada partido terminado (posesión, tiros, esquinas...) desde Highlightly
y las guarda en js/estadisticas-partidos.js.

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

AQUI = pathlib.Path(__file__).parent
DATOS, SALIDA = AQUI / "js" / "datos.js", AQUI / "js" / "estadisticas-partidos.js"
BASE = "https://soccer.highlightly.net"
LIGA = 138646  # Primera División de Costa Rica
TOPE = 85      # consultas por ejecución; el plan gratis da 100 al día
RESERVA = 5    # deja siempre algunas sin usar
INTENTOS = 4   # veces que se busca un partido sin estadísticas antes de darlo por perdido
CR = timezone(timedelta(hours=-6))
FORMA = re.compile(r"[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}")
CAMPOS = {  # nombre en la fuente -> nombre corto en el archivo
    "Possession": "pos", "Shots on target": "arco", "Shots off target": "fuera", "Blocked shots": "bloq", "Corners": "esq",
    "Attacks": "ata", "Offsides": "fj", "Free Kicks": "tl", "Fouls": "fal", "Yellow cards": "am", "Red cards": "ro",
    "Throw-Ins": "sb", "Goal Kicks": "sm", "Goalkeeper saves": "ataj",
}
CLUBES = [  # parte del nombre -> número de ESPN. "inter" va antes que "san carlos"
    ("inter", "131790"), ("saprissa", "858"), ("alajuel", "2057"), ("cartagin", "7239"), ("heredia", "862"), ("san carlos", "859"),
    ("puntarenas", "7237"), ("zeledon", "7234"), ("sporting", "20705"), ("belen", "132447"), ("escorpion", "132447"),
]


class SinCupo(Exception):
    pass


def club(nombre):
    n = "".join(c for c in unicodedata.normalize("NFD", nombre.lower()) if not unicodedata.combining(c))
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


def actualizar(fuente):
    partidos, datos, ahora = leer_js(DATOS, "DATOS")["partidos"], leer_js(SALIDA, "ESTADISTICAS"), datetime.now(CR)
    datos = {k: v for k, v in datos.items() if k in {p["id"] for p in partidos}}

    def falta(p):
        d = datos.get(p["id"])
        if p["estado"] != "finalizado":
            return False
        if not d:
            return True
        if "x" in d:
            return d["x"] < INTENTOS
        return "ok" not in d and ahora - inicio(p) > timedelta(hours=12)

    pendientes = sorted(filter(falta, partidos), key=inicio, reverse=True)
    if not pendientes:
        return print("Estadísticas al día: no hay partidos pendientes.")
    nuevos = sin = 0
    try:
        indice = calendario(fuente, partidos)
        for p in pendientes:
            cerca = [(abs(f - inicio(p)), m) for f, m in indice.get((p["local"], p["visita"]), []) if abs(f - inicio(p)) < timedelta(days=2)]
            if not cerca:
                print("Sin pareja en la fuente:", p["fecha"], p["local"], p["visita"])
                continue
            m = min(cerca, key=lambda c: c[0])[1]
            marcador = re.findall(r"\d+", (m["state"].get("score") or {}).get("current") or "")
            if marcador[:2] != [str(p["golesLocal"]), str(p["golesVisita"])]:
                print("Marcador distinto, no se usa:", p["fecha"], p["local"], p["visita"], marcador)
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
            elif "l" not in datos.get(p["id"], {}):
                datos[p["id"]] = {"x": datos.get(p["id"], {}).get("x", 0) + 1}
                sin += 1
                print("Sin estadísticas:", p["fecha"], m["homeTeam"]["name"], "-", m["awayTeam"]["name"], f"({motivo})")
    except SinCupo:
        print("Se acabaron las consultas de hoy: lo que falta se descarga en la próxima pasada.")
    finally:
        guardar(datos)
    completos = sum("l" in d for d in datos.values())
    print(f"{nuevos} partidos descargados, {sin} sin estadísticas. En total hay {completos} de {sum(p['estado'] == 'finalizado' for p in partidos)}. "
          f"Consultas usadas: {fuente.usadas}; quedan hoy: {fuente.quedan}.")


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
