# Logo nuevo y transiciones

Rama `logo-y-transiciones`. **Nada está publicado.**

Para verlo en la computadora, en la carpeta del proyecto:

```
py ver.py
```

## Resumen

- **Logo:** la F y la T comparten el travesaño y forman una portería; el brazo de la F es la tilde de «Fútbol». Se ve nítido a 16 px y no parece un escudo.
- **Entrada:** el logo se dibuja dentro del propio encabezado en 0,78 segundos, una vez por visita. Ya no hay pantalla que tape la página: antes duraba más de 2 segundos.
- **Al navegar:** el escudo, la foto del jugador o el marcador vuelan de la tarjeta a su ficha y vuelven al regresar. El resto entra deslizándose: hacia un lado al avanzar y hacia el otro al volver.
- **Detalles:** números que ruedan, filas y tarjetas que aparecen en cascada, goles en vivo animados, indicadores que se deslizan bajo los menús y un círculo que cambia entre claro y oscuro.
- **Sin librerías nuevas:** todo usa lo que ya trae el navegador.
- **Pruebas:** 150 en celular y computadora, todas en verde, incluidas las nuevas de movimiento.
- **Arreglo de paso:** el texto ahora aparece unos 300 ms antes en celulares (más abajo).

## Parte 1: el logo

### Los cuatro conceptos

![Los cuatro conceptos a 100, 48, 32 y 16 px](logo/capturas/conceptos.png)

| | Idea | Original | A 16 px | Con el sitio | Un color | ¿Parece IA? |
|---|---|---|---|---|---|---|
| **A. La portería** | La F y la T comparten el travesaño; la tilde entra en el arco. | Alta: no se parece a los escudos de los clubes | Nítido: cada trazo cae en 2 px exactos | Verde y dorado, los del sitio | Sí | No: una sola idea, todo a escala |
| B. La tilde | «Fútbol» se escribe con tilde, y la tilde entra en la u. | Alta | Muy bueno | Bueno | Sí | Algo: se confunde con el icono de «descargar» |
| C. Ida y vuelta | La t es la f reflejada, como una serie de dos partidos. | Media: hay muchos monogramas «ft» | Bueno | Bueno | Sí | No, pero solo se entiende si alguien lo explica |
| D. El tablero | Las iniciales encendidas en bombillos de marcador. | Media | Malo: a 16 px es una mancha | Regular | Sí | Sí: puntos que imitan un estilo |

**Ganó A** porque es el único que dice tres cosas a la vez: iniciales, portería y tilde, con dos formas y un solo grosor. El dibujo, los colores y la letra están en la [guía del logo](logo/GUIA.md). Los otros tres están en [logo/alternativas/](logo/alternativas/).

### Cómo se ve

| Computadora | Celular |
|---|---|
| ![](logo/capturas/encabezado-computadora-claro.png) | ![](logo/capturas/encabezado-celular-claro.png) |
| ![](logo/capturas/encabezado-computadora-oscuro.png) | ![](logo/capturas/encabezado-celular-oscuro.png) |

Pestaña, pantalla de inicio y WhatsApp. Es una simulación hecha con los archivos reales, porque una prueba automática no puede fotografiar un teléfono:

![Pestaña, pantalla de inicio y vista previa en WhatsApp](logo/capturas/maqueta.png)

### Archivos

- `img/logo/`: símbolo, nombre, horizontal y vertical. Cada uno a color, en negro, en blanco y para modo oscuro, más la versión sobre verde. Son SVG limpios, con título accesible.
- `img/icono.svg` y `favicon.ico` (16, 32 y 48 px).
- `img/icono-180.png` para iPhone, `img/icono-192.png` y `img/icono-512.png` para Android, e `img/icono-lleno-512.png` para Android con recorte.
- Imagen para compartir nueva: `img/compartir/general.jpg`. Las 480 de partidos, clubes y jugadores también llevan el logo nuevo.

## Parte 2: las transiciones

GIF cuadro a cuadro, en [transiciones/](transiciones/), en celular y computadora:

| Qué | Celular | Computadora |
|---|---|---|
| Escudo de la galería a la ficha, y vuelta | [ver](transiciones/escudo-de-equipos-a-ficha-celular.gif) | [ver](transiciones/escudo-de-equipos-a-ficha-computadora.gif) |
| Escudo de la tabla a la ficha | [ver](transiciones/escudo-de-tabla-a-ficha-celular.gif) | [ver](transiciones/escudo-de-tabla-a-ficha-computadora.gif) |
| Partido a su centro de partido | [ver](transiciones/partido-a-su-centro-celular.gif) | [ver](transiciones/partido-a-su-centro-computadora.gif) |
| Foto del jugador a su ficha | [ver](transiciones/foto-del-jugador-celular.gif) | [ver](transiciones/foto-del-jugador-computadora.gif) |
| Claro y oscuro | [ver](transiciones/claro-y-oscuro-celular.gif) | [ver](transiciones/claro-y-oscuro-computadora.gif) |
| Filas que entran y números que ruedan | [ver](transiciones/filas-y-numeros-celular.gif) | [ver](transiciones/filas-y-numeros-computadora.gif) |
| Gol en vivo | [ver](transiciones/gol-en-vivo-celular.gif) | [ver](transiciones/gol-en-vivo-computadora.gif) |
| Indicador del menú del club | [ver](transiciones/menu-del-club-celular.gif) | [ver](transiciones/menu-del-club-computadora.gif) |
| Entrada del logo | [ver](transiciones/entrada-del-logo-celular.gif) | [ver](transiciones/entrada-del-logo-computadora.gif) |

![Escudo de la galería a la ficha](transiciones/escudo-de-equipos-a-ficha-celular.gif) ![Partido a su centro](transiciones/partido-a-su-centro-celular.gif)

### Reglas que se cumplen

- **Solo se mueve lo barato:** posición, tamaño, transparencia y recortes. Nada obliga a recalcular la página.
- **Tiempos y curvas en un solo lugar:** 160, 260 y 380 ms, con tres curvas, al inicio de `css/movimiento.css`.
- **Menos movimiento:** si el teléfono lo pide, no se anima nada. Hay una prueba que lo comprueba.
- **Navegadores viejos:** sin View Transitions, la página cambia igual y sin errores. También tiene prueba.
- **El gesto de volver del iPhone** no se anima dos veces.
- **Primera visita:** lo que ya se está viendo no se esconde para animarlo; solo entra lo de más abajo.

### Fluidez

Medida en un celular emulado con el procesador 4 veces más lento, como uno de gama media:

- Al bajar por la portada: no hubo ni un cuadro lento.
- Al cambiar de página hay un solo cuadro largo, de 80 a 180 ms: el momento de dibujar la página nueva. Después, la animación corre fluida, unos 100 cuadros en 0,65 segundos.

## Velocidad

Lighthouse, mediana de tres mediciones por página, en la misma computadora. «Antes» es la versión publicada.

| Página | Celular antes | Celular ahora | Carga antes | Carga ahora | Saltos (CLS) ahora | Computadora antes | Computadora ahora |
|---|---|---|---|---|---|---|---|
| Portada | 98 | 99 | 2,2 s | 2,1 s | 0,001 | 100 | 100 |
| Tabla | 96 | 97 | 2,8 s | 2,6 s | 0,000 | 100 | 100 |
| Noticias | 69 | 78 | 7,8 s | 5,9 s | 0,003 | 81 | 93 |
| Equipos | 95 | 97 | 2,8 s | 2,6 s | 0,000 | 100 | 100 |
| Club | 95 | 96 | 2,9 s | 2,8 s | 0,001 | 100 | 100 |
| Jugador | 98 | 97 | 2,3 s | 2,5 s | 0,006 | 95 | 96 |
| Partido | 95 | 95 | 2,8 s | 2,8 s | 0,002 | 100 | 100 |

«Carga» es lo que tarda en verse lo principal en un celular de gama media con red lenta. Un CLS por debajo de 0,1 significa que nada salta.

- **Accesibilidad y buscadores:** 100 en todas, antes y ahora.
- **Buenas prácticas:** 100, salvo la portada en computadora, que marca 77 antes y ahora por una cookie de Wikimedia en las fotos de los ídolos. No depende del sitio.
- **Jugador en celular** marca un punto menos. Al medir las dos versiones alternadas seis veces, quedaron igual (97 y 97). Con un navegador real, la versión nueva pinta igual o antes.
- **Noticias** depende de las fotos de los medios: varía entre mediciones.

### Un arreglo encontrado de paso

Las letras de espera que se agregaron en la publicación anterior escondían el texto unos 300 ms mientras el teléfono las buscaba. Ahora el texto aparece de una vez: en un celular de gama media emulado, el primer texto pasa de 0,72 a 0,40 segundos.

## Decisiones

En [DECISIONES.md](DECISIONES.md), sección «Logo y transiciones». Lo principal:

- **Sin librerías:** View Transitions, Web Animations y CSS. Motion no hacía falta.
- **El código de movimiento baja aparte** y se ejecuta después de mostrar la página. Así no la retrasa.
- **Los números ruedan encima del número real**, que nunca cambia: los lectores de pantalla leen siempre la cifra correcta.

## Lo que no se pudo

- **Videos en MP4:** no hay un convertidor instalado. Los GIF se hicieron cuadro a cuadro: se ven completos y sin saltos.
- **Fotos de un teléfono real:** las de la pestaña, la pantalla de inicio y WhatsApp son simulaciones con los archivos reales.
- **Tipografía:** el nombre usa Familjen Grotesk solo en el logo, como dibujo. Las letras del resto del sitio no cambian.
