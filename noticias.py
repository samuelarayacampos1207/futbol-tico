"""Junta los titulares del fútbol tico y los guarda en js/noticias.json.

Lee los canales públicos (RSS, mapas de noticias y la API de ESPN) de cada medio.
Guarda solo titular, enlace, medio, hora, clubes mencionados y la dirección de la imagen
de vista previa que el propio medio ofrece para compartir (og:image); no copia textos ni fotos.
Anota qué canal dan los medios para cada partido por jugarse.
También avisa si varios medios informan que un partido se suspendió o está en duda.
Si un medio falla, se conservan sus noticias anteriores y se sigue con los demás.

Uso:  python noticias.py
"""
import concurrent.futures
import datetime as dt
import email.utils
import html
import json
import os
import pathlib
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request

SALIDA = pathlib.Path(__file__).parent / "js" / "noticias.json"
DIAS, MAXIMO = 14, 400
UTC = dt.timezone.utc
AHORA = dt.datetime.now(UTC)

# tipo: rss | mapa (sitemap de noticias) | espn
# solo: la URL debe contener ese texto | general: el medio cubre de todo y el filtro es más estricto
# oficial: web de un club (todo lo que publica es suyo) | desfase: horas a sumar si el medio da mal la zona horaria
FUENTES = [
    {"id": "nacion", "nombre": "La Nación", "web": "nacion.com", "tipo": "rss",
     "url": "https://www.nacion.com/arc/outboundfeeds/rss/category/puro-deporte/?outputType=xml"},
    {"id": "teja", "nombre": "La Teja", "web": "lateja.cr", "tipo": "rss",
     "url": "https://www.lateja.cr/arc/outboundfeeds/rss/category/deportes/?outputType=xml"},
    {"id": "crhoy", "nombre": "CRHoy", "web": "crhoy.com", "tipo": "mapa", "solo": "/deportes/", "desfase": 6,
     "url": "https://crhoy.com/sitemaps/sitemap-news.xml"},
    {"id": "repretel", "nombre": "Repretel", "web": "repretel.com", "tipo": "rss",
     "url": "https://www.repretel.com/category/deportes/feed/"},
    {"id": "everardo", "nombre": "Everardo Herrera", "web": "everardoherrera.com", "tipo": "rss",
     "url": "https://everardoherrera.com/index.php?format=feed&type=rss"},
    {"id": "extra", "nombre": "Diario Extra", "web": "diarioextra.com", "tipo": "rss",
     "url": "https://www.diarioextra.com/categoria/deportes/feed"},
    {"id": "mundo", "nombre": "El Mundo CR", "web": "elmundo.cr", "tipo": "rss",
     "url": "https://elmundo.cr/deportes/feed/"},
    {"id": "fca", "nombre": "Fútbol Centroamérica", "web": "futbolcentroamerica.com", "tipo": "mapa", "general": True,
     "url": "https://futbolcentroamerica.com/sitemaps/sitemap-news.xml"},
    {"id": "amprensa", "nombre": "AM Prensa", "web": "amprensa.com", "tipo": "rss", "general": True,
     "url": "https://amprensa.com/feed/"},
    {"id": "observador", "nombre": "El Observador", "web": "observador.cr", "tipo": "rss", "general": True,
     "url": "https://observador.cr/feed/"},
    {"id": "republica", "nombre": "La República", "web": "larepublica.net", "tipo": "rss", "general": True,
     "url": "https://www.larepublica.net/feeds/feed.rss"},
    {"id": "espn", "nombre": "ESPN", "web": "espn.co.cr", "tipo": "espn",
     "url": "https://site.api.espn.com/apis/site/v2/sports/soccer/crc.1/news?limit=50&lang=es&region=cr"},
    {"id": "lda", "nombre": "Alajuelense (oficial)", "web": "lda.cr", "tipo": "rss", "oficial": "2057",
     "url": "https://www.lda.cr/feed/"},
]

# Canal oficial de FUTV: sube el resumen de cada partido ("Resumen: A 1-0 B / Semifinal ida / ...")
CANAL = "https://www.youtube.com/feeds/videos.xml?channel_id=UCAb1ZnVRP06U1iNEgN4POXw"

# Nombres con los que la prensa llama a cada club (sin tildes, en minúscula).
# "seguro" identifica al club por sí solo; "dudoso" también es un lugar u otro equipo
# y solo cuenta cuando la noticia habla claramente de fútbol.
CLUBES = {
    "858": (r"saprissa|saprissistas?|morados?|monstruo morado", r""),
    "2057": (r"alajuelense|liguistas?|rojinegr[oa]s?|manudos?|lda", r"la liga(?! de| promerica| espanola| mx| menor| ascenso)"),
    "862": (r"herediano|florenses?|rojiamarill[oa]s?", r""),
    "7239": (r"cartagines|brumos[oa]s?|blanquiazul(?:es)?", r""),
    "859": (r"ad san carlos|asociacion deportiva san carlos|toros del norte|norten[oa]s", r"(?<!inter )(?<!inter de )san carlos"),
    "131790": (r"inter (?:de )?san carlos|inter sc", r""),
    "7237": (r"puntarenas fc|chuchequer[oa]s?", r"puntarenas|porten[oa]s"),
    "132447": (r"escorpiones(?: de)? belen|escorpiones|belen fc", r"belen"),
    "7234": (r"municipal perez zeledon|guerreros del sur", r"perez zeledon|generalen[oa]s"),
    "sporting": (r"sporting (?:fc|san jose)", r"sporting(?! (?:de )?(?:lisboa|cp|gijon|kansas|cristal|portugal))"),
}
TICO = (r"unafut|fedefutbol|liga promerica|liga de ascenso|segunda division|la sele|la tricolor|seleccion (?:nacional|de costa rica|mayor|femenina)"
        r"|futbol (?:nacional|tico|costarricense|femenino)|legionari[oa]s?|keylor navas|copa centroamericana|recopa|comision de arbitraje"
        r"|joseph joseph|medford|futbolistas? (?:tic[oa]|costarricense)s?|primera division de costa rica")
FUTBOL = (r"futbol\w*|gol(?:es|eador\w*|azo\w*)?|penal(?:es)?|arbitr\w+|var|semifinal\w*|finalistas?|porter[oa]s?|delanter[oa]s?|defens(?:a|or)\w*"
          r"|entrenador\w*|tecnico|dt|estadio|torneo|apertura|clausura|liga|clasico|jugador\w*|fichaje\w*|refuerzo\w*|partido|gran final|la final|alineacion\w*")
OTROS = (r"ciclis\w+|vuelta a costa rica|baloncesto|basquet\w*|nba|nfl|beisbol|mlb|voleibol|surf\w*|tenis|ajedrez|boxeo|boxeador\w*|mma|ufc"
         r"|atlet(?:ismo|as?)|natacion|nadador\w*|maraton\w*|triatlon|formula 1|f1|motociclis\w+|rally|futbol americano|esgrima|gimnasia|karate|taekwondo|judo|patinaje|padel")

PROMO = r"apuestas?|apostar|casinos?|cuotas|pronosticos? deportivos?|codigo promocional"


def normal(t):
    t = unicodedata.normalize("NFD", t.lower())
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9 ]", " ", "".join(c for c in t if not unicodedata.combining(c))))


def hay(patron, t):
    return bool(patron) and re.search(rf"\b(?:{patron})\b", t) is not None


def cargar_datos():
    """Identificador real de Sporting y nombres completos de la plantilla, desde js/datos.js."""
    t = (SALIDA.parent / "datos.js").read_text(encoding="utf-8")
    d = json.loads(t[t.index("{"):t.rindex("}") + 1])
    sporting = next((e["id"] for e in d["equipos"] if "sporting" in e["nombre"].lower()), None)
    clubes = {(sporting if k == "sporting" else k): v for k, v in CLUBES.items()}
    actuales = {e["id"] for e in d["equipos"]}
    jugadores = {normal(j["nombre"]).strip(): j["equipo"] for j in d["jugadores"].values() if len(j["nombre"].split()) >= 2}
    return {k: v for k, v in clubes.items() if k in actuales}, jugadores, d["partidos"]


def clasificar(titulo, extra, f, clubes, jugadores):
    """Clubes mencionados en el titular, o None si no es fútbol tico."""
    t, todo = normal(titulo), normal(titulo + " " + extra)
    es_futbol = hay(FUTBOL, todo)
    en = lambda x: [k for k, (seguro, dudoso) in clubes.items() if hay(seguro, x) or (es_futbol and hay(dudoso, x))]
    mios = en(t)
    if f.get("oficial"):
        return list(dict.fromkeys([f["oficial"]] + mios))
    for nombre, eq in jugadores.items():
        if eq not in mios and f" {nombre} " in f" {t} ":
            mios.append(eq)
    if hay(PROMO, t):
        return None
    if hay(OTROS, t) and not hay(r"futbol(?! americano)", t):
        return None
    if f.get("general"):
        fuerte = any(hay(s, todo) for s, _ in clubes.values()) or hay(TICO, todo)
        return mios if fuerte and es_futbol else None
    if f["tipo"] == "espn" or mios or en(todo) or hay(TICO, todo):
        return mios
    return None


AGENTE = {"User-Agent": "Mozilla/5.0 (compatible; FutbolTico/1.0; lector RSS)"}


def bajar(u, tope=8_000_000, espera=30):
    p = urllib.request.Request(u, headers=AGENTE)
    with urllib.request.urlopen(p, timeout=espera) as r:
        return r.read(tope).decode("utf-8", "replace")


def limpio(t):
    t = re.sub(r"<!\[CDATA\[(.*?)\]\]>", r"\1", t or "", flags=re.S)
    t = html.unescape(html.unescape(t))
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", t)).strip()


def campo(bloque, nombre):
    m = re.search(rf"<{nombre}(?:\s[^>]*)?>(.*?)</{nombre}>", bloque, re.S)
    return limpio(m.group(1)) if m else ""


def a_fecha(t):
    try:
        f = dt.datetime.fromisoformat(t.replace("Z", "+00:00"))
    except ValueError:
        f = email.utils.parsedate_to_datetime(t)
    return (f if f.tzinfo else f.replace(tzinfo=UTC)).astimezone(UTC)


FOTOS_ESPN = {}  # enlace -> imagen: ESPN la da en su canal, sin abrir la nota


def leer(f):
    """Devuelve [(titular, enlace, fecha, texto de apoyo para clasificar)]."""
    t = bajar(f["url"])
    if f["tipo"] == "espn":
        for a in json.loads(t)["articles"]:
            fotos = [i["url"] for i in a.get("images", []) if str(i.get("url", "")).startswith(("https://a.espncdn.com/photo/", "https://espnmedia-cdn.akamaized.net/"))]
            if fotos and a.get("links", {}).get("web"):
                FOTOS_ESPN[a["links"]["web"]["href"]] = (
                    "https://a.espncdn.com/combiner/i?img=" + urllib.parse.urlparse(fotos[0]).path + "&w=720&h=405" if "/photo/" in fotos[0] else fotos[0])
        return [(a["headline"], a["links"]["web"]["href"], a["published"], a.get("description", ""))
                for a in json.loads(t)["articles"] if a.get("links", {}).get("web")]
    if f["tipo"] == "mapa":
        return [(campo(b, "news:title"), campo(b, "loc"), campo(b, "news:publication_date"),
                 campo(b, "news:keywords") + " " + re.sub(r"[-/]", " ", urllib.parse.urlparse(campo(b, "loc")).path))
                for b in re.findall(r"<url>.*?</url>", t, re.S)]
    return [(campo(b, "title"), campo(b, "link"), campo(b, "pubDate"),
             " ".join(map(limpio, re.findall(r"<category[^>]*>(.*?)</category>", b, re.S))) + " " + campo(b, "description")[:400])
            for b in re.findall(r"<item[ >].*?</item>", t, re.S)]


def recoger(f, clubes, jugadores):
    filas, salen = leer(f), []
    if not filas:
        raise ValueError("el canal llegó vacío")
    for titulo, url, fecha, extra in filas:
        titulo = re.sub(rf"\s*[|–-]\s*(?:{re.escape(f['nombre'])}|CR ?Hoy)\s*$", "", titulo, flags=re.I)
        host = urllib.parse.urlparse(url)
        # Solo enlaces web que de verdad lleven al medio
        if not titulo or host.scheme not in ("http", "https") or not re.search(rf"(?:^|\.){re.escape(f['web'])}(?:\.\w\w)?$", host.netloc):
            continue
        if f.get("solo") and f["solo"] not in url:
            continue
        try:
            d = a_fecha(fecha)
        except (TypeError, ValueError):
            continue
        corregida = d + dt.timedelta(hours=f.get("desfase", 0))
        d = min(corregida if corregida <= AHORA + dt.timedelta(minutes=15) else d, AHORA)
        if d < AHORA - dt.timedelta(days=DIAS):
            continue
        eqs = clasificar(titulo, extra, f, clubes, jugadores)
        if eqs is not None:
            salen.append({"t": titulo, "u": url, "f": f["id"], "d": d.strftime("%Y-%m-%dT%H:%M:%SZ"), "e": eqs})
    return len(filas), salen


def buscar_resumenes(clubes, partidos, previos):
    """Une cada resumen de FUTV con su partido: mismos equipos, en orden, y subido hasta 3 días después."""
    salen = {k: v for k, v in previos.items() if k in {p["id"] for p in partidos}}
    for b in re.findall(r"<entry>.*?</entry>", bajar(CANAL), re.S):
        titulo, vid = campo(b, "media:title"), campo(b, "yt:videoId")
        t = normal(titulo)
        tipo = "id" if t.startswith("resumen") else "penales" if t.startswith("penales") else None
        if not tipo or not re.fullmatch(r"[\w-]{11}", vid) or hay(r"femenin[oa]|menor|futsal|premier|ascenso|reservas?|u ?\d\d", t):
            continue
        lugar = {}
        for k, (seguro, dudoso) in clubes.items():
            m = re.search(rf"\b(?:{'|'.join(x for x in (seguro, dudoso) if x)})\b", t)
            if m:
                lugar[k] = m.start()
        if "131790" in lugar and "859" in lugar and lugar["859"] <= lugar["131790"] + 15 and lugar["859"] > lugar["131790"]:
            del lugar["859"]
        orden = sorted(lugar, key=lugar.get)
        if len(orden) != 2:
            continue
        subido = a_fecha(campo(b, "published"))
        for p in partidos:
            inicio = dt.datetime.fromisoformat(f"{p['fecha']}T{p['hora']}:00-06:00")
            if [p["local"], p["visita"]] == orden and dt.timedelta(hours=1) < subido - inicio < dt.timedelta(days=3):
                salen.setdefault(p["id"], {}).setdefault(tipo, vid)
    return salen


# ---------- imagen de vista previa ----------
FOTOS_POR_MEDIO = int(os.environ.get("FOTOS_POR_MEDIO", 8))  # por pasada; lo que falte se completa en la siguiente
PESO_MAXIMO = 700_000


def meta(t, nombre):
    for m in re.findall(r"<meta\s[^>]*>", t):
        if re.search(rf"""(?:property|name)=["']{nombre}["']""", m):
            c = re.search(r"""content=(?:"([^"]*)"|'([^']*)')""", m)
            return html.unescape(c.group(1) or c.group(2) or "").strip() if c else ""
    return ""


def pesa(u):
    """Tamaño en bytes si la dirección responde con una imagen; None si no sirve."""
    try:
        with urllib.request.urlopen(urllib.request.Request(u, headers=AGENTE, method="HEAD"), timeout=12) as r:
            tipo = r.headers.get("Content-Type", "")
            return int(r.headers.get("Content-Length") or 0) if tipo.startswith(("image/", "application/octet-stream")) else None
    except (OSError, ValueError):
        return None


def aligerar(u, ancho, alto):
    """Pide una versión de unos 720 px cuando el medio la ofrece; "" si solo hay una imagen muy pesada."""
    if "/resizer/v2/" in u:  # La Nación y La Teja
        return re.sub(r"([?&])width=\d+", r"\1width=720", u)
    if "/media-library/" in u:  # La República
        return re.sub(r"&height=\d+", "&height=405", re.sub(r"([?&])width=\d+", r"\1width=720", re.sub(r"&coordinates=[^&]*", "", u)))
    if "/combiner/i?" in u:  # ESPN
        return u + "&w=720&h=405"
    m = re.fullmatch(r"(https://\S+/wp-content/uploads/\S+?)(\.(?:jpe?g|png|webp))", u, re.I)
    if m and ancho > 768 and alto:  # WordPress guarda una copia de 768 px
        menor = f"{m[1]}-768x{round(768 * alto / ancho)}{m[2]}"
        if pesa(menor) is not None:
            return menor
    peso = pesa(u)
    return u if peso is not None and peso <= PESO_MAXIMO else ""


def buscar_fotos(notas):
    """Completa n["i"] de las notas de un mismo medio, una por una para no cargar su servidor."""
    inicio = time.monotonic()
    for n in notas[:FOTOS_POR_MEDIO]:
        if time.monotonic() - inicio > 75:  # un medio lento no retrasa los titulares
            return
        try:
            t = bajar(n["u"], 600_000, 15)
            num = lambda x: int(re.sub(r"\D", "", meta(t, x)) or 0)
            u = urllib.parse.urljoin(n["u"], meta(t, "og:image"))
            n["i"] = aligerar(u, num("og:image:width"), num("og:image:height")) if meta(t, "og:image").strip() and u.startswith("https://") else ""
            n.pop("x", None)
        except urllib.error.HTTPError as e:
            if e.code == 429:  # pide ir más despacio: se sigue en la próxima pasada
                return
            n["x"] = n.get("x", 0) + 1
        except (OSError, ValueError):
            n["x"] = n.get("x", 0) + 1
        time.sleep(0.6)


def poner_fotos(lista):
    por_medio = {}
    for n in lista:
        if not n.get("i") and n["u"] in FOTOS_ESPN:
            n["i"] = FOTOS_ESPN[n["u"]]
        if "i" not in n and n.get("x", 0) < 3:
            por_medio.setdefault(n["f"], []).append(n)
    if por_medio:
        with concurrent.futures.ThreadPoolExecutor(len(por_medio)) as pool:
            list(pool.map(buscar_fotos, por_medio.values()))
    usos = {}
    for n in lista:
        if n.get("i"):
            usos[n["i"]] = usos.get(n["i"], 0) + 1
    for n in lista:  # una imagen repetida en muchas notas es un logotipo, no la foto de la noticia
        if usos.get(n.get("i"), 0) > 4:
            n["i"] = ""


# ---------- partidos suspendidos o en duda, según la prensa ----------
JUEGO = r"(?:final|semifinal|partido|juego|encuentro|duelo|ida|vuelta)"
ENLACE = r"(?:\s(?:la|el|de|del|ida|vuelta|gran|partido|juego|oficialmente))*"
VERBOS = {"suspendido": r"suspen(?:de|den|dio|dieron|dida|dido|sion)", "aplazado": r"(?:aplaza(?:n|da|do|ron)?|aplazo|aplazamiento|posterga(?:n|da|do|cion)?|postergo)",
          "cancelado": r"cancel(?:a|an|o|aron|ada|ado|acion)"}
PARTICIPIOS = {"suspendido": r"suspendid[oa]", "aplazado": r"(?:aplazad|postergad)[oa]", "cancelado": r"cancelad[oa]"}
CORTES = {k: rf"\b{VERBOS[k]}{ENLACE}\s{JUEGO}\b|\b{JUEGO}(?:\s\w+){{0,6}}\s(?:queda|quedo|fue|esta|es|sera)\s{PARTICIPIOS[k]}\b" for k in VERBOS}
POSIBLE = (r"\b(?:suspender|aplazar|postergar|cancelar)(?:ia|ian)?\b"
           r"|\b(?:peligra|limbo|en vilo)\b|\b(?:final|partido)\sen\sduda\b|\bapela\w*|\bimpugna\w*|alineacion indebida")
NIEGA = r"\bno (?:se )?(?:suspen|aplaz|cancel|posterg)\w*|\b(?:descarta\w*|niega\w*|desmiente\w*)(?:\s\w+){0,3}\s(?:suspen|aplaz|cancel|posterg)\w*"
SIGUE = (r"\breprogram\w+|\bnuevas? fechas?\b|\blevanta\w*(?:\s\w+){0,2}\ssuspension|\brechaza\w*(?:\s\w+){0,3}\s(?:apelacion|recurso)"
         r"|\bconfirma\w*(?:\s\w+){0,2}\sfechas?\b|\bluz verde\b|\bfinal si se juega")
AJENO = r"femenin[oa]s?|ascenso|segunda division|juvenil\w*|u ?\d\d"
TRAMITES = r"conferencias?|entradas?|boletos?"


def lectura(titulo):
    """Qué dice un titular sobre un partido: suspendido, aplazado, cancelado, duda, sigue o None."""
    t = normal(titulo)
    if hay(AJENO, t) or (hay(TRAMITES, t) and not any(re.search(p, t) for p in CORTES.values())):
        return None
    if re.search(NIEGA, t) or re.search(SIGUE, t):
        return "sigue"
    for tipo, patron in CORTES.items():
        if re.search(patron, t):
            return "duda" if re.search(r"\b(?:podria\w*|pide\w*|piden|solicita\w*)\b", t) or titulo.strip().endswith("?") and not titulo.strip().startswith("¿Compr") else tipo
    if re.search(POSIBLE, t) and re.search(r"\b(?:final|partido)\b", t):
        return "duda"
    return None


def buscar_avisos(lista, partidos, previos):
    """Avisos de los próximos partidos. Hace falta que coincidan al menos dos medios distintos."""
    inicio = lambda p: dt.datetime.fromisoformat(f"{p['fecha']}T{p['hora']}:00-06:00").astimezone(UTC)
    sello = lambda d: d.strftime("%Y-%m-%dT%H:%M:%SZ")
    pendientes = sorted((p for p in partidos if p["estado"] not in ("finalizado", "en_vivo")
                         and -20 < (inicio(p) - AHORA).total_seconds() / 86400 < 12), key=inicio)
    jugados = [p for p in partidos if p["estado"] == "finalizado"]
    salen, leidas = {}, [(n, lectura(n["t"])) for n in lista]
    tomados = set()  # cada titular habla del siguiente partido del club, no de los demás
    for p in pendientes:
        pareja, cuando = {p["local"], p["visita"]}, f"{p['fecha']} {p['hora']}"
        antes = previos.get(p["id"], {})
        # Si la fuente oficial cambió la fecha, lo que se publicó antes ya no cuenta
        desde = antes.get("desde", "")
        if antes.get("fecha") and antes["fecha"] != cuando:
            desde = sello(AHORA)
        ultimo = max((inicio(x) for x in jugados if pareja & {x["local"], x["visita"]}), default=None)
        corte = max(desde, sello(ultimo) if ultimo else "", sello(AHORA - dt.timedelta(days=DIAS)))
        mias = {}
        for n, tipo in leidas:
            if not tipo or n["d"] <= corte or n["u"] in tomados:
                continue
            es_final = p["fase"] == "final" and re.search(r"\bfinal\b", normal(n["t"]))
            if pareja <= set(n["e"]) or es_final or (p["fase"] == "regular" and pareja & set(n["e"]) and tipo != "duda"):
                mias.setdefault("corte" if tipo in CORTES else tipo, []).append((n, tipo))
        def consenso(clave):
            """Momento en que el segundo medio lo confirmó, o "" si solo lo dice uno."""
            primeros = {}
            for n, _ in mias.get(clave, []):
                primeros[n["f"]] = min(primeros.get(n["f"], "9"), n["d"])
            return sorted(primeros.values())[1] if len(primeros) > 1 else ""
        c, d, s = consenso("corte"), consenso("duda"), consenso("sigue")
        estado = clave = None
        if c and c >= s:
            clave = "corte"
            tipos = [t for _, t in mias["corte"]]
            estado = max(CORTES, key=tipos.count)
        elif c:
            estado, clave = "duda", "sigue"
        elif (d and d > s) or (len(mias.get("corte", [])) == 1 and not s):
            estado, clave = "duda", "duda" if d else "corte"
        aviso = {"fecha": cuando, "desde": desde}
        if estado:
            notas, medios = [], set()
            # De una suspensión interesan los primeros titulares, que la anuncian; de una duda, los últimos
            for n, _ in sorted(mias[clave], key=lambda x: x[0]["d"], reverse=clave != "corte"):
                if n["f"] not in medios:
                    medios.add(n["f"])
                    notas.append(n["u"])
            aviso.update(estado=estado, medios=len(medios), notas=notas[:3])
            tomados.update(n["u"] for v in mias.values() for n, _ in v)
        elif p["fase"] != "regular" and any(salen.get(x["id"], {}).get("estado") for x in pendientes if x["fase"] == p["fase"] and {x["local"], x["visita"]} == pareja):
            aviso.update(estado="duda", serie=True)  # si la ida no se juega, la vuelta también puede moverse
        salen[p["id"]] = aviso
    return salen


# ---------- canal de cada partido, según la prensa ----------
TV = {"FUTV": r"\bFUTV\b", "FOX": r"\bF(?:OX|ox)\b(?! News)", "Tubi": r"\bTubi\b", "Repretel": r"\bRepretel\b|\b[Cc]anal 6\b", "Teletica": r"\bTeletica\b|\b[Cc]anal 7\b", "TDMAX": r"\bTDMAX\b|\bTD\+"}
# Solo frases que anuncian la transmisión, no las que cuentan lo que ya se vio
ANUNCIA = (r"\b(?:sera|seran|podra|podran|se vera|se veran|estara|estaran|ira|iran) (?:\w+ ){0,5}(?:transmitid|televisad|ver|seguir|disponible|por)"
           r"|\bse transmite\b|\btransmitiran?\b|\bemitiran?\b|\btransmision (?:de|por|en)\b|^(?:hora y )?(?:tv|transmision|canal(?:es)?|television|costa rica)(?: en costa rica| de tv)? dospuntos\b")
AJENO_TV = r"centroamericana|concacaf|femenin[oa]s?|recopa|supercopa|amistoso|ascenso|seleccion|la sele|copa|mundial|sub ?\d\d|u ?\d\d"
TITULAR_TV = r"donde (?:ver|mirar)|horarios?|hora|canal(?:es)?|tv|television|transmi\w+|jornadas?|programacion|fechas?"
TV_DIAS, TV_NOTAS = 10, 12  # antigüedad máxima de una nota y cuántas se abren por pasada


def equipos_en(texto, clubes):
    t = normal(texto)
    return [k for k, (seguro, dudoso) in clubes.items() if hay(seguro, t) or hay(dudoso, t)]


def canales_de(texto):
    return [k for k, patron in TV.items() if re.search(patron, texto)]


def anuncia(texto):
    """Si la frase anuncia una transmisión. Los dos puntos distinguen "Canal: FUTV" del menú "Canal 6" de una web"""
    return re.search(ANUNCIA, normal(texto.replace(":", " dospuntos ")).strip())


def leer_canales(titulo, pagina, clubes):
    """Lo que una nota dice del canal: [[equipo, equipo, [canales], vale para los dos partidos de la serie]]"""
    pagina = re.sub(r"<(script|style)\b.*?</\1>", " ", pagina, flags=re.S | re.I)
    lineas = [limpio(x) for x in re.findall(r"<(?:p|li|h2|h3|h4|td)\b[^>]*>(.*?)</(?:p|li|h2|h3|h4|td)>", pagina, re.S)]
    salen, bloque = [], None
    for x in filter(None, lineas):
        # "Escorpiones vs. San Carlos | Estadio… | Transmisión de Fox": los equipos van en el primer tramo
        duelo = equipos_en(re.split(r"[|:,(]", x)[0], clubes) if len(x) < 260 and re.search(r"\bvs?\b\.?|\w ?[-–] ?\w", re.split(r"[|:,(]", x)[0]) else []
        tv = canales_de(x)
        if len(duelo) == 2:
            bloque = [duelo, 5]
            if tv and not hay(AJENO_TV, normal(x)):
                salen.append([*duelo, tv, False])
                bloque = None
        elif bloque:  # el duelo en una línea y "Transmisión: FUTV" unas líneas después
            bloque[1] -= 1
            if tv and len(x) < 80 and anuncia(x):
                salen.append([*bloque[0], tv, False])
                bloque = None
            elif not bloque[1]:
                bloque = None
    mios = equipos_en(titulo, clubes)
    if not salen and len(mios) == 2:  # la nota habla de un solo partido
        for x in lineas:
            for frase in re.split(r"(?<=[a-zA-ZáéíóúÁÉÍÓÚ)])\. ", x):
                t = normal(frase).strip()
                if canales_de(frase) and anuncia(frase) and not hay(AJENO_TV + r"|no|ni", t):
                    salen.append([*mios, canales_de(frase), hay(r"ambos|ambas|los dos", t)])
    return salen


def buscar_canales(lista, partidos, clubes, leidas, avisos):
    """{partido: fecha, canales y fuente}. Si los medios no coinciden, no se da por confirmado."""
    inicio = lambda p: dt.datetime.fromisoformat(f"{p['fecha']}T{p['hora']}:00-06:00").astimezone(UTC)
    proximos = sorted((p for p in partidos if p["estado"] != "finalizado" and -0.2 < (inicio(p) - AHORA).total_seconds() / 86400 < TV_DIAS), key=inicio)
    duelos = [{p["local"], p["visita"]} for p in proximos]
    desde = (AHORA - dt.timedelta(days=TV_DIAS)).strftime("%Y-%m-%dT%H:%M:%SZ")
    sirven = [n for n in lista if n["d"] >= desde and not hay(AJENO_TV, normal(n["t"]))]
    leidas = {n["u"]: leidas[n["u"]] for n in sirven if n["u"] in leidas}
    abrir = [n for n in sirven if n["u"] not in leidas and (set(equipos_en(n["t"], clubes)) in duelos or (hay(TITULAR_TV, normal(n["t"])) and len(n["e"]) != 1))] if duelos else []
    abrir.sort(key=lambda n: not hay(TITULAR_TV, normal(n["t"])))  # primero las que anuncian horario o canal
    for n in abrir[:TV_NOTAS]:
        try:
            leidas[n["u"]] = leer_canales(n["t"], bajar(n["u"], 1_500_000, 15), clubes)
        except (OSError, ValueError):
            continue
        time.sleep(0.4)
    dicho = {}  # partido -> medio -> lo último que dijo
    cambio = lambda p: (avisos.get(p["id"]) or {}).get("desde", "")  # si cambió de fecha, las notas viejas ya no cuentan
    for n in sorted(sirven, key=lambda n: n["d"]):
        for a, b, tv, serie in leidas.get(n["u"], []):
            suyos = [p for p in proximos if {p["local"], p["visita"]} == {a, b} and n["d"] > cambio(p) and 0 < (inicio(p) - a_fecha(n["d"])).total_seconds() / 86400 < TV_DIAS]
            for p in suyos if serie else suyos[:1]:
                dicho.setdefault(p["id"], {}).setdefault(n["f"], {}).setdefault(n["u"], set()).update(tv)
    salen = {}
    for p in proximos:
        ultimas = {f: list(v.items())[-1] for f, v in dicho.get(p["id"], {}).items()}
        if not ultimas:
            continue
        coinciden = len({frozenset(tv - {"TDMAX"}) for _, tv in ultimas.values()}) == 1
        todos = set().union(*(tv for _, tv in ultimas.values()))
        salen[p["id"]] = {"fecha": p["fecha"], "canales": [k for k in TV if k in todos], "fuente": next(iter(ultimas.values()))[0]} if coinciden else {"fecha": p["fecha"], "dudoso": True}
    return salen, leidas


def main():
    clubes, jugadores, partidos = cargar_datos()
    try:
        antes = json.loads(SALIDA.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        antes = {"noticias": []}
    frescas, estado = {}, {}
    with concurrent.futures.ThreadPoolExecutor(len(FUENTES)) as pool:
        tareas = {pool.submit(recoger, f, clubes, jugadores): f for f in FUENTES}
        for tarea, f in tareas.items():
            try:
                total, filas = tarea.result()
                frescas.update((n["u"], n) for n in filas)
                estado[f["id"]] = True
                print(f"  {f['nombre']}: {len(filas)} de {total}")
            except Exception as e:  # un medio caído no detiene a los demás
                estado[f["id"]] = False
                print(f"  {f['nombre']}: falló ({str(e)[:80]})")
    if not any(estado.values()):
        sys.exit("Ningún medio respondió; se conserva el archivo anterior")

    resumenes = antes.get("resumenes", {})
    try:
        resumenes = buscar_resumenes(clubes, partidos, resumenes)
        print(f"  Resúmenes en video: {len(resumenes)}")
    except Exception as e:
        print(f"  Resúmenes en video: falló ({str(e)[:80]})")

    limite = (AHORA - dt.timedelta(days=DIAS)).strftime("%Y-%m-%dT%H:%M:%SZ")
    activas = {f["id"] for f in FUENTES}
    todas = {n["u"]: n for n in antes["noticias"] if n["d"] >= limite and n["f"] in activas}
    for u, n in frescas.items():  # si el medio edita la nota, se mantiene su hora original
        if u in todas:
            n["d"] = min(n["d"], todas[u]["d"])
            n.update({k: todas[u][k] for k in ("i", "x") if k in todas[u]})  # la imagen ya buscada se conserva
        todas[u] = n
    vistas, lista = set(), []
    for n in sorted(todas.values(), key=lambda n: n["d"], reverse=True):
        clave = (n["f"], normal(n["t"]))
        if clave not in vistas:
            vistas.add(clave)
            lista.append(n)
    lista = lista[:MAXIMO]
    poner_fotos(lista)
    avisos = antes.get("avisos", {})
    try:
        avisos = buscar_avisos(lista, partidos, avisos)
    except Exception as e:
        print(f"  Avisos de partidos: falló ({str(e)[:80]})")
    for k, a in avisos.items():
        if a.get("estado"):
            print(f"  Aviso: partido {k} {a['estado']} ({a.get('medios', 0)} medios)")
    canales, notas_tv = antes.get("canales", {}), antes.get("notas_tv", {})
    try:
        canales, notas_tv = buscar_canales(lista, partidos, clubes, notas_tv, avisos)
    except Exception as e:
        print(f"  Canales: falló ({str(e)[:80]})")
    for k, c in canales.items():
        print(f"  Canal: partido {k}, {', '.join(c['canales']) if c.get('canales') else 'los medios no coinciden'}")
    print(f"  Imágenes: {sum(bool(n.get('i')) for n in lista)} de {len(lista)} noticias")

    salida = {"revisado": AHORA.strftime("%Y-%m-%dT%H:%M:%SZ"),
              "fuentes": {f["id"]: {"nombre": f["nombre"], "web": f["web"], "ok": estado[f["id"]]} for f in FUENTES},
              "resumenes": {k: v for k, v in resumenes.items() if v.get("id")},
              "avisos": avisos,
              "canales": canales,
              "notas_tv": notas_tv,  # para no abrir dos veces la misma nota
              "noticias": lista}
    SALIDA.write_text(json.dumps(salida, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
    nuevas = len(set(frescas) - {n["u"] for n in antes["noticias"]})
    print(f"Listo: {len(salida['noticias'])} noticias, {nuevas} nuevas")


if __name__ == "__main__":
    main()
