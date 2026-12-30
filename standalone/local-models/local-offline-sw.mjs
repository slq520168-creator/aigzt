import {isOfflineShellAsset} from '/local-models/v4/offline-policy.mjs';
// Installed only by an explicit local-mode click. No API responses, auth, files,
// chats, or model weights enter this shell cache. Online requests are unchanged.
const cacheName='aigzt-local-shell:__LOCAL_OFFLINE_ASSET_VERSION__';
const assets=['/','/app.js?v=__LOCAL_OFFLINE_ASSET_VERSION__','/style.css?v=__LOCAL_OFFLINE_ASSET_VERSION__',
 ...['worker.mjs?tool=chat','worker.mjs?tool=chat-ocr','worker.mjs?tool=chat-tts','runner.mjs','runtime.mjs','wave.mjs','remote.mjs','chat-inference.mjs','chat-files.mjs','gguf-inference.mjs','gguf-worker.mjs','chat-session.mjs','chat-model-cache.mjs','manifest.json','offline-policy.mjs','ocr.mjs','asr.mjs','asr-vendor.mjs','asr-assets.mjs'].map(path=>'/local-models/v4/'+path)];
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 await cache.addAll(assets.map(path=>new Request(path,{cache:'reload',credentials:'omit'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('aigzt-local-shell:')&&key!==cacheName)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 if(event.request.method==='GET'&&url.origin===self.location.origin&&!url.search&&url.pathname.startsWith('/local-models/v4/tts-files/')){
  event.respondWith((async()=>{
   const shell=await caches.open(cacheName),m=await shell.match('/local-models/v4/manifest.json');
   const spec=m&&(await m.json()).models.kokoro;
   const key='kokoro/assets/'+url.pathname.slice('/local-models/v4/tts-files/'.length);
   const asset=spec?.files.find(a=>a.path===key);
   if(!asset)return new Response('Not found',{status:404});
   const name='aigzt-local-chat-v1:kokoro:'+spec.revision;
   if(!await caches.has(name))return new Response('Model not installed',{status:404});
   const cache=await caches.open(name),r=await cache.match(asset.url);
   if(!r?.ok||r.headers.get('x-aigzt-digest')!==(asset.sha256||asset.gitBlob)||r.headers.get('content-length')!==String(asset.size))return new Response('Model not installed',{status:404});
   return new Response(r.body,{headers:{'content-type':key.endsWith('.json')?'application/json':'application/octet-stream','content-length':String(asset.size)}});
  })());return;
 }
 if(!isOfflineShellAsset(event.request,self.location.origin))return;
 event.respondWith((async()=>{
  try{return await fetch(event.request)}catch(error){
   const cache=await caches.open(cacheName),url=new URL(event.request.url);
   const cached=await cache.match(event.request)||(url.pathname==='/index.html'?await cache.match('/'):null);
   if(cached)return cached;
   throw error;
  }
 })());
});
