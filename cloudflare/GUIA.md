# Arrancar los robots con Cloudflare

Son unos 10 minutos, gratis y una sola vez. Los menús pueden cambiar un poco de nombre.

**El permiso de GitHub es como una contraseña.** Pégalo solo en Cloudflare, en el paso 3. No lo envíes por chat ni lo guardes en el proyecto, que es público.

## 1. Crear el permiso en GitHub

1. En GitHub: tu foto → **Settings** → **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**.
2. **Token name:** `robots`.
3. **Expiration:** un año. Apunta la fecha: al vencer, los robots se detienen hasta que pongas uno nuevo.
4. **Repository access:** **Only select repositories** → `futbol-tico`.
5. **Permissions**, en los permisos del repositorio: **Actions** → **Read and write**. Nada más (GitHub añade solo *Metadata*, de lectura).
6. **Generate token**. Deja esa pestaña abierta: el permiso se muestra una sola vez.

## 2. Crear el programa en Cloudflare

1. Crea una cuenta en <https://dash.cloudflare.com/sign-up>, con el plan gratuito.
2. **Workers & Pages** → crear un Worker con la plantilla **Hello World**. Nombre: `robots`. → **Deploy**.
3. **Edit code**: borra todo, pega el contenido de `robots.js` y pulsa **Deploy**.

## 3. Guardar el permiso

1. En el Worker: **Settings** → **Variables and Secrets** → **Add**.
2. **Type:** Secret. **Name:** `GITHUB_TOKEN`. **Value:** pega el permiso del paso 1, que empieza por `github_pat_`.
3. Pulsa el botón azul **Deploy**.

## 4. Poner el horario

1. En el Worker: **Settings** → **Triggers** → **Cron Triggers** → añadir uno.
2. Expresión: `*/5 * * * *`. Guarda.

Puede tardar hasta 15 minutos en empezar.

## Comprobar que funciona

En GitHub, pestaña **Actions**: deben aparecer ejecuciones de «Noticias» cada 5 minutos, y de «Actualizar datos» cada 2 horas. Si no aparecen, mira **Settings** → **Trigger Events** → **View events** en el Worker:

| Error | Qué significa |
|---|---|
| Falta el secreto GITHUB_TOKEN | El nombre del secreto no es exactamente ese. |
| 401 | El permiso está mal copiado o venció. |
| 403 o 404 | Al permiso le falta **Actions: Read and write**, o no incluye `futbol-tico`. |
| 422 | El archivo del robot en GitHub no acepta el aviso. |

Para detenerlo, borra el cron en Cloudflare y el permiso en GitHub.
