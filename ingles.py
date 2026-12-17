"""
Versión en inglés de las páginas: traduce los textos del HTML que arma generar_paginas.py.

Usa el mismo diccionario que el sitio (FRASES y las REGLAS simples de js/frases.js) y, para los textos que
solo existen en las páginas generadas, la lista de abajo. Lo que no está en ninguna se queda en español:
nombres propios y titulares. `py ingles.py` enseña los textos en español que quedan en las páginas en inglés.
"""

import re
from functools import lru_cache
from html import escape, unescape
from pathlib import Path

RAIZ = Path(__file__).parent
FRASES_JS = (RAIZ / "js" / "frases.js").read_text(encoding="utf-8")
_cadena = r'"((?:[^"\\]|\\.)*)"'


def _limpia(s):
    return s.replace('\\"', '"').replace("\\\\", "\\")


_bloque = lambda nombre, cierre: FRASES_JS[FRASES_JS.index(f"const {nombre} ="):FRASES_JS.index(cierre, FRASES_JS.index(f"const {nombre} ="))]
FRASES = {_limpia(a): _limpia(b) for a, b in re.findall(_cadena + r":\s*" + _cadena, _bloque("FRASES", "\n};"))}
DEL_SITIO = [(a, re.sub(r"\$(\d)", r"\\g<\1>", _limpia(b))) for a, b in re.findall(r"\[/(\^(?:[^/\\\n]|\\.)*\$)/,\s*" + _cadena + r"\]", _bloque("REGLAS", "\n];"))]

MES = dict(zip("enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(), "January February March April May June July August September October November December".split()))
DIA = dict(zip("lunes martes miércoles jueves viernes sábado domingo".split(), "Monday Tuesday Wednesday Thursday Friday Saturday Sunday".split()))
_m, _d = "|".join(MES), "|".join(DIA)


def ordinal(n):
    n = int(n)
    return f"{n}{'th' if 10 <= n % 100 <= 20 else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th')}"


def cuantos(n, uno, varios):
    return f"{n} {uno if str(n) == '1' else varios}"


# Textos que solo salen en las páginas generadas
PROPIAS = [
    (rf"({_d}), (\d+) de ({_m}) de (\d+)(, .+)?", lambda m: f"{DIA[m[1]]}, {MES[m[3]]} {m[2]}, {m[4]}{m[5] or ''}"),
    (rf"({_d}), (\d+) de ({_m})", lambda m: f"{DIA[m[1]]}, {MES[m[3]]} {m[2]}"),
    (rf"({_d}), (\d+) de ({_m}) de (\d+): (.+?)( \((\d+-\d+) en penales\))?(, .+)?", lambda m: f"{DIA[m[1]]}, {MES[m[3]]} {m[2]}, {m[4]}: {m[5]}{f' ({m[7]} on penalties)' if m[7] else ''}{m[8] or ''}"),
    (rf"Nació el (\d+) de ({_m}) de (\d+)", lambda m: f"Born {MES[m[2]]} {m[1]}, {m[3]}"),
    (r"(\d+) gol(?:es)? en el (?:Torneo de )?(.+)", lambda m: f"{cuantos(m[1], 'goal', 'goals')} in the {m[2]}"),
    (r"(\d+) gol(?:es)?", lambda m: cuantos(m[1], "goal", "goals")),
    (r"(\d+)\.º", lambda m: ordinal(m[1])),
    (r"(\d+)\.º en la fase regular con (\d+) puntos", lambda m: f"{ordinal(m[1])} in the regular season with {m[2]} points"),
    (r"(\d+) títulos? de liga", lambda m: cuantos(m[1], "league title", "league titles")),
    (r"(\d+) copas nacionales", lambda m: cuantos(m[1], "national cup", "national cups")),
    (r"(\d+) títulos internacionales", lambda m: cuantos(m[1], "international title", "international titles")),
    (r"(\d+) subcampeonatos? de liga", lambda m: cuantos(m[1], "league runner-up finish", "league runner-up finishes")),
    (r"(.*), fundado en (\d+)", lambda m: f"{m[1]}, founded in {m[2]}"),
    (r"Ver (.+)", r"See \1"),
    (r", (subcampeón|goleador) (.+)", lambda m: f", {'runner-up' if m[1][0] == 's' else 'top scorer'} {m[2]}"),
    (r"(.+) y (.+): (\d+) partidos\. Ganó (.+?) (\d+), empates (\d+), ganó (.+) (\d+)\.", r"\1 and \2: \3 matches. \4 won \5, \6 drawn, \7 won \8."),
    (r"(.+): (\d+) puntos, (\d+) títulos?", lambda m: f"{m[1]}: {m[2]} points, {cuantos(m[3], 'title', 'titles')}"),
    (r"(.+): (\d+) (goles|partidos)", lambda m: f"{m[1]}: {m[2]} {'goals' if m[3] == 'goles' else 'matches'}"),
    (r"(\d[\d'+ ]*) (.+?) \((autogol|penal)\), (.+)", lambda m: f"{m[1]} {m[2]} ({'own goal' if m[3] == 'autogol' else 'pen.'}), {m[4]}"),
    (r"(.+) \(por confirmar\)", r"\1 (to be confirmed)"),
    (r"(.*)\((\d+-\d+) en penales\)(.*)", r"\1(\2 on penalties)\3"),
    (r"(\d{4}), final ante (.+)", r"\1, final v \2"), (r"(.+ \d{4}), final ante (.+)", r"\1, final v \2"),
    (r"(.+)\. (Subcampeón|Campeón): (.+)", lambda m: f"{m[1]}. {'Runner-up' if m[2][0] == 'S' else 'Champion'}: {m[3]}"),
    (r"(\d+) cm", r"\1 cm"),
]
MAS = {"Próximos partidos": "Upcoming matches", "Últimos resultados": "Latest results", "Todas las rondas": "All rounds", "Partidos que faltan": "Remaining matches", "Goles": "Goals",
       "Partidos en los que marcó": "Matches in which he scored", "Partidos anteriores del torneo": "Earlier meetings this tournament", "Historial desde 2010": "Head to head since 2010", "Lo que se viene": "Coming up",
       "Tabla de posiciones": "Standings", "Toda la historia": "All time", "Eliminatorias": "Knockouts", "Fase regular": "Regular season", "Torneo en curso.": "Tournament in progress.", "Inicio": "Home",
       "Portero": "Goalkeeper", "Defensa": "Defender", "Mediocampista": "Midfielder", "Delantero": "Forward", "Dónde ver: ": "Where to watch: ", "Fuentes: ": "Sources: ", "subcampeón": "runner-up"}
_reglas = [(re.compile(a + r"\Z", re.S), b) for a, b in PROPIAS] + [(re.compile(a), b) for a, b in DEL_SITIO]


@lru_cache(None)
def t(s):
    """Un texto suelto, sin etiquetas. Respeta los espacios de los bordes"""
    limpio = re.sub(r"\s+", " ", s).strip()
    if not limpio:
        return s
    r = FRASES.get(limpio) or MAS.get(limpio)
    if r is None:
        for patron, por in _reglas:
            if patron.match(limpio):
                r = patron.sub(por, limpio, count=1)
                break
    if r is None:
        for corte in (" · ", ", "):
            if corte in limpio and (corte == " · " or limpio.split(corte)[0] in FRASES):
                r = corte.join(t(x) for x in limpio.split(corte))
                break
    return s if r is None else s[:len(s) - len(s.lstrip())] + r + s[len(s.rstrip()):]


def html(h):
    """Traduce los textos y los atributos visibles. Deja igual lo que está dentro de lang="es", script y style"""
    sale, salta = [], []  # salta: etiquetas abiertas que no se traducen
    for pieza in re.split(r"(<!--.*?-->|<[^>]+>)", h, flags=re.S):
        if pieza.startswith("<") and not pieza.startswith("<!"):
            nombre = re.match(r"</?([a-z0-9]+)", pieza)
            nombre = nombre[1] if nombre else ""
            if salta:
                if nombre == salta[0]:
                    salta.pop() if pieza.startswith("</") else salta.append(nombre) if not pieza.endswith("/>") else None
            elif nombre in ("script", "style") or 'lang="es"' in pieza:
                if not pieza.startswith("</"):
                    salta.append(nombre)
            else:
                pieza = re.sub(r'(title|aria-label|placeholder|alt)="([^"]+)"', lambda m: f'{m[1]}="{escape(t(unescape(m[2])))}"', pieza)
            sale.append(pieza)
        else:
            sale.append(pieza if salta or not pieza.strip() or pieza.startswith("<!") else escape(t(unescape(pieza)), quote=False))
    return "".join(sale)


def faltan():
    """Textos que parecen español en las páginas en inglés"""
    from collections import Counter
    cuenta = Counter()
    for archivo in (RAIZ / "en").rglob("index.html"):
        h = archivo.read_text(encoding="utf-8")
        h = re.sub(r"<(script|style)\b.*?</\1>|<(\w+)[^>]*lang=\"es\"[^>]*>.*?</\2>", "", h[h.index("<body"):], flags=re.S)
        for x in re.split(r"<[^>]+>", h):
            x = unescape(x).strip()
            if re.search(r"\b(el|la|los|las|del|de la|en|con|partidos?|goles|jornada|para|puntos|por|su|una?|y)\b", x, re.I):
                cuenta[x[:110]] += 1
    return cuenta


if __name__ == "__main__":
    c = faltan()
    for x, n in c.most_common(80):
        print(n, x)
    print(len(c), "textos por revisar")
