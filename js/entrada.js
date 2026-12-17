/* Las letras propias: en la primera visita esperan a que la página ya se vea; después salen del navegador y van de una vez */
(() => {
  const poner = () => { document.getElementById("letras").media = "all"; };
  let ya = false;
  try { ya = localStorage.getItem("letras") === "1"; localStorage.setItem("letras", "1"); } catch { /* sin almacenamiento */ }
  ya || document.readyState === "complete" ? poner() : addEventListener("load", poner);
})();

/* Entrada: al abrir el sitio, el balón sale detrás del volcán y aparece el nombre. Dura unos 2 segundos.
   Se ve una vez por visita (no al recargar ni al cambiar de sección), se salta con un toque o una tecla,
   y no sale si el dispositivo pide menos movimiento. La página se carga debajo mientras tanto.
   El dibujo es el mismo de img/logo.svg, separado en piezas para moverlas. */
(() => {
  try {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || sessionStorage.getItem("entrada")) return;
    sessionStorage.setItem("entrada", "1");
  } catch { return; }
  const e = document.createElement("div");
  e.id = "entrada";
  e.setAttribute("aria-hidden", "true");
  e.innerHTML = `<div class="entrada-centro"><svg viewBox="0 0 64 64"><clipPath id="entrada-forma"><path d="M9 4H55Q60 4 60 9V33C60 47.500 48.500 56 32 62C15.500 56 4 47.500 4 33V9Q4 4 9 4Z"/></clipPath>
    <g clip-path="url(#entrada-forma)"><rect width="64" height="64" fill="#14402a"/><g class="e-sube"><g class="e-gira"><circle cx="32" cy="25" r="17" fill="#f4f6ec"/><path d="M30.4 35.5L31.6 34.3L32.8 33.0L34.0 31.6L35.2 30.1L34.2 28.5L33.1 26.9L32.1 25.2L31.0 23.6L29.1 23.9L27.2 24.3L25.4 24.7L23.7 25.0L23.4 27.0L23.3 28.8L23.2 30.7L23.3 32.4L25.0 33.4L26.7 34.2L28.5 35.0ZM33.7 9.7L32.6 10.4L31.4 11.2L30.2 12.3L29.0 13.5L30.0 14.6L31.1 16.0L32.1 17.4L33.2 18.9L35.1 18.7L36.9 18.5L38.8 18.5L40.5 18.5L40.7 16.9L40.9 15.4L40.9 14.0L40.8 12.8L39.2 11.8L37.4 10.9L35.6 10.2ZM47.7 23.7L46.9 23.5L45.9 23.3L44.6 23.1L43.3 22.9L42.7 24.6L41.9 26.4L41.1 28.1L40.1 29.8L40.9 31.2L41.6 32.5L42.2 33.8L42.6 34.9L44.1 34.1L45.3 33.2L46.4 32.2L47.3 31.1L47.8 29.3L48.0 27.5L48.0 25.6ZM23.9 10.1L24.1 10.0L24.3 9.9L24.5 9.8L24.7 9.7L26.4 9.0L28.2 8.5L30.1 8.2L32.0 8.2L33.1 8.1L34.3 8.2L35.4 8.3L36.6 8.6L35.6 8.4L34.5 8.2L33.2 8.0L31.9 8.0L29.6 8.2L27.5 8.6L25.6 9.2ZM19.9 36.9L20.5 37.5L21.2 38.1L21.9 38.6L22.7 38.9L21.9 37.9L21.2 36.6L20.6 35.3L20.2 33.8L18.9 32.6L17.8 31.3L16.8 29.9L16.1 28.4L15.7 28.9L15.6 29.4L15.7 29.8L15.8 30.2L16.5 32.0L17.4 33.8L18.5 35.4ZM39.3 40.3L39.5 40.2L39.6 39.8L39.5 39.3L39.4 38.6L37.7 39.0L35.8 39.2L34.0 39.2L32.1 39.0L30.9 39.8L29.8 40.4L28.6 40.8L27.5 41.0L28.6 41.5L29.7 41.8L30.9 42.0L32.0 42.0L33.9 41.9L35.8 41.6L37.6 41.0ZM16.7 17.7L16.3 19.0L16.1 20.4L16.1 21.9L16.3 23.4L17.2 22.8L18.2 22.3L19.5 21.8L20.9 21.4L21.5 19.5L22.2 17.7L23.1 16.1L24.1 14.5L23.2 13.7L22.5 13.0L21.9 12.5L21.5 12.2L20.0 13.4L18.7 14.7L17.6 16.1ZM45.6 14.8L44.6 13.6L43.6 12.5L42.5 11.6L41.4 10.9L42.2 11.4L42.8 11.9L43.4 12.6L43.9 13.4L45.2 14.8L46.3 16.4L47.2 18.1L48.0 19.9L48.3 20.2L48.4 20.6L48.5 21.0L48.6 21.5L48.2 19.8L47.6 18.2L46.7 16.5Z" fill="#14402a"/><path d="M30.4 35.5L30.6 36.1L30.9 36.6L31.1 37.2L31.4 37.7L31.6 38.1L31.8 38.6L32.1 39.0M35.2 30.1L35.9 30.0L36.6 30.0L37.3 30.0L38.0 30.0L38.7 29.9L39.4 29.8L40.1 29.8M31.0 23.6L31.3 22.9L31.6 22.2L31.9 21.5L32.3 20.8L32.6 20.2L32.9 19.5L33.2 18.9M23.7 25.0L23.2 24.5L22.8 24.0L22.4 23.5L22.0 22.9L21.6 22.4L21.2 21.9L20.9 21.4M23.3 32.4L22.8 32.7L22.3 32.9L21.9 33.1L21.4 33.3L21.0 33.5L20.6 33.7L20.2 33.8M33.7 9.7L33.5 9.4L33.2 9.1L33.0 8.9L32.7 8.7L32.5 8.5L32.2 8.3L32.0 8.2M29.0 13.5L28.3 13.6L27.5 13.7L26.8 13.8L26.1 13.9L25.4 14.1L24.7 14.3L24.1 14.5M40.5 18.5L40.9 19.1L41.4 19.7L41.8 20.3L42.2 21.0L42.6 21.6L42.9 22.2L43.3 22.9M40.8 12.8L41.3 12.8L41.8 12.9L42.2 12.9L42.7 13.0L43.1 13.1L43.5 13.2L43.9 13.4M47.7 23.7L47.9 23.1L48.0 22.6L48.0 22.0L48.1 21.5L48.1 20.9L48.0 20.4L48.0 19.9M42.6 34.9L42.2 35.5L41.8 36.0L41.3 36.6L40.9 37.1L40.4 37.6L39.9 38.1L39.4 38.6M47.3 31.1L47.4 31.3L47.5 31.5L47.5 31.7L47.5 31.9L47.5 32.0M24.7 9.7L24.1 10.0L23.7 10.3L23.2 10.6L22.7 11.0L22.3 11.4L21.9 11.8L21.5 12.2M22.7 38.9L23.4 39.3L24.0 39.6L24.7 40.0L25.4 40.3L26.1 40.5L26.8 40.8L27.5 41.0M16.1 28.4L16.0 27.7L16.0 27.0L16.0 26.2L16.0 25.5L16.1 24.8L16.2 24.1L16.3 23.4M16.7 17.7L16.6 17.8" fill="none" stroke="#14402a" stroke-width="1.3" stroke-linecap="round"/><circle cx="32" cy="25" r="16.6" fill="none" stroke="#f4f6ec" stroke-width="1.2"/></g></g><path class="e-volcan" d="M-2 62L23 37Q25.500 35 28 37L32 39.500L36 37Q38.500 35 41 37L66 62Z" fill="#8ecba5"/><path class="e-loma" d="M-2 58L13 50L26 56L45 47L66 57V66H-2Z" fill="#2c7d53"/></g>
    <path class="e-marco" pathLength="1" d="M9 4H55Q60 4 60 9V33C60 47.500 48.500 56 32 62C15.500 56 4 47.500 4 33V9Q4 4 9 4Z" fill="none" stroke="#8ecba5" stroke-width="2"/></svg>
    <p class="marca" translate="no"><b>Fútbol</b><span>Tico</span></p></div>`;
  document.body.prepend(e);
  const quitar = () => { e.remove(); removeEventListener("keydown", saltar); };
  const saltar = () => e.classList.add("fuera");
  e.addEventListener("animationend", (ev) => ev.target === e && quitar());
  e.addEventListener("pointerdown", saltar);
  addEventListener("keydown", saltar);
  setTimeout(quitar, 4000); // por si el navegador no avisa que terminó
})();
