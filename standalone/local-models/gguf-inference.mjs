// GGUF candidate adapter. Only verified model definitions may be passed by a published catalog.
// No network reads happen in open() or inference. Large files remain in Wllama's OPFS cache.
export const ggufSource=spec=>{
 if(!/^[0-9a-f]{40}$/.test(spec.revision)||!/^[-.\w]+\/[-.\w]+$/.test(spec.repo)||!Array.isArray(spec.files)||spec.files.length!==(spec.vision?2:1))throw Error('模型清单无效');
 const urls=spec.files.map(f=>{
  if(!/^[-.\w]+\.gguf$/i.test(f.name)||!Number.isSafeInteger(f.size)||f.size<1||!(/^[0-9a-f]{64}$/.test(f.sha256)))throw Error('模型文件清单无效');
  return 'https://huggingface.co/'+spec.repo+'/resolve/'+spec.revision+'/'+f.name;
 });
 return {url:urls[0],...(spec.vision?{mmprojUrl:urls[1]}:{})};
};
export async function verifyGgufBlob(blob,file,{createSHA256,signal,onProgress=()=>{}}){
 if(blob.size!==file.size)throw Error('模型文件大小不一致');
 const hasher=await createSHA256();hasher.init();
 const reader=blob.stream().getReader();let n=0;
 try{
  while(true){signal?.throwIfAborted();const r=await reader.read();if(r.done)break;
   hasher.update(r.value);n+=r.value.length;onProgress(n);
  }
  if(n!==file.size||hasher.digest('hex')!==file.sha256)throw Error('模型文件校验失败');
 }finally{if(signal?.aborted)await reader.cancel().catch(()=>{});reader.releaseLock()}
 return true;
}
// Wllama 4.1.0 stores OPFS weights in "cache", SHA1(URL)_filename.
 // Preserve its existing files and write the same entries, never a second copy.
export async function ggufCacheKey(url){
 const digest=new Uint8Array(await crypto.subtle.digest('SHA-1',new TextEncoder().encode(url)));
 return Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('')+'_'+url.split('/').pop();
}
export function createPinnedGgufFiles({getDirectory=()=>navigator.storage.getDirectory(),fetcher=fetch,createSHA256}={}){
 let folder;const dir=()=>folder||=(async()=> (await getDirectory()).getDirectoryHandle('cache',{create:true}))().catch(e=>{folder=null;throw e});
 async function inspect(url,spec){
  const key=await ggufCacheKey(url);let handle;
  try{handle=await (await dir()).getFileHandle(key)}catch(e){if(e?.name==='NotFoundError')return {key,loaded:0};throw e}
  const blob=await handle.getFile();if(blob.size>spec.size)throw Error('本机文件长度异常，原文件已保留');
  return {key,loaded:blob.size,handle,blob};
 }
 async function save(url,spec,{signal,onProgress=()=>{}}={}){
  const prior=await inspect(url,spec),handle=prior.handle||await (await dir()).getFileHandle(prior.key,{create:true});
  let offset=prior.loaded,reader;
  if(offset<spec.size){
   if(typeof handle.createSyncAccessHandle!=='function')throw Error('本机不支持安全断点保存，未下载');
   const access=await handle.createSyncAccessHandle();
   try{
    offset=await access.getSize();if(offset>spec.size)throw Error('本机文件长度异常，原文件已保留');
    if(offset<spec.size){
     signal?.throwIfAborted();
     // WebKit/CDN redirects may hide Content-Range from JavaScript. Request
     // an explicit end and a small overlap, then verify the overlap BEFORE
     // appending anything. Never accept a full 200 response to a resume.
     const resume=offset>0,overlap=resume?Math.min(4096,Math.max(1,Math.floor(offset/2))):0,start=offset-overlap,end=spec.size-1;
     let prefix=null,matched=0;
     if(overlap){prefix=new Uint8Array(overlap);const read=await access.read(prefix,{at:start});if(read!==overlap)throw Error('无法读取已保存断点，原文件已保留')}
     onProgress({phase:'download',loaded:offset});
     const r=await fetcher(url,{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',...(signal?{signal}:{}),...(resume?{headers:{Range:'bytes='+start+'-'+end}}:{})});
     if(resume){
      const raw=r.headers.get('content-range'),range=raw?.trim().match(/^bytes\s+(\d+)-(\d+)\/(\d+)$/i),length=r.headers.get('content-length');
      const exactRange=range&&Number(range[1])===start&&Number(range[2])===end&&Number(range[3])===spec.size;
      const exactSize=length!==null&&Number(length)===spec.size-start;
      // A visible mismatched header is never ignored. When hidden by CORS,
      // 206 + exact length + matching existing bytes independently validate.
      if(r.status!==206||(raw!==null?!exactRange:!exactSize)||(length!==null&&!exactSize)){
       await r.body?.cancel().catch(()=>{});throw Error('下载源未确认断点续传（HTTP '+r.status+(raw===null?'，范围头不可读':'，范围不匹配')+'），原文件已保留，未重新下载');
      }
     }
     if(!resume&&r.status!==200){await r.body?.cancel().catch(()=>{});throw Error('模型下载源 HTTP '+r.status)}
     if(!r.ok||!r.body)throw Error('模型下载源未返回文件');
     reader=r.body.getReader();let flushed=offset;
     for(;;){
      signal?.throwIfAborted();const {value,done}=await reader.read();if(done)break;
      let pos=0;
      while(prefix&&matched<overlap&&pos<value.byteLength){if(value[pos++]!==prefix[matched++])throw Error('下载源断点内容不匹配，原文件已保留')}
      if(offset+value.byteLength-pos>spec.size)throw Error('模型下载长度不一致，原文件已保留');
      for(;pos<value.byteLength;){const n=await access.write(value.subarray(pos),{at:offset});if(!Number.isInteger(n)||n<=0||n>value.byteLength-pos)throw Error('本机写入失败，原断点已保留');offset+=n;pos+=n}
      if(offset-flushed>=1024*1024){await access.flush();flushed=offset}
      onProgress({phase:'download',loaded:offset});
     }
     if(matched!==overlap||offset!==spec.size)throw Error('模型下载中断，原断点已保留');
    }
   }finally{if(reader){await reader.cancel().catch(()=>{});reader.releaseLock()}try{await access.flush()}finally{await access.close()}}
  }
  signal?.throwIfAborted();const blob=await handle.getFile();
  await verifyGgufBlob(blob,spec,{createSHA256,signal,onProgress:n=>onProgress({phase:'verify',loaded:n})});
  return {key:prior.key,blob};
 }
 async function forget(url,spec){const prior=await inspect(url,spec);if(prior.handle)await (await dir()).removeEntry(prior.key)}
 return {inspect,save,forget};
}
export async function inspectGgufWeights(spec,store){
 const source=ggufSource(spec),urls=[source.url,...(spec.vision?[source.mmprojUrl]:[])];
 const parts=await Promise.all(urls.map((url,i)=>store.inspect(url,spec.files[i])));
 const total=spec.files.reduce((n,f)=>n+f.size,0),loaded=parts.reduce((n,f)=>n+f.loaded,0);
 return {parts,total,loaded};
}
export function createGgufManager({ModelManager,createSHA256,markerStore,estimate=()=>navigator.storage?.estimate?.(),Wllama,wasm,compatWasm,prepareWasm=async()=>({wasm,compatWasm}),fileStore=createPinnedGgufFiles({createSHA256})}){
 const manager=new ModelManager({allowOffline:true,parallelDownloads:1});
 const running=new Set();
 const marker=spec=>'aigzt-gguf:'+spec.id+':'+spec.revision+':'+spec.files.map(f=>f.sha256).join(':');
 const count=spec=>spec.files.reduce((n,f)=>n+f.size,0);
 async function find(spec){
  const source=ggufSource(spec);
  return (await manager.getModels({includeInvalid:true})).find(m=>m.url===source.url&&m.mmprojUrl===source.mmprojUrl)||null;
 }
 function matches(model,spec){
  return model?.validate() === 'valid'&&model.size===count(spec);
 }
 async function status(spec){
  const model=await find(spec),physical=await inspectGgufWeights(spec,fileStore),total=count(spec);
  // Verified legacy COS or OPFS entries can be reused; partial OPFS sizes are
  // measured from physical files, not the vendor's completed-model metadata.
  const loaded=matches(model,spec)?total:physical.loaded;
  return {ready:matches(model,spec)&&await markerStore.has(marker(spec)),loaded,total,needsVerify:loaded===total};
 }
 async function download(spec,{signal,onProgress=()=>{}}={}){
  if(running.has(spec.id))throw Error('模型正在下载');
  running.add(spec.id);
  try{
   signal?.throwIfAborted();
   const before=await status(spec);if(before.ready)return before;onProgress({...before,phase:"download"});
   const space=await estimate();if(space&&Number.isFinite(space.quota)&&Number.isFinite(space.usage)&&space.quota-space.usage<before.total-before.loaded)throw Error('本机存储空间不足');
   const prior=await find(spec);
   if(matches(prior,spec)){
    // Existing complete vendor-cache files, including COS, do not need network.
    const blobs=await prior.open();if(blobs.length!==spec.files.length)throw Error('模型文件数量不一致');
    let checked=0;for(let i=0;i<blobs.length;i++){await verifyGgufBlob(blobs[i],spec.files[i],{createSHA256,signal,onProgress:n=>onProgress({phase:'verify',loaded:checked+n,total:before.total,ready:false})});checked+=blobs[i].size}
   }else{
    const source=ggufSource(spec),urls=[source.url,...(spec.vision?[source.mmprojUrl]:[])];
    const physical=await inspectGgufWeights(spec,fileStore);let loaded=physical.loaded;
    for(let i=0;i<urls.length;i++){
     const f=spec.files[i],url=urls[i],other=loaded-physical.parts[i].loaded;
     const saved=await fileStore.save(url,f,{signal,onProgress:p=>onProgress({phase:p.phase,loaded:p.phase==='download'?other+p.loaded:other+p.loaded,total:before.total,ready:false})});
     signal?.throwIfAborted();
     await manager.cacheManager.writeMetadata(saved.key,{originalURL:url,originalSize:f.size,mmprojURL:source.mmprojUrl,sha256:f.sha256,etag:'verified-pinned-sha256'});
     loaded=other+f.size;
    }
   }
   signal?.throwIfAborted();const model=await find(spec);if(!matches(model,spec))throw Error('本机模型元数据未确认，原文件已保留');
   await markerStore.add(marker(spec));return status(spec);
  }finally{running.delete(spec.id)}
 }
 async function remove(spec){
  if(running.has(spec.id))throw Error('请先取消下载');
  const model=await find(spec);if(model)await model.remove();const source=ggufSource(spec),urls=[source.url,...(spec.vision?[source.mmprojUrl]:[])];for(let i=0;i<urls.length;i++)await fileStore.forget(urls[i],spec.files[i]);await markerStore.delete(marker(spec));return status(spec);
 }
 async function open(spec,{gpu=false,context=2048,threads=2}={}){
  if(!(await status(spec)).ready)throw Error('请先完整下载并校验模型');
  const model=await find(spec);
  if(!matches(model,spec))throw Error('本机模型文件缺失');
  const paths=await prepareWasm();
  const engine=new Wllama({default:paths.wasm},{allowOffline:true,suppressNativeLog:true});
  engine.setCompat({wasm:paths.compatWasm});
  try{
   // Passing already cached model, not loadModelFromUrl(), cannot trigger downloads.
   await engine.loadModel(model,{n_ctx:context,n_threads:threads,n_gpu_layers:gpu?99:0});
  }catch(error){await engine.exit().catch(()=>{});throw error}
  return {
   async run({messages,image,thinking=false,maxNewTokens=256},emit=()=>{},signal){
    const chat=messages.map(m=>({role:m.role,content:m.content}));
    if(image){if(!spec.vision||!(image instanceof Blob))throw Error('此模型不支持图片');const last=chat.at(-1);last.content=[{type:'image',data:await image.arrayBuffer()},{type:'text',text:last.content}]}
    let text='';
    const chunks=await engine.createChatCompletion({messages:chat,stream:true,max_tokens:maxNewTokens,temperature:0,abortSignal:signal,chat_template_kwargs:{enable_thinking:thinking}});
    for await(const chunk of chunks){signal?.throwIfAborted();const delta=chunk.choices[0]?.delta?.content;if(delta){text+=delta;emit({phase:'delta',text:delta})}}
    if(!text.trim())throw Error('本机模型没有返回文字');
    return {text:text.trim(),device:gpu?'webgpu':'wasm'};
   },release:()=>engine.exit()
  };
 }
 return {status,download,remove,open};
}
