# Fútbol Tico: documentación del proyecto

Escrita el 15 de diciembre de 2026, a partir del código publicado ese día.

| | |
|---|---|
| Sitio | https://futboltico.pages.dev |
| Código | https://github.com/samuelarayacampos1207/futbol-tico (público, rama `main`) |
| Costo | Todo funciona con planes gratuitos |
| Tecnología | HTML, CSS y JavaScript sin librerías; robots en Python. Solo las imágenes para compartir usan un paquete, Pillow |

**Contenido**

1. [Qué es](#1-qué-es)
2. [Qué tiene el sitio](#2-qué-tiene-el-sitio)
3. [Cómo funciona](#3-cómo-funciona)
4. [De dónde salen los datos](#4-de-dónde-salen-los-datos)
5. [Los robots](#5-los-robots)
6. [Archivos](#6-archivos)
7. [Formato de los datos](#7-formato-de-los-datos)
8. [Diseño](#8-diseño)
9. [Idiomas y textos](#9-idiomas-y-textos)
10. [Cómo hacer cambios](#10-cómo-hacer-cambios)
11. [Mantenimiento](#11-mantenimiento)
12. [Problemas frecuentes](#12-problemas-frecuentes)
13. [Cuentas y claves](#13-cuentas-y-claves)
14. [Límites conocidos](#14-límites-conocidos)
15. [Créditos y aviso legal](#15-créditos-y-aviso-legal)
16. [Historial](#16-historial)

---

## 1. Qué es

Fútbol Tico es un sitio **no oficial** sobre la Primera División de Costa Rica. Reúne la tabla, los partidos, las noticias, las estadísticas y la historia del torneo, y se actualiza solo.

Reglas que guían el proyecto:

- **Nada inventado.** Si la fuente no tiene un dato, la página lo dice o no lo muestra.
- **Gratis.** No usa servidores ni servicios de pago.
- **Con crédito.** Cada fuente aparece nombrada y enlazada.

## 2. Qué tiene el sitio

| Página | Dirección | Qué muestra |
|---|---|---|
| Portada | `/` | El partido en juego o el que viene, con cuenta regresiva; la tabla, el carrusel de noticias y lo destacado |
| Noticias | `/noticias/` | Titulares de 13 fuentes. Con el número de un club (`/noticias/858/`), solo los suyos |
| Tabla | `/tabla/` | Posiciones de la fase regular. En `/tabla/acumulada/`, Apertura y Clausura sumados con la zona de descenso; en `/tabla/local/` y `/tabla/visita/`, solo lo hecho en casa o fuera |
| Partidos | `/partidos/` | Calendario y resultados por jornada, semifinales y final |
| Calendario | `/calendario/` | Suscripción a todos los partidos o a los de un equipo, en Google, iPhone, Mac u Outlook |
| Partido | `/partido/NÚMERO/` | Marcador y tres pestañas: resumen, estadísticas y alineaciones |
| Goleo | `/estadisticas/` | Goleadores y minutos en que caen los goles |
| Jugadores | `/estadisticas/jugadores/` | Tabla con filtros y orden por columna |
| Equipos (cifras) | `/estadisticas/equipos/` | Ataque, defensa, casa y visita, los primeros en vallas invictas y tarjetas, y «Cómo juega cada uno» |
| Clubes | `/equipos/` | Galería de los clubes en orden alfabético: apodo, ciudad, año, estadio y títulos de liga |
| Club | `/equipo/NÚMERO/` | Todo sobre un club en una página: temporada, partidos, historia, palmarés, estadio, ídolos, rivalidades, plantel y noticias. Cada sección tiene su enlace (`/equipo/858/#historia`) y no sale si no hay datos |
| Jugador | `/jugador/NÚMERO/` | Ficha, goles, trayectoria y selección |
| Historia | `/historia/` | Campeones desde 1921 |
| Récords | `/historia/records/` | Goleadores históricos, títulos y tabla acumulada |
| Torneos | `/historia/torneos/` | Resultados y posiciones desde 2010 |
| Cara a cara | `/historia/duelos/` | Enfrentamientos entre dos clubes |
| Simulador | `/simulador/` | Qué pasaría con los marcadores que ponga el visitante |

Además: tablas que en el celular enseñan lo esencial, con un botón para ver todas las columnas, modo claro y oscuro, español e inglés, partidos en vivo con avisos de gol, resúmenes en video del canal de FUTV, menú para celular y animación de entrada.

## 3. Cómo funciona

```
  ESPN · Highlightly · Wikipedia · medios · YouTube
                      │
                      ▼
   Robots de Python en GitHub Actions  ◄── Cloudflare Worker les avisa la hora
                      │
                      ▼
      Archivos de datos y páginas en GitHub (rama main)
                      │
                      ▼
     Cloudflare Pages publica futboltico.pages.dev
                      │
                      ▼
   Navegador del visitante ── consulta directa a ESPN durante los partidos
                           └─ noticias frescas desde la rama noticias-datos
```

**No hay servidor ni base de datos.** Los robots descargan los datos, los guardan como archivos y cada cambio en `main` vuelve a publicar el sitio.

**Cada dirección es una página real.** `generar_paginas.py` escribe una carpeta con su `index.html` para cada partido, club, jugador y sección, con título, descripción y contenido. Así Google las encuentra y se pueden recargar o compartir.

**Al navegar no se recarga.** Al hacer clic, `js/app.js` busca la dirección en `RUTAS`, dibuja la página y cambia la dirección del navegador. Los enlaces antiguos con `#/` siguen sirviendo.

**Lo pesado se carga aparte.** `js/historia.js` solo se descarga en las páginas que lo usan.

## 4. De dónde salen los datos

| Fuente | Qué aporta | Clave |
|---|---|---|
| ESPN (interfaz pública, liga `crc.1`) | Equipos, calendario, resultados, goles, tabla, plantillas, alineaciones de algunos partidos, resultados desde 2010 | No |
| Highlightly | Posesión, tiros, esquinas y demás de cada partido. Datos por jugador: pendiente de saber si cubre esta liga | Sí, gratuita |
| Wikipedia en español | Campeones, goleadores y récords desde 1921 | No |
| Sofascore | Recuadro oficial con alineaciones y notas. Solo se inserta: sus datos no se copian | No |
| TheSportsDB, Wikimedia Commons y ESPN | Fotos de jugadores, como enlaces | No |
| 13 fuentes de noticias | Titular, hora, enlace e imagen de vista previa | No |
| YouTube (canal de FUTV) | Resumen de cada partido | No |

Fuentes de noticias: La Nación, La Teja, CRHoy, Repretel, Everardo Herrera, Diario Extra, El Mundo CR, Fútbol Centroamérica, AM Prensa, El Observador, La República, ESPN y el sitio oficial de Alajuelense.

**Partidos suspendidos.** Un partido aparece como suspendido, aplazado o cancelado si lo dice ESPN o si lo informan al menos dos medios.

## 5. Los robots

| Robot | Cuándo corre | Qué hace |
|---|---|---|
| **Actualizar datos** (`actualizar.yml`) | Cada 2 horas, en el minuto 15 | Resultados, tabla, estadísticas, respaldo de noticias y páginas |
| El mismo, completo | Domingos a las 3:40 a. m. de Costa Rica | Además, historia, fichas y fotos |
| **Noticias** (`noticias.yml`) | Cada 5 minutos | Titulares y avisos, en la rama `noticias-datos` |

GitHub puede atrasar sus propios horarios. Por eso un programa gratuito de Cloudflare, `cloudflare/robots.js`, les avisa la hora. Se instala con `cloudflare/GUIA.md`.

Orden de **Actualizar datos**: `actualizar.py` → `estadisticas_partidos.py` → `noticias.py` → `historia.py` y `fotos.py` (si toca) → `generar_imagenes.py` → `generar_paginas.py` → guardar. Si falla la descarga principal, el robot se detiene y el sitio conserva los datos anteriores. Si falla otro paso, los demás continúan.

**Cupo de Highlightly.** El plan gratuito da 100 consultas al día. El robot usa 85 como máximo por pasada y deja 5 de reserva. Un partido sin datos se busca una vez al día, hasta 4 veces; si tiene más de 10 días, una sola vez.

**Mientras el sitio está abierto:**

- Con un partido en juego, consulta a ESPN cada 30 segundos y muestra la hora de la última actualización.
- Busca noticias nuevas cada 2 minutos.

## 6. Archivos

### Se editan a mano

| Archivo | Para qué sirve |
|---|---|
| `plantilla.html` | Cabecera, menú y pie de todas las páginas |
| `js/app.js` | Navegación, portada, tabla, partidos |
| `js/equipos.js` | Galería de clubes y página de cada club |
| `clubes/*.json` | La ficha de cada club: apodo, ciudad, historia, copas, estadio, ídolos, técnicos campeones y rivalidades, en español e inglés y con sus fuentes |
| `clubes/jugadores.json` | Nombre deportivo de cada jugador, con sus tildes, y aparte el nombre legal que da la fuente |
| `clubes/PENDIENTES.md` | Lo que no se pudo confirmar, y por eso no sale en el sitio |
| `js/estadisticas.js` | Goleo, estadísticas y ficha del jugador |
| `js/vistas-historia.js` | Campeones, récords, torneos y cara a cara |
| `js/noticias.js` | Noticias y carrusel |
| `js/vivo.js` | Partidos en vivo y avisos de gol |
| `js/agenda.js` | Cuenta regresiva, avisos de partidos, pie y menú del celular |
| `js/reglamento.js` | Resultados que cambió la Unafut y clubes sancionados, que afectan las tablas |
| `js/canales.js` | Canal habitual de cada equipo de casa y correcciones a mano |
| `js/calendario.js` | Página de calendarios y botón «Agregar al calendario» |
| `js/simulador.js` | Simulador |
| `js/sofascore.js` | Recuadro de Sofascore |
| `css/logo.css` | Logo y su entrada (guía en `docs/logo/GUIA.md`) |
| `js/movimiento.js`, `css/movimiento.css` | Cambio de página, piezas que viajan, números e indicadores. Las duraciones se cambian en las primeras líneas del CSS. El JS se empaqueta aparte en `js/todo-movimiento.js`, que corre después de mostrar la página |
| `js/idioma.js` | Traducciones y modo claro u oscuro |
| `js/paginas.js` | Títulos y descripciones para Google |
| `css/estilos.css` | Colores, letras, tamaños y base del diseño |
| `css/*.css` (los demás) | Estilos de cada parte, con el nombre de su sección. Después de cambiar uno hay que ejecutar `py generar_paginas.py`, que los une en `css/todo.css`, el único que carga el sitio |
| `img/` | Logo e íconos. `img/compartir/` la escribe un programa |
| `fuentes/` | Letras de las imágenes para compartir, con su licencia libre (OFL) |
| `LEEME.md` | Guía corta |

### Programas

| Archivo | Escribe |
|---|---|
| `actualizar.py` | `js/datos.js` |
| `estadisticas_partidos.py` | `js/estadisticas-partidos.js`, `js/estadisticas-jugadores.js` y `js/jugadores-partidos.json` |
| `historia.py` | `js/historia.js` |
| `revisar_historia.py` (lo usa `historia.py`) | Unifica nombres y marcadores en `js/historia.js`, completa las finales que faltan y avisa de nombres repetidos o campos vacíos |
| `fotos.py` | `js/fotos.js` |
| `noticias.py` | `js/noticias.json` |
| `generar_paginas.py` | Además de las páginas, `js/clubes.js` (lo básico de cada club, para la galería) |
| `enlazar_sofascore.py` (a mano) | `js/sofascore-enlaces.js` |
| `nombres.py` (lo usa `actualizar.py`) | Aplica `clubes/jugadores.json` a los planteles |
| `revisar_clubes.py` | Revisa fichas y planteles: datos sin fuente, textos sin inglés, campos vacíos, títulos que no cuadran, números repetidos y nombres sin tilde. No cambia nada |
| `generar_imagenes.py` | `img/compartir/`: la imagen que sale al compartir cada partido, equipo y jugador. La de los clubes lleva escudo, apodo y títulos |
| `calendario.py` (lo usa `generar_paginas.py`) | `calendario/*.ics`. Cada partido conserva su identificador, así que al cambiar de fecha se mueve en el calendario de la gente y no se duplica |
| `_headers` (a mano) | Le dice a Cloudflare que los `.ics` son calendarios |
| `generar_paginas.py` | `index.html`, las carpetas de páginas, `404.html`, `sitemap.xml` y `robots.txt` |

### No se editan a mano

Todo lo que aparece en la columna «Escribe». El siguiente robot borraría el cambio.

## 7. Formato de los datos

**`js/datos.js` → `DATOS`**

| Campo | Contenido |
|---|---|
| `actualizado` | Fecha y hora de Costa Rica |
| `torneo` | Nombre, cantidad de jornadas, cuántos clasifican y fase actual |
| `equipos` | `id`, `nombre`, `corto`, `sigla`, `estadio`, `color`, `color2` |
| `tabla` | `equipo`, `pos`, `pj`, `pg`, `pe`, `pp`, `gf`, `gc`, `pts` |
| `jugadores` | Por número de ESPN: `nombre`, `equipo`, `posicion`, `dorsal`, `edad`, `pais` |
| `partidos` | `id`, `fase`, `jornada`, `fecha`, `hora`, `local`, `visita`, `estadio`, `estado`, goles, `alineaciones`, `eventos` |

Los números de equipo, jugador y partido son los de ESPN, y todo el proyecto los comparte.

| Número | Club | Número | Club |
|---|---|---|---|
| 858 | Saprissa | 7237 | Puntarenas |
| 2057 | Alajuelense | 7234 | Pérez Zeledón |
| 862 | Herediano | 20705 | Sporting |
| 7239 | Cartaginés | 131790 | Inter SC |
| 859 | San Carlos | 132447 | Escorpiones |

**`js/estadisticas-partidos.js` → `ESTADISTICAS`.** Por partido, `l` (local) y `v` (visita):

| Clave | Dato | Clave | Dato |
|---|---|---|---|
| `pos` | Posesión | `fal` | Faltas |
| `arco` | Tiros al arco | `tl` | Tiros libres |
| `fuera` | Tiros desviados | `am` | Amarillas |
| `bloq` | Tiros bloqueados | `ro` | Rojas |
| `esq` | Esquinas | `sb` | Saques de banda |
| `ata` | Ataques | `sm` | Saques de meta |
| `fj` | Fueras de juego | `ataj` | Paradas |

`ok` indica que el partido ya se revisó por segunda vez. `x` cuenta las búsquedas sin resultado.

**`js/estadisticas-jugadores.js` → `ESTADISTICAS_JUG`.** Suma del torneo por jugador: `go` goles, `as` asistencias, `pa` paradas, `gr` goles recibidos, `ti` tiros, `ta` al arco, `pc` pases clave, `pb` y `pt` pases buenos y totales, `re` regates, `en` entradas, `in` intercepciones, `dg` y `dt` duelos ganados y totales, `fc` y `fr` faltas cometidas y recibidas, `mi` minutos, `no` suma de notas, `pj` partidos con datos, `np` partidos con nota. `con` dice en cuántos partidos existe cada dato.

**`js/historia.js` → `HISTORIA`.** `equipos`, `torneos`, `partidos` desde 2010, `palmares` desde 1921 y `fichas` de jugadores.

**`js/noticias.json`.** Cada noticia lleva `t` titular, `u` enlace, `f` fuente, `d` fecha, `e` clubes e `i` imagen. También guarda `resumenes` (videos) y `avisos` (suspensiones).

## 8. Diseño

Fondo claro, líneas finas y mucho espacio. Sin cajas repetidas ni sombras.

| Color | Claro | Oscuro | Uso |
|---|---|---|---|
| `--papel` | `#f7f9f8` | `#0f1719` | Fondo |
| `--superficie` | `#ffffff` | `#182226` | Paneles |
| `--tinta` | `#14211c` | `#eef3f1` | Texto |
| `--tinta-2` | `#56655f` | `#a3b3ad` | Texto secundario |
| `--acento` | `#0e5c43` | `#5cc49a` | Navegación, enlaces y selección |
| `--dorado` | `#8f6200` | `#e9b949` | Líder y destacados |
| `--rojo` | `#c22f2f` | `#ff7a70` | Solo partidos en vivo |
| `--filete` | `#dce4e1` | `#2a373c` | Líneas y bordes |

- **Dónde se cambian:** al inicio de `css/estilos.css`. El resto del sitio los toma de ahí.
- **Letras:** Bodoni Moda en el logo y los títulos grandes; Instrument Sans en todo lo demás.
- **Tamaños:** 14, 16, 18, 21, 26 y 34 px (`--t-1` a `--t-6`). El texto normal mide 16.
- **Contraste mínimo:** 4,5 a 1 en textos; 3 a 1 en textos grandes e indicadores.
- **Colores de los clubes:** solo en detalles. `tonoClub` los ajusta para que se lean en cada fondo.
- **Movimiento:** se apaga si el dispositivo pide reducirlo.

## 9. Idiomas y textos

El sitio se escribe en español. `js/idioma.js` guarda las traducciones:

- `FRASES`: textos fijos.
- `REGLAS`: textos con números o nombres.

**Si cambias un texto en español, cambia también su clave ahí.** De lo contrario, saldrá en español en la versión en inglés. Los titulares de noticias no se traducen.

## 10. Cómo hacer cambios

Se necesita Python 3.12.

**1. Ver el sitio en la computadora,** desde la carpeta del proyecto:

```powershell
py -m http.server 8000
```

Luego abre http://localhost:8000. Si ves la versión anterior, presiona Ctrl + F5.

**2. Trabajar primero en una copia** (la rama `copia`), revisar el resultado y pasarlo a `main` solo cuando esté aprobado. Todo lo que llega a `main` se publica.

**3. Si cambiaste la plantilla, los títulos o los datos,** vuelve a escribir las páginas:

```powershell
py generar_paginas.py
```

Si cambió el diseño de las imágenes para compartir, sube `DISENO` en `generar_imagenes.py` y ejecútalo antes. Necesita `py -m pip install pillow`.

**4. Antes de publicar, revisa:**

- Celular (320 y 390 px) y computadora (1280 px).
- Modo claro y oscuro.
- Español e inglés.
- Que no haya claves ni datos personales: el repositorio es público.

### Cambios comunes

| Quiero… | Dónde |
|---|---|
| Cambiar un color | Inicio de `css/estilos.css`, y después `py generar_paginas.py` |
| Cambiar el menú o el pie | `plantilla.html`; los clubes del pie, en `js/agenda.js` |
| Cambiar el nombre corto de un club | `NOMBRE_CORTO` en `actualizar.py` |
| El canal de un partido | Sale solo: `noticias.py` lo lee en las notas de prensa; si los medios no coinciden no sale nada, y si nadie lo publicó sale el habitual del equipo de casa, «por confirmar». Para corregir uno, o si un club cambia de televisora: `js/canales.js` |
| Agregar un medio de noticias | `FUENTES` en `noticias.py` |
| Cambiar la velocidad del carrusel | `CAR.cada` en `js/noticias.js` |
| Ocultar la foto de un jugador | `EXCLUIR` en `fotos.py` |
| Anotar un resultado cambiado por Unafut | `resueltos` en `js/reglamento.js`, con enlace a la fuente. Ahí también va `sancionados`, que se vacía cada temporada |
| Quitar la animación de entrada | Borrar de `plantilla.html` la línea que pone `dataset.entra` |
| Mostrar asistencias y paradas | `MOSTRAR_JUGADORES = true` en `js/estadisticas.js`, tras revisar los datos |

### Actualizar los datos a mano

Lo más simple es GitHub: **Actions → Actualizar datos → Run workflow**. En la computadora:

```powershell
py actualizar.py
```

## 11. Mantenimiento

| Cuándo | Qué hacer |
|---|---|
| Cada semana | Mirar en GitHub, pestaña Actions, que los robots salgan en verde |
| Al empezar un torneo | Cambiar `TORNEO` en `actualizar.py` (de «Apertura» a «Clausura») y enlazar los partidos nuevos con `enlazar_sofascore.py` |
| Al definirse la fase final | Volver a enlazar esos partidos con Sofascore |
| Al empezar una temporada | Cambiar `TEMPORADA` en `actualizar.py` y revisar `COLORES` y `NOMBRE_CORTO` si hay clubes nuevos |
| Antes del 14 de diciembre de 2027 | Renovar el permiso de GitHub que usa Cloudflare. Si vence, los avisos se detienen |

En enero de 2027, para el Clausura, `TEMPORADA` sigue en `2026`: es la temporada 2026-27 de ESPN.

**Pendiente de corregir antes del Clausura:** el título se arma con `TORNEO` y `TEMPORADA` (al final de `actualizar.py`), así que diría «Torneo de Clausura 2026» en lugar de 2027.

## 12. Problemas frecuentes

| Qué pasa | Causa probable | Qué hacer |
|---|---|---|
| Veo la versión anterior | El navegador guardó la página | Ctrl + F5 |
| Los datos no avanzan | Un robot falló o no arrancó | Revisar Actions. Si no hay ejecuciones, revisar el Worker con `cloudflare/GUIA.md` |
| Un partido no tiene estadísticas | Highlightly no las tiene o se acabó el cupo del día | Leer el paso «Estadísticas de los partidos terminados» en Actions |
| Un partido no tiene alineación | No está enlazado con Sofascore y ESPN no la publicó | Usar `enlazar_sofascore.py` |
| Un cambio desapareció | Se editó un archivo que escribe un robot | Ver la sección 6 |
| Un texto sale en español en inglés | Falta su traducción | `js/idioma.js` |
| `localhost` no abre | El servidor local está apagado | Volver a ejecutar el comando de la sección 10 |
| Falla `actualizar.py` para todos | ESPN pudo cambiar su interfaz, que no tiene documentación oficial | Ajustar `actualizar.py` |

## 13. Cuentas y claves

| Servicio | Para qué | Qué se guarda y dónde |
|---|---|---|
| GitHub | Código y robots | Secreto `HIGHLIGHTLY_API_KEY`, en Settings → Secrets and variables → Actions |
| Cloudflare Pages | Publica el sitio | Nada |
| Cloudflare Worker `robots` | Avisa la hora a los robots | Secreto `GITHUB_TOKEN`, en Settings → Variables and Secrets |
| Highlightly | Estadísticas | La clave se ve al entrar en la cuenta |
| Google Search Console | Aparecer en Google | Código de verificación en `generar_paginas.py`; no es secreto |

**Ninguna clave va en un archivo, en un chat ni en una captura.** Si una se filtra, se anula en su servicio y se crea otra.

Para descargar estadísticas desde la computadora, copia la clave en Highlightly y ejecuta este comando. La lee de lo copiado, sin mostrarla ni guardarla:

```powershell
py -X utf8 estadisticas_partidos.py --copiada
```

## 14. Límites conocidos

- **Estadísticas por partido:** al 15 de diciembre hay 66 de 94 partidos. De San Carlos no hay ninguno.
- **Asistencias y paradas de la liga:** ESPN no las publica. El programa para traerlas de Highlightly está listo, pero todavía no ha llegado ningún dato y las listas están ocultas.
- **Tarjetas, cambios y partidos jugados:** ESPN solo da el detalle de algunos partidos. Son cifras mínimas.
- **Goles:** casi completos. Si falta el autor de alguno, la página lo indica.
- **Resultados de 2010 a 2012:** incompletos, así que las tablas de esos años son aproximadas.
- **Posición en la cancha:** es la habitual de cada jugador, porque ESPN no publica el esquema táctico.
- **Notas de los jugadores:** solo se ven en el recuadro de Sofascore.
- **Fotos:** 64 jugadores tienen; los demás salen con la camiseta de su club.

## 15. Créditos y aviso legal

- Sitio **no oficial**, sin relación con Unafut ni con los clubes.
- Los escudos pertenecen a cada club y se cargan desde ESPN solo para identificar a los equipos.
- El palmarés y los récords son de Wikipedia en español, con licencia **CC BY-SA 4.0**: hay que mantener el crédito.
- Las fotos pertenecen a sus autores; el crédito está en la ficha de cada jugador.
- De las noticias se muestran titular, medio, hora e imagen de vista previa, siempre con enlace a la nota. No se copian textos.
- Las alineaciones y notas se muestran con el recuadro oficial de Sofascore.

## 16. Historial

**14 de diciembre de 2026**

- Primera versión con datos reales del Apertura 2026.
- Estadísticas, fichas de jugadores e historia desde 1921.
- Escudos, fotos y noticias con carrusel.
- Partidos en vivo, modo oscuro e inglés.

**15 de diciembre de 2026**

- Dirección oficial `futboltico.pages.dev` y robots con horario de Cloudflare.
- Cuenta regresiva, avisos de partidos y menú del celular.
- Recuadro de Sofascore, logo nuevo y animación de entrada.
- Estadísticas de cada partido con Highlightly.
- Rediseño completo: partido con pestañas, portada, simulador y direcciones reales.
- Paleta nueva y cancha detrás del marcador.
- Imagen propia al compartir cada partido, equipo y jugador, y contenido completo para buscadores.
- Equipos rehecho: historia, palmarés, estadio, ídolos y rivalidades de los diez clubes, con fuentes y en dos idiomas; nombres de jugadores con sus tildes y revisión automática de los datos.
- «Escorpiones» como nombre corto y tabla «Cómo juega cada uno».
