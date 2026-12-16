// Lo que la gente toca: buscar, elegir equipo, comparar, filtrar, instalar y seguir sin internet
const { test, expect } = require("@playwright/test");
test.beforeEach(async ({ page }) => { await page.addInitScript(() => sessionStorage.setItem("entrada", "1")); });
const errores = (page) => { const e = []; page.on("pageerror", (x) => e.push(x.message)); return e; };

test("el contenido está en el HTML, sin JavaScript", async ({ browser }) => {
  const c = await browser.newContext({ javaScriptEnabled: false }), page = await c.newPage();
  for (const [ruta, texto] of [["/tabla/", "Saprissa"], ["/equipo/858/", "Tibás"], ["/en/partidos/cuadro/", "Semi-final"], ["/equipos/mapa/", "Cartago"]]) {
    await page.goto(ruta);
    await expect(page.locator("main h1")).toHaveCount(1);
    await expect(page.locator("main")).toContainText(texto);
  }
  await c.close();
});

test("buscar solo con el teclado", async ({ page }) => {
  const e = errores(page);
  await page.goto("/");
  await page.keyboard.press("/");
  const campo = page.getByRole("combobox", { name: "Buscar" });
  await expect(campo).toBeFocused();
  await campo.fill("morera");
  await expect(page.getByRole("option").first()).toContainText("Alajuelense");
  await campo.fill("sapris alaju");
  await expect(page.getByRole("option").first()).toContainText(/Saprissa|Alajuelense/);
  await campo.fill("zzzz");
  await expect(page.locator("#buscador [role=status]")).toHaveText("No encontramos nada con ese nombre.");
  await campo.fill("saprissa");
  await page.keyboard.press("ArrowDown"); await page.keyboard.press("ArrowUp"); await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/equipo\/858/);
  await page.keyboard.press("Control+k");
  await page.keyboard.press("Escape");
  await expect(page.locator("#buscador")).toBeHidden();
  expect(e).toEqual([]);
});

test("mi equipo se guarda y va de primero", async ({ page }) => {
  await page.goto("/equipo/2057/");
  await page.getByRole("button", { name: "Hacerlo mi equipo" }).click();
  await expect(page.getByRole("button", { name: "Es mi equipo" })).toHaveAttribute("aria-pressed", "true");
  await page.goto("/");
  await expect(page.locator(".mi-equipo")).toContainText("Alajuelense");
  await page.goto("/tabla/");
  await expect(page.locator("tr.mio")).toContainText("Alajuelense");
  await page.goto("/");
  await page.getByRole("button", { name: "Cambiar de equipo" }).click();
  await expect(page.locator(".elige-mio")).toBeVisible();
});

test("comparar dos equipos cambia la dirección y se puede compartir", async ({ page }) => {
  await page.goto("/equipos/comparar/?a=7239&b=862");
  await expect(page.locator(".comparar thead")).toContainText("Cartaginés");
  await page.getByLabel("Segundo equipo").selectOption("858");
  await expect(page).toHaveURL(/a=7239&b=858/);
  await expect(page.locator(".comparar")).toContainText("Cara a cara desde 2010");
});

test("filtrar los partidos de un equipo", async ({ page }) => {
  await page.goto("/partidos/fechas/");
  const antes = await page.locator("main .fila-partido").count();
  await page.locator("#f-fechas").selectOption("862");
  const filas = page.locator("main .fila-partido");
  expect(await filas.count()).toBeLessThan(antes);
  for (const t of (await filas.allInnerTexts()).slice(0, 5)) expect(t).toContain("Herediano");
});

test("cambiar de idioma deja la misma página", async ({ page }) => {
  await page.goto("/equipo/858/");
  await page.locator(".cabecera [data-idioma=en]").click();
  await expect(page).toHaveURL(/\/en\/equipo\/858\//);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("la tabla se mueve con un partido en juego", async ({ page }) => {
  await page.goto("/tabla/");
  const r = await page.evaluate(() => {
    const p = { id: "x", fase: "regular", estado: "en_vivo", local: D.tabla.at(-1).equipo, visita: D.tabla[0].equipo, golesLocal: 2, golesVisita: 0, fecha: "2027-01-17", hora: "20:00", eventos: [] };
    const antes = D.tabla.at(-1).pts;
    PARTIDOS.push(p); repintar();
    const t = tabla();
    const x = { antes, despues: t.find((r) => r.equipo === p.local).pts, pj: t.find((r) => r.equipo === p.local).pj - D.tabla.at(-1).pj, aviso: !!document.querySelector(".tabla-viva"), fuente: D.tabla.at(-1).pts };
    PARTIDOS.pop(); return x;
  });
  expect(r).toEqual({ antes: r.antes, despues: r.antes + 3, pj: 1, aviso: true, fuente: r.antes });
});

test("funciona sin internet con lo último que se vio", async ({ page, context }) => {
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForTimeout(1500);
  await context.setOffline(true);
  await page.goto("/tabla/"); // no se había abierto: la dibuja con los datos guardados
  await expect(page.locator("main h1")).toBeVisible();
  await expect(page.locator("main table")).toContainText("Saprissa");
  await expect(page.locator("#sin-red")).toBeVisible();
  await context.setOffline(false);
  await expect(page.locator("#sin-red")).toHaveCount(0);
});

test("la aplicación se puede instalar", async ({ page, request }) => {
  await page.goto("/");
  const m = await (await request.get("/manifest.webmanifest")).json();
  for (const i of m.icons) expect((await request.get(i.src)).status()).toBe(200);
  expect(await page.locator("link[rel=manifest]").getAttribute("href")).toBe("/manifest.webmanifest");
});

test("si las fuentes fallan, la página sigue con lo guardado", async ({ page }) => {
  const e = errores(page);
  await page.route(/espn|raw\.githubusercontent|sofascore/, (r) => r.abort());
  await page.goto("/");
  await expect(page.locator("main")).toContainText("Saprissa");
  await page.goto("/noticias/");
  await expect(page.locator(".nota-tarjeta").first()).toBeVisible();
  expect(e).toEqual([]);
});
