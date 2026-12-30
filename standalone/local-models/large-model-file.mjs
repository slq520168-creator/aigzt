// Large weights are streamed straight to origin-private files, not accumulated
// as a JS array of chunks or copied to CacheStorage. A verified marker is separate
// from the partial file; process termination cannot mark an incomplete file ready.
const folder='aigzt-local-large-model-v1';
const BLOCK=1024*1024, FLUSH_INTERVAL=4*BLOCK;
const notFound=e=>e?.name==='NotFoundError';
export function createLargeModelFiles({getDirectory=()=>globalThis.navigator?.storage?.getDirectory?.(),fetcher=fetch,createSHA256}={}){
 let directory;
 const dir=()=>directory||=(async()=>{
  const root=await getDirectory();if(!root)throw Error('此浏览器不支持安全的大文件保存');
  return root.getDirectoryHandle(folder,{create:true});
 })().catch(e=>{directory=null;throw e});
 function names(asset){
  if(!/^[a-f0-9]{64}$/.test(asset.sha256||'')||!Number.isSafeInteger(asset.size)||asset.size<1||new URL(asset.url).origin!=='https://huggingface.co')throw Error('本机大文件清单无效');
  return {file:asset.sha256+'.bin',marker:asset.sha256+'.verified'};
 }
 async function find(d,name){try{return await d.getFileHandle(name)}catch(e){if(notFound(e))return null;throw e}}
 const stamp=a=>a.sha256+':'+a.size;
 async function status(asset){
  const n=names(asset);
  let d;try{d=await dir()}catch{return {ready:false,loaded:0,supported:false}}
  const h=await find(d,n.file);
  if(!h)return {ready:false,loaded:0,supported:true};
  const size=(await h.getFile()).size;
  if(size>asset.size)throw Error('本机模型文件长度异常');
  const marker=size===asset.size?await find(d,n.marker):null;
  const ready=Boolean(marker&&await (await marker.getFile()).text()===stamp(asset));
  return {ready,loaded:size,supported:typeof h.createSyncAccessHandle==='function',needsVerify:!ready&&size===asset.size};
 }
 async function preflight(asset){
  const d=await dir(),n=names(asset),h=await d.getFileHandle(n.file,{create:true});
  if(typeof h.createSyncAccessHandle!=='function')throw Error('此浏览器不支持安全的大文件保存，未开始下载');
  const access=await h.createSyncAccessHandle();try{await access.getSize()}finally{await access.close()}
 }
 async function clearFile(d,name){try{await d.removeEntry(name)}catch(e){if(!notFound(e))throw e}}
 async function mark(d,asset){
  const n=names(asset),h=await d.getFileHandle(n.marker,{create:true}),a=await h.createSyncAccessHandle();
  const bytes=new TextEncoder().encode(stamp(asset));
  try{
   await a.truncate(0);if(await a.write(bytes,{at:0})!==bytes.length)throw Error('本机模型校验标记未保存');
   await a.flush();
  }finally{await a.close()}
 }
 async function download(asset,{signal,onProgress=()=>{}}={}){
  const d=await dir(),n=names(asset),h=await d.getFileHandle(n.file,{create:true});
  if(typeof h.createSyncAccessHandle!=='function')throw Error('此浏览器不支持安全的大文件保存，未开始下载');
  const prior=await status(asset);if(prior.ready)return prior;
  const access=await h.createSyncAccessHandle();
  let reader=null;
  try{
   signal?.throwIfAborted();
   let offset=await access.getSize();if(offset>asset.size)throw Error('本机模型文件长度异常');
   await clearFile(d,n.marker);
   if(offset<asset.size){
    const start=offset;
    onProgress({phase:'download',loaded:offset,total:asset.size});
    // Without a validated Range response, never silently discard or replace the prefix.
    const r=await fetcher(asset.url,{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',...(signal?{signal}:{}),...(start?{headers:{Range:'bytes='+start+'-'}}:{})});
    if(start){
     const range='bytes '+start+'-'+(asset.size-1)+'/'+asset.size;
     if(r.status!==206||r.headers.get('content-range')!==range){await r.body?.cancel().catch(()=>{});throw Error('下载源未确认断点续传，原文件已保留，未重新下载')}
    }else if(r.status!==200){await r.body?.cancel().catch(()=>{});throw Error('模型下载源 HTTP '+r.status)}
    if(!r.ok||!r.body)throw Error('模型下载源未返回文件');
    reader=r.body.getReader();let flushed=offset;
    for(;;){
     signal?.throwIfAborted();
     const {done,value}=await reader.read();if(done)break;
     if(offset+value.byteLength>asset.size)throw Error('模型下载长度不一致');
     // Write each network chunk immediately. No multi-hundred-MB Blob or chunk array.
     let pos=0;
     while(pos<value.byteLength){
      const n=await access.write(value.subarray(pos),{at:offset});
      if(!Number.isInteger(n)||n<=0||n>value.byteLength-pos)throw Error(offset>0?'本机存储写入失败，已保留断点':'本机存储写入失败');
      offset+=n;pos+=n;
     }
     if(offset-flushed>=FLUSH_INTERVAL){await access.flush();flushed=offset}
     onProgress({phase:'download',loaded:offset,total:asset.size});
    }
    if(offset!==asset.size)throw Error('模型下载中断，已保留断点');
   }
   // A complete file after a crash is verified locally, with zero network bytes.
   await access.flush();signal?.throwIfAborted();
   onProgress({phase:'verify',loaded:0,total:asset.size});
   const hash=await createSHA256();hash.init();const buf=new Uint8Array(BLOCK);
   for(let offset=0;offset<asset.size;){
    signal?.throwIfAborted();
    const view=buf.subarray(0,Math.min(buf.length,asset.size-offset)),read=await access.read(view,{at:offset});
    if(!Number.isInteger(read)||read<=0||read>view.length)throw Error('本机模型文件读取失败');
    hash.update(view.subarray(0,read));offset+=read;onProgress({phase:'verify',loaded:offset,total:asset.size});
   }
   if(hash.digest('hex')!==asset.sha256)throw Error('本机模型完整性校验失败，原文件已保留');
   signal?.throwIfAborted();await mark(d,asset);
  }finally{
   if(reader){await reader.cancel().catch(()=>{});reader.releaseLock()}
   try{await access.flush()}finally{await access.close()}
  }
  const result=await status(asset);if(!result.ready)throw Error('本机模型尚未完成持久保存');
  return result;
 }
 async function response(asset){
  if(!(await status(asset)).ready)throw Error('本机大文件尚未下载并校验');
  const n=names(asset),h=await (await dir()).getFileHandle(n.file),file=await h.getFile();
  return new Response(file,{headers:{'content-length':String(asset.size),'x-aigzt-digest':asset.sha256}});
 }
 async function remove(asset){
  const n=names(asset),d=await dir();await clearFile(d,n.marker);await clearFile(d,n.file);
 }
 return {status,preflight,download,response,remove};
}
