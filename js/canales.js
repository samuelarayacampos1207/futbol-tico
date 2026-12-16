/* Dónde ver cada partido. Este archivo se edita a mano; ningún robot lo cambia.

   Para agregar un partido, copia una línea y cambia sus datos:
   - el número es el de la dirección del partido: futboltico.pages.dev/partido/401915248/
   - "fecha" es la del partido (año-mes-día). Si el partido cambia de fecha, el canal deja de salir
     hasta que lo confirmes y la corrijas aquí
   - "canales" puede llevar varios: ["FUTV", "TDMAX"]
   - "fuente" es la página donde se confirmó. Sin confirmar, no lo pongas: así no sale nada
   Cada línea termina en coma, menos la última. */
const CANALES = {
  "401915250": { "partido": "Alajuelense - Cartaginés, final, ida", "fecha": "2026-12-16", "canales": ["FUTV"], "fuente": "https://crhoy.com/deportes/todo-listo-alajuelense-y-cartagines-ya-tienen-fechas-para-la-final/" },
  "401915248": { "partido": "Cartaginés - Alajuelense, final, vuelta", "fecha": "2026-12-19", "canales": ["FUTV"], "fuente": "https://crhoy.com/deportes/todo-listo-alajuelense-y-cartagines-ya-tienen-fechas-para-la-final/" }
};
