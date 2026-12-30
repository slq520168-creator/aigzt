import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createLargeModelFiles} from '../local-models/large-model-file.mjs';
import {createChatModelCache} from '../local-models/chat-model-cache.mjs';
const bytes=Uint8Array.from({length:32},(_,i)=>i),digest=createHash('sha256').update(bytes).digest('hex');
const asset={url:'https://huggingface.co/test/resolve/a/model.onnx',path:'model.onnx',size:bytes.length,sha256:digest};
const createSHA256=async()=>{let h;return{init(){h=createHash('sha256')},update(x){h.update(x)},digest(){return h.digest('hex')}}};
function fakeDisk(){
 const files=new Map(),missing=()=>Object.assign(Error('missing'),{name:'NotFoundError'});
 const directory={async getFileHandle(name,{create=false}={}){
  if(!files.has(name)){if(!create)throw missing();files.set(name,new Uint8Array())}
  return {async getFile(){return new Blob([files.get(name)])},async createSyncAccessHandle(){return {
   getSize(){return files.get(name).length},
   write(data,{at=0}={}){const old=files.get(name),next=new Uint8Array(Math.max(at+data.length,old.length));next.set(old);next.set(data,at);files.set(name,next);return data.length},
   read(data,{at=0}={}){const slice=files.get(name).subarray(at,at+data.length);data.set(slice);return slice.length},
   truncate(n){files.set(name,files.get(name).slice(0,n))},flush(){},close(){}
  }}};
 },async removeEntry(name){if(!files.delete(name))throw missing()}};
 return {files,getDirectory:async()=>({getDirectoryHandle:async()=>directory})};
}
function fakeCacheStorage(){
 const stores=new Map();
 return {async open(name){if(!stores.has(name))stores.set(name,new Map());const entries=stores.get(name);return{async match(k){return entries.get(String(k))?.clone()},async put(k,r){entries.set(String(k),r.clone())}}},async has(n){return stores.has(n)},async delete(n){return stores.delete(n)}};
}
test('interrupted model survives; new worker requests only remaining range, verifies and reuses without download',async()=>{
 const disk=fakeDisk(),calls=[],progress=[],controller=new AbortController();
 const fetcher=async(_,opts)=>{calls.push(opts.headers?.Range||'full');return opts.headers?.Range?
  new Response(bytes.slice(12),{status:206,headers:{'content-range':'bytes 12-31/32'}}):
  new Response(new ReadableStream({start(c){c.enqueue(bytes.slice(0,12));c.close()}}))};
 let d=createLargeModelFiles({...disk,fetcher,createSHA256});
 await assert.rejects(d.download(asset,{signal:controller.signal,onProgress:p=>{if(p.loaded===12)controller.abort()}}),{name:'AbortError'});
 assert.deepEqual(await d.status(asset),{ready:false,loaded:12,supported:true,needsVerify:false});
 d=createLargeModelFiles({...disk,fetcher,createSHA256});
 assert.equal((await d.download(asset,{onProgress:p=>progress.push(p)})).ready,true);
 assert.deepEqual(calls,['full','bytes=12-']);assert.ok(progress.some(p=>p.phase==='verify'));
 const file=await d.response(asset);assert.deepEqual(new Uint8Array(await file.arrayBuffer()),bytes);
 await d.download(asset);assert.equal(calls.length,2);
});
test('a fully saved unverified file recovers without any network transfer',async()=>{
 const disk=fakeDisk();disk.files.set(digest+'.bin',bytes);
 const d=createLargeModelFiles({...disk,fetcher:async()=>{throw Error('network forbidden')},createSHA256});
 assert.equal((await d.status(asset)).needsVerify,true);
 assert.equal((await d.download(asset)).ready,true);
});
test('refused range keeps partial file and never falls back to full fetch',async()=>{
 const disk=fakeDisk();disk.files.set(digest+'.bin',bytes.slice(0,12));let calls=0;
 const d=createLargeModelFiles({...disk,fetcher:async()=>{calls++;return new Response(bytes)},createSHA256});
 await assert.rejects(d.download(asset),/未确认断点续传/);assert.equal(calls,1);assert.equal((await d.status(asset)).loaded,12);
});
test('corrupt full file remains unverified and is not silently replaced',async()=>{
 const disk=fakeDisk();disk.files.set(digest+'.bin',new Uint8Array(bytes.length));
 const d=createLargeModelFiles({...disk,fetcher:async()=>{throw Error('network forbidden')},createSHA256});
 await assert.rejects(d.download(asset),/完整性校验失败/);assert.equal((await d.status(asset)).ready,false);assert.equal((await d.status(asset)).loaded,32);
});
test('Qwen cache manager combines partial OPFS with existing verified cache and offline inference',async()=>{
 const disk=fakeDisk(),storage=fakeCacheStorage(),calls=[];
 const manifest={runtime:[],models:{qwen3_06b:{files:[asset],revision:'fixture'}}};
 const manager=createChatModelCache({manifest,storage,largeFile:()=>true,...disk,createSHA256,estimate:async()=>({quota:1000,usage:0}),fetcher:async(_,opts)=>{calls.push(opts.headers?.Range||'full');return new Response(bytes.slice(12),{status:206,headers:{'content-range':'bytes 12-31/32'}})}});
 disk.files.set(digest+'.bin',bytes.slice(0,12));assert.equal((await manager.status('qwen3_06b')).loaded,12);
 const result=await manager.download('qwen3_06b');assert.equal(result.ready,true);assert.deepEqual(calls,['bytes=12-']);
 const store=await manager.inferenceStore('qwen3_06b');assert.deepEqual(new Uint8Array(await (await store.get(asset)).arrayBuffer()),bytes);
 await manager.remove('qwen3_06b');assert.equal((await manager.status('qwen3_06b')).loaded,0);
});
test('existing valid pre-upgrade CacheStorage is read without creating disk or fetching model',async()=>{
 const storage=fakeCacheStorage(),manifest={runtime:[],models:{qwen3_06b:{files:[asset],revision:'fixture'}}};
 const cache=await storage.open('aigzt-local-chat-v1:qwen3_06b:fixture');
 await cache.put(asset.url,new Response(bytes,{headers:{'content-length':String(bytes.length),'x-aigzt-digest':digest}}));
 const manager=createChatModelCache({manifest,storage,largeFile:()=>true,getDirectory:async()=>{throw Error('unsupported')},fetcher:async()=>{throw Error('network forbidden')},createSHA256});
 assert.equal((await manager.status('qwen3_06b')).ready,true);assert.equal((await manager.download('qwen3_06b')).ready,true);
});
test('no durable storage rejects before any download',async()=>{
 const storage=fakeCacheStorage(),manifest={runtime:[],models:{qwen3_06b:{files:[asset],revision:'fixture'}}};let calls=0;
 const manager=createChatModelCache({manifest,storage,largeFile:()=>true,getDirectory:async()=>{throw Error('unsupported')},fetcher:async()=>{calls++;return new Response(bytes)},createSHA256});
 await assert.rejects(manager.download('qwen3_06b'),/安全的大文件保存/);assert.equal(calls,0);
});
test('all new public module dependencies are served by the actual built Worker',async()=>{
 const {mkdtemp,rm,readFile}=await import('node:fs/promises'),{tmpdir}=await import('node:os'),{join}=await import('node:path'),{spawnSync}=await import('node:child_process');
 const dir=await mkdtemp(join(tmpdir(),'aigzt-resume-route-')),output=join(dir,'worker.mjs');
 try{
  const build=spawnSync(process.execPath,['standalone/build.mjs',output],{encoding:'utf8'});assert.equal(build.status,0,build.stderr);
  const {default:worker}=await import(output);
  for(const name of ['worker.mjs?tool=chat&rev=disk4','chat-model-cache.mjs?v=disk4','large-model-file.mjs?v=disk4','offline-policy.mjs?v=disk4']){
   const res=await worker.fetch(new Request('https://fixture.invalid/local-models/v4/'+name),{});
   assert.equal(res.status,200,name);assert.match(res.headers.get('content-type'),/application\/javascript/);assert.ok((await res.text()).length>20);
  }
  const raw=await readFile(output,'utf8');assert.match(raw,/large-model-file\.mjs/);
 }finally{await rm(dir,{recursive:true,force:true})}
});
