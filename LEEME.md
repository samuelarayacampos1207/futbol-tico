# Fútbol Tico

Sitio web de la Primera División de Costa Rica con **datos reales**: tabla de posiciones, todos los partidos por jornada, semifinales y final, alineaciones, minuto a minuto, estadísticas de jugadores y equipos, ficha de cada jugador, plantillas e historia desde 1921.

Todo es gratis: los datos vienen de la API pública de ESPN y de Wikipedia en español, el sitio es HTML, CSS y JavaScript sin servidor, y la actualización automática corre en GitHub Actions.

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `index.html` | La portada. La escribe `generar_paginas.py`: no la edites a mano. |
| `plantilla.html` | Molde de todas las páginas: cabecera, menú y pie. **Para cambiar algo de eso, edita este archivo** y ejecuta `py generar_paginas.py`. |
| `generar_paginas.py` | Escribe `index.html`, la página de cada dirección, `404.html`, `robots.txt` y `sitemap.xml`. El robot lo ejecuta cada 2 horas. Necesita Python 3.12. |
| `generar_imagenes.py`, `fuentes/` | Dibuja la imagen de 1200×630 que sale al compartir cada partido, equipo y jugador, en `img/compartir/`. Se ejecuta antes de `generar_paginas.py` y necesita Pillow (`py -m pip install pillow`). Solo rehace las que cambiaron. |
| `js/paginas.js` | Título y descripción de cada sección para Google. |
| `css/estilos.css` | Sistema visual: colores, tipografías, tamaños y movimiento. |
| `css/todo.css` | Todas las hojas de `css/` en una sola, para que cargue más rápido. La escribe `generar_paginas.py`: no la edites, ejecútalo después de cambiar cualquier otra. |
| `css/cancha.css` | Cabecera, panel de partido, escudos, caras, camisetas y top 5. |
| `css/estadisticas.css` | Estilos de estadísticas, fichas e historia. |
| `js/app.js` | Dibuja portada, tabla, partidos y partido, y maneja la navegación. |
| `js/equipos.js`, `css/equipos.css` | Galería de clubes y página de cada club, con su menú de secciones. |
| `clubes/NÚMERO-nombre.json` | Ficha de cada club. **Se edita a mano**; abajo está cómo. |
| `js/clubes.js` | Lo básico de cada club, para la galería. **Lo genera `generar_paginas.py`** con las fichas y los títulos de `js/historia.js`. |
| `js/simulador.js` | Simulador de resultados: global de las series y tabla. |
| `js/estadisticas.js` | Dibuja goleo, estadísticas de jugadores y equipos, y la ficha de cada jugador. |
| `js/vistas-historia.js` | Dibuja campeones, récords, torneos desde 2010 y cara a cara. |
| `js/datos.js` | Los datos. **Lo genera `actualizar.py`: no hay que editarlo a mano.** |
| `actualizar.py` | Descarga de ESPN los equipos, el calendario, los resultados, las alineaciones, los eventos, la tabla y las plantillas. |
| `js/historia.js` | Archivo histórico y fichas. **Lo genera `historia.py`.** |
| `historia.py` | Descarga resultados desde 2010 y fichas (ESPN), y campeones y récords desde 1921 (Wikipedia). |
| `nombres.py` | Pone a cada jugador su nombre deportivo, según `clubes/jugadores.json`. |
| `revisar_clubes.py` | Revisa las fichas de los clubes y los planteles. No cambia nada; termina con error si falta una fuente o un texto. |
| `revisar_historia.py` | Un solo nombre por club y jugador, un solo formato de marcador y finales completas. `py revisar_historia.py` revisa el archivo y avisa de nombres repetidos o campos vacíos; las equivalencias están al inicio. |
| `js/fotos.js` | Enlaces a las fotos. **Lo genera `fotos.py`.** |
| `fotos.py` | Busca la foto de cada jugador en TheSportsDB, Wikimedia Commons y ESPN. Solo acepta la que coincide en nombre y fecha de nacimiento. |
| `js/noticias.js`, `css/noticias.css` | Portal de noticias. Vuelve a consultar cada 2 minutos mientras la página está abierta. |
| `js/vivo.js`, `css/vivo.css` | Partidos en vivo. La página consulta a ESPN cada 30 segundos y muestra la hora de la última actualización mientras hay un partido en juego. Durante el partido, las estadísticas solo salen si ESPN las publica. |
| `js/estadisticas-partidos.js` | Posesión, tiros, esquinas y demás de cada partido terminado. **Lo genera `estadisticas_partidos.py`.** |
| `js/estadisticas-jugadores.js`, `js/jugadores-partidos.json` | Asistencias, paradas, pases clave… de cada jugador: la suma del torneo (lo que lee el sitio) y el detalle por partido. También los escribe `estadisticas_partidos.py`. Si la fuente no tiene un dato, esa lista no aparece. |
| `estadisticas_partidos.py` | Descarga esas estadísticas de Highlightly. Necesita una clave gratuita guardada en GitHub: Settings → Secrets and variables → Actions → `HIGHLIGHTLY_API_KEY`. La clave nunca se escribe en un archivo. |
| `js/agenda.js`, `css/agenda.css` | Cuenta regresiva, avisos de partidos (suspendido, aplazado, cancelado, retrasado, en duda), pie de página y menú del celular. Un partido sale como suspendido, aplazado o cancelado si lo dice ESPN o si lo informan al menos dos medios. |
| `cajaTabla` en `js/app.js` | Botón «Ver todas las columnas» de las tablas en el celular. Para que una columna se esconda en pantallas angostas, lleva la clase `m` o `gep`. |
| `js/calendario.js`, `calendario.py`, `_headers` | Calendarios para suscribirse (`calendario/*.ics`) y botón «Agregar al calendario». Los archivos los escribe `generar_paginas.py`. No borres `calendario/liga.ics`: con él se sabe si un partido cambió de fecha. |
| `js/reglamento.js` | Resultados que cambió la Unafut (cuentan en las tablas de local, visita y acumulada) y clubes que pierden el desempate por una sanción. **Se edita a mano**, con su fuente. |
| `js/canales.js` | Canal habitual de cada equipo de casa y correcciones a mano. Lo normal es no tocarlo: `noticias.py` saca el canal de cada partido de la prensa, y si nadie lo ha publicado sale el habitual «por confirmar». |
| `js/sofascore.js`, `css/sofascore.css` | Recuadro oficial de Sofascore con las alineaciones y las notas de cada partido. Sale desde 30 minutos antes del inicio. |
| `js/sofascore-enlaces.js` | Qué partido de Sofascore corresponde a cada partido del sitio. **Lo genera `enlazar_sofascore.py`.** |
| `enlazar_sofascore.py` | Se usa a mano una vez por torneo, y al definirse la fase final, para enlazar los partidos nuevos. Las instrucciones están al inicio del archivo. |
| `img/logo.svg`, `img/icono.svg`, `img/icono-180.png` | Logo, ícono de la pestaña e ícono para la pantalla de inicio del celular. |
| `js/entrada.js`, `css/entrada.css` | Animación al abrir el sitio. Para quitarla, borra de `plantilla.html` la línea que carga `js/entrada.js`. |
| `noticias.py` | Junta los titulares de fútbol tico de 13 medios en `js/noticias.json` y une cada partido con su resumen del canal de YouTube de FUTV. También lee en esas notas el canal de TV de cada partido por jugarse. Para agregar un medio, añade una línea en `FUENTES`. |
| `.github/workflows/noticias.yml` | Ejecuta `noticias.py` cada 5 minutos (GitHub puede atrasarlo) y guarda el resultado en la rama `noticias-datos`. |
| `.github/workflows/actualizar.yml` | Ejecuta `actualizar.py` cada 2 horas y `historia.py` los domingos, gratis. |
| `cloudflare/` | Programa y guía para que Cloudflare arranque los dos robots a su hora, porque GitHub puede atrasarlos o no arrancarlos. |

## Actualizar los datos a mano

```powershell
py actualizar.py
```

Tarda unos 20 segundos y reescribe `js/datos.js`. Para el archivo histórico y las fichas: `py historia.py` (1 o 2 minutos).

Cuando empiece el Clausura, abre `actualizar.py`, cambia `TORNEO = "Apertura"` por `TORNEO = "Clausura"` y, en enero, `TEMPORADA` sigue siendo `2026` (la temporada 2026-27 de ESPN).

## Editar la ficha de un club

Abre su archivo en `clubes/` (por ejemplo, `clubes/858-saprissa.json`, que sirve de modelo) y después ejecuta `py generar_paginas.py`.

- Todo es opcional: lo que no está no sale, y una sección vacía tampoco.
- Los textos van en español (`es`) e inglés (`en`).
- Cada dato lleva en `fuentes` una o más claves, y cada clave se explica al final del archivo con su medio, título y enlace.
- En `hitos`, los que tienen `"principal": true` salen de entrada; los demás, con «Ver más momentos».
- **No escribas aquí** los títulos de liga, los subcampeonatos, los goleadores del campeonato ni el cara a cara: salen solos de `js/historia.js`.
- En `copas` van las nacionales y las internacionales; `notaCopas` explica qué se cuenta y dónde difieren las fuentes.
- `notaRivales` es el texto corto que sale sobre el cara a cara con los clubes de `rivales`.
- Escribe con tus palabras: nada de párrafos copiados de la fuente.
- Lo que no se pueda confirmar va a `clubes/PENDIENTES.md`, no a la ficha.
- Si dos jugadores de un club tienen el mismo número en la fuente, no se muestra el de ninguno.
- Al terminar, ejecuta `py revisar_clubes.py`: avisa si falta una fuente, un texto en inglés o un dato, y si un técnico tiene un título que el club no ganó.
- La imagen para compartir y el título para Google de cada club salen solos de su ficha.

## Corregir el nombre de un jugador

ESPN da algunos nombres sin tildes o con los dos apellidos. `clubes/jugadores.json` dice cómo se muestran: agrega el número del jugador (está en la dirección de su página) con su `nombre`, su nombre completo en `legal` si lo conoces, y `segun` (`wikipedia`, `tildes` o `resumen`). Después ejecuta `py nombres.py` y `py generar_paginas.py`. El robot lo aplica solo en cada actualización.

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
5. Listo: el sitio queda en `https://TU-USUARIO.github.io/futbol-tico/` y los datos se actualizan solos cada 2 horas. Para actualizar al instante: pestaña Actions → "Actualizar datos" → "Run workflow". La dirección de GitHub lleva a la oficial, https://futboltico.pages.dev; eso se cambia al principio de `plantilla.html`.

## Límites de la fuente (importante)

- ESPN publica alineaciones solo de algunos partidos de la liga tica. Por eso las alineaciones y las notas se muestran con el recuadro de Sofascore. Si un partido no está enlazado, sale la alineación de ESPN, y si no hay o viene incompleta, el sitio lo dice.
- Highlightly permite 100 consultas al día en el plan gratis. Si un partido no trae estadísticas, se busca una vez por día, hasta 4 veces (una sola si pasaron más de 10 días).
- Las listas de asistencias, paradas y demás solo se ven en la copia hasta revisar los datos. Para mostrarlas en el sitio: `MOSTRAR_JUGADORES = true` en `js/estadisticas.js`.
- Sofascore no comparte sus datos, solo sus recuadros: sus notas no se pueden usar en las estadísticas del sitio.
- ESPN no publica el esquema táctico. La cancha ubica a cada titular según su posición habitual (portero, defensa, medio, delantero) y solo se dibuja si el resultado es verosímil.
- Tarjetas y cambios vienen solo en los partidos con alineación, así que esas cifras son mínimas. Los goles están casi completos.
- De la liga local, ESPN no publica asistencias, remates ni atajadas. Sí los da para copas de Concacaf y selección, y se muestran aparte.
- Los resultados de 2010 a 2012 están incompletos. Las tablas viejas se calculan con los partidos disponibles.
- El palmarés y los récords son de Wikipedia en español (CC BY-SA 4.0): hay que conservar el crédito.
- La API de ESPN es pública pero no tiene documentación oficial: si algún día cambia, habrá que ajustar `actualizar.py`.

## Sistema visual

- **Tono:** fondo claro, tinta y líneas finas. Nada de cajas repetidas, sombras ni fondos de color.
- **Paleta:** está completa al inicio de `css/estilos.css`, con la versión clara y la oscura de cada color. Verde para navegación, enlaces y selección; dorado para el líder y los destacados; rojo solo para partidos en vivo (la tarjeta roja tiene su propia variable).
- **Cancha del marcador:** la línea media y el círculo central van solo detrás del marcador, en la página de cada partido (`.marcador[data-partido]` en `css/estilos.css`).
- **Colores de los clubes:** solo en detalles, con `var(--club)`. `tonoClub` (en `js/app.js`) aclara u oscurece el color lo justo para que contraste 3 a 1 con cada fondo, o usa el segundo color del club.
- **Tipografías:** Bodoni Moda solo en el logo y los títulos grandes. Todo lo demás, en Instrument Sans; las cifras, en su versión condensada (`font: 600 condensed …`).
- **Tamaños:** de `--t-1` (14 px: fechas, unidades y encabezados de tabla) a `--t-6`. El texto normal es `--t-2`, 16 px.
- **Línea del partido:** el sello del sitio. Muestra los goles en su minuto, de 0 a 90. Solo sale si la fuente dio el minuto de todos los goles.
- **Página de partido:** una columna de 800 px con tres pestañas (Resumen, Estadísticas y Alineaciones). Cada pestaña tiene su enlace: `/partido/ID/#estadisticas`. Si los colores de los dos clubes se parecen, `coloresPartido` le da a la visita su segundo color, gris o tinta.
- **Portada:** primero lo que se juega o lo que viene, después la tabla, las noticias y lo demás. El orden está en `vistaInicio` (`js/app.js`).
- **Voz:** los títulos de sección hablan como la afición («Lo que se viene», «Los romperredes»). El menú y los datos usan nombres directos, para que nadie se pierda.
- **Simulador:** `js/simulador.js`, en `/simulador/`. Simula el global de las series pendientes y, si faltan jornadas, la tabla. No guarda nada.
- **Final y gran final:** ESPN usa el mismo nombre para las dos. La segunda serie entre finalistas se muestra como gran final (`esGranFinal` en `js/app.js`). Si la final la gana el líder de la fase regular, es campeón de una vez.
- **Resultados cambiados por Unafut:** se anotan a mano en `RESUELTOS` (`js/app.js`), siempre con el enlace a la fuente.
- **Movimiento:** subrayado del menú, resaltado de filas al pasar el mouse y transición suave entre páginas. Todo se desactiva si el sistema pide reducir el movimiento.

> Las noticias muestran solo el titular, el medio y la hora, con enlace a la nota original. La imagen es la vista previa que cada medio ofrece para compartir su nota (`og:image`): se carga desde su servidor, sin guardar copia. No se copian textos.
>
> Sitio no oficial. Los escudos pertenecen a cada club y se muestran desde los servidores de ESPN solo para identificar a los equipos. Las fotos pertenecen a sus autores; el crédito de cada una está en la ficha del jugador. Si alguien pide retirar una, agrega el id del jugador a `EXCLUIR` en `fotos.py`.

## Idioma y modo oscuro

- Los botones **ES / EN** y el sol o la luna están arriba a la derecha. La página recuerda la elección en cada navegador. Sin elección previa, abre en español y en modo claro.
- El sitio se escribe en español. Las traducciones están en `js/idioma.js`: `FRASES` para textos fijos y `REGLAS` para textos con números o nombres. **Si cambias un texto del sitio, cambia también su clave allí**; si no, ese texto saldrá en español en la versión en inglés.
- Los titulares de noticias no se traducen: se muestran como los publicó cada medio.
- Los colores de los dos modos están al inicio de `css/estilos.css` (`--papel-claro`, `--papel-oscuro`…). `js/app.js` los lee de ahí.

## Carrusel de la portada

Muestra cinco titulares recientes: uno por medio y sin repetir la misma historia. Cambia cada 7 segundos (`CAR.cada` en `js/noticias.js`) y se detiene con el botón de pausa, al poner el mouse encima o si el sistema pide reducir el movimiento. Si una nota no tiene imagen, o la imagen falla, salen los escudos de los equipos mencionados.
