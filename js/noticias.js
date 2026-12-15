/* Portal de noticias: titulares de los medios, con enlace a la nota original.
   El robot publica el archivo en la rama "noticias-datos"; si no se puede leer,
   se usa la copia que acompaña al sitio. La página lo vuelve a consultar sola. */
const NOT = { datos: null, nuevas: null, fallo: false, medio: "", visibles: 30 };
const NOT_VIVO = "https://raw.githubusercontent.com/samuelarayacampos1207/futbol-tico/noticias-datos/noticias.json";
const NOT_COPIA = "js/noticias.json";
const NOT_CADA = 2 * 60 * 1000;
const enLocal = ["localhost", "127.0.0.1"].includes(location.hostname);

async function bajarNoticias() {
  const leer = (u) => fetch(u, { cache: "no-cache" }).then((r) => (r.ok ? r.json() : Promise.reject(r.status))).catch(() => null);
  const copias = (await Promise.all((enLocal ? [NOT_COPIA] : [NOT_VIVO, NOT_COPIA]).map(leer))).filter((d) => d?.noticias);
  return copias.sort((a, b) => b.revisado.localeCompare(a.revisado))[0] || null;
}

/* ---------- formato ---------- */
const diaCR = (d) => new Date(d).toLocaleDateString("en-CA", { timeZone: "America/Costa_Rica" });
const horaCR = (d) => new Date(d).toLocaleTimeString("es-CR", { timeZone: "America/Costa_Rica", hour: "2-digit", minute: "2-digit", hour12: false });
function hace(d) {
  const m = Math.max(0, Math.round((Date.now() - new Date(d)) / 60000));
  if (m < 1) return "hace un momento";
  if (m < 60) return `hace ${m} min`;
  if (m < 60 * 24) return `hace ${Math.floor(m / 60)} h`;
  const dias = Math.floor(m / 1440);
  return `hace ${dias} ${dias === 1 ? "día" : "días"}`;
}
function nombreDia(clave) {
  if (clave === diaCR(Date.now())) return "Hoy";
  if (clave === diaCR(Date.now() - 864e5)) return "Ayer";
  return fechaLarga(clave);
}
const medioDe = (n) => NOT.datos.fuentes[n.f]?.nombre || "";
const escudosDe = (n) => `<span class="nota-clubes">${n.e.filter((i) => EQ[i]).slice(0, 4).map((i) => escudo(EQ[i], "s")).join("")}</span>`;
const enlaceNota = (n) => `href="${esc(n.u)}" target="_blank" rel="noopener"`;
const tiempoNota = (n, texto) => `<time datetime="${esc(n.d)}">${texto}</time>`;

function filaNota(n, relativa) {
  return `<li><a ${enlaceNota(n)}>${tiempoNota(n, relativa ? hace(n.d) : horaCR(n.d))}<span class="nota-t"><strong lang="es">${esc(n.t)}</strong><small>${esc(medioDe(n))}</small></span>${escudosDe(n)}</a></li>`;
}

/* ---------- vista ---------- */
function vistaNoticias(m) {
  const club = EQ[m[1]];
  return `
  <header class="titulo-pagina banda cesped"><p class="antetitulo">Fútbol de Costa Rica</p>
    <h1>${club ? `Noticias de ${esc(club.corto)}` : "Noticias"}</h1>
    <p class="bajada" data-noticias="estado">Buscando las últimas noticias…</p></header>
  <nav class="filtro-clubes" aria-label="Filtrar por club">
    <a href="#/noticias" ${club ? "" : 'class="activa" aria-current="true"'}>Todas</a>
    ${tabla().map((r) => EQ[r.equipo]).map((e) => `<a href="#/noticias/${e.id}" ${club === e ? 'class="activa" aria-current="true"' : ""} title="${esc(e.nombre)}">${escudo(e, "s")}<span>${esc(e.corto)}</span></a>`).join("")}
  </nav>
  <div data-noticias="lista" data-club="${club ? club.id : ""}"></div>`;
}

function listaNoticias(club) {
  const todas = NOT.datos.noticias.filter((n) => !club || n.e.includes(club));
  const cuenta = {};
  todas.forEach((n) => (cuenta[n.f] = (cuenta[n.f] || 0) + 1));
  const medio = cuenta[NOT.medio] ? NOT.medio : "";
  const filas = todas.filter((n) => !medio || n.f === medio);
  const [primera, ...resto] = filas;
  const medios = Object.entries(cuenta).sort((a, b) => b[1] - a[1]);
  const selector = `<div class="filtros nota-medio"><label>Medio <select id="nota-medio"><option value="">Todos</option>${medios.map(([id, n]) => `<option value="${esc(id)}" ${id === medio ? "selected" : ""}>${esc(NOT.datos.fuentes[id]?.nombre)} (${n})</option>`).join("")}</select></label></div>`;
  if (!primera) return `<p class="nota">No hay noticias de este club en las últimas dos semanas.</p>`;
  const dias = [];
  resto.slice(0, NOT.visibles).forEach((n) => {
    const d = diaCR(n.d);
    if (dias[dias.length - 1]?.d !== d) dias.push({ d, ns: [] });
    dias[dias.length - 1].ns.push(n);
  });
  return `
  <a class="nota-principal" ${enlaceNota(primera)}>
    <h2 lang="es">${esc(primera.t)}</h2>
    <p>${escudosDe(primera)}<span>${esc(medioDe(primera))}</span>${tiempoNota(primera, hace(primera.d))}</p></a>
  ${selector}
  ${dias.map((g) => `<section class="nota-dia"><h2>${esc(nombreDia(g.d))}</h2><ol class="notas">${g.ns.map((n) => filaNota(n)).join("")}</ol></section>`).join("")}
  ${resto.length > NOT.visibles ? `<button class="boton" id="nota-mas" type="button">Ver más noticias</button>` : ""}`;
}

/* ---------- huecos en otras páginas ---------- */
const bloqueNoticias = (club = "") => `<div data-noticias="bloque" data-club="${club}"></div>`;
function bloqueLleno(club) {
  const ns = NOT.datos.noticias.filter((n) => !club || n.e.includes(club)).slice(0, 5);
  if (!ns.length) return "";
  return `<h2 class="seccion">Noticias <a href="#/noticias${club ? "/" + club : ""}">Ver todas</a></h2><ol class="notas breves">${ns.map((n) => filaNota(n, true)).join("")}</ol>`;
}

function estadoNoticias() {
  if (!NOT.datos) return NOT.fallo ? "No se pudieron cargar las noticias. Revisa tu conexión; la página lo volverá a intentar." : "Buscando las últimas noticias…";
  const medios = Object.values(NOT.datos.fuentes).filter((f) => f.ok).length;
  return `Titulares de ${medios} medios. Última revisión ${hace(NOT.datos.revisado)}.`;
}

function pintarNoticias() {
  document.querySelectorAll("[data-noticias]").forEach((h) => {
    const club = h.dataset.club;
    if (h.dataset.noticias === "estado") h.textContent = estadoNoticias();
    else if (NOT.datos) h.innerHTML = h.dataset.noticias === "lista" ? listaNoticias(club) : bloqueLleno(club);
  });
  const activa = document.querySelector(".filtro-clubes .activa");
  if (activa) activa.parentElement.scrollLeft = activa.offsetLeft - activa.parentElement.offsetLeft - 16;
  avisoNuevas();
  if (NOT.datos) pintarVivo();
}

/* Las noticias que llegan con la página abierta se anuncian; no mueven lo que se está leyendo */
function avisoNuevas() {
  document.getElementById("nota-nuevas")?.remove();
  const lista = document.querySelector('[data-noticias="lista"]');
  if (!lista || !NOT.nuevas) return;
  const antes = new Set(NOT.datos.noticias.map((n) => n.u));
  const n = NOT.nuevas.noticias.filter((x) => !antes.has(x.u) && (!lista.dataset.club || x.e.includes(lista.dataset.club))).length;
  if (n) lista.insertAdjacentHTML("beforebegin", `<button id="nota-nuevas" type="button" aria-live="polite">${n === 1 ? "1 noticia nueva" : n + " noticias nuevas"}</button>`);
}

async function revisarNoticias() {
  const d = await bajarNoticias();
  NOT.fallo = !d;
  if (d && NOT.datos && d.revisado > NOT.datos.revisado) {
    const antes = new Set(NOT.datos.noticias.map((n) => n.u));
    const hayNuevas = d.noticias.some((n) => !antes.has(n.u));
    if (hayNuevas && document.querySelector('[data-noticias="lista"]')) {
      NOT.nuevas = d;
      NOT.datos.revisado = d.revisado;
      NOT.datos.resumenes = d.resumenes;
    } else {
      NOT.datos = d;
      NOT.nuevas = null;
      return pintarNoticias();
    }
  } else if (d && !NOT.datos) {
    NOT.datos = d;
    return pintarNoticias();
  }
  document.querySelectorAll('[data-noticias="estado"]').forEach((h) => (h.textContent = estadoNoticias()));
  avisoNuevas();
}

document.addEventListener("click", (ev) => {
  if (ev.target.closest("#nota-nuevas")) {
    NOT.datos = NOT.nuevas;
    NOT.nuevas = null;
    pintarNoticias();
    window.scrollTo({ top: 0 });
  } else if (ev.target.closest("#nota-mas")) {
    const desde = document.querySelectorAll(".notas li").length;
    NOT.visibles += 30;
    pintarNoticias();
    document.querySelectorAll(".notas li a")[desde]?.focus({ preventScroll: true });
  }
});
document.addEventListener("change", (ev) => {
  if (ev.target.id !== "nota-medio") return;
  NOT.medio = ev.target.value;
  NOT.visibles = 30;
  pintarNoticias();
  document.getElementById("nota-medio")?.focus();
});
setInterval(() => document.visibilityState === "visible" && revisarNoticias(), NOT_CADA);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && (!NOT.datos || Date.now() - new Date(NOT.datos.revisado) > NOT_CADA)) revisarNoticias();
});
