import {createArtifactStore} from './remote.mjs?v=download2';
import {createLargeModelFiles} from './large-model-file.mjs?v=disk4';

export function selectMobileQwenRuntime(manifest,n=globalThis.navigator,forceApple=false){
 const apple=forceApple||/iPhone|iPad|iPod/i.test(n?.userAgent||'')||(n?.platform==='MacIntel'&&n?.maxTouchPoints>1);
 if(!apple||!manifest.models.qwen3_06b||!manifest.qwenMobileRuntime?.length)return manifest;
 return {...manifest,models:{...manifest.models,qwen3_06b:{...manifest.models.qwen3_06b,runtime:manifest.qwenMobileRuntime}}};
}
const SHARED_RUNTIME='aigzt-local-v1';
export const perChatModelCache=(key,revision)=>'aigzt-local-chat-v1:'+key+':'+(revision||'v1');
function validCached(r,a){
 return Boolean(r?.ok&&r.headers.get('content-length')===String(a.size)&&r.headers.get('x-aigzt-digest')===(a.sha256||a.gitBlob));
}
export function createChatModelCache({manifest,storage=globalThis.caches,estimate=()=>globalThis.navigator?.storage?.estimate?.(),fetcher=fetch,createSHA256,getDirectory,largeFile=(key,asset)=>key==="qwen3_06b"&&asset.size>=32*1024*1024&&!!asset.sha256}={}){
 const busy=new Set(),disk=createLargeModelFiles({getDirectory,fetcher,createSHA256});
 const model=key=>{if(!Object.hasOwn(manifest.models,key))throw Error('该本地模型不存在');return manifest.models[key]};
 const groups=key=>[{name:SHARED_RUNTIME,files:model(key).requiresRuntime===false?[]:(model(key).runtime||manifest.runtime||[])},{name:perChatModelCache(key,model(key).revision),files:model(key).files}];
 async function status(key){
  if(!storage)throw Error('浏览器不支持本机缓存');
  let loaded=0,total=0,missing=0,downloadSupported=true,needsVerify=false,modelMissing=0,engineMissingBytes=0;
  for(const group of groups(key)){
   const cache=await storage.has(group.name)?await storage.open(group.name):null;
   for(const asset of group.files){
    total+=asset.size;const r=await cache?.match(asset.url);
    if(validCached(r,asset))loaded+=asset.size;
    else if(largeFile(key,asset)){
     const part=await disk.status(asset);loaded+=part.loaded;downloadSupported&&=part.supported||part.ready;needsVerify||=part.needsVerify===true;if(!part.ready){missing++;modelMissing++;}
    }else{missing++;if(group.name===SHARED_RUNTIME)engineMissingBytes+=asset.size;else modelMissing++;}
   }
  }
  return {ready:missing===0,loaded,total,missing,downloadSupported,needsVerify,modelReady:modelMissing===0,engineMissingBytes};
 }
 async function download(key,{signal,onProgress=()=>{}}={}){
  model(key);if(busy.has(key))throw Error('模型正在下载');
  busy.add(key);
  try{
   signal?.throwIfAborted();
   const before=await status(key);if(before.ready){onProgress(before);return before;}
   if(before.downloadSupported===false)throw Error('此浏览器不支持安全的大文件保存，未开始下载');
   // Fail before any network request if the device cannot open a durable writer.
   for(const group of groups(key))for(const asset of group.files)if(largeFile(key,asset)){
    const cache=await storage.has(group.name)?await storage.open(group.name):null;
    if(!validCached(await cache?.match(asset.url),asset)&&!(await disk.status(asset)).ready)await disk.preflight(asset);
   }
   const space=await estimate?.();
   if(space&&Number.isFinite(space.quota)&&Number.isFinite(space.usage)&&space.quota-space.usage<before.total-before.loaded)throw Error('本机存储空间不足');
   let settled=before.loaded,lastEmission=0;
   onProgress({...before,phase:"download"});
   for(const group of groups(key)){
    const cache=await storage.open(group.name);
    const store=createArtifactStore({cache,fetcher,signal,createSHA256,onBytes:(asset,n)=>{const now=Date.now();if(n===asset.size||now-lastEmission>=100){lastEmission=now;onProgress({phase:"download",ready:false,loaded:settled+n,total:before.total,file:asset.path})}}});
    for(const asset of group.files){
     signal?.throwIfAborted();
     if(validCached(await cache.match(asset.url),asset))continue;
     if(largeFile(key,asset)){
      const part=await disk.status(asset);if(part.ready)continue;
      settled-=part.loaded;
      await disk.download(asset,{signal,onProgress:p=>{
       const now=Date.now();if(p.loaded===p.total||p.loaded===0||now-lastEmission>=100){
        lastEmission=now;onProgress({phase:p.phase,ready:false,loaded:p.phase==="verify"?p.loaded:settled+p.loaded,total:p.phase==="verify"?p.total:before.total,file:asset.path});
       }
      }});
      settled+=asset.size;onProgress({phase:"saved",ready:false,loaded:settled,total:before.total,file:asset.path});continue;
     }
     await store.get(asset);
     signal?.throwIfAborted();
     if(!validCached(await cache.match(asset.url),asset))throw Error('模型文件未能持久保存，检查本机存储空间');
     settled+=asset.size;
     onProgress({ready:false,loaded:settled,total:before.total,file:asset.path});
    }
   }
   const result=await status(key);if(!result.ready)throw Error('下载未完整保存');
   onProgress(result);return result;
  }finally{busy.delete(key)}
 }
 async function remove(key){
  if(busy.has(key))throw Error('请先取消下载');
  for(const asset of model(key).files)if(largeFile(key,asset)){
   const part=await disk.status(asset);if(part.loaded||part.ready)await disk.remove(asset);
  }
  return storage.delete(perChatModelCache(key,model(key).revision));
 }
 async function inferenceStore(key){
  if(!(await status(key)).ready)throw Error('请先完整下载本机模型');
  const lookup=new Map();
  for(const group of groups(key)){
   const cache=await storage.open(group.name);
   for(const asset of group.files)lookup.set(asset.url,{cache,asset});
  }
  return {async get(requested){
   const item=lookup.get(requested.url);
   if(!item||item.asset.size!==requested.size||(item.asset.sha256||item.asset.gitBlob)!==(requested.sha256||requested.gitBlob))throw Error('不在本机许可模型文件清单');
   const r=await item.cache.match(item.asset.url);
   if(validCached(r,item.asset))return r;
   if(largeFile(key,item.asset))return disk.response(item.asset);
   throw Error('本机模型文件缺失，请重新下载');
  }};
 }
 return {status,download,remove,inferenceStore};
}
