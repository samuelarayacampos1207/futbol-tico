"""
Escribe los calendarios en formato .ics: uno de todos los partidos, uno por equipo y uno por cada
partido pendiente. Quien se suscribe recibe los cambios solo: cada partido conserva siempre el mismo
identificador (UID), así que al cambiar de fecha se mueve y no se duplica.

No se ejecuta aparte: lo usa generar_paginas.py. Para saber si un partido cambió de fecha compara con
calendario/liga.ics tal como quedó la vez anterior.
"""

import re
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

CARPETA = Path(__file__).parent / "calendario"
DURA = timedelta(hours=2)
CR = timezone(timedelta(hours=-6))


def texto(s):
    return str(s).replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace("\n", "\\n")


def doblar(linea):
    """El formato pide líneas de 75 bytes como máximo; la continuación empieza con un espacio"""
    partes, actual = [], ""
    for c in linea:
        if len((actual + c).encode()) > (75 if not partes else 74):
            partes.append(actual)
            actual = ""
        actual += c
    return "\r\n ".join(partes + [actual])


def anteriores():
    """{uid: {propiedad: valor}} de la última vez"""
    archivo = CARPETA / "liga.ics"
    if not archivo.exists():
        return {}
    t = re.sub(r"\r?\n[ \t]", "", archivo.read_bytes().decode("utf-8"))
    salen = {}
    for bloque in re.findall(r"BEGIN:VEVENT\r?\n(.*?)END:VEVENT", t, re.S):
        d = dict(re.split(r"[:;]", linea, maxsplit=1) for linea in bloque.split("\n") if re.match(r"[A-Z-]+[:;]", linea))
        d = {k: v.strip() for k, v in d.items()}
        salen[d["UID"]] = d
    return salen


def evento(p, antes, ahora):
    """p: id, fecha, hora (o ""), titulo, detalle, lugar, url y aviso (suspendido, aplazado, cancelado o "")"""
    uid = f"partido-{p['id']}@futboltico.pages.dev"
    viejo = antes.get(uid, {})
    original = viejo.get("X-FECHA-ORIGINAL", p["fecha"])
    marca = {"suspendido": "SUSPENDIDO: ", "aplazado": "SUSPENDIDO: ", "cancelado": "CANCELADO: "}.get(p["aviso"]) or ("REPROGRAMADO: " if original != p["fecha"] and not p["jugado"] else "")
    if p["hora"]:
        inicio = datetime.fromisoformat(f"{p['fecha']}T{p['hora']}:00").replace(tzinfo=CR).astimezone(timezone.utc)
        cuando = [f"DTSTART:{inicio:%Y%m%dT%H%M%SZ}", f"DTEND:{inicio + DURA:%Y%m%dT%H%M%SZ}"]
    else:  # sin hora confirmada: ocupa el día, sin inventar una
        dia = date.fromisoformat(p["fecha"])
        cuando = [f"DTSTART;VALUE=DATE:{dia:%Y%m%d}", f"DTEND;VALUE=DATE:{dia + timedelta(days=1):%Y%m%d}"]
    lineas = cuando + [f"SUMMARY:{texto(marca + p['titulo'])}", *([f"LOCATION:{texto(p['lugar'])}"] if p["lugar"] else []), f"DESCRIPTION:{texto(p['detalle'])}", f"URL:{p['url']}",
                       f"STATUS:{'CANCELLED' if p['aviso'] == 'cancelado' else 'TENTATIVE' if p['aviso'] else 'CONFIRMED'}", "TRANSP:TRANSPARENT", f"X-FECHA-ORIGINAL:{original}"]
    iguales = viejo and all(viejo.get(re.split(r"[:;]", x, maxsplit=1)[0]) == re.split(r"[:;]", x, maxsplit=1)[1].strip() for x in lineas)
    sello = viejo["DTSTAMP"] if iguales else f"{ahora:%Y%m%dT%H%M%SZ}"
    numero = int(viejo.get("SEQUENCE", 0)) + (0 if iguales or not viejo else 1)
    return "\r\n".join(map(doblar, ["BEGIN:VEVENT", f"UID:{uid}", f"DTSTAMP:{sello}", f"SEQUENCE:{numero}", *lineas, "END:VEVENT"]))


def archivo(nombre, eventos):
    cabeza = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Futbol Tico//Calendario//ES", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
              f"NAME:{texto(nombre)}", f"X-WR-CALNAME:{texto(nombre)}", "X-WR-TIMEZONE:America/Costa_Rica", "REFRESH-INTERVAL;VALUE=DURATION:PT2H", "X-PUBLISHED-TTL:PT2H"]
    return ("\r\n".join(map(doblar, cabeza)) + "\r\n" + "".join(x + "\r\n" for x in eventos) + "END:VCALENDAR\r\n").encode("utf-8")


def escribir(partidos, equipos):
    """partidos en orden, con "local" y "visita"; equipos: {número: nombre}"""
    antes, ahora = anteriores(), datetime.now(timezone.utc)
    hechos = {p["id"]: evento(p, antes, ahora) for p in partidos}
    salen = {"liga.ics": archivo("Fútbol Tico: Primera División", hechos.values())}
    for i, nombre in equipos.items():
        salen[f"{i}.ics"] = archivo(f"{nombre} · Fútbol Tico", [hechos[p["id"]] for p in partidos if i in (p["local"], p["visita"])])
    for p in partidos:
        if not p["jugado"] and not p["aviso"]:
            salen[f"partido-{p['id']}.ics"] = archivo(p["titulo"], [hechos[p["id"]]])
    CARPETA.mkdir(exist_ok=True)
    for nombre, datos in salen.items():
        destino = CARPETA / nombre
        if not destino.exists() or destino.read_bytes() != datos:
            destino.write_bytes(datos)
    for viejo in CARPETA.glob("*.ics"):
        if viejo.name not in salen:
            viejo.unlink()
    return len(salen)
