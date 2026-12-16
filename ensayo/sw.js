const cacheName='taxi31-ensayo-141fbed86d338a97';
const assets=[
  "./apple-touch-icon.png",
  "./css/base.css",
  "./css/controles.css",
  "./css/ensayo.css",
  "./css/panel.css",
  "./css/reportes.css",
  "./icon-192.png",
  "./icon-512.png",
  "./index.html",
  "./js/anual.js",
  "./js/base.js",
  "./js/chofer.js",
  "./js/edicion.js",
  "./js/ensayo.js",
  "./js/finanzas.js",
  "./js/fotos.js",
  "./js/graficas.js",
  "./js/inicio.js",
  "./js/instalar.js",
  "./js/interfaz.js",
  "./js/pagos.js",
  "./js/panel.js",
  "./manifest.webmanifest"
];
const urls=new Set(assets.map(a=>new URL(a,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(assets)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('taxi31-ensayo-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);
 url.search='';
 if(url.href===self.registration.scope)url.pathname+='index.html';
 if(e.request.method==='GET'&&urls.has(url.href))e.respondWith(caches.open(cacheName).then(c=>c.match(url.href)).then(r=>r||fetch(e.request)));
});
