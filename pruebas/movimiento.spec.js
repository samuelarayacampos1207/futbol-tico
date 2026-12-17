/* Logo, cambio de página y microinteracciones (js/movimiento.js) */
const { test, expect } = require("@playwright/test");
const { AxeBuilder } = require("@axe-core/playwright");

/* Anota cada transición: sentido, piezas que salen y piezas que llegan */
const espiar = (page) => page.addInitScript(() => {
  window.TRANS = [];
  if (!document.startViewTransition) return;
  const piezas = () => [...document.querySelectorAll("[data-viaja]")].map((e) => e.style.viewTransitionName).filter((n) => n.startsWith("pieza")).sort().join();
  const original = document.startViewTransition.bind(document);
  document.startViewTransition = (f) => {
    const t = { sentido: document.documentElement.dataset.sentido, sale: piezas() };
    window.TRANS.push(t);
    const v = original(() => { f(); t.llega = piezas(); });
    v.finished.then(() => { t.fin = true; }, () => {});
    v.ready.catch((e) => { t.error = String(e); });
    return v;
  };
});
const ultima = async (page, n) => { await page.waitForFunction((n) => TRANS[n]?.fin, n); return page.evaluate((n) => TRANS[n], n); };

test("el escudo viaja a la ficha del club y vuelve", async ({ page }) => {
  await espiar(page);
  await page.goto("/equipos/");
  const club = page.locator('a.club[href*="/2057/"]');
  await club.click();
  expect(await ultima(page, 0)).toEqual({ sentido: "avanza", sale: "pieza-1", llega: "pieza-1", fin: true });
  await expect(page.locator("main h1")).toHaveText("Alajuelense");
  await page.goBack();
  expect(await ultima(page, 1)).toEqual({ sentido: "vuelve", sale: "pieza-1", llega: "pieza-1", fin: true });
  await page.goForward();
  expect((await ultima(page, 2)).sentido).toBe("avanza");
  expect(await page.evaluate(() => [document.querySelectorAll("[data-viaja]").length, document.documentElement.dataset.sentido ?? ""])).toEqual([0, ""]);
});

test("el partido completo viaja a su centro de partido", async ({ page }) => {
  await espiar(page);
  await page.goto("/partidos/j1/");
  await page.locator("main .fila-partido").first().click();
  const t = await ultima(page, 0);
  expect([t.sale, t.llega]).toEqual(["pieza-1,pieza-2,pieza-3", "pieza-1,pieza-2,pieza-3"]);
});

test("la foto del jugador viaja a su ficha", async ({ page }) => {
  await espiar(page);
  await page.goto("/estadisticas/");
  await page.locator(".top5-lista a").first().click();
  expect((await ultima(page, 0)).llega).toBe("pieza-1");
});

test("con menos movimiento no se anima nada", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await espiar(page);
  await page.goto("/equipos/");
  await page.locator("a.club").first().click();
  await expect(page.locator(".cab-equipo h1")).toBeVisible();
  await page.locator("#tema").click();
  await expect(page.locator("html")).toHaveAttribute("data-tema", "oscuro");
  expect(await page.evaluate(() => [TRANS.length, document.querySelectorAll(".rueda").length, document.getAnimations().filter((a) => a.playState === "running").length])).toEqual([0, 0, 0]);
});

test("sin View Transitions se navega igual y sin errores", async ({ page }) => {
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await page.addInitScript(() => { document.startViewTransition = undefined; });
  await page.goto("/tabla/");
  await page.locator("tbody .eqc a").first().click();
  await expect(page.locator(".cab-equipo h1")).toBeVisible();
  await page.goBack();
  await expect(page.locator("main h1")).toHaveText("Así quedó la tabla");
  await page.locator("#tema").click();
  await expect(page.locator("html")).toHaveAttribute("data-tema", "oscuro");
  expect(errores).toEqual([]);
});

test("un gol en vivo empuja al número anterior y el marcador queda bien", async ({ page }) => {
  await page.goto("/partidos/j1/");
  const id = await page.evaluate(() => {
    const p = PARTIDOS.find((x) => x.ronda === 1 || claveRonda(x) === "j1");
    Object.assign(p, { estado: "en_vivo", reloj: "60'", golesLocal: 1, golesVisita: 0 });
    repintar();
    p.golesLocal = 2;
    repintar();
    return p.id;
  });
  const res = page.locator(`[data-cifra="${id}"]`);
  await expect(res.locator(".gol-nuevo")).toHaveCount(1);
  await expect(res.locator(".gol-nuevo")).toHaveAttribute("data-antes", "1");
  await expect(res).toHaveText("2:0");
});

test("los números ruedan sin cambiar su valor", async ({ page }) => {
  await page.goto("/");
  await page.locator('a[data-seccion="tabla"]:visible').first().click();
  const puntos = page.locator("td.pts").first(), real = await page.evaluate(() => String(tabla()[0].pts));
  await expect(puntos).toHaveText(real);
  await expect(page.locator(".rueda")).toHaveCount(0);
  await expect(puntos).toHaveText(real);
});

test("el indicador del menú del club sigue a la sección", async ({ page }) => {
  await page.goto("/equipo/2057/");
  const pos = () => page.locator(".saltos .indicador").evaluate((i) => new DOMMatrix(getComputedStyle(i).transform).e);
  await expect(page.locator(".saltos .indicador")).toHaveCount(1);
  const antes = await pos();
  await page.locator('.saltos a[href="#plantel"]').click();
  await expect(page.locator('.saltos a[href="#plantel"]')).toHaveAttribute("aria-current", "true");
  await expect.poll(pos).toBeGreaterThan(antes + 50);
  await expect.poll(() => page.evaluate(() => {
    const i = document.querySelector(".saltos .indicador").getBoundingClientRect(), a = document.querySelector(".saltos [aria-current]").getBoundingClientRect();
    return Math.abs(i.left - a.left) + Math.abs(i.width - a.width) < 2;
  })).toBe(true);
});

test("el logo se dibuja sin tapar la página, una vez por visita", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-entra", "");
  expect(await page.evaluate(() => document.elementFromPoint(innerWidth / 2, innerHeight / 2).closest("main, .barra-movil") !== null)).toBe(true);
  const dura = await page.evaluate(() => Math.max(0, ...document.getAnimations().filter((a) => a.animationName?.startsWith("l-")).map((a) => a.effect.getComputedTiming().endTime)));
  expect(dura).toBeLessThanOrEqual(800);
  await page.goto("/tabla/");
  await expect(page.locator("html")).not.toHaveAttribute("data-entra", "");
  const marca = page.locator(".cabecera .marca");
  await expect(marca).toHaveAccessibleName("Fútbol Tico, portada");
  expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).include("header.cabecera").include("footer").analyze()).violations).toEqual([]);
});
