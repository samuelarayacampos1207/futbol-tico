/* Idioma (español o inglés) y modo claro u oscuro.
   El sitio se escribe en español. En inglés, cada texto que aparece en la página se busca aquí:
   primero en FRASES (texto exacto) y después en REGLAS (textos con números o nombres).
   Lo que no está en ninguna lista se queda en español: nombres propios y titulares de prensa.
   Si cambias un texto del sitio, cambia también su clave en este archivo. */
/* RAIZ: carpeta del sitio, de donde salen los archivos. BASE: de donde parten los enlaces; en inglés todo está bajo /en/ */
const RAIZ = new URL("..", document.currentScript.src).pathname;
const IDIOMA = /^en(\/|$)/.test(location.pathname.slice(RAIZ.length)) ? "en" : "es";
const BASE = RAIZ + (IDIOMA === "en" ? "en/" : "");
const guardado = { leer: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, poner: (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } } };
const region = () => (IDIOMA === "en" ? "en-US" : "es-CR");

const FRASES = {
  // equipos y ficha de cada club
  "Elige un club para conocer su temporada, su historia y su plantel.": "Pick a club to explore its season, history and squad.", "Sin títulos de liga": "No league titles",
  "Apodo": "Nickname", "Ciudad": "City", "Fundación": "Founded", "Títulos de liga": "League titles", "Secciones del club": "Club sections", "Temporada": "Season", "Temporada actual": "Current season",
  "Próximo partido": "Next match", "los más recientes": "most recent", "Por jugar": "To be played", "Momentos clave": "Key moments", "Ver más momentos": "More moments", "Ver menos": "Show less", "Fuentes:": "Sources:",
  "Palmarés": "Honours", "Todos los campeones": "All champions", "Copas nacionales": "National cups", "Títulos internacionales": "International titles", "Subcampeonatos de liga": "League runner-up finishes", "Ver la lista": "View list",
  "Subcampeón:": "Runner-up:", "Plantel": "Squad", "Estadio": "Stadium", "Final ante": "Final v", "En la liga, los marcadores llevan primero los goles del campeón.": "In the league, scores list the champion's goals first.",
  "El estadio": "The stadium", "Inauguración": "Opened", "Capacidad": "Capacity", "Ídolos y récords": "Legends and records", "Ídolos": "Legends", "Técnicos campeones de liga": "League-winning coaches", "Goleadores del campeonato": "League top scorers",
  "Rivalidades": "Rivalries", "cara a cara desde 2010": "head to head since 2010", "ganados": "won", "empatados": "drawn", "perdidos": "lost",
  // navegación y pie
  "Portada": "Home", "Noticias": "News", "Tabla": "Table", "Partidos": "Matches", "Estadísticas": "Stats", "Equipos": "Teams", "Historia": "History",
  "Secciones": "Sections", "Vistas": "Views", "Rondas": "Rounds", "Fútbol Tico, portada": "Fútbol Tico, home",
  "Navegación rápida": "Quick navigation", "Más": "More", "Más secciones": "More sections", "Fuentes": "Sources", "Medios de prensa": "News outlets", "Volver arriba": "Back to top",
  "Resultados, estadísticas, historia y titulares de la Primera División de Costa Rica, en un solo lugar.": "Results, stats, history and headlines from Costa Rica's Primera División, all in one place.",
  "Sitio independiente hecho por aficionados, sin relación con la Unafut, la Fedefútbol ni los clubes. Los titulares y sus imágenes pertenecen al medio que los publica y enlazan a la nota original. Los escudos pertenecen a cada club. El crédito de las fotos de jugadores está en la ficha de cada uno.": "An independent fan-made site, not affiliated with Unafut, Fedefútbol or the clubs. Headlines and their images belong to the outlets that publish them and link to the original story. Crests belong to their clubs. Player photo credits are on each player's page.",
  // cuenta regresiva y avisos
  "Cuenta regresiva": "Countdown", "día": "day", "días": "days", "hora": "hour", "horas": "hours", "Por comenzar": "About to start", "Ver la previa": "View preview", "Ver todos": "View all",
  "Aplazado": "Postponed", "Cancelado": "Cancelled", "Retrasado": "Delayed", "En duda": "In doubt", "Hora por confirmar": "Time to be confirmed", "Sin confirmar": "Unconfirmed", "Aplaz.": "Postp.",
  "Así lo indica ESPN, que todavía no publica una fecha nueva.": "According to ESPN, which has not published a new date yet.",
  "ESPN indica que el inicio se retrasó.": "ESPN reports a delayed kick-off.",
  "Ya pasó la hora prevista y la fuente no confirma si se jugó.": "The scheduled time has passed and the source does not confirm whether it was played.",
  "Ya pasó la hora prevista y la fuente aún no marca el inicio.": "The scheduled time has passed and the source has not marked the kick-off yet.",
  "El partido de ida está en el aire, así que esta fecha también podría cambiar.": "The first leg is up in the air, so this date could change too.",
  "Hay noticias que podrían cambiar la fecha de este partido.": "There is news that could change the date of this match.",
  "La fuente todavía no confirma la hora.": "The source has not confirmed the time yet.", "Lo más reciente": "Latest",
  "Primera División de Costa Rica": "Costa Rica Primera División", "Fútbol de Costa Rica": "Costa Rican football",
  "Fútbol Tico: tabla, partidos y noticias de Costa Rica": "Fútbol Tico: Costa Rican football table, matches and news",
  // frente a frente y simulador
  "Frente a frente": "Head to head", "Ver todo": "View all", "No hay partidos anteriores entre estos equipos en el archivo.": "There are no earlier matches between these teams in the archive.",
  "¿Y si…?": "What if…?", "¿Y si…? Simula los resultados": "What if…? Simulate the results", "Simulador": "Simulator", "La tabla": "The table", "Cambio": "Change", "sube": "up", "baja": "down", "Borrar": "Clear", "Empezar de nuevo": "Start over", "Jornada": "Round",
  "Pon los marcadores que quieras y mira qué pasaría. Es un juego: no es un pronóstico ni cambia los datos del sitio.": "Enter any scores you like and see what would happen. It's just for fun: it is not a prediction and does not change the site's data.",
  "Pon un marcador para ver qué pasaría.": "Enter a score to see what would happen.", "llegaría con ventaja al otro partido.": "would take a lead into the other match.", "La serie llegaría empatada al otro partido.": "The tie would be level going into the other match.",
  "Empate en el global: se decidiría después de los 90 minutos, con tiempo extra o penales.": "Level on aggregate: it would be decided after the 90 minutes, in extra time or on penalties.",
  "pasaría a la final.": "would reach the final.", "sería campeón.": "would be champions.", "jugaría la gran final contra": "would play the grand final against", "ganaría la final.": "would win the final.",
  "La fase regular ya terminó, así que la tabla no cambia. Aquí la podrás simular cuando empiece el próximo torneo.": "The regular season is over, so the table no longer changes. You will be able to simulate it here when the next tournament starts.",
  "Podrás simular la tabla cuando se publique el calendario.": "You will be able to simulate the table once the fixtures are published.",
  "Ordenada por puntos, diferencia de goles y goles a favor. El desempate oficial puede variar.": "Sorted by points, goal difference and goals scored. The official tie-breaker may differ.",
  "Resultado oficial": "Official result", "Ver la resolución": "See the ruling", "En la cancha quedó 1-1. Unafut le dio el triunfo 3-0 a Herediano por alineación indebida de Puntarenas, y así cuenta en la tabla.": "It ended 1-1 on the pitch. Unafut awarded Herediano a 3-0 win because Puntarenas fielded an ineligible player, and that is how it counts in the table.",
  "Tenemos campeón": "We have a champion", "Campeón:": "Champions:",
  // portada
  "Últimos resultados": "Latest results", "Lo que se viene": "Coming up", "Se está jugando": "Being played now", "Así va la tabla": "How the table stands", "Así quedó la tabla": "How the table finished", "Tabla completa": "Full table",
  "Lo que se está hablando": "What everyone's talking about", "El camino a la final": "The road to the final", "Cómo quedaron": "How they ended", "Los romperredes": "The net-busters", "Ver el partido": "View match",
  "Gran final": "Grand final", "Final": "Final", "Semifinal": "Semi-final", "Semifinales": "Semi-finals", "Semis": "Semis", "Cuartos": "Quarters", "Cuartos de final": "Quarter-finals",
  "Ida": "First leg", "Vuelta": "Second leg", "global": "aggregate", "Avanza": "Through:",
  "Ver todas": "View all", "Ver ronda": "View round",
  "Goleo": "Top scorers", "Goleo completo": "All scorers", "Fase regular": "Regular season",
  "Aún no hay partidos de este torneo.": "There are no matches in this tournament yet.", "Aún no hay tabla de este torneo.": "There is no table for this tournament yet.",
  // tablas
  "Equipo": "Team", "PJ": "MP", "PJ*": "MP*", "G": "W", "E": "D", "P": "L", "GF": "GF", "GC": "GA", "DG": "GD", "Racha": "Form", "TA": "YC", "TR": "RC", "TA*": "YC*", "TR*": "RC*",
  "Ganó": "Won", "Empató": "Drew", "Perdió": "Lost", "G ganó": "W won", "E empató": "D drew", "P perdió.": "L lost.",
  "Racha: últimos cinco partidos (incluye eliminatorias). G ganó · E empató · P perdió.": "Form: last five matches (playoffs included). W won · D drew · L lost.",
  "Puntos": "Points", "Goles a favor": "Goals for", "Goles en contra": "Goals against", "Ganados": "Won", "Empatados": "Drawn", "Perdidos": "Lost", "Partidos jugados": "Matches played",
  "G · E · P": "W · D · L", "a favor": "for", "en contra": "against", "pts": "pts", "Susp.": "Susp.",
  // partido
  "Por jugar": "Upcoming", "Suspendido": "Suspended", "Así llegan": "How they come into it", "Las alineaciones se publican cerca de la hora del partido.": "Line-ups are published close to kick-off.",
  "Alineaciones": "Line-ups", "Alineaciones en la cancha": "Line-ups on the pitch", "Minuto a minuto": "Timeline", "Titulares": "Starting XI", "Banca": "Bench",
  "Ubicación aproximada según la posición habitual de cada jugador; la fuente no publica el esquema táctico.": "Approximate layout based on each player's usual position; the source does not publish formations.",
  "La fuente no publicó la alineación de este partido.": "The source did not publish line-ups for this match.",
  "No se dibuja la cancha porque la fuente no indica en qué puesto jugó cada titular.": "The pitch is not drawn because the source does not say where each starter played.",
  "La fuente publicó la alineación incompleta, por eso no se dibuja la cancha.": "The source published an incomplete line-up, so the pitch is not drawn.",
  "Alineaciones y notas": "Line-ups and ratings", "Alineaciones y notas de Sofascore": "Sofascore line-ups and ratings", "Cargando las alineaciones de Sofascore…": "Loading line-ups from Sofascore…",
  "Las notas las calcula Sofascore, del 3 al 10.": "Ratings are calculated by Sofascore, from 3 to 10.", "Ver el partido en Sofascore": "See the match on Sofascore",
  "Si el recuadro todavía no muestra las alineaciones, es porque no se han publicado.": "If the line-ups are not showing yet, they have not been published.",
  "Ver la lista de ESPN, con la ficha de cada jugador": "See ESPN's list, with each player's profile",
  "Sin alineación publicada": "No line-up published", "Sin alineación publicada.": "No line-up published.", "Sin incidencias registradas.": "No events recorded.",
  "Gol": "Goal", "Autogol": "Own goal", "Autogol de": "Own goal by", "Amarilla": "Yellow card", "Roja": "Red card", "Salió": "Subbed off", "Entró": "Subbed on", "(penal)": "(penalty)", "expulsado": "sent off",
  "Ver el resumen en video": "Watch the highlights", "Ver los penales": "Watch the shoot-out", "Buscar el resumen en el canal de FUTV": "Search for highlights on the FUTV channel",
  "El resumen en video aparecerá aquí cuando FUTV lo publique.": "Highlights will appear here once FUTV posts them.",
  // en vivo
  "En vivo": "Live", "En juego": "In play", "Descanso": "Half-time", "Penales": "Penalties", "Fin de los 90": "End of 90 minutes", "Fin del tiempo extra": "End of extra time",
  "Marcador corregido": "Score corrected", "Dato": "Stat",
  "Sin conexión con la fuente. Se vuelve a intentar sola.": "Lost contact with the source. Retrying automatically.", "Se actualiza sola cada 30 segundos.": "Updates automatically every 30 seconds.",
  "Posesión": "Possession", "Tiros": "Shots", "Tiros al arco": "Shots on target", "Tiros de esquina": "Corners", "Faltas": "Fouls", "Fueras de juego": "Offsides", "Atajadas": "Saves",
  "Este partido no tiene estadísticas aquí por ahora.": "No statistics here for this match yet.", "Ver estadísticas en Sofascore": "See the stats on Sofascore",
  "Resumen": "Summary", "Partido": "Match", "Ataque": "Attack", "Disciplina": "Discipline", "Datos clave": "Key facts", "Ver todas las estadísticas": "See all the stats", "Marcador global": "Aggregate score", "Gana la final": "Winner:",
  "Las estadísticas se agregan unas horas después del partido.": "Stats are added a few hours after the match.", "Datos de ESPN.": "Data from ESPN.",
  "La fuente no da estadísticas durante este partido. Se agregan unas horas después de que termine.": "The source has no live stats for this match. They are added a few hours after it ends.",
  "La fuente no dio el autor de un gol.": "The source did not name the scorer of one goal.", "La fuente no publicó las tarjetas ni los cambios de este partido.": "The source did not publish cards or substitutions for this match.",
  "La fuente no publica las faltas. Datos de Highlightly. Pueden variar un poco respecto a otras páginas.": "The source does not publish fouls. Data from Highlightly. Figures may differ slightly from other sites.",
  "La fuente no dio el total de tiros de este partido. La fuente no publica las faltas. Datos de Highlightly. Pueden variar un poco respecto a otras páginas.": "The source did not give total shots for this match, and does not publish fouls. Data from Highlightly. Figures may differ slightly from other sites.",
  "Tiros desviados": "Shots off target", "Tiros bloqueados": "Blocked shots", "Ataques": "Attacks", "Tiros libres": "Free kicks", "Tarjetas amarillas": "Yellow cards", "Tarjetas rojas": "Red cards",
  "Datos de Highlightly. Pueden variar un poco respecto a otras páginas.": "Data from Highlightly. Figures may differ slightly from other sites.",
  // noticias
  "Buscando las últimas noticias…": "Looking for the latest news…", "Todas": "All", "Todos": "All", "Medio": "Outlet", "Hoy": "Today", "Ayer": "Yesterday", "Ver más noticias": "Show more news", "Filtrar por club": "Filter by club",
  "No hay noticias de este club en las últimas dos semanas.": "No news about this club in the last two weeks.", "hace un momento": "just now",
  "No se pudieron cargar las noticias. Revisa tu conexión; la página lo volverá a intentar.": "The news could not be loaded. Check your connection; the page will try again.",
  "Noticias destacadas": "Featured news", "Leer la nota": "Read the story", "Noticia anterior": "Previous story", "Noticia siguiente": "Next story", "Pausar el carrusel": "Pause the carousel", "Reanudar el carrusel": "Resume the carousel", "Todavía no hay noticias.": "No news yet.",
  // estadísticas
  "Los cinco goleadores del torneo. Cuenta la fase regular y las eliminatorias, sin autogoles ni penales de tanda.": "The tournament's top five scorers. Regular season and playoffs count, excluding own goals and shoot-out penalties.",
  "Jugadores": "Players", "Jugador por jugador": "Player by player", "Jugador": "Player", "goles": "goals", "Goles": "Goals", "Ver a todos los jugadores": "View all players", "gol de jugada": "open-play goal", "gol de penal": "penalty goal",
  "Todavía no hay goles en el torneo.": "No goals in the tournament yet.", "Cuándo caen los goles": "When goals are scored",
  "Toca el título de una columna para ordenar, o un nombre para abrir su ficha.": "Tap a column heading to sort, or a name to open the player's page.",
  "Buscar": "Search", "Nombre del jugador": "Player name", "Posición": "Position", "Porteros": "Goalkeepers", "Defensas": "Defenders", "Mediocampistas": "Midfielders", "Delanteros": "Forwards",
  "Portero": "Goalkeeper", "Defensa": "Defender", "Mediocampista": "Midfielder", "Delantero": "Forward",
  "Penal": "Pen.", "Titular*": "Started*", "Titular": "Started", "Cambio*": "Sub*", "Edad": "Age", "Goles de penal": "Penalty goals", "Partidos con dos goles o más": "Matches with two or more goals",
  "Partidos en los que consta que jugó": "Matches he is recorded as playing in", "Partidos como titular": "Matches started", "Veces que entró de cambio": "Times he came on as a substitute", "Tarjetas amarillas": "Yellow cards", "Tarjetas rojas": "Red cards",
  "Ningún jugador coincide con la búsqueda.": "No players match your search.", "En copas de Concacaf": "In Concacaf cups",
  "Copa Centroamericana y Copa de Campeones sumadas. En la liga local la fuente no publica asistencias, remates ni atajadas.": "Central American Cup and Champions Cup combined. For the domestic league, the source does not publish assists, shots or saves.",
  "Asistencias": "Assists", "Remates": "Shots", "Los equipos, en números": "The teams, by the numbers", "Solo fase regular, para comparar a todos con los mismos partidos.": "Regular season only, so every team is compared over the same matches.",
  "Mejor ataque": "Best attack", "Mejor defensa": "Best defence", "recibidos": "conceded", "Más vallas invictas": "Most clean sheets", "partidos": "matches", "Más fuerte en casa": "Strongest at home", "puntos": "points", "Mejor visitante": "Best away side", "Racha sin perder": "Unbeaten run",
  "GF/PJ": "GF/MP", "GC/PJ": "GA/MP", "Valla 0": "Clean sh.", "Sin gol": "No goal", "Casa": "Home", "Visita": "Away", "Invicto": "Unbeaten", "Autores": "Scorers", "TA/PJ*": "YC/MP*",
  "Goles a favor por partido": "Goals for per match", "Goles en contra por partido": "Goals against per match", "Partidos sin recibir gol": "Matches without conceding", "Partidos sin marcar": "Matches without scoring", "Puntos en casa": "Home points", "Puntos de visita": "Away points",
  "Racha más larga sin perder": "Longest unbeaten run", "Jugadores distintos que marcaron": "Different players who scored", "Amarillas por partido con detalle": "Yellow cards per match with detail",
  "En qué momento marca cada uno": "When each team scores", "Goles a favor por tramo de 15 minutos. Color más intenso, más goles.": "Goals for in 15-minute spells. Stronger colour, more goals.",
  // jugador y equipo
  "Partidos*": "Matches*", "Tarjetas*": "Cards*", "amarilla": "yellow", "amarillas": "yellow", "roja": "red", "rojas": "red", "En el goleo": "Scoring rank", "Partidos en el torneo": "Matches this tournament", "Trayectoria": "Career",
  "Según ESPN; puede faltar algún equipo.": "According to ESPN; some teams may be missing.", "La fuente no tiene su trayectoria.": "The source has no career data for this player.", "Cargando…": "Loading…",
  "No aparece en las alineaciones ni en las incidencias publicadas.": "Does not appear in the published line-ups or match events.", "Copas, selección y otras ligas": "Cups, national team and other leagues",
  "Paradas": "Saves", "Pases clave": "Key passes", "Regates": "Dribbles", "Entradas": "Tackles", "Intercepciones": "Interceptions", "Duelos ganados": "Duels won", "Más allá del gol": "Beyond the goals", "Todos los jugadores": "All players", "Cómo juega cada uno": "How each team plays", "Al arco en contra": "On target against", "Esquinas": "Corners", "F. de juego": "Offs.", "Con datos": "With data", "Posesión promedio": "Average possession", "Tiros por partido": "Shots per match", "Tiros al arco por partido": "Shots on target per match", "Tiros al arco que recibe por partido": "Shots on target faced per match", "Tiros de esquina por partido": "Corners per match", "Ataques por partido": "Attacks per match", "Fueras de juego por partido": "Offsides per match", "Partidos con estadísticas": "Matches with statistics", "Su torneo en números": "Their tournament in numbers", "Minutos": "Minutes", "Goles recibidos": "Goals conceded", "Faltas cometidas": "Fouls committed", "Faltas recibidas": "Fouls won", "Pases acertados": "Pass accuracy", "Nota media": "Average rating", "Copa Centroamericana y Copa de Campeones sumadas, según ESPN. Aparte de las cifras de la liga.": "Central American Cup and Champions Cup combined, from ESPN. Separate from the league figures.",
  "Los primeros en cada rubro": "Leaders by category", "Vallas invictas": "Clean sheets", "Partidos sin marcar": "Matches without scoring", "Amarillas por partido*": "Yellow cards per match*", "Rojas por partido*": "Red cards per match*",
  "En números": "In numbers", "Comparar equipos": "Compare teams", "Jugadores que marcaron": "Different scorers", "Tarjetas amarillas*": "Yellow cards*", "Tarjetas rojas*": "Red cards*", "Fase regular.": "Regular season.", "Goles y asistencias": "Goals and assists",
  "G+A": "G+A", "Min.": "Min.",
  "Final: ida y vuelta, con los goles del campeón primero. Desde 2010, si no hubo gran final se muestra la última serie entre campeón y subcampeón, según ESPN.": "Final: first and second legs, champion's goals first. Since 2010, when there was no grand final, the last series between champion and runner-up is shown, according to ESPN.",
  "Un guion (–) indica que la fuente no da marcadores de una final.": "A dash (–) means the source gives no final scores.", "Cuadrangular": "Four-team group",
  "Agregar al calendario": "Add to calendar", "Apple u otro (.ics)": "Apple or other (.ics)", "iPhone, Mac u Outlook": "iPhone, Mac or Outlook", "Copiar enlace": "Copy link", "Copiado": "Copied", "Copia este enlace:": "Copy this link:",
  "Los partidos en tu calendario": "Matches in your calendar", "Elige todos los partidos o solo los de tu equipo. Si uno cambia de fecha, se mueve solo en tu calendario.": "Pick every match or just your team's. If one is rescheduled, it moves in your calendar by itself.",
  "Todos los partidos": "All matches", "Incluye estadio, ronda y canal de televisión si se conoce.": "Includes stadium, round and TV channel when known.",
  "Tu calendario decide cada cuánto revisa los cambios; Google puede tardar hasta un día.": "Your calendar app decides how often it checks for changes; Google can take up to a day.",
  "En otras aplicaciones, copia el enlace y pégalo donde diga «suscribirse por URL».": "In other apps, copy the link and paste it where it says “subscribe by URL”.",
  "Llevar los partidos a mi calendario": "Add these matches to my calendar", "Llevar sus partidos a mi calendario": "Add this team's matches to my calendar",
  "Ver todas las columnas": "Show all columns", "Ver menos columnas": "Show fewer columns",
  "Torneo": "Tournament", "Acumulada": "Season total", "Local": "Home", "Visita": "Away", "Zona de descenso": "Relegation zone",
  "La lucha por no descender": "The fight against relegation", "Suma los puntos del Apertura y del Clausura de la temporada. El último desciende.": "Adds up the season's Apertura and Clausura points. The last team is relegated.",
  "Los mejores en casa": "Best at home", "Solo los partidos de la fase regular jugados como local.": "Regular-season home matches only.",
  "Los mejores de visita": "Best away", "Solo los partidos de la fase regular jugados como visitante.": "Regular-season away matches only.",
  "El orden es por puntos, diferencia de gol y goles a favor.": "Sorted by points, goal difference and goals scored.",
  "Por ahora solo cuenta el Apertura; los puntos del Clausura se suman cuando empiece.": "Only the Apertura counts for now; Clausura points are added once it starts.",
  "Si hay empate en puntos, deciden las sanciones de la temporada, la diferencia de gol, los goles a favor y los partidos entre los empatados.": "Ties on points are settled by the season's sanctions, goal difference, goals scored and head-to-head results.",
  "Fuente del reglamento:": "Rules source:",
  "Dónde ver:": "Where to watch:", "por confirmar": "to be confirmed", "Fuente": "Source",
  "Asist.": "Ast.", "Al arco": "On target", "Recibidas": "Fouled", "Goles rec.": "Conceded", "Máximo goleador": "Leading scorer", "El plantel": "The squad",
  // historia
  "Desde 1921": "Since 1921", "Desde 2010": "Since 2010", "desde 2010": "since 2010", "Los campeones": "The champions", "Campeones": "Champions", "Récords": "Records", "Torneos desde 2010": "Tournaments since 2010", "Cara a cara": "Head to head",
  "Campeonato por campeonato": "Season by season", "Campeón": "Champion", "Subcampeón": "Runner-up", "Goleador": "Top scorer", "Torneo": "Tournament", "Torneos": "Tournaments", "Todos los clubes": "All clubs",
  "Fuente:": "Source:", "Wikipedia en español": "Spanish Wikipedia", ", licencia": ", licensed under",
  "Toda la historia": "All time", "Más goles": "Most goals", "Más partidos": "Most matches", "Más veces goleador": "Most times top scorer", "Más campeonatos": "Most championships", "Tabla de todos los tiempos": "All-time table",
  "Títulos": "Titles", "Desde": "Since", "Torneos jugados": "Tournaments played", "Primera participación": "First season", "Puntos calculados a 3 por victoria en todas las épocas. Fuente:": "Points calculated at 3 per win for every era. Source:",
  "Goleadas para el recuerdo": "Thrashings to remember", "Entre los partidos disponibles en ESPN.": "Among the matches available on ESPN.", "Eliminatorias": "Playoffs", "Sin partidos de eliminatoria registrados.": "No playoff matches recorded.", "Torneo en curso.": "Tournament in progress.",
  "final": "final", "semifinal": "semi-final", "cuartos": "quarter-final", "cuadrangular": "four-team group",
  "Elige dos equipos para ver cómo les ha ido entre ellos en la liga.": "Pick two teams to see how they have fared against each other in the league.", "Rival": "Opponent", "empate": "draw", "empates": "draws", "Últimos enfrentamientos": "Latest meetings",
  "Resultados de ESPN. Faltan partidos de los torneos más antiguos, sobre todo de 2010 a 2012.": "Results from ESPN. Some matches from the oldest tournaments are missing, mostly 2010 to 2012.",
  "Abriendo el archivo…": "Opening the archive…", "No se pudo abrir el archivo histórico. Revisa tu conexión y recarga la página.": "The history archive could not be opened. Check your connection and reload the page.",
  "No se pudo mostrar esta página": "This page could not be displayed", "Es un error del sitio.": "This is a fault on the site.", "Foto:": "Photo:",
  "Ese balón se fue afuera": "That one went out of play", "No encontramos esa página.": "We couldn't find that page.", "Volver a la portada": "Back to the home page",
  "Cambiar a modo oscuro": "Switch to dark mode", "Cambiar a modo claro": "Switch to light mode", "Idioma": "Language",

  /* mapa, comparación, probabilidades, buscador, mi equipo y aplicación */
  "por decisión del torneo": "by a league ruling", "Tabla que se desliza": "Scrollable table", "Desciende": "Relegated",
  "Cómo se calcula el riesgo de descender": "How the relegation risk is worked out",
  "Cómo se calcula la probabilidad de clasificar": "How the chance of qualifying is worked out",
  "Una computadora juega 10 000 veces los partidos que faltan y cuenta en cuántas queda cada club en esa posición.": "A computer plays the remaining matches 10,000 times and counts how often each club ends up in that position.",
  "Los goles salen al azar, según lo que cada equipo ha anotado y recibido en la temporada y la ventaja de jugar en casa.": "Goals are drawn at random, based on what each team has scored and conceded this season and on home advantage.",
  "Del Clausura supone el formato: todos contra todos, en casa y fuera.": "For the Clausura it assumes the format: everyone plays everyone, home and away.",
  "No cuenta lesiones ni fichajes: es una estimación, no un pronóstico.": "It ignores injuries and signings: it is an estimate, not a prediction.",
  "Así quedaría la tabla si los partidos terminaran ahora.": "This is how the table would look if the matches ended now.",
  "Por jornada": "By round",
  "Por fecha": "By date",
  "Fase final": "Final phase",
  "Jugados": "Played",
  "El camino al título": "The road to the title",
  "El número pequeño es el puesto en la fase regular y el grande, los goles de la serie.": "The small number is the regular-season position and the large one, the goals in the tie.",
  "Si la final no la gana el primero de la fase regular, hay gran final entre los dos.": "If the regular-season leader does not win the final, the two play a grand final.",
  "El cuadro se arma cuando termine la fase regular. Los primeros cuatro de la tabla juegan las semifinales.": "The bracket is set when the regular season ends. The top four in the table play the semi-finals.",
  "¿Cuál es tu equipo?": "Which is your team?",
  "Lo verás de primero": "You will see it first",
  "Tu equipo": "Your team",
  "Ver su página": "See its page",
  "Sus noticias": "Its news",
  "Su calendario": "Its calendar",
  "Cambiar de equipo": "Change team",
  "Es mi equipo": "My team",
  "Hacerlo mi equipo": "Make it my team",
  "De tu equipo": "About your team",
  "Galería": "Gallery",
  "Mapa": "Map",
  "Comparar": "Compare",
  "Comparar con otro": "Compare with another",
  "Dónde juega cada uno": "Where each one plays",
  "Toca un escudo para abrir la página del club.": "Tap a crest to open the club page.",
  "Valle Central, ampliado": "Central Valley, enlarged",
  "Cada club está en su ciudad; el punto no es el del estadio. Contorno:": "Each club is shown in its city; the point is not the stadium. Outline:",
  "Elige dos equipos y míralos lado a lado.": "Pick two teams and see them side by side.",
  "Primer equipo": "First team",
  "Segundo equipo": "Second team",
  "Esta temporada": "This season",
  "Cara a cara desde 2010": "Head to head since 2010",
  "Otros trofeos": "Other trophies",
  "De visita": "Away",
  "En casa": "At home",
  "Victorias": "Wins",
  "Buscar en el sitio": "Search the site",
  "Cerrar": "Close",
  "Resultados": "Results",
  "Equipo, jugador, partido…": "Team, player, match…",
  "Escribe el nombre de un equipo, un jugador o un partido.": "Type the name of a team, a player or a match.",
  "No encontramos nada con ese nombre.": "We found nothing with that name.",
  "Compartir": "Share",
  "Enlace copiado": "Link copied",
  "En la prensa": "In the press",
  "Sin conexión.": "You are offline.",
  "Estos datos son del": "This data is from",
  "Instalar la aplicación": "Install the app",
  "Los avisos están bloqueados en los ajustes de tu navegador.": "Notifications are blocked in your browser settings.",
  "Dejar de avisarme": "Stop notifying me",
  "Avisarme de los goles y partidos": "Notify me about goals and matches",
  "Listo, ya no te llegarán avisos.": "Done, you will get no more notifications.",
  "Listo. Te avisaremos del inicio, los goles, el final y los cambios de fecha.": "Done. We will tell you about kick-offs, goals, full time and date changes.",
  "No se pudo. Inténtalo de nuevo en un rato.": "That did not work. Try again in a while.",
};

const num1 = (n, uno, varios) => `${n} ${+n === 1 ? uno : varios}`;
const ordinal = (n) => n + (n % 100 > 10 && n % 100 < 14 ? "th" : { 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th");
const REGLAS = [
  [/^Pasa (.+) por decisión del torneo, no por el marcador\.$/, "$1 go through by a league ruling, not on the score."],
  [/^Lo cuentan (\d+) medios$/, "Covered by $1 outlets"],
  [/^Árbitro: (.+)$/, "Referee: $1"],
  [/^(\d+)\.º en la fase regular · (\d+) pts$/, "No. $1 in the regular season · $2 pts"],
  [/^(\d+) empates? en (\d+) partidos?\.$/, "$1 drawn in $2 matches."],
  [/^El recuadro es el Valle Central, donde juegan (\d+) de los (\d+)\.$/, "The box is the Central Valley, home to $1 of the $2."],
  [/^sube (\d+)$/, "up $1"],
  [/^baja (\d+)$/, "down $1"],
  [/^Fundado en (\d{4})$/, "Founded in $1"], [/^(\d+) títulos? de liga$/, (_, n) => num1(n, "league title", "league titles")], [/^Ver todos \((\d+)\)$/, "View all ($1)"],
  [/^Última actualización: (.+)\.$/, "Last updated: $1."],
  [/^\* Las tarjetas salen de los partidos con detalle publicado: entre (\d+) y (\d+) por equipo\.$/, "* Cards come from matches with published detail: between $1 and $2 per team."],
  [/^\* En (\d+) de sus (\d+) partidos: del resto la fuente no las publicó\.$/, "* In $1 of their $2 matches; the source did not publish them for the rest."],
  [/^Los (\d+) de Primera$/, "The $1 in the Primera"],
  [/^(\d+)\.º$/, (_, n) => ordinal(+n)],
  [/^(\d+)\.º en la fase regular$/, (_, n) => `${ordinal(+n)} in the regular season`],
  [/^Torneo de Copa (\d+)$/, "Domestic Cup $1"], [/^último: Torneo de Copa (\d+)$/, "latest: Domestic Cup $1"],
  [/^Torneo de (.+)$/, "$1 tournament"],
  [/^Actualizado (.+)$/, "Updated $1"],
  [/^Datos actualizados el (\d+)\/(\d+)\/(\d+), (.+)$/, "Data updated $3-$2-$1, $4"],
  [/^Lo informan (\d+) medios\. ESPN todavía no publica una fecha nueva\.$/, "Reported by $1 outlets. ESPN has not published a new date yet."],
  [/^(.+) y (.+) se juegan la final$/, "$1 and $2 play the final"], [/^(.+) jugará la gran final contra (.+)$/, (_, a, b) => `${a === "El ganador" ? "The winner" : a} will play ${b} in the grand final`],
  [/^Si gana (.+), es campeón$/, "If $1 win, they are champions"], [/^(\d+) partidos? simulados?$/, (_, n) => num1(n, "match", "matches") + " simulated"],
  [/^sube (\d+)$/, "up $1"], [/^baja (\d+)$/, "down $1"],
  [/^Quitar un gol a (.+)$/, "Take a goal off $1"], [/^Sumar un gol a (.+)$/, "Add a goal for $1"], [/^Borrar el marcador de (.+) contra (.+)$/, "Clear the score of $1 v $2"],
  [/^(\d+) partidos? antes de este, según el archivo de ESPN\. Faltan algunos de 2010 a 2012\. Los definidos por penales cuentan según el marcador del partido\.$/, (_, n) => `${num1(n, "match", "matches")} before this one, from ESPN's archive. Some from 2010 to 2012 are missing. Shoot-outs count by the match score.`],
  [/^(.+) y (.+) se juegan el título$/, "$1 and $2 play for the title"],
  [/^(.+), campeón del (.+)$/, "$1, $2 champions"],
  [/^Ida: (.+)$/, "First leg: $1"], [/^Vuelta: (.+)$/, "Second leg: $1"],
  [/^\((\d+-\d+) en penales\)$/, "($1 on penalties)"], [/^(\d+-\d+) en penales$/, "$1 on penalties"], [/^(\d+-\d+) pen\.$/, "$1 pens"],
  [/^Los primeros (\d+) clasifican a semifinales\.$/, "The top $1 qualify for the semi-finals."],
  [/^Fase regular: (\d+) jornadas\. Los primeros (\d+) pasan a semifinales\.$/, "Regular season: $1 rounds. The top $2 reach the semi-finals."],
  [/^Jornada (\d+)$/, "Round $1"],
  [/^← (.+)$/, (_, x) => "← " + T(x)], [/^(.+) →$/, (_, x) => T(x) + " →"],
  [/^Alineación incompleta en la fuente \((\d+) titulares\)\.$/, "Incomplete line-up in the source ($1 starters)."],
  // noticias
  [/^hace (\d+) (min|h)$/, "$1 $2 ago"], [/^hace (\d+) días?$/, (_, n) => num1(n, "day", "days") + " ago"],
  [/^Titulares de (\d+) medios\. Última revisión (.+)\.$/, (_, n, h) => `Headlines from ${n} outlets, in Spanish. Last checked ${T(h)}.`],
  [/^Noticias de (.+)$/, "$1 news"], [/^(\d+) noticias? nuevas?$/, (_, n) => num1(n, "new story", "new stories")],
  [/^Noticia (\d+) de (\d+)$/, "Story $1 of $2"],
  // en vivo
  [/^La fuente no dio el autor de (\d+) goles\.$/, "The source did not name the scorers of $1 goals."],
  [/^¡Gol de (.+)!$/, "$1 goal!"], [/^Autogol de (.+)$/, "Own goal by $1"],
  // estadísticas
  [/^goles, (\d+) de penal$/, "goals, $1 from penalties"], [/^(\d+) de penal$/, "$1 from penalties"], [/^(\d+) de titular$/, "$1 started"], [/^(\d+) goles?$/, (_, n) => num1(n, "goal", "goals")],
  [/^(\d+) jugador(?:es)? más tienen? los mismos goles que el quinto\.$/, (_, n) => `${num1(n, "more player has", "more players have")} as many goals as fifth place.`],
  [/^Minutos (.+): (\d+) goles, (\d+)% del total$/, (_, t, n, p) => `Minutes ${t}: ${num1(n, "goal", "goals")}, ${p}% of the total`],
  [/^(.+), minutos (.+): (\d+) goles?$/, (_, e, t, n) => `${e}, minutes ${t}: ${num1(n, "goal", "goals")}`],
  [/^(\d+) goles en (\d+) partidos \((.+) por partido\): (\d+) de penal y (\d+) autogol(?:es)?\.(?: De (\d+) la fuente no da el autor ni el minuto\.)?$/, (_, g, p, m, pe, a, s) => `${g} goals in ${p} matches (${m} per match): ${pe} from penalties and ${num1(a, "own goal", "own goals")}.${s ? ` For ${s} of them the source gives no scorer or minute.` : ""}`],
  [/^Datos de Highlightly en (\d+) de los (\d+) partidos, con eliminatorias\. Son cifras mínimas: .+$/, "Highlightly data for $1 of the $2 matches, knockouts included. These are minimums: the source has no detail for the other matches."],
  [/^Promedios por partido, con datos de Highlightly en (\d+) de los (\d+) partidos de la fase regular\.(?: La fuente no tiene los de (.+)\.)?$/, (_, a, b, e) => `Averages per match, with Highlightly data for ${a} of the ${b} regular-season matches.${e ? ` The source has none for ${e.replace(/ y /g, " and ")}.` : ""}`],
  [/^Datos de Highlightly en (\d+) partidos? suyos?\. Son cifras mínimas\.$/, (_, n) => `Highlightly data for ${num1(n, "of their matches", "of their matches")}. These are minimums.`],
  [/^Ver los (\d+)$/, "View all $1"],
  [/^\* Los goles cubren todo el torneo\. .*solo (\d+) de los (\d+) partidos.*$/, "* Goals cover the whole tournament. The source published line-ups, substitutions and cards for only $1 of the $2 matches, so those columns are minimums, not totals."],
  [/^\* Amarillas por partido, .*\(entre (\d+) y (\d+) por equipo\)\.(?: En (.+?), casa y visita.*)?$/, (_, a, b, e) => `* Yellow cards per match, only for matches with published detail (between ${a} and ${b} per team).${e ? ` For ${e.replace(/ y /g, " and ")}, home and away do not add up to the points in the table: ESPN counted one match there with a result different from the one on the pitch.` : ""}`],
  [/^(\d+) clubes, ordenados por su posición en la fase regular\.$/, "$1 clubs, in regular-season order."],
  // jugador
  [/^(\d+) años$/, "$1 years old"], [/^(\d+) a$/, "$1 yrs"], [/^Dorsal (.+)$/, "No. $1"], [/^Foto de (.+)$/, "Photo of $1"],
  [/^\* La fuente publicó el detalle de (\d+) de los (\d+) partidos de (.+), así que partidos y tarjetas son cifras mínimas\.( Foto:)?$/, (_, a, b, e, f) => `* The source published detail for ${a} of ${e}'s ${b} matches, so matches and cards are minimums.${f ? " Photo:" : ""}`],
  [/^Entró al (.+)$/, "Came on at $1"], [/^Gol: (.+)$/, (_, m) => "Goal: " + m.replace(/\(AG\)/g, "(OG)")], [/^(\d[\d'+]*) \(AG\)$/, "$1 (OG)"],
  [/^desde (\d{4})$/, "since $1"], [/^(.+), desde (\d{4})$/, "$1, since $2"],
  // historia
  [/^(\d+) títulos repartidos entre (\d+) clubes\. En 1954, 1956 y 1990 no hubo campeón\.$/, "$1 titles shared among $2 clubs. There was no champion in 1954, 1956 or 1990."],
  [/^último: (.+)$/, "latest: $1"], [/^Con un título: (.+)$/, "With one title: $1"], [/^(\d+) partidos$/, "$1 matches"],
  [/^(.+) es el máximo goleador de la Primera División, con (\d+) goles en (\d+) partidos\.$/, "$1 is the Primera División's all-time top scorer, with $2 goals in $3 matches."],
  [/^Campeón: (.+)\. Subcampeón: (.+)\. Goleador: (.+), (\d+) goles\.$/, "Champion: $1. Runner-up: $2. Top scorer: $3, $4 goals."],
  [/^Calculada con los (\d+) resultados disponibles en ESPN\. (El orden)?.*$/, (_, n, ok) => `Calculated from the ${n} results available on ESPN. ${ok ? "The order of teams level on points may differ from the official table." : "This is not the official table: some matches are missing from the source, or the tournament was played in groups."}`],
  [/^gana (.+)$/, "$1 wins"],
  [/^(\d+) partidos? · Goles: (.+)\. Los definidos por penales cuentan según el marcador del partido\.$/, (_, n, g) => `${num1(n, "match", "matches")} · Goals: ${g}. Matches decided on penalties count by the score of the match itself.`],
  [/^No hay partidos entre (.+) y (.+) en el archivo\.$/, "There are no matches between $1 and $2 in the archive."],
  [/^(\d+) títulos?$/, (_, n) => num1(n, "title", "titles")],
  [/^(de liga, el último en (.+?)\. )?Desde (\d{4}) suma (\d+) victorias, (\d+) empates y (\d+) derrotas en (\d+) partidos registrados\.$/, (_, hay, u, d, g, e, p, n) => `${hay ? `in the league, the latest in ${u}. ` : ""}Since ${d}: ${g} wins, ${e} draws and ${p} losses in ${n} recorded matches.`],
  [/^((?:Apertura|Clausura|Invierno|Verano) \d{4}), (.+)$/, (_, t, r) => `${t}, ${r.split(", ").map(T).join(", ")}`],
];

/* Devuelve el texto en el idioma elegido */
function T(s) {
  if (IDIOMA === "es") return s;
  const t = s.replace(/\s+/g, " ").trim();
  if (!t) return s;
  let r = Object.hasOwn(FRASES, t) ? FRASES[t] : null;
  if (r == null) for (const [re, por] of REGLAS) if (re.test(t)) { r = t.replace(re, por); break; }
  if (r == null && t.includes(" · ")) r = t.split(" · ").map(T).join(" · ");
  return r == null || r === t ? s : s.match(/^\s*/)[0] + r + s.match(/\s*$/)[0];
}

/* ---------- traducir lo que se pinta ---------- */
const SIN_TRADUCIR = "script, style, .escudo, [lang='es']", ATRIBUTOS = ["title", "aria-label", "placeholder", "alt"];
function cadaTexto(raiz, hacer) {
  if (raiz.nodeType === Node.TEXT_NODE) { if (!raiz.parentElement?.closest(SIN_TRADUCIR)) hacer(raiz, "data"); return; }
  if (raiz.nodeType !== Node.ELEMENT_NODE) return;
  const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = raiz; n; n = w.nextNode()) {
    if (n.nodeType === Node.TEXT_NODE) { if (!n.parentElement.closest(SIN_TRADUCIR)) hacer(n, "data"); }
    else ATRIBUTOS.forEach((a) => n.hasAttribute(a) && hacer(n, a));
  }
}
const leerDe = (n, k) => (k === "data" ? n.data : n.getAttribute(k));
const ponerEn = (n, k, v) => (k === "data" ? (n.data = v) : n.setAttribute(k, v));
function traducir(raiz) {
  cadaTexto(raiz, (n, k) => {
    const antes = leerDe(n, k), v = T(antes);
    if (v !== antes) ponerEn(n, k, v);
  });
}
const vigia = new MutationObserver((cambios) => {
  cambios.forEach((c) => (c.type === "childList" ? c.addedNodes.forEach((n) => n.isConnected && traducir(n)) : traducir(c.target)));
  vigia.takeRecords(); // lo que acabamos de escribir nosotros no se vuelve a revisar
});
if (IDIOMA === "en") {
  traducir(document.body);
  vigia.observe(document.body, { childList: true, characterData: true, subtree: true });
}
/* La misma página en el otro idioma */
const enOtroIdioma = (i) => RAIZ + (i === "en" ? "en/" : "") + location.pathname.slice(BASE.length) + location.search + location.hash;

/* ---------- modo claro u oscuro ---------- */
function ponerTema(t) {
  document.documentElement.dataset.tema = t;
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.documentElement).getPropertyValue("--papel").trim();
  document.getElementById("tema").setAttribute("aria-label", T(t === "oscuro" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"));
}
/* El claro es el diseño por defecto; el oscuro, solo si la persona lo elige */
const temaActual = () => (guardado.leer("tema") === "oscuro" ? "oscuro" : "claro");

document.addEventListener("click", (ev) => {
  if (ev.target.closest("#tema")) {
    const t = document.documentElement.dataset.tema === "oscuro" ? "claro" : "oscuro";
    guardado.poner("tema", t);
    ponerTema(t);
  }
  const b = ev.target.closest("[data-idioma]");
  if (!b || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
  ev.preventDefault();
  if (b.dataset.idioma === IDIOMA) return;
  guardado.poner("idioma", b.dataset.idioma);
  location.assign(enOtroIdioma(b.dataset.idioma));
});
ponerTema(temaActual());
