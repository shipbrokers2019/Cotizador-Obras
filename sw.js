const CACHE = "cotizador-apu-v10";
const FILES = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/styles.css",
  "./js/utils.js",
  "./js/ref-data.js",
  "./js/seed-quotes.js",
  "./js/calc.js",
  "./js/storage.js",
  "./js/export.js",
  "./js/pdf.js",
  "./js/ui.js",
  "./js/app.js",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./jspdf.umd.min.js",
  "./jspdf.plugin.autotable.min.js"
];

const STATIC_RE = /\.(png|jpg|webp|svg|woff2?|ttf)$|jspdf/i;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener("fetch", e => {
  if(e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  // No cachear llamadas a APIs externas de tasa de cambio
  if(url.hostname.includes("dolarapi.com")) return;

  // Cache-first para activos estáticos pesados (librerías PDF, iconos, fuentes)
  if(STATIC_RE.test(url.pathname) || url.hostname.includes("fonts.g")){
    e.respondWith(
      caches.match(e.request).then(cached => cached || fetch(e.request).then(r => {
        if(r && r.ok && (r.type === "basic" || r.type === "cors")){
          const copy = r.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
        }
        return r;
      }))
    );
    return;
  }

  // Network-first con validación r.ok para archivos de la aplicación
  e.respondWith(
    fetch(e.request).then(r => {
      if(r && r.ok && r.type === "basic"){
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
      }
      return r;
    }).catch(() => caches.match(e.request).then(r => r || caches.match("./index.html")))
  );
});
