/* Próximos partidos: cuenta regresiva y avisos (suspendido, aplazado, cancelado, retrasado, en duda).
   Un aviso sale de dos sitios: el estado que publica ESPN y, como suele tardar, lo que informan
   los medios (lo calcula noticias.py y viene en noticias.json como "avisos").
   Las vistas dejan huecos con data-cuenta, data-hora, data-falta, data-canal y data-agendar; pintarCuentas() los llena y los mantiene al día. */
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
  // y, de primero, lo último que nombra a los dos equipos: la noticia puede haber cambiado desde el aviso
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

/* ---------- dónde verlo ---------- */
/* El canal de un partido por jugarse o en juego: lo escrito a mano en js/canales.js, si no lo que publicó
   la prensa (noticias.json) y si no el habitual del equipo de casa, que sale como "por confirmar".
   No sale nada si el partido está suspendido o si los medios no coinciden. */
function canalesDe(p, aviso) {
  if (fin(p) || CORTES.includes(aviso?.tipo)) return null;
  const C = typeof CANALES === "undefined" ? {} : CANALES;
  const sirve = (c) => c && c.fecha === p.fecha && (c.dudoso || (Array.isArray(c.canales) && c.canales.length));
  const c = [C.partidos?.[p.id], NOT.datos?.canales?.[p.id]].find(sirve);
  if (c) return c.dudoso ? null : c;
  const suyo = Object.keys(C.habitual || {}).find((k) => C.habitual[k].includes(EQ[p.local].corto));
  return suyo ? { canales: [suyo], habitual: true } : null;
}
/* "corto": solo el nombre, para las filas. "fuente": además, el enlace a la página que lo confirmó */
function canalHTML(c, modo) {
  if (!c) return "";
  const nombres = c.canales.map((x) => `<b translate="no">${esc(x)}</b>`).join(", ") + (c.habitual ? ` <small>por confirmar</small>` : "");
  if (modo === "corto") return `<span class="oculto">Dónde ver:</span> ${nombres}`;
  return `<span>Dónde ver:</span> ${nombres}${modo === "fuente" && /^https?:\/\//.test(c.fuente || "") ? ` <a href="${esc(c.fuente)}" target="_blank" rel="noopener">Fuente</a>` : ""}`;
}

/* ---------- cuenta regresiva ---------- */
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

/* ---------- tarjetas de la portada ---------- */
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

/* ---------- menú del celular y pie ---------- */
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
/* D.actualizado ya viene en hora de Costa Rica */
function pintarPie() {
  const [f, h] = D.actualizado.split(" ");
  document.getElementById("pie-clubes").innerHTML = clubes().map((e) => `<li><a href="${BASE}equipo/${e.id}/">${esc(e.corto)}</a></li>`).join("");
  document.getElementById("pie-fuente").textContent = `Datos actualizados el ${f.split("-").reverse().join("/")}, ${h}`;
}
