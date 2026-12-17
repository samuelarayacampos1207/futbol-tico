/* Avisos del equipo favorito: inicio, goles, final y cambios de fecha.
   Es un Worker de Cloudflare con una base D1 y un reloj de un minuto. NO está activo: cómo crearlo, en docs/COMO-PUBLICAR.md.

   Cómo trabaja, para caber en el plan gratuito:
   - Cada minuto pregunta a ESPN por los partidos y compara con lo que tenía guardado.
   - Si algo cambió, guarda el texto y apunta a quién hay que tocarle la puerta.
   - Manda hasta POR_MINUTO toques (el plan gratis permite 50 pedidos por ejecución, contando los de la base); el resto sigue al minuto siguiente.
   - El toque va vacío: el teléfono pide aquí el texto (/ultimo). Así no hay que cifrar mensajes ni sale ningún dato.

   De cada persona solo se guarda la dirección que da su navegador, su club y el idioma. Sin nombres ni correos.

   Variables: DB (la base D1), CLAVE_PUBLICA, CLAVE_PRIVADA (secreta) y CONTACTO (una dirección web o mailto:). */

const SITIO = "https://futboltico.pages.dev";
const FUENTE = "https://site.api.espn.com/apis/site/v2/sports/soccer/crc.1/scoreboard";
const POR_MINUTO = 30, TOPE = 5000, VIEJO = 20 * 60e3;
/* Solo se acepta la dirección de un servicio de avisos conocido: nadie puede usar esto para mandar pedidos a otro lado */
const SERVICIOS = /^(fcm\.googleapis\.com|([\w-]+\.)*push\.services\.mozilla\.com|([\w-]+\.)*push\.apple\.com|([\w-]+\.)*notify\.windows\.com)$/;

export const TABLAS = [
  "CREATE TABLE IF NOT EXISTS gente (direccion TEXT PRIMARY KEY, club TEXT NOT NULL, idioma TEXT NOT NULL, desde INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS gente_club ON gente (club)",
  "CREATE TABLE IF NOT EXISTS partidos (id TEXT PRIMARY KEY, foto TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS avisos (club TEXT PRIMARY KEY, cuando INTEGER NOT NULL, es TEXT NOT NULL, en TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS cola (direccion TEXT PRIMARY KEY, cuando INTEGER NOT NULL)",
];

export default {
  async fetch(pedido, env) {
    const url = new URL(pedido.url), cors = { "Access-Control-Allow-Origin": SITIO, "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Allow-Methods": "GET, POST", "Vary": "Origin" };
    const responder = (datos, status = 200) => new Response(JSON.stringify(datos), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
    if (pedido.method === "OPTIONS") return new Response(null, { headers: cors });
    if (pedido.method === "GET" && url.pathname === "/ultimo") {
      const a = await env.DB.prepare("SELECT * FROM avisos WHERE club = ?").bind(url.searchParams.get("club") || "").first();
      return responder(a ? JSON.parse(a[url.searchParams.get("idioma") === "en" ? "en" : "es"]) : {});
    }
    if (pedido.method !== "POST" || pedido.headers.get("Origin") !== SITIO) return responder({ error: "no" }, 404);
    let d;
    try { d = JSON.parse((await pedido.text()).slice(0, 4000)); } catch { return responder({ error: "formato" }, 400); }
    if (url.pathname === "/borrar") {
      await env.DB.batch(["gente", "cola"].map((t) => env.DB.prepare(`DELETE FROM ${t} WHERE direccion = ?`).bind(String(d.endpoint))));
      return responder({ ok: true });
    }
    if (url.pathname === "/suscribir") {
      const dir = d.suscripcion?.endpoint;
      if (!direccionValida(dir) || !/^\d{1,9}$/.test(d.club || "")) return responder({ error: "datos" }, 400);
      if ((await env.DB.prepare("SELECT COUNT(*) AS n FROM gente").first()).n >= TOPE) return responder({ error: "lleno" }, 503);
      await env.DB.prepare("INSERT INTO gente VALUES (?, ?, ?, ?) ON CONFLICT (direccion) DO UPDATE SET club = excluded.club, idioma = excluded.idioma").bind(dir, d.club, d.idioma === "en" ? "en" : "es", Date.now()).run();
      return responder({ ok: true });
    }
    return responder({ error: "no" }, 404);
  },
  async scheduled(_, env) { await revisar(env); await enviar(env); },
};

export function direccionValida(u) {
  try { const x = new URL(u); return x.protocol === "https:" && !x.port && u.length < 1000 && SERVICIOS.test(x.hostname); } catch { return false; }
}

/* ---------- qué cambió ---------- */
const CORTES = { STATUS_POSTPONED: ["Aplazado", "Postponed"], STATUS_SUSPENDED: ["Suspendido", "Suspended"], STATUS_CANCELED: ["Cancelado", "Cancelled"] };
export function retrato(ev) {
  const c = ev.competitions[0], de = (l) => c.competitors.find((x) => x.homeAway === l), a = de("home"), b = de("away"), t = c.status.type;
  return { a: a.team.id, b: b.team.id, na: a.team.shortDisplayName || a.team.displayName, nb: b.team.shortDisplayName || b.team.displayName, ga: +a.score || 0, gb: +b.score || 0,
    fase: CORTES[t.name] ? t.name : t.completed ? "fin" : t.state === "in" ? "vivo" : "antes", fecha: ev.date };
}
/* Un aviso por partido y por minuto, el más importante: [título, texto] en español e inglés, o null */
export function cambio(v, n) {
  if (!v) return null; // la primera vez que se ve un partido no se avisa
  const m = `${n.na} ${n.ga}-${n.gb} ${n.nb}`, vs = `${n.na} - ${n.nb}`;
  if (n.fase !== v.fase) {
    if (n.fase === "fin" && v.fase === "vivo") return [["Final del partido", m], ["Full time", m]];
    if (n.fase === "vivo" && v.fase === "antes") return n.ga + n.gb ? [["¡Gol!", m], ["Goal!", m]] : [["Empezó el partido", vs], ["Kick-off", vs]];
    if (CORTES[n.fase]) return [[CORTES[n.fase][0], vs], [CORTES[n.fase][1], vs]];
  }
  if (n.fase === "vivo" && (n.ga > v.ga || n.gb > v.gb)) return [["¡Gol!", m], ["Goal!", m]];
  if (n.fase === "vivo" && (n.ga < v.ga || n.gb < v.gb)) return [["Gol anulado", m], ["Goal disallowed", m]];
  if (n.fase === "antes" && n.fecha !== v.fecha) {
    const f = (l) => new Date(n.fecha).toLocaleString(l, { timeZone: "America/Costa_Rica", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
    return [["Cambió la fecha", `${vs}: ${f("es-CR")}`], ["New date", `${vs}: ${f("en-US")}`]];
  }
  return null;
}

export async function revisar(env, ahora = Date.now()) {
  await env.DB.batch(TABLAS.map((t) => env.DB.prepare(t)));
  const dia = (d) => new Date(ahora + d * 864e5).toISOString().slice(0, 10).replaceAll("-", "");
  const r = await fetch(`${FUENTE}?dates=${dia(-1)}-${dia(8)}&limit=100`);
  if (!r.ok) return;
  const antes = Object.fromEntries((await env.DB.prepare("SELECT id, foto FROM partidos").all()).results.map((x) => [x.id, x.foto]));
  for (const ev of (await r.json()).events || []) {
    const n = retrato(ev), foto = JSON.stringify(n), vieja = antes[ev.id];
    if (vieja === foto) continue;
    const pasos = [env.DB.prepare("INSERT OR REPLACE INTO partidos VALUES (?, ?)").bind(ev.id, foto)], c = cambio(vieja && JSON.parse(vieja), n);
    if (c) {
      const hacer = ([titulo, texto], raiz) => JSON.stringify({ titulo, texto, partido: ev.id, url: `${raiz}partido/${ev.id}/` });
      for (const club of [n.a, n.b]) pasos.push(env.DB.prepare("INSERT OR REPLACE INTO avisos VALUES (?, ?, ?, ?)").bind(club, ahora, hacer(c[0], "/"), hacer(c[1], "/en/")));
      pasos.push(env.DB.prepare("INSERT OR REPLACE INTO cola SELECT direccion, ? FROM gente WHERE club IN (?, ?)").bind(ahora, n.a, n.b));
    }
    await env.DB.batch(pasos);
  }
}

/* ---------- tocar la puerta ---------- */
const b64 = (x) => btoa(String.fromCharCode(...new Uint8Array(x))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const deB64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
/* Firma que pide cada servicio de avisos para saber quién llama (VAPID) */
export async function firma(servicio, env, ahora = Date.now()) {
  const p = deB64(env.CLAVE_PUBLICA), clave = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: b64(p.slice(1, 33)), y: b64(p.slice(33, 65)), d: env.CLAVE_PRIVADA }, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const t = new TextEncoder(), texto = `${b64(t.encode('{"typ":"JWT","alg":"ES256"}'))}.${b64(t.encode(JSON.stringify({ aud: servicio, exp: Math.floor(ahora / 1000) + 43200, sub: env.CONTACTO })))}`;
  return `vapid t=${texto}.${b64(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, clave, t.encode(texto)))}, k=${env.CLAVE_PUBLICA}`;
}
export async function enviar(env, ahora = Date.now()) {
  await env.DB.prepare("DELETE FROM cola WHERE cuando < ?").bind(ahora - VIEJO).run();
  const { results } = await env.DB.prepare("SELECT direccion FROM cola ORDER BY cuando LIMIT ?").bind(POR_MINUTO).all();
  const firmas = {}, borrar = [];
  await Promise.all(results.map(async ({ direccion }) => {
    borrar.push(env.DB.prepare("DELETE FROM cola WHERE direccion = ?").bind(direccion));
    const servicio = new URL(direccion).origin;
    try {
      const r = await fetch(direccion, { method: "POST", headers: { Authorization: await (firmas[servicio] ||= firma(servicio, env, ahora)), TTL: "1200", Urgency: "high", "Content-Length": "0" } });
      if (r.status === 404 || r.status === 410) borrar.push(env.DB.prepare("DELETE FROM gente WHERE direccion = ?").bind(direccion)); // esa persona ya los quitó
    } catch { /* un servicio caído no detiene a los demás */ }
  }));
  if (borrar.length) await env.DB.batch(borrar);
}
