/* Movimiento: cambio de página, piezas que viajan, números que ruedan, entradas e indicadores.
   Todo con lo que ya trae el navegador (View Transitions, Web Animations y CSS): sin librerías.
   Si el navegador no lo tiene o la persona pide menos movimiento, la página cambia igual, sin animar.
   Las duraciones y las curvas están en css/movimiento.css.
   Llega aparte y después de mostrar la página (generar_paginas.py): mientras tanto, todo cambia sin animar. */
Object.assign(MOV, { ruta: rutaActual(), turno: 0 });
const seMueve = () => document.visibilityState === "visible" && !quieto.matches;
const despues = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f, 300));
const FICHA = /^\/(equipo|jugador|partido)\/\w+$/;

/* ---------- piezas que viajan ----------
   De una tarjeta al encabezado de su ficha, y de vuelta: el escudo, la foto o el marcador completo */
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
/* El enlace a esa ficha que se está viendo. Si hay varios, el que lleva la pieza */
const enlaceA = (ruta) => [...$app.querySelectorAll("a[href]")].filter((a) => a.pathname === BASE + ruta.slice(1) + "/" && enPantalla(a))
  .find((a) => Object.values(piezasEnlace(a, ruta)).some(Boolean));
function nombrar(piezas) {
  document.querySelectorAll("[data-viaja]").forEach((el) => { el.style.viewTransitionName = ""; delete el.dataset.viaja; });
  Object.entries(piezas).forEach(([nombre, el]) => { if (el && enPantalla(el)) { el.style.viewTransitionName = nombre; el.dataset.viaja = ""; } });
}
/* Mientras baja el escudo grande, se ve el pequeño, que ya está en el navegador */
function prestarImagen(destino, origen) {
  if (destino?.tagName !== "IMG" || origen?.tagName !== "IMG" || destino.complete) return;
  destino.style.background = `center / contain no-repeat url("${origen.currentSrc || origen.src}")`;
  destino.loading = "eager";
  destino.addEventListener("load", () => { destino.style.background = ""; }, { once: true });
}

/* ---------- cambio de página ---------- */
function cambiarPagina(pintar, ruta, sentido, enlace) {
  const antes = MOV.ruta, turno = ++MOV.turno, raiz = document.documentElement;
  MOV.ruta = ruta;
  if (!document.startViewTransition || !seMueve() || !sentido) { pintar(); return; }
  /* Se vuelve a la lista, o se avanza a una ficha */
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

/* ---------- modo claro y oscuro: un círculo que crece desde el botón ---------- */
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

/* ---------- números que ruedan ----------
   El número de verdad no cambia nunca; encima rueda una tira del 0 a su cifra, solo con transform */
const CIFRAS = ".tabla .pts, .cifras dd, .tt-n, .lider-goleo .cifra, .marcas-eq dd:not(.quienes), .goleo-lista b, .mio-caja b";
function rodar(el) {
  const texto = el.firstChild;
  if (texto?.nodeType !== 3 || !/^\s*\d{1,4}\s*$/.test(texto.data)) return;
  const original = texto.data, caja = document.createElement("span");
  caja.innerHTML = [...original.trim()].map((d) => `<span class="rueda" style="--n:${d}">${d}</span>`).join("");
  texto.replaceWith(caja);
  setTimeout(() => caja.replaceWith(original), 700);
}

/* ---------- tarjetas y filas que entran ---------- */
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
/* La primera página ya viene escrita: lo que se está leyendo no se esconde para animarlo, solo lo de más abajo */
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

/* ---------- marcador en vivo: el gol nuevo empuja al número anterior ---------- */
function leerCifras() {
  return Object.fromEntries([...$app.querySelectorAll("[data-cifra]")].map((el) => [el.dataset.cifra, [...el.childNodes].map((n) => n.textContent)]));
}
function moverCifras(antes) {
  if (!antes || !seMueve()) return;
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

/* ---------- indicador que se desliza bajo el menú ---------- */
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
/* La primera página ya está dibujada: se prepara lo de abajo cuando el navegador quede libre */
despues(() => { prepararEntradas(true); indicarTodo(); });
