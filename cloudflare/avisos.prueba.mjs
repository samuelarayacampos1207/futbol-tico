// Prueba de avisos.js sin internet ni Cloudflare: base en memoria y pedidos fingidos. Se corre con: node cloudflare/avisos.prueba.mjs
import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const { default: worker, revisar, enviar, cambio, direccionValida } = await import("data:text/javascript;base64," + readFileSync(new URL("./avisos.js", import.meta.url)).toString("base64"));

const lite = new DatabaseSync(":memory:");
const orden = (sql, v = []) => ({ sql, v, bind: (...x) => orden(sql, x), first: async () => lite.prepare(sql).get(...v) ?? null, all: async () => ({ results: lite.prepare(sql).all(...v) }), run: async () => lite.prepare(sql).run(...v) });
const DB = { prepare: (s) => orden(s), batch: async (xs) => { for (const x of xs) await x.run(); } };
const par = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]), jwk = await crypto.subtle.exportKey("jwk", par.privateKey);
const env = { DB, CLAVE_PUBLICA: Buffer.from(await crypto.subtle.exportKey("raw", par.publicKey)).toString("base64url"), CLAVE_PRIVADA: jwk.d, CONTACTO: "https://example.com" };

let marcador = [0, 0], tipo = { name: "STATUS_SCHEDULED", state: "pre" }, fecha = "2027-01-17T20:00Z", toques = [], estado = 201;
globalThis.fetch = async (u, o) => {
  if (String(u).includes("espn")) return Response.json({ events: [{ id: "9", date: fecha, competitions: [{ status: { type: tipo }, competitors: [{ homeAway: "home", score: marcador[0], team: { id: "858", shortDisplayName: "Saprissa" } }, { homeAway: "away", score: marcador[1], team: { id: "2057", shortDisplayName: "Alajuelense" } }] }] }] });
  toques.push([u, o]); return new Response(null, { status: estado });
};
const pedir = (ruta, cuerpo, origen = "https://futboltico.pages.dev") => worker.fetch(new Request("https://x.dev" + ruta, cuerpo ? { method: "POST", body: JSON.stringify(cuerpo), headers: { Origin: origen } } : {}), env);
const texto = async (club = "858", i = "es") => (await (await pedir(`/ultimo?club=${club}&idioma=${i}`)).json()).titulo;
const minuto = async () => { toques = []; await worker.scheduled(null, env); return toques.length; };

assert.equal(await minuto(), 0);
const dir = "https://fcm.googleapis.com/fcm/send/abc";
assert.equal((await pedir("/suscribir", { suscripcion: { endpoint: dir }, club: "858", idioma: "es" })).status, 200);
assert.equal((await pedir("/suscribir", { suscripcion: { endpoint: "https://malo.com/x" }, club: "858" })).status, 400);
assert.equal((await pedir("/suscribir", { suscripcion: { endpoint: dir }, club: "858" }, "https://otro.com")).status, 404);
assert.ok(!direccionValida("http://fcm.googleapis.com/x") && !direccionValida("https://fcm.googleapis.com.malo.com/x"));
assert.equal(await minuto(), 0, "sin cambios no avisa");
tipo = { name: "STATUS_FIRST_HALF", state: "in" }; assert.equal(await minuto(), 1); assert.equal(await texto(), "Empezó el partido");
marcador = [1, 0]; assert.equal(await minuto(), 1); assert.equal(await texto(), "¡Gol!"); assert.equal(await texto("2057", "en"), "Goal!");
const [, t] = toques[0][1].headers.Authorization.match(/^vapid t=([^,]+), k=/), [h, c, f] = t.split(".");
assert.ok(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, par.publicKey, Buffer.from(f, "base64url"), new TextEncoder().encode(`${h}.${c}`)), "la firma es válida");
assert.equal(JSON.parse(Buffer.from(c, "base64url")).aud, "https://fcm.googleapis.com");
marcador = [0, 0]; await minuto(); assert.equal(await texto(), "Gol anulado");
tipo = { name: "STATUS_FULL_TIME", state: "post", completed: true }; estado = 410; assert.equal(await minuto(), 1); assert.equal(await texto(), "Final del partido");
assert.equal(lite.prepare("SELECT COUNT(*) n FROM gente").get().n, 0, "borra a quien ya no los quiere");
assert.equal(cambio({ ga: 0, gb: 0, fase: "antes", fecha: "2027-01-17T20:00Z" }, { na: "A", nb: "B", ga: 0, gb: 0, fase: "antes", fecha: "2027-01-18T02:00Z" })[0][0], "Cambió la fecha");
for (let i = 0; i < 95; i++) await pedir("/suscribir", { suscripcion: { endpoint: dir + i }, club: "2057", idioma: "es" });
estado = 201; tipo = { name: "STATUS_POSTPONED", state: "pre" };
assert.deepEqual([await minuto(), await minuto(), await minuto(), await minuto()], [40, 40, 15, 0], "reparte por minutos");
await pedir("/borrar", { endpoint: dir + 1 }); assert.equal(lite.prepare("SELECT COUNT(*) n FROM gente").get().n, 94);
console.log("Avisos: todo bien");
