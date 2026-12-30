# kaphi1240.com
Sitio estático (HTML, CSS y JS sin dependencias) en Vercel.
- `*.html`: páginas (las escribe un generador que vive fuera del repo; no se editan a mano).
- `estilos.css`, `app.js`: estilos, herramientas (test, pedido, calculadora) y medición de clics a WhatsApp.
- `img/`, `video/`, `fonts/`: material optimizado. `vercel.json`: URLs limpias, redirección de `www` y caché.

Ver en local: `npx serve . -p 4322`

Cada enlace a `wa.me` lleva `data-origen`. Valores válidos: `flotante`, `nav`, `hero`, `contacto`, `catalogo`, `otro` o `cafes:<texto en minúsculas>`. Los eventos solo se guardan desde el dominio real.
