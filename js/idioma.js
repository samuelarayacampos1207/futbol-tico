/* Idioma (español o inglés) y modo claro u oscuro.
   El sitio se escribe en español. En inglés, cada texto que aparece en la página se busca en js/frases.js:
   primero en FRASES (texto exacto) y después en REGLAS (textos con números o nombres).
   Lo que no está en ninguna lista se queda en español: nombres propios y titulares de prensa. */
/* RAIZ: carpeta del sitio, de donde salen los archivos. BASE: de donde parten los enlaces; en inglés todo está bajo /en/ */
const RAIZ = new URL("..", document.currentScript.src).pathname;
const IDIOMA = /^en(\/|$)/.test(location.pathname.slice(RAIZ.length)) ? "en" : "es";
const BASE = RAIZ + (IDIOMA === "en" ? "en/" : "");
const guardado = { leer: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, poner: (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } } };
const region = () => (IDIOMA === "en" ? "en-US" : "es-CR");

/* Devuelve el texto en el idioma elegido */
function T(s) {
  if (IDIOMA === "es") return s;
  const t = s.replace(/\s+/g, " ").trim();
  if (!t) return s;
  let r = Object.hasOwn(FRASES, t) ? FRASES[t] : null;
  if (r == null) for (const [re, por] of REGLAS) if (re.test(t)) { r = t.replace(re, por); break; }
  if (r == null && t.includes(" · ")) r = t.split(" · ").map(T).join(" · ");
  return r == null || r === t ? s : s.match(/^\s*/)[0] + r + s.match(/\s*$/)[0];
}

/* ---------- traducir lo que se pinta ---------- */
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
/* La misma página en el otro idioma */
const enOtroIdioma = (i) => RAIZ + (i === "en" ? "en/" : "") + location.pathname.slice(BASE.length) + location.search + location.hash;

/* ---------- modo claro u oscuro ---------- */
function ponerTema(t) {
  document.documentElement.dataset.tema = t;
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.documentElement).getPropertyValue("--papel").trim();
  document.getElementById("tema").setAttribute("aria-label", T(t === "oscuro" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"));
}
/* El claro es el diseño por defecto; el oscuro, solo si la persona lo elige */
const temaActual = () => (guardado.leer("tema") === "oscuro" ? "oscuro" : "claro");

document.addEventListener("click", (ev) => {
  if (ev.target.closest("#tema")) {
    const t = document.documentElement.dataset.tema === "oscuro" ? "claro" : "oscuro";
    guardado.poner("tema", t);
    (window.cambiarTema || ponerTema)(t);
  }
  const b = ev.target.closest("[data-idioma]");
  if (!b || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
  ev.preventDefault();
  if (b.dataset.idioma === IDIOMA) return;
  guardado.poner("idioma", b.dataset.idioma);
  location.assign(enOtroIdioma(b.dataset.idioma));
});
ponerTema(temaActual());
