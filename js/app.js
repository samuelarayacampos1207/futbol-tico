/* Fútbol Tico: dibuja el sitio a partir de DATOS (js/datos.js, generado por actualizar.py).

   El sitio carga todo en dos archivos, js/todo-datos.js y js/todo.js, que une generar_paginas.py (JS_DATOS y JS_CODIGO).
   Al cambiar una parte hay que ejecutar `py generar_paginas.py`. Todas comparten el ámbito global; el orden:
   1. idioma.js           T, region. Necesita la cabecera ya escrita: pone idioma y tema al cargar.
   2. datos.js            DATOS. vistas-historia.js lo lee al cargar.
   3. fotos.js            FOTOS; estadisticas-partidos.js  ESTADISTICAS
   4. estadisticas.js     hist, cargarHistoria, enlaceJ, pais, vistaGoleo, vistaStatsJugadores, vistaStatsEquipos, vistaJugador
   5. vistas-historia.js  eqH, cuentaDuelo, vistaHistoria
   6. noticias.js         bloqueNoticias, huecoCarrusel, pintarNoticias, revisarNoticias, vistaNoticias
   7. vivo.js             listaGoles, relojHTML, statsHTML, pintarVivo, seguirPartidos
   8. agenda.js           avisoDe, proximosPartidos, tarjetaProximo, pintarCuentas, pintarPie
   9. clubes.js           CLUBES, lo genera generar_paginas.py; equipos.js: vistaEquipos, vistaEquipo, datosEquipo, irAncla
   10. comparar.js, mi-equipo.js, buscar.js, instalar.js: mapa y comparación, equipo favorito, buscador, aplicación y avisos;
       movimiento.js: cambio de página, piezas que viajan, números e indicadores
   11. app.js             siempre el último: RUTAS necesita todas las vistas y router() dibuja al cargar.
   Del 4 al 9 usan funciones de app.js (esc, EQ, tabla…), pero solo después de cargar, así que entre ellos el orden es libre. */

const D = DATOS;
/* Lo comparte con js/movimiento.js, que llega después */
var MOV = { n: history.state?.n || 0, fin: null };
const animar = (n, ...xs) => window[n]?.(...xs);
const $app = document.getElementById("app");
const EQ = Object.fromEntries(D.equipos.map((e) => [e.id, e]));
const JUG = D.jugadores;
const PARTIDOS = D.partidos;
const POS_NOMBRE = { POR: "Porteros", DEF: "Defensas", MED: "Mediocampistas", DEL: "Delanteros" };
const ORDEN_POS = { POR: 0, DEF: 1, MED: 2, DEL: 3 };

/* ---------- utilidades ---------- */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
/* Enlaces e imágenes que llegan de fuera: solo http y https. El resto (javascript:, data:…) queda en "#" */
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
/* Contraste WCAG entre dos colores "#rrggbb" */
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const luz = (hex) => rgb(hex).map((v) => v / 255).map((v) => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
const contraste = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
/* El color del club, aclarado u oscurecido lo justo para distinguirse del fondo (3 a 1).
   Si el principal es casi igual al fondo, se usa el segundo. */
/* Los colores viven en css/estilos.css; aquí solo se leen */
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

/* ---------- rondas: jornadas, semifinales y final ---------- */
const NOMBRE_FASE = { semifinal: "Semifinales", final: "Final", granfinal: "Gran final", cuartos: "Cuartos de final" };
/* ESPN llama "final" a las dos. La primera sale de las semifinales; si la gana un club que no es el líder de la fase regular, se juega la gran final contra él */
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
/* Entre torneos puede no haber partidos ni tabla */
const sinPartidos = () => `<p class="nota">Aún no hay partidos de este torneo.</p>`;

/* Series de eliminación (ida y vuelta) */
function series(fase) {
  const grupos = {};
  PARTIDOS.filter((p) => p.fase === fase).sort((a, b) => a.fecha.localeCompare(b.fecha)).forEach((p) => {
    const k = [p.local, p.visita].sort().join("|");
    (grupos[k] ||= []).push(p);
  });
  // Si los dos mismos equipos juegan la final y la gran final, son dos series de dos partidos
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
    // Si la final la juega el que perdió la semifinal en la cancha, hubo una decisión del torneo: manda la final
    if (fase === "semifinal" && ganador) {
      const pasa = [a, b].filter((id) => PARTIDOS.some((p) => p.fase === "final" && (p.local === id || p.visita === id)));
      if (pasa.length === 1 && pasa[0] !== ganador) { ganador = pasa[0]; enMesa = true; }
    }
    return { partidos: ps, a, b, global: g, ganador, nota, enMesa };
  });
}

/* ---------- cálculos ---------- */
function forma(eqId, n = 5) {
  return delEquipo(eqId).filter(fin).sort((a, b) => a.fecha.localeCompare(b.fecha)).slice(-n).map((p) => resultado(p, eqId));
}
function resultado(p, eqId) {
  const a = p.local === eqId ? p.golesLocal : p.golesVisita, b = p.local === eqId ? p.golesVisita : p.golesLocal;
  return a > b ? "G" : a < b ? "P" : "E";
}
/* La tabla de la fuente y, encima, los partidos en juego o recién terminados que todavía no cuenta: así se mueve en vivo */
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
/* Probabilidades calculadas por probabilidades.py: "desc" en la acumulada y "clas" en la del torneo, si falta jugar */
const porcentaje = (v) => (v === 0 ? "0%" : v < 1 ? "<1%" : v > 99 && v < 100 ? ">99%" : Math.round(v) + "%");
function columnaProb(tipo) {
  const k = tipo === "acumulada" ? "desc" : tipo ? "" : "clas";
  return k && Object.values(PROBABILIDADES.clubes).some((x) => k in x) ? k : "";
}
const notaProb = (tipo) => (columnaProb(tipo) ? `<details class="metodo"><summary>${tipo ? "Cómo se calcula el riesgo de descender" : "Cómo se calcula la probabilidad de clasificar"}</summary>
  <p><span>Una computadora juega 10 000 veces los partidos que faltan y cuenta en cuántas queda cada club en esa posición.</span> <span>Los goles salen al azar, según lo que cada equipo ha anotado y recibido en la temporada y la ventaja de jugar en casa.</span> ${PROBABILIDADES.supone && tipo ? "<span>Del Clausura supone el formato: todos contra todos, en casa y fuera.</span> " : ""}<span>No cuenta lesiones ni fichajes: es una estimación, no un pronóstico.</span></p></details>` : "");
/* Partidos con un marcador oficial distinto al de la cancha (js/reglamento.js) */
const RESUELTOS = REGLAMENTO.resueltos;
/* Orden del reglamento: puntos, sanciones, diferencia de gol y goles a favor. Lo mismo hace generar_paginas.py */
const ordenar = (filas) => filas.map((r) => ({ ...r, dg: r.gf - r.gc, eq: EQ[r.equipo], sancion: REGLAMENTO.sancionados.includes(r.equipo) }))
  .sort((a, b) => b.pts - a.pts || a.sancion - b.sancion || b.dg - a.dg || b.gf - a.gf || a.eq.corto.localeCompare(b.eq.corto)).map((r, i) => ({ ...r, pos: i + 1 }));
const CUENTAS = ["pj", "pg", "pe", "pp", "gf", "gc", "pts"];
/* Los dos torneos de la temporada: D.anterior es la tabla del Apertura cuando ya se juega el Clausura */
const tablaAcumulada = () => ordenar(tabla().map((r) => {
  const otra = D.anterior?.find((x) => x.equipo === r.equipo);
  return { equipo: r.equipo, ...Object.fromEntries(CUENTAS.map((k) => [k, r[k] + (otra?.[k] || 0)])) };
}));
/* Solo lo hecho en casa ("local") o fuera ("visita"), en la fase regular */
function tablaDe(lado) {
  const s = Object.fromEntries(D.tabla.map((r) => [r.equipo, { equipo: r.equipo, ...Object.fromEntries(CUENTAS.map((k) => [k, 0])) }]));
  PARTIDOS.filter((p) => conMarcador(p) && p.fase === "regular" && s[p[lado]]).forEach((p) => {
    const m = RESUELTOS[p.id]?.marcador || [p.golesLocal, p.golesVisita], [a, b] = lado === "local" ? m : [m[1], m[0]];
    sumarPartido(s[p[lado]], a, b);
  });
  return ordenar(Object.values(s));
}
/* Los clubes en el orden de la tabla o, si aún no hay tabla, en el de la fuente */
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

/* ---------- piezas ---------- */
const siglaHTML = (e, tam) => `<span class="escudo ${tam}" style="${varsEquipo(e)}" aria-hidden="true">${esc(e.sigla)}</span>`;
function escudo(e, tam = "") {
  if (e.sinEscudo) return siglaHTML(e, tam);
  const px = { s: 60, l: 120, xl: 340, xxl: 340 }[tam] || 80;
  return `<img class="escudo ${tam}" src="https://a.espncdn.com/combiner/i?img=/i/teamlogos/soccer/500/${e.id}.png&w=${px}&h=${px}" alt="" title="${esc(e.nombre)}" data-club="${e.id}" data-tam="${tam}" ${tam === "xl" ? "" : 'loading="lazy"'}>`;
}

/* Camiseta con los colores del club, para quien no tiene foto */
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
/* Si una imagen externa falla, se cambia por la sigla del club o la camiseta */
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

/* En el celular las tablas enseñan lo esencial; un botón muestra el resto (clases .m y .gep) y la columna del equipo queda fija */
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
/* tipo: "" es la tabla del torneo, con la zona de clasificación; "acumulada" marca la de descenso; "local" y "visita", ninguna */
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

/* ---------- PORTADA ---------- */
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

/* La tabla ya no cambia cuando se jugó la última fecha de la fase regular */
const tituloTabla = () => (PARTIDOS.some((p) => p.fase === "regular") && PARTIDOS.every((p) => p.fase !== "regular" || fin(p)) ? "Así quedó la tabla" : "Así va la tabla");

/* Qué está en juego en la final o en la gran final */
function enJuegoFinal(f, gran) {
  const n = (id) => esc(EQ[id].corto), lider = tabla()[0]?.equipo, torneo = esc(D.torneo.nombre.replace("Torneo de ", ""));
  if (f.ganador && (gran || f.ganador === lider)) return `${n(f.ganador)}, campeón del ${torneo}`;
  if (gran) return `${n(f.a)} y ${n(f.b)} se juegan el título`;
  if (!lider) return `${n(f.a)} y ${n(f.b)} se juegan la final`;
  if (f.ganador) return `${n(f.ganador)} jugará la gran final contra ${n(lider)}`;
  return [f.a, f.b].includes(lider) ? `Si gana ${n(lider)}, es campeón` : `El ganador jugará la gran final contra ${n(lider)}`;
}

/* Orden de la portada: 1) lo que se juega o lo que viene, 2) la tabla, 3) las noticias, 4) lo demás */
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

/* ---------- TABLA ---------- */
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

/* ---------- PARTIDOS ---------- */
const navPartidos = (a) => subnav("partidos", [["", "Por jornada"], ["fechas", "Por fecha"], ["cuadro", "Fase final"]], a);
let clubFechas = null;
/* Todos los partidos en orden, con filtro por equipo */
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

/* Semifinales, final y gran final en un cuadro */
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

/* ---------- PARTIDO ---------- */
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

/* Línea del partido: los goles en su minuto, de 0 a 90 (o 120). Solo si la fuente dio el minuto de todos.
   Es un dibujo: la lista de goles del encabezado dice lo mismo en texto. */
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

/* Los dos colores de un partido. Si se parecen, la visita usa su segundo color y, si tampoco sirve, gris o tinta */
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

/* ---------- pestañas del partido ---------- */
const PESTANAS = [["resumen", "Resumen"], ["estadisticas", "Estadísticas"], ["alineaciones", "Alineaciones"]];
const pestanaActual = () => { const t = location.hash.slice(1); return PESTANAS.some(([k]) => k === t) ? t : "resumen"; };
/* Cambia de pestaña sin volver a dibujar la página. La dirección queda lista para compartir */
function abrirPestana(k, foco) {
  document.querySelectorAll('[role="tab"]').forEach((b) => {
    const si = b.dataset.pestana === k;
    b.setAttribute("aria-selected", si);
    b.tabIndex = si ? 0 : -1;
    document.getElementById(b.getAttribute("aria-controls")).hidden = !si;
    if (si && foco) b.focus({ preventScroll: true });
  });
  animar("indicarTodo");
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

/* Nombres de los dos equipos con su color: encabeza la cronología y las estadísticas */
const rivalesHTML = (p) => `<div class="rivales"><span>${esc(EQ[p.local].corto)}</span><span>${esc(EQ[p.visita].corto)}</span></div>`;

const resueltoHTML = (p) => (RESUELTOS[p.id] ? `<div class="aviso resuelto"><p><strong>Resultado oficial</strong> <span>${RESUELTOS[p.id].texto}</span> <a href="${RESUELTOS[p.id].url}" target="_blank" rel="noopener">Ver la resolución</a></p></div>` : "");

/* Lo que la fuente no dio de este partido */
function faltantes(p) {
  if (!fin(p)) return "";
  const goles = p.eventos.filter((e) => e.tipo === "gol").length, sin = p.golesLocal + p.golesVisita - goles;
  return [sin > 0 ? (sin === 1 ? "La fuente no dio el autor de un gol." : `La fuente no dio el autor de ${sin} goles.`) : "",
    p.alineaciones || p.eventos.some((e) => e.tipo !== "gol") ? "" : "La fuente no publicó las tarjetas ni los cambios de este partido."].filter(Boolean).map((t) => `<p class="nota">${t}</p>`).join("");
}
/* Frente a frente: los partidos anteriores entre los dos, desde 2010 */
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
/* En semifinales y final: cómo va o cómo terminó la serie */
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
  // Los paneles van sueltos en la página, no dentro de otra caja: así ponerPagina puede conservar el recuadro de Sofascore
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
/* Una tabla más ancha que la pantalla y sin enlaces dentro también se recorre con el teclado */
function cajasConTeclado() {
  $app.querySelectorAll(".desliza").forEach((c) => {
    const hace = c.scrollWidth > c.clientWidth && !c.querySelector("a, button");
    if (!hace) return c.removeAttribute("tabindex");
    Object.assign(c, { tabIndex: 0 });
    c.setAttribute("role", "region");
    c.setAttribute("aria-label", T("Tabla que se desliza"));
  });
}
/* Comparte la página abierta con el menú del teléfono; en una computadora copia el enlace */
const botonCompartir = () => `<p class="compartir"><button type="button" class="enlace" data-compartir>Compartir</button></p>`;
document.addEventListener("click", async (ev) => {
  const b = ev.target.closest("[data-compartir]");
  if (!b) return;
  const url = SITIO + location.pathname.slice(RAIZ.length) + location.search;
  if (navigator.share) return navigator.share({ title: document.title, url }).catch(() => {});
  try { await navigator.clipboard.writeText(url); b.textContent = "Enlace copiado"; } catch { prompt(T("Copia este enlace:"), url); }
  setTimeout(() => { b.textContent = "Compartir"; }, 2500);
});

/* Si una vista falla al dibujarse, queda registrado y se muestra un aviso en lugar de una página en blanco */
function dibujar(vista, m) {
  try { return vista(m); } catch (e) {
    console.error(e);
    return `<header class="titulo-pagina banda"><h1>No se pudo mostrar esta página</h1><p class="bajada">Es un error del sitio. <a href="${BASE}">Volver a la portada</a></p></header>`;
  }
}

/* ---------- navegación ---------- */
/* El cuarto valor indica que la página usa js/historia.js: se pinta de una vez y se completa al llegar.
   Si es una función, devuelve la promesa de lo que falta, o nada. */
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
/* Página abierta, sin la carpeta del sitio ni la barra final: "/", "/tabla", "/partido/123"… */
function rutaActual() {
  const r = "/" + location.pathname.slice(BASE.length).replace(/(^|\/)index\.html$/, "").replace(/\/+$/, "");
  const q = new URLSearchParams(location.search), a = q.get("a"), b = q.get("b");
  return r === "/historia/duelos" && a && b ? `${r}/${a}/${b}` : r;
}
/* Los enlaces viejos (#/tabla, #/partido/123/estadisticas…) siguen funcionando: se cambian por la dirección nueva */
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
/* Cambia de página sin recargar. Con Ctrl, rueda del mouse o «abrir en otra pestaña», el navegador hace lo suyo */
document.addEventListener("click", (ev) => {
  const a = ev.target.closest("a[href]");
  if (!a || ev.defaultPrevented || ev.button || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey || a.target || a.getAttribute("href").startsWith("#") || a.origin !== location.origin || !a.pathname.startsWith(BASE)) return;
  ev.preventDefault();
  ir(a.href, a);
});
/* Atrás y Adelante vuelven al mismo punto de la página */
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

/* Título de la pestaña: el mismo que escribe generar_paginas.py */
function tituloPagina(r, h1) {
  const en = IDIOMA === "en", clave = r.slice(1), fija = (en ? PAGINAS_EN : PAGINAS)[clave], [que, id] = clave.split("/");
  const tipo = que === "equipo" && !CLUBES[id]?.trofeos ? (en ? "history, squad and matches" : "historia, plantel y partidos") : (en ? DETALLE_EN : DETALLE)[que];  // sin trofeos no hay palmarés
  if (!clave) return fija[0];
  // dos jugadores con el mismo nombre se distinguen por su club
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
    /* Si llega a media transición, espera: volver a dibujar la cortaría */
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
  /* navega: cambio de página. Si no, es la misma con datos nuevos: no se mueve y el foco vuelve a donde estaba */
  const pintar = (navega = true) => {
    const foco = $app.contains(document.activeElement) ? document.activeElement : null;
    const enTitulo = foco?.tagName === "H1", enlace = foco?.getAttribute("href"), pieza = foco?.id;
    const cifras = navega ? null : animar("leerCifras");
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
    if (!navega) animar("moverCifras", cifras);
    if (!primera) { if (navega) animar("prepararEntradas", false); animar("indicarTodo"); }
    if (h1) h1.tabIndex = -1;
    if ((navega && !primera) || enTitulo) h1?.focus({ preventScroll: true });
    else if (pieza && pieza !== "app") document.getElementById(pieza)?.focus({ preventScroll: true });
    else if (enlace) [...$app.querySelectorAll("a")].find((a) => a.getAttribute("href") === enlace)?.focus({ preventScroll: true });
  };
  /* Vuelve a dibujar la misma página con datos nuevos */
  repintar = () => {
    const ruta = RUTAS.find(([re]) => re.test(h));
    if (!ruta || rutaActual() !== h) return;
    html = dibujar(ruta[1], h.match(ruta[0]));
    pintar(false);
  };
  if (window.cambiarPagina) cambiarPagina(pintar, h, primera ? "" : sentido, enlace);
  else pintar();
  primera = false;
}

/* D.actualizado ya viene en hora de Costa Rica (HORA_CR en actualizar.py): se muestra tal cual, sin convertir */
function pintarEdicion() {
  const [f, h] = D.actualizado.split(" ");
  document.getElementById("edicion").innerHTML = `${esc(D.torneo.nombre)}<br><span>Actualizado ${fechaCorta(f)}, ${h}</span>`;
}
pintarEdicion();
pintarPie();
const cabecera = document.querySelector(".cabecera");
new ResizeObserver(() => document.documentElement.style.setProperty("--alto-cabecera", cabecera.offsetHeight + "px")).observe(cabecera);
/* El menú y el pie vienen con enlaces relativos a la página que se abrió: se fijan antes de cambiar de dirección */
document.querySelectorAll('a[href^="."]').forEach((a) => { a.href = a.href; });
pasarEnlaceViejo();
router(history.state?.y || 0);
marcarRed();
revisarNoticias();
seguirPartidos();
