# Cómo ver, publicar y deshacer

Nada de esto está publicado todavía. Los cambios están en la rama `mejora-total`, solo en esta computadora.

## 1. Verlo en la computadora

En la carpeta del proyecto:

```powershell
py ver.py
```

Se abre solo en <http://localhost:8125>. Para cerrarlo, Ctrl+C.

Para verlo desde el teléfono hace falta publicarlo. El modo «sin conexión» y la instalación solo funcionan en `localhost` o en la dirección publicada.

## 2. Revisar antes de publicar

```powershell
py generar_paginas.py
```

```powershell
py revisar_datos.py
```

```powershell
py revisar_enlaces.py
```

Los dos últimos deben terminar en «0 errores» y «0 problemas». Los avisos son rarezas de ESPN y no impiden publicar.

Las pruebas completas necesitan Node (gratis, <https://nodejs.org>). Desde la carpeta `pruebas`:

```powershell
npm ci
```

```powershell
npx playwright test
```

## 3. Publicar

Cloudflare Pages publica solo cada vez que cambia `main`. No hay que tocar nada en Cloudflare.

**Lo normal es pedírselo a Claude** con «Sí, publícalo». Estos son los pasos, por si hay que hacerlos a mano:

1. Evite las horas de partido.
2. Traiga lo último, porque los robots cambian los datos cada dos horas: `git fetch origin` y `git rebase origin/main`.
3. Si hay choques, en `js/datos.js`, `js/noticias.json`, `js/estadisticas-partidos.js` y `js/jugadores-partidos.json` quédese con la versión de `origin/main`. Los `.html`, `sitemap.xml`, `js/todo*.js` y `css/todo.css` se vuelven a crear en el paso siguiente.
4. `py generar_paginas.py`, las dos revisiones de arriba y un commit.
5. `git push origin mejora-total:main`.
6. En un par de minutos, revise <https://futboltico.pages.dev>, <https://futboltico.pages.dev/en/> y <https://futboltico.pages.dev/partidos/cuadro/>.
7. En GitHub → **Actions**, ejecute «Actualizar datos» una vez y compruebe que termine en verde.

Después, en [Search Console](https://search.google.com/search-console), vuelva a enviar `sitemap.xml`: ahora trae también las direcciones en inglés.

## 4. Opcional: estadísticas de visitas

Sin cookies y gratis. En Cloudflare: **Workers & Pages** → `futboltico` → **Metrics** → **Web Analytics** → **Enable**. No hay que cambiar el código. Está apagado porque es una decisión suya y cambia una configuración de su cuenta.

## 5. Opcional: avisos al teléfono

El código está listo y probado, pero apagado: el botón no sale mientras falten los dos datos del paso 6. Son unos 15 minutos.

1. Abra [cloudflare/claves.html](../cloudflare/claves.html) en su computadora y pulse **Crear claves**. Déjela abierta.
2. En Cloudflare: **Storage & Databases** → **D1** → **Create**. Nombre: `avisos`.
3. **Workers & Pages** → crear un Worker llamado `avisos` → **Edit code** → pegue `cloudflare/avisos.js` → **Deploy**.
4. En el Worker, **Settings** → **Bindings** → añadir **D1 database** con el nombre `DB` y la base `avisos`.
5. **Settings** → **Variables and Secrets**:
   - `CLAVE_PUBLICA` (texto) y `CLAVE_PRIVADA` (**Secret**), las del paso 1.
   - `CONTACTO` (texto): `https://futboltico.pages.dev`.
   - **Triggers** → **Cron**: `* * * * *`.
6. En `js/instalar.js`, escriba en `AVISOS` la dirección del Worker (sin barra al final) y la clave **pública**. Ejecute `py generar_paginas.py` y publique.

**La clave privada es como una contraseña**: solo va en Cloudflare, nunca en el proyecto ni en el chat.

**Límites del plan gratis.** Salen 30 avisos por minuto; si 300 personas siguen al mismo club, el último llega diez minutos después. Con más gente convendría el plan de pago de Workers. En iPhone, los avisos solo llegan si la persona añadió el sitio a su pantalla de inicio.

## 6. Deshacer

**Lo más rápido:** Cloudflare → **Workers & Pages** → `futboltico` → **Deployments** → en la versión anterior, **⋯** → **Rollback to this deployment**. Vuelve en segundos. El siguiente cambio de los robots publicaría otra vez lo nuevo, así que después hay que deshacerlo también en GitHub:

1. `git revert --no-edit VERSION_ANTERIOR..main` (no borra historia).
2. `git push origin main`.

**Importante:** la versión nueva deja en los navegadores un archivo que guarda páginas (`sw.js`). Si vuelve atrás, no lo borre sin más: reemplace `sw.js` por esto, para que se retire solo:

```js
addEventListener("install", () => skipWaiting());
addEventListener("activate", (ev) => ev.waitUntil(caches.keys().then((ks) => Promise.all(ks.map((k) => caches.delete(k)))).then(() => registration.unregister())));
```

Aunque no se haga, nadie se queda con datos viejos: con internet, la página siempre pide primero lo más nuevo.

## 7. Al empezar el Clausura

Lo de siempre: enlazar los partidos con Sofascore y vaciar `sancionados` en `js/reglamento.js`. Las probabilidades y el cuadro final se adaptan solos: cuando ESPN publique el calendario, usan los partidos reales en vez del formato.
