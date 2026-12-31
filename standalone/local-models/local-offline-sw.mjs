/* BUILD OFFLINE POLICY */
// Installed only by an explicit local-mode click. No API responses, auth, files,
// chats, or model weights enter this shell cache. Online requests are unchanged.
const cacheName='aigzt-local-shell:__LOCAL_OFFLINE_ASSET_VERSION__';
const assets=['/','/app.js?v=__LOCAL_OFFLINE_ASSET_VERSION__','/style.css?v=__LOCAL_OFFLINE_ASSET_VERSION__',
 ...['worker.mjs?tool=chat&rev=download2','worker.mjs?tool=chat&rev=disk4','worker.mjs?tool=chat&rev=cpu1','worker.mjs?tool=chat&rev=cpu1&profile=apple-mobile','worker.mjs?tool=chat-ocr&rev=download2','worker.mjs?tool=chat-tts&rev=download2','runner.mjs','runtime.mjs','wave.mjs','remote.mjs','remote.mjs?v=download2','remote.mjs?v=cpu1','chat-inference.mjs','chat-inference.mjs?v=download2','chat-inference.mjs?v=cpu1','chat-files.mjs','gguf-inference.mjs?v=download2','gguf-inference.mjs?v=resume1','gguf-inference.mjs?v=resume2','gguf-inference.mjs?v=resume3','gguf-worker.mjs?rev=download2','gguf-worker.mjs?rev=mobileq4','gguf-worker.mjs?rev=mobileq4&profile=apple-mobile','gguf-worker.mjs?rev=resume1','gguf-worker.mjs?rev=resume1&profile=apple-mobile','gguf-worker.mjs?rev=resume2','gguf-worker.mjs?rev=resume2&profile=apple-mobile','gguf-worker.mjs?rev=resume3','gguf-worker.mjs?rev=resume3&profile=apple-mobile','chat-session.mjs','chat-model-cache.mjs?v=download2','chat-model-cache.mjs?v=disk4','chat-model-cache.mjs?v=cpu1','large-model-file.mjs?v=disk4','manifest.json','manifest.json?v=cpu1','manifest.json?v=mobileq4','offline-policy.mjs?v=disk4','hash-wasm-4.12.0.mjs','ocr.mjs','asr.mjs','asr-vendor.mjs','asr-assets.mjs'].map(path=>'/local-models/v4/'+path)];
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 // Keep installation bounded instead of starting every request in one addAll.
 // Verify that the root actually references this build before activation.
 const paths=assets.filter(p=>!/(?:gguf-(?:worker|inference)\.mjs.*(?:rev|v)=(?:download2|mobileq4|resume1|resume2))(?:&|$)/.test(p));
 for(let i=0;i<paths.length;i+=4){
  await Promise.all(paths.slice(i,i+4).map(async path=>{
   const req=new Request(path,{cache:'reload',credentials:'omit'});
   const r=await fetch(req);
   if(!r.ok||r.redirected)throw Error('离线文件未就绪: '+path);
   if(path==='/'){
    const html=await r.clone().text();
    if(!html.includes('/app.js?v=__LOCAL_OFFLINE_ASSET_VERSION__')||!html.includes('/style.css?v=__LOCAL_OFFLINE_ASSET_VERSION__'))throw Error('离线版本不一致');
   }
   await cache.put(req,r);
  }));
 }
 // Cosmetic icons must not prevent the main application from opening.
 await Promise.all(['/manifest.webmanifest?v=58','/app-icon-192.png?v=58','/apple-touch-icon.png?v=58'].map(async path=>{
  try{const req=new Request(path,{cache:'reload',credentials:'omit'}),r=await fetch(req);if(r.ok)await cache.put(req,r)}catch{}
 }));
 await cache.put(new Request("/local-models/v4/offline-ready"),new Response("__LOCAL_OFFLINE_ASSET_VERSION__"));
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
 const cosmetic=url.origin===self.location.origin&&event.request.method==='GET'&&['/manifest.webmanifest','/app-icon-192.png','/apple-touch-icon.png'].includes(url.pathname);
 if(!cosmetic&&!isOfflineShellAsset(event.request,self.location.origin))return;
 event.respondWith((async()=>{
  const cache=await caches.open(cacheName);
  const navigation=event.request.mode==='navigate'&&['/','/index.html'].includes(url.pathname);
  const cached=await cache.match(event.request)||(navigation?await cache.match('/'):null);
  const offline=async()=>{
   if(!navigation)return cached;
   // The network indicator can be true when the phone has no internet.
   // Mark only the cached, public HTML response; preserve its original CSP.
   const html=(await cached.text()).replace(/<html(?=\s|>)/i,'<html data-aigzt-offline="1"');
   const h=new Headers(cached.headers);h.delete('content-length');h.delete('content-encoding');h.delete('etag');
   return new Response(html,{status:200,headers:h});
  };
  // Exact versioned shell JS/CSS and explicitly installed local modules
  // can load without a network request. Unknown versioned files never use
  // a different cached version.
  if(cached&&!navigation&&(['/app.js','/style.css'].includes(url.pathname)||url.pathname.startsWith('/local-models/v4/')||cosmetic))return cached;
  if(cached&&self.navigator.onLine===false)return offline();
  let timer;
  try{
   const ctl=new AbortController();
   if(cached)timer=setTimeout(()=>ctl.abort(),4000);
   const result=await fetch(event.request,{signal:ctl.signal});
   if(cached&&result.status>=500)return offline();
   return result;
  }catch(error){if(cached)return offline();throw error}
  finally{clearTimeout(timer)}
 })());
});
