/* Mi equipo: cada quien elige su club y el sitio lo pone de primero. Se guarda solo en este dispositivo, sin cuentas. */
const miEquipo = () => { const id = guardado.leer("mi-equipo"); return id && EQ[id] ? id : null; };
const esMio = (id) => id === miEquipo();
const ESTRELLA = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z"/></svg>`;
const botonMio = (id) => `<button type="button" class="boton-mio" id="mio-${id}" data-mio="${id}" aria-pressed="${esMio(id)}">${ESTRELLA}<span>${esMio(id) ? "Es mi equipo" : "Hacerlo mi equipo"}</span></button>`;

/* Bloque de la portada. Sin equipo elegido, una fila corta para escogerlo */
function bloqueMio() {
  const id = miEquipo();
  if (!id) {
    return `<section class="elige-mio"><h2 class="seccion">¿Cuál es tu equipo? <span>Lo verás de primero</span></h2>
      <div class="elige-fila">${D.equipos.slice().sort((a, b) => a.corto.localeCompare(b.corto, "es")).map((e) => `<button type="button" id="mio-${e.id}" data-mio="${e.id}" aria-pressed="false">${escudo(e, "l")}<span>${esc(e.corto)}</span></button>`).join("")}</div></section>`;
  }
  const e = EQ[id], r = tabla().find((x) => x.equipo === id), suyos = delEquipo(id).sort(porFecha);
  const vivo = suyos.find((p) => p.estado === "en_vivo"), sigue = vivo || suyos.find((p) => !conMarcador(p)), ultimo = suyos.filter(fin).at(-1);
  return `<section class="mi-equipo" style="${varsEquipo(e)}"><h2 class="seccion">Tu equipo <a href="${BASE}equipo/${id}/">Ver su página</a></h2>
    <div class="mio-caja"><a class="mio-club" href="${BASE}equipo/${id}/">${escudo(e, "l")}<span><strong>${esc(e.corto)}</strong>${r ? `<small>${r.pos}.º en la fase regular · ${r.pts} pts</small>` : ""}</span></a>
      <div class="lista">${[sigue, ultimo].filter(Boolean).map((p) => filaPartido(p, { ronda: true })).join("")}</div>
      <p class="mio-mas"><a href="${BASE}noticias/${id}/">Sus noticias</a> <a href="${BASE}calendario/">Su calendario</a> <button type="button" class="enlace" data-mio="">Cambiar de equipo</button></p>
      <div data-avisos></div></div></section>`;
}

document.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-mio]");
  if (!b) return;
  const id = b.dataset.mio;
  guardado.poner("mi-equipo", id === miEquipo() ? "" : id);
  repintar();
  (document.querySelector(".mi-equipo .mio-club") || document.getElementById(`mio-${id}`) || document.querySelector("[data-mio]"))?.focus({ preventScroll: true });
  window.dispatchEvent(new Event("cambio-equipo"));
});
