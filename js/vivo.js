/* Partidos en vivo: la página consulta a ESPN directamente mientras haya un partido en juego.
   Solo pregunta cuando toca (desde 75 min antes hasta que termina) y con la pestaña visible.
   Los datos nuevos se escriben sobre PARTIDOS, así todas las vistas muestran lo mismo. */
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

/* ---------- traducir lo que manda ESPN ---------- */
/* Igual que MOTIVOS en actualizar.py */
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

/* El equipo del evento es siempre el que suma el gol, también en los autogoles */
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

/* ---------- aplicar a nuestros partidos ---------- */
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
  // Si todo viene en cero es que la fuente no lleva la cuenta: mejor no mostrarlo
  const filas = STATS.map(([n, k]) => ({ k, l: val(p.local, n), v: val(p.visita, n) })).filter((x) => x.l != null && x.v != null);
  p.stats = filas.some((x) => x.l + x.v > 0) ? filas : null;
}

/* ---------- ciclo de consulta ---------- */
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

/* ---------- lo que se ve ---------- */
const listaGoles = (p, lado) => p.eventos.filter((e) => e.tipo === "gol" && e.equipo === lado)
  .map((e) => `<li>${enlaceJ(e.jugador, apellido(JUG[e.jugador]))} ${esc(e.min)}${e.penal ? " (p)" : ""}${e.autogol ? " (AG)" : ""}</li>`).join("");
const relojHTML = (p) => `<span class="en-vivo"><i></i><span data-reloj="${p.id}">${esc(p.reloj || "En vivo")}</span></span>`;

/* Partido terminado: js/estadisticas-partidos.js (Highlightly). En vivo: ESPN, si las publica. */
const GRUPOS = [
  ["Posesión", [["pos", "Posesión", "%"]]],
  ["Ataque", [["tiros", "Tiros"], ["arco", "Tiros al arco"], ["fuera", "Tiros desviados"], ["bloq", "Tiros bloqueados"], ["esq", "Tiros de esquina"], ["ata", "Ataques"], ["tl", "Tiros libres"], ["fj", "Fueras de juego"], ["ataj", "Paradas"]]],
  ["Disciplina", [["fal", "Faltas"], ["am", "Tarjetas amarillas"], ["ro", "Tarjetas rojas"]]],
];
function statsFinal(p) {
  const e = fin(p) && typeof ESTADISTICAS !== "undefined" && ESTADISTICAS[p.id];
  if (!e || !e.l) return null;
  // Si ESPN dio las tarjetas, se cuentan esas para que coincidan con el minuto a minuto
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
/* Dos barras enfrentadas: cada una crece desde el centro según su parte del total */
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

/* Resumen en video: el robot de noticias lo busca en el canal de FUTV */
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
