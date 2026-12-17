// Cada tipo de página, en español e inglés: abre sin errores, no se sale de la pantalla y cumple accesibilidad
const { test, expect } = require("@playwright/test");
const { AxeBuilder } = require("@axe-core/playwright");
const datos = require("fs").readFileSync(__dirname + "/../js/datos.js", "utf8");
const D = JSON.parse(datos.slice(datos.indexOf("{"), datos.lastIndexOf("}") + 1));
const ultimo = D.partidos.filter((p) => p.estado === "finalizado").at(-1), falta = D.partidos.find((p) => p.estado !== "finalizado");
const RUTAS = ["", "noticias/", "noticias/858/", "tabla/", "tabla/acumulada/", "tabla/local/", "partidos/", "partidos/j3/", "calendario/", "simulador/", "estadisticas/", "estadisticas/jugadores/", "estadisticas/equipos/",
  "equipos/", "equipo/858/", "equipo/131790/", "jugador/166669/", "historia/", "historia/records/", "historia/torneos/", "historia/duelos/", `partido/${ultimo.id}/`, ...(falta ? [`partido/${falta.id}/`] : []), ...(process.env.RUTAS_NUEVAS ?? "partidos/fechas/ partidos/cuadro/ equipos/mapa/ equipos/comparar/").split(" ").filter(Boolean), "no-existe/"];

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("entrada", "1"));
});
for (const idioma of ["", "en/"]) for (const ruta of RUTAS) {
  test(`/${idioma}${ruta}`, async ({ page }) => {
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));
    page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|ERR_|CORS|frame/i.test(m.text())) errores.push(m.text()); });
    await page.goto("/" + idioma + ruta);
    await expect(page.locator("main h1")).toHaveCount(1);
    await page.waitForFunction(() => typeof ponerTema === "function");
    await page.waitForTimeout(600);
    expect(errores).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), "se sale de la pantalla").toBeLessThanOrEqual(0);
    expect(await page.evaluate(() => document.documentElement.lang)).toBe(idioma ? "en" : "es-CR");
    for (const tema of ["claro", "oscuro"]) {
      await page.evaluate((t) => { ponerTema(t); document.getAnimations().forEach((a) => a.finish?.()); }, tema);
      await page.waitForTimeout(250);
      const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).exclude("iframe").analyze();
      expect(r.violations.map((v) => `${tema} ${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target + " " + (n.any[0]?.message || "").slice(0, 120)).join(" | ")}`)).toEqual([]);
    }
  });
}
