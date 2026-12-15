# Fútbol Tico

Sitio web de la Primera División de Costa Rica con **datos reales**: tabla de posiciones, todos los partidos por jornada, semifinales y final, alineaciones, minuto a minuto, estadísticas de jugadores y equipos, ficha de cada jugador, plantillas e historia desde 1921.

Todo es gratis: los datos vienen de la API pública de ESPN y de Wikipedia en español, el sitio es HTML, CSS y JavaScript sin servidor, y la actualización automática corre en GitHub Actions.

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `index.html` | Estructura de la página: mancheta, menú y pie. |
| `css/estilos.css` | Sistema visual: colores, tipografías, tamaños y movimiento. |
| `css/estadisticas.css` | Estilos de estadísticas, fichas e historia. |
| `js/app.js` | Dibuja portada, tabla, partidos, partido, equipos y equipo, y maneja la navegación. |
| `js/estadisticas.js` | Dibuja goleo, estadísticas de jugadores y equipos, y la ficha de cada jugador. |
| `js/vistas-historia.js` | Dibuja campeones, récords, torneos desde 2010 y cara a cara. |
| `js/datos.js` | Los datos. **Lo genera `actualizar.py`: no hay que editarlo a mano.** |
| `actualizar.py` | Descarga de ESPN los equipos, el calendario, los resultados, las alineaciones, los eventos, la tabla y las plantillas. |
| `js/historia.js` | Archivo histórico y fichas. **Lo genera `historia.py`.** |
| `historia.py` | Descarga resultados desde 2010 y fichas (ESPN), y campeones y récords desde 1921 (Wikipedia). |
| `.github/workflows/actualizar.yml` | Ejecuta `actualizar.py` cada 2 horas y `historia.py` los domingos, gratis. |

## Actualizar los datos a mano

```powershell
py actualizar.py
```

Tarda unos 20 segundos y reescribe `js/datos.js`. Para el archivo histórico y las fichas: `py historia.py` (1 o 2 minutos).

Cuando empiece el Clausura, abre `actualizar.py`, cambia `TORNEO = "Apertura"` por `TORNEO = "Clausura"` y, en enero, `TEMPORADA` sigue siendo `2026` (la temporada 2026-27 de ESPN).

## Verlo en tu computadora

```powershell
py -m http.server 8000
```

Luego abre http://localhost:8000.

## Publicarlo gratis con actualización automática (GitHub Pages)

1. Crea una cuenta en github.com y un repositorio **público** (por ejemplo `futbol-tico`).
2. Sube todos los archivos de esta carpeta, incluida la carpeta `.github`.
3. Settings → Pages → "Deploy from a branch", rama `main`, carpeta `/ (root)`.
4. Settings → Actions → General → Workflow permissions → "Read and write permissions".
5. Listo: el sitio queda en `https://TU-USUARIO.github.io/futbol-tico/` y los datos se actualizan solos cada 2 horas. Para actualizar al instante: pestaña Actions → "Actualizar datos" → "Run workflow".

## Límites de la fuente (importante)

- ESPN publica alineaciones solo de algunos partidos de la liga tica. Cuando no hay alineación o viene incompleta, el sitio lo dice.
- ESPN no publica el esquema táctico. La cancha ubica a cada titular según su posición habitual (portero, defensa, medio, delantero) y solo se dibuja si el resultado es verosímil.
- Tarjetas y cambios vienen solo en los partidos con alineación, así que esas cifras son mínimas. Los goles están casi completos.
- De la liga local, ESPN no publica asistencias, remates ni atajadas. Sí los da para copas de Concacaf y selección, y se muestran aparte.
- Los resultados de 2010 a 2012 están incompletos. Las tablas viejas se calculan con los partidos disponibles.
- El palmarés y los récords son de Wikipedia en español (CC BY-SA 4.0): hay que conservar el crédito.
- La API de ESPN es pública pero no tiene documentación oficial: si algún día cambia, habrá que ajustar `actualizar.py`.

## Sistema visual

- **Tono:** diario deportivo impreso.
- **Paleta:** papel `#f3eee7` (fondo), superficie `#e8dfd3`, tinta `#211a17` (texto) y rojo `#d22b1f` (único acento: lo activo, la zona de clasificación, las derrotas y las cifras clave). Los grises se derivan de la tinta, nunca son neutros puros.
- **Tipografías:** Barlow Condensed (titulares y cifras), Instrument Sans (interfaz y tablas) y Newsreader itálica (bajadas editoriales).
- **Radios por tamaño:** 2 px marcas · 4 px filas y chips · 8 px bloques · 14 px cancha y piezas grandes.
- **Movimiento:** subrayado del menú, resaltado de filas al pasar el mouse y transición suave entre páginas. Todo se desactiva si el sistema pide reducir el movimiento.

> Sitio no oficial. Los escudos son círculos con los colores de cada club, no los logos oficiales.
