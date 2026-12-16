"""
Dibuja la imagen que sale al compartir un enlace (WhatsApp, Facebook, X…), de 1200×630:
una por partido, equipo y jugador, y una general para el resto. Las guarda en img/compartir/.

Uso:   py generar_imagenes.py      (antes de generar_paginas.py; el robot lo hace solo)
Necesita Pillow:  py -m pip install pillow
Solo vuelve a dibujar lo que cambió: img/compartir/indice.json guarda la huella de cada imagen.
Los escudos se toman de ESPN, como en el sitio. No usa fotos de jugadores: muchas piden crédito al lado.
"""

import hashlib
import io
import json
import re
import urllib.request

from PIL import Image, ImageDraw, ImageFont

from generar_paginas import (CORTES, D, EQ, FICHAS, GOLES, JUG, PARTIDOS, RAIZ, TORNEO, aviso, campeonatos, clave_ronda, corto, fecha_larga, fin, lugar, nombre_ronda)

CARPETA = RAIZ / "img" / "compartir"
INDICE = CARPETA / "indice.json"
DISENO = 1  # súmale 1 si cambias el dibujo, para que se hagan todas de nuevo
ANCHO, ALTO, AIRE = 1200, 630, 64
CSS = (RAIZ / "css" / "estilos.css").read_text(encoding="utf-8")
PAPEL, TINTA, TINTA2, ACENTO, DORADO, FILETE = (re.search(rf"--{c}-claro:\s*(#\w+)", CSS)[1] for c in ("papel", "tinta", "tinta-2", "acento", "dorado", "filete"))
PUESTOS = {"POR": "Portero", "DEF": "Defensa", "MED": "Mediocampista", "DEL": "Delantero"}
CENTRO, RADIO = 292, 138  # círculo central, detrás del marcador
_escudos, _letras = {}, {}


def letra(tam, peso=600, ancho=100, familia="InstrumentSans"):
    clave = (tam, peso, ancho, familia)
    if clave not in _letras:
        f = ImageFont.truetype(str(RAIZ / "fuentes" / f"{familia}.ttf"), tam)
        f.set_variation_by_axes([ancho, peso] if familia == "InstrumentSans" else [500, 20])  # óptica de texto: las líneas finas se ven también en pequeño
        _letras[clave] = f
    return _letras[clave]


def que_quepa(texto, maximo, tam, minimo=24, **k):
    while tam > minimo and letra(tam, **k).getlength(texto) > maximo:
        tam -= 2
    return letra(tam, **k)


def escudo(i, lado):
    if i not in _escudos:
        with urllib.request.urlopen(urllib.request.Request(f"https://a.espncdn.com/i/teamlogos/soccer/500/{i}.png", headers={"User-Agent": "Mozilla/5.0"}), timeout=30) as r:
            im = Image.open(io.BytesIO(r.read())).convert("RGBA")
        _escudos[i] = im.crop(im.getbbox())
    im = _escudos[i].copy()
    k = lado / max(im.size)
    return im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)


def lienzo(arriba="", nombre=True):
    """Papel, cabecera con el logo y línea fina"""
    im = Image.new("RGB", (ANCHO, ALTO), PAPEL)
    d = ImageDraw.Draw(im)
    logo = Image.open(RAIZ / "img" / "icono-180.png").convert("RGBA").resize((60, 60), Image.LANCZOS)
    im.paste(logo, (AIRE, 34), logo)
    x, f = AIRE + 76, letra(44, familia="BodoniModa")
    if nombre:
        d.text((x, 80), "Fútbol", font=f, fill=TINTA, anchor="ls")
        d.text((x + f.getlength("Fútbol "), 80), "Tico", font=letra(44, familia="BodoniModa-Italic"), fill=TINTA, anchor="ls")
    d.text((ANCHO - AIRE, 78), arriba, font=letra(26, 500), fill=TINTA2, anchor="rs")
    d.line((AIRE, 118, ANCHO - AIRE, 118), fill=FILETE, width=2)
    return im, d


def poner(im, i, cx, cy, lado):
    e = escudo(i, lado)
    im.paste(e, (cx - e.width // 2, cy - e.height // 2), e)


def pie(d, izquierda, derecha=""):
    d.line((AIRE, 540, ANCHO - AIRE, 540), fill=FILETE, width=2)
    if derecha:
        f = que_quepa(derecha, 520, 28, peso=400)
        d.text((ANCHO - AIRE, 590), derecha, font=f, fill=TINTA2, anchor="rs")
    d.text((AIRE, 590), izquierda, font=que_quepa(izquierda, 520 if derecha else ANCHO - 2 * AIRE, 28, peso=600), fill=TINTA, anchor="ls")


def partido(p):
    ronda, corte = nombre_ronda(clave_ronda(p)), aviso(p)
    im, d = lienzo(f"{ronda} · {TORNEO.replace('Torneo de ', '')}")
    cx = ANCHO // 2
    d.line((cx, 120, cx, 539), fill=FILETE, width=2)
    d.ellipse((cx - RADIO, CENTRO - RADIO, cx + RADIO, CENTRO + RADIO), fill=PAPEL, outline=FILETE, width=2)
    for i, x in ((p["local"], 270), (p["visita"], ANCHO - 270)):
        poner(im, i, x, CENTRO, 220)
        d.text((x, 478), corto(i), font=que_quepa(corto(i), 380, 46), fill=TINTA, anchor="ms")
    if fin(p):
        f, l, v = letra(128, 600, 75), str(p["golesLocal"]), str(p["golesVisita"])
        d.text((cx, CENTRO), "-", font=f, fill=TINTA2, anchor="mm")
        d.text((cx - 26, CENTRO), l, font=f, fill=TINTA, anchor="rm")
        d.text((cx + 26, CENTRO), v, font=f, fill=TINTA, anchor="lm")
        debajo = f"{p['penalesLocal']}-{p['penalesVisita']} en penales" if p.get("penalesLocal") is not None else "Final"
    elif corte:
        d.text((cx, CENTRO), CORTES[corte], font=letra(46, 600, 75), fill=TINTA, anchor="mm")
        debajo = ""
    else:
        hora = "Por definir" if p.get("sinHora") else p["hora"]
        d.text((cx, CENTRO), hora, font=que_quepa(hora, 2 * RADIO - 50, 92, ancho=75), fill=TINTA, anchor="mm")
        debajo = ""
    if debajo:
        f = letra(28, 600)
        w = f.getlength(debajo) / 2 + 14
        d.rectangle((cx - w, 454, cx + w, 490), fill=PAPEL)
        d.text((cx, 481), debajo, font=f, fill=ACENTO, anchor="ms")
    fecha = fecha_larga(p["fecha"])
    pie(d, fecha[0].upper() + fecha[1:], p["estadio"])
    return im


def ficha(i, antes, titulo, datos, al_pie, arriba=TORNEO):
    """Equipo o jugador: escudo a la izquierda, texto a la derecha"""
    im, d = lienzo(arriba)
    x = AIRE
    if i:
        poner(im, i, 224, 330, 290)
        x = 440
    ancho = ANCHO - AIRE - x
    # El nombre, en una línea o en dos
    f, lineas = letra(84, familia="BodoniModa"), [titulo]
    if f.getlength(titulo) > ancho:
        ps = titulo.split()
        lineas = min(([" ".join(ps[:k]), " ".join(ps[k:])] for k in range(1, len(ps))), key=lambda t: max(map(f.getlength, t)), default=[titulo])
        f = min((que_quepa(t, ancho, 76, familia="BodoniModa") for t in lineas), key=lambda g: g.size)
    y = 326 if len(lineas) == 1 else 290
    d.text((x, y - 94), antes, font=que_quepa(antes, ancho, 30, peso=500), fill=ACENTO, anchor="ls")
    for t in lineas:
        d.text((x, y), t, font=f, fill=TINTA, anchor="ls")
        y += round(f.size * 1.08)
    y += 8
    for valor, que in datos:
        a, b = letra(52, 600, 75), letra(28, 400)
        d.text((x, y + 20), valor, font=a, fill=DORADO if valor == "1.º" else TINTA, anchor="ls")
        d.text((x + a.getlength(valor) + 12, y + 20), que, font=b, fill=TINTA2, anchor="ls")
        x += a.getlength(valor) + b.getlength(que) + 52
    pie(d, al_pie)
    return im


def datos_club(i):
    """Lo que dice la imagen de un club. No lleva puestos ni puntos: así solo cambia cuando gana algo"""
    f = FICHAS.get(i) or {}
    copas = lambda a: sum(c["ambito"] == a for c in f.get("copas", []))
    n, c, s = len(campeonatos(i)), copas("nacional"), copas("internacional")
    datos = [(str(n), "título de liga" if n == 1 else "títulos de liga")] if n else []
    datos += [(str(c), "copa" if c == 1 else "copas")] if c else []
    datos += [(str(s), "internacional" if s == 1 else "internacionales")] if s else []
    anio = (f.get("fundacion") or {}).get("fecha", "")[:4]
    if anio and not datos:
        datos = [(anio, "fundación")]
    elif anio:
        anio = f"Desde {anio}"
    estadio = (f.get("estadio") or {}).get("nombre") or EQ[i]["estadio"] or "Primera División de Costa Rica"
    return [" · ".join(t for t in ((f.get("apodo") or {}).get("es"), lugar(f)) if t) or "Primera División de Costa Rica", corto(i), datos, estadio, anio if anio.startswith("Desde") else "Primera División"]


def equipo(i):
    antes, nombre, datos, al_pie, arriba = datos_club(i)
    return ficha(i, antes, nombre, datos, al_pie, arriba)


def jugador(i):
    j = JUG[i]
    goles, club = next(((n, q) for n, k, q in GOLES if k == i), (0, j.get("equipo")))
    club = j.get("equipo") if j.get("equipo") in EQ else club
    datos = ([(str(goles), "gol" if goles == 1 else "goles")] if goles else []) + ([(str(j["dorsal"]), "dorsal")] if j.get("dorsal") else [])
    antes = " · ".join(filter(None, [EQ[club]["nombre"] if club in EQ else "", PUESTOS.get(j.get("posicion"))])) or "Primera División de Costa Rica"
    return ficha(club if club in EQ else "", antes, j["nombre"], datos, "Goles, trayectoria y estadísticas")


def general(_):
    im, d = lienzo("futboltico.pages.dev", nombre=False)
    cx = ANCHO // 2
    d.line((cx, 120, cx, 539), fill=FILETE, width=2)
    d.ellipse((cx - 190, 140, cx + 190, 520), outline=FILETE, width=2)
    for y, (t, fam) in ((308, ("Fútbol", "BodoniModa")), (418, ("Tico", "BodoniModa-Italic"))):
        f = letra(132, familia=fam)
        w = f.getlength(t) / 2 + 12
        d.rectangle((cx - w, y - 96, cx + w, y + 8), fill=PAPEL)
        d.text((cx, y), t, font=f, fill=TINTA, anchor="ms")
    pie(d, "Tabla, partidos y noticias de la Primera División de Costa Rica")
    return im


def main():
    CARPETA.mkdir(parents=True, exist_ok=True)
    antes = json.loads(INDICE.read_text(encoding="utf-8")) if INDICE.exists() else {}
    nombres = {i: (e["corto"], e["nombre"], e["estadio"]) for i, e in EQ.items()}
    goles = {i: n for n, i, _ in GOLES}
    # Cada imagen: cómo se dibuja, con qué y los datos que, si cambian, obligan a rehacerla
    tareas = {"general": (general, None, "")}
    for p in PARTIDOS:
        tareas[f"partido-{p['id']}"] = (partido, p, [p.get(k) for k in ("fecha", "hora", "sinHora", "estadio", "estado", "golesLocal", "golesVisita", "penalesLocal", "penalesVisita")] + [aviso(p), clave_ronda(p), nombres[p["local"]], nombres[p["visita"]]])
    for i in EQ:
        tareas[f"equipo-{i}"] = (equipo, i, datos_club(i))
    for i, j in JUG.items():
        tareas[f"jugador-{i}"] = (jugador, i, [j["nombre"], nombres.get(j.get("equipo")), j.get("posicion"), j.get("dorsal"), goles.get(i)])
    colores, ahora, hechas, fallas = [PAPEL, TINTA, TINTA2, ACENTO, DORADO, FILETE], {}, 0, 0
    for nombre, (dibujar, que, datos) in tareas.items():
        huella = hashlib.sha1(json.dumps([DISENO, TORNEO, colores, datos], ensure_ascii=False).encode()).hexdigest()[:8]
        archivo = CARPETA / f"{nombre}.jpg"
        if antes.get(nombre) != huella or not archivo.exists():
            try:
                dibujar(que).save(archivo, "JPEG", quality=84, optimize=True, progressive=True)
                hechas += 1
            except OSError as error:  # sin escudo no hay imagen nueva: se queda la anterior, si la hay
                fallas += 1
                print(f"{nombre}: {error}")
                if nombre in antes and archivo.exists():
                    ahora[nombre] = antes[nombre]
                continue
        ahora[nombre] = huella
    for viejo in CARPETA.glob("*.jpg"):
        if viejo.stem not in ahora:
            viejo.unlink()
    INDICE.write_text(json.dumps(ahora, indent=0, sort_keys=True) + "\n", encoding="utf-8", newline="\n")
    print(f"{hechas} imágenes nuevas, {fallas} con error, {len(ahora)} en total")


if __name__ == "__main__":
    main()
