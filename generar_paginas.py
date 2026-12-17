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
from unicodedata import normalize
from pathlib import Path

import ingles
import probabilidades

RAIZ = Path(__file__).parent
SITIO = "https://futboltico.pages.dev/"
CARPETAS = ["noticias", "calendario", "tabla", "partidos", "partido", "estadisticas", "jugador", "equipos", "equipo", "historia", "simulador", "en"]
# El sitio se escribe dos veces: en español y, bajo /en/, en inglés. IDIO dice en cuál va
IDIO = "es"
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
PAGINAS_EN = leer("paginas.js", "PAGINAS_EN")
DETALLE_EN = leer("paginas.js", "DETALLE_EN")
STATS = leer("estadisticas-partidos.js", "ESTADISTICAS")
try:
    CANALES = leer("canales.js", "CANALES")
except ValueError as error:  # se edita a mano: un error ahí no puede frenar todo lo demás
    CANALES = {}
    print(f"::warning::js/canales.js está mal escrito, así que no salen los canales: {error}")
REGLAMENTO = leer("reglamento.js", "REGLAMENTO")
NOTICIAS = json.loads((RAIZ / "js" / "noticias.json").read_text(encoding="utf-8"))
PLANTILLA = (RAIZ / "plantilla.html").read_text(encoding="utf-8")
ingles.MAS.update({a: b for k in PAGINAS for a, b in zip(PAGINAS[k], PAGINAS_EN[k])})
# En inglés se traduce el cuerpo de la plantilla; la cabeza no lleva textos propios
PLANTILLA_EN = PLANTILLA[:PLANTILLA.index("<body>")] + ingles.html(PLANTILLA[PLANTILLA.index("<body>"):])
EQ = {e["id"]: e for e in D["equipos"]}
JUG = D["jugadores"]
PARTIDOS = sorted(D["partidos"], key=lambda p: (p["fecha"], p["hora"], p["id"]))
TABLA = D["tabla"]
TORNEO = D["torneo"]["nombre"]


def leer_fichas():
    """clubes/NÚMERO-nombre.json: apodo, ciudad, historia, copas… Se editan a mano: un error en una no frena las demás"""
    fichas = {}
    for archivo in sorted((RAIZ / "clubes").glob("*-*.json")):
        try:
            f = json.loads(archivo.read_text(encoding="utf-8"))
            fichas[f["id"]] = {**f, "archivo": archivo.name}
        except (ValueError, KeyError) as error:
            print(f"::warning::clubes/{archivo.name} está mal escrito y no sale en el sitio: {error}")
    return fichas


FICHAS = leer_fichas()
# Nombre de cada club en la lista de campeones de js/historia.js; los demás usan su nombre corto
EN_PALMARES = {"7237": "Puntarenas FC"}
# Imagen para compartir de cada página (las dibuja generar_imagenes.py): nombre -> huella
IMAGENES = RAIZ / "img" / "compartir" / "indice.json"
IMAGENES = json.loads(IMAGENES.read_text(encoding="utf-8")) if IMAGENES.exists() else {}
# Lo que se lista de cada partido, con los mismos nombres que js/vivo.js
ROTULOS = [("pos", "Posesión", "%"), ("tiros", "Tiros", ""), ("arco", "Tiros al arco", ""), ("esq", "Tiros de esquina", ""), ("ata", "Ataques", ""), ("fj", "Fueras de juego", ""), ("am", "Tarjetas amarillas", ""), ("ro", "Tarjetas rojas", "")]
PUESTOS = {"POR": "Portero", "DEF": "Defensa", "MED": "Mediocampista", "DEL": "Delantero"}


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


def canales(p, habitual=True):
    """Dónde verlo. Igual que canalesDe en js/agenda.js: a mano, la prensa o el habitual del equipo de casa"""
    if fin(p) or aviso(p):
        return ""
    for c in ((CANALES.get("partidos") or {}).get(p["id"]), (NOTICIAS.get("canales") or {}).get(p["id"])):
        if c and c.get("fecha") == p["fecha"] and (c.get("dudoso") or c.get("canales")):
            return "" if c.get("dudoso") else ", ".join(c["canales"])
    suyo = next((k for k, v in (CANALES.get("habitual") or {}).items() if corto(p["local"]) in v), "")
    return f"{suyo} (por confirmar)" if suyo and habitual else ""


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
                  f'<span class="fp-eq v">{escudo(p["visita"])} <span class="fp-nom">{e(corto(p["visita"]))}</span></span><span class="fp-extra">{penales or e(canales(p))}</span>', "fila-partido")


def lista_partidos(ps):
    return f'<div class="lista">{"".join(map(fila_partido, ps))}</div>' if ps else ""


def racha(i):
    """Los últimos cinco, con eliminatorias: G, E o P"""
    r = []
    for p in [p for p in PARTIDOS if fin(p) and i in (p["local"], p["visita"])][-5:]:
        a, b = (p["golesLocal"], p["golesVisita"])[:: 1 if p["local"] == i else -1]
        r.append("G" if a > b else "P" if a < b else "E")
    return " ".join(r)


CUENTAS = ["pj", "pg", "pe", "pp", "gf", "gc", "pts"]


def ordenar(filas):
    filas = sorted(filas, key=lambda r: (-r["pts"], r["equipo"] in REGLAMENTO["sancionados"], r["gc"] - r["gf"], -r["gf"], corto(r["equipo"])))
    return [{**r, "pos": i} for i, r in enumerate(filas, 1)]


def tabla_acumulada():
    antes = {r["equipo"]: r for r in D.get("anterior", [])}
    return ordenar([{"equipo": r["equipo"], **{k: r[k] + antes.get(r["equipo"], {}).get(k, 0) for k in CUENTAS}} for r in TABLA])


def tabla_de(lado):
    """Solo lo hecho de local o de visita en la fase regular, igual que tablaDe en js/app.js"""
    s = {r["equipo"]: {"equipo": r["equipo"], **dict.fromkeys(CUENTAS, 0)} for r in TABLA}
    for p in PARTIDOS:
        if not fin(p) or p["fase"] != "regular" or p[lado] not in s:
            continue
        a, b = (REGLAMENTO["resueltos"].get(p["id"], {}).get("marcador") or [p["golesLocal"], p["golesVisita"]])[:: 1 if lado == "local" else -1]
        x = s[p[lado]]
        for k, v in (("pj", 1), ("gf", a), ("gc", b), ("pg", a > b), ("pe", a == b), ("pp", a < b), ("pts", 3 * (a > b) + (a == b))):
            x[k] += int(v)
    return ordenar(s.values())


def hacer_probabilidades():
    regular = [p for p in PARTIDOS if p["fase"] == "regular"]
    hechos = [p for p in regular if fin(p)]
    faltan = [(p["local"], p["visita"]) for p in regular if not fin(p) and aviso(p) != "cancelado"]
    # ventaja de casa: con pocos partidos del torneo se completa con los más recientes del archivo
    goles = [(p["golesLocal"], p["golesVisita"]) for p in hechos] + [(p["gl"], p["gv"]) for p in PASADOS[::-1]][:max(0, 300 - len(hechos))]
    if not goles:
        return {}
    return probabilidades.calcular(TABLA, D.get("anterior", []), faltan, sum(g[0] for g in goles) / len(goles), sum(g[1] for g in goles) / len(goles),
                                   D["torneo"]["clasifican"], REGLAMENTO["sancionados"], "Apertura" in TORNEO)


def porcentaje(v):
    """Igual que porcentaje() en js/app.js"""
    return "0%" if v == 0 else "<1%" if v < 1 else ">99%" if 99 < v < 100 else f"{round(v)}%"


def columna_prob(tipo):
    """Qué probabilidad va en cada tabla: descender en la acumulada, clasificar en la del torneo mientras falten jornadas"""
    clave = "desc" if tipo == "acumulada" else "clas" if not tipo else ""
    return clave if clave and any(clave in x for x in PROB.values()) else ""


def tabla_html(filas=None, tipo=""):
    prob = columna_prob(tipo)
    filas_t, zona = filas or TABLA, lambda r: (" class=descenso" if tipo == "acumulada" and r["pos"] == len(TABLA) else " class=clasifica" if not tipo and r["pos"] <= D["torneo"]["clasifican"] else "")
    if not TABLA:
        return '<p class="nota">Aún no hay tabla de este torneo.</p>'
    filas = "".join(
        f'<tr{zona(r)}><td class="n">{r["pos"]}</td><td class="eqc">{enlace("equipo/" + r["equipo"], escudo(r["equipo"]) + "<span>" + e(EQ[r["equipo"]]["nombre"]) + "</span>")}</td>'
        f'<td>{r["pj"]}</td><td>{r["pg"]}</td><td>{r["pe"]}</td><td>{r["pp"]}</td><td class="m">{r["gf"]}</td><td class="m">{r["gc"]}</td><td>{r["gf"] - r["gc"]:+d}</td><td class="pts">{r["pts"]}</td>{f'<td class="prob">{porcentaje(PROB[r["equipo"]][prob])}</td>' if prob else ""}{"" if tipo else f'<td class="forma-col">{racha(r["equipo"])}</td>'}</tr>'
        for r in filas_t).replace("<td>+0</td>", "<td>0</td>")
    return ('<div class="desliza"><table class="tabla"><thead><tr><th class="n">#</th><th class="eqc">Equipo</th><th>PJ</th><th>G</th><th>E</th><th>P</th>'
            f'<th class="m">GF</th><th class="m">GC</th><th>DG</th><th class="pts">Pts</th>{f'<th class="prob">{"Desciende" if prob == "desc" else "Semis"}</th>' if prob else ""}{"" if tipo else '<th class="forma-col">Racha</th>'}</tr></thead><tbody>{filas}</tbody></table></div>')


# ---------- archivo histórico ----------
PROB = {}


def club_h(i):
    return EQ[i]["corto"] if i in EQ else H["equipos"].get(i, "")


def pasados():
    """Partidos desde 2010, del más viejo al más nuevo, sin los del torneo actual"""
    actual = TORNEO.replace("Torneo de ", "")
    for x in H["partidos"]:
        if H["torneos"][x[5]] != actual:
            yield {"fecha": x[0], "local": x[1], "visita": x[2], "gl": x[3], "gv": x[4], "torneo": H["torneos"][x[5]], "fase": H["fases"][x[6]], "pen": f" ({x[7]}-{x[8]} en penales)" if len(x) > 8 else ""}


PASADOS = list(pasados())
PROB = hacer_probabilidades()


def lista_h(ps, torneo=True):
    return f'<ul>{"".join(f"<li>{fecha_larga(p["fecha"])}: {e(club_h(p["local"]))} {p["gl"]}-{p["gv"]} {e(club_h(p["visita"]))}{p["pen"]}{", " + p["torneo"] if torneo else ""}</li>" for p in ps)}</ul>' if ps else ""


def tabla_torneo(t):
    """Igual que en js/vistas-historia.js: calculada con los resultados de la fase regular"""
    r = {}
    for p in PASADOS:
        if p["torneo"] == t and p["fase"] == "regular":
            for i, a, b in ((p["local"], p["gl"], p["gv"]), (p["visita"], p["gv"], p["gl"])):
                x = r.setdefault(i, [0] * 7)  # pj g e p gf gc pts
                x[0] += 1
                x[1 if a > b else 2 if a == b else 3] += 1
                x[4] += a
                x[5] += b
                x[6] += 3 if a > b else a == b
    filas = sorted(r.items(), key=lambda q: (-q[1][6], q[1][5] - q[1][4], -q[1][4]))
    return ('<div class="desliza"><table class="tabla"><thead><tr><th class="n">#</th><th class="eqc">Equipo</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th class="m">GF</th><th class="m">GC</th><th>DG</th><th class="pts">Pts</th></tr></thead><tbody>'
            + "".join(f'<tr><td class="n">{n}</td><td class="eqc">{e(club_h(i))}</td><td>{x[0]}</td><td>{x[1]}</td><td>{x[2]}</td><td>{x[3]}</td><td class="m">{x[4]}</td><td class="m">{x[5]}</td><td>{"+" if x[4] > x[5] else ""}{x[4] - x[5]}</td><td class="pts">{x[6]}</td></tr>' for n, (i, x) in enumerate(filas, 1))
            + "</tbody></table></div>") if filas else ""


def duelos():
    """Balance desde 2010 entre los clubes de hoy"""
    b = {}
    actuales = [{"local": p["local"], "visita": p["visita"], "gl": p["golesLocal"], "gv": p["golesVisita"]} for p in PARTIDOS if fin(p)]
    for p in PASADOS + actuales:
        if p["local"] in EQ and p["visita"] in EQ:
            par = tuple(sorted((p["local"], p["visita"]), key=lambda i: corto(i)))
            x = b.setdefault(par, [0, 0, 0])
            ga, gb = (p["gl"], p["gv"]) if p["local"] == par[0] else (p["gv"], p["gl"])
            x[0 if ga > gb else 1 if ga == gb else 2] += 1
    return f'<ul>{"".join(f"<li>{e(corto(a))} y {e(corto(c))}: {sum(x)} partidos. Ganó {e(corto(a))} {x[0]}, empates {x[1]}, ganó {e(corto(c))} {x[2]}.</li>" for (a, c), x in sorted(b.items(), key=lambda t: -sum(t[1])))}</ul>'


def estadisticas_html(p):
    s = STATS.get(p["id"]) or {}
    if not fin(p) or not s.get("l"):
        return ""
    detalle = any(x["tipo"] in ("amarilla", "roja") for x in p["eventos"])
    lados = []
    for k, quien in (("l", "local"), ("v", "visita")):
        x = dict(s[k])
        if all(x.get(c) is not None for c in ("arco", "fuera", "bloq")):
            x["tiros"] = x["arco"] + x["fuera"] + x["bloq"]
        if detalle:
            x["am"], x["ro"] = (sum(y["tipo"] == t and y["equipo"] == quien for y in p["eventos"]) for t in ("amarilla", "roja"))
        lados.append(x)
    l, v = lados
    filas = "".join(f"<tr><td>{l[k]}{u}</td><th>{t}</th><td>{v[k]}{u}</td></tr>" for k, t, u in ROTULOS if l.get(k) is not None and v.get(k) is not None)
    return f'<table class="tabla"><thead><tr><th>{e(corto(p["local"]))}</th><th></th><th>{e(corto(p["visita"]))}</th></tr></thead><tbody>{filas}</tbody></table>' if filas else ""


def goleadores():
    cuenta = {}
    for p in filter(fin, PARTIDOS):
        for x in p["eventos"]:
            if x["tipo"] == "gol" and not x.get("autogol") and x.get("jugador"):
                g = cuenta.setdefault(x["jugador"], [0, p[x["equipo"]]])
                g[0] += 1
    return sorted(((n, i, eq) for i, (n, eq) in cuenta.items()), key=lambda t: (-t[0], nombre_jugador(t[1])))


GOLES = goleadores()


def titulares(club="", cuantos=12):
    ns = [n for n in NOTICIAS["noticias"] if not club or club in n["e"]][:cuantos]
    medios = NOTICIAS["fuentes"]
    return f'<ul lang="es">{"".join(f"<li><a href={chr(34)}{e(n["u"])}{chr(34)} rel={chr(34)}noopener{chr(34)}>{e(n["t"])}</a> <small>{e(medios.get(n["f"], {}).get("nombre", ""))}</small></li>" for n in ns)}</ul>' if ns else ""


# ---------- escritura ----------
escritas, SITEMAP = {}, []


def imagen(ruta, titulo):
    """Dirección y texto alternativo de la imagen para compartir. La huella hace que WhatsApp no use una vieja"""
    tipo, _, i = ruta.partition("/")
    nombre = {"partido": "partido-", "equipo": "equipo-", "noticias": "equipo-", "jugador": "jugador-"}.get(tipo, "?") + i
    propia = nombre in IMAGENES
    nombre = nombre if propia else "general"
    return f"{SITIO}img/compartir/{nombre}.jpg?v={IMAGENES.get(nombre, 1)}", titulo.split(":")[0] if propia else "Fútbol Tico: Primera División de Costa Rica"


def direccion(ruta, idioma=None):
    return SITIO + ("en/" if (idioma or IDIO) == "en" else "") + (ruta + "/" if ruta else "")


# Páginas de las que cuelga cada dirección, para la ruta de navegación que muestra Google
MADRES = {"partido": ("partidos", "Partidos", "Matches"), "jugador": ("estadisticas/jugadores", "Jugadores", "Players"), "equipo": ("equipos", "Equipos", "Teams"), "noticias": ("noticias", "Noticias", "News"),
          "tabla": ("tabla", "Tabla", "Table"), "partidos": ("partidos", "Partidos", "Matches"), "estadisticas": ("estadisticas", "Estadísticas", "Stats"), "equipos": ("equipos", "Equipos", "Teams"), "historia": ("historia", "Historia", "History")}


def migas(ruta, titulo):
    if not ruta:
        return None
    pasos = [("", "Portada" if IDIO == "es" else "Home")]
    madre = MADRES.get(ruta.split("/")[0])
    if madre and madre[0] != ruta:
        pasos.append((madre[0], madre[1 if IDIO == "es" else 2]))
    pasos.append((ruta, titulo.split(":")[0]))
    return {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": n, "name": t, "item": direccion(r)} for n, (r, t) in enumerate(pasos, 1)]}


def pagina(ruta, titulo, descripcion, contenido, datos=None, mapa=True, en=None):
    """ruta sin barras en los extremos: "" es la portada. en: título y descripción en inglés"""
    raiz = "../" * (ruta.count("/") + 1) if ruta else "./"
    ingles_va = IDIO == "en"
    if ingles_va:
        titulo, descripcion = en or (ingles.t(titulo), ingles.t(descripcion))
        contenido = ingles.html(contenido)
    url = direccion(ruta)
    completo = titulo if not ruta else f"{titulo} · Fútbol Tico"
    cabeza = "".join(f'  <meta name="google-site-verification" content="{v}">\n' for v in VERIFICACION) if not ruta else ""
    if ruta.startswith("noticias"):  # las notas empiezan a bajar junto con los programas, no después
        cabeza += f'  <link rel="preload" as="fetch" crossorigin href="{raiz}{"../" if ingles_va else ""}js/noticias.json">\n'
    foto, alt = imagen(ruta, titulo)
    if datos and datos["@type"] != "WebSite":
        datos["image"] = foto
        datos["description"] = descripcion
    if datos and datos.get("url"):
        datos["url"] = url
    cabeza += (f'  <link rel="canonical" href="{url}">\n  <link rel="alternate" hreflang="es" href="{direccion(ruta, "es")}">\n  <link rel="alternate" hreflang="en" href="{direccion(ruta, "en")}">\n  <link rel="alternate" hreflang="x-default" href="{direccion(ruta, "es")}">\n'
               f'  <meta property="og:type" content="website">\n  <meta property="og:site_name" content="Fútbol Tico">\n  <meta property="og:locale" content="{"en_US" if ingles_va else "es_CR"}">\n  <meta property="og:locale:alternate" content="{"es_CR" if ingles_va else "en_US"}">\n'
               f'  <meta property="og:title" content="{e(completo)}">\n  <meta property="og:description" content="{e(descripcion)}">\n  <meta property="og:url" content="{url}">\n  <meta property="og:image" content="{foto}">\n'
               f'  <meta property="og:image:type" content="image/jpeg">\n  <meta property="og:image:width" content="1200">\n  <meta property="og:image:height" content="630">\n  <meta property="og:image:alt" content="{e(alt)}">\n'
               f'  <meta name="twitter:card" content="summary_large_image">\n  <meta name="twitter:title" content="{e(completo)}">\n  <meta name="twitter:description" content="{e(descripcion)}">\n  <meta name="twitter:image" content="{foto}">\n  <meta name="twitter:image:alt" content="{e(alt)}">\n')
    for bloque in filter(None, (datos, migas(ruta, titulo))):
        cabeza += f'  <script type="application/ld+json">{json.dumps(bloque, ensure_ascii=False).replace("<", chr(92) + "u003c")}</script>\n'
    escribir(("en/" if ingles_va else "") + (ruta + "/" if ruta else "") + "index.html", armar(raiz, completo, descripcion, cabeza, contenido, ruta))
    if mapa and not ingles_va:
        SITEMAP.append(ruta)


def armar(raiz, titulo, descripcion, cabeza, contenido, ruta=""):
    """raiz: de donde parten los enlaces, en el idioma de la página. Los archivos (css, js, img) cuelgan siempre de la raíz del sitio"""
    va = IDIO == "en"
    archivos = "/" if raiz.startswith("/") else raiz + "../" if va else raiz
    camino = ruta + "/" if ruta else ""
    valores = {"aviso": "<!-- Generada por generar_paginas.py desde plantilla.html: no editar a mano -->\n", "titulo": e(titulo), "descripcion": e(descripcion), "cabeza": cabeza, "contenido": contenido, "lang": "en" if va else "es-CR",
               "es": (raiz + "../" + camino if va and raiz != "/en/" else "/" if raiz == "/en/" else raiz + camino), "en": (raiz + camino if va else raiz + "en/" + camino),
               "frases": f'  <script defer src="{archivos}js/frases.js"></script>\n' if va else "",
               "marca_es": "" if va else ' aria-current="true"', "marca_en": ' aria-current="true"' if va else ""}
    base = PLANTILLA if not va else PLANTILLA_EN
    html = re.sub(r"\{\{(\w+)\}\}", lambda m: valores.get(m[1], m[0]), base)
    return html.replace("{{raiz}}", raiz).replace("{{archivos}}", archivos)


def escribir(archivo, texto):
    destino = RAIZ / archivo
    escritas[archivo] = True
    if not destino.exists() or destino.read_text(encoding="utf-8") != texto:
        destino.parent.mkdir(parents=True, exist_ok=True)
        with open(destino, "w", encoding="utf-8", newline="\n") as f:
            f.write(texto)


LOGO = "https://a.espncdn.com/i/teamlogos/soccer/500/{}.png"


def campeonatos(i, papel="campeon"):
    """Torneos de liga que ganó (o en los que fue subcampeón, con papel="sub"), del más nuevo al más viejo"""
    return [c for c in H["palmares"]["campeones"][::-1] if c[papel] == EN_PALMARES.get(i, corto(i))]


def torneo_largo(t):
    return re.sub(r"^([AICV])\. ", lambda m: {"A": "Apertura ", "C": "Clausura ", "I": "Invierno ", "V": "Verano "}[m[1]], t)


def hacer_clubes():
    """js/clubes.js: lo básico de cada club, para la galería y la cabecera. El resto lo baja la página de cada club"""
    d = {}
    for i in EQ:
        f = FICHAS.get(i) or {}
        x = {k: f[k] for k in ("archivo", "apodo", "ciudad", "provincia", "coord") if f.get(k)}
        if f.get("fundacion"):
            x["anio"] = f["fundacion"]["fecha"][:4]
        x["estadio"] = re.sub(r"^Estadio ", "", (f.get("estadio") or {}).get("nombre") or EQ[i]["estadio"] or "")
        x["titulos"] = len(campeonatos(i))
        x["trofeos"] = x["titulos"] + len(f.get("copas", []))
        d[i] = x
    filas = ",\n".join(f"  {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}" for k, v in d.items())
    escribir("js/clubes.js", "/* Generado por generar_paginas.py con clubes/*.json y js/historia.js: no editar a mano */\nconst CLUBES = {\n" + filas + "\n};\n")
    return d


def fecha_club(f):
    return fecha_larga(f).split(", ")[1] if len(f) > 4 else f


def lugar(c):
    return ", ".join(dict.fromkeys(x for x in (c.get("ciudad"), c.get("provincia")) if x))


def titulos_liga(n):
    return f"{n} {'título' if n == 1 else 'títulos'} de liga" if n else "Sin títulos de liga"


def temporada_club(i):
    """Las mismas cifras de temporadaClub() en js/equipos.js: así salen desde el primer dibujo"""
    r, g = next((r for r in TABLA if r["equipo"] == i), None), next((g for g in GOLES if g[2] == i), None)
    if not r:
        return ""
    letras = "".join(f'<i class="f-{x}">{x}</i>' for x in racha(i).split())
    cifras = [("Posición", f"{r['pos']}.º"), ("Puntos", r["pts"]), ("G · E · P", f"{r['pg']}·{r['pe']}·{r['pp']}"),
              ("Goles", f"<span>{r['gf']}<small>a favor</small></span> <span>{r['gc']}<small>en contra</small></span>"), ("Racha", f'<span class="forma">{letras}</span>')]
    gol = f"""<div class="ancho"><dt>Máximo goleador</dt><dd>{enlace("jugador/" + g[1], e(nombre_jugador(g[1])))} <small>{g[0]} {"gol" if g[0] == 1 else "goles"}</small></dd></div>""" if g else ""
    return seccion("Temporada actual", f'<dl class="cifras club-cifras">{"".join(f"<div><dt>{a}</dt><dd>{b}</dd></div>" for a, b in cifras)}{gol}</dl>')


def fuentes_club(f, *trozos):
    claves = dict.fromkeys(k for t in trozos for x in (t if isinstance(t, list) else [t]) if x for k in x.get("fuentes", []))
    xs = [f["fuentes"][k] for k in claves if k in f.get("fuentes", {})]
    return f'<p class="fuentes-club">Fuentes: {"; ".join(f"<a href={chr(34)}{e(x["url"])}{chr(34)} rel={chr(34)}noopener{chr(34)}>{e(x["medio"])}: {e(x["titulo"])}</a>" for x in xs)}.</p>' if xs else ""


def ficha_club(i):
    """Historia, palmarés, estadio e ídolos, con las mismas secciones que js/equipos.js"""
    f = FICHAS.get(i) or {}
    ul = lambda xs: f'<ul>{"".join(f"<li>{x}</li>" for x in xs)}</ul>' if xs else ""
    sub = lambda titulo, html: f"<h3>{titulo}</h3>{html}" if html else ""
    historia = ""
    if f.get("historia"):
        historia = ("".join(f"<p>{e(p)}</p>" for p in f["historia"][IDIO]) + (f'<p>{e(f["fundacion"]["nota"][IDIO])}</p>' if f.get("fundacion", {}).get("nota") else "")
                    + sub("Momentos clave", ul([f'<b>{h["anio"]}</b>: {e(h[IDIO])}' for h in f.get("hitos", [])])) + fuentes_club(f, f.get("fundacion"), f["historia"], f.get("hitos", [])))
    liga = lambda cs, rol, otro: ul([f'{e(torneo_largo(c["torneo"]))}. {rol}: {e(c[otro])}{" (" + e(c["final"]) + ")" if c["final"] else ""}' for c in cs])
    ganados, segundos = campeonatos(i), campeonatos(i, "sub")
    copas = lambda a: sorted((c for c in f.get("copas", []) if c["ambito"] == a), key=lambda c: -c["anio"])
    lista_copas = lambda cs: ul([f'{e(c["torneo"])} {c["anio"]}{", final ante " + e(c["rival"]) if c.get("rival") else ""}{" (" + e(c["marcador"]) + ")" if c.get("marcador") else ""}' for c in cs])
    palmares = (sub(titulos_liga(len(ganados)), liga(ganados, "Subcampeón", "sub")) + sub(f'{len(copas("nacional"))} copas nacionales', lista_copas(copas("nacional")))
                + sub(f'{len(copas("internacional"))} títulos internacionales', lista_copas(copas("internacional")))
                + sub(f'{len(segundos)} {"subcampeonato" if len(segundos) == 1 else "subcampeonatos"} de liga', liga(segundos, "Campeón", "campeon")))
    s = f.get("estadio") or {}
    estadio = f'<h3>{e(s["nombre"])}</h3><p>{e(s[IDIO])}</p>' + fuentes_club(f, s) if s.get("es") else ""
    idolos = (ul([f'<strong>{e(x["nombre"])}</strong>. {e(x[IDIO])}' for x in f.get("idolos", [])])
              + sub("Técnicos campeones de liga", ul([f'<strong>{e(x["nombre"])}</strong>: {", ".join(e(torneo_largo(t)) for t in x["titulos"])}' for x in f.get("entrenadores", [])])))
    return "".join(f'<section class="bloque" id="{k}"><h2 class="seccion">{t}</h2>{html}</section>' for k, t, html in
                   (("historia", "Historia", historia), ("palmares", "Palmarés", palmares), ("estadio", "El estadio", estadio), ("idolos", "Ídolos y récords", idolos)) if html)


def datos_equipo(i):
    x, f = EQ[i], FICHAS.get(i) or {}
    d = {"@context": "https://schema.org", "@type": "SportsTeam", "name": x["nombre"], "sport": "Fútbol", "url": f"{SITIO}equipo/{i}/", "logo": LOGO.format(i),
         "memberOf": {"@type": "SportsOrganization", "name": "Primera División de Costa Rica"}}
    otros = [t for t in (x["corto"], (f.get("apodo") or {}).get("es")) if t and t != x["nombre"]]
    if otros:
        d["alternateName"] = otros
    if f.get("fundacion"):
        d["foundingDate"] = f["fundacion"]["fecha"]
    if f.get("ciudad"):
        d["address"] = {"@type": "PostalAddress", "addressLocality": f["ciudad"], "addressRegion": f.get("provincia"), "addressCountry": "CR"}
    s = f.get("estadio") or {}
    if s.get("nombre") or x["estadio"]:
        d["location"] = {"@type": "StadiumOrArena", "name": s.get("nombre") or x["estadio"], "address": {"@type": "PostalAddress", "addressCountry": "CR"}}
        if s.get("capacidad"):
            d["location"]["maximumAttendeeCapacity"] = s["capacidad"]
    n = len(campeonatos(i))
    if n:
        d["award"] = f"{titulos_liga(n)} de Costa Rica"
    if f.get("wikipedia"):
        d["sameAs"] = f["wikipedia"]
    return d


def descripcion_club(i, basico):
    """Para el buscador: lo que distingue a cada club, sin pasar de unos 160 caracteres"""
    n = basico["titulos"]
    partes = [f"fundado en {basico['anio']}" if basico.get("anio") else "", titulos_liga(n) if n else "", basico["estadio"] and f"estadio {basico['estadio']}"]
    return f"{EQ[i]['nombre']}: {', '.join(t for t in partes if t)}. Historia, {'palmarés, ' if basico['trofeos'] else ''}ídolos, plantel y partidos del {TORNEO.replace('Torneo de ', '')}."


def descripcion_club_en(i, b):
    n = b["titulos"]
    partes = [f"founded in {b['anio']}" if b.get("anio") else "", f"{n} league {'title' if n == 1 else 'titles'}" if n else "", b["estadio"] and f"{b['estadio']} stadium"]
    return f"{EQ[i]['nombre']}: {', '.join(t for t in partes if t)}. History, {'honours, ' if b['trofeos'] else ''}legends, squad and matches."


def datos_jugador(i, j, h, q):
    """schema.org Person, solo con lo que dan las fuentes"""
    d = {"@context": "https://schema.org", "@type": "Person", "name": j["nombre"], "url": f"{SITIO}jugador/{i}/", "jobTitle": "Futbolista" if IDIO == "es" else "Footballer"}
    if q:
        d["memberOf"] = {"@type": "SportsTeam", "name": q["nombre"], "url": direccion("equipo/" + q["id"])}
    if h.get("nacio"):
        d["birthDate"] = h["nacio"]
    if j.get("pais") or h.get("pais"):
        d["nationality"] = j.get("pais") or h["pais"]
    if h.get("altura"):
        d["height"] = f"{h['altura']} cm"
    return d


def datos_partido(p):
    equipo = lambda i: {"@type": "SportsTeam", "name": EQ[i]["nombre"], "url": f"{SITIO}equipo/{i}/", "logo": LOGO.format(i)}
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
    html = (f'<header class="marcador pp"><h1>{e(duelo(p))}</h1><p class="m-datos"><span>{ronda}</span><span>{fecha_larga(p["fecha"])}{"" if fin(p) else ", " + e(p["hora"])}</span><span>{e(p["estadio"])}</span>{"<span>Árbitro: " + e(p["arbitro"]) + "</span>" if p.get("arbitro") else ""}</p>'
            + (f'<p class="canal">Dónde ver: <b>{e(canales(p))}</b></p>' if canales(p) else "")
            + (f'<p><strong>{CORTES[corte]}</strong></p>' if corte else "")
            + (f'<p>{p["penalesLocal"]}-{p["penalesVisita"]} en penales</p>' if p.get("penalesLocal") is not None else "") + "</header>")
    html += seccion("Goles", f'<ul>{"".join(goles)}</ul>' if goles else "")
    html += seccion("Estadísticas", estadisticas_html(p))
    al = p.get("alineaciones")
    if al:
        html += seccion("Alineaciones", "".join(f'<h3>{e(corto(p[k]))}</h3><p>{e(", ".join(nombre_jugador(j) for j in al[k]["titulares"]))}</p>' for k in ("local", "visita") if al[k]["titulares"]))
    anteriores = [q for q in PARTIDOS if fin(q) and q["fecha"] < p["fecha"] and {q["local"], q["visita"]} == {p["local"], p["visita"]}]
    html += seccion("Partidos anteriores del torneo", lista_partidos(anteriores))
    html += seccion("Historial desde 2010", lista_h([q for q in PASADOS if {q["local"], q["visita"]} == {p["local"], p["visita"]}][-5:][::-1]))
    cuando = f"{ronda} del {TORNEO}, {fecha_larga(p['fecha'])}"
    texto = f"{duelo(p)}. {cuando}. Goles, alineaciones, estadísticas e historial." if fin(p) else f"{duelo(p)}: {CORTES[corte].lower() if corte else 'hora, sede e historial'}. {cuando}{'' if corte else ', ' + p['hora']}.{' Dónde ver: ' + canales(p, False) + '.' if canales(p, False) else ''}"
    pagina(f"partido/{p['id']}", f"{duelo(p)}: {DETALLE['partido']}", texto, html, datos_partido(p),
           en=(f"{duelo(p)}: {DETALLE_EN['partido']}", f"{duelo(p)}. {ingles.t(ronda)}, {ingles.t(fecha_larga(p['fecha']))}. " + ("Goals, line-ups, stats and head to head." if fin(p) else f"{ingles.t(CORTES[corte])}. Venue and head to head." if corte else f"Kick-off {p['hora']} (Costa Rica), venue and head to head.")))


def hacer_calendarios():
    import calendario
    def datos(p):
        ida = [t for t in tandas if p["id"] in t and len(t) > 1]
        ronda = nombre_ronda(clave_ronda(p)) + ((", ida" if ida[0][0] == p["id"] else ", vuelta") if ida else "")
        tv = canales(p)
        marcador = f" {p['golesLocal']}-{p['golesVisita']} " if fin(p) else " vs "
        return {**{k: p[k] for k in ("id", "fecha", "local", "visita")}, "hora": "" if p.get("sinHora") else p["hora"], "lugar": p["estadio"], "aviso": aviso(p), "jugado": fin(p),
                "titulo": corto(p["local"]) + marcador + corto(p["visita"]), "url": f"{SITIO}partido/{p['id']}/",
                "detalle": "\n".join(filter(None, [f"Primera División de Costa Rica, {TORNEO}", ronda, f"Dónde ver: {tv}" if tv else "", f"{SITIO}partido/{p['id']}/"]))}
    tandas = []
    for fase in ("semifinal", "final"):
        grupos = {}
        for p in PARTIDOS:
            if p["fase"] == fase:
                grupos.setdefault(tuple(sorted((p["local"], p["visita"]))), []).append(p["id"])
        tandas += [ids[i:i + 2] for ids in grupos.values() for i in range(0, len(ids), 2)]
    n = calendario.escribir(list(map(datos, PARTIDOS)), {i: x["corto"] for i, x in EQ.items()})
    print(f"{n} calendarios")


# Una sola hoja de estilo: en el celular, cada archivo aparte retrasa el primer dibujo. El orden importa
ESTILOS = ["estilos", "estadisticas", "cancha", "noticias", "vivo", "agenda", "sofascore", "equipos", "extras", "logo", "movimiento"]


def unir_estilos():
    escribir("css/todo.css", "/* Generado por generar_paginas.py con las demás hojas de css/: no editar a mano */\n"
             + "".join((RAIZ / "css" / f"{n}.css").read_text(encoding="utf-8").strip() + "\n" for n in ESTILOS))


# Los programas del sitio van en dos archivos: uno con los datos, que cambia a cada rato, y otro con el código
JS_DATOS = ["datos", "fotos", "estadisticas-partidos", "estadisticas-jugadores", "probabilidades", "reglamento", "canales", "sofascore-enlaces", "clubes", "mapa", "paginas"]
JS_CODIGO = ["idioma", "estadisticas", "vistas-historia", "noticias", "vivo", "agenda", "sofascore", "simulador", "calendario", "equipos", "comparar", "mi-equipo", "buscar", "instalar", "app"]


def sin_comentarios(js):
    """Quita los comentarios que ocupan líneas enteras y la sangría: son para quien edita, no para quien visita"""
    js = re.sub(r"(?m)^[ ]*/\*(?:(?!\*/)[\s\S])*\*/[ ]*\n", "", js + "\n")
    return re.sub(r"(?m)^[ ]*//.*\n|^[ ]+", "", js).strip()


def unir_programas():
    """Los que se editan a mano ya se revisaron al leerlos; si canales.js está mal escrito, va vacío para no tumbar el sitio"""
    def texto(n):
        if n == "canales" and not CANALES:
            return "const CANALES = {};"
        return (RAIZ / "js" / f"{n}.js").read_text(encoding="utf-8").strip()
    for nombre, partes in (("todo-datos", JS_DATOS), ("todo", JS_CODIGO), ("todo-movimiento", ["movimiento"])):
        escribir(f"js/{nombre}.js", "/* Generado por generar_paginas.py con las demás partes de js/: no editar a mano */\n" + "".join(sin_comentarios(texto(n)) + "\n" for n in partes))


def main():
    global IDIO
    unir_estilos()
    escribir("js/probabilidades.js", f"/* Generado por generar_paginas.py con probabilidades.py: no editar a mano */\nconst PROBABILIDADES = {json.dumps({'veces': probabilidades.VECES, 'supone': 'Apertura' in TORNEO, 'clubes': PROB})};\n")
    for IDIO in ("es", "en"):
        paginas()
    IDIO = "es"
    unir_programas()
    cerrar()


def paginas():
    clubes = [r["equipo"] for r in TABLA] or list(EQ)
    proximos = [p for p in PARTIDOS if not fin(p) and p["estado"] != "en_vivo"]
    ultimos = [p for p in PARTIDOS if fin(p)][-5:][::-1]
    lista_g = lambda gs: f'<ol class="goleo-lista">{"".join("<li><span></span><span>" + enlace("jugador/" + i, e(nombre_jugador(i))) + " <small>" + e(corto(q)) + f"</small></span><b>{n}</b></li>" for n, i, q in gs)}</ol>'
    fija = lambda ruta, html, **k: pagina(ruta, *PAGINAS[ruta], html, en=PAGINAS_EN[ruta], **k)

    fija("", f'<h1 class="oculto">Fútbol Tico</h1>{seccion("Lo que se viene", lista_partidos(proximos[:5]))}{seccion("Tabla de posiciones", tabla_html())}{seccion("Últimos resultados", lista_partidos(ultimos))}{seccion("Noticias", titulares(cuantos=6))}{seccion("Los romperredes", lista_g(GOLES[:5]))}',
         datos={"@context": "https://schema.org", "@type": "WebSite", "name": "Fútbol Tico", "url": SITIO, "inLanguage": "en" if IDIO == "en" else "es-CR"})
    # El mismo encabezado que escribe app.js (tituloTabla): si cambia al abrir, el navegador lo cuenta como una carga tardía
    regular = [p for p in PARTIDOS if p["fase"] == "regular"]
    t = D["torneo"]
    fija("tabla", cabecera("Así quedó la tabla" if regular and all(map(fin, regular)) else "Así va la tabla", f"Fase regular: {t['jornadas']} jornadas. Los primeros {t['clasifican']} pasan a semifinales." if t.get("jornadas") else "") + tabla_html())
    fija("tabla/acumulada", cabecera("La lucha por no descender", PAGINAS["tabla/acumulada"][1]) + tabla_html(tabla_acumulada(), "acumulada"))
    fija("tabla/local", cabecera("Los mejores en casa", PAGINAS["tabla/local"][1]) + tabla_html(tabla_de("local"), "local"))
    fija("tabla/visita", cabecera("Los mejores de visita", PAGINAS["tabla/visita"][1]) + tabla_html(tabla_de("visita"), "visita"))
    ics = lambda a, t: f'<li><a href="{SITIO.replace("https", "webcal")}calendario/{a}.ics">{e(t)}</a></li>'
    fija("calendario", cabecera("Los partidos en tu calendario", PAGINAS["calendario"][1]) + f'<ul>{ics("liga", "Todos los partidos")}{"".join(ics(i, EQ[i]["corto"]) for i in clubes)}</ul>')
    if IDIO == "es":
        try:
            hacer_calendarios()
        except Exception as error:  # un fallo aquí no frena las páginas
            print(f"::warning::No se pudieron escribir los calendarios: {error}")
    fija("simulador", cabecera("¿Y si…?", PAGINAS["simulador"][1], "Simulador") + seccion("Partidos que faltan", lista_partidos(proximos)))
    fija("noticias", cabecera("Noticias", "", "Fútbol de Costa Rica") + titulares(cuantos=30))
    basicos = hacer_clubes()
    en_orden = sorted(EQ, key=lambda i: normalize("NFD", corto(i)))
    fija("equipos", cabecera(f"Los {len(EQ)} de Primera", "Elige un club para conocer su temporada, su historia y su plantel.")
         + f'<ul class="clubes">{"".join("<li>" + enlace("equipo/" + i, escudo(i, 340, "xl") + f"<strong>{e(corto(i))}</strong> " + "".join(f"<span>{e(t)}</span> " for t in ((b.get("apodo") or {}).get(IDIO), lugar(b), "Fundado en " + b["anio"] if b.get("anio") else "", b["estadio"], titulos_liga(b["titulos"])) if t), "club") + "</li>" for i in en_orden for b in [basicos[i]])}</ul>')

    por_ciudad = {}
    for i in en_orden:
        por_ciudad.setdefault(lugar(basicos[i]), []).append(i)
    fija("equipos/mapa", cabecera("Dónde juega cada uno", "Toca un escudo para abrir la página del club.") + f'<ul>{"".join(f"<li><strong>{e(c)}</strong>: " + ", ".join(enlace("equipo/" + i, e(corto(i))) for i in xs) + "</li>" for c, xs in por_ciudad.items())}</ul>')
    fija("equipos/comparar", cabecera("Frente a frente", "Elige dos equipos y míralos lado a lado.") + tabla_html() + seccion("Cara a cara desde 2010", duelos()))

    # Partidos por ronda
    rondas = {}
    for p in PARTIDOS:
        rondas.setdefault(clave_ronda(p), []).append(p)
    orden = lambda k: int(k[1:]) if re.fullmatch(r"j\d+", k) else {"cuartos": 100, "semifinal": 101, "final": 102, "granfinal": 103}.get(k, 104)
    claves = sorted(rondas, key=orden)
    fija("partidos/fechas", cabecera("Todos los partidos", PAGINAS["partidos/fechas"][1]) + seccion("Por jugar", lista_partidos(proximos)) + seccion("Jugados", lista_partidos([p for p in PARTIDOS if fin(p)][::-1])))
    fija("partidos/cuadro", cabecera("El camino al título", PAGINAS["partidos/cuadro"][1]) + "".join(seccion(nombre_ronda(k), lista_partidos(rondas[k])) for k in ("semifinal", "final", "granfinal") if k in rondas))
    menu = f'<ul>{"".join("<li>" + enlace("partidos/" + k, nombre_ronda(k)) + "</li>" for k in claves)}</ul>'
    actual = next((k for k in claves if not all(map(fin, rondas[k]))), claves[-1] if claves else "")
    fija("partidos", cabecera(nombre_ronda(actual) if actual else "Partidos") + lista_partidos(rondas.get(actual, [])) + seccion("Todas las rondas", menu))
    for k in claves:
        n = nombre_ronda(k)
        pagina(f"partidos/{k}", f"{n}: {DETALLE['partidos']}", f"{n} del {TORNEO} de Costa Rica: {'; '.join(duelo(p) for p in rondas[k])}.", cabecera(n) + lista_partidos(rondas[k]),
               en=(f"{ingles.t(n)}: {DETALLE_EN['partidos']}", f"{ingles.t(n)} of Costa Rica's {TORNEO.replace('Torneo de ', '')}: {'; '.join(duelo(p) for p in rondas[k])}."))
    for p in PARTIDOS:
        hacer_partido(p)

    # Estadísticas y jugadores
    fija("estadisticas", cabecera("Los romperredes", PAGINAS["estadisticas"][1]) + lista_g(GOLES[:20]))
    fija("estadisticas/jugadores", cabecera("Jugador por jugador") + lista_g(GOLES[:40]))
    fija("estadisticas/equipos", cabecera("Los equipos, en números") + tabla_html())
    goles = {i: (n, q) for n, i, q in GOLES}
    vistos = set(goles) | {j for p in PARTIDOS for lado in (p.get("alineaciones") or {}).values() for j in lado["titulares"] + lado["suplentes"]}
    for i, j in JUG.items():
        q = EQ.get(j.get("equipo")) or EQ.get(goles.get(i, (0, ""))[1])
        n = goles.get(i, (0,))[0]
        marca = f"{n} {'gol' if n == 1 else 'goles'} en el {TORNEO}"
        club = f" ({q['corto']})" if q else ""
        h = H["fichas"].get(i) or {}
        detalle = [PUESTOS.get(j.get("posicion")), f"Dorsal {j['dorsal']}" if j.get("dorsal") else "", f"Nació el {fecha_larga(h['nacio']).split(', ')[1]}" if h.get("nacio") else "", j.get("pais") or h.get("pais"), f"{h['altura']} cm" if h.get("altura") else ""]
        suyos = [p for p in PARTIDOS if any(x["tipo"] == "gol" and x.get("jugador") == i and not x.get("autogol") for x in p["eventos"])]
        igual = f" ({corto(j['equipo'])})" if sum(x["nombre"] == j["nombre"] for x in JUG.values()) > 1 else ""  # como en tituloPagina() de js/app.js
        pagina(f"jugador/{i}", f"{j['nombre']}{igual}: {DETALLE['jugador']}", f"{j['nombre']}{club}: {marca if n else 'partidos, trayectoria'} y estadísticas en la Primera División de Costa Rica.",
               cabecera(j["nombre"], marca if n else "", q["nombre"] if q else "") + (f"<p>{enlace('equipo/' + q['id'], 'Ver ' + e(q['nombre']))}</p>" if q else "")
               + f'<ul>{"".join(f"<li>{e(str(t))}</li>" for t in detalle if t)}</ul>' + seccion("Partidos en los que marcó", lista_partidos(suyos)), datos_jugador(i, j, h, q), mapa=i in vistos,
               en=(f"{j['nombre']}{igual}: {DETALLE_EN['jugador']}", f"{j['nombre']}{club}: {ingles.t(marca) if n else 'matches, career'} and stats in Costa Rica's Primera División."))

    # Equipos
    puestos = {r["equipo"]: r for r in TABLA}
    for i in EQ:
        r, n = puestos.get(i), EQ[i]["nombre"]
        donde = f"{r['pos']}.º en la fase regular con {r['pts']} puntos" if r else "Primera División de Costa Rica"
        plantel = [k for k, j in JUG.items() if j.get("equipo") == i]
        pagina(f"equipo/{i}", f"{corto(i)}: {DETALLE['equipo'] if basicos[i]['trofeos'] else 'historia, plantel y partidos'}", descripcion_club(i, basicos[i]),
               cabecera(n, donde, ", ".join(t for t in (lugar(FICHAS.get(i) or {}), basicos[i]["estadio"], "fundado en " + basicos[i]["anio"] if basicos[i].get("anio") else "") if t))
               + temporada_club(i) + seccion("Partidos", lista_partidos([p for p in PARTIDOS if i in (p["local"], p["visita"])])) + ficha_club(i)
               + seccion("Plantel", f'<ul>{"".join("<li>" + enlace("jugador/" + k, e(JUG[k]["nombre"])) + "</li>" for k in plantel)}</ul>' if plantel else "") + seccion("Noticias", titulares(i, 6)), datos_equipo(i),
               en=(f"{corto(i)}: {DETALLE_EN['equipo'] if basicos[i]['trofeos'] else 'history, squad and matches'}", descripcion_club_en(i, basicos[i])))
        c = EQ[i]["corto"]
        pagina(f"noticias/{i}", f"Noticias de {c}", f"Los titulares más recientes de {n}, reunidos de los medios de Costa Rica.", cabecera(f"Noticias de {c}", "", "Fútbol de Costa Rica") + titulares(i),
               en=(f"{c} news", f"The latest headlines about {n}, gathered from Costa Rican outlets."))

    # Historia
    campeones = H["palmares"]["campeones"][::-1]
    largo = lambda t: re.sub(r"^([AICV])\. ", lambda m: {"A": "Apertura ", "C": "Clausura ", "I": "Invierno ", "V": "Verano "}[m[1]], t)
    fija("historia", cabecera("Los campeones", "", "Desde 1921") + f'<ul>{"".join(f"<li>{e(largo(c["torneo"]))}: <strong>{e(c["campeon"])}</strong>{", subcampeón " + e(c["sub"]) if c["sub"] else ""}</li>" for c in campeones)}</ul>')
    fija("historia/records", cabecera("Récords", "", "Toda la historia") + f'<ol>{"".join(f"<li>{e(g["nombre"])}: {g["goles"]} goles</li>" for g in H["palmares"]["goleadores"][:10])}</ol>'
         + seccion("Más partidos jugados", f'<ol>{"".join(f"<li>{e(g["nombre"])}: {g["pj"]} partidos</li>" for g in H["palmares"]["juegos"][:10])}</ol>')
         + seccion("Tabla de todos los tiempos", f'<ol>{"".join(f"<li>{e(g["equipo"])}: {g["pts"]} puntos, {g["titulos"]} {'título' if g['titulos'] == 1 else 'títulos'}</li>" for g in H["palmares"]["acumulada"][:15])}</ol>'))
    torneos = [t for t in H["torneos"]][::-1]
    ruta_t = lambda t: "historia/torneos/" + t.lower().replace(" ", "-")
    fija("historia/torneos", cabecera("Torneos desde 2010", "", "") + f'<ul>{"".join("<li>" + enlace(ruta_t(t), e(t)) + "</li>" for t in torneos)}</ul>')
    for t in torneos:
        c = next((x for x in campeones if largo(x["torneo"]) == t), None)
        texto = f"Campeón: {c['campeon']}. Subcampeón: {c['sub']}. Goleador: {c['goleador']}, {c['goles']} goles." if c else "Torneo en curso."
        pagina(ruta_t(t), f"{t}: {DETALLE['historia']}", f"{t} de Costa Rica. {texto} Posiciones y resultados.", cabecera(t, texto, "Torneos desde 2010")
               + seccion("Fase regular", tabla_torneo(t) if c else tabla_html()) + seccion("Eliminatorias", lista_h([p for p in PASADOS if p["torneo"] == t and p["fase"] != "regular"][::-1], False)),
               en=(f"{t}: {DETALLE_EN['historia']}", f"Costa Rica's {t}. {ingles.t(texto) if not c else f'Champion: {c["campeon"]}. Runner-up: {c["sub"]}. Top scorer: {c["goleador"]}, {c["goles"]} goals.'} Standings and results."))
    fija("historia/duelos", cabecera("Cara a cara", PAGINAS["historia/duelos"][1], "Desde 2010") + duelos())

    # Dirección que no existe. Puede abrirse a cualquier profundidad, así que parte de la raíz del sitio
    perdida = cabecera("Ese balón se fue afuera", "No encontramos esa página. Prueba con una de estas:", "") + f'<ul>{"".join(f"<li>{enlace(a, t)}</li>" for a, t in (("partidos", "Partidos"), ("tabla", "Tabla"), ("noticias", "Noticias"), ("equipos", "Equipos")))}</ul>'
    titulo, texto = ("No encontramos esa página", "Esta dirección no existe en Fútbol Tico.") if IDIO == "es" else ("Page not found", "This address does not exist on Fútbol Tico.")
    escribir("404.html" if IDIO == "es" else "en/404.html", armar("/" if IDIO == "es" else "/en/", f"{titulo} · Fútbol Tico", texto, '  <meta name="robots" content="noindex">\n', perdida if IDIO == "es" else ingles.html(perdida)))


def cerrar():
    """Mapa del sitio y limpieza, cuando ya están las páginas de los dos idiomas"""
    otros = lambda q: "".join(f'<xhtml:link rel="alternate" hreflang="{i}" href="{direccion(q, i)}"/>' for i in ("es", "en"))
    escribir("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<!-- Generado por generar_paginas.py -->\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
             + "".join(f"  <url><loc>{direccion(q, i)}</loc>{otros(q)}</url>\n" for i in ("es", "en") for q in SITEMAP) + "</urlset>\n")
    escribir("robots.txt", f"User-agent: *\nAllow: /\n\nSitemap: {SITIO}sitemap.xml\n")

    # Lo que ya no existe (por ejemplo, al cambiar de torneo)
    for carpeta in CARPETAS:
        for viejo in (RAIZ / carpeta).rglob("index.html"):
            if viejo.relative_to(RAIZ).as_posix() not in escritas:
                viejo.unlink()
                if not any(viejo.parent.iterdir()):
                    shutil.rmtree(viejo.parent)
    print(f"{len(escritas)} archivos, {len(SITEMAP)} direcciones por idioma en el mapa del sitio")


if __name__ == "__main__":
    main()
