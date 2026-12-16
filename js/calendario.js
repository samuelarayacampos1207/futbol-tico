/* Calendarios: la página para suscribirse y el botón de cada partido.
   Los archivos .ics los escribe calendario.py y el robot los renueva cada 2 horas. */
const ICS = "https://futboltico.pages.dev/calendario/";
const enWebcal = (archivo) => (ICS + archivo).replace(/^https/, "webcal");
/* Google lee la suscripción desde la dirección webcal que recibe en cid */
const enGoogle = (archivo) => `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(enWebcal(archivo))}`;

function opcionesCalendario(archivo, nombre) {
  return `<li><span class="cal-nombre">${nombre}</span>
    <span class="cal-botones"><a href="${enWebcal(archivo)}">iPhone, Mac u Outlook</a> <a href="${enGoogle(archivo)}" target="_blank" rel="noopener">Google</a> <button type="button" data-copiar="${ICS + archivo}">Copiar enlace</button></span></li>`;
}
function vistaCalendario() {
  return `<header class="titulo-pagina banda"><p class="antetitulo">${esc(D.torneo.nombre)}</p><h1>Los partidos en tu calendario</h1>
    <p class="bajada">Elige todos los partidos o solo los de tu equipo. Si uno cambia de fecha, se mueve solo en tu calendario.</p></header>
  <ul class="calendarios">${opcionesCalendario("liga.ics", `<strong>Todos los partidos</strong>`)}
    ${clubes().map((e) => opcionesCalendario(`${e.id}.ics`, `${escudo(e, "s")}<strong>${esc(e.corto)}</strong>`)).join("")}</ul>
  <p class="nota"><span>Incluye estadio, ronda y canal de televisión si se conoce.</span> <span>Tu calendario decide cada cuánto revisa los cambios; Google puede tardar hasta un día.</span> <span>En otras aplicaciones, copia el enlace y pégalo donde diga «suscribirse por URL».</span></p>`;
}
const enlaceCalendario = (texto) => `<p class="a-simular izq"><a href="${BASE}calendario/">${texto}</a></p>`;

/* Botón de un partido. Va en un hueco [data-agendar] que llena pintarCuentas: si está suspendido no hay fecha que guardar */
function agendarHTML(p, aviso) {
  if (conMarcador(p) || CORTES.includes(aviso?.tipo) || Date.now() > inicioDe(p)) return "";
  const c = canalesDe(p, aviso), iso = (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d+/g, ""), dia = (n) => new Date(Date.parse(p.fecha) + n * 864e5).toISOString().slice(0, 10).replace(/-/g, "");
  const q = new URLSearchParams({
    action: "TEMPLATE", text: `${EQ[p.local].corto} vs ${EQ[p.visita].corto}`, location: p.estadio || "",
    dates: p.sinHora ? `${dia(0)}/${dia(1)}` : `${iso(inicioDe(p))}/${iso(inicioDe(p) + 120 * MIN)}`,
    details: [[T(D.torneo.nombre), T(nombreRonda(claveRonda(p)))].join(", "), c && `${T("Dónde ver:")} ${c.canales.join(", ")}${c.habitual ? ` (${T("por confirmar")})` : ""}`, `${SITIO}partido/${p.id}/`].filter(Boolean).join("\n"),
  });
  return `<details class="agendar"><summary>Agregar al calendario</summary><span><a href="https://calendar.google.com/calendar/render?${esc(q)}" target="_blank" rel="noopener">Google</a> <a href="${BASE}calendario/partido-${p.id}.ics" download>Apple u otro (.ics)</a></span></details>`;
}

document.addEventListener("click", async (ev) => {
  const b = ev.target.closest("[data-copiar]");
  if (!b) return;
  try { await navigator.clipboard.writeText(b.dataset.copiar); b.textContent = "Copiado"; }
  catch { prompt(T("Copia este enlace:"), b.dataset.copiar); }
  setTimeout(() => { b.textContent = "Copiar enlace"; }, 2500);
});
