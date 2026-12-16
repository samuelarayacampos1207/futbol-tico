/* Alineaciones y notas de cada partido, con el recuadro oficial y gratuito de Sofascore.
   Sofascore no comparte sus datos: solo se inserta su recuadro, con su marca y su enlace.
   Qué partido es cada uno lo dice js/sofascore-enlaces.js (lo genera enlazar_sofascore.py). */
const ANTES_SOFA = 30 * MIN; // antes de que salga la alineación, el recuadro solo muestra un error

const conSofa = (p) => {
  if (typeof SOFASCORE === "undefined" || !SOFASCORE[p.id]) return false;
  if (conMarcador(p)) return true;
  const falta = inicioDe(p) - Date.now();
  return falta < ANTES_SOFA && falta > -180 * MIN && !CORTES.includes(avisoDe(p)?.tipo);
};
const marcoSofa = (p) => `<iframe src="https://widgets.sofascore.com/${IDIOMA === "en" ? "en" : "es-ES"}/embed/lineups?id=${SOFASCORE[p.id][0]}&widgetTheme=${document.documentElement.dataset.tema === "oscuro" ? "dark" : "light"}" title="Alineaciones y notas de Sofascore" scrolling="no" loading="lazy"></iframe>`;

/* data-sofa (en el panel de alineaciones) identifica el recuadro: al empezar el partido cambia, y así se carga de nuevo */
function sofaHTML(p) {
  const [numero, direccion] = SOFASCORE[p.id], previa = !conMarcador(p);
  return `<section class="bloque sofa">
    <h2 class="seccion">${previa ? "Alineaciones" : "Alineaciones y notas"}</h2>
    <div class="sofa-marco"><p class="nota">Cargando las alineaciones de Sofascore…</p>${marcoSofa(p)}</div>
    <p class="nota">${previa ? "Si el recuadro todavía no muestra las alineaciones, es porque no se han publicado." : "Las notas las calcula Sofascore, del 3 al 10."}
      <a href="https://www.sofascore.com/football/match/${esc(direccion)}#id:${numero}" target="_blank" rel="noopener">Ver el partido en Sofascore</a></p>
  </section>`;
}

/* Cambia la página sin tocar el recuadro que ya está cargado: si se quita y se pone, vuelve a cargar desde cero */
function ponerPagina(app, html) {
  const molde = document.createElement("template");
  molde.innerHTML = html;
  const fija = app.querySelector(":scope > [data-sofa]"), nueva = molde.content.querySelector("[data-sofa]");
  if (!fija || fija.dataset.sofa !== nueva?.dataset.sofa) return app.replaceChildren(molde.content);
  const vieja = fija.querySelector(".alineacion-espn"), lista = nueva.querySelector(".alineacion-espn");
  if (lista) { lista.open = !!vieja?.open; vieja ? vieja.replaceWith(lista) : fija.append(lista); }
  fija.hidden = nueva.hidden;
  const nodos = [...molde.content.childNodes], corte = nodos.indexOf(nueva);
  [...app.childNodes].forEach((n) => n !== fija && n.remove());
  fija.before(...nodos.slice(0, corte));
  fija.after(...nodos.slice(corte + 1));
}

/* Cambio de idioma o de modo claro/oscuro: se pone un recuadro nuevo (cambiarle la dirección ensuciaría el botón Atrás) */
new MutationObserver(() => document.querySelectorAll("[data-sofa-partido]").forEach((s) => {
  const p = PARTIDOS.find((x) => x.id === s.dataset.sofaPartido), viejo = s.querySelector("iframe");
  const molde = document.createElement("template");
  molde.innerHTML = marcoSofa(p);
  if (viejo.src !== molde.content.firstChild.src) viejo.replaceWith(molde.content);
})).observe(document.documentElement, { attributes: true, attributeFilter: ["data-tema", "lang"] });

/* Con la página abierta, el recuadro aparece solo al acercarse la hora */
setInterval(() => {
  const p = PARTIDOS.find((x) => rutaActual() === "#/partido/" + x.id);
  if (p && conSofa(p) !== !!document.querySelector("[data-sofa]")) repintar();
}, 30 * 1000);
