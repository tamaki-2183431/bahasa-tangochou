var VERSION='bahasa-23491027';
self.addEventListener('install',function(e){e.waitUntil(caches.open(VERSION).then(function(c){return c.addAll(['./','manifest.webmanifest','icons/icon-192-v2.png']);}).then(function(){return self.skipWaiting();}));});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(n){return n.indexOf('bahasa-')===0&&n!==VERSION;}).map(function(n){return caches.delete(n);}));}).then(function(){return self.clients.claim();}));});
self.addEventListener('fetch',function(e){
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(function(r){if(r.ok){var c=r.clone();caches.open(VERSION).then(function(k){k.put(e.request,c);});}return r;}).catch(function(){return caches.match(e.request,{ignoreSearch:true});}));
});
