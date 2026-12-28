const P="yasmin-",V=P+"9547d1d3",F=["./", "app.js", "art.js", "base.css", "config.js", "fraunces-latin-400-normal.woff2", "fraunces-latin-600-normal.woff2", "icon-192.png", "icon-512.png", "index.html", "manifest.webmanifest", "manrope-latin-400-normal.woff2", "manrope-latin-700-normal.woff2", "maskable-512.png", "theme.css"];
self.addEventListener("install",e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith(P)&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{if(e.request.method!=="GET")return;e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)));});
