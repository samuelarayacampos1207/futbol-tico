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
  "partidos/fechas": ["Todos los partidos por fecha", "Todos los partidos del torneo en orden de fecha, con filtro por equipo."],
  "partidos/cuadro": ["Cuadro de la fase final", "Semifinales y final de la Primera División de Costa Rica en un solo cuadro."],
  "calendario": ["Calendario de la Primera División", "Suscríbete al calendario de tu equipo o de toda la Primera División de Costa Rica en Google, iPhone u Outlook. Se actualiza solo."],
  "estadisticas": ["Goleadores de la Primera División", "Los máximos goleadores del torneo de Costa Rica y los minutos en que caen los goles."],
  "estadisticas/jugadores": ["Estadísticas de jugadores", "Goles, partidos, titularidades y tarjetas de los jugadores de la Primera División de Costa Rica."],
  "estadisticas/equipos": ["Estadísticas de equipos", "Mejor ataque, mejor defensa, vallas invictas y rendimiento en casa y de visita en la Primera División de Costa Rica."],
  "equipos": ["Equipos de la Primera División", "Los clubes de la Primera División de Costa Rica: partidos, plantel, noticias e historia."],
  "equipos/mapa": ["Mapa de los equipos", "Dónde juega cada club de la Primera División de Costa Rica, en un mapa."],
  "equipos/comparar": ["Comparar dos equipos", "Dos clubes de la Primera División lado a lado: temporada, forma, cara a cara y títulos."],
  "simulador": ["Simulador de resultados", "Pon los marcadores que faltan y mira qué pasaría en la serie y en la tabla de la Primera División de Costa Rica."],
  "historia": ["Campeones de Costa Rica desde 1921", "Todos los campeones de la Primera División de Costa Rica, torneo por torneo, con subcampeones y goleadores."],
  "historia/records": ["Récords de la Primera División", "Máximos goleadores históricos, más partidos jugados, más títulos y tabla de todos los tiempos del fútbol de Costa Rica."],
  "historia/torneos": ["Torneos desde 2010", "Resultados y posiciones de los torneos de Costa Rica desde 2010."],
  "historia/duelos": ["Cara a cara entre equipos de Costa Rica", "Elige dos equipos y mira cómo les ha ido entre ellos en la Primera División desde 2010."]
};
const PAGINAS_EN = {
  "": ["Fútbol Tico: Costa Rica table, fixtures and news", "Standings, upcoming matches, results and news from Costa Rica's Primera División, up to date and all in one place."],
  "noticias": ["Costa Rican football news", "The latest Primera División headlines, gathered from Costa Rican outlets with a link to every story."],
  "tabla": ["Costa Rica Primera División table", "Positions, points, goals and form of every team in Costa Rica's Primera División."],
  "tabla/acumulada": ["Combined table and relegation", "Apertura and Clausura points added together: the fight against relegation in Costa Rica's Primera División."],
  "tabla/local": ["Home table", "Points, goals and results of Costa Rica's Primera División teams in home matches."],
  "tabla/visita": ["Away table", "Points, goals and results of Costa Rica's Primera División teams in away matches."],
  "partidos": ["Fixtures and results by round", "Fixtures and results of Costa Rica's Primera División, round by round, with semi-finals and final."],
  "partidos/fechas": ["All matches by date", "Every match of the tournament in date order, with a filter by team."],
  "partidos/cuadro": ["Knockout bracket", "Semi-finals and final of Costa Rica's Primera División in one bracket."],
  "calendario": ["Primera División calendar", "Subscribe to your team's calendar or the whole Costa Rican Primera División in Google, iPhone or Outlook. It updates by itself."],
  "estadisticas": ["Primera División top scorers", "The top scorers of the Costa Rican tournament and the minutes in which goals are scored."],
  "estadisticas/jugadores": ["Player stats", "Goals, matches, starts and cards of the players in Costa Rica's Primera División."],
  "estadisticas/equipos": ["Team stats", "Best attack, best defence, clean sheets and home and away form in Costa Rica's Primera División."],
  "equipos": ["Primera División teams", "The clubs of Costa Rica's Primera División: matches, squad, news and history."],
  "equipos/mapa": ["Map of the teams", "Where every club in Costa Rica's Primera División plays, on a map."],
  "equipos/comparar": ["Compare two teams", "Two Primera División clubs side by side: season, form, head to head and titles."],
  "simulador": ["Results simulator", "Enter the missing scores and see what would happen in the tie and in Costa Rica's Primera División table."],
  "historia": ["Champions of Costa Rica since 1921", "Every champion of Costa Rica's Primera División, tournament by tournament, with runners-up and top scorers."],
  "historia/records": ["Primera División records", "All-time top scorers, most appearances, most titles and the all-time table of Costa Rican football."],
  "historia/torneos": ["Tournaments since 2010", "Results and standings of Costa Rica's tournaments since 2010."],
  "historia/duelos": ["Head to head between Costa Rican teams", "Pick two teams and see how they have fared against each other in the Primera División since 2010."]
};
/* Lo que se agrega al título en las páginas de cada partido, equipo… */
const DETALLE = { "partido": "goles, alineaciones y estadísticas", "equipo": "historia, palmarés, plantel y partidos", "jugador": "goles y estadísticas", "partidos": "partidos y resultados", "historia": "posiciones y resultados" };
const DETALLE_EN = { "partido": "goals, line-ups and stats", "equipo": "history, honours, squad and matches", "jugador": "goals and stats", "partidos": "fixtures and results", "historia": "standings and results" };
