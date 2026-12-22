const V='diario-fvg-v5';
const FILES=["./", "./index.html", "./app.js", "./core.js", "./history.js", "./be-core.js", "./be-ui.js", "./mt5-core.js", "./mt5-ui.js", "./upgrade.js", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(FILES.map(f=>fetch(f,{cache:'reload'}).then(r=>{if(!r.ok)throw Error(f);return c.put(f,r)})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{const old=(await caches.keys()).filter(k=>k!==V);await Promise.all(old.map(k=>caches.delete(k)));await self.clients.claim();
 if(old.length)for(const c of await self.clients.matchAll({type:'window'}))try{await c.navigate(c.url)}catch(_){}})())});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok&&new URL(e.request.url).origin===location.origin){const cp=r.clone();caches.open(V).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
