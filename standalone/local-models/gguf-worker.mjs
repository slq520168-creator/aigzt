// Dedicated device-side GGUF worker. This file never calls a cloud inference endpoint.
import {createArtifactStore} from './remote.mjs?v=download2';
import {createGgufManager,createPinnedGgufFiles,inspectGgufWeights} from './gguf-inference.mjs?v=resume3';
import {validateLocalChat} from './chat-inference.mjs';
const RUNTIME_CACHE='aigzt-gguf-runtime-v1';
const MARKER_CACHE='aigzt-gguf-verified-v1';
let manifestFlight,runtimeFlight,loaded=null,keyInMemory=null,busy=false;
const manifest=()=>manifestFlight||=(async()=>{
 const r=await fetch(new URL('./manifest.json?v=mobileq4',import.meta.url),{credentials:'omit'});if(!r.ok)throw Error('本地模型清单不可用');
 return (await r.json()).gguf;
})();
const cached=(r,a)=>r?.ok&&r.headers.get('content-length')===String(a.size)&&r.headers.get('x-aigzt-digest')===a.sha256;
async function runtimeReady(data){const c=await caches.open(RUNTIME_CACHE);for(const a of data.runtime.filter(a=>a.path!=="hash-wasm.mjs"))if(!cached(await c.match(a.url),a))return false;return true}
async function loadRuntime(data,{download=false,progress=()=>{}}={}){
 if(runtimeFlight)return runtimeFlight;
 runtimeFlight=(async()=>{
  if(!navigator.storage?.getDirectory)throw Error('当前浏览器不支持模型本地文件存储');
  const cache=await caches.open(RUNTIME_CACHE),urls={};
  const assets=data.runtime.filter(a=>a.path!=="hash-wasm.mjs"),total=assets.reduce((n,a)=>n+a.size,0);
  let settled=0,lastEmission=0;
  for(const a of assets)if(cached(await cache.match(a.url),a))settled+=a.size;
  if(download&&settled<total)progress({phase:'engine',loaded:settled,total});
  const {createSHA256}=await import('./hash-wasm-4.12.0.mjs');
  const store=createArtifactStore({cache,createSHA256,onBytes:(asset,n)=>{const now=Date.now();if(n===asset.size||now-lastEmission>=100){lastEmission=now;progress({phase:'engine',loaded:settled+n,total})}}});
  for(const a of assets){
   let r=await cache.match(a.url);
   if(!cached(r,a)){if(!download)throw Error('请先下载本机 GGUF 引擎');r=await store.get(a);settled+=a.size;progress({phase:'engine',loaded:settled,total})}
   if(!cached(await cache.match(a.url),a))throw Error('本地引擎文件未能完整保存');
   // Management only needs the small JS adapter; never materialize both WASMs during a cache check or download.
   if(a.path==='wllama.mjs')urls[a.path]=URL.createObjectURL(new Blob([await r.blob()],{type:'text/javascript'}));
  }
  const lib=await import(urls['wllama.mjs']);
  const marks=await caches.open(MARKER_CACHE);
  const ref=key=>new URL('/local-models/v4/verified/'+encodeURIComponent(key),self.location.origin).href;
  const markerStore={has:async key=>!!(await marks.match(ref(key))),add:key=>marks.put(ref(key),new Response('verified')),delete:key=>marks.delete(ref(key))};
  const prepareWasm=async()=>{
   for(const a of assets.filter(a=>a.path.endsWith('.wasm'))){
    if(urls[a.path])continue;const r=await cache.match(a.url);if(!cached(r,a))throw Error('请先下载本机 GGUF 引擎');
    urls[a.path]=URL.createObjectURL(new Blob([await r.blob()],{type:'application/wasm'}));
   }
   return {wasm:urls['wllama.wasm'],compatWasm:urls['wllama-compat.wasm']};
  };
  return createGgufManager({...lib,createSHA256,markerStore,prepareWasm});
 })().catch(e=>{runtimeFlight=null;throw e});
 return runtimeFlight;
}
self.addEventListener('message',async({data})=>{
 const {id,key,input}=data||{};if(!Number.isSafeInteger(id))return;
 const progress=value=>self.postMessage({id,type:'progress',value});
 if(busy){self.postMessage({id,type:"error",message:"已有本机任务正在运行"});return;}
 busy=true;
 try{
  const info=await manifest(),spec=info.models[key];if(!spec)throw Error('该模型尚未开放');
  const size=spec.files.reduce((n,f)=>n+f.size,0);
  let value;
  if(input?.action==='status'&&!await runtimeReady(info)){
   // Engine cache can expire independently of OPFS weights. Never report those
   // weights as absent or re-fetch them merely because the engine needs repair.
   const physical=await inspectGgufWeights(spec,createPinnedGgufFiles());
   const cache=await caches.open(RUNTIME_CACHE);let engineMissingBytes=0;
   for(const asset of info.runtime.filter(a=>a.path!=="hash-wasm.mjs"))if(!cached(await cache.match(asset.url),asset))engineMissingBytes+=asset.size;
   value={ready:false,loaded:physical.loaded,total:size,needsVerify:physical.loaded===size,modelReady:physical.loaded===size,engineMissingBytes};
  }
  else{
   const manager=await loadRuntime(info,{download:input?.action==='download',progress});
   if(input?.action==='status')value=await manager.status(spec);
   else if(input?.action==='download')value=await manager.download(spec,{onProgress:progress});
   else if(input?.action==='remove'){if(loaded){await loaded.release();loaded=null;keyInMemory=null}value=await manager.remove(spec)}
   else{
    if(input?.action)throw Error('不支持该模型操作');
    const normalized=validateLocalChat(input,spec.vision);
    if(loaded&&keyInMemory!==key){await loaded.release();loaded=null}
    if(!loaded){
     progress({phase:'model-loading'});
     // Older mobile and non-isolated browsers use compatible CPU WASM; larger
     // models must actually load successfully on the current device.
     const gpu=!!(await navigator.gpu?.requestAdapter().catch(()=>null));
     const mobile=new URL(import.meta.url).searchParams.get('profile')==='apple-mobile'||/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent||'');
     const options={gpu:gpu&&!mobile,context:mobile&&key==='qwen3_06b_q4'?1024:mobile||spec.vision||size>2000000000?2048:4096,threads:crossOriginIsolated?Math.max(1,Math.min(4,navigator.hardwareConcurrency||1)):1};
     try{loaded=await manager.open(spec,options)}catch(e){if(!options.gpu)throw e;progress({phase:'fallback',backend:'wasm'});loaded=await manager.open(spec,{...options,gpu:false})}
     keyInMemory=key;
    }
    progress({phase:'text-inference'});
    value=await loaded.run(normalized,progress);
   }
  }
  self.postMessage({id,type:'result',value});
 }catch(e){self.postMessage({id,type:'error',message:String(e?.message||'本地 GGUF 运行失败').slice(0,240)})}finally{busy=false}
});
