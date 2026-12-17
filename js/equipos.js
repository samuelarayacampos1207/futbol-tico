/* Galería de clubes y página de cada club.
   Lo histórico sale de dos sitios: js/historia.js (títulos, subcampeonatos, goleadores, cara a cara) y
   clubes/NÚMERO-nombre.json (textos en español e inglés, copas, estadio, ídolos), que se edita a mano. Cada dato lleva su fuente.
   Una sección sin datos no se dibuja, y su enlace del menú tampoco. */

const FICHAS = {};
function cargarFicha(id) {
  const archivo = CLUBES[id]?.archivo;
  return (archivo ? fetch(`${RAIZ}clubes/${archivo}`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(archivo)))) : Promise.resolve({}))
    .catch((e) => { console.error(e); return {}; }).then((d) => { FICHAS[id] = d; });
}
const datosEquipo = (m) => (hist() && FICHAS[m[1]] ? null : Promise.all([cargarHistoria(), cargarFicha(m[1])]));

/* Los textos largos vienen en los dos idiomas: no pasan por el diccionario */
const enIdioma = (o) => (o ? o[IDIOMA] || o.es : "");
const fechaClub = (f) => (f.length > 4 ? fecha(f, { day: "numeric", month: "long", year: "numeric" }) : f);
const lugarClub = (c) => [...new Set([c.ciudad, c.provincia])].filter(Boolean).join(", ");
const titulosLiga = (n) => (n ? plural(n, "título de liga", "títulos de liga") : "Sin títulos de liga");
const clubHist = (id) => Object.keys(ID_CLUB).find((k) => ID_CLUB[k] === id);

/* ---------- galería ---------- */
function vistaEquipos() {
  const tarjetas = D.equipos.slice().sort((a, b) => a.corto.localeCompare(b.corto, "es")).map((e) => {
    const c = CLUBES[e.id] || {};
    return `<li><a class="club" href="${BASE}equipo/${e.id}/" style="${varsEquipo(e)}">${escudo(e, "xl")}
      <strong>${esc(e.corto)}</strong>${c.apodo ? `<em>${esc(enIdioma(c.apodo))}</em>` : ""}
      <span>${esc(lugarClub(c))}</span>${c.anio ? `<span>Fundado en ${esc(c.anio)}</span>` : ""}<span>${esc(c.estadio || e.estadio)}</span>
      <b>${titulosLiga(c.titulos)}</b></a></li>`;
  }).join("");
  return `<header class="titulo-pagina banda"><p class="antetitulo">${esc(D.torneo.nombre)}</p><h1>Los ${D.equipos.length} de Primera</h1>
    <p class="bajada">Elige un club para conocer su temporada, su historia y su plantel.</p></header>
  ${navEquipos("")}<ul class="clubes">${tarjetas}</ul>`;
}

/* ---------- piezas ---------- */
/* Lista con una parte escondida (clase .extra) y un botón que la muestra. Lo abierto sigue abierto cuando llegan datos nuevos */
const ABIERTAS = new Set();
const botonMas = (clave, mas) => `<button type="button" class="ver-mas" id="mas-${clave}" data-mas="${clave}" data-texto="${mas}" aria-expanded="${ABIERTAS.has(clave)}">${ABIERTAS.has(clave) ? "Ver menos" : mas}</button>`;
const plegable = (clave, html, clase = "") => `<div class="plegable ${clase} ${ABIERTAS.has(clave) ? "abierta" : ""}">${html}</div>`;
document.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-mas]");
  if (!b) return;
  const abre = !ABIERTAS.has(b.dataset.mas);
  ABIERTAS[abre ? "add" : "delete"](b.dataset.mas);
  b.closest(".plegable").classList.toggle("abierta", abre);
  b.setAttribute("aria-expanded", abre);
  b.textContent = abre ? "Ver menos" : b.dataset.texto;
});
/* Fuentes de una parte de la ficha: reúne las claves "fuentes" de los trozos que recibe */
function fuentesClub(f, ...trozos) {
  const claves = [...new Set(trozos.flat().filter(Boolean).flatMap((x) => x.fuentes || []))].filter((k) => f.fuentes?.[k]);
  return claves.length ? `<p class="fuentes-club"><span>Fuentes:</span> ${claves.map((k) => { const x = f.fuentes[k]; return `<a href="${esc(urlSegura(x.url))}" rel="noopener" lang="es">${esc(x.medio)}: ${esc(x.titulo)}</a>`; }).join("; ")}.</p>` : "";
}

/* ---------- secciones ---------- */
function temporadaClub(e) {
  const r = tabla().find((x) => x.equipo === e.id), g = goleadores().find((x) => x.equipo === e.id);
  const hoy = new Date(Date.now() - 6 * 36e5).toISOString().slice(0, 10); // en Costa Rica
  const prox = delEquipo(e.id).filter((p) => !fin(p) && p.motivo !== "cancelado" && p.fecha >= hoy).sort(porFecha)[0];
  if (!r && !prox) return "";
  return `<h2 class="seccion">Temporada actual <span>${esc(D.torneo.nombre)}</span></h2>
  ${r ? `<dl class="cifras club-cifras">
    <div><dt>Posición</dt><dd>${r.pos}.º</dd></div>
    <div><dt>Puntos</dt><dd>${r.pts}</dd></div>
    <div><dt>G · E · P</dt><dd>${r.pg}·${r.pe}·${r.pp}</dd></div>
    <div><dt>Goles</dt><dd><span>${r.gf}<small>a favor</small></span> <span>${r.gc}<small>en contra</small></span></dd></div>
    <div><dt>Racha</dt><dd>${formaHTML(forma(e.id))}</dd></div>
    ${g ? `<div class="ancho"><dt>Máximo goleador</dt><dd>${enlaceJ(g.id)} <small>${plural(g.goles, "gol", "goles")}</small></dd></div>` : ""}
  </dl>` : ""}
  ${prox ? `<div class="prox-club"><h3>Próximo partido</h3>${filaPartido(prox, { ronda: true })}<p class="nota"><span>${fechaLarga(prox.fecha)}</span>${prox.estadio ? ` · <span>${esc(prox.estadio)}</span>` : ""}</p></div>` : ""}`;
}

function partidosClub(e) {
  const ps = delEquipo(e.id).sort(porFecha), hechos = ps.filter(fin).reverse(), faltan = ps.filter((p) => !fin(p));
  const fila = (p) => filaPartido(p, { ronda: true }), clave = `partidos-${e.id}`;
  const [vista, resto] = hechos.length ? [hechos.slice(0, 5), hechos.slice(5)] : [faltan.slice(0, 5), faltan.slice(5)];
  const extra = resto.map(fila).join("") + (hechos.length && faltan.length ? `<h3 class="grupo">Por jugar <span>${faltan.length}</span></h3>${faltan.map(fila).join("")}` : "");
  return `<h2 class="seccion">Partidos ${hechos.length ? "<span>los más recientes</span>" : ""}</h2>
    ${ps.length ? plegable(clave, `<div class="lista">${vista.map(fila).join("")}${extra ? `<div class="extra">${extra}</div>` : ""}</div>${extra ? botonMas(clave, `Ver todos (${ps.length})`) : ""}`) : sinPartidos()}
    ${balanceClub(e.id)}${enlaceCalendario("Llevar sus partidos a mi calendario")}`;
}
function balanceClub(id) {
  const ps = hist() ? partidosHist().filter((p) => p.local === id || p.visita === id) : [], g = { G: 0, E: 0, P: 0 };
  if (!ps.length) return "";
  ps.forEach((p) => { const d = (p.gl - p.gv) * (p.local === id ? 1 : -1); g[d > 0 ? "G" : d < 0 ? "P" : "E"]++; });
  return `<p class="nota">Desde ${ps[0].fecha.slice(0, 4)} suma ${g.G} victorias, ${g.E} empates y ${g.P} derrotas en ${ps.length} partidos registrados.</p>`;
}

function historiaClub(e, f) {
  if (!f.historia) return "";
  const hitos = f.hitos || [], clave = `hitos-${e.id}`, hayMas = hitos.some((h) => !h.principal);
  return `<h2 class="seccion">Historia</h2>
  <div class="historia-club"><div class="texto-club">${enIdioma(f.historia).map((p) => `<p>${esc(p)}</p>`).join("")}${f.fundacion?.nota ? `<p class="nota">${esc(enIdioma(f.fundacion.nota))}</p>` : ""}</div>
    ${hitos.length ? plegable(clave, `<h3>Momentos clave</h3><ol class="hitos">${hitos.map((h) => `<li class="${h.principal ? "" : "extra"}"><b>${h.anio}</b><span>${esc(enIdioma(h))}</span></li>`).join("")}</ol>${hayMas ? botonMas(clave, "Ver más momentos") : ""}`) : ""}</div>
  ${fuentesClub(f, f.fundacion, f.historia, hitos)}`;
}

function palmaresClub(e, f) {
  const club = clubHist(e.id), cs = hist().palmares.campeones.slice().reverse();
  const liga = (c, rol, otro) => [nombreTorneo(c.torneo), `<span>${rol}</span> ${esc(otro)}`, c.final];
  const copas = (a) => (f.copas || []).filter((c) => c.ambito === a).sort((x, y) => y.anio - x.anio).map((c) => [`${c.torneo} ${c.anio}`, c.rival ? `<span>Final ante</span> ${esc(c.rival)}` : "", c.marcador]);
  const bloques = [
    ["liga", "Títulos de liga", cs.filter((c) => c.campeon === club).map((c) => liga(c, "Subcampeón:", c.sub))],
    ["nacional", "Copas nacionales", copas("nacional")],
    ["internacional", "Títulos internacionales", copas("internacional")],
    ["sub", "Subcampeonatos de liga", cs.filter((c) => c.sub === club).map((c) => liga(c, "Campeón:", c.campeon))],
  ].filter(([, , filas]) => filas.length);
  if (!bloques.length) return "";
  return `<h2 class="seccion">Palmarés <a href="${BASE}historia/">Todos los campeones</a></h2>
  ${bloques.map(([k, titulo, filas]) => { const clave = `${k}-${e.id}`; return plegable(clave, `<b class="tr-n">${filas.length}</b><div><h3>${titulo}</h3><p class="nota">último: ${esc(filas[0][0])}</p></div>${botonMas(clave, "Ver la lista")}
    <ol class="extra tr-lista">${filas.map(([a, b, c]) => `<li><strong>${esc(a)}</strong><span>${b}</span><em>${esc(c || "")}</em></li>`).join("")}</ol>`, "trofeo"); }).join("")}
  <p class="nota"><span>En la liga, los marcadores llevan primero los goles del campeón.</span>${f.notaCopas ? ` <span>${esc(enIdioma(f.notaCopas))}</span>` : ""}</p>
  ${fuentesClub(f, f.copas, f.notaCopas)}`;
}

function estadioClub(e, f) {
  const s = f.estadio;
  if (!s?.es) return "";
  const datos = [["Apodo", s.apodo], ["Inauguración", s.inaugurado && fechaClub(s.inaugurado)], ["Capacidad", s.capacidad?.toLocaleString(region())]].filter(([, v]) => v);
  return `<h2 class="seccion">El estadio</h2><h3 class="nombre-estadio">${esc(s.nombre)}</h3>
  <dl class="datos-club">${datos.map(([t, v]) => `<div><dt>${t}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
  <p class="texto-club">${esc(enIdioma(s))}</p>${fuentesClub(f, s)}`;
}

/* [torneo, jugador, goles] de cada goleador de la liga que jugaba en ese club: "Ana (Club), Beto (Club A y Club B)" */
const goleadoresDe = (club) => (!club ? [] : hist().palmares.campeones.slice().reverse().flatMap((c) => [...c.goleador.matchAll(/([^(),]+) \(([^)]+)\)/g)].filter((g) => g[2].split(" y ").includes(club)).map((g) => [nombreTorneo(c.torneo), g[1].trim(), c.goles])));
function idolosClub(e, f) {
  const clave = `goleo-${e.id}`, goleo = goleadoresDe(clubHist(e.id));
  const partes = [
    f.idolos?.length && `<div><h3>Ídolos</h3><ul class="idolos">${f.idolos.map((x) => `<li><strong>${esc(x.nombre)}</strong><span>${esc(enIdioma(x))}</span></li>`).join("")}</ul></div>`,
    f.entrenadores?.length && `<div><h3>Técnicos campeones de liga</h3><ul class="idolos">${f.entrenadores.map((x) => `<li><strong>${esc(x.nombre)}</strong><span class="n-titulos">${plural(x.titulos.length, "título", "títulos")}</span><span>${x.titulos.map((t) => esc(nombreTorneo(t))).join(", ")}</span></li>`).join("")}</ul></div>`,
    goleo.length && plegable(clave, `<h3>Goleadores del campeonato</h3><ul class="goleo-club">${goleo.map(([t, n, g], i) => `<li class="${i > 4 ? "extra" : ""}"><span>${esc(t)}</span><strong>${esc(n)}</strong><b>${g}</b></li>`).join("")}</ul>${goleo.length > 5 ? botonMas(clave, `Ver los ${goleo.length}`) : ""}`),
  ].filter(Boolean);
  return partes.length ? `<h2 class="seccion">Ídolos y récords</h2><div class="tres-club">${partes.join("")}</div>${fuentesClub(f, f.idolos, f.entrenadores)}` : "";
}

function rivalesClub(e, f) {
  if (!f.rivales?.length) return "";
  const filas = f.rivales.filter((id) => EQ[id]).map((id) => {
    const s = cuentaDuelo(partidosHist().filter((p) => (p.local === e.id && p.visita === id) || (p.local === id && p.visita === e.id)), e.id);
    return `<li><a href="${rutaDuelo(e.id, id)}">${escudo(EQ[id], "l")}<strong>${esc(EQ[id].corto)}</strong>
      <span class="duelo-barra" aria-hidden="true">${[["a", s.ga], ["e", s.e], ["b", s.gb]].filter(([, n]) => n).map(([c, n]) => `<i class="${c}" style="flex:${n}"></i>`).join("")}</span>
      <span class="riv-n"><span><b>${s.ga}</b> <span>ganados</span></span><span><b>${s.e}</b> <span>empatados</span></span><span><b>${s.gb}</b> <span>perdidos</span></span></span></a></li>`;
  }).join("");
  return `<h2 class="seccion">Rivalidades <span>cara a cara desde 2010</span></h2>${f.notaRivales ? `<p class="texto-club">${esc(enIdioma(f.notaRivales))}</p>` : ""}<ul class="rivales-club">${filas}</ul>${fuentesClub(f, f.notaRivales)}`;
}

function plantelClub(e) {
  const goles = Object.fromEntries(goleadores().map((g) => [g.id, g.goles]));
  const js = Object.entries(JUG).filter(([, j]) => j.equipo === e.id).map(([id, j]) => ({ id, ...j }))
    .sort((a, b) => ORDEN_POS[a.posicion] - ORDEN_POS[b.posicion] || (+a.dorsal || 99) - (+b.dorsal || 99) || a.nombre.localeCompare(b.nombre));
  /* Si la fuente da el mismo número a dos jugadores, no se sabe de quién es: no sale en ninguno */
  const veces = {};
  js.forEach((j) => { if (j.dorsal) veces[j.dorsal] = (veces[j.dorsal] || 0) + 1; });
  const grupos = Object.entries(POS_NOMBRE).map(([pos, titulo]) => {
    const xs = js.filter((j) => j.posicion === pos);
    return xs.length ? `<div><h3 class="grupo">${titulo} <span>${xs.length}</span></h3><ul class="plantel">${xs.map((j) =>
      `<li><span class="d">${veces[j.dorsal] === 1 ? esc(j.dorsal) : ""}</span><span class="nom con-cara">${cara(j.id)}<span>${enlaceJ(j.id)}${j.pais && j.pais !== "Costa Rica" ? ` <small>${esc(pais(j.pais))}</small>` : ""}</span></span><span class="edad">${j.edad ? j.edad + " a" : ""}</span><span class="gl">${goles[j.id] ? goles[j.id] + " g" : ""}</span></li>`).join("")}</ul></div>` : "";
  }).join("");
  return grupos ? `<h2 class="seccion">Plantel <span>${js.length}</span></h2><div class="plantel-club">${grupos}</div>` : "";
}

/* ---------- página del club ---------- */
function vistaEquipo(m) {
  const e = EQ[m[1]];
  if (!e) return noEncontrado();
  const c = CLUBES[e.id] || {}, f = FICHAS[e.id] || {}, numeros = numerosEquipo(e.id);
  const datos = [["Apodo", enIdioma(c.apodo)], ["Ciudad", lugarClub(c)], ["Fundación", f.fundacion ? fechaClub(f.fundacion.fecha) : c.anio], ["Estadio", c.estadio || e.estadio], ["Títulos de liga", c.titulos]].filter(([, v]) => v);
  const secciones = [
    ["temporada", temporadaClub(e), "Temporada"],
    ["partidos", numeros ? `<div class="columnas"><div>${partidosClub(e)}</div><aside>${numeros}</aside></div>` : partidosClub(e)],
    ...(hist() && FICHAS[e.id]
      ? [["historia", historiaClub(e, f), "Historia"], ["palmares", palmaresClub(e, f), "Palmarés"], ["estadio", estadioClub(e, f)], ["idolos", idolosClub(e, f)], ["rivalidades", rivalesClub(e, f)]]
      : [["carga", `<p class="nota" id="carga-hist">Abriendo el archivo…</p>`]]),
    ["plantel", plantelClub(e), "Plantel"],
    ["noticias", NOT.datos && !NOT.datos.noticias.some((n) => n.e.includes(e.id)) ? "" : bloqueNoticias(e.id), "Noticias"],
  ].filter(([, html]) => html);
  return `<header class="cab-equipo banda" style="${varsEquipo(e)}">${escudo(e, "xxl")}
    <div><h1>${esc(e.nombre)}</h1><dl class="datos-club">${datos.map(([t, v]) => `<div><dt>${t}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
      <p class="acciones-club">${botonMio(e.id)} <a href="${BASE}equipos/comparar/?a=${e.id}">Comparar con otro</a> <button type="button" class="enlace" data-compartir>Compartir</button></p></div></header>
  <nav class="saltos" aria-label="Secciones del club"><div>${secciones.filter((s) => s[2]).map(([id, , t]) => `<a href="#${id}">${t}</a>`).join("")}</div></nav>
  ${secciones.map(([id, html]) => `<section class="sec-club" id="${id}" tabindex="-1">${html}</section>`).join("")}`;
}

/* Al llegar las noticias, si no hay ninguna del club se van la sección y su enlace */
function quitarSinNoticias() {
  if (!document.querySelector(".sec-club > [data-noticias]:empty")) return;
  document.getElementById("noticias").remove();
  document.querySelector('.saltos a[href="#noticias"]').remove();
}

/* ---------- menú de saltos ---------- */
/* Si la dirección trae un ancla (#historia), la página abre en esa sección */
function irAncla(suave) {
  const s = document.querySelector(".saltos") && location.hash.length > 1 && document.getElementById(location.hash.slice(1));
  if (!s) return;
  s.scrollIntoView({ behavior: suave && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "instant" });
  if (suave) s.focus({ preventScroll: true });
}
document.addEventListener("click", (ev) => {
  const a = ev.target.closest(".saltos a");
  if (!a || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
  ev.preventDefault();
  history.replaceState(history.state, "", a.getAttribute("href"));
  irAncla(true);
});
/* Señala en el menú la sección que se está viendo */
function marcarSalto() {
  const menu = document.querySelector(".saltos");
  if (!menu) return;
  const as = [...menu.querySelectorAll("a")], tope = menu.getBoundingClientRect().bottom + 40;
  const alFinal = scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
  const activa = alFinal ? as.at(-1) : as.filter((a) => document.getElementById(a.hash.slice(1)).getBoundingClientRect().top <= tope).at(-1) || as[0];
  if (!activa || activa.hasAttribute("aria-current")) return;
  as.forEach((a) => a.removeAttribute("aria-current"));
  activa.setAttribute("aria-current", "true");
  const pista = menu.firstElementChild;
  pista.scrollTo({ left: activa.offsetLeft - 60, behavior: quieto.matches ? "instant" : "smooth" });
  window.indicar?.(pista, activa);
}
let esperaSalto = 0;
const pedirSalto = () => { esperaSalto ||= requestAnimationFrame(() => { esperaSalto = 0; marcarSalto(); }); };
addEventListener("scroll", pedirSalto, { passive: true });
/* Al volver a dibujar la página, el menú es nuevo: se marca otra vez */
new MutationObserver(pedirSalto).observe(document.getElementById("app"), { childList: true });
