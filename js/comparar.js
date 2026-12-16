/* Mapa de los clubes y comparación de dos equipos. El contorno está en js/mapa.js y la ciudad de cada club, en clubes/*.json */
const navEquipos = (a) => subnav("equipos", [["", "Galería"], ["mapa", "Mapa"], ["comparar", "Comparar"]], a);

/* El Valle Central reúne seis clubes en pocos kilómetros: va aparte, ampliado */
const VALLE = [-84.36, -83.87, 9.83, 10.10];
function vistaMapa() {
  const conLugar = D.equipos.filter((e) => CLUBES[e.id]?.coord), dentro = ([lat, lon]) => lon > VALLE[0] && lon < VALLE[1] && lat > VALLE[2] && lat < VALLE[3];
  const ubicar = ([o, e, s, n], [lat, lon]) => `left:${((lon - o) / (e - o) * 100).toFixed(1)}%;top:${((n - lat) / (n - s) * 100).toFixed(1)}%`;
  const punto = (lim, es) => {
    const c = CLUBES[es[0].id];
    // el nombre va arriba en las ciudades que tienen otra muy cerca por debajo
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

/* ---------- comparar ---------- */
function vistaComparar() {
  const q = new URLSearchParams(location.search), lista = clubes();
  if (!lista.length) return noEncontrado();
  const a = EQ[q.get("a")] || EQ[miEquipo()] || lista[0], b = EQ[q.get("b")] && q.get("b") !== a.id ? EQ[q.get("b")] : lista.find((e) => e !== a);
  const elegir = (id, e, otro, t) => `<label>${t} <select id="${id}">${D.equipos.slice().sort((x, y) => x.corto.localeCompare(y.corto, "es")).map((x) => `<option value="${x.id}" ${x === e ? "selected" : ""} ${x === otro ? "disabled" : ""}>${esc(x.corto)}</option>`).join("")}</select></label>`;
  const s = Object.fromEntries(statsEquipos().map((x) => [x.equipo, x])), A = s[a.id], B = s[b.id], ca = CLUBES[a.id] || {}, cb = CLUBES[b.id] || {};
  /* mejor: 1 gana el número mayor, -1 el menor, 0 no se compara */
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
