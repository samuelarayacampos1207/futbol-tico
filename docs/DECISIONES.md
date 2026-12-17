# Decisiones

Qué se eligió, por qué y qué se descartó.

| Tema | Decisión | Por qué |
|---|---|---|
| **Astro u otro sistema** | No. Se mantiene el generador en Python. | Las 1 132 páginas ya salen escritas en HTML, en segundos y sin instalar nada. Migrar sería rehacer todo para llegar al mismo resultado. |
| **Inglés** | Dirección propia: `/en/…`, escrita en el HTML. | Antes se traducía en el navegador y Google no lo veía. La misma lista de frases sirve para el generador y para la página, así no se contradicen. |
| **Un solo archivo de JavaScript** | Sí, se une al generar. | Había más de 20 archivos. Los originales siguen separados para trabajar cómodo. |
| **Probabilidades** | Modelo de Poisson, 10 000 repeticiones, explicado en la página. | Es simple, se puede explicar en tres frases y con los mismos datos da lo mismo. No se publica «probabilidad de ser campeón»: con pocos partidos de eliminatoria sería adivinar. |
| **Calendario del Clausura** | Mientras no exista, se supone todos contra todos, en casa y fuera. | Es el [formato anunciado](https://www.nacion.com/puro-deporte/futbol/como-se-jugara-la-primera-division-con-10-o-12/YTJPN6WA7BGAXCQLORX5USBL6M/story/). La página lo dice. |
| **Semifinal decidida en la mesa** | Si la final la juega quien perdió en la cancha, pasa ese equipo y se explica. | Ocurrió el 15 de diciembre de 2026. Manda quién juega la final según ESPN, no el marcador. |
| **Mapa** | Dibujo propio de 3 KB con datos de Natural Earth (dominio público). | Un mapa de Google o Leaflet pesa cientos de KB y avisa a terceros de cada visita. |
| **Buscador** | Propio, sobre los datos que la página ya tiene. | Pagefind es bueno para textos largos; aquí se buscan nombres y habría que descargar un índice aparte. |
| **Mi equipo** | Se guarda solo en el dispositivo. | Sin cuentas, sin datos personales, sin costo. |
| **Sin conexión** | Primero la red y, si falla, lo guardado con su hora. | En un sitio de resultados, mostrar algo viejo sin decirlo sería peor que no mostrar nada. |
| **Avisos al teléfono** | Worker + D1, escrito y probado, pero apagado. | Necesita claves y recursos en su cuenta de Cloudflare. El aviso va vacío y el teléfono pide el texto: menos código, y cabe en el plan gratis. |
| **KV** | No. | D1 hace lo mismo aquí y permite buscar por club. |
| **Workers para todo el sitio** | No. | Páginas escritas son más rápidas y no tienen límite de visitas. |
| **Datos en vivo** | Siguen viniendo de ESPN al navegador. | Funciona, es gratis y no pasa por ningún servidor propio que pueda caerse. |
| **Imágenes para compartir** | Se mantienen: ya hay una por partido, club y jugador. | — |
| **Pruebas** | Playwright, axe y Lighthouse CI, todas gratis y con licencia libre. | Solo se usan al revisar: no agregan nada a lo que descarga el visitante. |
| **Analítica** | Cloudflare Web Analytics, si usted la activa. | No usa cookies y no hace falta aviso de consentimiento. |
| **Agrupar noticias** | Reglas simples: tres palabras importantes en común, la mitad del titular y menos de 36 horas. | No cuesta nada y se entiende. Prefiere dejar dos notas separadas antes que juntar dos distintas. |

## Logo y transiciones

| Tema | Decisión | Por qué |
|---|---|---|
| **Librería de animación** | Ninguna. View Transitions, Web Animations y CSS. | El navegador ya hace todo lo pedido. Motion sumaría peso y un segundo sistema de animación. |
| **Entrada del logo** | Ocurre dentro del encabezado, en 780 ms, una vez por visita. | La anterior tapaba la página más de dos segundos. Ahora se lee desde el primer instante. |
| **Primera página** | Lo que ya se ve no se anima; solo lo que está más abajo. | La página llega escrita desde el servidor. Esconderla para hacerla aparecer la haría más lenta y la haría parpadear. |
| **Números** | Rueda una tira de cifras; el número real no se toca. | Reescribirlo en cada cuadro obliga a recalcular la página, y un lector de pantalla leería cifras falsas. |
| **Datos que llegan a media transición** | Esperan a que termine. | Volver a dibujar corta la animación. Son 0,4 segundos como máximo. |
| **Gesto de volver del teléfono** | Si el navegador ya lo anima, el sitio no lo anima otra vez. | Se vería doble. |
| **Cambio de idioma** | Sin transición. | Carga una página distinta, no cambia de sección. |
| **Nombre en el logo** | Familjen Grotesk, guardada como dibujo. | No se descarga otra letra y siempre se ve igual. |
| **Código del movimiento** | Va en un archivo aparte (js/todo-movimiento.js) que corre después de mostrar la página. | Dentro del paquete principal, retrasaba la tabla en celulares lentos. Mientras no llega, todo funciona sin animar. |
| **Letras de espera** | Se muestran de una vez (font-display: swap). | Antes el texto se escondía unos 300 ms mientras el teléfono las buscaba. |
