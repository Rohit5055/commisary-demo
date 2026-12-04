const scope = self.registration.scope;
const prefix = 'commissary-training:'+scope+':';
const cacheName = prefix+'1';
const files = ['index.html','styles.css','counter.js','ledger.js'].map(p=>new URL(p,scope).href);
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{const cache=await caches.open(cacheName);await cache.addAll(files);await self.skipWaiting();})());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()) if(key.startsWith(prefix) && key!==cacheName) await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET') return;
  const url=new URL(event.request.url);
  const filename=url.href.split('?')[0];
  const key=(url.pathname===new URL(scope).pathname && event.request.mode==='navigate')?files[0]:filename;
  if(files.includes(key)) event.respondWith((async()=>(await (await caches.open(cacheName)).match(key)) || fetch(event.request))());
});
