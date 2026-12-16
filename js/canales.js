/* Dónde ver cada partido. El canal sale de tres sitios, en este orden:
   1. "partidos", aquí abajo: lo que se escribe a mano. Casi nunca hace falta
   2. La prensa: noticias.py lee las notas de horarios y canales y guarda el de cada partido
   3. "habitual": el canal que tiene los derechos del equipo de casa. Sale como "por confirmar",
      porque FUTV le cede a FOX nueve partidos por torneo y a veces uno va por otra señal

   Para corregir un partido, agrega una línea en "partidos" con el número de su dirección
   (futboltico.pages.dev/partido/401915248/), su fecha, los canales y la página donde se confirmó:
     "401915248": { "fecha": "2026-12-19", "canales": ["FUTV"], "fuente": "https://..." }
   Si el partido cambia de fecha, esa línea deja de contar. Cada línea termina en coma, menos la última.

   "habitual" se revisa al empezar cada temporada o si un club cambia de televisora. Fuente (2026-27):
   https://crhoy.com/deportes/como-funciona-el-nuevo-modelo-de-transmision-de-partidos-entre-futv-y-fox/ */
const CANALES = {
  "habitual": {
    "FUTV": ["Alajuelense", "Saprissa", "Herediano", "Cartaginés", "Escorpiones", "Pérez Zeledón", "Inter SC"],
    "FOX": ["San Carlos", "Puntarenas", "Sporting"]
  },
  "partidos": {}
};
