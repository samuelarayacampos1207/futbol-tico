/* Título y descripción de las secciones, para el buscador y la pestaña del navegador.
   También lo lee generar_paginas.py: dentro de PAGINAS tiene que ser JSON válido. */
const PAGINAS = {
  "": ["Fútbol Tico: tabla, partidos y noticias de Costa Rica", "Tabla de posiciones, próximos partidos, resultados y noticias de la Primera División de Costa Rica, al día y en un solo lugar."],
  "noticias": ["Noticias del fútbol de Costa Rica", "Los titulares más recientes de la Primera División, reunidos de los medios de Costa Rica y con enlace a cada nota."],
  "tabla": ["Tabla de posiciones de la Primera División", "Posiciones, puntos, goles y racha de los equipos de la Primera División de Costa Rica."],
  "tabla/acumulada": ["Tabla acumulada y descenso", "Puntos del Apertura y del Clausura sumados: así va la lucha por no descender en la Primera División de Costa Rica."],
  "tabla/local": ["Tabla de local", "Puntos, goles y resultados de los equipos de la Primera División de Costa Rica en los partidos de casa."],
  "tabla/visita": ["Tabla de visita", "Puntos, goles y resultados de los equipos de la Primera División de Costa Rica en los partidos fuera de casa."],
  "partidos": ["Partidos y resultados por jornada", "Calendario y resultados de la Primera División de Costa Rica, jornada por jornada, con semifinales y final."],
  "calendario": ["Calendario de la Primera División", "Suscríbete al calendario de tu equipo o de toda la Primera División de Costa Rica en Google, iPhone u Outlook. Se actualiza solo."],
  "estadisticas": ["Goleadores de la Primera División", "Los máximos goleadores del torneo de Costa Rica y los minutos en que caen los goles."],
  "estadisticas/jugadores": ["Estadísticas de jugadores", "Goles, partidos, titularidades y tarjetas de los jugadores de la Primera División de Costa Rica."],
  "estadisticas/equipos": ["Estadísticas de equipos", "Mejor ataque, mejor defensa, vallas invictas y rendimiento en casa y de visita en la Primera División de Costa Rica."],
  "equipos": ["Equipos de la Primera División", "Los clubes de la Primera División de Costa Rica: partidos, plantel, noticias e historia."],
  "simulador": ["Simulador de resultados", "Pon los marcadores que faltan y mira qué pasaría en la serie y en la tabla de la Primera División de Costa Rica."],
  "historia": ["Campeones de Costa Rica desde 1921", "Todos los campeones de la Primera División de Costa Rica, torneo por torneo, con subcampeones y goleadores."],
  "historia/records": ["Récords de la Primera División", "Máximos goleadores históricos, más partidos jugados, más títulos y tabla de todos los tiempos del fútbol de Costa Rica."],
  "historia/torneos": ["Torneos desde 2010", "Resultados y posiciones de los torneos de Costa Rica desde 2010."],
  "historia/duelos": ["Cara a cara entre equipos de Costa Rica", "Elige dos equipos y mira cómo les ha ido entre ellos en la Primera División desde 2010."]
};
/* Lo que se agrega al título en las páginas de cada partido, equipo… */
const DETALLE = { "partido": "goles, alineaciones y estadísticas", "equipo": "historia, palmarés, plantel y partidos", "jugador": "goles y estadísticas", "partidos": "partidos y resultados" };
