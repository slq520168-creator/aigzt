import {isOfflineShellAsset} from '/local-models/v4/offline-policy.mjs?v=disk4';
// Installed only by an explicit local-mode click. No API responses, auth, files,
// chats, or model weights enter this shell cache. Online requests are unchanged.
const cacheName='aigzt-local-shell:__LOCAL_OFFLINE_ASSET_VERSION__';
const assets=['/','/app.js?v=__LOCAL_OFFLINE_ASSET_VERSION__','/style.css?v=__LOCAL_OFFLINE_ASSET_VERSION__',
 ...['worker.mjs?tool=chat&rev=download2','worker.mjs?tool=chat&rev=disk4','worker.mjs?tool=chat&rev=cpu1','worker.mjs?tool=chat&rev=cpu1&profile=apple-mobile','worker.mjs?tool=chat-ocr&rev=download2','worker.mjs?tool=chat-tts&rev=download2','runner.mjs','runtime.mjs','wave.mjs','remote.mjs','remote.mjs?v=download2','remote.mjs?v=cpu1','chat-inference.mjs','chat-inference.mjs?v=download2','chat-inference.mjs?v=cpu1','chat-files.mjs','gguf-inference.mjs?v=download2','gguf-inference.mjs?v=resume1','gguf-inference.mjs?v=resume2','gguf-inference.mjs?v=resume3','gguf-worker.mjs?rev=download2','gguf-worker.mjs?rev=mobileq4','gguf-worker.mjs?rev=mobileq4&profile=apple-mobile','gguf-worker.mjs?rev=resume1','gguf-worker.mjs?rev=resume1&profile=apple-mobile','gguf-worker.mjs?rev=resume2','gguf-worker.mjs?rev=resume2&profile=apple-mobile','gguf-worker.mjs?rev=resume3','gguf-worker.mjs?rev=resume3&profile=apple-mobile','chat-session.mjs','chat-model-cache.mjs?v=download2','chat-model-cache.mjs?v=disk4','chat-model-cache.mjs?v=cpu1','large-model-file.mjs?v=disk4','manifest.json','manifest.json?v=cpu1','manifest.json?v=mobileq4','offline-policy.mjs?v=disk4','hash-wasm-4.12.0.mjs','ocr.mjs','asr.mjs','asr-vendor.mjs','asr-assets.mjs'].map(path=>'/local-models/v4/'+path)];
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
