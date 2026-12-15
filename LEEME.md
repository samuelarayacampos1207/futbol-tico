# Fútbol Tico

Sitio web de la Primera División de Costa Rica con **datos reales**: tabla de posiciones, todos los partidos por jornada, semifinales y final, alineaciones, minuto a minuto, goleadores y la plantilla de cada club.

Todo es gratis: los datos vienen de la API pública de ESPN, el sitio es HTML, CSS y JavaScript sin servidor, y la actualización automática corre en GitHub Actions.

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `index.html` | Estructura de la página: mancheta, menú y pie. |
| `css/estilos.css` | Sistema visual: colores, tipografías, tamaños y movimiento. |
| `js/app.js` | Dibuja cada página: portada, tabla, partidos, partido, goleo, equipos y equipo. |
| `js/datos.js` | Los datos. **Lo genera `actualizar.py`: no hay que editarlo a mano.** |
| `actualizar.py` | Descarga de ESPN los equipos, el calendario, los resultados, las alineaciones, los eventos, la tabla y las plantillas. |
| `.github/workflows/actualizar.yml` | Ejecuta `actualizar.py` cada 2 horas en GitHub, gratis. |

## Actualizar los datos a mano

```powershell
py actualizar.py
```

Tarda unos 20 segundos y reescribe `js/datos.js`.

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
- En unos pocos partidos faltan eventos de gol, así que la tabla de goleo puede diferir en 1 gol del dato oficial.
- La API de ESPN es pública pero no tiene documentación oficial: si algún día cambia, habrá que ajustar `actualizar.py`.

## Sistema visual

- **Tono:** diario deportivo impreso.
- **Paleta:** papel `#f3eee7` (fondo), superficie `#e8dfd3`, tinta `#211a17` (texto) y rojo `#d22b1f` (único acento: lo activo, la zona de clasificación, las derrotas y las cifras clave). Los grises se derivan de la tinta, nunca son neutros puros.
- **Tipografías:** Barlow Condensed (titulares y cifras), Instrument Sans (interfaz y tablas) y Newsreader itálica (bajadas editoriales).
- **Radios por tamaño:** 2 px marcas · 4 px filas y chips · 8 px bloques · 14 px cancha y piezas grandes.
- **Movimiento:** subrayado del menú, resaltado de filas al pasar el mouse y transición suave entre páginas. Todo se desactiva si el sistema pide reducir el movimiento.

> Sitio no oficial. Los escudos son círculos con los colores de cada club, no los logos oficiales.
