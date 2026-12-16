from pathlib import Path
import json,hashlib
files=sorted(f for f in Path('ensayo').rglob('*') if f.is_file() and f.name!='sw.js')
rev=hashlib.sha256(b''.join(f.read_bytes() for f in files)).hexdigest()[:16]
Path('ensayo/sw.js').write_text("const cacheName='taxi31-ensayo-"+rev+"';\nconst assets="+json.dumps(['./'+str(f.relative_to('ensayo')) for f in files],indent=2)+""";
const urls=new Set(assets.map(a=>new URL(a,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(assets)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('taxi31-ensayo-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);
 url.search='';
 if(url.href===self.registration.scope)url.pathname+='index.html';
 if(e.request.method==='GET'&&urls.has(url.href))e.respondWith(caches.open(cacheName).then(c=>c.match(url.href)).then(r=>r||fetch(e.request)));
});
""")
