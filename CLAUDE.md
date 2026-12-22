# Automaton — notas para Claude

## Cómo hablar con el dueño (SIEMPRE)

- Responder en español, en lenguaje sencillo.
- **Cada vez que haya algo que el dueño tenga que hacer él mismo** (poner una clave en Render, generar claves
  en Alpaca, crear una cuenta, pulsar algo en una web…), darlo como **pasos numerados** y, en cada paso,
  **el enlace directo** a la página donde se hace. Nunca un paso sin su enlace.
  Ejemplo: «1. Entra en Render: https://dashboard.render.com → abre el servicio `autokill` → Environment».
- «Súbelo» significa: commit y push a la rama de trabajo y también a `main` (Render despliega desde `main`).

## Cómo está montado

- La app (PWA) es `index.html` + `js/a1.js`…`js/a8.js`. El servidor 24/7 (`agent/server.js`) carga esos mismos
  archivos en una caja de arena (vm) y corre en Render (https://autokill.onrender.com) dentro de la imagen
  `kronos/Dockerfile`, vigilado por `kronos/app.py`.
- El servidor guarda su estado en la rama `estado` (`agent.json.gz`, comprimido, cada 30 min y en cada compra/venta):
  se puede leer con `git fetch origin estado && git show FETCH_HEAD:agent.json.gz | gunzip` para auditar qué hace el bot.
- Render (plan gratis) da **5 GB de datos de salida al mes**; si se pasan, suspende el servicio (pasó el 20/12/2026 porque
  se subía el estado sin comprimir, 1,8 MB cada 10 min). Antes de añadir algo que envíe datos a menudo, calcular cuánto gasta.
- La salud del servidor sale en los registros del flujo de GitHub «Mantener despierto el servidor».
- **No arrancar `agent/server.js` en local con `GITHUB_TOKEN` puesto**: podría sobrescribir el estado real.
  Para probar: `env -u GITHUB_TOKEN AGENT_PORT=7123 WEB_DIR=$PWD/js node agent/server.js`.
- Datos de bolsa: Alpaca (claves en Render) y, si Alpaca rechaza las claves, Yahoo Finance como reserva.
- Comité de 12 inversores: `agent/comite.js`, necesita `ANTHROPIC_API_KEY` en Render.
