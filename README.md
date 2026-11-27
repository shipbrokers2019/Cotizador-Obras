# Cotizador APU

Aplicación web progresiva (PWA) **100 % offline** para presupuestos de obras y servicios con Análisis de Precios Unitarios (APU), adaptada al mercado venezolano (FCAS, bono alimentación, administración, utilidad, IVA 16 %, tasa BCV, cómputos métricos y valuaciones).

## Estructura del proyecto

- `index.html` — Estructura principal y diálogos de la PWA.
- `css/styles.css` — Estilos, tema claro/oscuro y tarjetas responsivas para móvil.
- `js/utils.js` — Utilidades de formato, diálogos, tema y consulta de tasa BCV.
- `js/ref-data.js` — Catálogo de referencia de insumos (Venezuela).
- `js/seed-quotes.js` — Cotizaciones de ejemplo (con capítulos) y biblioteca de partidas modelo.
- `js/calc.js` — Motor de cálculo APU, agrupación por capítulos, materiales, cómputos y valuaciones con tope de amortización.
- `js/storage.js` — Persistencia automática en **IndexedDB** (con migración transparente desde `localStorage` y *debounce*).
- `js/export.js` — Exportación a **Excel (`.xlsx`)** multi-hoja nativo, CSV y carga/descarga del catálogo.
- `js/pdf.js` — Generación de PDF de presupuestos (con capítulos y anexos) y valuaciones.
- `js/ui.js` — Renderizado de vistas, KPIs y actualizaciones incrementales.
- `js/app.js` — Manejo de eventos e inicialización.
- `sw.js` & `manifest.json` — Service Worker y manifiesto PWA.

## Cómo usar

- **Localmente:** Abre `index.html` directamente en tu navegador, o sirve la carpeta con cualquier servidor estático (`npx serve .` o `python -m http.server`).
- **Despliegue:** Sube la carpeta completa a Netlify, Vercel, Cloudflare Pages o GitHub Pages; no requiere compilación.
