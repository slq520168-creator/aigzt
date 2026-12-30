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
export function createGgufManager({ModelManager,createSHA256,markerStore,estimate=()=>navigator.storage?.estimate?.(),Wllama,wasm,compatWasm}){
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
  const model=await find(spec),total=count(spec),loaded=Math.min(total,Math.max(0,model?.size||0));
  return {ready:matches(model,spec)&&await markerStore.has(marker(spec)),loaded,total};
 }
 async function download(spec,{signal,onProgress=()=>{}}={}){
  if(running.has(spec.id))throw Error('模型正在下载');
  running.add(spec.id);
  try{
   signal?.throwIfAborted();
   const before=await status(spec);if(before.ready)return before;onProgress({...before,phase:"download"});
   const space=await estimate();if(space&&Number.isFinite(space.quota)&&Number.isFinite(space.usage)&&space.quota-space.usage<before.total-before.loaded)throw Error('本机存储空间不足');
   const prior=await find(spec);
   const model=matches(prior,spec)?prior:await manager.downloadModel(ggufSource(spec),{signal,retries:1,connections:1,progressCallback:p=>onProgress({...p,phase:'download',ready:false})});
   signal?.throwIfAborted();if(!matches(model,spec))throw Error('模型下载不完整');
   const blobs=await model.open();if(blobs.length!==spec.files.length)throw Error('模型文件数量不一致');
   let checked=0;
   try{
    for(let i=0;i<blobs.length;i++){
     await verifyGgufBlob(blobs[i],spec.files[i],{createSHA256,signal,onProgress:n=>onProgress({phase:'verify',loaded:checked+n,total:before.total,ready:false})});
     checked+=blobs[i].size;
    }
   }catch(error){if(!signal?.aborted){await model.remove();await markerStore.delete(marker(spec))}throw error}
   signal?.throwIfAborted();await markerStore.add(marker(spec));
   return status(spec);
  }finally{running.delete(spec.id)}
 }
 async function remove(spec){
  if(running.has(spec.id))throw Error('请先取消下载');
  const model=await find(spec);if(model)await model.remove();await markerStore.delete(marker(spec));return status(spec);
 }
 async function open(spec,{gpu=false,context=2048,threads=2}={}){
  if(!(await status(spec)).ready)throw Error('请先完整下载并校验模型');
  const model=await find(spec);
  if(!matches(model,spec))throw Error('本机模型文件缺失');
  const engine=new Wllama({default:wasm},{allowOffline:true,suppressNativeLog:true});
  engine.setCompat({wasm:compatWasm});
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
