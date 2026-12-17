/* Deja el sitio utilizable sin conexión y recibe los avisos.
   Con internet siempre manda lo más nuevo: primero la red y, si falla o tarda, lo guardado.
   Si algún día da problemas, se apaga reemplazando este archivo por el de docs/COMO-PUBLICAR.md (sección «Revertir»). */
const CAJA = "futbol-tico-1", AJUSTES = "ajustes", FUERA = "escudos-1", ESPERA = 5000;
const BASICO = ["/404.html", "/en/404.html", "/css/todo.css", "/css/letras.css", "/letras/instrument-400-700.woff2", "/letras/bodoni.woff2", "/js/todo-datos.js", "/js/todo.js", "/js/frases.js", "/js/entrada.js", "/js/historia.js", "/js/noticias.json", "/img/logo.svg", "/img/icono.svg", "/img/icono-192.png"];
const AJENOS = ["a.espncdn.com"], TOPE = 250;

addEventListener("install", (ev) => { ev.waitUntil(caches.open(CAJA).then((c) => c.addAll(BASICO)).then(() => skipWaiting())); });
addEventListener("activate", (ev) => {
  ev.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CAJA && k !== FUERA && k !== AJUSTES).map((k) => caches.delete(k)))).then(() => clients.claim()));
});

const guardar = async (caja, pedido, r) => {
  if (r.ok || r.type === "opaque") {
    const c = await caches.open(caja);
    await c.put(pedido, r);
    const ks = await c.keys();
    if (ks.length > TOPE) await Promise.all(ks.filter((k) => !BASICO.includes(new URL(k.url).pathname)).slice(0, ks.length - TOPE).map((k) => c.delete(k)));
  }
};

async function redPrimero(ev) {
  const pedido = ev.request, red = fetch(pedido).then((r) => { const copia = r.clone(); ev.waitUntil(guardar(CAJA, pedido, copia).catch(() => {})); return r; });
  const guardado = await caches.match(pedido, { ignoreSearch: pedido.mode === "navigate" });
  try {
    // si la red tarda, sirve lo guardado; lo nuevo queda para la próxima
    return await (guardado ? Promise.race([red, new Promise((_, no) => setTimeout(no, ESPERA))]) : red);
  } catch {
    red.catch(() => {});
    if (guardado) return guardado;
    // La página 404 trae todo el sitio: con los datos guardados dibuja cualquier dirección
    if (pedido.mode === "navigate") { const r = await caches.match(new URL(pedido.url).pathname.startsWith("/en/") ? "/en/404.html" : "/404.html"); if (r) return new Response(r.body, { headers: { "Content-Type": "text/html; charset=utf-8" } }); }
    return Response.error();
  }
}
async function cajaPrimero(ev) {
  const guardado = await caches.match(ev.request);
  if (guardado) return guardado;
  const r = await fetch(ev.request), copia = r.clone();
  ev.waitUntil(guardar(FUERA, ev.request, copia).catch(() => {}));
  return r;
}
addEventListener("fetch", (ev) => {
  const u = new URL(ev.request.url);
  if (ev.request.method !== "GET" || ev.request.headers.has("range")) return;
  if (u.origin === location.origin) { if (!u.pathname.endsWith(".ics")) ev.respondWith(redPrimero(ev)); }
  else if (AJENOS.includes(u.hostname)) ev.respondWith(cajaPrimero(ev));
});

/* ---------- avisos (los manda cloudflare/avisos.js) ---------- */
/* El aviso llega vacío; el texto se pide al servicio, con el club y el idioma que js/instalar.js dejó guardados */
addEventListener("push", (ev) => ev.waitUntil((async () => {
  let d = {};
  try {
    const a = await (await caches.match("/ajustes-avisos", { cacheName: AJUSTES })).json();
    d = await (await fetch(`${a.url}/ultimo?club=${a.club}&idioma=${a.idioma}`, { signal: AbortSignal.timeout(8000) })).json();
  } catch { /* sin texto: sale el nombre del sitio */ }
  await registration.showNotification(d.titulo || "Fútbol Tico", { body: d.texto || "", icon: "/img/icono-192.png", badge: "/img/icono-192.png", tag: d.partido || "general", renotify: true, data: { url: d.url || "/" } });
})()));
addEventListener("notificationclick", (ev) => {
  ev.notification.close();
  const url = new URL(ev.notification.data.url, location.origin);
  if (url.origin !== location.origin) return;
  ev.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then((vs) => { const v = vs.find((x) => x.url === url.href); return v ? v.focus() : clients.openWindow(url.href); }));
});
