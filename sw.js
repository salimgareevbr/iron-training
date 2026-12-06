/* IRON 2.0: code cache is separate from local training data. */
const CACHE='iron-v2.0.1';
const FILES=["./", "./index.html", "./styles.css?v=2.0.1", "./app.js?v=2.0.1", "./catalog.js?v=2.0.1", "./core.js?v=2.0.1", "./anatomy.js?v=2.0.1", "./machines.js?v=2.0.1", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./assets/machines/lf-legcurl.png", "./assets/machines/lf-legpress.png", "./assets/machines/lf-chest.png", "./assets/machines/lf-cable.png", "./assets/machines/lf-seatedcurl.png", "./assets/machines/lf-assisted.png", "./assets/machines/lf-shoulder.png", "./assets/machines/lf-smith.png", "./assets/machines/lf-pulldown.png", "./assets/machines/lf-fly.png", "./assets/machines/lf-row.png"];
const REMOTE_IMAGES=["https://www.lifefitness.com/Kentico13CoreBase/media/LFMedia/LifeFitnessImages/MediaSync/42-794-insignia-series-leg-extension-1-.jpg?h=630&w=1200"];
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES.map(url=>new Request(url,{cache:'reload'})))).then(async()=>{const cache=await caches.open(CACHE);await Promise.allSettled(REMOTE_IMAGES.map(async url=>{const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6000);try{const response=await fetch(new Request(url,{mode:'no-cors',cache:'reload',signal:controller.signal}));if(response.ok||response.type==='opaque')await cache.put(url,response)}finally{clearTimeout(timer)}}));await self.skipWaiting()})));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('iron-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET')return;
 if(REMOTE_IMAGES.includes(url.href)){event.respondWith(caches.match(request).then(cached=>cached||fetch(request).then(response=>{if(response.ok||response.type==='opaque'){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(request,copy));}return response})));return;}
 if(url.origin!==self.location.origin)return;
 if(request.mode==='navigate'){
   event.respondWith(fetch(request).then(response=>{if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put('./index.html',copy));}return response;}).catch(()=>caches.match('./index.html')));return;
 }
 event.respondWith(caches.match(request).then(cached=>cached||fetch(request).then(response=>{if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(request,copy));}return response;})));
});
