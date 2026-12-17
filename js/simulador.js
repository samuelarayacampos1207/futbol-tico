/* Simulador «¿Y si…?»: el visitante pone marcadores a los partidos que faltan y ve qué pasaría.
   Con la final pendiente calcula el global; con jornadas pendientes, la tabla. No guarda ni envía nada. */
const SIM = {}; // id del partido -> [goles del local, goles de la visita]
let rondaSim = "";
const porSimular = () => PARTIDOS.filter((p) => !fin(p) && !(p.estado === "suspendido" && p.motivo === "cancelado")).sort(porFecha);
/* Un partido en vivo empieza con el marcador que lleva */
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

/* ---------- series: el global con lo jugado y lo simulado ---------- */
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

/* ---------- tabla: puntos, diferencia de goles y goles a favor ---------- */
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
  // a igualdad de todo, se respeta el orden de la tabla real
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
  // «Borrar» y «Empezar de nuevo» desaparecen al usarlos: el foco pasa a un lugar útil
  if (paso === "borrar") document.getElementById(`s-${id}-0-mas`)?.focus();
  if (id === "todo") document.querySelector("main h1").focus();
});
document.addEventListener("change", (ev) => { if (ev.target.id === "f-sim") { rondaSim = ev.target.value; repintar(); } });
