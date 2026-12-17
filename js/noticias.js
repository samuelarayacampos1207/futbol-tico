/* Portal de noticias: titulares de los medios, con enlace a la nota original.
   El robot publica el archivo en la rama "noticias-datos"; si no se puede leer,
   se usa la copia que acompaña al sitio. La página lo vuelve a consultar sola. */
const NOT = { datos: null, nuevas: null, fallo: false, medio: "", visibles: 30 };
const NOT_VIVO = "https://raw.githubusercontent.com/samuelarayacampos1207/futbol-tico/noticias-datos/noticias.json";
const NOT_COPIA = RAIZ + "js/noticias.json";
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
const enlaceNota = (n) => `href="${esc(urlSegura(n.u))}" target="_blank" rel="noopener"`;
const tiempoNota = (n, texto) => `<time datetime="${esc(n.d)}">${texto}</time>`;

/* La imagen es la que cada medio ofrece para compartir su nota. Si no hay o falla, se muestran los escudos */
function sinImagen(ids) {
  const es = ids.filter((i) => EQ[i]).slice(0, 2);
  return `<span class="nota-img sin">${es.length ? es.map((i) => escudo(EQ[i], "l")).join("") : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h12.500v14.500H6A2 2 0 0 1 4 17.500zM16.500 9H20v8.500a2 2 0 0 1-2 2h-1.500M7.200 9h6M7.200 12.500h6M7.200 16h3.500"/></svg>`}</span>`;
}
const imagenNota = (n, ya) => (n.i ? `<span class="nota-img"><img src="${esc(urlSegura(n.i.replace(/&width=720$/, `&width=${ya ? (innerWidth < 600 ? 600 : 720) : 400}`)))}" alt="" data-nota="${esc(n.e.join(" "))}" ${ya ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></span>` : sinImagen(n.e));

function tarjetaNota(n, clase = "", relativa = true) {
  return `<a class="nota-tarjeta ${clase}" ${enlaceNota(n)}>${imagenNota(n, clase === "grande")}
    <span class="nota-cuerpo"><strong lang="es">${esc(n.t)}</strong><span class="nota-pie"><b>${esc(medioDe(n))}</b>${tiempoNota(n, relativa ? hace(n.d) : horaCR(n.d))}${escudosDe(n)}</span></span></a>`;
}
function filaNota(n, relativa) {
  return `<li><a ${enlaceNota(n)}>${tiempoNota(n, relativa ? hace(n.d) : horaCR(n.d))}<span class="nota-t"><strong lang="es">${esc(n.t)}</strong><small>${esc(medioDe(n))}</small></span>${imagenNota(n)}</a></li>`;
}

/* ---------- la misma noticia en varios medios ----------
   Dos titulares van juntos si se publicaron con menos de 36 horas de diferencia y comparten al menos tres palabras
   importantes y la mitad de las del más corto. Los nombres de los clubes y las palabras de siempre no cuentan. */
const COMUNES = new Set("toma tomar decision decisiones ultima ultimo primer primera primero costa rica rican liga futbol primera division apertura clausura torneo final finales partido partidos equipo equipos jugador jugadores tecnico campeonato nacional unafut contra sobre despues antes tras ante desde hasta entre para como cuando donde porque esta este estos estas seria sera tiene tienen hace horas video fotos asi dice ahora nuevo nueva gran todo todos puede pueden alajuelense saprissa herediano cartagines carlos puntarenas sporting escorpiones belen inter perez zeledon manudos morados brumosos".split(" "));
const palabrasDe = (n) => (n.palabras ||= new Set(llano(n.t).split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !COMUNES.has(w))));
function mismaHistoria(a, b) {
  if (Math.abs(new Date(a.d) - new Date(b.d)) > 36 * 36e5) return false;
  const A = palabrasDe(a), B = palabrasDe(b), n = [...A].filter((w) => B.has(w)).length;
  return n >= 3 && n / Math.min(A.size, B.size) >= .5;
}
/* Cada grupo lleva de primero la nota más reciente */
function agrupar(ns) {
  const grupos = [];
  ns.forEach((n) => { const g = grupos.find((x) => mismaHistoria(x[0], n)); g ? g.push(n) : grupos.push([n]); });
  return grupos;
}
function otrosMedios(g) {
  const otras = g.slice(1).filter((n, i, xs) => n.f !== g[0].f && xs.findIndex((x) => x.f === n.f) === i);
  return otras.length ? `<details class="nota-grupo"><summary>Lo cuentan ${otras.length + 1} medios</summary><ul>${otras.map((n) => `<li><a ${enlaceNota(n)}><b>${esc(medioDe(n))}</b> <span lang="es">${esc(n.t)}</span></a></li>`).join("")}</ul></details>` : "";
}

/* Notas que nombran a los dos equipos en los días del partido */
const prensaPartido = (p) => `<div data-noticias="partido" data-partido="${p.id}"></div>`;
function prensaLlena(id) {
  const p = PARTIDOS.find((x) => x.id === id), dia = inicioDe(p);
  const ns = agrupar(NOT.datos.noticias.filter((n) => !/femenin|sub.?\d\d/i.test(n.t) && n.e.includes(p.local) && n.e.includes(p.visita) && new Date(n.d) > dia - 4 * 864e5 && new Date(n.d) < dia + 4 * 864e5)).slice(0, 5);
  return ns.length ? `<section class="bloque"><h2 class="seccion">En la prensa</h2><ol class="notas breves">${ns.map((g) => filaNota(g[0], true)).join("")}</ol></section>` : "";
}

/* ---------- vista ---------- */
function vistaNoticias(m) {
  const club = EQ[m[1]];
  return `
  <header class="titulo-pagina banda"><p class="antetitulo">Fútbol de Costa Rica</p>
    <h1>${club ? `Noticias de ${esc(club.corto)}` : "Noticias"}</h1>
    <p class="bajada" data-noticias="estado">Buscando las últimas noticias…</p></header>
  <nav class="filtro-clubes" aria-label="Filtrar por club">
    <a href="${BASE}noticias/" ${club ? "" : 'class="activa" aria-current="true"'}>Todas</a>
    ${clubes().slice().sort((a, b) => esMio(b.id) - esMio(a.id)).map((e) => `<a href="${BASE}noticias/${e.id}/" ${club === e ? 'class="activa" aria-current="true"' : ""} title="${esc(e.nombre)}">${escudo(e, "s")}<span>${esc(e.corto)}</span></a>`).join("")}
  </nav>
  <div data-noticias="lista" data-club="${club ? club.id : ""}"></div>`;
}

function listaNoticias(club) {
  const todas = NOT.datos.noticias.filter((n) => !club || n.e.includes(club));
  const cuenta = {};
  todas.forEach((n) => (cuenta[n.f] = (cuenta[n.f] || 0) + 1));
  const medio = cuenta[NOT.medio] ? NOT.medio : "";
  const filas = medio ? todas.filter((n) => n.f === medio).map((n) => [n]) : agrupar(todas);
  const mio = !club && !medio && miEquipo(), mias = mio ? filas.filter(([n]) => n.e.includes(mio)).slice(0, 3) : [];
  const arriba = filas.slice(0, 5), resto = filas.slice(5);
  const medios = Object.entries(cuenta).sort((a, b) => b[1] - a[1]);
  const selector = `<div class="filtros nota-medio"><label>Medio <select id="nota-medio"><option value="">Todos</option>${medios.map(([id, n]) => `<option value="${esc(id)}" ${id === medio ? "selected" : ""}>${esc(NOT.datos.fuentes[id]?.nombre)} (${n})</option>`).join("")}</select></label></div>`;
  if (!arriba.length) return `<p class="nota">No hay noticias de este club en las últimas dos semanas.</p>`;
  const dias = [];
  resto.slice(0, NOT.visibles).forEach((g) => {
    const d = diaCR(g[0].d);
    if (dias[dias.length - 1]?.d !== d) dias.push({ d, ns: [] });
    dias[dias.length - 1].ns.push(g);
  });
  return `
  ${selector}
  ${mias.length ? `<section class="nota-dia"><h2>De tu equipo</h2><ol class="notas-rejilla">${mias.map((g) => `<li>${tarjetaNota(g[0])}${otrosMedios(g)}</li>`).join("")}</ol></section>` : ""}
  <section class="nota-arriba n${arriba.length}" aria-label="Lo más reciente">${arriba.map((g, i) => `<div class="${i ? "lado" : "grande"}">${tarjetaNota(g[0], i ? "lado" : "grande")}${otrosMedios(g)}</div>`).join("")}</section>
  ${dias.map((g) => `<section class="nota-dia"><h2>${esc(nombreDia(g.d))}</h2><ol class="notas-rejilla">${g.ns.map((x) => `<li>${tarjetaNota(x[0], "", false)}${otrosMedios(x)}</li>`).join("")}</ol></section>`).join("")}
  ${resto.length > NOT.visibles ? `<button class="boton" id="nota-mas" type="button">Ver más noticias</button>` : ""}`;
}

/* ---------- huecos en otras páginas ---------- */
const bloqueNoticias = (club = "") => `<div data-noticias="bloque" data-club="${club}"></div>`;
function bloqueLleno(club) {
  const arriba = club ? [] : destacadas();
  const quedan = agrupar(NOT.datos.noticias.filter((n) => !club || n.e.includes(club))).filter((g) => !g.some((n) => arriba.includes(n))).map((g) => g[0]);
  // en la portada, primero las de mi equipo de los últimos tres días
  const mio = !club && miEquipo(), suya = (n) => (mio && n.e.includes(mio) && Date.now() - new Date(n.d) < 3 * 864e5 ? 1 : 0);
  const ns = quedan.map((n, i) => [n, i]).sort((a, b) => suya(b[0]) - suya(a[0]) || a[1] - b[1]).map((x) => x[0]).slice(0, 5);
  if (!ns.length) return "";
  return `${club ? `<h2 class="seccion">Noticias <a href="${BASE}noticias/${club}/">Ver todas</a></h2>` : ""}<ol class="notas breves">${ns.map((n) => filaNota(n, true)).join("")}</ol>`;
}

/* ---------- carrusel de la portada ---------- */
const CAR = { i: 0, pausa: false, cada: 7000, espera: null };
const huecoCarrusel = () => `<section class="carrusel" data-noticias="carrusel" role="region" aria-roledescription="carousel" aria-label="Noticias destacadas"><p class="contenido-vacio">${estadoNoticias()}</p></section>`;

/* Las cinco más recientes, una por medio y sin repetir la misma historia */
function destacadas() {
  const claves = (t) => new Set(llano(t).split(/[^a-z0-9]+/).filter((w) => w.length > 4));
  const elegidas = [];
  const parecida = (n) => { const a = claves(n.t); return elegidas.some((x) => [...claves(x.t)].filter((w) => a.has(w)).length >= 3); };
  for (const n of NOT.datos.noticias) {
    if (elegidas.length === 5) break;
    if (!elegidas.some((x) => x.f === n.f) && !parecida(n)) elegidas.push(n);
  }
  return elegidas;
}

function carruselHTML() {
  const ns = destacadas();
  if (!ns.length) return `<p class="contenido-vacio">Todavía no hay noticias.</p>`;
  const flecha = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  return `<ol class="car-pista">${ns.map((n, i) => {
    return `<li><a ${enlaceNota(n)}>
      <span class="car-texto"><span class="car-datos">${escudosDe(n)}<span>${esc(medioDe(n))}</span>${tiempoNota(n, hace(n.d))}</span>
        <h3 lang="es">${esc(n.t)}</h3><span class="car-leer">Leer la nota</span></span>
      ${imagenNota(n, !i)}</a></li>`;
  }).join("")}</ol>
  <div class="car-mandos">
    <div class="car-marcas">${ns.map((_, i) => `<button type="button" data-car="${i}" aria-label="Noticia ${i + 1} de ${ns.length}"><i></i></button>`).join("")}</div>
    <button type="button" data-car="pausa">${flecha("M9 5v14M15 5v14")}${flecha("M8 5l11 7-11 7z")}</button>
    <button type="button" data-car="-" aria-label="Noticia anterior">${flecha("M15 5l-7 7 7 7")}</button>
    <button type="button" data-car="+" aria-label="Noticia siguiente">${flecha("M9 5l7 7-7 7")}</button>
  </div>`;
}

const quieto = matchMedia("(prefers-reduced-motion: reduce)");
const pista = () => document.querySelector(".car-pista");
/* Marca la noticia visible; las demás no reciben el foco del teclado */
function marcarCarrusel() {
  const p = pista();
  if (!p) return;
  [...p.children].forEach((li, i) => (li.inert = i !== CAR.i));
  document.querySelectorAll(".car-marcas button").forEach((b, i) => (i === CAR.i ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")));
  const b = document.querySelector('[data-car="pausa"]'), parado = CAR.pausa || quieto.matches;
  b.classList.toggle("parado", parado);
  b.hidden = quieto.matches;
  b.setAttribute("aria-label", T(parado ? "Reanudar el carrusel" : "Pausar el carrusel"));
}
function irA(i, suave = true) {
  const p = pista();
  if (!p) return;
  const antes = CAR.i;
  CAR.i = (i + p.children.length) % p.children.length;
  if (Math.abs(CAR.i - antes) > 1) suave = false; // no desfilar por todas al dar la vuelta
  p.scrollTo({ left: CAR.i * p.clientWidth, behavior: suave && !quieto.matches ? "smooth" : "instant" });
  marcarCarrusel();
  contarCarrusel();
}
/* Avanza solo, salvo que alguien lo esté leyendo, lo haya pausado o la pestaña no se vea */
function contarCarrusel() {
  clearTimeout(CAR.espera);
  if (!pista()) return;
  CAR.espera = setTimeout(() => {
    const c = document.querySelector(".carrusel");
    const leyendo = CAR.pausa || quieto.matches || document.visibilityState !== "visible" || c?.matches(":hover") || c?.querySelector(":focus-visible");
    leyendo ? contarCarrusel() : irA(CAR.i + 1);
  }, CAR.cada);
}
function activarCarrusel() {
  const p = pista();
  if (!p) return;
  let fin;
  p.addEventListener("scroll", () => {
    clearTimeout(fin);
    fin = setTimeout(() => {
      const i = Math.round(p.scrollLeft / p.clientWidth);
      if (p.isConnected && i !== CAR.i) { CAR.i = i; marcarCarrusel(); contarCarrusel(); }
    }, 120);
  }, { passive: true });
  irA(Math.min(CAR.i, p.children.length - 1), false);
}
window.addEventListener("resize", () => irA(CAR.i, false));
document.addEventListener("click", (ev) => {
  const k = ev.target.closest("[data-car]")?.dataset.car;
  if (k == null) return;
  if (k === "pausa") { CAR.pausa = !CAR.pausa; marcarCarrusel(); contarCarrusel(); }
  else irA(k === "+" ? CAR.i + 1 : k === "-" ? CAR.i - 1 : +k);
});

function estadoNoticias() {
  if (!NOT.datos) return NOT.fallo ? "No se pudieron cargar las noticias. Revisa tu conexión; la página lo volverá a intentar." : "Buscando las últimas noticias…";
  const medios = Object.values(NOT.datos.fuentes).filter((f) => f.ok).length;
  return `Titulares de ${medios} medios. Última revisión ${hace(NOT.datos.revisado)}.`;
}

function pintarNoticias() {
  document.querySelectorAll("[data-noticias]").forEach((h) => {
    const club = h.dataset.club;
    if (h.dataset.noticias === "estado") h.textContent = estadoNoticias();
    else if (h.dataset.noticias === "carrusel") {
      h.innerHTML = NOT.datos ? carruselHTML() : `<p class="contenido-vacio">${estadoNoticias()}</p>`;
      activarCarrusel();
    } else if (NOT.datos) h.innerHTML = h.dataset.noticias === "lista" ? listaNoticias(club) : h.dataset.noticias === "partido" ? prensaLlena(h.dataset.partido) : bloqueLleno(club);
  });
  const activa = document.querySelector(".filtro-clubes .activa");
  if (activa) activa.parentElement.scrollLeft = activa.offsetLeft - activa.parentElement.offsetLeft - 16;
  if (NOT.datos) quitarSinNoticias();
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
  document.querySelectorAll('[data-noticias="estado"], .contenido-vacio').forEach((h) => (h.textContent = estadoNoticias()));
  avisoNuevas();
}

document.addEventListener("click", (ev) => {
  if (ev.target.closest("#nota-nuevas")) {
    NOT.datos = NOT.nuevas;
    NOT.nuevas = null;
    pintarNoticias();
    window.scrollTo({ top: 0 });
  } else if (ev.target.closest("#nota-mas")) {
    const desde = document.querySelectorAll(".notas-rejilla li").length;
    NOT.visibles += 30;
    pintarNoticias();
    document.querySelectorAll(".notas-rejilla li a")[desde]?.focus({ preventScroll: true });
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
