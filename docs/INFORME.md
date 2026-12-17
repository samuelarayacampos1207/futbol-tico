# Informe de la mejora total

Publicado el 16 de diciembre de 2026 en <https://futboltico.pages.dev>. Para verlo en la computadora: `py ver.py` en la carpeta del proyecto.

Cómo publicar y deshacer: [COMO-PUBLICAR.md](COMO-PUBLICAR.md). Por qué se eligió cada cosa: [DECISIONES.md](DECISIONES.md). Qué se encontró: [AUDITORIA.md](AUDITORIA.md). Datos sin confirmar: [PENDIENTES-REVISION.md](PENDIENTES-REVISION.md).

## Resumen

- 1 132 páginas, la mitad en inglés, revisadas sin enlaces rotos.
- 132 pruebas en celular y computadora, todas en verde. Incluyen accesibilidad WCAG 2.2 AA en modo claro y oscuro.
- Igual de rápido que la versión publicada o un poco más, aun con todo lo nuevo.
- Costo: cero.

## Qué cambió

### 1. Buscadores y compartir
- Cada página existe en inglés con su propia dirección (`/en/…`) y Google puede leerla.
- Título y descripción distintos en cada página, con imagen para compartir.
- Google recibe los datos de partidos, clubes y jugadores en su formato, y la ruta de cada página.
- Botón **Compartir** en partidos, clubes y jugadores.

### 2. Portada
- Orden: lo urgente, su equipo, la tabla y las noticias.
- El aviso de un partido suspendido enseña de primero la noticia más reciente.

### 3. Página del partido
- Árbitro, cuando ESPN lo publica.
- **En la prensa**: lo que escribieron los medios sobre ese partido.
- Ya existían y se mantienen: línea de tiempo, alineaciones, estadísticas, cara a cara, canal y calendario.

### 4. Partidos
- **Por fecha**: todos los partidos en orden, con filtro por equipo.
- **Fase final**: cuadro de semifinales, final y gran final. Si una serie se decide en la mesa, lo dice.

### 5. Tabla
- **En vivo**: se mueve con los goles de los partidos en juego y muestra cuántos puestos sube o baja cada club.
- **Desciende**: probabilidad de cada club, con el método explicado. Hoy: Pérez Zeledón 81 %, Escorpiones 16 %, Inter 2 %, Herediano 1 %.
- **Semis**: aparecerá sola en el Clausura, mientras falten jornadas.

### 6. Estadísticas
- Sin tablas nuevas: no hay una fuente gratuita con asistencias ni minutos completos. El detalle está en los pendientes.

### 7. Equipos
- **Mapa** de dónde juega cada club, con el Valle Central ampliado.
- **Comparar** dos equipos: temporada, cara a cara e historia.

### 8. Jugadores
- Sin cambios de diseño. Dos jugadores con el mismo nombre ya se distinguen en Google.

### 9. Noticias
- **Lo cuentan N medios**: la misma noticia sale una sola vez, con los demás titulares debajo.
- Las de su equipo, de primero.

### 10. Historia
- Revisada: 4 235 partidos sin datos imposibles. No necesitó cambios.
- En 59 de los 123 campeonatos la columna «Final» lleva un guion: la fuente no da marcador, muchas veces porque se ganaba por puntos.

### 11. Mi equipo
- Se elige con la estrella de cada club o en la portada. Se guarda solo en el dispositivo.
- Lo destaca en la portada, la tabla, los partidos y las noticias.
- **Avisos al teléfono**: escritos y probados, pero apagados. Necesitan 15 minutos suyos en Cloudflare.

### 12. Buscador
- En el encabezado. Encuentra equipos, jugadores, partidos, noticias y secciones; acepta apodos y estadios. También abre con `/` o `Ctrl+K`.

### 13. Calidad
- Revisión automática de datos y enlaces, y pruebas en GitHub cada vez que cambie el código.
- **Sin conexión**: abre con lo último que se guardó y avisa de cuándo es.
- **Se puede instalar** como aplicación.
- Las letras se cargan desde el sitio: Google ya no se entera de cada visita.
- El diccionario de inglés solo lo descarga quien lee en inglés.

## Velocidad

Lighthouse, mediana de tres mediciones en la misma computadora. Rendimiento sobre 100.

| Página | Celular antes | Celular ahora | Carga antes | Carga ahora | Computadora antes | Computadora ahora |
|---|---|---|---|---|---|---|
| Portada | 97 | 99 | 2,5 s | 2,1 s | 100 | 100 |
| Tabla | 97 | 97 | 2,5 s | 2,6 s | 100 | 100 |
| Noticias | 95 | 95 | 2,8 s | 2,8 s | 99 | 99 |
| Equipos | 97 | 97 | 2,5 s | 2,5 s | 100 | 100 |
| Club | 95 | 95 | 2,9 s | 2,8 s | 100 | 100 |
| Jugador | 99 | 98 | 1,7 s | 2,3 s | 95 | 95 |
| Partido | 96 | 98 | 2,8 s | 2,4 s | 100 | 100 |

«Carga» es lo que tarda en verse lo principal en un celular de gama media con red lenta.

La accesibilidad y la nota para buscadores son 100 en todas. «Buenas prácticas» es 100, salvo en las páginas con video de YouTube, que baja a 77 por las cookies de YouTube; ya ocurría antes.

Las diferencias de uno o dos puntos son ruido normal de la medición. Jugador dio 99 y 98, pero al medir las dos versiones alternadas, seis veces cada una, la nueva quedó igual o mejor.

La meta era cargar en menos de 2,5 segundos en el celular. Noticias y Club la pasan por unas décimas, porque dependen de fotos y video de otros servidores; antes también.

## Lo que no se pudo hacer

| Qué | Por qué | Alternativa |
|---|---|---|
| Asistencias, minutos y goles por 90 | ESPN y Highlightly gratis no los dan completos. | Las tablas salen solas si aparecen los datos. |
| Lesionados y sancionados | No hay fuente libre. | Titulares sobre el partido, en «En la prensa». |
| Avisos activos | Necesitan claves en su cuenta. | Todo listo, con guía paso a paso. |
| Estadísticas de visitas | Cambia su cuenta de Cloudflare. | Un botón, explicado en la guía. |
| Calendario del Clausura | ESPN no lo publica todavía. | Entra solo cuando salga. |
| Probar la tabla en vivo con un partido real | No hay partidos de fase regular hasta enero. | Probada con un partido simulado. |

## Capturas

En [capturas/](capturas/), en celular y computadora, claro y oscuro.

| | Antes | Después |
|---|---|---|
| Portada | ![](capturas/portada-computadora-claro-antes.jpg) | ![](capturas/portada-computadora-claro-despues.jpg) |
| Tabla | ![](capturas/tabla-computadora-claro-antes.jpg) | ![](capturas/tabla-computadora-claro-despues.jpg) |
| Noticias | ![](capturas/noticias-celular-oscuro-antes.jpg) | ![](capturas/noticias-celular-oscuro-despues.jpg) |
| Club | ![](capturas/equipo-celular-claro-antes.jpg) | ![](capturas/equipo-celular-claro-despues.jpg) |
| Partido | ![](capturas/partido-celular-claro-antes.jpg) | ![](capturas/partido-celular-claro-despues.jpg) |

Páginas nuevas: [cuadro final](capturas/cuadro-computadora-claro.jpg) · [por fecha](capturas/fechas-computadora-claro.jpg) · [mapa](capturas/mapa-computadora-claro.jpg) · [comparar](capturas/comparar-computadora-claro.jpg) · [buscador](capturas/buscador-computadora-claro.jpg) · [inglés](capturas/ingles-computadora-claro.jpg)

## Tecnologías nuevas

| Cuál | Para qué | ¿La descarga el visitante? |
|---|---|---|
| Service Worker y manifiesto | Sin conexión e instalación | Sí, 2 KB |
| Playwright, axe, Lighthouse CI | Pruebas | No |
| Cloudflare D1 y Web Push | Avisos (apagado) | No |
| Natural Earth | Contorno del mapa | Sí, 3 KB |
