import {localPartitionMap,localTightMemory} from './runtime.mjs';
// The production Worker can fetch only pinned public static files, never inference APIs.
const toHex=buf=>Array.from(new Uint8Array(buf),x=>x.toString(16).padStart(2,'0')).join('');
const integrity=hex=>'sha256-'+btoa(String.fromCharCode(...hex.match(/../g).map(x=>parseInt(x,16))));
export function createArtifactStore({cache,fetcher=fetch,onReady=()=>{},onBytes=null,signal,createSHA256}={}){
 const inflight=new Map();
 return {async get(asset){
  signal?.throwIfAborted();
  const u=new URL(asset.url);
  if(!['https://cdn.jsdelivr.net','https://huggingface.co','https://paddle-model-ecology.bj.bcebos.com'].includes(u.origin)||!Number.isSafeInteger(asset.size)||
     (!/^[a-f0-9]{64}$/.test(asset.sha256||'')&&!/^[a-f0-9]{40}$/.test(asset.gitBlob||'')))throw Error('invalid artifact');
  const key=asset.url,digest=asset.sha256||asset.gitBlob;
  const headers={'content-length':String(asset.size),'x-aigzt-digest':digest};
  let stored;try{stored=await cache?.match(key)}catch{}
  if(stored?.ok&&stored.headers.get('x-aigzt-digest')===digest&&stored.headers.get('content-length')===headers['content-length']){
   onReady(asset);
   return stored;
  }
  const operation=async()=>{
   // Browser SRI buffers large responses before exposing a readable body.
   // With a pinned streaming hasher verify every byte ourselves before caching.
   const streamingHash=onBytes&&asset.sha256&&createSHA256?await createSHA256():null;
   streamingHash?.init();
   const downloaded=await fetcher(key,{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',
    ...(signal?{signal}:{}),...(asset.sha256&&!streamingHash?{integrity:integrity(asset.sha256)}:{})});
   if(!downloaded.ok||!downloaded.body)throw Error('static artifact HTTP '+downloaded.status);
   if(asset.gitBlob&&asset.size>2_000_000)throw Error('invalid config');
   // One immutable Blob backs the cache and concurrent readers without tee buffering.
   signal?.throwIfAborted();
   let body;
   if(onBytes){
    const reader=downloaded.body.getReader(),parts=[];let transferred=0;
    try{
     for(;;){
      signal?.throwIfAborted();
      const {done,value}=await reader.read();if(done)break;
      transferred+=value.byteLength;if(transferred>asset.size)throw Error('invalid static artifact length');
      streamingHash?.update(value);parts.push(value);onBytes(asset,transferred);
     }
     body=new Blob(parts);
    }finally{if(signal?.aborted)await reader.cancel().catch(()=>{});reader.releaseLock()}
   }else body=await downloaded.blob();
   signal?.throwIfAborted();
   if(body.size!==asset.size)throw Error('invalid static artifact length');
   if(streamingHash&&streamingHash.digest('hex')!==asset.sha256)throw Error('invalid static artifact fingerprint');
   if(asset.gitBlob){
    const bytes=new Uint8Array(await body.arrayBuffer());
    const prefix=new TextEncoder().encode('blob '+bytes.length+'\0'),raw=new Uint8Array(prefix.length+bytes.length);
    raw.set(prefix);raw.set(bytes,prefix.length);
    if(toHex(await crypto.subtle.digest('SHA-1',raw))!==asset.gitBlob)throw Error('invalid config fingerprint');
   }
   signal?.throwIfAborted();
   try{await cache?.put(key,new Response(body,{headers}))}catch{}
   return body;
  };
  const identity=key+'#'+digest;
  if(!inflight.has(identity))inflight.set(identity,operation().finally(()=>inflight.delete(identity)));
  const body=await inflight.get(identity);
  onReady(asset);
  return new Response(body,{headers});
 }};
}
export function modelCacheFor(prefix,files,store){
 const known=new Map(files.map(asset=>[prefix+asset.path.replace(/^models\//,''),asset]));
 return {async match(key){
  const asset=known.get(String(key));
  return asset?store.get(asset):new Response(null,{status:404});
 },async put(){}};
}
export async function prepareLocalAssets({model,progress,scope}){
 const manifest=await fetch(new URL('./manifest.json',scope),{credentials:'omit'}).then(r=>{if(!r.ok)throw Error('missing manifest');return r.json()});
 const selected=manifest.models[model];
 if(!selected)throw Error('model not published');
 let cache;try{cache=await caches.open('aigzt-local-v1')}catch{}
 const store=createArtifactStore({cache,onReady:asset=>progress({phase:'asset',file:asset.path,loaded:asset.size,total:asset.size})});
 return {manifest,selected,store,cache};
}
export async function prepareTransformers({model,progress,settings,scope,prepared=null}){
 const {manifest,selected,store,cache}=prepared||await prepareLocalAssets({model,progress,scope});
 // Begin the largest model asset alongside runtime downloads only when it can be
 // cached, so pipeline init can reuse it and no browser downloads at page load.
 const largest=selected.files.reduce((a,b)=>a.size>=b.size?a:b);
 // Stop warming if storage is disabled/full; consume at most one warmed response.
 const constrained=localTightMemory();
 let warmed=cache&&!constrained?store.get(largest).catch(()=>null):null;
 const runtimeAssets=selected.runtime||manifest.runtime;
 const urls=Object.fromEntries(await localPartitionMap(runtimeAssets,async asset=>{
  const r=await store.get(asset);
  return [asset.path,URL.createObjectURL(new Blob([await r.blob()],{type:asset.path.endsWith('.wasm')?'application/wasm':'text/javascript'}))];
 },constrained));
 const runtime=await import(urls['transformers.min.js']);
 const prefix=new URL('./model-files/',scope).pathname;
 settings(runtime);
 runtime.env.localModelPath=prefix;
 runtime.env.useBrowserCache=false;runtime.env.useCustomCache=true;
 runtime.env.customCache=modelCacheFor(prefix,selected.files,{get:asset=>{
  const ready=asset===largest?warmed:null;
  if(ready)warmed=null;
  return ready?ready.then(r=>r||store.get(asset)):store.get(asset);
 }});
 runtime.env.backends.onnx.wasm.wasmPaths=urls['ort-wasm-simd-threaded.mjs']?{mjs:urls['ort-wasm-simd-threaded.mjs'],wasm:urls['ort-wasm-simd-threaded.wasm']}:{mjs:urls['ort-wasm-simd-threaded.jsep.mjs'],wasm:urls['ort-wasm-simd-threaded.jsep.wasm']};
 return runtime;
}
