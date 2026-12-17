/* Buscador del encabezado: equipos, jugadores, partidos, secciones y noticias. Se abre con el botón, con «/» o con Ctrl+K.
   Busca en los datos que la página ya tiene: no consulta nada por internet. */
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
