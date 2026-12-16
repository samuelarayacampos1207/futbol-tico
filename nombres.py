"""
Nombre deportivo de cada jugador. ESPN da unos sin tildes y otros con el nombre legal completo;
clubes/jugadores.json dice cómo se muestran en el sitio y guarda aparte el nombre que da la fuente.

actualizar.py lo usa antes de guardar. A mano, para aplicarlo a los datos ya guardados:
  py nombres.py

Cada jugador va con su número de ESPN:
  "3129795": {"nombre": "Johan Cortés", "legal": "Johan Enrique Cortés Alfaro", "segun": "wikipedia"}
"segun": wikipedia (así sale en la plantilla del club), tildes (solo se corrigió la ortografía)
         o resumen (nombre y primer apellido del nombre legal: falta una fuente del nombre deportivo)
"""

import json
from pathlib import Path

RAIZ = Path(__file__).parent
ARCHIVO = RAIZ / "clubes" / "jugadores.json"
DATOS = RAIZ / "js" / "datos.js"


def leer():
    try:
        return json.loads(ARCHIVO.read_text(encoding="utf-8"))
    except (OSError, ValueError) as error:  # se edita a mano: un error ahí no puede frenar los datos
        print(f"::warning::clubes/jugadores.json no se pudo leer, los nombres salen como los da ESPN: {error}")
        return {}


def corregir(jugadores):
    """Pone el nombre deportivo a los jugadores de datos.js"""
    nombres = leer()
    for i, j in jugadores.items():
        j["nombre"] = (nombres.get(i) or {}).get("nombre") or j["nombre"]
    return jugadores


def completos(jugadores):
    """{número: nombre más largo que se conoce}, para buscar a cada uno en otras fuentes"""
    nombres = leer()
    return {i: (nombres.get(i) or {}).get("legal") or j["nombre"] for i, j in jugadores.items()}


if __name__ == "__main__":
    antes, despues = DATOS.read_text(encoding="utf-8").split("const DATOS = ", 1)
    datos = json.loads(despues.rstrip().rstrip(";"))
    corregir(datos["jugadores"])
    DATOS.write_text(antes + "const DATOS = " + json.dumps(datos, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(f"{len(datos['jugadores'])} jugadores revisados")
