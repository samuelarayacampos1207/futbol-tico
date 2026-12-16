"""
Descarga los datos reales de la Primera División de Costa Rica desde la API
pública de ESPN y genera js/datos.js, que es lo único que el sitio necesita.

Uso:   py actualizar.py            (o: python3 actualizar.py)
No requiere instalar nada: solo Python 3.9 o más nuevo.
"""

import gzip
import json
import sys
import urllib.request
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from pathlib import Path

import nombres

LIGA = "crc.1"
TEMPORADA = 2026
TORNEO = "Apertura"  # cambia a "Clausura" cuando empiece el siguiente torneo
BASE = f"https://site.api.espn.com/apis/site/v2/sports/soccer/{LIGA}"
HORA_CR = timezone(timedelta(hours=-6))
SALIDA = Path(__file__).parent / "js" / "datos.js"

# Colores propios para cada club (ESPN no los trae). Clave: id del equipo en ESPN.
COLORES = {
    "858": ("#4b1f7a", "#ffffff"),     # Saprissa
    "2057": ("#c8102e", "#111111"),    # Alajuelense
    "862": ("#f5c400", "#c8102e"),     # Herediano
    "7239": ("#0a2f6b", "#ffffff"),    # Cartaginés
    "7234": ("#176fa3", "#ffffff"),    # Pérez Zeledón
    "859": ("#1e64c8", "#ffffff"),     # San Carlos
    "7237": ("#ef7d00", "#0d2a5c"),    # Puntarenas
    "20705": ("#0b1f3a", "#ff7a00"),   # Sporting San José
    "131790": ("#17150f", "#c9a56a"),  # Inter de San Carlos
    "132447": ("#0b4f97", "#f2d21b"),  # Escorpiones Belén
}
NOMBRE_CORTO = {"131790": "Inter SC", "859": "San Carlos", "20705": "Sporting", "132447": "Escorpiones"}
SIGLA = {"132447": "ESC"}
POSICION = {"G": "POR", "D": "DEF", "M": "MED", "F": "DEL"}


def bajar(url):
    pedido = urllib.request.Request(url, headers={"User-Agent": "futbol-tico/1.0", "Accept-Encoding": "gzip"})
    for intento in range(3):
        try:
            with urllib.request.urlopen(pedido, timeout=30) as r:
                cuerpo = r.read()
                if cuerpo[:2] == b"\x1f\x8b":
                    cuerpo = gzip.decompress(cuerpo)
                return json.loads(cuerpo.decode("utf-8"))
        except Exception as e:  # noqa: BLE001
            if intento == 2:
                raise RuntimeError(f"No se pudo descargar {url}: {e}") from e


def numero(valor):
    """ESPN a veces da el marcador como texto y a veces como objeto."""
    if valor is None:
        return None
    if isinstance(valor, dict):
        valor = valor.get("value")
    try:
        return int(float(valor))
    except (TypeError, ValueError):
        return None


def fase_de(nombre_tipo):
    n = (nombre_tipo or "").lower()
    if TORNEO.lower() not in n:
        return None
    if "final" in n and "semi" not in n:
        return "final"
    if "semi" in n:
        return "semifinal"
    if "cuarto" in n or "quarter" in n:
        return "cuartos"
    return "regular"


# Por qué no se juega a su hora, según ESPN. js/vivo.js usa la misma lista.
MOTIVOS = {"POSTPONED": "aplazado", "CANCELED": "cancelado", "SUSPENDED": "suspendido", "ABANDONED": "suspendido", "DELAYED": "retrasado", "DELAY": "retrasado"}


def motivo_de(status):
    nombre = status.get("type", {}).get("name", "")
    return next((v for k, v in MOTIVOS.items() if k in nombre), None)


def estado_de(status):
    tipo, motivo = status.get("type", {}), motivo_de(status)
    if motivo and motivo != "retrasado":
        return "suspendido"
    if tipo.get("completed"):
        return "finalizado"
    return "en_vivo" if tipo.get("state") == "in" else "programado"


def minuto(clock):
    texto = (clock or {}).get("displayValue", "")
    partes = [p for p in texto.replace("'", "").split("+") if p.strip().isdigit()]
    base = int(partes[0]) if partes else 0
    extra = int(partes[1]) if len(partes) > 1 else 0
    return texto or f"{base}'", base + extra / 100


def main():
    print("Descargando equipos...")
    equipos_raw = [t["team"] for t in bajar(f"{BASE}/teams")["sports"][0]["leagues"][0]["teams"]]
    ids_equipos = [t["id"] for t in equipos_raw]

    print("Descargando calendarios...")
    eventos = {}
    def calendario(tid):
        jugados = bajar(f"{BASE}/teams/{tid}/schedule?season={TEMPORADA}").get("events", [])
        futuros = bajar(f"{BASE}/teams/{tid}/schedule?season={TEMPORADA}&fixture=true").get("events", [])
        return jugados + futuros
    with ThreadPoolExecutor(8) as ex:
        for lista in ex.map(calendario, ids_equipos):
            for e in lista:
                eventos[e["id"]] = e
    # La gran final a veces solo aparece en el marcador del día.
    for e in bajar(f"{BASE}/scoreboard").get("events", []):
        eventos.setdefault(e["id"], {**e, "seasonType": {"name": e.get("season", {}).get("slug", "").replace("-", " ")}})

    partidos = []
    for e in eventos.values():
        fase = fase_de(e.get("seasonType", {}).get("name"))
        if not fase:
            continue
        c = e["competitions"][0]
        local = next(x for x in c["competitors"] if x["homeAway"] == "home")
        visita = next(x for x in c["competitors"] if x["homeAway"] == "away")
        fecha = datetime.fromisoformat(e["date"].replace("Z", "+00:00")).astimezone(HORA_CR)
        estado = estado_de(c.get("status", {}))
        p = {
            "id": e["id"], "fase": fase, "jornada": None,
            "fecha": fecha.strftime("%Y-%m-%d"), "hora": fecha.strftime("%H:%M"),
            "local": local["team"]["id"], "visita": visita["team"]["id"],
            "estadio": (c.get("venue") or {}).get("fullName", ""),
            "estado": estado,
            "golesLocal": numero(local.get("score")) if estado in ("finalizado", "en_vivo") else None,
            "golesVisita": numero(visita.get("score")) if estado in ("finalizado", "en_vivo") else None,
            "alineaciones": None, "eventos": [],
        }
        if motivo_de(c.get("status", {})):
            p["motivo"] = motivo_de(c["status"])
        if c.get("timeValid") is False and estado == "programado":
            p["sinHora"] = True
        pl, pv = (local.get("score") or {}), (visita.get("score") or {})
        if isinstance(pl, dict) and pl.get("shootoutScore") is not None:
            p["penalesLocal"], p["penalesVisita"] = numero(pl["shootoutScore"]), numero(pv.get("shootoutScore"))
        partidos.append(p)

    # Jornadas: el n-ésimo partido de fase regular de cada equipo.
    por_equipo = defaultdict(list)
    for p in sorted((p for p in partidos if p["fase"] == "regular"), key=lambda p: (p["fecha"], p["hora"])):
        por_equipo[p["local"]].append(p)
        por_equipo[p["visita"]].append(p)
    for lista in por_equipo.values():
        for i, p in enumerate(lista, 1):
            p["jornada"] = max(p["jornada"] or 0, i)

    jugadores = {}
    def registrar(atleta, equipo, extra=None):
        jid = atleta["id"]
        if jid not in jugadores:
            pos = (atleta.get("position") or {}).get("abbreviation")
            jugadores[jid] = {"nombre": atleta.get("displayName", "?"), "equipo": equipo,
                              "posicion": POSICION.get(pos, "MED"), "dorsal": None, "edad": None, "pais": None}
        if extra:
            jugadores[jid].update({k: v for k, v in extra.items() if v is not None})
        return jid

    print("Descargando plantillas...")
    with ThreadPoolExecutor(8) as ex:
        planteles = list(ex.map(lambda tid: (tid, bajar(f"{BASE}/teams/{tid}/roster").get("athletes", [])), ids_equipos))
    for tid, atletas in planteles:
        for a in atletas:
            registrar(a, tid, {"equipo": tid, "dorsal": a.get("jersey"), "edad": a.get("age"), "pais": a.get("citizenship"),
                               "posicion": POSICION.get((a.get("position") or {}).get("abbreviation"), "MED")})

    jugados = [p for p in partidos if p["estado"] in ("finalizado", "en_vivo")]
    print(f"Descargando alineaciones y eventos de {len(jugados)} partidos...")
    with ThreadPoolExecutor(8) as ex:
        resumenes = dict(zip([p["id"] for p in jugados], ex.map(lambda p: bajar(f"{BASE}/summary?event={p['id']}"), jugados)))

    tipos_ignorados = Counter()
    for p in jugados:
        s = resumenes[p["id"]]
        lado_de_equipo = {p["local"]: "local", p["visita"]: "visita"}
        lado_de_jugador, entro = {}, set()
        al = {}
        for r in s.get("rosters", []):
            tid = r["team"]["id"]
            lado = lado_de_equipo.get(tid)
            if not lado or not r.get("roster"):
                continue
            tit, sup = [], []
            for x in r["roster"]:
                jid = registrar(x["athlete"], tid)
                lado_de_jugador[jid] = lado
                (tit if x.get("starter") else sup).append(jid)
                if x.get("subbedIn"):
                    entro.add(jid)
            orden = {"POR": 0, "DEF": 1, "MED": 2, "DEL": 3}
            tit.sort(key=lambda j: orden[jugadores[j]["posicion"]])
            al[lado] = {"titulares": tit, "suplentes": sup}
        # ESPN a veces publica alineaciones incompletas: se guardan igual, marcadas.
        if len(al) == 2 and any(v["titulares"] for v in al.values()):
            for v in al.values():
                v["completa"] = len(v["titulares"]) == 11
                if v["completa"]:
                    cuenta = Counter(jugadores[j]["posicion"] for j in v["titulares"])
                    v["formacion"] = f"{cuenta['DEF']}-{cuenta['MED']}-{cuenta['DEL']}"
            p["alineaciones"] = al

        arbitro = next((o.get("displayName") for o in (s.get("gameInfo") or {}).get("officials") or [] if (o.get("position") or {}).get("name") == "Referee"), None)
        if arbitro:
            p["arbitro"] = arbitro

        for k in s.get("keyEvents", []):
            if k.get("shootout"):
                continue
            tipo = (k.get("type") or {}).get("type", "")
            ids = [x["athlete"]["id"] for x in k.get("participants", []) if x.get("athlete")]
            if not ids:
                continue
            texto_min, orden_min = minuto(k.get("clock"))
            lado_evento = lado_de_equipo.get((k.get("team") or {}).get("id"))
            ev = {"min": texto_min, "orden": orden_min, "jugador": ids[0], "equipo": lado_evento}
            if "own-goal" in tipo:
                ev["tipo"], ev["autogol"] = "gol", True
                # El gol cuenta para el rival de quien lo hizo. Sin alineación, vale el equipo
                # del evento, que en ESPN ya es el beneficiado.
                if ids[0] in lado_de_jugador:
                    ev["equipo"] = "visita" if lado_de_jugador[ids[0]] == "local" else "local"
            elif "goal" in tipo or tipo == "penalty---scored":
                ev["tipo"] = "gol"
                if "penalty" in tipo:
                    ev["penal"] = True
            elif tipo == "yellow-card":
                ev["tipo"] = "amarilla"
            elif tipo in ("red-card", "yellow-red-card"):
                ev["tipo"] = "roja"
            elif tipo == "substitution" and len(ids) >= 2:
                entra, sale = (ids[0], ids[1]) if ids[0] in entro or ids[1] not in entro else (ids[1], ids[0])
                ev.update(tipo="cambio", jugador=entra, sale=sale)
            else:
                tipos_ignorados[tipo] += 1
                continue
            if not ev["equipo"]:
                continue
            for jid, nombre in [(x["athlete"]["id"], x["athlete"].get("displayName")) for x in k.get("participants", []) if x.get("athlete")]:
                if jid not in jugadores:
                    jugadores[jid] = {"nombre": nombre or "?", "equipo": p[ev["equipo"]], "posicion": "MED", "dorsal": None, "edad": None, "pais": None}
            p["eventos"].append(ev)
        p["eventos"].sort(key=lambda e: e["orden"])

    print("Descargando tabla de posiciones...")
    tabla, anterior = [], []  # anterior: la del Apertura, para la tabla acumulada cuando ya se juega el Clausura
    for grupo in bajar(f"https://site.api.espn.com/apis/v2/sports/soccer/{LIGA}/standings").get("children", []):
        nombre = grupo.get("name", "").lower()
        destino = tabla if TORNEO.lower() in nombre else anterior if "apertura" in nombre else None
        if destino is None:
            continue
        for en in grupo["standings"]["entries"]:
            d = {s["name"]: s.get("value") for s in en["stats"]}
            destino.append({"equipo": en["team"]["id"], "pos": int(d.get("rank") or 0), "pj": int(d["gamesPlayed"]),
                          "pg": int(d["wins"]), "pe": int(d["ties"]), "pp": int(d["losses"]),
                          "gf": int(d["pointsFor"]), "gc": int(d["pointsAgainst"]), "pts": int(d["points"])})
    tabla.sort(key=lambda r: r["pos"])
    if TORNEO == "Clausura" and not anterior:  # sin ella el descenso saldría mal: se conserva la que ya estaba
        texto = SALIDA.read_text(encoding="utf-8")
        viejos = json.loads(texto[texto.index("{"):texto.rindex("}") + 1])
        anterior = viejos.get("anterior") or (viejos["tabla"] if "Apertura" in viejos["torneo"]["nombre"] else [])

    estadios = defaultdict(Counter)
    for p in partidos:
        if p["fase"] == "regular" and p["estadio"]:
            estadios[p["local"]][p["estadio"]] += 1
    equipos = [{
        "id": t["id"], "nombre": t["displayName"], "corto": NOMBRE_CORTO.get(t["id"]) or t.get("shortDisplayName") or t["displayName"],
        "sigla": SIGLA.get(t["id"]) or t.get("abbreviation", t["displayName"][:3].upper()),
        "estadio": estadios[t["id"]].most_common(1)[0][0] if estadios[t["id"]] else "",
        "color": COLORES.get(t["id"], ("#333333", "#ffffff"))[0], "color2": COLORES.get(t["id"], ("#333333", "#ffffff"))[1],
    } for t in equipos_raw]

    nombres.corregir(jugadores)  # tildes y nombre deportivo: clubes/jugadores.json

    fases = {p["fase"] for p in partidos}
    pendientes = [p for p in partidos if p["estado"] != "finalizado"]
    if "final" in fases:
        fase_actual = "Gran final" if any(p["fase"] == "final" for p in pendientes) else "Torneo terminado"
    elif "semifinal" in fases:
        fase_actual = "Semifinales"
    else:
        fase_actual = "Fase regular"

    datos = {
        "actualizado": datetime.now(HORA_CR).strftime("%Y-%m-%d %H:%M"),
        "fuente": "ESPN",
        "torneo": {"nombre": f"Torneo de {TORNEO} {TEMPORADA + (TORNEO == 'Clausura')}", "liga": "Primera División de Costa Rica",
                   "jornadas": max([p["jornada"] or 0 for p in partidos] or [0]), "clasifican": 4, "fase": fase_actual},
        "equipos": equipos, "tabla": tabla, **({"anterior": anterior} if anterior else {}), "jugadores": jugadores,
        "partidos": sorted(partidos, key=lambda p: (p["fecha"], p["hora"])),
    }
    SALIDA.write_text("/* Generado por actualizar.py — no editar a mano. */\nconst DATOS = "
                      + json.dumps(datos, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(f"Listo: {len(partidos)} partidos, {len(jugadores)} jugadores -> {SALIDA}")
    if tipos_ignorados:
        print("Eventos ignorados:", dict(tipos_ignorados))


if __name__ == "__main__":
    sys.exit(main())
