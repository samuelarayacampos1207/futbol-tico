"""
Escribe la página de cada dirección del sitio (/tabla/, /partido/…/, /equipo/…/) a partir
de plantilla.html, con su título, su descripción y su contenido principal ya puesto: así se
puede recargar, compartir y encontrar en Google. Al abrirla, JavaScript completa el resto.

Uso:   py generar_paginas.py       (después de actualizar.py; el robot lo hace solo)
No edites index.html ni las carpetas que genera: edita plantilla.html y vuelve a ejecutarlo.
"""

import json
import re
import shutil
from html import escape
from pathlib import Path

RAIZ = Path(__file__).parent
SITIO = "https://futboltico.pages.dev/"
CARPETAS = ["noticias", "tabla", "partidos", "partido", "estadisticas", "jugador", "equipos", "equipo", "historia", "simulador"]
VERIFICACION = ["Ny_2_fOg8yJtatwFDKDf8cM99dWyklUVs4-scgdbXp4", "39Ks6q-ESOq0feGkLEHspGEVOjboXkMekjxS6Uz7BJk"]
DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]
MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]
CORTES = {"suspendido": "Suspendido", "aplazado": "Aplazado", "cancelado": "Cancelado"}


def leer(archivo, nombre):
    """El objeto que guarda una constante de un archivo .js"""
    texto = (RAIZ / "js" / archivo).read_text(encoding="utf-8")
    inicio = texto.index("{", texto.index(f"const {nombre} ="))
    return json.JSONDecoder().raw_decode(texto[inicio:])[0]


D = leer("datos.js", "DATOS")
H = leer("historia.js", "HISTORIA")
PAGINAS = leer("paginas.js", "PAGINAS")
DETALLE = leer("paginas.js", "DETALLE")
NOTICIAS = json.loads((RAIZ / "js" / "noticias.json").read_text(encoding="utf-8"))
PLANTILLA = (RAIZ / "plantilla.html").read_text(encoding="utf-8")
EQ = {e["id"]: e for e in D["equipos"]}
JUG = D["jugadores"]
PARTIDOS = sorted(D["partidos"], key=lambda p: (p["fecha"], p["hora"], p["id"]))
TABLA = D["tabla"]
TORNEO = D["torneo"]["nombre"]


# ---------- datos ----------
def fin(p):
    return p["estado"] == "finalizado"


def series_final():
    """Igual que series('final') en js/app.js: cada dos partidos entre los mismos equipos es una serie"""
    grupos = {}
    for p in PARTIDOS:
        if p["fase"] == "final":
            grupos.setdefault(tuple(sorted((p["local"], p["visita"]))), []).append(p["id"])
    tandas = [ids[i:i + 2] for ids in grupos.values() for i in range(0, len(ids), 2)]
    orden = [p["id"] for p in PARTIDOS]
    return sorted(tandas, key=lambda t: orden.index(t[0]))


GRAN_FINAL = {i for tanda in series_final()[1:] for i in tanda}


def clave_ronda(p):
    return f"j{p['jornada']}" if p["fase"] == "regular" else "granfinal" if p["id"] in GRAN_FINAL else p["fase"]


def nombre_ronda(clave):
    return {"semifinal": "Semifinales", "final": "Final", "granfinal": "Gran final", "cuartos": "Cuartos de final"}.get(clave) or f"Jornada {clave[1:]}"


def fecha_larga(f):
    from datetime import date
    d = date.fromisoformat(f)
    return f"{DIAS[d.weekday()]}, {d.day} de {MESES[d.month - 1]} de {d.year}"


def aviso(p):
    """Suspendido, aplazado o cancelado, según ESPN o la prensa (lo calcula noticias.py)"""
    if fin(p):
        return ""
    if p["estado"] == "suspendido":
        return p.get("motivo") if p.get("motivo") in CORTES else "suspendido"
    a = (NOTICIAS.get("avisos") or {}).get(p["id"]) or {}
    return a["estado"] if a.get("estado") in CORTES and a.get("fecha") == f"{p['fecha']} {p['hora']}" else ""


def corto(i):
    return EQ[i]["corto"]


def marcador(p):
    return f"{p['golesLocal']}-{p['golesVisita']}" if fin(p) else "vs"


def duelo(p):
    return f"{corto(p['local'])} {marcador(p)} {corto(p['visita'])}"


def nombre_jugador(i):
    return (JUG.get(i) or {}).get("nombre") or "Jugador"


# ---------- piezas de HTML ----------
e = escape


def enlace(ruta, texto, clase=""):
    return f'<a href="{{{{raiz}}}}{ruta}/"{f" class={chr(34)}{clase}{chr(34)}" if clase else ""}>{texto}</a>'


def escudo(i, px=60, tam="s"):
    return f'<img class="escudo {tam}" src="https://a.espncdn.com/combiner/i?img=/i/teamlogos/soccer/500/{i}.png&amp;w={px}&amp;h={px}" alt="" loading="lazy">'


def cabecera(titulo, bajada="", antes=TORNEO):
    return f'<header class="titulo-pagina banda">{f"<p class={chr(34)}antetitulo{chr(34)}>{e(antes)}</p>" if antes else ""}<h1>{e(titulo)}</h1>{f"<p class={chr(34)}bajada{chr(34)}>{e(bajada)}</p>" if bajada else ""}</header>'


def seccion(titulo, html):
    return f'<section class="bloque"><h2 class="seccion">{e(titulo)}</h2>{html}</section>' if html else ""


def fila_partido(p):
    corte = aviso(p)
    centro = f'{p["golesLocal"]}<b>:</b>{p["golesVisita"]}' if fin(p) else CORTES[corte][:4] + "." if corte else e(p["hora"])
    penales = f'{p["penalesLocal"]}-{p["penalesVisita"]} pen.' if p.get("penalesLocal") is not None else ""
    return enlace(f"partido/{p['id']}", f'<span class="fp-fecha"><em>{nombre_ronda(clave_ronda(p))}</em>{fecha_larga(p["fecha"])}</span>'
                  f'<span class="fp-eq l"><span class="fp-nom">{e(corto(p["local"]))}</span> {escudo(p["local"])}</span><span class="res {"" if fin(p) else "prog"}">{centro}</span>'
                  f'<span class="fp-eq v">{escudo(p["visita"])} <span class="fp-nom">{e(corto(p["visita"]))}</span></span><span class="fp-extra">{penales}</span>', "fila-partido")


def lista_partidos(ps):
    return f'<div class="lista">{"".join(map(fila_partido, ps))}</div>' if ps else ""


def tabla_html():
    if not TABLA:
        return '<p class="nota">Aún no hay tabla de este torneo.</p>'
    filas = "".join(
        f'<tr{" class=clasifica" if r["pos"] <= D["torneo"]["clasifican"] else ""}><td class="n">{r["pos"]}</td><td class="eqc">{enlace("equipo/" + r["equipo"], escudo(r["equipo"]) + "<span>" + e(EQ[r["equipo"]]["nombre"]) + "</span>")}</td>'
        f'<td>{r["pj"]}</td><td>{r["pg"]}</td><td>{r["pe"]}</td><td>{r["pp"]}</td><td class="m">{r["gf"]}</td><td class="m">{r["gc"]}</td><td>{r["gf"] - r["gc"]:+d}</td><td class="pts">{r["pts"]}</td></tr>'
        for r in TABLA).replace("<td>+0</td>", "<td>0</td>")
    return ('<div class="desliza"><table class="tabla"><thead><tr><th class="n">#</th><th class="eqc">Equipo</th><th>PJ</th><th>G</th><th>E</th><th>P</th>'
            f'<th class="m">GF</th><th class="m">GC</th><th>DG</th><th class="pts">Pts</th></tr></thead><tbody>{filas}</tbody></table></div>')


def goleadores():
    cuenta = {}
    for p in filter(fin, PARTIDOS):
        for x in p["eventos"]:
            if x["tipo"] == "gol" and not x.get("autogol") and x.get("jugador"):
                g = cuenta.setdefault(x["jugador"], [0, p[x["equipo"]]])
                g[0] += 1
    return sorted(((n, i, eq) for i, (n, eq) in cuenta.items()), key=lambda t: (-t[0], nombre_jugador(t[1])))


GOLES = goleadores()


def titulares(club=""):
    ns = [n for n in NOTICIAS["noticias"] if not club or club in n["e"]][:12]
    medios = NOTICIAS["fuentes"]
    return f'<ul>{"".join(f"<li><a href={chr(34)}{e(n["u"])}{chr(34)} rel={chr(34)}noopener{chr(34)}>{e(n["t"])}</a> <small>{e(medios.get(n["f"], {}).get("nombre", ""))}</small></li>" for n in ns)}</ul>' if ns else ""


# ---------- escritura ----------
escritas, SITEMAP = {}, []


def pagina(ruta, titulo, descripcion, contenido, datos=None, mapa=True):
    """ruta sin barras en los extremos: "" es la portada"""
    raiz = "../" * (ruta.count("/") + 1) if ruta else "./"
    url = SITIO + (ruta + "/" if ruta else "")
    completo = titulo if not ruta else f"{titulo} · Fútbol Tico"
    cabeza = "".join(f'  <meta name="google-site-verification" content="{v}">\n' for v in VERIFICACION) if not ruta else ""
    cabeza += (f'  <link rel="canonical" href="{url}">\n  <meta property="og:type" content="website">\n  <meta property="og:site_name" content="Fútbol Tico">\n  <meta property="og:locale" content="es_CR">\n'
               f'  <meta property="og:title" content="{e(completo)}">\n  <meta property="og:description" content="{e(descripcion)}">\n  <meta property="og:url" content="{url}">\n  <meta property="og:image" content="{SITIO}img/icono-180.png">\n')
    if datos:
        cabeza += f'  <script type="application/ld+json">{json.dumps(datos, ensure_ascii=False).replace("<", chr(92) + "u003c")}</script>\n'
    escribir(ruta + "/index.html" if ruta else "index.html", armar(raiz, completo, descripcion, cabeza, contenido))
    if mapa:
        SITEMAP.append(url)


def armar(raiz, titulo, descripcion, cabeza, contenido):
    valores = {"aviso": "<!-- Generada por generar_paginas.py desde plantilla.html: no editar a mano -->\n", "titulo": e(titulo), "descripcion": e(descripcion), "cabeza": cabeza, "contenido": contenido}
    html = re.sub(r"\{\{(aviso|titulo|descripcion|cabeza|contenido)\}\}", lambda m: valores[m[1]], PLANTILLA)
    return html.replace("{{raiz}}", raiz)


def escribir(archivo, texto):
    destino = RAIZ / archivo
    escritas[archivo] = True
    if not destino.exists() or destino.read_text(encoding="utf-8") != texto:
        destino.parent.mkdir(parents=True, exist_ok=True)
        with open(destino, "w", encoding="utf-8", newline="\n") as f:
            f.write(texto)


def datos_partido(p):
    equipo = lambda i: {"@type": "SportsTeam", "name": EQ[i]["nombre"]}
    estado = {"cancelado": "EventCancelled", "suspendido": "EventPostponed", "aplazado": "EventPostponed"}.get(aviso(p), "EventScheduled")
    d = {"@context": "https://schema.org", "@type": "SportsEvent", "name": f"{corto(p['local'])} vs {corto(p['visita'])}", "sport": "Fútbol",
         "startDate": f"{p['fecha']}T{p['hora']}:00-06:00" if not p.get("sinHora") else p["fecha"], "eventStatus": f"https://schema.org/{estado}",
         "homeTeam": equipo(p["local"]), "awayTeam": equipo(p["visita"]), "url": f"{SITIO}partido/{p['id']}/"}
    if p["estadio"]:
        d["location"] = {"@type": "Place", "name": p["estadio"], "address": {"@type": "PostalAddress", "addressCountry": "CR"}}
    return d


def hacer_partido(p):
    corte, ronda = aviso(p), nombre_ronda(clave_ronda(p))
    lado = lambda x: p[x["equipo"]]
    goles = [f'<li>{e(x["min"])} {e(nombre_jugador(x["jugador"]) if x.get("jugador") else "Gol")}{" (autogol)" if x.get("autogol") else " (penal)" if x.get("penal") else ""}, {e(corto(lado(x)))}</li>' for x in p["eventos"] if x["tipo"] == "gol"]
    html = (f'<header class="marcador pp"><h1>{e(duelo(p))}</h1><p class="m-datos"><span>{ronda}</span><span>{fecha_larga(p["fecha"])}{"" if fin(p) else ", " + e(p["hora"])}</span><span>{e(p["estadio"])}</span></p>'
            + (f'<p><strong>{CORTES[corte]}</strong></p>' if corte else "")
            + (f'<p>{p["penalesLocal"]}-{p["penalesVisita"]} en penales</p>' if p.get("penalesLocal") is not None else "") + "</header>")
    html += seccion("Goles", f'<ul>{"".join(goles)}</ul>' if goles else "")
    al = p.get("alineaciones")
    if al:
        html += seccion("Alineaciones", "".join(f'<h3>{e(corto(p[k]))}</h3><p>{e(", ".join(nombre_jugador(j) for j in al[k]["titulares"]))}</p>' for k in ("local", "visita") if al[k]["titulares"]))
    anteriores = [q for q in PARTIDOS if fin(q) and q["fecha"] < p["fecha"] and {q["local"], q["visita"]} == {p["local"], p["visita"]}]
    html += seccion("Partidos anteriores del torneo", lista_partidos(anteriores))
    cuando = f"{ronda} del {TORNEO}, {fecha_larga(p['fecha'])}"
    texto = f"{duelo(p)}. {cuando}. Goles, alineaciones, estadísticas e historial." if fin(p) else f"{duelo(p)}: {CORTES[corte].lower() if corte else 'hora, sede e historial'}. {cuando}{'' if corte else ', ' + p['hora']}."
    pagina(f"partido/{p['id']}", f"{duelo(p)}: {DETALLE['partido']}", texto, html, datos_partido(p))


def main():
    clubes = [r["equipo"] for r in TABLA] or list(EQ)
    proximos = [p for p in PARTIDOS if not fin(p) and p["estado"] != "en_vivo"]
    ultimos = [p for p in PARTIDOS if fin(p)][-5:][::-1]
    fija = lambda ruta, html, **k: pagina(ruta, *PAGINAS[ruta], html, **k)

    fija("", f'<h1 class="oculto">Fútbol Tico</h1>{seccion("Lo que se viene", lista_partidos(proximos[:5]))}{seccion("Tabla de posiciones", tabla_html())}{seccion("Últimos resultados", lista_partidos(ultimos))}',
         datos={"@context": "https://schema.org", "@type": "WebSite", "name": "Fútbol Tico", "url": SITIO, "inLanguage": "es-CR"})
    fija("tabla", cabecera("Tabla de posiciones") + tabla_html())
    fija("simulador", cabecera("¿Y si…?", PAGINAS["simulador"][1], "Simulador"))
    fija("noticias", cabecera("Noticias", "", "Fútbol de Costa Rica") + titulares())
    fija("equipos", cabecera(f"Los {len(EQ)} de Primera") + f'<ul>{"".join("<li>" + enlace("equipo/" + i, e(EQ[i]["nombre"])) + "</li>" for i in clubes)}</ul>')

    # Partidos por ronda
    rondas = {}
    for p in PARTIDOS:
        rondas.setdefault(clave_ronda(p), []).append(p)
    orden = lambda k: int(k[1:]) if re.fullmatch(r"j\d+", k) else {"cuartos": 100, "semifinal": 101, "final": 102, "granfinal": 103}.get(k, 104)
    claves = sorted(rondas, key=orden)
    menu = f'<ul>{"".join("<li>" + enlace("partidos/" + k, nombre_ronda(k)) + "</li>" for k in claves)}</ul>'
    actual = next((k for k in claves if not all(map(fin, rondas[k]))), claves[-1] if claves else "")
    fija("partidos", cabecera(nombre_ronda(actual) if actual else "Partidos") + lista_partidos(rondas.get(actual, [])) + seccion("Todas las rondas", menu))
    for k in claves:
        n = nombre_ronda(k)
        pagina(f"partidos/{k}", f"{n}: {DETALLE['partidos']}", f"{n} del {TORNEO} de Costa Rica: {'; '.join(duelo(p) for p in rondas[k])}.", cabecera(n) + lista_partidos(rondas[k]))
    for p in PARTIDOS:
        hacer_partido(p)

    # Estadísticas y jugadores
    lista_g = lambda gs: f'<ol class="goleo-lista">{"".join("<li><span></span><span>" + enlace("jugador/" + i, e(nombre_jugador(i))) + " <small>" + e(corto(q)) + f"</small></span><b>{n}</b></li>" for n, i, q in gs)}</ol>'
    fija("estadisticas", cabecera("Los romperredes", PAGINAS["estadisticas"][1]) + lista_g(GOLES[:5]))
    fija("estadisticas/jugadores", cabecera("Jugador por jugador") + lista_g(GOLES[:40]))
    fija("estadisticas/equipos", cabecera("Los equipos, en números") + tabla_html())
    goles = {i: (n, q) for n, i, q in GOLES}
    vistos = set(goles) | {j for p in PARTIDOS for lado in (p.get("alineaciones") or {}).values() for j in lado["titulares"] + lado["suplentes"]}
    for i, j in JUG.items():
        q = EQ.get(j.get("equipo")) or EQ.get(goles.get(i, (0, ""))[1])
        n = goles.get(i, (0,))[0]
        marca = f"{n} {'gol' if n == 1 else 'goles'} en el {TORNEO}"
        club = f" ({q['corto']})" if q else ""
        pagina(f"jugador/{i}", f"{j['nombre']}: {DETALLE['jugador']}", f"{j['nombre']}{club}: {marca if n else 'partidos, trayectoria'} y estadísticas en la Primera División de Costa Rica.",
               cabecera(j["nombre"], marca if n else "", q["nombre"] if q else "") + (f"<p>{enlace('equipo/' + q['id'], 'Ver ' + e(q['nombre']))}</p>" if q else ""), mapa=i in vistos)

    # Equipos
    puestos = {r["equipo"]: r for r in TABLA}
    for i in EQ:
        r, n = puestos.get(i), EQ[i]["nombre"]
        donde = f"{r['pos']}.º en la fase regular con {r['pts']} puntos" if r else "Primera División de Costa Rica"
        plantel = [k for k, j in JUG.items() if j.get("equipo") == i]
        pagina(f"equipo/{i}", f"{n}: {DETALLE['equipo']}", f"{n}: {donde}. Resultados del {TORNEO}, plantel, noticias e historia.",
               cabecera(n, donde, EQ[i]["estadio"]) + seccion("Partidos", lista_partidos([p for p in PARTIDOS if i in (p["local"], p["visita"])]))
               + seccion("El plantel", f'<ul>{"".join("<li>" + enlace("jugador/" + k, e(JUG[k]["nombre"])) + "</li>" for k in plantel)}</ul>' if plantel else ""))
        c = EQ[i]["corto"]
        pagina(f"noticias/{i}", f"Noticias de {c}", f"Los titulares más recientes de {n}, reunidos de los medios de Costa Rica.", cabecera(f"Noticias de {c}", "", "Fútbol de Costa Rica") + titulares(i))

    # Historia
    campeones = H["palmares"]["campeones"][::-1]
    largo = lambda t: re.sub(r"^([AICV])\. ", lambda m: {"A": "Apertura ", "C": "Clausura ", "I": "Invierno ", "V": "Verano "}[m[1]], t)
    fija("historia", cabecera("Los campeones", "", "Desde 1921") + f'<ul>{"".join(f"<li>{e(largo(c["torneo"]))}: <strong>{e(c["campeon"])}</strong>{", subcampeón " + e(c["sub"]) if c["sub"] else ""}</li>" for c in campeones)}</ul>')
    fija("historia/records", cabecera("Récords", "", "Toda la historia") + f'<ol>{"".join(f"<li>{e(g["nombre"])}: {g["goles"]} goles</li>" for g in H["palmares"]["goleadores"][:10])}</ol>')
    torneos = [t for t in H["torneos"]][::-1]
    ruta_t = lambda t: "historia/torneos/" + t.lower().replace(" ", "-")
    fija("historia/torneos", cabecera("Torneos desde 2010", "", "") + f'<ul>{"".join("<li>" + enlace(ruta_t(t), e(t)) + "</li>" for t in torneos)}</ul>')
    for t in torneos:
        c = next((x for x in campeones if largo(x["torneo"]) == t), None)
        texto = f"Campeón: {c['campeon']}. Subcampeón: {c['sub']}. Goleador: {c['goleador']}, {c['goles']} goles." if c else "Torneo en curso."
        pagina(ruta_t(t), t, f"{t} de Costa Rica. {texto} Posiciones y resultados.", cabecera(t, texto, "Torneos desde 2010"))
    fija("historia/duelos", cabecera("Cara a cara", PAGINAS["historia/duelos"][1], "Desde 2010"))

    # Dirección que no existe. Puede abrirse a cualquier profundidad, así que parte de la raíz del sitio.
    # En GitHub el sitio está en una subcarpeta y eso no sirve: desde ahí se vuelve a la portada
    vuelta = '  <script>if (location.hostname.endsWith("github.io")) location.replace("/futbol-tico/")</script>\n'
    escribir("404.html", armar("/", "No encontramos esa página · Fútbol Tico", "Esta dirección no existe en Fútbol Tico.", vuelta + '  <meta name="robots" content="noindex">\n',
                               cabecera("Ese balón se fue afuera", "No encontramos esa página.", "")))

    escribir("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<!-- Generado por generar_paginas.py -->\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(f"  <url><loc>{u}</loc></url>\n" for u in SITEMAP) + "</urlset>\n")
    escribir("robots.txt", f"User-agent: *\nAllow: /\n\nSitemap: {SITIO}sitemap.xml\n")

    # Lo que ya no existe (por ejemplo, al cambiar de torneo)
    for carpeta in CARPETAS:
        for viejo in (RAIZ / carpeta).rglob("index.html"):
            if viejo.relative_to(RAIZ).as_posix() not in escritas:
                viejo.unlink()
                if not any(viejo.parent.iterdir()):
                    shutil.rmtree(viejo.parent)
    print(f"{len(escritas)} archivos, {len(SITEMAP)} direcciones en el mapa del sitio")


if __name__ == "__main__":
    main()
