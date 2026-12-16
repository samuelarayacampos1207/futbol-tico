/* Páginas de historia: campeones, récords, torneos desde 2010 y cara a cara.
   Los datos están en js/historia.js, que genera historia.py. */

const navHist = (a) => subnav("historia", [["", "Campeones"], ["records", "Récords"], ["torneos", "Torneos desde 2010"], ["duelos", "Cara a cara"]], a);
const ID_CLUB = { Saprissa: "858", Alajuelense: "2057", Herediano: "862", "Cartaginés": "7239", "Pérez Zeledón": "7234", "San Carlos": "859", Liberia: "9361", Carmelita: "7238", "Universidad de Costa Rica": "7244" };
const eqH = (id) => EQ[id] || { id, nombre: hist().equipos[id], corto: hist().equipos[id], sigla: hist().equipos[id].slice(0, 3).toUpperCase(), color: "#5d6b60", color2: "#e4eada" };
const enlaceEq = (id) => { const e = eqH(id), c = `${escudo(e, "s")}<span>${esc(e.corto)}</span>`; return EQ[id] ? `<a href="${BASE}equipo/${id}/">${c}</a>` : `<span class="sin-enlace">${c}</span>`; };
const clubWiki = (n) => (ID_CLUB[n] ? enlaceEq(ID_CLUB[n]) : `<span class="sin-enlace"><span>${esc(n)}</span></span>`);
const nombreTorneo = (t) => t.replace(/^([AICV])\. /, (_, l) => ({ A: "Apertura ", C: "Clausura ", I: "Invierno ", V: "Verano " }[l]));
const slug = (t) => t.toLowerCase().replace(" ", "-");
const torneoActual = DATOS.torneo.nombre.replace("Torneo de ", "");
const WIKI_NOTA = `Fuente: <a href="https://es.wikipedia.org/wiki/Primera_Divisi%C3%B3n_de_Costa_Rica" rel="noopener">Wikipedia en español</a>, licencia <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es" rel="noopener">CC BY-SA 4.0</a>.`;

/* Partidos históricos; el torneo en curso sale de js/datos.js, que se actualiza cada 2 horas. */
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

/* ---------- campeones ---------- */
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

/* ---------- récords ---------- */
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

/* ---------- torneos ---------- */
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

/* ---------- cara a cara ---------- */
const rutaDuelo = (a, b) => `${BASE}historia/duelos/?a=${a}&b=${b}`;
/* Victorias, empates y goles entre dos equipos, vistos desde el equipo a */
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

/* Resumen histórico en la página de cada equipo */
function historiaEquipo(id) {
  if (!hist()) return "";
  const club = Object.keys(ID_CLUB).find((k) => ID_CLUB[k] === id), tit = hist().palmares.campeones.filter((c) => c.campeon === club);
  const ps = partidosHist().filter((p) => p.local === id || p.visita === id), g = { G: 0, E: 0, P: 0 };
  if (!ps.length) return "";
  ps.forEach((p) => { const d = (p.gl - p.gv) * (p.local === id ? 1 : -1); g[d > 0 ? "G" : d < 0 ? "P" : "E"]++; });
  return `<h2 class="seccion">Historia <a href="${rutaDuelo(id, id === "858" ? "2057" : "858")}">Cara a cara</a></h2>
    <p class="resumen-h">${tit.length ? `<strong>${plural(tit.length, "título", "títulos")}</strong> de liga, el último en ${esc(nombreTorneo(tit[tit.length - 1].torneo))}. ` : ""}Desde ${ps[0].fecha.slice(0, 4)} suma ${g.G} victorias, ${g.E} empates y ${g.P} derrotas en ${ps.length} partidos registrados.</p>`;
}
