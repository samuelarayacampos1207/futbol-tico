/* El sitio como aplicación: funciona sin conexión con lo último que se vio (sw.js), se puede instalar y, si el dueño
   configuró el servicio, manda avisos del equipo favorito. */

/* Dirección y clave pública del servicio de avisos (cloudflare/avisos.js; cómo crearlo, en docs/COMO-PUBLICAR.md).
   Mientras estén vacías, el botón de avisos no sale en ninguna parte. */
const AVISOS = { url: "", clave: "" };

if ("serviceWorker" in navigator && isSecureContext) addEventListener("load", () => navigator.serviceWorker.register(RAIZ + "sw.js").catch(() => { /* sin él, el sitio funciona igual con conexión */ }));

/* ---------- sin conexión ---------- */
function marcarRed() {
  document.getElementById("sin-red")?.remove();
  if (navigator.onLine) return;
  const [f, h] = D.actualizado.split(" ");
  document.querySelector(".cabecera").insertAdjacentHTML("beforeend", `<p id="sin-red" role="status"><span>Sin conexión.</span> <span>Estos datos son del</span> ${fechaCorta(f)}, ${h}</p>`);
}
addEventListener("offline", marcarRed);
addEventListener("online", marcarRed);

/* ---------- instalar ---------- */
let instalador = null;
addEventListener("beforeinstallprompt", (ev) => {
  ev.preventDefault();
  instalador = ev;
  document.querySelectorAll("[data-instalar]").forEach((b) => { b.hidden = false; });
});
document.addEventListener("click", async (ev) => {
  if (!ev.target.closest("[data-instalar]") || !instalador) return;
  instalador.prompt();
  await instalador.userChoice;
  instalador = null;
  document.querySelectorAll("[data-instalar]").forEach((b) => { b.hidden = true; });
});

/* ---------- avisos del equipo ---------- */
const puedeAvisar = () => !!AVISOS.url && "PushManager" in window && "Notification" in window && "serviceWorker" in navigator;
const deBase64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const suscripcion = async () => (await navigator.serviceWorker.ready).pushManager.getSubscription();
const mandarAvisos = (ruta, datos) => fetch(AVISOS.url + ruta, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(datos) }).then((r) => { if (!r.ok) throw new Error(r.status); });

async function pintarAvisos(nota = "") {
  const hueco = document.querySelector("[data-avisos]");
  if (!hueco || !puedeAvisar()) return;
  const s = await suscripcion();
  hueco.innerHTML = Notification.permission === "denied" ? `<p class="nota">Los avisos están bloqueados en los ajustes de tu navegador.</p>`
    : `<button type="button" class="ver-mas" id="b-avisos" data-avisar="${s ? "no" : "si"}">${s ? "Dejar de avisarme" : "Avisarme de los goles y partidos"}</button>${nota ? `<p class="nota" role="status">${nota}</p>` : ""}`;
}
document.addEventListener("click", async (ev) => {
  const b = ev.target.closest("[data-avisar]");
  if (!b) return;
  b.disabled = true;
  let nota = "";
  try {
    const antes = await suscripcion();
    if (b.dataset.avisar === "no") {
      if (antes) { await mandarAvisos("/borrar", { endpoint: antes.endpoint }); await antes.unsubscribe(); }
      nota = "Listo, ya no te llegarán avisos.";
    } else if (await Notification.requestPermission() === "granted") {
      const s = antes || await (await navigator.serviceWorker.ready).pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: deBase64(AVISOS.clave) });
      await apuntarAvisos();
      await mandarAvisos("/suscribir", { suscripcion: s.toJSON(), club: miEquipo(), idioma: IDIOMA });
      nota = "Listo. Te avisaremos del inicio, los goles, el final y los cambios de fecha.";
    }
  } catch { nota = "No se pudo. Inténtalo de nuevo en un rato."; }
  pintarAvisos(nota);
});
/* sw.js lee de aquí a quién preguntarle el texto del aviso */
const apuntarAvisos = async () => (await caches.open("ajustes")).put("/ajustes-avisos", Response.json({ url: AVISOS.url, club: miEquipo(), idioma: IDIOMA }));
/* Si cambia de equipo, los avisos también */
addEventListener("cambio-equipo", async () => {
  if (!puedeAvisar()) return;
  const s = await suscripcion().catch(() => null);
  if (!s) return;
  if (miEquipo()) apuntarAvisos().then(() => mandarAvisos("/suscribir", { suscripcion: s.toJSON(), club: miEquipo(), idioma: IDIOMA })).catch(() => {});
  else mandarAvisos("/borrar", { endpoint: s.endpoint }).then(() => s.unsubscribe()).catch(() => {});
});
