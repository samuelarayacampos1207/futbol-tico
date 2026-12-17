// Abre el sitio con ver.py y lo recorre en un celular angosto y en una computadora
const { defineConfig } = require("@playwright/test");
const puerto = process.env.PUERTO || 8190;
module.exports = defineConfig({
  testDir: ".",
  outputDir: "resultados",
  timeout: 45000,
  workers: process.env.CI ? 2 : 4,
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: { baseURL: `http://localhost:${puerto}`, channel: process.env.CI ? undefined : "chrome", locale: "es-CR", timezoneId: "America/Costa_Rica" },
  projects: [
    { name: "celular", use: { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true } },
    { name: "computadora", use: { viewport: { width: 1280, height: 900 } } },
  ],
  webServer: { command: `${process.platform === "win32" ? "py" : "python3"} ../ver.py --sin-abrir ${puerto}`, url: `http://localhost:${puerto}/`, reuseExistingServer: true },
});
