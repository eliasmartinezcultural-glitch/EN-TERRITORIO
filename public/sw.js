const CACHE='en-territorio-v8';
const CORE=['./','./index.html','./styles.css?v=20261230-edicion1','./style/style.css','./app.js','./manifest.webmanifest','./icon.svg','./data/news.json','./data/archive.json'];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(CORE)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('en-territorio-')).map(key=>caches.delete(key)))).then(()=>self.registration.unregister()).then(()=>self.clients.claim()));});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin)return;
 if(url.pathname.endsWith('/data/news.json')||url.pathname.endsWith('/data/archive.json')){
  event.respondWith(fetch(request).then(response=>{if(response.ok){const copy=response.clone();const cacheUrl=url.pathname.endsWith('/data/archive.json')?new URL('./data/archive.json',self.registration.scope).href:new URL('./data/news.json',self.registration.scope).href;caches.open(CACHE).then(cache=>cache.put(cacheUrl,copy));}return response;}).catch(async()=>{const cacheUrl=url.pathname.endsWith('/data/archive.json')?new URL('./data/archive.json',self.registration.scope).href:new URL('./data/news.json',self.registration.scope).href;const cached=await caches.match(cacheUrl);return cached||Response.error();}));
  return;
 }
 if(request.mode==='navigate'){
  event.respondWith(fetch(request).then(response=>{const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(new URL('./index.html',self.registration.scope).href,copy));return response;}).catch(async()=>await caches.match(new URL('./index.html',self.registration.scope).href)||await caches.match(new URL('./',self.registration.scope).href)));
  return;
 }
 event.respondWith(caches.match(request).then(cached=>cached||fetch(request).then(response=>{if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(request,copy));}return response;})));
});
