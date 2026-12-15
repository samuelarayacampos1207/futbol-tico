"""Junta los titulares del fútbol tico y los guarda en js/noticias.json.

Lee los canales públicos (RSS, mapas de noticias y la API de ESPN) de cada medio.
Guarda solo titular, enlace, medio, hora y clubes mencionados: ni textos ni fotos.
Si un medio falla, se conservan sus noticias anteriores y se sigue con los demás.

Uso:  python noticias.py
"""
import concurrent.futures
import datetime as dt
import email.utils
import html
import json
import pathlib
import re
import sys
import unicodedata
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


def bajar(u):
    p = urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0 (compatible; FutbolTico/1.0; lector RSS)"})
    with urllib.request.urlopen(p, timeout=30) as r:
        return r.read(8_000_000).decode("utf-8", "replace")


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


def leer(f):
    """Devuelve [(titular, enlace, fecha, texto de apoyo para clasificar)]."""
    t = bajar(f["url"])
    if f["tipo"] == "espn":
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
        n["d"] = min(n["d"], todas[u]["d"]) if u in todas else n["d"]
        todas[u] = n
    vistas, lista = set(), []
    for n in sorted(todas.values(), key=lambda n: n["d"], reverse=True):
        clave = (n["f"], normal(n["t"]))
        if clave not in vistas:
            vistas.add(clave)
            lista.append(n)
    salida = {"revisado": AHORA.strftime("%Y-%m-%dT%H:%M:%SZ"),
              "fuentes": {f["id"]: {"nombre": f["nombre"], "web": f["web"], "ok": estado[f["id"]]} for f in FUENTES},
              "resumenes": {k: v for k, v in resumenes.items() if v.get("id")},
              "noticias": lista[:MAXIMO]}
    SALIDA.write_text(json.dumps(salida, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
    nuevas = len(set(frescas) - {n["u"] for n in antes["noticias"]})
    print(f"Listo: {len(salida['noticias'])} noticias, {nuevas} nuevas")


if __name__ == "__main__":
    main()
