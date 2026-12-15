/* Arranca a su hora los robots de GitHub Actions. Va en un Worker gratuito de Cloudflare (ver GUIA.md).
   Cloudflare lo despierta cada 5 minutos y él decide qué toca, siempre en hora UTC.
   No tiene dirección web que atender: nadie puede activarlo desde fuera. */
const REPO = "samuelarayacampos1207/futbol-tico";

function queToca(hora) {
  const d = new Date(hora), h = d.getUTCHours(), m = d.getUTCMinutes();
  const toca = [["noticias.yml"]];
  if (d.getUTCDay() === 0 && h === 9 && m === 40) toca.push(["actualizar.yml", { completo: "true" }]); // domingos: también historia y fotos
  else if (h % 2 === 0 && m === 15) toca.push(["actualizar.yml", { completo: "false" }]);
  return toca;
}

async function arrancar(permiso, [robot, inputs]) {
  const r = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/${robot}/dispatches`, {
    method: "POST",
    headers: { Authorization: `Bearer ${permiso}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "cloudflare-worker" },
    body: JSON.stringify({ ref: "main", ...(inputs && { inputs }) }),
  });
  if (!r.ok) throw new Error(`${robot}: GitHub respondió ${r.status}`);
  console.log(`${robot}: en marcha`);
}

export default {
  async scheduled(evento, env) {
    if (!env.GITHUB_TOKEN) throw new Error("Falta el secreto GITHUB_TOKEN");
    // Si uno falla, el otro arranca igual; el error queda a la vista en Cloudflare
    const fallos = (await Promise.allSettled(queToca(evento.scheduledTime).map((x) => arrancar(env.GITHUB_TOKEN, x)))).filter((x) => x.status === "rejected");
    if (fallos.length) throw new Error(fallos.map((x) => x.reason.message).join("; "));
  },
};
