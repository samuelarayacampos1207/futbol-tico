/* Estadísticas y ficha de jugador. Usa las utilidades de app.js.
   js/historia.js pesa más que el resto, así que solo se descarga cuando hace falta. */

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

/* ---------- cálculos del torneo ---------- */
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
/* Tarjetas de un equipo en un partido: del minuto a minuto de ESPN o, si falta, de Highlightly. null si ninguna las dio */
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

/* ---------- lo que hace cada jugador (Highlightly) ----------
   El robot suma los partidos en js/estadisticas-jugadores.js. Solo se enseña lo que la fuente trae. */
const DJ = typeof ESTADISTICAS_JUG === "undefined" ? { partidos: 0, equipos: {}, con: {}, jugadores: [] } : ESTADISTICAS_JUG;
const DJ_ID = Object.fromEntries(DJ.jugadores.filter((x) => x.id).map((x) => [x.id, x]));
/* En el sitio real no se enseña hasta revisar los datos: para publicarlo, true */
const MOSTRAR_JUGADORES = false;
const verDJ = () => (MOSTRAR_JUGADORES || enLocal) && DJ.partidos > 0;
const hayDJ = (k) => verDJ() && (DJ.con[k] || 0) > 0;
const LIDERES = [["as", "Asistencias"], ["ga", "Goles y asistencias"], ["mi", "Minutos"], ["pa", "Paradas"], ["ta", "Tiros al arco"], ["pc", "Pases clave"], ["re", "Regates"], ["en", "Entradas"], ["in", "Intercepciones"], ["dg", "Duelos ganados"]];
const notaDJ = () => `Datos de Highlightly en ${DJ.partidos} de los ${jugados().length} partidos, con eliminatorias. Son cifras mínimas: de los demás partidos la fuente no tiene el detalle.`;
/* Goles (de toda la fuente) más asistencias (donde las hay); solo si la fuente trae asistencias */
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

/* ---------- juego de cada equipo, por partido (Highlightly) ---------- */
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

/* ---------- tablas que se ordenan ---------- */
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

/* ---------- goleo ---------- */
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

/* ---------- jugadores ---------- */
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

/* ---------- equipos ---------- */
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
/* En la página del equipo */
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

/* ---------- ficha de jugador ---------- */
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

/* Su torneo en números: solo lo que la fuente trae y tiene sentido para su puesto */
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
