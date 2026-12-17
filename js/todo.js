/* Generado por generar_paginas.py con las demás partes de js/: no editar a mano */
const RAIZ = new URL("..", document.currentScript.src).pathname;
const IDIOMA = /^en(\/|$)/.test(location.pathname.slice(RAIZ.length)) ? "en" : "es";
const BASE = RAIZ + (IDIOMA === "en" ? "en/" : "");
const guardado = { leer: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, poner: (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } } };
const region = () => (IDIOMA === "en" ? "en-US" : "es-CR");

function T(s) {
if (IDIOMA === "es") return s;
const t = s.replace(/\s+/g, " ").trim();
if (!t) return s;
let r = Object.hasOwn(FRASES, t) ? FRASES[t] : null;
if (r == null) for (const [re, por] of REGLAS) if (re.test(t)) { r = t.replace(re, por); break; }
if (r == null && t.includes(" · ")) r = t.split(" · ").map(T).join(" · ");
return r == null || r === t ? s : s.match(/^\s*/)[0] + r + s.match(/\s*$/)[0];
}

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
const enOtroIdioma = (i) => RAIZ + (i === "en" ? "en/" : "") + location.pathname.slice(BASE.length) + location.search + location.hash;

function ponerTema(t) {
document.documentElement.dataset.tema = t;
document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.documentElement).getPropertyValue("--papel").trim();
document.getElementById("tema").setAttribute("aria-label", T(t === "oscuro" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"));
}
const temaActual = () => (guardado.leer("tema") === "oscuro" ? "oscuro" : "claro");

document.addEventListener("click", (ev) => {
if (ev.target.closest("#tema")) {
const t = document.documentElement.dataset.tema === "oscuro" ? "claro" : "oscuro";
guardado.poner("tema", t);
cambiarTema(t);
}
const b = ev.target.closest("[data-idioma]");
if (!b || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
ev.preventDefault();
if (b.dataset.idioma === IDIOMA) return;
guardado.poner("idioma", b.dataset.idioma);
location.assign(enOtroIdioma(b.dataset.idioma));
});
ponerTema(temaActual());
const hist = () => (typeof HISTORIA === "undefined" ? null : HISTORIA);
let cargaHist = null;
function cargarHistoria() {
return (cargaHist ||= new Promise((ok, mal) => {
const s = document.createElement("script");
s.src = RAIZ + "js/historia.js";
s.onload = ok;
s.onerror = () => { cargaHist = null; s.remove(); mal(new Error("historia")); };
document.head.append(s);
}));
}

const PAISES = { Mexico: "México", Panama: "Panamá", USA: "Estados Unidos", Spain: "España", Brazil: "Brasil", Peru: "Perú", Haiti: "Haití", "Dominican Republic": "República Dominicana", Belize: "Belice", Canada: "Canadá", France: "Francia", Italy: "Italia", Japan: "Japón" };
const pais = (p) => (IDIOMA === "en" ? (p === "USA" ? "United States" : p) : PAISES[p] || p);
const POS_UNO = { POR: "Portero", DEF: "Defensa", MED: "Mediocampista", DEL: "Delantero" };
const TORNEO_ES = [["Central American Cup", "Copa Centroamericana"], ["Concacaf Champions Cup", "Copa de Campeones de Concacaf"], ["Concacaf Nations League", "Liga de Naciones de Concacaf"], ["International Friendly", "Amistosos de selección"], ["U17 World Cup", "Mundial Sub-17"], ["FIFA World Cup", "Mundial"]];
const torneoES = (t) => { if (IDIOMA === "en") return t; for (const [a, b] of TORNEO_ES) if (t.endsWith(a)) return `${b} ${t.slice(0, -a.length).trim()}`; return t; };
const num = (n, d = 1) => n.toLocaleString(region(), { minimumFractionDigits: d, maximumFractionDigits: d });
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const enlaceJ = (id, texto) => (JUG[id] ? `<a class="jl" href="${BASE}jugador/${id}/">${esc(texto ?? nombreJ(id))}</a>` : esc(texto ?? nombreJ(id)));
const conDetalle = (p) => !!p.alineaciones;

let _jug;
function statsJugadores() {
if (_jug) return _jug;
const s = {};
const de = (id) => (s[id] ||= { id, equipo: JUG[id]?.equipo, goles: 0, penales: 0, dobletes: 0, amarillas: 0, rojas: 0, titular: 0, entro: 0, partidos: 0 });
Object.keys(JUG).forEach(de);
jugados().forEach((p) => {
const enEste = {}, jugo = new Set();
if (p.alineaciones) for (const lado of ["local", "visita"]) p.alineaciones[lado].titulares.forEach((id) => { de(id).titular++; jugo.add(id); });
p.eventos.forEach((e) => {
const x = de(e.jugador);
if (e.tipo === "gol") jugo.add(e.jugador);
if (e.tipo === "gol" && !e.autogol) {
x.goles++;
if (e.penal) x.penales++;
enEste[e.jugador] = (enEste[e.jugador] || 0) + 1;
}
if (e.tipo === "amarilla") x.amarillas++;
if (e.tipo === "roja") x.rojas++;
if (e.tipo === "cambio") { x.entro++; jugo.add(e.jugador); }
});
Object.entries(enEste).forEach(([id, n]) => { if (n > 1) de(id).dobletes++; });
jugo.forEach((id) => de(id).partidos++);
});
return (_jug = s);
}

const TRAMOS = ["1-15", "16-30", "31-45+", "46-60", "61-75", "76-90+"];
const tramoDe = (e) => Math.min(5, Math.max(0, Math.ceil(Math.floor(e.orden) / 15) - 1));
function tarjetasDe(p, lado) {
const ev = p.eventos.filter((e) => e.tipo === "amarilla" || e.tipo === "roja");
if (ev.length || conDetalle(p)) return { am: ev.filter((e) => e.tipo === "amarilla" && e.equipo === lado).length, ro: ev.filter((e) => e.tipo === "roja" && e.equipo === lado).length };
const s = typeof ESTADISTICAS !== "undefined" && ESTADISTICAS[p.id]?.[lado[0]];
return s && s.am != null ? { am: s.am, ro: s.ro || 0 } : null;
}
let _eq;
function statsEquipos() {
if (_eq) return _eq;
return (_eq = tabla().map((r) => {
const id = r.equipo, s = { ...r, cero: 0, sinMarcar: 0, ptsL: 0, ptsV: 0, penales: 0, am: 0, ro: 0, det: 0, invicto: 0, tramos: [0, 0, 0, 0, 0, 0] };
const autores = new Set();
let racha = 0;
delEquipo(id).filter((p) => fin(p) && p.fase === "regular").sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora)).forEach((p) => {
const casa = p.local === id, lado = casa ? "local" : "visita", res = resultado(p, id);
const m = RESUELTOS[p.id]?.marcador, [mio, suyo] = m ? (casa ? m : [m[1], m[0]]) : [0, 0]; // los puntos, con el marcador oficial
const gf = casa ? p.golesLocal : p.golesVisita, gc = casa ? p.golesVisita : p.golesLocal, pts = m ? (mio > suyo ? 3 : mio === suyo ? 1 : 0) : { G: 3, E: 1, P: 0 }[res];
if (!gc) s.cero++;
if (!gf) s.sinMarcar++;
if (casa) s.ptsL += pts; else s.ptsV += pts;
racha = res === "P" ? 0 : racha + 1;
s.invicto = Math.max(s.invicto, racha);
const t = tarjetasDe(p, lado);
if (t) { s.det++; s.am += t.am; s.ro += t.ro; }
p.eventos.filter((e) => e.equipo === lado).forEach((e) => {
if (e.tipo === "gol") { s.tramos[tramoDe(e)]++; if (e.penal) s.penales++; if (!e.autogol) autores.add(e.jugador); }
});
});
return { ...s, autores: autores.size, gfp: s.gf / (s.pj || 1), gcp: s.gc / (s.pj || 1), amp: s.det ? s.am / s.det : null, rop: s.det ? s.ro / s.det : null };
}));
}

const DJ = typeof ESTADISTICAS_JUG === "undefined" ? { partidos: 0, equipos: {}, con: {}, jugadores: [] } : ESTADISTICAS_JUG;
const DJ_ID = Object.fromEntries(DJ.jugadores.filter((x) => x.id).map((x) => [x.id, x]));
const MOSTRAR_JUGADORES = false;
const verDJ = () => (MOSTRAR_JUGADORES || enLocal) && DJ.partidos > 0;
const hayDJ = (k) => verDJ() && (DJ.con[k] || 0) > 0;
const LIDERES = [["as", "Asistencias"], ["ga", "Goles y asistencias"], ["mi", "Minutos"], ["pa", "Paradas"], ["ta", "Tiros al arco"], ["pc", "Pases clave"], ["re", "Regates"], ["en", "Entradas"], ["in", "Intercepciones"], ["dg", "Duelos ganados"]];
const notaDJ = () => `Datos de Highlightly en ${DJ.partidos} de los ${jugados().length} partidos, con eliminatorias. Son cifras mínimas: de los demás partidos la fuente no tiene el detalle.`;
function sumarGA() {
if (!DJ.con.as || DJ.con.ga) return;
const s = statsJugadores();
DJ.jugadores.forEach((x) => { x.ga = (s[x.id]?.goles || 0) + (x.as || 0); });
DJ.con.ga = DJ.con.as;
}
function lideresHTML() {
sumarGA();
const listas = LIDERES.filter(([k]) => hayDJ(k)).map(([k, t]) => {
const top = conPuesto(DJ.jugadores.filter((x) => x[k]).sort((a, b) => b[k] - a[k] || a.pj - b.pj), k).slice(0, 5);
return `<div><h3>${t}</h3><ol class="goleo-lista">${top.map((x) => `<li><span class="p">${x.puesto}</span><span class="nom con-cara">${JUG[x.id] ? cara(x.id) : ""}<span>${x.id ? enlaceJ(x.id) : esc(x.nombre)} <small>${esc(EQ[x.e]?.corto)}</small></span></span><b>${x[k]}</b></li>`).join("")}</ol></div>`;
});
return listas.length ? `<section class="lideres"><h2 class="seccion">Más allá del gol</h2><div class="tops">${listas.join("")}</div><p class="nota">${notaDJ()}</p></section>` : "";
}

const JUEGO = [["pos", "Posesión", "Posesión promedio", 0], ["tiros", "Tiros", "Tiros por partido", 1], ["arco", "Al arco", "Tiros al arco por partido", 1], ["recibe", "Al arco en contra", "Tiros al arco que recibe por partido", 1], ["esq", "Esquinas", "Tiros de esquina por partido", 1], ["ata", "Ataques", "Ataques por partido", 0], ["fj", "F. de juego", "Fueras de juego por partido", 1]];
function juegoEquipos() {
const e = Object.fromEntries(tabla().map((r) => [r.equipo, { equipo: r.equipo, eq: r.eq, nombre: r.eq.corto, pts: r.pts, n: 0, _: {} }]));
jugados().filter((p) => p.fase === "regular" && ESTADISTICAS[p.id]?.l).forEach((p) => {
const s = ESTADISTICAS[p.id];
[[p.local, s.l, s.v], [p.visita, s.v, s.l]].forEach(([id, yo, otro]) => {
const x = e[id];
if (!x) return;
x.n++;
const suma = (k, v) => { if (v != null) { const c = (x._[k] ||= [0, 0]); c[0] += v; c[1]++; } };
["pos", "arco", "esq", "ata", "fj"].forEach((k) => suma(k, yo[k]));
suma("recibe", otro.arco);
if (yo.arco != null && yo.fuera != null) suma("tiros", yo.arco + yo.fuera + (yo.bloq || 0));
});
});
return Object.values(e).map((x) => ({ ...x, ...Object.fromEntries(JUEGO.map(([k]) => [k, x._[k] ? x._[k][0] / x._[k][1] : null])) }));
}
function juegoHTML() {
if (typeof ESTADISTICAS === "undefined") return "";
const s = juegoEquipos(), con = jugados().filter((p) => p.fase === "regular" && ESTADISTICAS[p.id]?.l).length, total = jugados().filter((p) => p.fase === "regular").length;
if (!con) return "";
const sin = s.filter((x) => !x.n).map((x) => esc(x.nombre));
const cols = [{ k: "nombre", t: "Equipo", cls: "eqc fija", f: (x) => `<a href="${BASE}equipo/${x.equipo}/">${escudo(x.eq, "s")}<span>${esc(x.nombre)}</span></a>` },
...JUEGO.map(([k, t, titulo, d], i) => ({ k, t, titulo, m: i > 2, f: (x) => (x[k] == null ? "–" : num(x[k], d) + (k === "pos" ? "%" : "")) })),
{ k: "n", t: "Con datos", titulo: "Partidos con estadísticas", m: 1 }];
return `<h2 class="seccion">Cómo juega cada uno</h2>
${tablaOrdenable("juego", cols, () => s, { orden: "pos" })}
<p class="nota">Promedios por partido, con datos de Highlightly en ${con} de los ${total} partidos de la fase regular.${sin.length ? ` La fuente no tiene los de ${sin.join(" y ")}.` : ""}</p>`;
}

const TABLAS = {};
function tablaOrdenable(clave, cols, filas, opc = {}) {
const t = (TABLAS[clave] ||= { orden: opc.orden, baja: true, todas: false });
Object.assign(t, { cols, filas, limite: opc.limite });
const html = `<div class="desliza" id="t-${clave}">${dibujarTabla(clave)}</div>`;
return cols.some((c) => c.m) ? cajaTabla(html) : html;
}
function dibujarTabla(clave) {
const t = TABLAS[clave], dir = t.baja ? -1 : 1;
const filas = t.filas().slice().sort((a, b) => {
const x = a[t.orden], y = b[t.orden];
if (x == null || y == null) return (x == null) - (y == null);
return (typeof x === "string" ? x.localeCompare(y) : x - y) * dir || (b.goles ?? b.pts ?? 0) - (a.goles ?? a.pts ?? 0) || a.nombre.localeCompare(b.nombre);
});
const ver = t.limite && !t.todas ? filas.slice(0, t.limite) : filas;
const clase = (c) => `${c.cls || ""} ${c.m && t.orden !== c.k ? "m" : ""}`; // la columna por la que se ordena siempre se ve
const cab = t.cols.map((c) => `<th class="${clase(c)}" ${t.orden === c.k ? `aria-sort="${t.baja ? "descending" : "ascending"}"` : ""}><button type="button" data-tabla="${clave}" data-k="${c.k}" title="${esc(c.titulo || c.t)}">${c.t}</button></th>`).join("");
const celda = (f, c) => `<td class="${clase(c)} ${t.orden === c.k ? "activa" : ""}">${c.f ? c.f(f) : f[c.k]}</td>`;
return `<table class="tabla orden"><thead><tr>${cab}</tr></thead><tbody>${ver.map((f) => `<tr>${t.cols.map((c) => celda(f, c)).join("")}</tr>`).join("")}</tbody></table>
${filas.length ? "" : `<p class="nota">Ningún jugador coincide con la búsqueda.</p>`}
${ver.length < filas.length ? `<button type="button" class="mas" data-todas="${clave}">Ver los ${filas.length}</button>` : ""}`;
}
document.addEventListener("click", (ev) => {
const b = ev.target.closest("[data-tabla], [data-todas]");
if (!b) return;
const clave = b.dataset.tabla || b.dataset.todas, t = TABLAS[clave];
if (b.dataset.todas) t.todas = true;
else if (t.orden === b.dataset.k) t.baja = !t.baja;
else { t.orden = b.dataset.k; t.baja = !["nombre", "equipoN"].includes(t.orden); }
const caja = document.getElementById("t-" + clave), x = caja.scrollLeft;
caja.innerHTML = dibujarTabla(clave);
caja.scrollLeft = x;
if (b.dataset.k) caja.querySelector(`[data-k="${b.dataset.k}"]`).focus({ preventScroll: true });
});

const subnav = (base, items, activa) => `<nav class="subnav" aria-label="Vistas">${items.map(([k, t]) => `<a href="${BASE}${base}/${k ? k + "/" : ""}" ${k === activa ? 'class="activa" aria-current="page"' : ""}>${t}</a>`).join("")}</nav>`;
const navStats = (a) => subnav("estadisticas", [["", "Goleo"], ["jugadores", "Jugadores"], ["equipos", "Equipos"]], a);

function vistaGoleo() {
const lista = conPuesto(goleadores(), "goles"), top = lista.slice(0, 5), [g1, ...resto] = top;
const marcas = (g) => `<span class="unidades" aria-hidden="true">${"<i></i>".repeat(g.goles - g.penales)}${'<i class="p"></i>'.repeat(g.penales)}</span>`;
const fuera = g1 ? lista.filter((g) => g.goles === top[top.length - 1].goles).length - top.filter((g) => g.goles === top[top.length - 1].goles).length : 0;
const f1 = g1 && foto(g1.id);
const bloques = g1 ? `<div class="top5">
<a class="top5-lider" href="${BASE}jugador/${g1.id}/" style="${varsEquipo(EQ[g1.equipo])}">
${f1 ? `<img class="foto ${f1.recorte ? "" : "entera"}" src="${esc(urlSegura(f1.url))}" alt="" data-jugador="${g1.id}">` : camiseta(JUG[g1.id])}
<span class="n">${g1.goles}<small>goles${g1.penales ? `, ${g1.penales} de penal` : ""}</small></span>
<div class="pie-lider"><h2>${esc(nombreJ(g1.id))}</h2><p>${escudo(EQ[g1.equipo], "s")} ${esc(EQ[g1.equipo].nombre)}</p></div></a>
<ol class="top5-lista" start="2">${resto.map((g) => `<li><a href="${BASE}jugador/${g.id}/"><span class="p">${g.puesto}</span>${cara(g.id)}<span><strong>${esc(nombreJ(g.id))}</strong><span class="eq">${escudo(EQ[g.equipo], "s")}${esc(EQ[g.equipo].corto)}</span>${marcas(g)}</span><span class="g">${g.goles}</span></a></li>`).join("")}</ol>
</div>
<div class="goleo-mas"><a class="boton" href="${BASE}estadisticas/jugadores/">Ver a todos los jugadores</a>
<p class="leyenda" style="margin:0"><i></i> gol de jugada <i class="p"></i> gol de penal</p>
${fuera ? `<p class="nota">${plural(fuera, "jugador más tiene", "jugadores más tienen")} los mismos goles que el quinto.</p>` : ""}</div>` : `<p class="nota">Todavía no hay goles en el torneo.</p>`;
const tr = [0, 0, 0, 0, 0, 0];
let total = 0, penales = 0, autog = 0, marcador = 0;
jugados().forEach((p) => {
marcador += p.golesLocal + p.golesVisita;
p.eventos.filter((e) => e.tipo === "gol").forEach((e) => { total++; tr[tramoDe(e)]++; if (e.penal) penales++; if (e.autogol) autog++; });
});
const max = Math.max(...tr, 1), pj = jugados().length;
return `<header class="titulo-pagina banda"><p class="antetitulo">${esc(D.torneo.nombre)}</p><h1>Los romperredes</h1>
<p class="bajada">Los cinco goleadores del torneo. Cuenta la fase regular y las eliminatorias, sin autogoles ni penales de tanda.</p></header>
${navStats("")}
${bloques}
${total ? `<section class="cuando"><h2 class="seccion">Cuándo caen los goles</h2>
<ol class="barras">${TRAMOS.map((t, i) => `<li title="Minutos ${t}: ${tr[i]} goles, ${Math.round((tr[i] / (total || 1)) * 100)}% del total"><span>${t}'</span><b style="--v:${tr[i] / max}"></b><em>${tr[i]}</em></li>`).join("")}</ol>
${pj ? `<p class="nota">${marcador} goles en ${pj} partidos (${num(marcador / pj, 2)} por partido): ${penales} de penal y ${plural(autog, "autogol", "autogoles")}.${marcador > total ? ` De ${marcador - total} la fuente no da el autor ni el minuto.` : ""}</p>` : ""}
</section>` : ""}`;
}

const filtro = { q: "", equipo: "", pos: "" };
const llano = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function topsConcacaf() {
const h = hist();
if (!h) return "";
const suma = Object.entries(h.fichas).filter(([id, f]) => JUG[id] && f.torneos).map(([id, f]) => {
const t = f.torneos.filter((x) => /Central American Cup|Champions Cup/.test(x.torneo));
const tot = (k) => t.reduce((n, x) => n + (x[k] || 0), 0);
return { id, n: t.length, goles: tot("totalGoals"), asist: tot("goalAssists"), remates: tot("totalShots"), atajadas: tot("saves") };
}).filter((x) => x.n);
if (!suma.length) return "";
const top = (k, t) => `<div><h3>${t}</h3><ol class="goleo-lista">${conPuesto(suma.filter((x) => x[k]).sort((a, b) => b[k] - a[k]).slice(0, 5), k).map((x) => `<li><span class="p">${x.puesto}</span><span class="nom con-cara">${cara(x.id)}<span>${enlaceJ(x.id)} <small>${esc(EQ[JUG[x.id].equipo]?.corto)}</small></span></span><b>${x[k]}</b></li>`).join("")}</ol></div>`;
return `<section><h2 class="seccion">En copas de Concacaf <span>2026</span></h2>
<p class="nota">Copa Centroamericana y Copa de Campeones sumadas, según ESPN. Aparte de las cifras de la liga.</p>
<div class="tops">${top("goles", "Goles")}${top("asist", "Asistencias")}${top("remates", "Remates")}${top("atajadas", "Paradas")}</div></section>`;
}

function vistaStatsJugadores() {
sumarGA();
const s = Object.values(statsJugadores()).map((x) => ({ ...x, ...Object.fromEntries(["as", "ga", "mi", "ta", "pa"].map((k) => [k, DJ_ID[x.id] && (k !== "pa" || JUG[x.id]?.posicion === "POR") ? DJ_ID[x.id][k] || 0 : null])), nombre: nombreJ(x.id), equipoN: EQ[x.equipo]?.corto || "", pos: JUG[x.id]?.posicion, edad: JUG[x.id]?.edad ?? null }));
const filas = () => s.filter((x) => (!filtro.equipo || x.equipo === filtro.equipo) && (!filtro.pos || x.pos === filtro.pos) && (!filtro.q || llano(x.nombre).includes(llano(filtro.q))));
const cols = [
{ k: "nombre", t: "Jugador", cls: "eqc fija", f: (x) => `<span class="con-cara">${cara(x.id)}${enlaceJ(x.id)}</span>` },
{ k: "equipoN", t: "Equipo", cls: "eqc", m: 1, f: (x) => (EQ[x.equipo] ? `<a href="${BASE}equipo/${x.equipo}/">${escudo(EQ[x.equipo], "s")}<span>${esc(x.equipoN)}</span></a>` : "") },
{ k: "goles", t: "Goles" },
{ k: "penales", t: "Penal", titulo: "Goles de penal", m: 1 },
{ k: "dobletes", t: "2+", titulo: "Partidos con dos goles o más", m: 1 },
...[["as", "Asist.", "Asistencias"], ["ga", "G+A", "Goles y asistencias"], ["mi", "Min.", "Minutos"], ["ta", "Al arco", "Tiros al arco"], ["pa", "Paradas", "Paradas"]].filter(([k]) => hayDJ(k)).map(([k, t, titulo]) => ({ k, t, titulo, f: (x) => x[k] ?? "–" })),
{ k: "partidos", t: "PJ*", titulo: "Partidos en los que consta que jugó" },
{ k: "titular", t: "Titular*", titulo: "Partidos como titular", m: 1 },
{ k: "entro", t: "Cambio*", titulo: "Veces que entró de cambio", m: 1 },
{ k: "amarillas", t: "TA*", titulo: "Tarjetas amarillas" },
{ k: "rojas", t: "TR*", titulo: "Tarjetas rojas", m: 1 },
{ k: "edad", t: "Edad", m: 1, f: (x) => x.edad ?? "–" },
];
return `<header class="titulo-pagina banda"><p class="antetitulo">${esc(D.torneo.nombre)}</p><h1>Jugador por jugador</h1>
<p class="bajada">Toca el título de una columna para ordenar, o un nombre para abrir su ficha.</p></header>
${navStats("jugadores")}
${lideresHTML()}${lideresHTML() ? `<h2 class="seccion">Todos los jugadores</h2>` : ""}
<div class="filtros"><label>Buscar<input type="search" id="f-q" value="${esc(filtro.q)}" placeholder="Nombre del jugador" autocomplete="off"></label>
<label>Equipo<select id="f-equipo"><option value="">Todos</option>${D.equipos.map((e) => `<option value="${e.id}" ${filtro.equipo === e.id ? "selected" : ""}>${esc(e.corto)}</option>`).join("")}</select></label>
<label>Posición<select id="f-pos"><option value="">Todas</option>${Object.entries(POS_NOMBRE).map(([k, t]) => `<option value="${k}" ${filtro.pos === k ? "selected" : ""}>${t}</option>`).join("")}</select></label></div>
${tablaOrdenable("jug", cols, filas, { orden: "goles", limite: 40 })}
${jugados().length ? `<p class="nota">* Los goles cubren todo el torneo. La fuente publicó alineaciones, cambios y tarjetas de solo ${jugados().filter(conDetalle).length} de los ${jugados().length} partidos, así que esas columnas son cifras mínimas, no totales.</p>` : sinPartidos()}
${topsConcacaf()}`;
}
document.addEventListener("input", (ev) => {
const k = { "f-q": "q", "f-equipo": "equipo", "f-pos": "pos" }[ev.target.id];
if (!k) return;
filtro[k] = ev.target.value;
document.getElementById("t-jug").innerHTML = dibujarTabla("jug");
});

const notaTarjetas = (dets) => `Las tarjetas salen de los partidos con detalle publicado: entre ${Math.min(...dets)} y ${Math.max(...dets)} por equipo.`;
function rankingsEquipos(s) {
const lista = (titulo, k, dato, menor) => `<div><h3>${titulo}</h3><ol class="goleo-lista">${conPuesto(s.filter((x) => x[k] != null).sort((a, b) => (menor ? a[k] - b[k] : b[k] - a[k]) || a.pos - b.pos), k).slice(0, 5)
.map((x) => `<li><span class="p">${x.puesto}</span><span class="nom con-cara">${escudo(x.eq, "s")}<a href="${BASE}equipo/${x.equipo}/">${esc(x.nombre)}</a></span><b>${dato(x)}</b></li>`).join("")}</ol></div>`;
const conT = s.some((x) => x.det);
return `<h2 class="seccion">Los primeros en cada rubro</h2><div class="tops">
${lista("Vallas invictas", "cero", (x) => x.cero)}${lista("Partidos sin marcar", "sinMarcar", (x) => x.sinMarcar)}
${conT ? lista("Amarillas por partido*", "amp", (x) => num(x.amp, 1)) + lista("Rojas por partido*", "rop", (x) => num(x.rop, 2)) : ""}</div>
${conT ? `<p class="nota">* ${notaTarjetas(s.map((x) => x.det))}</p>` : ""}`;
}
function numerosEquipo(id) {
const x = D.tabla.length && statsEquipos().find((y) => y.equipo === id);
if (!x || !x.pj) return "";
const filas = [["Vallas invictas", x.cero], ["Partidos sin marcar", x.sinMarcar], ["Racha sin perder", x.invicto], ["Jugadores que marcaron", x.autores], ...(x.det ? [["Tarjetas amarillas*", x.am], ["Tarjetas rojas*", x.ro]] : [])];
return `<h2 class="seccion">En números <a href="${BASE}estadisticas/equipos/">Comparar equipos</a></h2><dl class="datos-jug">${filas.map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join("")}</dl>
<p class="nota"><span>Fase regular.</span>${x.det ? ` <span>* En ${x.det} de sus ${x.pj} partidos: del resto la fuente no las publicó.</span>` : ""}</p>`;
}
function vistaStatsEquipos() {
const cabeza = `<header class="titulo-pagina banda"><p class="antetitulo">${esc(D.torneo.nombre)}</p><h1>Los equipos, en números</h1>
<p class="bajada">Solo fase regular, para comparar a todos con los mismos partidos.</p></header>
${navStats("equipos")}`;
if (!D.tabla.length || !jugados().some((p) => p.fase === "regular")) return cabeza + sinPartidos();
const s = statsEquipos().map((x) => ({ ...x, nombre: x.eq.corto }));
const dato = (t, k, u, menor) => {
const v = Math[menor ? "min" : "max"](...s.map((x) => x[k]));
return `<div><dt>${t}</dt><dd>${v}<small>${u}</small></dd><dd class="quienes">${s.filter((x) => x[k] === v).map((x) => esc(x.nombre)).join(", ")}</dd></div>`;
};
const raros = s.filter((x) => x.ptsL + x.ptsV !== x.pts).map((x) => esc(x.nombre));
const maxT = Math.max(...s.flatMap((x) => x.tramos), 1), dets = s.map((x) => x.det);
const cols = [
{ k: "nombre", t: "Equipo", cls: "eqc fija", f: (x) => `<a href="${BASE}equipo/${x.equipo}/">${escudo(x.eq, "s")}<span>${esc(x.nombre)}</span></a>` },
{ k: "pts", t: "Pts", titulo: "Puntos" },
{ k: "gf", t: "GF", titulo: "Goles a favor" },
{ k: "gc", t: "GC", titulo: "Goles en contra" },
{ k: "gfp", t: "GF/PJ", titulo: "Goles a favor por partido", m: 1, f: (x) => num(x.gfp, 2) },
{ k: "gcp", t: "GC/PJ", titulo: "Goles en contra por partido", m: 1, f: (x) => num(x.gcp, 2) },
{ k: "cero", t: "Valla 0", titulo: "Partidos sin recibir gol", m: 1 },
{ k: "sinMarcar", t: "Sin gol", titulo: "Partidos sin marcar", m: 1 },
{ k: "ptsL", t: "Casa", titulo: "Puntos en casa", m: 1 },
{ k: "ptsV", t: "Visita", titulo: "Puntos de visita", m: 1 },
{ k: "invicto", t: "Invicto", titulo: "Racha más larga sin perder", m: 1 },
{ k: "autores", t: "Autores", titulo: "Jugadores distintos que marcaron", m: 1 },
{ k: "penales", t: "Penal", titulo: "Goles de penal", m: 1 },
{ k: "amp", t: "TA/PJ*", titulo: "Amarillas por partido con detalle", m: 1, f: (x) => (x.amp == null ? "–" : num(x.amp, 1)) },
];
const calor = s.map((x) => `<tr><td class="eqc fija"><a href="${BASE}equipo/${x.equipo}/">${escudo(x.eq, "s")}<span>${esc(x.nombre)}</span></a></td>${x.tramos.map((n, i) => `<td title="${esc(x.nombre)}, minutos ${TRAMOS[i]}: ${plural(n, "gol", "goles")}"><span class="celda ${n / maxT > 0.65 ? "osc" : ""}" style="--v:${Math.round((n / maxT) * 85)}%">${n}</span></td>`).join("")}</tr>`).join("");
return `${cabeza}
<dl class="marcas-eq">${dato("Mejor ataque", "gf", "goles")}${dato("Mejor defensa", "gc", "recibidos", true)}${dato("Más vallas invictas", "cero", "partidos")}${dato("Más fuerte en casa", "ptsL", "puntos")}${dato("Mejor visitante", "ptsV", "puntos")}${dato("Racha sin perder", "invicto", "partidos")}</dl>
${tablaOrdenable("eq", cols, () => s, { orden: "pts" })}
<p class="nota">* Amarillas por partido, solo en los partidos con detalle publicado (entre ${Math.min(...dets)} y ${Math.max(...dets)} por equipo).${raros.length ? ` En ${raros.join(" y ")}, casa y visita no suman los puntos de la tabla: ESPN contó allí un partido con un resultado distinto al de la cancha.` : ""}</p>
${rankingsEquipos(s)}
${juegoHTML()}
<h2 class="seccion">En qué momento marca cada uno</h2>
<div class="desliza"><table class="tabla calor"><thead><tr><th class="eqc fija">Equipo</th>${TRAMOS.map((t) => `<th>${t}'</th>`).join("")}</tr></thead><tbody>${calor}</tbody></table></div>
<p class="nota">Goles a favor por tramo de 15 minutos. Color más intenso, más goles.</p>`;
}

function partidosDeJugador(id) {
return jugados().slice().reverse().map((p) => {
const titular = ["local", "visita"].some((l) => p.alineaciones?.[l].titulares.includes(id));
const ev = p.eventos.filter((x) => x.jugador === id), entra = ev.find((x) => x.tipo === "cambio");
if (!titular && !ev.length) return "";
const rol = titular ? "Titular" : entra ? `Entró al ${esc(entra.min)}` : p.alineaciones ? "" : "Sin alineación publicada";
const goles = ev.filter((x) => x.tipo === "gol").map((x) => esc(x.min) + (x.autogol ? " (AG)" : x.penal ? " (p)" : "")).join(", ");
const marcas = marcasJugador({ ...p, eventos: p.eventos.filter((x) => x.tipo !== "cambio") }, id);
return `<li><a href="${BASE}partido/${p.id}/"><span class="pj-f">${fechaCorta(p.fecha)}</span><span class="pj-r">${esc(EQ[p.local].corto)} <b>${p.golesLocal}-${p.golesVisita}</b> ${esc(EQ[p.visita].corto)}<small>${[rol, goles && "Gol: " + goles].filter(Boolean).join(" · ")}</small></span><span class="marcas">${marcas}</span></a></li>`;
}).join("");
}

const COLS_CAMPO = [["starts", "Titular"], ["totalGoals", "Goles"], ["goalAssists", "Asist."], ["totalShots", "Remates"], ["shotsOnTarget", "Al arco"], ["foulsCommitted", "Faltas"], ["foulsSuffered", "Recibidas"], ["yellowCards", "TA"], ["redCards", "TR"]];
const COLS_PORTERO = [["starts", "Titular"], ["saves", "Paradas"], ["goalsConceded", "Goles rec."], ["cleanSheet", "Valla 0"], ["yellowCards", "TA"], ["redCards", "TR"]];

function torneoJugador(id, pos) {
const x = DJ_ID[id];
if (!x || !verDJ()) return "";
const ver = [["mi", "Minutos"], ...(pos === "POR" ? [["pa", "Paradas"], ["gr", "Goles recibidos"]] : []), ["as", "Asistencias"], ["pc", "Pases clave"],
...(pos === "POR" ? [] : [["ti", "Tiros"], ["ta", "Tiros al arco"], ["re", "Regates"]]), ["en", "Entradas"], ["in", "Intercepciones"], ["dg", "Duelos ganados"], ["fc", "Faltas cometidas"], ["fr", "Faltas recibidas"]];
const filas = ver.filter(([k]) => hayDJ(k)).map(([k, t]) => `<div><dt>${t}</dt><dd>${x[k] || 0}</dd></div>`);
if (hayDJ("pt") && x.pt) filas.push(`<div><dt>Pases acertados</dt><dd>${Math.round(((x.pb || 0) / x.pt) * 100)}%</dd></div>`);
if (x.np) filas.push(`<div><dt>Nota media</dt><dd>${num(x.no / x.np, 1)}</dd></div>`);
return `<h2 class="seccion">Su torneo en números</h2><dl class="datos-jug">${filas.join("")}</dl><p class="nota">Datos de Highlightly en ${plural(x.pj, "partido suyo", "partidos suyos")}. Son cifras mínimas.</p>`;
}

function vistaJugador(m) {
const id = m[1], j = JUG[id];
if (!j) return noEncontrado();
const e = EQ[j.equipo], s = statsJugadores()[id], h = hist(), f = h?.fichas[id] || {};
const tope = conPuesto(goleadores(), "goles").find((g) => g.id === id);
const suyos = delEquipo(j.equipo).filter(fin), filas = partidosDeJugador(id);
const ft = foto(id), datos = [POS_UNO[j.posicion], j.dorsal ? "Dorsal " + j.dorsal : "", j.edad ? j.edad + " años" : "", pais(j.pais || f.pais || ""), f.altura ? num(f.altura / 100, 2) + " m" : ""].filter(Boolean);
const anos = (t) => t.split(", ").map((x) => { const [a, b] = x.split("-"); return b === "CURRENT" ? `desde ${a}` : a === b || !b ? a : `${a}-${b}`; }).join(", ");
const cols = j.posicion === "POR" ? COLS_PORTERO : COLS_CAMPO;
const otros = f.torneos ? `<h2 class="seccion">Copas, selección y otras ligas <span>2026</span></h2>
<div class="desliza"><table class="tabla"><thead><tr><th class="eqc fija">Torneo</th>${cols.map(([, t]) => `<th>${t}</th>`).join("")}</tr></thead><tbody>${f.torneos.map((t) => `<tr><td class="eqc fija">${esc(torneoES(t.torneo))}</td>${cols.map(([k]) => `<td>${t[k] ?? "–"}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : "";
return `<header class="cab-equipo cab-jugador banda" style="${varsEquipo(e)}">
${ft ? `<img class="retrato ${ft.recorte ? "" : "entera"}" src="${esc(urlSegura(ft.url))}" alt="Foto de ${esc(j.nombre)}" data-jugador="${id}">` : camiseta(j)}
<div><p class="antetitulo"><a href="${BASE}equipo/${e.id}/">${escudo(e, "s")}${esc(e.nombre)}</a></p><h1>${esc(j.nombre)}</h1><p class="bajada">${datos.map(esc).join(" · ")}</p>${botonCompartir()}</div></header>
<dl class="cifras">
<div><dt>Goles</dt><dd>${s.goles}${s.penales ? ` <small>${s.penales} de penal</small>` : ""}</dd></div>
<div><dt>Partidos*</dt><dd>${s.partidos}${s.partidos ? ` <small>${s.titular} de titular</small>` : ""}</dd></div>
<div><dt>Tarjetas*</dt><dd>${s.amarillas}<small>${s.amarillas === 1 ? "amarilla" : "amarillas"}</small> ${s.rojas}<small>${s.rojas === 1 ? "roja" : "rojas"}</small></dd></div>
${tope ? `<div><dt>En el goleo</dt><dd>${tope.puesto}.º</dd></div>` : ""}
</dl>
<p class="nota">${suyos.length ? `* La fuente publicó el detalle de ${suyos.filter(conDetalle).length} de los ${suyos.length} partidos de ${esc(e.corto)}, así que partidos y tarjetas son cifras mínimas.` : ""}${ft ? ` Foto: <a href="${esc(urlSegura(ft.enlace))}" rel="noopener">${esc(ft.credito)}</a>.` : ""}</p>
<div class="columnas ficha-jug"><div class="col-principal">${torneoJugador(id, j.posicion)}${otros}
<h2 class="seccion">Partidos en el torneo</h2>${filas ? `<ul class="partidos-jug">${filas}</ul>` : `<p class="nota">No aparece en las alineaciones ni en las incidencias publicadas.</p>`}
</div><aside class="col-lateral"><h2 class="seccion">Trayectoria</h2>
${f.clubes ? `<ol class="trayecto">${f.clubes.map(([c, t]) => `<li><span>${esc(anos(t))}</span><strong>${esc(c)}</strong></li>`).join("")}</ol><p class="nota">Según ESPN; puede faltar algún equipo.</p>` : `<p class="nota">${h ? "La fuente no tiene su trayectoria." : "Cargando…"}</p>`}
</aside></div>`;
}
const navHist = (a) => subnav("historia", [["", "Campeones"], ["records", "Récords"], ["torneos", "Torneos desde 2010"], ["duelos", "Cara a cara"]], a);
const ID_CLUB = { Saprissa: "858", Alajuelense: "2057", Herediano: "862", "Cartaginés": "7239", "Pérez Zeledón": "7234", "San Carlos": "859", Liberia: "9361", Carmelita: "7238", "Universidad de Costa Rica": "7244", "Puntarenas FC": "7237" };
const eqH = (id) => EQ[id] || { id, nombre: hist().equipos[id], corto: hist().equipos[id], sigla: hist().equipos[id].slice(0, 3).toUpperCase(), color: "#5d6b60", color2: "#e4eada" };
const enlaceEq = (id) => { const e = eqH(id), c = `${escudo(e, "s")}<span>${esc(e.corto)}</span>`; return EQ[id] ? `<a href="${BASE}equipo/${id}/">${c}</a>` : `<span class="sin-enlace">${c}</span>`; };
const clubWiki = (n) => (ID_CLUB[n] ? enlaceEq(ID_CLUB[n]) : `<span class="sin-enlace"><span>${esc(n)}</span></span>`);
const nombreTorneo = (t) => t.replace(/^([AICV])\. /, (_, l) => ({ A: "Apertura ", C: "Clausura ", I: "Invierno ", V: "Verano " }[l]));
const slug = (t) => t.toLowerCase().replace(" ", "-");
const torneoActual = DATOS.torneo.nombre.replace("Torneo de ", "");
const WIKI_NOTA = `Fuente: <a href="https://es.wikipedia.org/wiki/Primera_Divisi%C3%B3n_de_Costa_Rica" rel="noopener">Wikipedia en español</a>, licencia <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es" rel="noopener">CC BY-SA 4.0</a>.`;

let _ph, _phCuantos;
function partidosHist() {
if (_ph && _phCuantos === jugados().length) return _ph; // si termina un partido en vivo, se suma
_phCuantos = jugados().length;
const h = hist();
const viejos = h.partidos.map(([f, l, v, gl, gv, t, fa, pl, pv]) => ({ fecha: f, local: l, visita: v, gl, gv, torneo: h.torneos[t], fase: h.fases[fa], pl, pv })).filter((p) => p.torneo !== torneoActual);
const nuevos = jugados().map((p) => ({ fecha: p.fecha, local: p.local, visita: p.visita, gl: p.golesLocal, gv: p.golesVisita, torneo: torneoActual, fase: p.fase, pl: p.penalesLocal, pv: p.penalesVisita }));
return (_ph = viejos.concat(nuevos).sort((a, b) => a.fecha.localeCompare(b.fecha)));
}

const fechaAnio = (f) => fecha(f, { day: "numeric", month: "short", year: "numeric" }).replace(".", "");
function filaH(p, conTorneo = true) {
const extra = [conTorneo ? p.torneo : "", p.fase !== "regular" ? p.fase : "", p.pl != null ? `${p.pl}-${p.pv} pen.` : ""].filter(Boolean).join(", ");
return `<li><span class="h-f">${fechaAnio(p.fecha)}</span><span class="h-l ${p.gl > p.gv ? "gana" : ""}">${esc(eqH(p.local).corto)}</span><b>${p.gl}-${p.gv}</b><span class="h-v ${p.gv > p.gl ? "gana" : ""}">${esc(eqH(p.visita).corto)}</span><small>${esc(extra)}</small></li>`;
}

function vistaHistoria(m) {
if (!hist()) return `<header class="titulo-pagina banda"><h1>Historia</h1><p class="bajada" id="carga-hist">Abriendo el archivo…</p></header>`;
const [vista, a, b] = (m[1] || "").split("/");
return ({ "": histCampeones, records: histRecords, torneos: histTorneos, duelos: histDuelos }[vista] || noEncontrado)(a, b);
}

let clubCampeon = "";
const filasCampeones = () => hist().palmares.campeones.slice().reverse().filter((c) => !clubCampeon || c.campeon === clubCampeon)
.map((c) => `<tr><td class="eqc fija t-torneo">${esc(nombreTorneo(c.torneo))}</td><td class="eqc">${clubWiki(c.campeon)}</td><td class="eqc">${esc(c.sub)}</td><td class="t-torneo">${c.final ? `<span>${esc(c.final)}</span>` : "–"}</td><td class="eqc m">${esc(c.goleador)}</td><td class="pts m">${c.goles ?? ""}</td></tr>`).join("");

function histCampeones() {
const cs = hist().palmares.campeones, t = {};
cs.forEach((c) => { const x = (t[c.campeon] ||= { club: c.campeon, n: 0 }); x.n++; x.ultimo = c.torneo; });
const orden = Object.values(t).sort((a, b) => b.n - a.n || a.club.localeCompare(b.club)), max = orden[0].n;
return `<header class="titulo-pagina banda"><p class="antetitulo">Desde 1921</p><h1>Los campeones</h1><p class="bajada">${cs.length} títulos repartidos entre ${orden.length} clubes. En 1954, 1956 y 1990 no hubo campeón.</p></header>
${navHist("")}
<ol class="titulos">${orden.filter((x) => x.n > 1).map((x) => `<li><span class="tt-club">${clubWiki(x.club)}</span><b style="--v:${x.n / max}"></b><span class="tt-n">${x.n}</span><small>último: ${esc(nombreTorneo(x.ultimo))}</small></li>`).join("")}</ol>
<p class="nota">Con un título: ${orden.filter((x) => x.n === 1).map((x) => `${esc(x.club)} (${esc(nombreTorneo(x.ultimo))})`).join(", ")}.</p>
<h2 class="seccion">Campeonato por campeonato</h2>
<div class="filtros"><label>Campeón<select id="f-campeon"><option value="">Todos los clubes</option>${orden.map((x) => `<option ${x.club === clubCampeon ? "selected" : ""}>${esc(x.club)}</option>`).join("")}</select></label></div>
${cajaTabla(`<div class="desliza"><table class="tabla campeones"><thead><tr><th class="eqc fija">Torneo</th><th class="eqc">Campeón</th><th class="eqc">Subcampeón</th><th>Final</th><th class="eqc m">Goleador</th><th class="m">Goles</th></tr></thead><tbody id="filas-campeones">${filasCampeones()}</tbody></table></div>`)}
<p class="nota"><span>Final: ida y vuelta, con los goles del campeón primero. Desde 2010, si no hubo gran final se muestra la última serie entre campeón y subcampeón, según ESPN.</span> <span>Un guion (–) indica que la fuente no da marcadores de una final.</span> ${WIKI_NOTA}</p>`;
}

function histRecords() {
const w = hist().palmares, g = w.goleadores[0];
const lista = (xs, k, extra) => `<ol class="goleo-lista">${conPuesto(xs.slice(0, 10), k).map((x) => `<li><span class="p">${x.puesto}</span><span class="nom">${esc(x.nombre)} <small>${esc(extra(x))}</small></span><b>${x[k]}</b></li>`).join("")}</ol>`;
const palizas = partidosHist().slice().sort((a, b) => Math.abs(b.gl - b.gv) - Math.abs(a.gl - a.gv) || b.gl + b.gv - a.gl - a.gv).slice(0, 8);
const cols = [
{ k: "nombre", t: "Equipo", cls: "eqc fija", f: (x) => esc(x.nombre) },
{ k: "pts", t: "Pts", titulo: "Puntos" }, { k: "titulos", t: "Títulos" }, { k: "torneos", t: "Torneos", titulo: "Torneos jugados", m: 1 }, { k: "pj", t: "PJ", titulo: "Partidos jugados" },
{ k: "pg", t: "G", titulo: "Ganados", m: 1 }, { k: "pe", t: "E", titulo: "Empatados", m: 1 }, { k: "pp", t: "P", titulo: "Perdidos", m: 1 },
{ k: "gf", t: "GF", titulo: "Goles a favor", m: 1 }, { k: "gc", t: "GC", titulo: "Goles en contra", m: 1 }, { k: "desde", t: "Desde", titulo: "Primera participación", m: 1 },
];
return `<header class="titulo-pagina banda"><p class="antetitulo">Toda la historia</p><h1>Récords</h1><p class="bajada">${esc(g.nombre)} es el máximo goleador de la Primera División, con ${g.goles} goles en ${g.pj} partidos.</p></header>
${navHist("records")}
<div class="tops">
<div><h3>Más goles</h3>${lista(w.goleadores, "goles", (x) => `${x.pj} partidos`)}</div>
<div><h3>Más partidos</h3>${lista(w.juegos, "pj", (x) => x.periodo.replace(/^(\d+)\s*-\s*$/, "desde $1"))}</div>
<div><h3>Más veces goleador</h3>${lista(w.botines, "titulos", (x) => x.club)}</div>
<div><h3>Más campeonatos</h3>${lista(w.ganadores, "titulos", (x) => x.club)}</div></div>
<h2 class="seccion">Tabla de todos los tiempos</h2>
${tablaOrdenable("acum", cols, () => w.acumulada.map((x) => ({ ...x, nombre: x.equipo })), { orden: "pts", limite: 15 })}
<p class="nota">Puntos calculados a 3 por victoria en todas las épocas. ${WIKI_NOTA}</p>
<h2 class="seccion">Goleadas para el recuerdo <span>desde 2010</span></h2><ul class="lista-h">${palizas.map((p) => filaH(p)).join("")}</ul>
<p class="nota">Entre los partidos disponibles en ESPN.</p>`;
}

function histTorneos(sel) {
const ps = partidosHist(), todos = [...new Set(ps.map((p) => p.torneo))].reverse();
const t = todos.find((x) => slug(x) === sel) || todos.find((x) => x !== torneoActual);
const mios = ps.filter((p) => p.torneo === t), reg = mios.filter((p) => p.fase === "regular"), elim = mios.filter((p) => p.fase !== "regular");
const r = {};
reg.forEach((p) => [[p.local, p.gl, p.gv], [p.visita, p.gv, p.gl]].forEach(([id, a, b]) => {
const x = (r[id] ||= { id, pj: 0, pg: 0, pe: 0, pp: 0, gf: 0, gc: 0, pts: 0 });
x.pj++; x.gf += a; x.gc += b;
if (a > b) { x.pg++; x.pts += 3; } else if (a === b) { x.pe++; x.pts++; } else x.pp++;
}));
const tab = Object.values(r).sort((a, b) => b.pts - a.pts || b.gf - b.gc - (a.gf - a.gc) || b.gf - a.gf), n = tab.length;
const completo = reg.length === n * (n - 1) && tab.every((x) => x.pj === 2 * (n - 1));
const c = hist().palmares.campeones.find((x) => nombreTorneo(x.torneo) === t), i = todos.indexOf(t);
const filas = tab.map((x, k) => `<tr><td class="n">${k + 1}</td><td class="eqc">${enlaceEq(x.id)}</td><td>${x.pj}</td><td class="gep">${x.pg}</td><td class="gep">${x.pe}</td><td class="gep">${x.pp}</td><td class="m">${x.gf}</td><td class="m">${x.gc}</td><td>${x.gf > x.gc ? "+" : ""}${x.gf - x.gc}</td><td class="pts">${x.pts}</td></tr>`).join("");
return `<header class="titulo-pagina banda"><p class="antetitulo">Torneos desde 2010</p><h1>${esc(t)}</h1><p class="bajada">${c ? `Campeón: ${esc(c.campeon)}. Subcampeón: ${esc(c.sub)}. Goleador: ${esc(c.goleador)}, ${c.goles} goles.` : t === torneoActual ? "Torneo en curso." : ""}</p></header>
${navHist("torneos")}
<div class="filtros"><label>Torneo<select id="f-torneo">${todos.map((x) => `<option value="${slug(x)}" ${x === t ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></label></div>
<div class="columnas"><div class="col-principal"><h2 class="seccion">Fase regular</h2>
${cajaTabla(`<div class="desliza"><table class="tabla"><thead><tr><th class="n">#</th><th class="eqc">Equipo</th><th>PJ</th><th class="gep">G</th><th class="gep">E</th><th class="gep">P</th><th class="m">GF</th><th class="m">GC</th><th>DG</th><th class="pts">Pts</th></tr></thead><tbody>${filas}</tbody></table></div>`)}
<p class="nota">Calculada con los ${reg.length} resultados disponibles en ESPN. ${completo ? "El orden entre equipos empatados puede variar del oficial." : "No es la tabla oficial: faltan partidos en la fuente o el torneo se jugó por grupos."}</p></div>
<aside class="col-lateral"><h2 class="seccion">Eliminatorias</h2>${elim.length ? `<ul class="lista-h angosta">${elim.slice().reverse().map((p) => filaH(p, false)).join("")}</ul>` : `<p class="nota">Sin partidos de eliminatoria registrados.</p>`}</aside></div>
<div class="paginar">${todos[i + 1] ? `<a href="${BASE}historia/torneos/${slug(todos[i + 1])}/">← ${esc(todos[i + 1])}</a>` : "<span></span>"}${todos[i - 1] ? `<a href="${BASE}historia/torneos/${slug(todos[i - 1])}/">${esc(todos[i - 1])} →</a>` : ""}</div>`;
}

const rutaDuelo = (a, b) => `${BASE}historia/duelos/?a=${a}&b=${b}`;
function cuentaDuelo(d, a) {
const s = { ga: 0, gb: 0, e: 0, fa: 0, fb: 0 };
d.forEach((p) => {
const [x, y] = p.local === a ? [p.gl, p.gv] : [p.gv, p.gl];
s.fa += x; s.fb += y;
if (x > y) s.ga++; else if (x < y) s.gb++; else s.e++;
});
return s;
}
function histDuelos(a, b) {
const ps = partidosHist(), ids = [...new Set(ps.flatMap((p) => [p.local, p.visita]))].sort((x, y) => eqH(x).corto.localeCompare(eqH(y).corto));
if (!ids.includes(a)) a = "858";
if (!ids.includes(b) || b === a) b = a === "2057" ? "858" : "2057";
const A = eqH(a), B = eqH(b), d = ps.filter((p) => (p.local === a && p.visita === b) || (p.local === b && p.visita === a));
const s = cuentaDuelo(d, a);
const op = (v) => ids.map((id) => `<option value="${id}" ${id === v ? "selected" : ""}>${esc(eqH(id).corto)}</option>`).join("");
const cuerpo = d.length ? `<section><div class="duelo-n"><div>${escudo(A, "xl")}<strong>${s.ga}</strong><span>gana ${esc(A.corto)}</span></div><div class="emp"><strong>${s.e}</strong><span>${s.e === 1 ? "empate" : "empates"}</span></div><div>${escudo(B, "xl")}<strong>${s.gb}</strong><span>gana ${esc(B.corto)}</span></div></div>
<div class="duelo-barra" aria-hidden="true">${[["a", s.ga], ["e", s.e], ["b", s.gb]].filter(([, v]) => v).map(([c, v]) => `<i class="${c}" style="flex:${v}"></i>`).join("")}</div>
<p class="nota">${plural(d.length, "partido", "partidos")} · Goles: ${esc(A.corto)} ${s.fa}, ${esc(B.corto)} ${s.fb}. Los definidos por penales cuentan según el marcador del partido.</p></section>
<h2 class="seccion">Últimos enfrentamientos</h2><ul class="lista-h">${d.slice(-15).reverse().map((p) => filaH(p)).join("")}</ul>`
: `<p class="bajada">No hay partidos entre ${esc(A.corto)} y ${esc(B.corto)} en el archivo.</p>`;
return `<header class="titulo-pagina banda"><p class="antetitulo">Desde 2010</p><h1>Cara a cara</h1><p class="bajada">Elige dos equipos para ver cómo les ha ido entre ellos en la liga.</p></header>
${navHist("duelos")}
<div class="filtros"><label>Equipo<select id="f-a">${op(a)}</select></label><label>Rival<select id="f-b">${op(b)}</select></label></div>
${cuerpo}
<p class="nota">Resultados de ESPN. Faltan partidos de los torneos más antiguos, sobre todo de 2010 a 2012.</p>`;
}

document.addEventListener("change", (ev) => {
const id = ev.target.id, v = (x) => document.getElementById(x).value;
if (id === "f-campeon") { clubCampeon = ev.target.value; document.getElementById("filas-campeones").innerHTML = filasCampeones(); }
if (id === "f-torneo") ir(`${BASE}historia/torneos/${ev.target.value}/`);
if (id === "f-a" || id === "f-b") ir(rutaDuelo(v("f-a"), v("f-b")));
});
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

const COMUNES = new Set("toma tomar decision decisiones ultima ultimo primer primera primero costa rica rican liga futbol primera division apertura clausura torneo final finales partido partidos equipo equipos jugador jugadores tecnico campeonato nacional unafut contra sobre despues antes tras ante desde hasta entre para como cuando donde porque esta este estos estas seria sera tiene tienen hace horas video fotos asi dice ahora nuevo nueva gran todo todos puede pueden alajuelense saprissa herediano cartagines carlos puntarenas sporting escorpiones belen inter perez zeledon manudos morados brumosos".split(" "));
const palabrasDe = (n) => (n.palabras ||= new Set(llano(n.t).split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !COMUNES.has(w))));
function mismaHistoria(a, b) {
if (Math.abs(new Date(a.d) - new Date(b.d)) > 36 * 36e5) return false;
const A = palabrasDe(a), B = palabrasDe(b), n = [...A].filter((w) => B.has(w)).length;
return n >= 3 && n / Math.min(A.size, B.size) >= .5;
}
function agrupar(ns) {
const grupos = [];
ns.forEach((n) => { const g = grupos.find((x) => mismaHistoria(x[0], n)); g ? g.push(n) : grupos.push([n]); });
return grupos;
}
function otrosMedios(g) {
const otras = g.slice(1).filter((n, i, xs) => n.f !== g[0].f && xs.findIndex((x) => x.f === n.f) === i);
return otras.length ? `<details class="nota-grupo"><summary>Lo cuentan ${otras.length + 1} medios</summary><ul>${otras.map((n) => `<li><a ${enlaceNota(n)}><b>${esc(medioDe(n))}</b> <span lang="es">${esc(n.t)}</span></a></li>`).join("")}</ul></details>` : "";
}

const prensaPartido = (p) => `<div data-noticias="partido" data-partido="${p.id}"></div>`;
function prensaLlena(id) {
const p = PARTIDOS.find((x) => x.id === id), dia = inicioDe(p);
const ns = agrupar(NOT.datos.noticias.filter((n) => !/femenin|sub.?\d\d/i.test(n.t) && n.e.includes(p.local) && n.e.includes(p.visita) && new Date(n.d) > dia - 4 * 864e5 && new Date(n.d) < dia + 4 * 864e5)).slice(0, 5);
return ns.length ? `<section class="bloque"><h2 class="seccion">En la prensa</h2><ol class="notas breves">${ns.map((g) => filaNota(g[0], true)).join("")}</ol></section>` : "";
}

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

const bloqueNoticias = (club = "") => `<div data-noticias="bloque" data-club="${club}"></div>`;
function bloqueLleno(club) {
const arriba = club ? [] : destacadas();
const quedan = agrupar(NOT.datos.noticias.filter((n) => !club || n.e.includes(club))).filter((g) => !g.some((n) => arriba.includes(n))).map((g) => g[0]);
const mio = !club && miEquipo(), suya = (n) => (mio && n.e.includes(mio) && Date.now() - new Date(n.d) < 3 * 864e5 ? 1 : 0);
const ns = quedan.map((n, i) => [n, i]).sort((a, b) => suya(b[0]) - suya(a[0]) || a[1] - b[1]).map((x) => x[0]).slice(0, 5);
if (!ns.length) return "";
return `${club ? `<h2 class="seccion">Noticias <a href="${BASE}noticias/${club}/">Ver todas</a></h2>` : ""}<ol class="notas breves">${ns.map((n) => filaNota(n, true)).join("")}</ol>`;
}

const CAR = { i: 0, pausa: false, cada: 7000, espera: null };
const huecoCarrusel = () => `<section class="carrusel" data-noticias="carrusel" role="region" aria-roledescription="carousel" aria-label="Noticias destacadas"><p class="contenido-vacio">${estadoNoticias()}</p></section>`;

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
const ESPN = "https://site.api.espn.com/apis/site/v2/sports/soccer/crc.1";
const VIVO = { cerrados: new Set(), visto: new Set(), espera: null, ocupado: false };
const MIN = 60 * 1000;
const CADA = 30; // segundos entre consultas con un partido en juego
const inicioDe = (p) => new Date(`${p.fecha}T${p.hora}:00-06:00`).getTime();
const enJuego = () => PARTIDOS.filter((p) => p.estado === "en_vivo");
const porSeguir = () => PARTIDOS.filter((p) => {
const t = Date.now() - inicioDe(p);
return !fin(p) && !VIVO.cerrados.has(p.id) && t > -75 * MIN && t < 48 * 60 * MIN;
});
const pedirESPN = (ruta) => fetch(`${ESPN}/${ruta}`, { cache: "no-cache" }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))));

const MOTIVOS = { POSTPONED: "aplazado", CANCELED: "cancelado", SUSPENDED: "suspendido", ABANDONED: "suspendido", DELAY: "retrasado" };
const entero = (v) => (v == null || v === "" || isNaN(v) ? null : Math.trunc(+v));
function ordenMin(t) {
const [a, b] = String(t || "").replace(/'/g, "").split("+").map((x) => parseInt(x, 10) || 0);
return a + (b || 0) / 100;
}
function relojDe(st) {
const n = st.type?.name || "";
if (n.includes("HALFTIME")) return "Descanso";
if (n.includes("SHOOTOUT")) return "Penales";
if (n.includes("END_OF_REGULATION")) return "Fin de los 90";
if (n.includes("END_OF_EXTRATIME")) return "Fin del tiempo extra";
return st.displayClock && st.displayClock !== "0'" ? st.displayClock : "En juego";
}
function conocer(a, equipo) {
if (!JUG[a.id]) JUG[a.id] = { nombre: a.displayName || "Jugador", equipo, posicion: { G: "POR", D: "DEF", M: "MED", F: "DEL" }[a.position?.abbreviation || a.position] || "MED", dorsal: a.jersey || null, edad: null, pais: null };
return a.id;
}
const ladoDe = (p, id) => (id === p.local ? "local" : id === p.visita ? "visita" : null);

function eventosMarcador(p, detalles) {
return (detalles || []).filter((k) => !k.shootout && (k.scoringPlay || k.yellowCard || k.redCard)).map((k) => {
const a = k.athletesInvolved?.[0], equipo = ladoDe(p, k.team?.id);
if (!equipo || !a) return null;
const suyo = k.ownGoal ? (equipo === "local" ? p.visita : p.local) : p[equipo];
return { min: k.clock?.displayValue || "", orden: ordenMin(k.clock?.displayValue), equipo, jugador: conocer(a, suyo),
tipo: k.scoringPlay ? "gol" : k.redCard ? "roja" : "amarilla", ...(k.ownGoal && { autogol: true }), ...(k.penaltyKick && { penal: true }) };
}).filter(Boolean).sort((x, y) => x.orden - y.orden);
}

function eventosResumen(p, claves) {
return (claves || []).filter((k) => !k.shootout).map((k) => {
const tipo = k.type?.type || "", equipo = ladoDe(p, k.team?.id), as = (k.participants || []).map((x) => x.athlete).filter(Boolean);
if (!equipo || !as.length) return null;
const autogol = tipo.includes("own-goal"), rival = equipo === "local" ? p.visita : p.local;
const ids = as.map((a) => conocer(a, autogol ? rival : p[equipo]));
const ev = { min: k.clock?.displayValue || "", orden: ordenMin(k.clock?.displayValue), equipo, jugador: ids[0] };
if (autogol) return { ...ev, tipo: "gol", autogol: true };
if (tipo.includes("goal") || tipo === "penalty---scored") return { ...ev, tipo: "gol", ...(tipo.includes("penalty") && { penal: true }) };
if (tipo === "yellow-card") return { ...ev, tipo: "amarilla" };
if (tipo === "red-card" || tipo === "yellow-red-card") return { ...ev, tipo: "roja" };
if (tipo === "substitution" && ids.length > 1) return { ...ev, tipo: "cambio", sale: ids[1] };
return null;
}).filter(Boolean).sort((x, y) => x.orden - y.orden);
}

const golesDe = (evs) => evs.filter((e) => e.tipo === "gol").length;
const firma = (p) => JSON.stringify([p.estado, p.motivo, p.golesLocal, p.golesVisita, p.penalesLocal, p.penalesVisita, p.eventos, p.stats, p.alineaciones]);

function aplicarMarcador(p, e) {
const c = e.competitions[0], st = e.status, tipo = st.type || {};
const L = c.competitors.find((x) => x.team.id === p.local), V = c.competitors.find((x) => x.team.id === p.visita);
if (!L || !V) return;
const antes = { l: p.golesLocal ?? 0, v: p.golesVisita ?? 0 }, habiaTerminado = fin(p);
p.motivo = Object.entries(MOTIVOS).find(([k]) => tipo.name?.includes(k))?.[1];
p.estado = p.motivo && p.motivo !== "retrasado" ? "suspendido" : tipo.completed ? "finalizado" : tipo.state === "in" ? "en_vivo" : "programado";
if (fin(p) && !habiaTerminado) p.recien = true; // la tabla de la fuente todavía no lo cuenta
p.reloj = p.estado === "en_vivo" ? relojDe(st) : "";
if (!conMarcador(p)) return;
p.golesLocal = entero(L.score) ?? 0;
p.golesVisita = entero(V.score) ?? 0;
if (L.shootoutScore != null && (p.reloj === "Penales" || p.estado === "finalizado") && (+L.shootoutScore || +V.shootoutScore)) {
p.penalesLocal = entero(L.shootoutScore);
p.penalesVisita = entero(V.shootoutScore);
}
const evs = eventosMarcador(p, c.details);
if (!p.eventos.length || golesDe(evs) !== golesDe(p.eventos)) p.eventos = evs;
if (VIVO.visto.has(p.id)) avisarGol(p, antes);
VIVO.visto.add(p.id);
if (p.estado !== "en_vivo") VIVO.cerrados.add(p.id);
}

const STATS = [["possessionPct", "pos"], ["totalShots", "tiros"], ["shotsOnTarget", "arco"], ["wonCorners", "esq"], ["foulsCommitted", "fal"], ["offsides", "fj"], ["saves", "ataj"]];
function aplicarResumen(p, s) {
const al = {};
(s.rosters || []).forEach((r) => {
const lado = ladoDe(p, r.team?.id);
if (!lado || !r.roster?.length) return;
const orden = { POR: 0, DEF: 1, MED: 2, DEL: 3 };
const ids = (titular) => r.roster.filter((x) => !!x.starter === titular).map((x) => conocer({ jersey: x.jersey, ...x.athlete }, r.team.id));
const titulares = ids(true).sort((a, b) => orden[JUG[a].posicion] - orden[JUG[b].posicion]);
const n = (pos) => titulares.filter((i) => JUG[i].posicion === pos).length;
al[lado] = { titulares, suplentes: ids(false), completa: titulares.length === 11, formacion: `${n("DEF")}-${n("MED")}-${n("DEL")}` };
});
if (al.local?.titulares.length && al.visita?.titulares.length) p.alineaciones = al;
const juez = s.gameInfo?.officials?.find((o) => o.position?.name === "Referee")?.displayName;
if (juez) p.arbitro = juez;
const evs = eventosResumen(p, s.keyEvents);
if (evs.length && golesDe(evs) >= golesDe(p.eventos)) p.eventos = evs;
const equipos = s.boxscore?.teams || [];
const val = (id, n) => entero(equipos.find((t) => t.team.id === id)?.statistics?.find((q) => q.name === n)?.displayValue);
const filas = STATS.map(([n, k]) => ({ k, l: val(p.local, n), v: val(p.visita, n) })).filter((x) => x.l != null && x.v != null);
p.stats = filas.some((x) => x.l + x.v > 0) ? filas : null;
}

async function seguirPartidos() {
clearTimeout(VIVO.espera);
const lista = porSeguir();
if (!lista.length || VIVO.ocupado) return programarVivo();
if (document.visibilityState !== "visible") return;
VIVO.ocupado = true;
const antes = lista.map(firma).join();
try {
const dias = [...new Set(lista.map((p) => p.fecha.replace(/-/g, "")))];
const tandas = await Promise.all(dias.map((d) => pedirESPN(`scoreboard?dates=${d}`)));
tandas.flatMap((t) => t.events || []).forEach((e) => { const p = lista.find((x) => x.id === e.id); if (p) aplicarMarcador(p, e); });
const abierto = lista.find((p) => rutaActual() === "/partido/" + p.id);
if (abierto) aplicarResumen(abierto, await pedirESPN(`summary?event=${abierto.id}&lang=es&region=cr`));
VIVO.fallo = false;
VIVO.ultima = Date.now();
} catch { VIVO.fallo = true; }
VIVO.ocupado = false;
if (lista.map(firma).join() !== antes && /^\/($|(partidos|partido|equipo|simulador|tabla)\b)/.test(rutaActual())) repintar();
pintarVivo();
programarVivo();
}
function programarVivo() {
clearTimeout(VIVO.espera);
if (porSeguir().length) VIVO.espera = setTimeout(seguirPartidos, enJuego().length ? CADA * 1000 : MIN);
else VIVO.espera = setTimeout(seguirPartidos, 5 * MIN);
}

const listaGoles = (p, lado) => p.eventos.filter((e) => e.tipo === "gol" && e.equipo === lado)
.map((e) => `<li>${enlaceJ(e.jugador, apellido(JUG[e.jugador]))} ${esc(e.min)}${e.penal ? " (p)" : ""}${e.autogol ? " (AG)" : ""}</li>`).join("");
const relojHTML = (p) => `<span class="en-vivo"><i></i><span data-reloj="${p.id}">${esc(p.reloj || "En vivo")}</span></span>`;

const GRUPOS = [
["Posesión", [["pos", "Posesión", "%"]]],
["Ataque", [["tiros", "Tiros"], ["arco", "Tiros al arco"], ["fuera", "Tiros desviados"], ["bloq", "Tiros bloqueados"], ["esq", "Tiros de esquina"], ["ata", "Ataques"], ["tl", "Tiros libres"], ["fj", "Fueras de juego"], ["ataj", "Paradas"]]],
["Disciplina", [["fal", "Faltas"], ["am", "Tarjetas amarillas"], ["ro", "Tarjetas rojas"]]],
];
function statsFinal(p) {
const e = fin(p) && typeof ESTADISTICAS !== "undefined" && ESTADISTICAS[p.id];
if (!e || !e.l) return null;
const detalle = p.eventos.some((x) => x.tipo === "amarilla" || x.tipo === "roja");
const lado = (s, equipo) => {
const r = { ...s }, n = (tipo) => p.eventos.filter((x) => x.tipo === tipo && x.equipo === equipo).length;
if (s.arco != null && s.fuera != null && s.bloq != null) r.tiros = s.arco + s.fuera + s.bloq;
if (detalle) { r.am = n("amarilla"); r.ro = n("roja"); }
return r;
};
const l = lado(e.l, "local"), v = lado(e.v, "visita");
return GRUPOS.flatMap(([, g]) => g.map(([k]) => ({ k, l: l[k], v: v[k] }))).filter((x) => x.l != null && x.v != null);
}
const filasStats = (p) => statsFinal(p) || p.stats;
const ROTULO = Object.fromEntries(GRUPOS.flatMap(([, g]) => g.map(([k, t, u]) => [k, [t, u || ""]])));
function filaStat(p, x) {
const [titulo, u] = ROTULO[x.k], t = x.l + x.v, parte = (n) => (t ? (n / t) * 100 : 0).toFixed(1);
return `<li><span class="oculto"><span>${titulo}</span>: ${esc(EQ[p.local].corto)} ${x.l}${u}, ${esc(EQ[p.visita].corto)} ${x.v}${u}</span>
<span class="cmp-n ${x.l > x.v ? "lidera" : ""}" aria-hidden="true">${x.l}${u}</span><span class="cmp-t" aria-hidden="true">${titulo}</span><span class="cmp-n ${x.v > x.l ? "lidera" : ""}" aria-hidden="true">${x.v}${u}</span>
<span class="cmp-b" aria-hidden="true"><i><b style="width:${parte(x.l)}%"></b></i><i><b style="width:${parte(x.v)}%"></b></i></span></li>`;
}
function statsHTML(p) {
const propias = statsFinal(p), filas = propias || p.stats;
if (!filas) {
const s = fin(p) && typeof SOFASCORE !== "undefined" && SOFASCORE[p.id];
const texto = fin(p) ? "Este partido no tiene estadísticas aquí por ahora." : p.estado === "en_vivo" ? "La fuente no da estadísticas durante este partido. Se agregan unas horas después de que termine." : "Las estadísticas se agregan unas horas después del partido.";
return `<section class="bloque"><h2 class="seccion">Estadísticas</h2><p class="nota">${texto}</p>${s ? `<p><a class="boton claro" href="https://www.sofascore.com/football/match/${s[1]}#id:${s[0]},tab:statistics" target="_blank" rel="noopener">Ver estadísticas en Sofascore</a></p>` : ""}</section>`;
}
const hay = (k) => filas.some((x) => x.k === k);
const grupos = GRUPOS.map(([titulo, g]) => [titulo, g.map(([k]) => filas.find((x) => x.k === k)).filter(Boolean)]).filter(([, g]) => g.length);
return rivalesHTML(p) + grupos.map(([titulo, g]) => `<section class="bloque"><h2 class="seccion">${titulo}</h2><ul class="cmp">${g.map((x) => filaStat(p, x)).join("")}</ul></section>`).join("")
+ (propias ? `<p class="nota">${hay("tiros") ? "" : "La fuente no dio el total de tiros de este partido. "}${hay("fal") ? "" : "La fuente no publica las faltas. "}Datos de Highlightly. Pueden variar un poco respecto a otras páginas.</p>` : `<p class="nota">Datos de ESPN.</p>`);
}

const FUTV = "https://www.youtube.com/@FUTVCR";
function resumenHTML(p) {
if (!fin(p)) return "";
const v = NOT.datos?.resumenes?.[p.id];
if (v) return `<a class="boton claro" href="https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}" target="_blank" rel="noopener">Ver el resumen en video</a>${v.penales ? `<a href="https://www.youtube.com/watch?v=${encodeURIComponent(v.penales)}" target="_blank" rel="noopener">Ver los penales</a>` : ""}`;
if (Date.now() - inicioDe(p) < 24 * 60 * MIN) return `<span>El resumen en video aparecerá aquí cuando FUTV lo publique.</span>`;
const q = encodeURIComponent(`Resumen ${EQ[p.local].corto} ${EQ[p.visita].corto}`);
return `<a class="boton claro" href="${FUTV}/search?query=${q}" target="_blank" rel="noopener">Buscar el resumen en el canal de FUTV</a>`;
}

function pintarVivo() {
pintarCuentas();
PARTIDOS.forEach((p) => p.reloj && document.querySelectorAll(`[data-reloj="${p.id}"]`).forEach((h) => { if (h.textContent !== T(p.reloj)) h.textContent = p.reloj; }));
document.querySelectorAll("[data-resumen]").forEach((h) => { h.innerHTML = resumenHTML(PARTIDOS.find((p) => p.id === h.dataset.resumen)); });
const hora = VIVO.ultima && new Date(VIVO.ultima).toLocaleTimeString(region(), { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
const cuando = (hora ? `<span>Última actualización: ${hora}.</span> ` : "") + `<span>${VIVO.fallo ? "Sin conexión con la fuente. Se vuelve a intentar sola." : `Se actualiza sola cada ${CADA} segundos.`}</span>`;
document.querySelectorAll("[data-ultima]").forEach((h) => { if (h.clave !== cuando + IDIOMA) { h.clave = cuando + IDIOMA; h.innerHTML = cuando; } });
const h = rutaActual();
const ps = enJuego().filter((p) => h !== "/partido/" + p.id);
let barra = document.getElementById("barra-vivo");
if (!ps.length) return barra?.remove();
if (!barra) {
barra = document.createElement("div");
barra.id = "barra-vivo";
document.querySelector(".cabecera").append(barra);
}
const html = `<div class="contenedor">${ps.map((p) => `<a href="${BASE}partido/${p.id}/">${relojHTML(p)} ${esc(EQ[p.local].corto)} <b>${p.golesLocal}-${p.golesVisita}</b> ${esc(EQ[p.visita].corto)}</a>`).join("")}</div>`;
if (barra.dibujo !== html + IDIOMA) { barra.innerHTML = html; barra.dibujo = html + IDIOMA; }
}

function avisarGol(p, antes) {
const dl = p.golesLocal - antes.l, dv = p.golesVisita - antes.v;
if (!dl && !dv) return;
const anulado = dl < 0 || dv < 0, lado = dl > 0 ? "local" : "visita";
const e = p.eventos.filter((x) => x.tipo === "gol" && x.equipo === lado).pop();
const autor = !anulado && golesDe(p.eventos) === p.golesLocal + p.golesVisita && e?.jugador ? `${e.autogol ? T("Autogol de") + " " : ""}${nombreJ(e.jugador)}, ${e.min}. ` : "";
let caja = document.getElementById("aviso-gol");
if (!caja) {
caja = document.createElement("div");
caja.id = "aviso-gol";
caja.setAttribute("role", "status");
document.body.append(caja);
}
caja.innerHTML = `<a href="${BASE}partido/${p.id}/"><strong>${anulado ? "Marcador corregido" : `¡Gol de ${esc(EQ[p[lado]].corto)}!`}</strong><span>${esc(autor)}${esc(EQ[p.local].corto)} ${p.golesLocal}-${p.golesVisita} ${esc(EQ[p.visita].corto)}</span></a>`;
clearTimeout(caja.espera);
caja.espera = setTimeout(() => caja.remove(), 12000);
}

document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && seguirPartidos());
window.addEventListener("cambio-pagina", () => porSeguir().length && rutaActual().startsWith("/partido/") && seguirPartidos());
const CORTES = ["suspendido", "aplazado", "cancelado"];
const ETIQUETA = { suspendido: "Suspendido", aplazado: "Aplazado", cancelado: "Cancelado", retrasado: "Retrasado", duda: "En duda", hora: "Hora por confirmar", espera: "Sin confirmar" };
const ETIQUETA_CORTA = { suspendido: "Susp.", aplazado: "Aplaz.", cancelado: "Canc." };
const porFecha = (a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora);
const proximosPartidos = () => PARTIDOS.filter((p) => !conMarcador(p)).sort(porFecha);

function avisoDe(p) {
if (conMarcador(p)) return null;
const a = NOT.datos?.avisos?.[p.id];
const prensa = a?.estado && a.fecha === `${p.fecha} ${p.hora}` ? a : null; // si ESPN ya cambió la fecha, el aviso caducó
const notas = (prensa?.notas || []).map((u) => NOT.datos.noticias.find((n) => n.u === u)).filter(Boolean);
const ultima = NOT.datos?.noticias.filter((n) => n.e.includes(p.local) && n.e.includes(p.visita) && Math.abs(new Date(n.d) - inicioDe(p)) < 4 * 864e5).sort((x, y) => y.d.localeCompare(x.d))[0];
if (ultima && (p.estado === "suspendido" || notas.length) && !notas.includes(ultima)) { notas.unshift(ultima); notas.length = Math.min(notas.length, 2); }
if (p.estado === "suspendido") return { tipo: p.motivo || "suspendido", texto: "Así lo indica ESPN, que todavía no publica una fecha nueva.", notas };
if (prensa && CORTES.includes(prensa.estado)) return { tipo: prensa.estado, texto: `Lo informan ${prensa.medios} medios. ESPN todavía no publica una fecha nueva.`, notas };
const pasaron = Date.now() - inicioDe(p);
if (p.motivo === "retrasado") return { tipo: "retrasado", texto: "ESPN indica que el inicio se retrasó.", notas };
if (pasaron > 180 * MIN) return { tipo: "espera", texto: "Ya pasó la hora prevista y la fuente no confirma si se jugó.", notas };
if (pasaron > 10 * MIN) return { tipo: "retrasado", texto: "Ya pasó la hora prevista y la fuente aún no marca el inicio.", notas };
if (prensa) return { tipo: "duda", texto: prensa.serie ? "El partido de ida está en el aire, así que esta fecha también podría cambiar." : "Hay noticias que podrían cambiar la fecha de este partido.", notas };
return p.sinHora ? { tipo: "hora", texto: "La fuente todavía no confirma la hora.", notas } : null;
}

function canalesDe(p, aviso) {
if (fin(p) || CORTES.includes(aviso?.tipo)) return null;
const C = typeof CANALES === "undefined" ? {} : CANALES;
const sirve = (c) => c && c.fecha === p.fecha && (c.dudoso || (Array.isArray(c.canales) && c.canales.length));
const c = [C.partidos?.[p.id], NOT.datos?.canales?.[p.id]].find(sirve);
if (c) return c.dudoso ? null : c;
const suyo = Object.keys(C.habitual || {}).find((k) => C.habitual[k].includes(EQ[p.local].corto));
return suyo ? { canales: [suyo], habitual: true } : null;
}
function canalHTML(c, modo) {
if (!c) return "";
const nombres = c.canales.map((x) => `<b translate="no">${esc(x)}</b>`).join(", ") + (c.habitual ? ` <small>por confirmar</small>` : "");
if (modo === "corto") return `<span class="oculto">Dónde ver:</span> ${nombres}`;
return `<span>Dónde ver:</span> ${nombres}${modo === "fuente" && /^https?:\/\//.test(c.fuente || "") ? ` <a href="${esc(c.fuente)}" target="_blank" rel="noopener">Fuente</a>` : ""}`;
}

const dosCifras = (n) => String(n).padStart(2, "0");
function restante(p) {
const s = Math.max(0, Math.floor((inicioDe(p) - Date.now()) / 1000));
return { s, partes: [[Math.floor(s / 86400), "día", "días"], [Math.floor(s / 3600) % 24, "hora", "horas"], [Math.floor(s / 60) % 60, "min", "min"], [s % 60, "s", "s"]] };
}
function faltaCorta(p) {
const m = Math.floor((inicioDe(p) - Date.now()) / MIN), d = Math.floor(m / 1440), h = Math.floor(m / 60) % 24;
if (m < 1 || d > 13) return "";
return d ? `${d} d ${h} h` : h ? `${h} h ${m % 60} min` : `${m} min`;
}

function cuentaHTML(p, aviso) {
const corte = aviso && CORTES.includes(aviso.tipo), r = restante(p);
const reloj = corte || p.sinHora || conMarcador(p) ? "" : !r.s ? (aviso ? "" : `<p class="cuenta-ya">Por comenzar</p>`)
: `<div class="cuenta-reloj" role="timer" aria-label="Cuenta regresiva">${r.partes.map(([n, uno, varios]) => `<span><b>${dosCifras(n)}</b><small>${n === 1 ? uno : varios}</small></span>`).join("")}</div>`;
const caja = aviso ? `<div class="aviso ${corte ? "corte" : ""}"><p><strong>${ETIQUETA[aviso.tipo]}</strong> <span>${aviso.texto}</span></p>
${aviso.notas.length ? `<ul>${aviso.notas.map((n) => `<li><a ${enlaceNota(n)}><span lang="es">${esc(n.t)}</span> <small>${esc(medioDe(n))}</small></a></li>`).join("")}</ul>` : ""}</div>` : "";
return reloj + caja;
}

function pintarCuentas() {
const vistos = {};
document.querySelectorAll("[data-cuenta], [data-hora], [data-falta], [data-canal], [data-agendar]").forEach((h) => {
const id = h.dataset.cuenta || h.dataset.hora || h.dataset.falta || h.dataset.canal || h.dataset.agendar;
if (!vistos[id]) {
const p = PARTIDOS.find((x) => x.id === id);
vistos[id] = { p, aviso: p && avisoDe(p) };
}
const { p, aviso } = vistos[id], corte = !!aviso && CORTES.includes(aviso.tipo);
if (!p) return;
h.closest("[data-partido]")?.classList.toggle("sin-fecha", corte);
if (h.dataset.canal) {
const html = canalHTML(canalesDe(p, aviso), h.dataset.modo);
if (h.clave !== html) { h.clave = html; h.innerHTML = html; }
return;
}
if (h.dataset.agendar) {
const html = agendarHTML(p, aviso), clave = html + IDIOMA;
if (h.clave !== clave) { h.clave = clave; h.innerHTML = html; }
return;
}
if (h.dataset.cuenta) {
const r = restante(p), clave = JSON.stringify([aviso?.tipo, aviso?.texto, aviso?.notas.map((n) => n.u).join(), !r.s, p.estado, IDIOMA]);
if (h.clave !== clave) { h.clave = clave; h.innerHTML = cuentaHTML(p, aviso); return; }
const cifras = h.querySelectorAll(".cuenta-reloj b"), nombres = h.querySelectorAll(".cuenta-reloj small");
if (cifras.length) r.partes.forEach(([n, uno, varios], i) => {
if (cifras[i].textContent !== dosCifras(n)) cifras[i].textContent = dosCifras(n);
const t = n === 1 ? uno : varios;
if (nombres[i].textContent !== T(t)) nombres[i].textContent = t;
});
return;
}
const t = h.dataset.hora ? (corte ? ETIQUETA_CORTA[aviso.tipo] : p.hora) : corte ? "" : aviso ? ETIQUETA[aviso.tipo] : faltaCorta(p);
if (h.texto !== t + IDIOMA) { h.texto = t + IDIOMA; h.textContent = t; h.classList.toggle("con-aviso", !!aviso); }
});
}
setInterval(() => document.visibilityState === "visible" && pintarCuentas(), 1000);
document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && pintarCuentas());

function vueltaDe(p) {
const s = p.fase !== "regular" && series(p.fase).find((x) => x.partidos.includes(p));
return s && s.partidos.length > 1 ? (s.partidos[0] === p ? "Ida" : "Vuelta") : "";
}
const clubTarjeta = (id) => `<a href="${BASE}equipo/${id}/">${escudo(EQ[id], "l")}<strong>${esc(EQ[id].corto)}</strong></a>`;
const cabTarjeta = (p) => `<p class="proximo-cab">${[nombreRonda(claveRonda(p)), vueltaDe(p)].filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join(" · ")}</p>`;
function tarjetaVivo(p) {
const goles = (lado) => `<ul class="m-goles">${listaGoles(p, lado)}</ul>`;
return `<article class="proximo vivo" data-partido="${p.id}">
${cabTarjeta(p)}
<div class="proximo-duelo">${clubTarjeta(p.local)}<span class="proximo-res"><b data-cifra="${p.id}">${p.golesLocal}<i>:</i>${p.golesVisita}</b>${relojHTML(p)}</span>${clubTarjeta(p.visita)}</div>
<div class="proximo-goles">${goles("local")}${goles("visita")}</div>
<p class="canal" data-canal="${p.id}"></p>
<p class="nota-ultima" data-ultima></p>
<a class="proximo-ver" href="${BASE}partido/${p.id}/">Ver el partido</a>
</article>`;
}
function tarjetaProximo(p) {
return `<article class="proximo" data-partido="${p.id}">
${cabTarjeta(p)}
<div class="proximo-duelo">${clubTarjeta(p.local)}<span class="proximo-vs">vs</span>${clubTarjeta(p.visita)}</div>
<p class="proximo-fecha"><span class="cuando"><span>${fechaLarga(p.fecha)}</span>, ${p.hora}</span><span>${esc(p.estadio)}</span><span class="canal" data-canal="${p.id}"></span></p>
<div class="cuenta" data-cuenta="${p.id}"></div>
<div class="agendar-hueco" data-agendar="${p.id}"></div>
<a class="proximo-ver" href="${BASE}partido/${p.id}/">Ver la previa</a>
</article>`;
}

function cerrarMenu() {
const m = document.getElementById("menu-mas");
if (m.matches(":popover-open")) m.hidePopover();
}
window.addEventListener("cambio-pagina", cerrarMenu);
document.addEventListener("click", (ev) => {
if (ev.target.closest("#menu-mas a")) cerrarMenu();
if (ev.target.closest("#subir")) {
window.scrollTo({ top: 0, behavior: quieto.matches ? "instant" : "smooth" });
document.querySelector(".cabecera .marca").focus({ preventScroll: true });
}
});
function pintarPie() {
const [f, h] = D.actualizado.split(" ");
document.getElementById("pie-clubes").innerHTML = clubes().map((e) => `<li><a href="${BASE}equipo/${e.id}/">${esc(e.corto)}</a></li>`).join("");
document.getElementById("pie-fuente").textContent = `Datos actualizados el ${f.split("-").reverse().join("/")}, ${h}`;
}
const ANTES_SOFA = 30 * MIN; // antes de que salga la alineación, el recuadro solo muestra un error

const conSofa = (p) => {
if (typeof SOFASCORE === "undefined" || !SOFASCORE[p.id]) return false;
if (conMarcador(p)) return true;
const falta = inicioDe(p) - Date.now();
return falta < ANTES_SOFA && falta > -180 * MIN && !CORTES.includes(avisoDe(p)?.tipo);
};
const marcoSofa = (p) => `<iframe src="https://widgets.sofascore.com/${IDIOMA === "en" ? "en" : "es-ES"}/embed/lineups?id=${SOFASCORE[p.id][0]}&widgetTheme=${document.documentElement.dataset.tema === "oscuro" ? "dark" : "light"}" title="Alineaciones y notas de Sofascore" scrolling="no" loading="lazy"></iframe>`;

function sofaHTML(p) {
const [numero, direccion] = SOFASCORE[p.id], previa = !conMarcador(p);
return `<section class="bloque sofa">
<h2 class="seccion">${previa ? "Alineaciones" : "Alineaciones y notas"}</h2>
<div class="sofa-marco"><p class="nota">Cargando las alineaciones de Sofascore…</p>${marcoSofa(p)}</div>
<p class="nota">${previa ? "Si el recuadro todavía no muestra las alineaciones, es porque no se han publicado." : "Las notas las calcula Sofascore, del 3 al 10."}
<a href="https://www.sofascore.com/football/match/${esc(direccion)}#id:${numero}" target="_blank" rel="noopener">Ver el partido en Sofascore</a></p>
</section>`;
}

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

new MutationObserver(() => document.querySelectorAll("[data-sofa-partido]").forEach((s) => {
const p = PARTIDOS.find((x) => x.id === s.dataset.sofaPartido), viejo = s.querySelector("iframe");
const molde = document.createElement("template");
molde.innerHTML = marcoSofa(p);
if (viejo.src !== molde.content.firstChild.src) viejo.replaceWith(molde.content);
})).observe(document.documentElement, { attributes: true, attributeFilter: ["data-tema", "lang"] });

setInterval(() => {
const p = PARTIDOS.find((x) => rutaActual() === "/partido/" + x.id);
if (p && conSofa(p) !== !!document.querySelector("[data-sofa]")) repintar();
}, 30 * 1000);
const SIM = {}; // id del partido -> [goles del local, goles de la visita]
let rondaSim = "";
const porSimular = () => PARTIDOS.filter((p) => !fin(p) && !(p.estado === "suspendido" && p.motivo === "cancelado")).sort(porFecha);
const marcadorSim = (p) => (fin(p) ? [p.golesLocal, p.golesVisita] : SIM[p.id] || (p.estado === "en_vivo" ? [p.golesLocal, p.golesVisita] : null));
const haySimulador = () => porSimular().some((p) => ["regular", "semifinal", "final"].includes(p.fase));

function partidoSim(p) {
const m = marcadorSim(p);
const fila = (lado, i) => { const e = EQ[p[lado]], n = e.corto;
return `<div class="sim-eq">${escudo(e, "s")}<span class="sim-nom">${esc(n)}</span>
<button type="button" id="s-${p.id}-${i}-menos" data-sim="${p.id}" data-lado="${i}" data-paso="-1" aria-label="Quitar un gol a ${esc(n)}" ${m && !m[i] ? 'aria-disabled="true"' : ""}>−</button>
<output>${m ? m[i] : "–"}</output>
<button type="button" id="s-${p.id}-${i}-mas" data-sim="${p.id}" data-lado="${i}" data-paso="1" aria-label="Sumar un gol a ${esc(n)}">+</button></div>`; };
return `<li class="sim-partido"><p class="sim-cab"><span>${[vueltaDe(p), fechaCorta(p.fecha)].filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join(" · ")}</span>
${SIM[p.id] ? `<button type="button" class="enlace" id="s-${p.id}-borrar" data-sim="${p.id}" data-paso="borrar" aria-label="Borrar el marcador de ${esc(EQ[p.local].corto)} contra ${esc(EQ[p.visita].corto)}">Borrar</button>` : ""}</p>
${fila("local", 0)}${fila("visita", 1)}</li>`;
}

function globalSim(s) {
const g = { [s.a]: 0, [s.b]: 0 }, ms = s.partidos.map(marcadorSim);
s.partidos.forEach((p, i) => { if (ms[i]) { g[p.local] += ms[i][0]; g[p.visita] += ms[i][1]; } });
return { g, completo: ms.every(Boolean), alguno: ms.some(Boolean), gana: g[s.a] === g[s.b] ? null : g[s.a] > g[s.b] ? s.a : s.b };
}
function desenlace(s, fase, gran) {
const { g, completo, alguno, gana } = globalSim(s), nom = (id) => `<strong>${esc(EQ[id].corto)}</strong>`, lider = tabla()[0]?.equipo;
if (!alguno) return `<p>Pon un marcador para ver qué pasaría.</p>`;
if (!completo) return gana ? `<p>${nom(gana)} <span>llegaría con ventaja al otro partido.</span></p>` : `<p>La serie llegaría empatada al otro partido.</p>`;
if (!gana) return `<p>Empate en el global: se decidiría después de los 90 minutos, con tiempo extra o penales.</p>`;
if (fase === "semifinal") return `<p>${nom(gana)} <span>pasaría a la final.</span></p>`;
if (gran || gana === lider) return `<p>${nom(gana)} <span>sería campeón.</span></p>`;
return `<p>${nom(gana)} <span>${lider ? "jugaría la gran final contra" : "ganaría la final."}</span>${lider ? ` ${nom(lider)}.` : ""}</p>`;
}
function serieSim(s, fase, gran) {
const { g, alguno } = globalSim(s), A = EQ[s.a], B = EQ[s.b];
const jugados = s.partidos.filter(fin);
return `<section class="sim-serie"><h2 class="seccion">${fase === "semifinal" ? "Semifinal" : gran ? "Gran final" : "Final"}</h2>
<div class="sim-cols"><div>
${jugados.length ? `<ul class="serie-partidos">${jugados.map((p) => `<li><span>${vueltaDe(p)}</span><a href="${BASE}partido/${p.id}/">${esc(EQ[p.local].corto)} <b>${p.golesLocal}-${p.golesVisita}</b> ${esc(EQ[p.visita].corto)}</a></li>`).join("")}</ul>` : ""}
<ul class="sim-lista">${s.partidos.filter((p) => !fin(p)).map(partidoSim).join("")}</ul></div>
<div class="sim-res" aria-live="polite"><p class="antetitulo">Marcador global</p>
<div class="serie-duelo"><span class="sim-club">${escudo(A, "l")}<span>${esc(A.corto)}</span></span><span class="serie-global">${alguno ? `<span>${g[s.a]}<i>–</i>${g[s.b]}</span>` : `<span><i>–</i></span>`}</span><span class="sim-club">${escudo(B, "l")}<span>${esc(B.corto)}</span></span></div>
${desenlace(s, fase, gran)}</div></div></section>`;
}

function tablaSim() {
const filas = Object.fromEntries((D.tabla.length ? tablaFuente() : D.equipos.map((e, i) => ({ pos: i + 1, equipo: e.id, eq: e, pj: 0, pg: 0, pe: 0, pp: 0, gf: 0, gc: 0, pts: 0 }))).map((r) => [r.equipo, { ...r, antes: r.pos }]));
PARTIDOS.filter((p) => p.fase === "regular" && (!fin(p) || p.recien)).forEach((p) => {
const m = marcadorSim(p);
if (m) [[p.local, m[0], m[1]], [p.visita, m[1], m[0]]].forEach(([id, a, b]) => {
const r = filas[id];
r.pj++; r.gf += a; r.gc += b;
if (a > b) { r.pg++; r.pts += 3; } else if (a === b) { r.pe++; r.pts++; } else r.pp++;
});
});
return Object.values(filas).sort((x, y) => y.pts - x.pts || y.gf - y.gc - (x.gf - x.gc) || y.gf - x.gf || x.antes - y.antes).map((r, i) => ({ ...r, pos: i + 1, dg: r.gf - r.gc }));
}
function tablaSimHTML() {
return `<div class="desliza"><table class="tabla"><thead><tr><th class="n">#</th><th class="eqc">Equipo</th><th>PJ</th><th>DG</th><th class="pts">Pts</th><th><span class="oculto">Cambio</span></th></tr></thead><tbody>${tablaSim().map((r) => {
const d = r.antes - r.pos;
return `<tr class="${r.pos <= D.torneo.clasifican ? "clasifica" : ""} ${r.pos === D.torneo.clasifican ? "corte" : ""}"><td class="n">${r.pos}</td><td class="eqc"><a href="${BASE}equipo/${r.equipo}/">${escudo(r.eq, "s")}<span>${esc(r.eq.corto)}</span></a></td><td>${r.pj}</td><td>${r.dg > 0 ? "+" : ""}${r.dg}</td><td class="pts">${r.pts}</td>
<td class="sim-cambio ${d > 0 ? "sube" : d < 0 ? "baja" : ""}">${d ? `<span aria-hidden="true">${d > 0 ? "↑" : "↓"}${Math.abs(d)}</span><span class="oculto">${d > 0 ? "sube" : "baja"} ${Math.abs(d)}</span>` : ""}</td></tr>`; }).join("")}</tbody></table></div>`;
}
function bloqueTablaSim() {
const faltan = porSimular().filter((p) => p.fase === "regular");
if (!faltan.length) return `<section class="sim-tabla"><h2 class="seccion">La tabla</h2><p class="nota">${PARTIDOS.length ? "La fase regular ya terminó, así que la tabla no cambia. Aquí la podrás simular cuando empiece el próximo torneo." : "Podrás simular la tabla cuando se publique el calendario."}</p></section>`;
const js = [...new Set(faltan.map((p) => p.jornada))].sort((a, b) => a - b), puestos = faltan.filter((p) => SIM[p.id]).length;
const j = js.includes(+rondaSim) ? +rondaSim : js[0];
return `<section class="sim-tabla"><h2 class="seccion">La tabla</h2>
<div class="sim-cols"><div>
<div class="filtros"><label>Jornada<select id="f-sim">${js.map((x) => `<option ${x === j ? "selected" : ""}>${x}</option>`).join("")}</select></label></div>
<ul class="sim-lista">${faltan.filter((p) => p.jornada === j).map(partidoSim).join("")}</ul></div>
<div class="sim-res"><p aria-live="polite">${puestos === 1 ? "1 partido simulado" : `${puestos} partidos simulados`}</p>${tablaSimHTML()}
<p class="nota">Ordenada por puntos, diferencia de goles y goles a favor. El desempate oficial puede variar.</p></div></div></section>`;
}

function vistaSimulador() {
const finales = series("final");
const pend = [...finales.map((s, i) => [s, "final", i > 0]), ...series("semifinal").map((s) => [s, "semifinal", false])].filter(([s]) => s.partidos.some((p) => !fin(p)));
return `<header class="titulo-pagina banda"><p class="antetitulo">Simulador</p><h1>¿Y si…?</h1><p class="bajada">Pon los marcadores que quieras y mira qué pasaría. Es un juego: no es un pronóstico ni cambia los datos del sitio.</p></header>
${Object.keys(SIM).length ? `<p><button type="button" class="enlace" id="s-todo" data-sim="todo">Empezar de nuevo</button></p>` : ""}
${pend.map((x) => serieSim(...x)).join("")}${bloqueTablaSim()}`;
}

document.addEventListener("click", (ev) => {
const b = ev.target.closest("[data-sim]");
if (!b) return;
const id = b.dataset.sim, paso = b.dataset.paso;
if (id === "todo") Object.keys(SIM).forEach((k) => delete SIM[k]);
else if (paso === "borrar") delete SIM[id];
else {
const m = [...(marcadorSim(PARTIDOS.find((p) => p.id === id)) || [0, 0])], i = +b.dataset.lado;
m[i] = Math.min(20, Math.max(0, m[i] + +paso));
SIM[id] = m;
}
repintar();
if (paso === "borrar") document.getElementById(`s-${id}-0-mas`)?.focus();
if (id === "todo") document.querySelector("main h1").focus();
});
document.addEventListener("change", (ev) => { if (ev.target.id === "f-sim") { rondaSim = ev.target.value; repintar(); } });
const ICS = "https://futboltico.pages.dev/calendario/";
const enWebcal = (archivo) => (ICS + archivo).replace(/^https/, "webcal");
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

function agendarHTML(p, aviso) {
if (conMarcador(p) || CORTES.includes(aviso?.tipo) || Date.now() > inicioDe(p)) return "";
const c = canalesDe(p, aviso), iso = (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d+/g, ""), dia = (n) => new Date(Date.parse(p.fecha) + n * 864e5).toISOString().slice(0, 10).replace(/-/g, "");
const q = new URLSearchParams({
action: "TEMPLATE", text: `${EQ[p.local].corto} vs ${EQ[p.visita].corto}`, location: p.estadio || "",
dates: p.sinHora ? `${dia(0)}/${dia(1)}` : `${iso(inicioDe(p))}/${iso(inicioDe(p) + 120 * MIN)}`,
details: [[T(D.torneo.nombre), T(nombreRonda(claveRonda(p)))].join(", "), c && `${T("Dónde ver:")} ${c.canales.join(", ")}${c.habitual ? ` (${T("por confirmar")})` : ""}`, `${SITIO}partido/${p.id}/`].filter(Boolean).join("\n"),
});
return `<details class="agendar"><summary>Agregar al calendario</summary><span><a href="https://calendar.google.com/calendar/render?${esc(q)}" target="_blank" rel="noopener">Google</a> <a href="${RAIZ}calendario/partido-${p.id}.ics" download>Apple u otro (.ics)</a></span></details>`;
}

document.addEventListener("click", async (ev) => {
const b = ev.target.closest("[data-copiar]");
if (!b) return;
try { await navigator.clipboard.writeText(b.dataset.copiar); b.textContent = "Copiado"; }
catch { prompt(T("Copia este enlace:"), b.dataset.copiar); }
setTimeout(() => { b.textContent = "Copiar enlace"; }, 2500);
});
const FICHAS = {};
function cargarFicha(id) {
const archivo = CLUBES[id]?.archivo;
return (archivo ? fetch(`${RAIZ}clubes/${archivo}`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(archivo)))) : Promise.resolve({}))
.catch((e) => { console.error(e); return {}; }).then((d) => { FICHAS[id] = d; });
}
const datosEquipo = (m) => (hist() && FICHAS[m[1]] ? null : Promise.all([cargarHistoria(), cargarFicha(m[1])]));

const enIdioma = (o) => (o ? o[IDIOMA] || o.es : "");
const fechaClub = (f) => (f.length > 4 ? fecha(f, { day: "numeric", month: "long", year: "numeric" }) : f);
const lugarClub = (c) => [...new Set([c.ciudad, c.provincia])].filter(Boolean).join(", ");
const titulosLiga = (n) => (n ? plural(n, "título de liga", "títulos de liga") : "Sin títulos de liga");
const clubHist = (id) => Object.keys(ID_CLUB).find((k) => ID_CLUB[k] === id);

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
function fuentesClub(f, ...trozos) {
const claves = [...new Set(trozos.flat().filter(Boolean).flatMap((x) => x.fuentes || []))].filter((k) => f.fuentes?.[k]);
return claves.length ? `<p class="fuentes-club"><span>Fuentes:</span> ${claves.map((k) => { const x = f.fuentes[k]; return `<a href="${esc(urlSegura(x.url))}" rel="noopener" lang="es">${esc(x.medio)}: ${esc(x.titulo)}</a>`; }).join("; ")}.</p>` : "";
}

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
const veces = {};
js.forEach((j) => { if (j.dorsal) veces[j.dorsal] = (veces[j.dorsal] || 0) + 1; });
const grupos = Object.entries(POS_NOMBRE).map(([pos, titulo]) => {
const xs = js.filter((j) => j.posicion === pos);
return xs.length ? `<div><h3 class="grupo">${titulo} <span>${xs.length}</span></h3><ul class="plantel">${xs.map((j) =>
`<li><span class="d">${veces[j.dorsal] === 1 ? esc(j.dorsal) : ""}</span><span class="nom con-cara">${cara(j.id)}<span>${enlaceJ(j.id)}${j.pais && j.pais !== "Costa Rica" ? ` <small>${esc(pais(j.pais))}</small>` : ""}</span></span><span class="edad">${j.edad ? j.edad + " a" : ""}</span><span class="gl">${goles[j.id] ? goles[j.id] + " g" : ""}</span></li>`).join("")}</ul></div>` : "";
}).join("");
return grupos ? `<h2 class="seccion">Plantel <span>${js.length}</span></h2><div class="plantel-club">${grupos}</div>` : "";
}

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

function quitarSinNoticias() {
if (!document.querySelector(".sec-club > [data-noticias]:empty")) return;
document.getElementById("noticias").remove();
document.querySelector('.saltos a[href="#noticias"]').remove();
}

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
indicar(pista, activa);
}
let esperaSalto = 0;
const pedirSalto = () => { esperaSalto ||= requestAnimationFrame(() => { esperaSalto = 0; marcarSalto(); }); };
addEventListener("scroll", pedirSalto, { passive: true });
new MutationObserver(pedirSalto).observe(document.getElementById("app"), { childList: true });
const navEquipos = (a) => subnav("equipos", [["", "Galería"], ["mapa", "Mapa"], ["comparar", "Comparar"]], a);

const VALLE = [-84.36, -83.87, 9.83, 10.10];
function vistaMapa() {
const conLugar = D.equipos.filter((e) => CLUBES[e.id]?.coord), dentro = ([lat, lon]) => lon > VALLE[0] && lon < VALLE[1] && lat > VALLE[2] && lat < VALLE[3];
const ubicar = ([o, e, s, n], [lat, lon]) => `left:${((lon - o) / (e - o) * 100).toFixed(1)}%;top:${((n - lat) / (n - s) * 100).toFixed(1)}%`;
const punto = (lim, es) => {
const c = CLUBES[es[0].id];
return `<li class="${/Alajuela|Cartago|Heredia|Quesada/.test(c.ciudad) ? "sube" : ""} ${c.ciudad === "Alajuela" ? "izq" : ""}" style="${ubicar(lim, c.coord)}"><span class="mapa-escudos">${es.map((e) => `<a href="${BASE}equipo/${e.id}/" title="${esc(e.nombre)}" aria-label="${esc(e.corto)}, ${esc(c.ciudad)}">${escudo(e, "m")}</a>`).join("")}</span><small aria-hidden="true">${esc(c.ciudad.replace(/^(Ciudad|San Juan de) /, "").replace(" de El General", ""))}</small></li>`;
};
const juntar = (es) => Object.values(Object.groupBy ? Object.groupBy(es, (e) => CLUBES[e.id].coord.join()) : es.reduce((g, e) => { (g[CLUBES[e.id].coord.join()] ||= []).push(e); return g; }, {}));
const L = MAPA.limites, x = (lon) => (lon - L[0]) / (L[1] - L[0]) * MAPA.ancho, y = (lat) => (L[3] - lat) / (L[3] - L[2]) * MAPA.alto;
const valle = conLugar.filter((e) => dentro(CLUBES[e.id].coord)), resto = conLugar.filter((e) => !valle.includes(e));
return `<header class="titulo-pagina banda"><p class="antetitulo">${esc(D.torneo.nombre)}</p><h1>Dónde juega cada uno</h1><p class="bajada">Toca un escudo para abrir la página del club.</p></header>
${navEquipos("mapa")}
<div class="mapas"><figure><div class="mapa" style="aspect-ratio:${MAPA.ancho}/${MAPA.alto}">
<svg viewBox="0 0 ${MAPA.ancho} ${MAPA.alto}" aria-hidden="true"><path d="${MAPA.d}"/><rect x="${x(VALLE[0]).toFixed()}" y="${y(VALLE[3]).toFixed()}" width="${(x(VALLE[1]) - x(VALLE[0])).toFixed()}" height="${(y(VALLE[2]) - y(VALLE[3])).toFixed()}" rx="6"/></svg>
<ul>${juntar(resto).map((es) => punto(L, es)).join("")}</ul></div><figcaption>El recuadro es el Valle Central, donde juegan ${valle.length} de los ${conLugar.length}.</figcaption></figure>
<figure><div class="mapa valle" style="aspect-ratio:${((VALLE[1] - VALLE[0]) * .985 / (VALLE[3] - VALLE[2])).toFixed(2)}"><ul>${juntar(valle).map((es) => punto(VALLE, es)).join("")}</ul></div><figcaption>Valle Central, ampliado</figcaption></figure></div>
<p class="nota">Cada club está en su ciudad; el punto no es el del estadio. Contorno: <a href="https://www.naturalearthdata.com/" rel="noopener">Natural Earth</a>.</p>`;
}

function vistaComparar() {
const q = new URLSearchParams(location.search), lista = clubes();
if (!lista.length) return noEncontrado();
const a = EQ[q.get("a")] || EQ[miEquipo()] || lista[0], b = EQ[q.get("b")] && q.get("b") !== a.id ? EQ[q.get("b")] : lista.find((e) => e !== a);
const elegir = (id, e, otro, t) => `<label>${t} <select id="${id}">${D.equipos.slice().sort((x, y) => x.corto.localeCompare(y.corto, "es")).map((x) => `<option value="${x.id}" ${x === e ? "selected" : ""} ${x === otro ? "disabled" : ""}>${esc(x.corto)}</option>`).join("")}</select></label>`;
const s = Object.fromEntries(statsEquipos().map((x) => [x.equipo, x])), A = s[a.id], B = s[b.id], ca = CLUBES[a.id] || {}, cb = CLUBES[b.id] || {};
const fila = (t, x, y, mejor = 1, f = (v) => v) => (x == null || y == null || x === "" || y === "" ? "" : `<tr><td class="${mejor && (x - y) * mejor > 0 ? "gana" : ""}">${f(x)}</td><th scope="row">${t}</th><td class="${mejor && (y - x) * mejor > 0 ? "gana" : ""}">${f(y)}</td></tr>`);
const grupo = (t, filas) => (filas.trim() ? `<tbody><tr class="cmp-grupo"><th colspan="3" scope="colgroup">${t}</th></tr>${filas}</tbody>` : "");
const pts = (v) => `${v} pts`;
const d = hist() ? partidosHist().filter((x) => (x.local === a.id && x.visita === b.id) || (x.local === b.id && x.visita === a.id)) : [], c = d.length ? cuentaDuelo(d, a.id) : null;
return `<header class="titulo-pagina banda"><p class="antetitulo">${esc(D.torneo.nombre)}</p><h1>Frente a frente</h1><p class="bajada">Elige dos equipos y míralos lado a lado.</p></header>
${navEquipos("comparar")}
<div class="filtros">${elegir("cmp-a", a, b, "Primer equipo")}${elegir("cmp-b", b, a, "Segundo equipo")}</div>
<div class="desliza"><table class="tabla comparar"><thead><tr>${[a, b].map((e) => `<th scope="col"><a href="${BASE}equipo/${e.id}/">${escudo(e, "l")}<span>${esc(e.corto)}</span></a></th>`).join(`<td></td>`)}</tr></thead>
${A && B ? grupo("Esta temporada", fila("Posición", A.pos, B.pos, -1, (v) => v + ".º") + fila("Puntos", A.pts, B.pts) + fila("Ganados", A.pg, B.pg) + fila("Goles a favor", A.gf, B.gf) + fila("Goles en contra", A.gc, B.gc, -1)
+ fila("Vallas invictas", A.cero, B.cero) + fila("En casa", A.ptsL, B.ptsL, 1, pts) + fila("De visita", A.ptsV, B.ptsV, 1, pts) + fila("Racha", forma(a.id), forma(b.id), 0, formaHTML)) : ""}
${c ? grupo("Cara a cara desde 2010", fila("Victorias", c.ga, c.gb) + `<tr><td colspan="3" class="cmp-nota">${plural(c.e, "empate", "empates")} en ${plural(d.length, "partido", "partidos")}. <a href="${rutaDuelo(a.id, b.id)}">Ver todos</a></td></tr>`) : hist() ? "" : `<tbody><tr><td colspan="3" id="carga-hist">Abriendo el archivo…</td></tr></tbody>`}
${grupo("Historia", fila("Títulos de liga", ca.titulos, cb.titulos) + fila("Otros trofeos", ca.trofeos - ca.titulos, cb.trofeos - cb.titulos) + fila("Fundación", ca.anio, cb.anio, 0) + fila("Estadio", esc(ca.estadio), esc(cb.estadio), 0))}
</table></div>`;
}
document.addEventListener("change", (ev) => {
if (!/^cmp-[ab]$/.test(ev.target.id)) return;
const v = (k) => document.getElementById(`cmp-${k}`).value;
history.replaceState(history.state, "", `${BASE}equipos/comparar/?a=${v("a")}&b=${v("b")}`);
repintar();
});
const miEquipo = () => { const id = guardado.leer("mi-equipo"); return id && EQ[id] ? id : null; };
const esMio = (id) => id === miEquipo();
const ESTRELLA = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z"/></svg>`;
const botonMio = (id) => `<button type="button" class="boton-mio" id="mio-${id}" data-mio="${id}" aria-pressed="${esMio(id)}">${ESTRELLA}<span>${esMio(id) ? "Es mi equipo" : "Hacerlo mi equipo"}</span></button>`;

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
const BUS = { lista: null, notas: null, salen: [], i: -1, antes: null };
const TIPOS_BUS = [["equipo", "Equipos", 4], ["jugador", "Jugadores", 6], ["partido", "Partidos", 5], ["nota", "Noticias", 5], ["pagina", "Secciones", 4]];

function armarBusqueda() {
const de = (tipo, t, s, u, mas = "") => ({ tipo, t, s, u, n: llano(`${t} ${s} ${mas}`) });
BUS.lista = [
...D.equipos.map((e) => { const c = CLUBES[e.id] || {}; return { ...de("equipo", e.corto, lugarClub(c), `${BASE}equipo/${e.id}/`, `${e.nombre} ${c.apodo?.es || ""} ${c.apodo?.en || ""} ${c.estadio || ""}`), e }; }),
...Object.entries(JUG).map(([id, j]) => ({ ...de("jugador", j.nombre, EQ[j.equipo]?.corto || "", `${BASE}jugador/${id}/`), id })),
...PARTIDOS.slice().sort(porFecha).reverse().map((p) => de("partido", `${EQ[p.local].corto} ${fin(p) ? `${p.golesLocal}-${p.golesVisita}` : "vs"} ${EQ[p.visita].corto}`, `${T(nombreRonda(claveRonda(p)))} · ${fechaCorta(p.fecha)}`, `${BASE}partido/${p.id}/`, p.estadio)),
...Object.entries(IDIOMA === "en" ? PAGINAS_EN : PAGINAS).filter(([k]) => k).map(([k, [t]]) => de("pagina", t, "", `${BASE}${k}/`)),
];
}
const notasBus = () => (BUS.notas = NOT.datos ? NOT.datos.noticias.map((n) => ({ tipo: "nota", t: n.t, s: `${medioDe(n)} · ${T(hace(n.d))}`, u: urlSegura(n.u), n: llano(n.t), fuera: true })) : []);

function resultadosBus(q) {
const ws = llano(q).split(/\s+/).filter(Boolean);
if (!ws.length) return [];
const todo = [...BUS.lista, ...BUS.notas], puntos = (x) => (x.n.startsWith(ws[0]) ? 0 : x.n.includes(" " + ws[0]) ? 1 : 2);
const van = todo.filter((x) => ws.every((w) => x.n.includes(w)));
return TIPOS_BUS.flatMap(([tipo, , n]) => van.filter((x) => x.tipo === tipo).map((x, i) => [puntos(x), i, x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, n).map((x) => x[2]));
}
function pintarBus() {
const caja = document.getElementById("buscador"), q = caja.querySelector("input").value.trim(), lista = caja.querySelector("[role=listbox]");
BUS.salen = resultadosBus(q);
BUS.i = BUS.salen.length ? 0 : -1;
let n = 0;
lista.innerHTML = TIPOS_BUS.map(([tipo, titulo]) => {
const xs = BUS.salen.filter((x) => x.tipo === tipo);
return xs.length ? `<div role="group" aria-label="${titulo}"><p aria-hidden="true">${titulo}</p>${xs.map((x) => { const i = n++; return `<a role="option" id="bus-${i}" tabindex="-1" href="${esc(x.u)}" ${x.fuera ? 'target="_blank" rel="noopener"' : ""} aria-selected="${i === BUS.i}">${x.e ? escudo(x.e, "s") : x.id ? cara(x.id) : ""}<span><b ${x.fuera ? 'lang="es"' : ""}>${esc(x.t)}</b>${x.s ? `<small>${esc(x.s)}</small>` : ""}</span></a>`; }).join("")}</div>` : "";
}).join("");
caja.querySelector("[role=status]").textContent = !q ? "Escribe el nombre de un equipo, un jugador o un partido." : BUS.salen.length ? "" : "No encontramos nada con ese nombre.";
marcarBus();
}
function marcarBus() {
const caja = document.getElementById("buscador");
caja.querySelectorAll("[role=option]").forEach((a, i) => { a.setAttribute("aria-selected", i === BUS.i); if (i === BUS.i) a.scrollIntoView({ block: "nearest" }); });
const campo = caja.querySelector("input");
campo.setAttribute("aria-expanded", BUS.salen.length > 0);
BUS.i < 0 ? campo.removeAttribute("aria-activedescendant") : campo.setAttribute("aria-activedescendant", `bus-${BUS.i}`);
}
function abrirBus() {
let caja = document.getElementById("buscador");
if (!caja) {
document.body.insertAdjacentHTML("beforeend", `<dialog id="buscador" aria-label="Buscar en el sitio"><form method="dialog">
<input type="search" role="combobox" aria-expanded="false" aria-controls="bus-lista" aria-autocomplete="list" aria-label="Buscar" placeholder="Equipo, jugador, partido…" autocomplete="off" spellcheck="false" enterkeyhint="go">
<button type="button" class="enlace" data-cerrar-bus>Cerrar</button></form>
<p role="status"></p><div role="listbox" id="bus-lista" aria-label="Resultados"></div></dialog>`);
caja = document.getElementById("buscador");
caja.addEventListener("input", pintarBus);
caja.addEventListener("click", (ev) => { if (ev.target === caja || ev.target.closest("[data-cerrar-bus], a")) caja.close(); });
caja.addEventListener("keydown", (ev) => {
const paso = { ArrowDown: 1, ArrowUp: -1 }[ev.key];
if (paso && BUS.salen.length) { ev.preventDefault(); BUS.i = (BUS.i + paso + BUS.salen.length) % BUS.salen.length; marcarBus(); }
if (ev.key === "Enter" && ev.target.matches("input")) { ev.preventDefault(); document.getElementById(`bus-${BUS.i}`)?.click(); }
});
}
if (!BUS.lista) armarBusqueda();
notasBus();
caja.querySelector("input").value = "";
pintarBus();
caja.showModal();
}
document.addEventListener("click", (ev) => { if (ev.target.closest("[data-buscar]")) abrirBus(); });
document.addEventListener("keydown", (ev) => {
const escribe = ev.target.closest?.("input, select, textarea, [contenteditable]");
if ((ev.key === "/" && !escribe && !ev.ctrlKey && !ev.metaKey && !ev.altKey) || (ev.key.toLowerCase() === "k" && (ev.ctrlKey || ev.metaKey))) { ev.preventDefault(); if (!document.getElementById("buscador")?.open) abrirBus(); }
});
const AVISOS = { url: "", clave: "" };

if ("serviceWorker" in navigator && isSecureContext) addEventListener("load", () => navigator.serviceWorker.register(RAIZ + "sw.js").catch(() => { /* sin él, el sitio funciona igual con conexión */ }));

function marcarRed() {
document.getElementById("sin-red")?.remove();
if (navigator.onLine) return;
const [f, h] = D.actualizado.split(" ");
document.querySelector(".cabecera").insertAdjacentHTML("beforeend", `<p id="sin-red" role="status"><span>Sin conexión.</span> <span>Estos datos son del</span> ${fechaCorta(f)}, ${h}</p>`);
}
addEventListener("offline", marcarRed);
addEventListener("online", marcarRed);

let instalador = null;
addEventListener("beforeinstallprompt", (ev) => {
ev.preventDefault();
instalador = ev;
document.querySelectorAll("[data-instalar]").forEach((b) => { b.hidden = false; });
});
document.addEventListener("click", async (ev) => {
if (!ev.target.closest("[data-instalar]") || !instalador) return;
instalador.prompt();
await instalador.userChoice;
instalador = null;
document.querySelectorAll("[data-instalar]").forEach((b) => { b.hidden = true; });
});

const puedeAvisar = () => !!AVISOS.url && "PushManager" in window && "Notification" in window && "serviceWorker" in navigator;
const deBase64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const suscripcion = async () => (await navigator.serviceWorker.ready).pushManager.getSubscription();
const mandarAvisos = (ruta, datos) => fetch(AVISOS.url + ruta, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(datos) }).then((r) => { if (!r.ok) throw new Error(r.status); });

async function pintarAvisos(nota = "") {
const hueco = document.querySelector("[data-avisos]");
if (!hueco || !puedeAvisar()) return;
const s = await suscripcion();
hueco.innerHTML = Notification.permission === "denied" ? `<p class="nota">Los avisos están bloqueados en los ajustes de tu navegador.</p>`
: `<button type="button" class="ver-mas" id="b-avisos" data-avisar="${s ? "no" : "si"}">${s ? "Dejar de avisarme" : "Avisarme de los goles y partidos"}</button>${nota ? `<p class="nota" role="status">${nota}</p>` : ""}`;
}
document.addEventListener("click", async (ev) => {
const b = ev.target.closest("[data-avisar]");
if (!b) return;
b.disabled = true;
let nota = "";
try {
const antes = await suscripcion();
if (b.dataset.avisar === "no") {
if (antes) { await mandarAvisos("/borrar", { endpoint: antes.endpoint }); await antes.unsubscribe(); }
nota = "Listo, ya no te llegarán avisos.";
} else if (await Notification.requestPermission() === "granted") {
const s = antes || await (await navigator.serviceWorker.ready).pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: deBase64(AVISOS.clave) });
await apuntarAvisos();
await mandarAvisos("/suscribir", { suscripcion: s.toJSON(), club: miEquipo(), idioma: IDIOMA });
nota = "Listo. Te avisaremos del inicio, los goles, el final y los cambios de fecha.";
}
} catch { nota = "No se pudo. Inténtalo de nuevo en un rato."; }
pintarAvisos(nota);
});
const apuntarAvisos = async () => (await caches.open("ajustes")).put("/ajustes-avisos", Response.json({ url: AVISOS.url, club: miEquipo(), idioma: IDIOMA }));
addEventListener("cambio-equipo", async () => {
if (!puedeAvisar()) return;
const s = await suscripcion().catch(() => null);
if (!s) return;
if (miEquipo()) apuntarAvisos().then(() => mandarAvisos("/suscribir", { suscripcion: s.toJSON(), club: miEquipo(), idioma: IDIOMA })).catch(() => {});
else mandarAvisos("/borrar", { endpoint: s.endpoint }).then(() => s.unsubscribe()).catch(() => {});
});
const MOV = { n: history.state?.n || 0, ruta: "", turno: 0, fin: null };
const seMueve = () => document.visibilityState === "visible" && !quieto.matches;
const FICHA = /^\/(equipo|jugador|partido)\/\w+$/;

const enPantalla = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
const juntar = (local, marcador, visita) => ({ "pieza-1": local, "pieza-2": visita, "pieza-3": marcador });
function piezasFicha(ruta) {
const uno = (q) => $app.querySelector(q);
if (ruta.startsWith("/equipo/")) return { "pieza-1": uno(".cab-equipo > .escudo") };
if (ruta.startsWith("/jugador/")) return { "pieza-1": uno(".cab-jugador > .retrato, .cab-jugador > .cara") };
const es = $app.querySelectorAll(".marcador-fila .escudo");
return juntar(es[0], uno(".marcador-fila .m-res > span"), es[1]);
}
function piezasEnlace(a, ruta) {
if (!a) return {};
if (ruta.startsWith("/jugador/")) return { "pieza-1": (a.querySelector(".cara") || a.closest("li, td, .lider-goleo")?.querySelector(".cara")) };
if (ruta.startsWith("/equipo/")) return { "pieza-1": a.querySelector(".escudo") };
const caja = a.closest(".proximo") || a, es = caja.querySelectorAll(".escudo");
return es.length === 2 ? juntar(es[0], caja.querySelector(".res, .proximo-res b, .proximo-vs"), es[1]) : {};
}
const enlaceA = (ruta) => [...$app.querySelectorAll("a[href]")].filter((a) => a.pathname === BASE + ruta.slice(1) + "/" && enPantalla(a))
.find((a) => Object.values(piezasEnlace(a, ruta)).some(Boolean));
function nombrar(piezas) {
document.querySelectorAll("[data-viaja]").forEach((el) => { el.style.viewTransitionName = ""; delete el.dataset.viaja; });
Object.entries(piezas).forEach(([nombre, el]) => { if (el && enPantalla(el)) { el.style.viewTransitionName = nombre; el.dataset.viaja = ""; } });
}
function prestarImagen(destino, origen) {
if (destino?.tagName !== "IMG" || origen?.tagName !== "IMG" || destino.complete) return;
destino.style.background = `center / contain no-repeat url("${origen.currentSrc || origen.src}")`;
destino.loading = "eager";
destino.addEventListener("load", () => { destino.style.background = ""; }, { once: true });
}

function cambiarPagina(pintar, ruta, sentido, enlace) {
const antes = MOV.ruta, turno = ++MOV.turno, raiz = document.documentElement;
MOV.ruta = ruta;
if (!document.startViewTransition || !seMueve() || !sentido) { pintar(); return; }
const regresa = FICHA.test(antes) && (sentido === "vuelve" || !FICHA.test(ruta));
const cual = regresa ? antes : ruta, hayFicha = FICHA.test(cual);
const salen = !hayFicha ? {} : regresa ? piezasFicha(antes) : piezasEnlace($app.contains(enlace) ? enlace : enlaceA(ruta), ruta);
const cabecera = document.querySelector(".cabecera"), barra = document.querySelector(".barra-movil");
const fijas = { cabecera, "barra-movil": barra };
Object.keys(salen).forEach((k) => { if (!salen[k] || !enPantalla(salen[k])) delete salen[k]; });
raiz.dataset.sentido = sentido;
nombrar({ ...salen, ...fijas });
const t = document.startViewTransition(() => {
pintar();
const llegan = !hayFicha ? {} : regresa ? piezasEnlace(enlaceA(antes), antes) : piezasFicha(ruta);
Object.keys(llegan).forEach((k) => (salen[k] ? prestarImagen(llegan[k], salen[k]) : delete llegan[k]));
nombrar({ ...llegan, ...fijas });
});
[t.ready, t.updateCallbackDone].forEach((pr) => pr.catch(() => {}));
MOV.fin = t.finished.catch(() => {}).then(() => { if (turno === MOV.turno) { nombrar({}); delete raiz.dataset.sentido; } });
}

function cambiarTema(t) {
if (!document.startViewTransition || !seMueve()) return ponerTema(t);
const raiz = document.documentElement, r = document.getElementById("tema").getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
const turno = ++MOV.turno, radio = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
nombrar({});
raiz.dataset.sentido = "tema";
const v = document.startViewTransition(() => ponerTema(t));
v.ready.then(() => raiz.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radio}px at ${x}px ${y}px)`] },
{ duration: 400, easing: getComputedStyle(raiz).getPropertyValue("--ease-ambos"), pseudoElement: "::view-transition-new(root)" })).catch(() => {});
v.updateCallbackDone.catch(() => {});
v.finished.catch(() => {}).then(() => { if (turno === MOV.turno) delete raiz.dataset.sentido; });
}

const CIFRAS = ".tabla .pts, .cifras dd, .tt-n, .lider-goleo .cifra, .marcas-eq dd:not(.quienes), .goleo-lista b, .mio-caja b";
function rodar(el) {
const texto = el.firstChild;
if (texto?.nodeType !== 3 || !/^\s*\d{1,4}\s*$/.test(texto.data)) return;
const original = texto.data, caja = document.createElement("span");
caja.innerHTML = [...original.trim()].map((d) => `<span class="rueda" style="--n:${d}">${d}</span>`).join("");
texto.replaceWith(caja);
setTimeout(() => caja.replaceWith(original), 700);
}

const ENTRAN = ".fila-partido, .clubes > li, .nota-tarjeta, .tabla tbody tr, .titulos li, .goleo-lista li, .plantel li, .top5-lista li, .serie, .proximo, .trofeo, .rivales-club li, .partidos-jug li";
const PASO = 28; // milésimas entre una y la siguiente
function mostrar(el, i) {
if (el.matches(ENTRAN)) el.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 300, delay: Math.min(i, 10) * PASO, easing: MOV.curva, fill: "backwards" });
if (el.matches(CIFRAS)) rodar(el);
}
const alEntrar = new IntersectionObserver((xs) => {
if (!seMueve()) return;
xs.filter((x) => x.isIntersecting).forEach((x, i) => { alEntrar.unobserve(x.target); mostrar(x.target, i); });
}, { rootMargin: "0px 0px -8px 0px" });
function prepararEntradas(primera) {
alEntrar.disconnect();
if (!seMueve()) return;
MOV.curva ||= getComputedStyle(document.documentElement).getPropertyValue("--ease").trim() || "ease-out";
const els = [...$app.querySelectorAll(`${ENTRAN}, ${CIFRAS}`)].slice(0, 240).map((el) => [el, el.getBoundingClientRect()]).filter(([, r]) => r.height);
let i = 0;
els.forEach(([el, r]) => {
if (r.top >= innerHeight - 8) alEntrar.observe(el);
else if (!primera && r.bottom > 0) mostrar(el, el.matches(ENTRAN) ? i++ : i);
});
}

const leerCifras = () => Object.fromEntries([...$app.querySelectorAll("[data-cifra]")].map((el) => [el.dataset.cifra, [...el.childNodes].map((n) => n.textContent)]));
function moverCifras(antes) {
if (!seMueve()) return;
$app.querySelectorAll("[data-cifra]").forEach((el) => {
const v = antes[el.dataset.cifra];
if (!v || v.length !== el.childNodes.length) return;
[...el.childNodes].forEach((n, i) => {
if (n.nodeType !== 3 || n.data === v[i]) return;
const caja = document.createElement("span");
caja.className = "gol-nuevo";
caja.dataset.antes = v[i].trim();
caja.append(Object.assign(document.createElement("span"), { textContent: n.data }));
n.replaceWith(caja);
});
});
}

function indicar(menu, activo) {
if (!menu) return;
let i = menu.querySelector(":scope > .indicador");
if (!activo) return i?.remove(), menu.classList.remove("con-indicador");
const nuevo = !i;
if (nuevo) {
i = document.createElement("i");
i.className = "indicador quieto";
i.setAttribute("aria-hidden", "true");
menu.append(i);
menu.classList.add("con-indicador");
}
i.style.transform = `translateX(${activo.offsetLeft}px) scaleX(${activo.offsetWidth / 100})`;
if (nuevo) requestAnimationFrame(() => requestAnimationFrame(() => i.classList.remove("quieto")));
}
function indicarTodo() {
indicar(document.querySelector(".nav"), document.querySelector(".nav .activo"));
indicar(document.querySelector(".saltos > div"), document.querySelector(".saltos [aria-current]"));
indicar(document.querySelector(".pestanas"), document.querySelector(".pestanas [aria-selected='true']"));
}
addEventListener("resize", indicarTodo);
document.fonts?.addEventListener("loadingdone", indicarTodo);
const D = DATOS;
const $app = document.getElementById("app");
const EQ = Object.fromEntries(D.equipos.map((e) => [e.id, e]));
const JUG = D.jugadores;
const PARTIDOS = D.partidos;
const POS_NOMBRE = { POR: "Porteros", DEF: "Defensas", MED: "Mediocampistas", DEL: "Delanteros" };
const ORDEN_POS = { POR: 0, DEF: 1, MED: 2, DEL: 3 };

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const urlSegura = (u) => { try { return ["http:", "https:"].includes(new URL(u).protocol) ? String(u) : "#"; } catch { return "#"; } };
const fecha = (f, opts) => new Date(f + "T12:00:00").toLocaleDateString(region(), opts);
const fechaCorta = (f) => fecha(f, { weekday: "short", day: "numeric", month: "short" }).replace(".", "");
const fechaLarga = (f) => fecha(f, { weekday: "long", day: "numeric", month: "long" });
const apellido = (j) => { const p = (j?.nombre || "?").split(" "); return p.length > 1 ? p.slice(1).join(" ") : p[0]; };
const nombreJ = (id) => JUG[id]?.nombre || "Jugador";
const fin = (p) => p.estado === "finalizado";
const conMarcador = (p) => fin(p) || p.estado === "en_vivo";
const jugados = () => PARTIDOS.filter(fin);
const delEquipo = (id) => PARTIDOS.filter((p) => p.local === id || p.visita === id);

function textoSobre(hex) {
const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "var(--tinta-claro)" : "#fff";
}
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const luz = (hex) => rgb(hex).map((v) => v / 255).map((v) => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
const contraste = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
const colorCSS = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const parejaCSS = (n) => ({ claro: colorCSS(`--${n}-claro`), oscuro: colorCSS(`--${n}-oscuro`) });
const FONDO = parejaCSS("papel");
const _tonos = {};
function tonoDe(color, tema) {
return (_tonos[color + tema] ||= (() => {
const fondo = FONDO[tema], meta = rgb(tema === "claro" ? "#000000" : "#ffffff");
for (let k = 0; k <= 1; k += .04) {
const c = "#" + rgb(color).map((v, i) => Math.round(v + (meta[i] - v) * k).toString(16).padStart(2, "0")).join("");
if (contraste(c, fondo) >= 3) return c;
}
return color;
})());
}
const tonoClub = (e, tema) => tonoDe(contraste(e.color, FONDO[tema]) < (tema === "claro" ? 2.2 : 1.3) && contraste(e.color2, FONDO[tema]) >= 3 ? e.color2 : e.color, tema);
const varsEquipo = (e) => `--c1:${e.color};--c2:${e.color2};--t:${textoSobre(e.color)};--cl:${tonoClub(e, "claro")};--cd:${tonoClub(e, "oscuro")}`;

const NOMBRE_FASE = { semifinal: "Semifinales", final: "Final", granfinal: "Gran final", cuartos: "Cuartos de final" };
const esGranFinal = (p) => p.fase === "final" && series("final").findIndex((s) => s.partidos.includes(p)) > 0;
const claveRonda = (p) => (p.fase === "regular" ? "j" + p.jornada : esGranFinal(p) ? "granfinal" : p.fase);
const nombreRonda = (clave) => (clave.startsWith("j") ? "Jornada " + clave.slice(1) : NOMBRE_FASE[clave] || clave);
const corto = (clave) => (clave.startsWith("j") ? clave.slice(1) : { semifinal: "Semis", final: "Final", granfinal: "Gran final", cuartos: "Cuartos" }[clave]);

function rondas() {
const mapa = new Map();
PARTIDOS.slice().sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora)).forEach((p) => {
const k = claveRonda(p);
if (!mapa.has(k)) mapa.set(k, []);
mapa.get(k).push(p);
});
const orden = (k) => (k.startsWith("j") ? +k.slice(1) : { cuartos: 100, semifinal: 101, final: 102, granfinal: 103 }[k] ?? 104);
return [...mapa.entries()].sort((a, b) => orden(a[0]) - orden(b[0])).map(([clave, partidos]) => ({ clave, nombre: nombreRonda(clave), partidos }));
}
function rondaActual() {
const r = rondas();
return r.find((x) => x.partidos.some((p) => !fin(p))) || r[r.length - 1] || null;
}
function ultimaRondaJugada() {
return rondas().filter((x) => x.partidos.some(fin)).pop() || null;
}
const sinPartidos = () => `<p class="nota">Aún no hay partidos de este torneo.</p>`;

function series(fase) {
const grupos = {};
PARTIDOS.filter((p) => p.fase === fase).sort((a, b) => a.fecha.localeCompare(b.fecha)).forEach((p) => {
const k = [p.local, p.visita].sort().join("|");
(grupos[k] ||= []).push(p);
});
const tandas = Object.values(grupos).flatMap((ps) => ps.length > 2 ? Array.from({ length: Math.ceil(ps.length / 2) }, (_, i) => ps.slice(i * 2, i * 2 + 2)) : [ps]).sort((x, y) => x[0].fecha.localeCompare(y[0].fecha));
return tandas.map((ps) => {
const [a, b] = [ps[0].local, ps[0].visita];
const g = { [a]: 0, [b]: 0 };
ps.filter(conMarcador).forEach((p) => { g[p.local] += p.golesLocal; g[p.visita] += p.golesVisita; });
const ultimo = ps[ps.length - 1];
let ganador = null, nota = "", enMesa = false;
if (ps.every(fin)) {
if (g[a] !== g[b]) ganador = g[a] > g[b] ? a : b;
else if (ultimo.penalesLocal != null) {
ganador = ultimo.penalesLocal > ultimo.penalesVisita ? ultimo.local : ultimo.visita;
nota = `${Math.max(ultimo.penalesLocal, ultimo.penalesVisita)}-${Math.min(ultimo.penalesLocal, ultimo.penalesVisita)} en penales`;
}
}
if (fase === "semifinal" && ganador) {
const pasa = [a, b].filter((id) => PARTIDOS.some((p) => p.fase === "final" && (p.local === id || p.visita === id)));
if (pasa.length === 1 && pasa[0] !== ganador) { ganador = pasa[0]; enMesa = true; }
}
return { partidos: ps, a, b, global: g, ganador, nota, enMesa };
});
}

function forma(eqId, n = 5) {
return delEquipo(eqId).filter(fin).sort((a, b) => a.fecha.localeCompare(b.fecha)).slice(-n).map((p) => resultado(p, eqId));
}
function resultado(p, eqId) {
const a = p.local === eqId ? p.golesLocal : p.golesVisita, b = p.local === eqId ? p.golesVisita : p.golesLocal;
return a > b ? "G" : a < b ? "P" : "E";
}
const sinContar = (p) => p.fase === "regular" && (p.estado === "en_vivo" || (p.recien && fin(p)));
const tablaEnVivo = () => D.tabla.length > 0 && PARTIDOS.some(sinContar);
const tablaFuente = () => D.tabla.map((r) => ({ ...r, dg: r.gf - r.gc, eq: EQ[r.equipo] }));
function tabla() {
if (!tablaEnVivo()) return tablaFuente();
const filas = Object.fromEntries(D.tabla.map((r) => [r.equipo, { ...r, antes: r.pos }]));
PARTIDOS.filter(sinContar).forEach((p) => {
const m = RESUELTOS[p.id]?.marcador || [p.golesLocal, p.golesVisita];
sumarPartido(filas[p.local], m[0], m[1]);
sumarPartido(filas[p.visita], m[1], m[0]);
});
return ordenar(Object.values(filas));
}
function sumarPartido(r, a, b) {
if (!r) return;
r.pj++; r.gf += a; r.gc += b;
if (a > b) { r.pg++; r.pts += 3; } else if (a === b) { r.pe++; r.pts++; } else r.pp++;
}
const porcentaje = (v) => (v === 0 ? "0%" : v < 1 ? "<1%" : v > 99 && v < 100 ? ">99%" : Math.round(v) + "%");
function columnaProb(tipo) {
const k = tipo === "acumulada" ? "desc" : tipo ? "" : "clas";
return k && Object.values(PROBABILIDADES.clubes).some((x) => k in x) ? k : "";
}
const notaProb = (tipo) => (columnaProb(tipo) ? `<details class="metodo"><summary>${tipo ? "Cómo se calcula el riesgo de descender" : "Cómo se calcula la probabilidad de clasificar"}</summary>
<p><span>Una computadora juega 10 000 veces los partidos que faltan y cuenta en cuántas queda cada club en esa posición.</span> <span>Los goles salen al azar, según lo que cada equipo ha anotado y recibido en la temporada y la ventaja de jugar en casa.</span> ${PROBABILIDADES.supone && tipo ? "<span>Del Clausura supone el formato: todos contra todos, en casa y fuera.</span> " : ""}<span>No cuenta lesiones ni fichajes: es una estimación, no un pronóstico.</span></p></details>` : "");
const RESUELTOS = REGLAMENTO.resueltos;
const ordenar = (filas) => filas.map((r) => ({ ...r, dg: r.gf - r.gc, eq: EQ[r.equipo], sancion: REGLAMENTO.sancionados.includes(r.equipo) }))
.sort((a, b) => b.pts - a.pts || a.sancion - b.sancion || b.dg - a.dg || b.gf - a.gf || a.eq.corto.localeCompare(b.eq.corto)).map((r, i) => ({ ...r, pos: i + 1 }));
const CUENTAS = ["pj", "pg", "pe", "pp", "gf", "gc", "pts"];
const tablaAcumulada = () => ordenar(tabla().map((r) => {
const otra = D.anterior?.find((x) => x.equipo === r.equipo);
return { equipo: r.equipo, ...Object.fromEntries(CUENTAS.map((k) => [k, r[k] + (otra?.[k] || 0)])) };
}));
function tablaDe(lado) {
const s = Object.fromEntries(D.tabla.map((r) => [r.equipo, { equipo: r.equipo, ...Object.fromEntries(CUENTAS.map((k) => [k, 0])) }]));
PARTIDOS.filter((p) => conMarcador(p) && p.fase === "regular" && s[p[lado]]).forEach((p) => {
const m = RESUELTOS[p.id]?.marcador || [p.golesLocal, p.golesVisita], [a, b] = lado === "local" ? m : [m[1], m[0]];
sumarPartido(s[p[lado]], a, b);
});
return ordenar(Object.values(s));
}
const clubes = () => (D.tabla.length ? tabla().map((r) => r.eq) : D.equipos);
function goleadores() {
const g = {};
jugados().forEach((p) => p.eventos.forEach((e) => {
if (e.tipo !== "gol" || e.autogol) return;
const eqId = p[e.equipo];
g[e.jugador] ||= { id: e.jugador, equipo: eqId, goles: 0, penales: 0 };
g[e.jugador].goles++;
if (e.penal) g[e.jugador].penales++;
}));
return Object.values(g).sort((a, b) => b.goles - a.goles || a.penales - b.penales || nombreJ(a.id).localeCompare(nombreJ(b.id)));
}
function conPuesto(lista, clave) {
let puesto = 0, prev = null;
return lista.map((x, i) => { if (x[clave] !== prev) { puesto = i + 1; prev = x[clave]; } return { ...x, puesto }; });
}

const siglaHTML = (e, tam) => `<span class="escudo ${tam}" style="${varsEquipo(e)}" aria-hidden="true">${esc(e.sigla)}</span>`;
function escudo(e, tam = "") {
if (e.sinEscudo) return siglaHTML(e, tam);
const px = { s: 60, l: 120, xl: 340, xxl: 340 }[tam] || 80;
return `<img class="escudo ${tam}" src="https://a.espncdn.com/combiner/i?img=/i/teamlogos/soccer/500/${e.id}.png&w=${px}&h=${px}" alt="" title="${esc(e.nombre)}" data-club="${e.id}" data-tam="${tam}" ${tam === "xl" ? "" : 'loading="lazy"'}>`;
}

function camiseta(j) {
const e = EQ[j?.equipo] || { color: GRIS.claro, color2: colorCSS("--filete-claro") };
return `<span class="cara camisa" aria-hidden="true"><svg viewBox="0 0 100 96"><path d="M31 6 8 18 0 42l17 7 4-8v51h58V41l4 8 17-7-8-24L69 6c-4 8-11 11-19 11S35 14 31 6z" fill="${e.color}"/><path d="M8 18 0 42l17 7 4-8V11zM92 18l8 24-17 7-4-8V11z" fill="${e.color2}" stroke="${e.color}" stroke-width="1.5"/><text x="50" y="64" text-anchor="middle" font-family="Instrument Sans, Segoe UI, sans-serif" font-weight="700" font-size="32" fill="${textoSobre(e.color)}">${esc(j?.dorsal ?? "")}</text></svg></span>`;
}
const foto = (id) => FOTOS.fotos[id];
function cara(id, tam = "") {
const f = foto(id);
const html = f ? `<span class="cara ${tam}"><img src="${esc(urlSegura(f.url))}" alt="" data-jugador="${id}" loading="lazy"></span>` : camiseta(JUG[id]);
return f || !tam ? html : html.replace("cara camisa", `cara camisa ${tam}`);
}
document.addEventListener("error", (ev) => {
const d = ev.target.dataset;
if (d?.nota != null) ev.target.parentElement.outerHTML = sinImagen(d.nota.split(" "));
else if (d?.club) ev.target.outerHTML = siglaHTML(EQ[d.club] || eqH(d.club), d.tam);
else if (d?.jugador) (ev.target.closest(".cara") || ev.target).outerHTML = camiseta(JUG[d.jugador]);
}, true);

function formaHTML(f) {
const t = { G: "Ganó", E: "Empató", P: "Perdió" };
return `<span class="forma" aria-label="Últimos resultados">${f.map((x) => `<i class="f-${x}" title="${t[x]}">${x}</i>`).join("")}</span>`;
}
function filaPartido(p, opciones = {}) {
const L = EQ[p.local], V = EQ[p.visita];
const g = fin(p) ? (p.golesLocal > p.golesVisita ? "l" : p.golesLocal < p.golesVisita ? "v" : "") : "";
const centro = fin(p)
? `<span class="res">${p.golesLocal}<b>:</b>${p.golesVisita}</span>`
: p.estado === "en_vivo" ? `<span class="res vivo" data-cifra="${p.id}">${p.golesLocal ?? 0}<b>:</b>${p.golesVisita ?? 0}</span>`
: `<span class="res prog" data-hora="${p.id}">${p.hora}</span>`;
const pen = p.estado === "en_vivo" ? relojHTML(p) : p.penalesLocal != null ? `<span class="pen">${p.penalesLocal}-${p.penalesVisita} pen.</span>` : fin(p) ? "" : `<span data-falta="${p.id}"></span>`;
return `<a class="fila-partido ${esMio(p.local) || esMio(p.visita) ? "mio" : ""}" href="${BASE}partido/${p.id}/">
<span class="fp-fecha">${opciones.ronda ? `<em>${esc(nombreRonda(claveRonda(p)))}</em>` : ""}${fechaCorta(p.fecha)}</span>
<span class="fp-eq l ${g === "l" ? "gana" : ""}"><span class="fp-nom">${esc(L.corto)}</span> ${escudo(L, "s")}</span>
${centro}
<span class="fp-eq v ${g === "v" ? "gana" : ""}">${escudo(V, "s")} <span class="fp-nom">${esc(V.corto)}</span></span>
<span class="fp-extra">${pen}${fin(p) ? "" : `<span class="canal" data-canal="${p.id}" data-modo="corto"></span>`}</span>
</a>`;
}

let todasColumnas = false;
const textoColumnas = () => (todasColumnas ? "Ver menos columnas" : "Ver todas las columnas");
const cajaTabla = (html) => `<div class="tabla-caja ${todasColumnas ? "todas" : ""}"><button type="button" class="ver-columnas" data-columnas aria-pressed="${todasColumnas}">${textoColumnas()}</button>${html}</div>`;
document.addEventListener("click", (ev) => {
if (!ev.target.closest("[data-columnas]")) return;
todasColumnas = !todasColumnas;
document.querySelectorAll(".tabla-caja").forEach((c) => {
c.classList.toggle("todas", todasColumnas);
const b = c.querySelector("[data-columnas]");
b.setAttribute("aria-pressed", todasColumnas);
b.textContent = textoColumnas();
});
});
function tablaHTML(filas, compacta, portada, tipo = "") {
if (!filas.length) return `<p class="nota">Aún no hay tabla de este torneo.</p>`;
const prob = compacta || portada ? "" : columnaProb(tipo);
const cab = compacta
? `<tr><th class="n">#</th><th class="eqc">Equipo</th><th>PJ</th><th>DG</th><th class="pts">Pts</th></tr>`
: `<tr><th class="n">#</th><th class="eqc">Equipo</th><th>PJ</th><th class="gep">G</th><th class="gep">E</th><th class="gep">P</th><th class="m">GF</th><th class="m">GC</th><th>DG</th><th class="pts">Pts</th>${prob ? `<th class="prob">${prob === "desc" ? "Desciende" : "Semis"}</th>` : ""}${tipo ? "" : `<th class="forma-col">Racha</th>`}</tr>`;
const cuerpo = filas.map((r) => {
const dg = r.dg > 0 ? "+" + r.dg : r.dg;
const resto = compacta
? `<td>${r.pj}</td><td>${dg}</td><td class="pts">${r.pts}</td>`
: `<td>${r.pj}</td><td class="gep">${r.pg}</td><td class="gep">${r.pe}</td><td class="gep">${r.pp}</td><td class="m">${r.gf}</td><td class="m">${r.gc}</td><td>${dg}</td><td class="pts">${r.pts}</td>${prob ? `<td class="prob">${porcentaje(PROBABILIDADES.clubes[r.equipo]?.[prob] ?? 0)}</td>` : ""}${tipo ? "" : `<td class="forma-col">${formaHTML(forma(r.equipo))}</td>`}`;
const zona = tipo === "acumulada" ? (r.pos === filas.length ? "descenso" : "") : tipo ? "" : r.pos < D.torneo.clasifican ? "clasifica" : r.pos === D.torneo.clasifican ? "clasifica corte" : "";
const mueve = r.antes ? r.antes - r.pos : 0;
return `<tr class="${zona} ${esMio(r.equipo) ? "mio" : ""}">
<td class="n">${r.pos}${mueve ? `<span class="sim-cambio ${mueve > 0 ? "sube" : "baja"}" title="${mueve > 0 ? "sube" : "baja"} ${Math.abs(mueve)}">${mueve > 0 ? "↑" : "↓"}</span>` : ""}</td>
<td class="eqc"><a href="${BASE}equipo/${r.equipo}/">${escudo(r.eq, "s")}${compacta || portada || r.eq.corto === r.eq.nombre ? `<span>${esc(r.eq.corto)}</span>` : `<span class="en-ancho">${esc(r.eq.nombre)}</span><span class="en-angosto">${esc(r.eq.corto)}</span>`}</a></td>${resto}</tr>`;
}).join("");
const html = `<div class="desliza"><table class="tabla ${compacta ? "compacta" : ""} ${portada ? "corta" : ""} ${prob ? "con-prob" : ""}"><thead>${cab}</thead><tbody>${cuerpo}</tbody></table></div>`;
const viva = tablaEnVivo() ? `<p class="tabla-viva"><span class="en-vivo"><i></i>En vivo</span> <span>Así quedaría la tabla si los partidos terminaran ahora.</span></p>` : "";
return viva + (compacta || portada ? html : cajaTabla(html) + notaProb(tipo));
}

function bloqueSerie(s, titulo) {
const A = EQ[s.a], B = EQ[s.b];
const partidos = s.partidos.map((p, i) => `<li><span>${i === 0 ? "Ida" : "Vuelta"} · ${fechaCorta(p.fecha)}${p.estado === "en_vivo" ? " · En vivo" : fin(p) ? "" : ` · <span data-hora="${p.id}">${p.hora}</span>`}</span>
<a href="${BASE}partido/${p.id}/">${esc(EQ[p.local].corto)} ${conMarcador(p) ? `<b>${p.golesLocal}-${p.golesVisita}</b>` : "vs"} ${esc(EQ[p.visita].corto)}</a>
<span class="sede">${esc(p.estadio)}</span>${fin(p) ? "" : `<span class="canal" data-canal="${p.id}"></span>`}</li>`).join("");
const jugada = s.partidos.some(conMarcador);
return `<article class="serie">
<p class="antetitulo">${titulo}</p>
<div class="serie-duelo">
<a href="${BASE}equipo/${A.id}/" class="${s.ganador && s.ganador !== A.id ? "fuera" : ""}">${escudo(A, "xl")}<span>${esc(A.corto)}</span></a>
<span class="serie-global"><span>${jugada ? `${s.global[s.a]}<i>–</i>${s.global[s.b]}` : "vs"}</span><small>${jugada ? "global" : ""}</small></span>
<a href="${BASE}equipo/${B.id}/" class="${s.ganador && s.ganador !== B.id ? "fuera" : ""}">${escudo(B, "xl")}<span>${esc(B.corto)}</span></a>
</div>
${s.ganador ? `<p class="serie-nota">Avanza <strong>${esc(EQ[s.ganador].corto)}</strong>${s.enMesa ? " <span>por decisión del torneo</span>" : s.nota ? ` (${s.nota})` : ""}</p>` : ""}
<ul class="serie-partidos">${partidos}</ul>
</article>`;
}

const tituloTabla = () => (PARTIDOS.some((p) => p.fase === "regular") && PARTIDOS.every((p) => p.fase !== "regular" || fin(p)) ? "Así quedó la tabla" : "Así va la tabla");

function enJuegoFinal(f, gran) {
const n = (id) => esc(EQ[id].corto), lider = tabla()[0]?.equipo, torneo = esc(D.torneo.nombre.replace("Torneo de ", ""));
if (f.ganador && (gran || f.ganador === lider)) return `${n(f.ganador)}, campeón del ${torneo}`;
if (gran) return `${n(f.a)} y ${n(f.b)} se juegan el título`;
if (!lider) return `${n(f.a)} y ${n(f.b)} se juegan la final`;
if (f.ganador) return `${n(f.ganador)} jugará la gran final contra ${n(lider)}`;
return [f.a, f.b].includes(lider) ? `Si gana ${n(lider)}, es campeón` : `El ganador jugará la gran final contra ${n(lider)}`;
}

function vistaInicio() {
const finales = series("final"), semis = series("semifinal"), f = finales[finales.length - 1], gran = finales.length > 1;
const actual = rondaActual(), ultima = ultimaRondaJugada();
const tope = conPuesto(goleadores(), "goles"), lider = tope[0];
const vivos = enJuego(), tarjetas = [...vivos, ...proximosPartidos()].slice(0, 2);
const resto = actual && !f ? actual.partidos.filter((p) => !fin(p) && !tarjetas.includes(p)) : [];
const empezada = f && f.partidos.some(conMarcador);
const duelo = f ? enJuegoFinal(f, gran) : "";
const titulo = vivos.length ? "Se está jugando" : tarjetas.length ? "Lo que se viene" : !f ? "" : duelo.includes("campeón") ? "Tenemos campeón" : gran ? "Gran final" : "Final";
const detalle = duelo || (tarjetas.length && !vivos.length ? esc(nombreRonda(claveRonda(tarjetas[0]))) : "");
const conSemis = f && semis.length, verUltima = ultima && !(conSemis && ultima.clave === "semifinal") && !(empezada && /final$/.test(ultima.clave) && ultima.clave !== "semifinal");
return `<h1 class="oculto">Fútbol Tico</h1>
${titulo ? `<section class="proximos"><h2 class="seccion">${titulo} <span>${detalle}</span><a href="${BASE}partidos/">Ver todos</a></h2>
<div class="proximos-fila">${tarjetas.map((p) => (conMarcador(p) ? tarjetaVivo(p) : tarjetaProximo(p))).join("")}${empezada ? `<div class="proximo">${bloqueSerie(f, gran ? "Gran final" : "Final")}</div>` : ""}</div>
${haySimulador() ? `<p class="a-simular"><a href="${BASE}simulador/">¿Y si…? Simula los resultados</a></p>` : ""}
${resto.length ? `<div class="lista">${resto.map((p) => filaPartido(p)).join("")}</div>` : ""}</section>` : actual ? "" : `<section class="proximos"><h2 class="seccion">Partidos</h2>${sinPartidos()}</section>`}
${bloqueMio()}
<div class="portada">
<section class="p-tabla"><h2 class="seccion">${tituloTabla()} <span>Fase regular</span><a href="${BASE}tabla/">Tabla completa</a></h2>
${tablaHTML(tabla(), false, true)}
${D.tabla.length ? `<p class="nota">Los primeros ${D.torneo.clasifican} clasifican a semifinales.</p>` : ""}</section>
<section class="p-noticias"><h2 class="seccion">Lo que se está hablando <a href="${BASE}noticias/">Ver todas</a></h2>${huecoCarrusel()}${bloqueNoticias()}</section>
<div class="p-lado">
${conSemis ? `<section><h2 class="seccion">El camino a la final <span>Semifinales</span></h2><div class="semis">${semis.map((x) => bloqueSerie(x, "Semifinal")).join("")}</div></section>` : ""}
${verUltima ? `<section><h2 class="seccion">Cómo quedaron <span>${esc(ultima.nombre)}</span><a href="${BASE}partidos/${ultima.clave}/">Ver ronda</a></h2>
<div class="lista">${ultima.partidos.filter(fin).map((p) => filaPartido(p)).join("")}</div></section>` : ""}
${lider ? `<section><h2 class="seccion">Los romperredes <a href="${BASE}estadisticas/">Goleo completo</a></h2>
<div class="lider-goleo">${cara(lider.id)}
<div><span class="cifra">${lider.goles}</span><strong>${enlaceJ(lider.id)}</strong><span>${esc(EQ[lider.equipo].corto)}</span></div>
</div>
<ol class="goleo-lista">${tope.slice(1, 5).map((g) => `<li><span class="p">${g.puesto}</span><span class="nom">${enlaceJ(g.id)} <small>${esc(EQ[g.equipo].corto)}</small></span><b>${g.goles}</b></li>`).join("")}</ol></section>` : ""}
</div>
</div>`;
}

const TABLAS_POS = [["", "Torneo"], ["acumulada", "Acumulada"], ["local", "Local"], ["visita", "Visita"]];
const FUENTE_DESCENSO = "https://www.nacion.com/puro-deporte/asi-se-decide-el-descenso-en-la-primera-division/L3N2P2FM4BDSXFOOKFKRZEUTW4/story/";
function vistaTabla(m) {
const tipo = m[1] || "", nav = subnav("tabla", TABLAS_POS, tipo);
if (tipo) {
const [titulo, bajada] = { acumulada: ["La lucha por no descender", "Suma los puntos del Apertura y del Clausura de la temporada. El último desciende."], local: ["Los mejores en casa", "Solo los partidos de la fase regular jugados como local."], visita: ["Los mejores de visita", "Solo los partidos de la fase regular jugados como visitante."] }[tipo];
return `<header class="titulo-pagina banda"><p class="antetitulo">${esc(D.torneo.nombre)}</p><h1>${titulo}</h1><p class="bajada">${bajada}</p></header>
${nav}${tablaHTML(tipo === "acumulada" ? tablaAcumulada() : tablaDe(tipo), false, false, tipo)}
${tipo !== "acumulada" ? `<p class="nota">El orden es por puntos, diferencia de gol y goles a favor.</p>`
: `<p class="leyenda-zona"><i></i> Zona de descenso</p>
<p class="nota">${D.anterior ? "" : "<span>Por ahora solo cuenta el Apertura; los puntos del Clausura se suman cuando empiece.</span> "}<span>Si hay empate en puntos, deciden las sanciones de la temporada, la diferencia de gol, los goles a favor y los partidos entre los empatados.</span> <span>Fuente del reglamento:</span> <a href="${FUENTE_DESCENSO}" target="_blank" rel="noopener">La Nación</a>.</p>`}`;
}
return `<header class="titulo-pagina banda"><p class="antetitulo">${esc(D.torneo.nombre)}</p><h1>${tituloTabla()}</h1>
${D.torneo.jornadas ? `<p class="bajada">Fase regular: ${D.torneo.jornadas} jornadas. Los primeros ${D.torneo.clasifican} pasan a semifinales.</p>` : ""}</header>
${nav}
${haySimulador() ? `<p class="a-simular izq"><a href="${BASE}simulador/">¿Y si…? Simula los resultados</a></p>` : ""}
${tablaHTML(tabla(), false)}
${D.tabla.length ? `<p class="nota">Racha: últimos cinco partidos (incluye eliminatorias). G ganó · E empató · P perdió.</p>` : ""}`;
}

const navPartidos = (a) => subnav("partidos", [["", "Por jornada"], ["fechas", "Por fecha"], ["cuadro", "Fase final"]], a);
let clubFechas = null;
function vistaFechas() {
const mio = miEquipo(), club = clubFechas ?? "", mios = PARTIDOS.filter((p) => !club || p.local === club || p.visita === club).sort(porFecha);
const grupo = (ps) => { const dias = {}; ps.forEach((p) => (dias[p.fecha] ||= []).push(p));
return Object.entries(dias).map(([f, xs]) => `<h3 class="dia">${fechaLarga(f)}</h3><div class="lista">${xs.map((p) => filaPartido(p, { ronda: true })).join("")}</div>`).join(""); };
const vivos = mios.filter((p) => p.estado === "en_vivo"), faltan = mios.filter((p) => !conMarcador(p)), hechos = mios.filter(fin).reverse();
return `<header class="titulo-pagina banda"><p class="antetitulo">${esc(D.torneo.nombre)}</p><h1>Todos los partidos</h1></header>
${navPartidos("fechas")}
<div class="filtros"><label>Equipo <select id="f-fechas"><option value="">Todos</option>${clubes().slice().sort((a, b) => (b.id === mio) - (a.id === mio) || a.corto.localeCompare(b.corto, "es")).map((e) => `<option value="${e.id}" ${e.id === club ? "selected" : ""}>${esc(e.corto)}</option>`).join("")}</select></label></div>
${vivos.length ? `<h2 class="seccion">En vivo</h2>${grupo(vivos)}` : ""}${faltan.length ? `<h2 class="seccion">Por jugar <span>${faltan.length}</span></h2>${grupo(faltan)}` : ""}
${hechos.length ? `<h2 class="seccion">Jugados <span>${hechos.length}</span></h2>${grupo(hechos)}` : ""}${mios.length ? "" : sinPartidos()}`;
}
document.addEventListener("change", (ev) => { if (ev.target.id === "f-fechas") { clubFechas = ev.target.value; repintar(); } });

function vistaCuadro() {
const semis = series("semifinal"), finales = series("final"), t = tablaFuente(), puesto = (id) => t.find((r) => r.equipo === id)?.pos;
const caja = (s, titulo) => {
if (!s) return `<article class="llave vacia"><h3>${titulo}</h3><p class="ll-eq">Por definir</p><p class="ll-eq">Por definir</p></article>`;
const hay = s.partidos.some(conMarcador);
const fila = (id) => `<a class="ll-eq ${s.ganador ? (s.ganador === id ? "pasa" : "cae") : ""}" href="${BASE}equipo/${id}/">${escudo(EQ[id], "s")}<span>${esc(EQ[id].corto)}</span>${puesto(id) ? `<small>${puesto(id)}.º</small>` : ""}<b>${hay ? s.global[id] : ""}</b></a>`;
return `<article class="llave"><h3>${titulo}</h3>${fila(s.a)}${fila(s.b)}${s.nota || s.enMesa ? `<p class="ll-nota">${s.nota ? `<span>${s.nota}</span>` : ""}${s.nota && s.enMesa ? ". " : ""}${s.enMesa ? `<span>Pasa ${esc(EQ[s.ganador].corto)} por decisión del torneo, no por el marcador.</span>` : ""}</p>` : ""}
<ul>${s.partidos.map((p, i) => `<li><a href="${BASE}partido/${p.id}/"><span>${s.partidos.length > 1 ? (i ? "Vuelta" : "Ida") : "Partido"}</span> <b>${conMarcador(p) ? `${p.golesLocal}-${p.golesVisita}` : fechaCorta(p.fecha)}</b>${fin(p) ? "" : ` <span data-falta="${p.id}"></span>`}</a></li>`).join("")}</ul></article>`;
};
const gran = finales[1], f = finales[0], campeon = gran ? gran.ganador : f?.ganador === t[0]?.equipo ? f.ganador : null;
return `<header class="titulo-pagina banda"><p class="antetitulo">${esc(D.torneo.nombre)}</p><h1>El camino al título</h1>${f ? `<p class="bajada">${enJuegoFinal(gran || f, !!gran)}</p>` : ""}</header>
${navPartidos("cuadro")}
${semis.length ? `<div class="cuadro ${gran ? "con-gran" : ""}"><div>${semis.map((s) => caja(s, "Semifinal")).join("")}</div><div>${caja(f, "Final")}</div>${gran ? `<div>${caja(gran, "Gran final")}</div>` : ""}
${campeon ? `<div class="campeon">${escudo(EQ[campeon], "xl")}<p><span>Campeón</span> <strong>${esc(EQ[campeon].corto)}</strong></p></div>` : ""}</div>
<p class="nota"><span>El número pequeño es el puesto en la fase regular y el grande, los goles de la serie.</span> <span>Si la final no la gana el primero de la fase regular, hay gran final entre los dos.</span></p>`
: `<p class="nota">El cuadro se arma cuando termine la fase regular. Los primeros cuatro de la tabla juegan las semifinales.</p>${tablaHTML(tabla().slice(0, 4), true)}`}`;
}
function vistaPartidos(m) {
const todas = rondas();
const sel = todas.find((r) => r.clave === m[1]) || rondaActual();
if (!sel) return `<header class="titulo-pagina banda"><p class="antetitulo">${esc(D.torneo.nombre)}</p><h1>Partidos</h1></header>${sinPartidos()}`;
const nav = todas.map((r) => `<a href="${BASE}partidos/${r.clave}/" class="${r.clave === sel.clave ? "activa" : ""} ${r.partidos.every(fin) ? "" : "pendiente"}" ${r.clave === sel.clave ? 'aria-current="true"' : ""}>${corto(r.clave)}</a>`).join("");
const i = todas.findIndex((r) => r.clave === sel.clave);
const porDia = {};
sel.partidos.forEach((p) => (porDia[p.fecha] ||= []).push(p));
return `<header class="titulo-pagina banda"><p class="antetitulo">${esc(D.torneo.nombre)}</p><h1>${esc(sel.nombre)}</h1></header>
${navPartidos("")}<nav class="rondas" aria-label="Rondas">${nav}</nav>
${enlaceCalendario("Llevar los partidos a mi calendario")}
${Object.entries(porDia).map(([f, ps]) => `<h2 class="dia">${fechaLarga(f)}</h2><div class="lista">${ps.map((p) => filaPartido(p)).join("")}</div>`).join("")}
<div class="paginar">${i > 0 ? `<a href="${BASE}partidos/${todas[i - 1].clave}/">← ${esc(todas[i - 1].nombre)}</a>` : "<span></span>"}${i < todas.length - 1 ? `<a href="${BASE}partidos/${todas[i + 1].clave}/">${esc(todas[i + 1].nombre)} →</a>` : ""}</div>`;
}

function marcasJugador(p, id) {
const ev = p.eventos;
let s = "";
const goles = ev.filter((e) => e.tipo === "gol" && e.jugador === id && !e.autogol).length;
for (let i = 0; i < goles; i++) s += `<i class="ic gol" title="Gol"></i>`;
if (ev.some((e) => e.tipo === "gol" && e.jugador === id && e.autogol)) s += `<i class="ic gol ag" title="Autogol"></i>`;
if (ev.some((e) => e.tipo === "amarilla" && e.jugador === id)) s += `<i class="ic amarilla" title="Amarilla"></i>`;
if (ev.some((e) => e.tipo === "roja" && e.jugador === id)) s += `<i class="ic roja" title="Roja"></i>`;
const sale = ev.find((e) => e.tipo === "cambio" && e.sale === id);
if (sale) s += `<span class="cb sale" title="Salió">↓${esc(sale.min)}</span>`;
const entra = ev.find((e) => e.tipo === "cambio" && e.jugador === id);
if (entra) s += `<span class="cb entra" title="Entró">↑${esc(entra.min)}</span>`;
return s;
}

function cancha(p) {
const X = { POR: 6, DEF: 18, MED: 31, DEL: 44 }; // al menos 12 entre líneas: es el ancho de cada ficha en el celular
let fichas = "";
for (const lado of ["local", "visita"]) {
const eq = EQ[p[lado]], tit = p.alineaciones[lado].titulares;
for (const pos of ["POR", "DEF", "MED", "DEL"]) {
const linea = tit.filter((id) => (JUG[id]?.posicion || "MED") === pos);
linea.forEach((id, i) => {
const j = JUG[id] || {};
const y = ((i + 1) / (linea.length + 1)) * 100;
const x = lado === "local" ? X[pos] : 100 - X[pos];
const gol = p.eventos.some((e) => e.tipo === "gol" && e.jugador === id && !e.autogol);
fichas += `<a href="${BASE}jugador/${id}/" class="ficha" style="left:${x}%;top:${y}%;${varsEquipo(eq)}">
<span class="camiseta">${esc(j.dorsal ?? "")}${gol ? '<i class="ic gol"></i>' : ""}</span>
<span class="ficha-nombre">${esc(apellido(j))}</span></a>`;
});
}
}
return `<div class="cancha" role="group" aria-label="Alineaciones en la cancha">
<div class="l-media"></div><div class="l-circulo"></div><div class="l-area i"></div><div class="l-area d"></div>${fichas}</div>`;
}

function listaAlineacion(p, lado) {
const eq = EQ[p[lado]], al = p.alineaciones?.[lado];
if (!al || !al.titulares.length) return `<div class="alineacion"><h3>${escudo(eq, "s")} ${esc(eq.corto)}</h3><p class="nota">Sin alineación publicada.</p></div>`;
const fila = (id) => { const j = JUG[id] || {}; return `<li><span class="d">${esc(j.dorsal ?? "")}</span><span class="nom">${enlaceJ(id)}</span><span class="marcas">${marcasJugador(p, id)}</span></li>`; };
return `<div class="alineacion">
<h3>${escudo(eq, "s")} ${esc(eq.corto)}</h3>
${al.completa ? "" : `<p class="nota">Alineación incompleta en la fuente (${al.titulares.length} titulares).</p>`}
<h4>Titulares</h4><ol class="jugadores">${al.titulares.map(fila).join("")}</ol>
${al.suplentes.length ? `<h4>Banca</h4><ol class="jugadores banca">${al.suplentes.map(fila).join("")}</ol>` : ""}
</div>`;
}

function cronologia(p) {
let gl = 0, gv = 0;
const filas = p.eventos.map((e) => {
let ico = "", txt = "";
if (e.tipo === "gol") {
e.equipo === "local" ? gl++ : gv++;
ico = `<i class="ic gol"></i>`;
txt = `<strong>${gl}-${gv}</strong> ${e.autogol ? "Autogol de " : ""}${enlaceJ(e.jugador)}${e.penal ? " <em>(penal)</em>" : ""}`;
} else if (e.tipo === "amarilla") { ico = `<i class="ic amarilla"></i>`; txt = enlaceJ(e.jugador); }
else if (e.tipo === "roja") { ico = `<i class="ic roja"></i>`; txt = `${enlaceJ(e.jugador)} <em>expulsado</em>`; }
else if (e.tipo === "cambio") { ico = `<span class="cb">⇅</span>`; txt = `<span class="entra">↑ ${enlaceJ(e.jugador)}</span> <span class="sale">↓ ${enlaceJ(e.sale)}</span>`; }
return `<li class="${e.equipo} ${e.tipo}"><span class="min">${esc(e.min)}</span><span class="ico">${ico}</span><span class="txt">${txt}</span></li>`;
}).join("");
return filas ? `<ol class="cronologia">${filas}</ol>` : `<p class="nota">Sin incidencias registradas.</p>`;
}

function lineaPartido(p) {
const goles = p.eventos.filter((e) => e.tipo === "gol"), total = p.golesLocal + p.golesVisita;
if (!conMarcador(p) || !total || goles.length !== total) return "";
const largo = p.eventos.some((e) => e.orden >= 91) ? 120 : 90, lugar = (e) => Math.min(98, (e.orden / largo) * 100);
const ultimo = { local: -99, visita: -99 };
const marcas = goles.slice().sort((a, b) => a.orden - b.orden).map((e) => {
const x = lugar(e), junto = x - ultimo[e.equipo] < 7.5;
if (!junto) ultimo[e.equipo] = x;
return `<span class="gol-l ${e.equipo}" style="left:${x.toFixed(1)}%">${junto ? "" : esc(e.min)}</span>`;
}).join("");
const va = p.estado === "en_vivo" ? Math.min(100, ((parseInt(p.reloj, 10) || 0) / largo) * 100) : 100;
return `<div class="linea-p ${va < 100 ? "viva" : ""}" style="--va:${va}%" aria-hidden="true">${[0, 45, 90, ...(largo > 90 ? [120] : [])].map((m) => `<i class="corte" style="left:min(${(m / largo) * 100}%, 100% - 1px)"></i>`).join("")}${marcas}</div>`;
}

const oklab = (hex) => {
const [r, g, b] = rgb(hex).map((v) => v / 255).map((v) => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4));
const [l, m, s] = [.4122 * r + .5363 * g + .0515 * b, .2119 * r + .6807 * g + .1074 * b, .0883 * r + .2817 * g + .63 * b].map(Math.cbrt);
return [.2105 * l + .7936 * m - .0041 * s, 1.978 * l - 2.4286 * m + .4506 * s, .0259 * l + .7828 * m - .8087 * s];
};
const distancia = (a, b) => Math.hypot(...oklab(a).map((v, i) => v - oklab(b)[i])) * 100;
const GRIS = parejaCSS("tinta-2"), TINTA = parejaCSS("tinta");
function coloresPartido(p, tema) {
const L = EQ[p.local], V = EQ[p.visita], l = tonoClub(L, tema);
const otros = [tonoClub(V, tema), tonoDe(V.color2, tema), GRIS[tema]];
return [l, otros.find((c) => distancia(l, c) >= 20) || TINTA[tema]];
}
function varsPartido(p) {
const [ll, lv] = coloresPartido(p, "claro"), [dl, dv] = coloresPartido(p, "oscuro");
return `--ll:${ll};--lv:${lv};--dl:${dl};--dv:${dv}`;
}

const PESTANAS = [["resumen", "Resumen"], ["estadisticas", "Estadísticas"], ["alineaciones", "Alineaciones"]];
const pestanaActual = () => { const t = location.hash.slice(1); return PESTANAS.some(([k]) => k === t) ? t : "resumen"; };
function abrirPestana(k, foco) {
document.querySelectorAll('[role="tab"]').forEach((b) => {
const si = b.dataset.pestana === k;
b.setAttribute("aria-selected", si);
b.tabIndex = si ? 0 : -1;
document.getElementById(b.getAttribute("aria-controls")).hidden = !si;
if (si && foco) b.focus({ preventScroll: true });
});
indicarTodo();
history.replaceState(history.state, "", location.pathname + (k === "resumen" ? "" : "#" + k));
}
document.addEventListener("click", (ev) => {
const b = ev.target.closest("[data-pestana]");
if (!b) return;
abrirPestana(b.dataset.pestana, true);
if (b.getAttribute("role") !== "tab") document.querySelector(".pestanas").scrollIntoView({ block: "center" });
});
document.addEventListener("keydown", (ev) => {
if (ev.target.getAttribute?.("role") !== "tab") return;
const i = PESTANAS.findIndex(([k]) => k === ev.target.dataset.pestana), n = PESTANAS.length;
const j = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[ev.key];
if (j == null) return;
ev.preventDefault();
abrirPestana(PESTANAS[j][0], true);
});
const pestanasHTML = () => `<div class="pestanas pp" role="tablist" aria-label="Partido">${PESTANAS.map(([k, t]) => `<button type="button" role="tab" id="t-${k}" data-pestana="${k}" aria-controls="p-${k}" aria-selected="${k === pestanaActual()}" tabindex="${k === pestanaActual() ? 0 : -1}">${t}</button>`).join("")}</div>`;
const panel = (k, html, extra = "") => `<div class="panel pp" role="tabpanel" id="p-${k}" aria-labelledby="t-${k}" tabindex="0" ${k === pestanaActual() ? "" : "hidden"} ${extra}>${html}</div>`;

const rivalesHTML = (p) => `<div class="rivales"><span>${esc(EQ[p.local].corto)}</span><span>${esc(EQ[p.visita].corto)}</span></div>`;

const resueltoHTML = (p) => (RESUELTOS[p.id] ? `<div class="aviso resuelto"><p><strong>Resultado oficial</strong> <span>${RESUELTOS[p.id].texto}</span> <a href="${RESUELTOS[p.id].url}" target="_blank" rel="noopener">Ver la resolución</a></p></div>` : "");

function faltantes(p) {
if (!fin(p)) return "";
const goles = p.eventos.filter((e) => e.tipo === "gol").length, sin = p.golesLocal + p.golesVisita - goles;
return [sin > 0 ? (sin === 1 ? "La fuente no dio el autor de un gol." : `La fuente no dio el autor de ${sin} goles.`) : "",
p.alineaciones || p.eventos.some((e) => e.tipo !== "gol") ? "" : "La fuente no publicó las tarjetas ni los cambios de este partido."].filter(Boolean).map((t) => `<p class="nota">${t}</p>`).join("");
}
function historialPartido(p) {
const A = EQ[p.local], B = EQ[p.visita], cab = `<h2 class="seccion">Frente a frente <span>desde 2010</span><a href="${rutaDuelo(A.id, B.id)}">Ver todo</a></h2>`;
if (!hist()) return `<section class="bloque">${cab}<p class="nota" id="carga-hist">Abriendo el archivo…</p></section>`;
const d = partidosHist().filter((x) => x.fecha < p.fecha && ((x.local === A.id && x.visita === B.id) || (x.local === B.id && x.visita === A.id)));
if (!d.length) return `<section class="bloque">${cab}<p class="nota">No hay partidos anteriores entre estos equipos en el archivo.</p></section>`;
const s = cuentaDuelo(d, A.id);
const dato = (n, t, c) => `<div class="${c}"><strong>${n}</strong><span>${t}</span></div>`;
return `<section class="bloque">${cab}
<div class="frente">${dato(s.ga, `gana ${esc(A.corto)}`, "a")}${dato(s.e, s.e === 1 ? "empate" : "empates", "e")}${dato(s.gb, `gana ${esc(B.corto)}`, "b")}</div>
<div class="duelo-barra" aria-hidden="true">${[["a", s.ga], ["e", s.e], ["b", s.gb]].filter(([, v]) => v).map(([c, v]) => `<i class="${c}" style="flex:${v}"></i>`).join("")}</div>
<ul class="lista-h">${d.slice(-5).reverse().map((x) => filaH(x)).join("")}</ul>
<p class="nota">${plural(d.length, "partido", "partidos")} antes de este, según el archivo de ESPN. Faltan algunos de 2010 a 2012. Los definidos por penales cuentan según el marcador del partido.</p></section>`;
}
function serieDe(p) {
const s = p.fase !== "regular" && series(p.fase).find((x) => x.partidos.includes(p));
if (!s || s.partidos.length < 2 || !s.partidos.some(conMarcador)) return "";
return `<p class="dato-serie"><span>Marcador global</span> <b>${esc(EQ[s.a].corto)} ${s.global[s.a]}-${s.global[s.b]} ${esc(EQ[s.b].corto)}</b>${s.ganador ? `<span>${esGranFinal(p) ? "Campeón:" : p.fase === "final" ? "Gana la final" : "Avanza"} <strong>${esc(EQ[s.ganador].corto)}</strong>${s.nota ? ` (${s.nota})` : ""}</span>` : ""}</p>`;
}
const marcoSim = (p) => (haySimulador() && !CORTES.includes(p.motivo) ? `<p class="a-simular izq"><a href="${BASE}simulador/">¿Y si…? Simula los resultados</a></p>` : "");
function resumenPartido(p) {
if (!conMarcador(p)) {
const t = tabla(), info = (e) => { const r = t.find((x) => x.equipo === e.id);
return `<div class="previa-eq">${escudo(e, "l")}<div><strong>${esc(e.nombre)}</strong><span>${r ? `${r.pos}.º en la fase regular · ${r.pts} pts` : ""}</span>${formaHTML(forma(e.id))}</div></div>`; };
return `<section class="bloque"><h2 class="seccion">Así llegan</h2><div class="previa">${info(EQ[p.local])}${info(EQ[p.visita])}</div>${serieDe(p)}${marcoSim(p)}</section>${prensaPartido(p)}${historialPartido(p)}`;
}
const clave = (filasStats(p) || []).filter((x) => ["pos", "arco", "esq", "am"].includes(x.k));
return `<section class="bloque"><h2 class="seccion">Minuto a minuto</h2>${lineaPartido(p)}${rivalesHTML(p)}${cronologia(p)}${faltantes(p)}</section>
${clave.length || serieDe(p) ? `<section class="bloque"><h2 class="seccion">Datos clave</h2>${serieDe(p)}${clave.length ? `<ul class="cmp">${clave.map((x) => filaStat(p, x)).join("")}</ul><button type="button" class="enlace" data-pestana="estadisticas">Ver todas las estadísticas</button>` : ""}</section>` : ""}${prensaPartido(p)}${historialPartido(p)}`;
}
function alineacionesPartido(p) {
const al = p.alineaciones, sofa = conSofa(p);
const verosimil = (lado) => { const f = (al[lado].formacion || "").split("-").map(Number);
return al[lado].completa && f[0] >= 3 && f[0] <= 5 && f[1] >= 2 && f[1] <= 6 && f[2] >= 1 && f[2] <= 3; };
const listas = al ? `<div class="dos">${listaAlineacion(p, "local")}${listaAlineacion(p, "visita")}</div>` : "";
if (sofa) return sofaHTML(p) + (al ? `<details class="alineacion-espn"><summary>Ver la lista de ESPN, con la ficha de cada jugador</summary>${listas}</details>` : "");
if (!conMarcador(p)) return `<section class="bloque"><h2 class="seccion">Alineaciones</h2><p class="nota">Las alineaciones se publican cerca de la hora del partido.</p></section>`;
return `<section class="bloque"><h2 class="seccion">Alineaciones</h2>
${al && verosimil("local") && verosimil("visita") ? `${cancha(p)}<p class="nota nota-cancha">Ubicación aproximada según la posición habitual de cada jugador; la fuente no publica el esquema táctico.</p>`
: `<p class="nota">${!al ? "La fuente no publicó la alineación de este partido." : al.local.completa && al.visita.completa ? "No se dibuja la cancha porque la fuente no indica en qué puesto jugó cada titular." : "La fuente publicó la alineación incompleta, por eso no se dibuja la cancha."}</p>`}
${listas}</section>`;
}

function vistaPartido(m) {
const p = PARTIDOS.find((x) => x.id === m[1]);
if (!p) return noEncontrado();
const L = EQ[p.local], V = EQ[p.visita], f = conMarcador(p);
const lado = (e, cual) => `<div class="m-lado"><a href="${BASE}equipo/${e.id}/" class="m-eq">${escudo(e, "xl")}<span>${esc(e.corto)}</span></a>${f ? `<ul class="m-goles">${listaGoles(p, cual)}</ul>` : ""}</div>`;
return `
<header class="marcador pp" data-partido="${p.id}">
<h1 class="oculto">${esc(L.corto)} ${f ? `${p.golesLocal}-${p.golesVisita}` : "vs"} ${esc(V.corto)}</h1>
<div class="marcador-fila">${lado(L, "local")}
<div class="m-res">${f ? `<span data-cifra="${p.id}">${p.golesLocal}<i>:</i>${p.golesVisita}</span>` : `<span class="hora">${p.hora}</span>`}
<small>${p.estado === "en_vivo" ? relojHTML(p) : f ? "Final" : ""}${p.penalesLocal != null ? `<span>${p.penalesLocal}-${p.penalesVisita} en penales</span>` : ""}</small></div>
${lado(V, "visita")}</div>
<p class="m-datos"><span>${esc(nombreRonda(claveRonda(p)))}</span><span>${fechaLarga(p.fecha)}${f ? "" : `, ${p.hora}`}</span><span>${esc(p.estadio)}</span>${p.arbitro ? `<span>Árbitro: ${esc(p.arbitro)}</span>` : ""}</p>
${fin(p) ? "" : `<p class="canal" data-canal="${p.id}" data-modo="fuente"></p>`}
${f ? "" : `<div class="cuenta" data-cuenta="${p.id}"></div><div class="agendar-hueco" data-agendar="${p.id}"></div>`}${resueltoHTML(p)}
${p.estado === "en_vivo" ? `<p id="nota-vivo" data-ultima></p>` : ""}
<div class="resumen-video" data-resumen="${p.id}"></div>
${botonCompartir()}
</header>
${pestanasHTML()}
${panel("resumen", resumenPartido(p), `style="${varsPartido(p)}"`)}
${panel("estadisticas", statsHTML(p), `style="${varsPartido(p)}"`)}
${panel("alineaciones", alineacionesPartido(p), conSofa(p) ? `data-sofa="${p.id}${f ? "" : "-previa"}" data-sofa-partido="${p.id}"` : "")}`;
}

function noEncontrado() {
return `<header class="titulo-pagina banda"><h1>Ese balón se fue afuera</h1><p class="bajada">No encontramos esa página. <a href="${BASE}">Volver a la portada</a></p></header>
<p><button type="button" class="boton" data-buscar>Buscar en el sitio</button></p>
${proximosPartidos().length ? `<h2 class="seccion">Lo que se viene</h2><div class="lista">${proximosPartidos().slice(0, 3).map((p) => filaPartido(p)).join("")}</div>` : ""}`;
}
function cajasConTeclado() {
$app.querySelectorAll(".desliza").forEach((c) => {
const hace = c.scrollWidth > c.clientWidth && !c.querySelector("a, button");
if (!hace) return c.removeAttribute("tabindex");
Object.assign(c, { tabIndex: 0 });
c.setAttribute("role", "region");
c.setAttribute("aria-label", T("Tabla que se desliza"));
});
}
const botonCompartir = () => `<p class="compartir"><button type="button" class="enlace" data-compartir>Compartir</button></p>`;
document.addEventListener("click", async (ev) => {
const b = ev.target.closest("[data-compartir]");
if (!b) return;
const url = SITIO + location.pathname.slice(RAIZ.length) + location.search;
if (navigator.share) return navigator.share({ title: document.title, url }).catch(() => {});
try { await navigator.clipboard.writeText(url); b.textContent = "Enlace copiado"; } catch { prompt(T("Copia este enlace:"), url); }
setTimeout(() => { b.textContent = "Compartir"; }, 2500);
});

function dibujar(vista, m) {
try { return vista(m); } catch (e) {
console.error(e);
return `<header class="titulo-pagina banda"><h1>No se pudo mostrar esta página</h1><p class="bajada">Es un error del sitio. <a href="${BASE}">Volver a la portada</a></p></header>`;
}
}

const SITIO = "https://futboltico.pages.dev/";
const RUTAS = [
[/^\/$/, vistaInicio, "inicio"],
[/^\/noticias(?:\/(\w+))?$/, vistaNoticias, "noticias"],
[/^\/tabla(?:\/(acumulada|local|visita))?$/, vistaTabla, "tabla"],
[/^\/partidos\/fechas$/, vistaFechas, "partidos"],
[/^\/partidos\/cuadro$/, vistaCuadro, "partidos"],
[/^\/partidos(?:\/([\w]+))?$/, vistaPartidos, "partidos"],
[/^\/partido\/(\w+)$/, vistaPartido, "partidos", true],
[/^\/calendario$/, vistaCalendario, "partidos"],
[/^\/simulador$/, vistaSimulador, "tabla"],
[/^\/(?:estadisticas|goleadores)$/, vistaGoleo, "estadisticas"],
[/^\/estadisticas\/jugadores$/, vistaStatsJugadores, "estadisticas", true],
[/^\/estadisticas\/equipos$/, vistaStatsEquipos, "estadisticas"],
[/^\/jugador\/(\w+)$/, vistaJugador, "estadisticas", true],
[/^\/historia(?:\/([\w\/-]+))?$/, vistaHistoria, "historia", true],
[/^\/equipos$/, vistaEquipos, "equipos"],
[/^\/equipos\/mapa$/, vistaMapa, "equipos"],
[/^\/equipos\/comparar$/, vistaComparar, "equipos", true],
[/^\/equipo\/(\w+)$/, vistaEquipo, "equipos", datosEquipo],
];

let primera = true, repintar = () => {};
function rutaActual() {
const r = "/" + location.pathname.slice(BASE.length).replace(/(^|\/)index\.html$/, "").replace(/\/+$/, "");
const q = new URLSearchParams(location.search), a = q.get("a"), b = q.get("b");
return r === "/historia/duelos" && a && b ? `${r}/${a}/${b}` : r;
}
function pasarEnlaceViejo() {
if (!location.hash.startsWith("#/")) return;
const v = location.hash.slice(2).replace(/\/+$/, "").replace(/^goleadores$/, "estadisticas");
const p = v.match(/^partido\/(\w+)\/(\w+)$/), d = v.match(/^historia\/duelos\/(\w+)\/(\w+)$/);
history.replaceState(null, "", p ? `${BASE}partido/${p[1]}/#${p[2]}` : d ? rutaDuelo(d[1], d[2]) : BASE + (v ? v + "/" : ""));
}
function ir(url, enlace) {
clearTimeout(esperaY);
history.replaceState({ ...history.state, y: scrollY }, "");
history.pushState({ n: ++MOV.n }, "", url);
router(0, "avanza", enlace);
}
document.addEventListener("click", (ev) => {
const a = ev.target.closest("a[href]");
if (!a || ev.defaultPrevented || ev.button || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey || a.target || a.getAttribute("href").startsWith("#") || a.origin !== location.origin || !a.pathname.startsWith(BASE)) return;
ev.preventDefault();
ir(a.href, a);
});
history.scrollRestoration = "manual";
let esperaY;
addEventListener("scroll", () => { clearTimeout(esperaY); esperaY = setTimeout(() => history.replaceState({ ...history.state, y: scrollY }, ""), 200); }, { passive: true });
addEventListener("popstate", (ev) => {
clearTimeout(esperaY);
pasarEnlaceViejo();
const n = ev.state?.n || 0, sentido = n < MOV.n ? "vuelve" : "avanza";
MOV.n = n;
router(ev.state?.y || 0, ev.hasUAVisualTransition ? "" : sentido); // si el navegador ya animó el gesto, no se anima dos veces
});

function tituloPagina(r, h1) {
const en = IDIOMA === "en", clave = r.slice(1), fija = (en ? PAGINAS_EN : PAGINAS)[clave], [que, id] = clave.split("/");
const tipo = que === "equipo" && !CLUBES[id]?.trofeos ? (en ? "history, squad and matches" : "historia, plantel y partidos") : (en ? DETALLE_EN : DETALLE)[que];  // sin trofeos no hay palmarés
if (!clave) return fija[0];
const igual = que === "jugador" && JUG[id] && Object.values(JUG).filter((j) => j.nombre === JUG[id].nombre).length > 1 ? ` (${EQ[JUG[id].equipo].corto})` : "";
return `${fija ? fija[0] : T(h1) + igual + (tipo ? ": " + tipo : "")} · Fútbol Tico`;
}

function router(y = 0, sentido = "", enlace) {
const h = rutaActual();
let html = noEncontrado(), seccion = "";
for (const [re, vista, nombre, usaHistoria] of RUTAS) {
const m = h.match(re);
if (!m) continue;
html = dibujar(vista, m);
seccion = nombre;
const falta = typeof usaHistoria === "function" ? usaHistoria(m) : usaHistoria && !hist() && cargarHistoria();
if (falta) falta.then(() => MOV.fin).then(() => {
if (rutaActual() !== h) return;
html = dibujar(vista, m);
pintar(false);
if (!y) irAncla(); else if (scrollY < y) scrollTo(0, y);
}, () => {
const aviso = document.getElementById("carga-hist");
if (aviso) aviso.textContent = "No se pudo abrir el archivo histórico. Revisa tu conexión y recarga la página.";
});
break;
}
const pintar = (navega = true) => {
const foco = $app.contains(document.activeElement) ? document.activeElement : null;
const enTitulo = foco?.tagName === "H1", enlace = foco?.getAttribute("href"), pieza = foco?.id;
const cifras = navega ? null : leerCifras();
ponerPagina($app, html);
document.querySelectorAll(".nav a, .barra-movil a, #menu-mas a").forEach((a) => {
const activo = a.dataset.seccion === seccion;
a.classList.toggle("activo", activo);
activo ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
});
document.querySelector(".barra-movil button").classList.toggle("activo", !!document.querySelector("#menu-mas .activo"));
const menu = document.querySelector(".nav"), activo = menu.querySelector(".activo");
if (activo) menu.scrollLeft = activo.offsetLeft - 60;
pintarNoticias();
pintarVivo();
pintarAvisos();
cajasConTeclado();
const h1 = $app.querySelector("h1");
document.title = tituloPagina(seccion ? h : "/?", h1?.textContent.replace(/\s+/g, " ").trim() || "Fútbol Tico");
document.querySelector('link[rel="canonical"]')?.setAttribute("href", SITIO + (IDIOMA === "en" ? "en/" : "") + (h === "/" ? "" : h.slice(1).replace(/^(historia\/duelos)\/.*/, "$1") + "/"));
if (navega) { window.scrollTo(0, y); if (!y) irAncla(); window.dispatchEvent(new Event("cambio-pagina")); }
if (navega) prepararEntradas(primera); else moverCifras(cifras);
indicarTodo();
if (h1) h1.tabIndex = -1;
if ((navega && !primera) || enTitulo) h1?.focus({ preventScroll: true });
else if (pieza && pieza !== "app") document.getElementById(pieza)?.focus({ preventScroll: true });
else if (enlace) [...$app.querySelectorAll("a")].find((a) => a.getAttribute("href") === enlace)?.focus({ preventScroll: true });
};
repintar = () => {
const ruta = RUTAS.find(([re]) => re.test(h));
if (!ruta || rutaActual() !== h) return;
html = dibujar(ruta[1], h.match(ruta[0]));
pintar(false);
};
cambiarPagina(pintar, h, primera ? "" : sentido, enlace);
primera = false;
}

function pintarEdicion() {
const [f, h] = D.actualizado.split(" ");
document.getElementById("edicion").innerHTML = `${esc(D.torneo.nombre)}<br><span>Actualizado ${fechaCorta(f)}, ${h}</span>`;
}
pintarEdicion();
pintarPie();
const cabecera = document.querySelector(".cabecera");
new ResizeObserver(() => document.documentElement.style.setProperty("--alto-cabecera", cabecera.offsetHeight + "px")).observe(cabecera);
document.querySelectorAll('a[href^="."]').forEach((a) => { a.href = a.href; });
pasarEnlaceViejo();
router(history.state?.y || 0);
marcarRed();
revisarNoticias();
seguirPartidos();
