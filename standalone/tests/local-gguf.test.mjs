import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const createSHA256=async()=>{let h;return {init(){h=createHash('sha256')},update(b){h.update(b)},digest(){return h.digest('hex')}}};
import {ggufSource,verifyGgufBlob,createGgufManager,createPinnedGgufFiles,ggufCacheKey,inspectGgufWeights} from '../local-models/gguf-inference.mjs';
const payload=new Blob(['GGUF-test']);
const spec={id:'fixture',repo:'owner/model',revision:'a'.repeat(40),vision:false,files:[{name:'model.gguf',size:payload.size,sha256:createHash('sha256').update('GGUF-test').digest('hex')}]};
test('pinned source and streamed digest',async()=>{
 assert.match(ggufSource(spec).url,/resolve\/a{40}\/model\.gguf$/);
 await verifyGgufBlob(payload,spec.files[0],{createSHA256});
 await assert.rejects(verifyGgufBlob(payload,{...spec.files[0],sha256:'0'.repeat(64)},{createSHA256}),/校验失败/);
 assert.throws(()=>ggufSource({...spec,revision:'main'}));
});
test('download verifies, inference uses cache, deletes only selected model',async()=>{
 let models=[],calls=0,inputs,wasmPrepares=0;
 class ModelManager{constructor(){this.cacheManager={writeMetadata:async(_,meta)=>{const model={url:meta.originalURL,mmprojUrl:meta.mmprojURL,size:payload.size,validate:()=> 'valid',open:async()=>[payload],remove:async()=>{models=models.filter(m=>m!==model)}};models.push(model)}}}async getModels(){return models}}
 let local=0;const fileStore={inspect:async()=>({loaded:local}),save:async()=>{calls++;local=payload.size;return {key:'model',blob:payload}},forget:async()=>{local=0}};
 class Wllama{setCompat(){}async loadModel(model){assert.equal(model,models[0])}async createChatCompletion(input){inputs=input;return (async function*(){yield {choices:[{delta:{content:'真'}}]};yield {choices:[{delta:{content:'实'}}]}})()}async exit(){}}
 const markers=new Set(),manager=createGgufManager({ModelManager,Wllama,prepareWasm:async()=>{wasmPrepares++;return {wasm:'blob:1',compatWasm:'blob:2'}},createSHA256,markerStore:markers,fileStore,estimate:async()=>({quota:1e9,usage:0})});
 await assert.rejects(manager.open(spec),/先完整/);
 await manager.download(spec);assert.equal((await manager.status(spec)).ready,true);assert.equal(wasmPrepares,0);
 const engine=await manager.open(spec);assert.equal(wasmPrepares,1);const result=await engine.run({messages:[{role:'user',content:'测试'}]});
 assert.equal(result.text,'真实');assert.equal(inputs.messages[0].content,'测试');assert.equal(calls,1);
 await engine.release();assert.equal((await manager.remove(spec)).ready,false);
});
function fakeOPFS(){
 const files=new Map();
 const root={async getDirectoryHandle(name){assert.equal(name,'cache');return {async getFileHandle(key,{create=false}={}){
  if(!files.has(key)){if(!create)throw new DOMException('Missing','NotFoundError');files.set(key,new Uint8Array())}
  return {async getFile(){return new Blob([files.get(key)])},async createSyncAccessHandle(){return {getSize:()=>files.get(key).length,read:(b,{at})=>{const part=files.get(key).slice(at,at+b.length);b.set(part);return part.length},write:(b,{at})=>{let cur=files.get(key);if(at+b.length>cur.length){const next=new Uint8Array(at+b.length);next.set(cur);cur=next};cur.set(b,at);files.set(key,cur);return b.length},flush(){},close(){}}}};
 },async removeEntry(key){files.delete(key)}}}};
 return {files,getDirectory:async()=>root};
}
const data=new TextEncoder().encode('GGUF real split data here'),vision={...spec,id:'fixture-vision',vision:true,files:[{name:'main.gguf',size:data.length,sha256:createHash('sha256').update(data).digest('hex')},{name:'mmproj.gguf',size:data.length,sha256:createHash('sha256').update(data).digest('hex')}]};
test('legacy OPFS prefix and complete second file reused, only remaining bytes requested',async()=>{
 const fs=fakeOPFS(),src=ggufSource(vision),first=await ggufCacheKey(src.url),second=await ggufCacheKey(src.mmprojUrl),calls=[];
 fs.files.set(first,data.slice(0,5));fs.files.set(second,data);
 const store=createPinnedGgufFiles({getDirectory:fs.getDirectory,createSHA256,fetcher:async(url,o)=>{calls.push([url,o.headers.Range]);return new Response(data.slice(3),{status:206,headers:{'content-range':'bytes 3-'+(data.length-1)+'/'+data.length}})}});
 const initial=await inspectGgufWeights(vision,store);assert.equal(initial.loaded,5+data.length);
 await store.save(src.url,vision.files[0]);await store.save(src.mmprojUrl,vision.files[1]);assert.deepEqual(calls,[[src.url,'bytes=3-'+(data.length-1)]]);assert.deepEqual(fs.files.get(first),data);assert.equal(fs.files.size,2);
});
test('range ignored by server must preserve prefix rather than redownload or overwrite',async()=>{
 const fs=fakeOPFS(),url=ggufSource(vision).url,key=await ggufCacheKey(url);fs.files.set(key,data.slice(0,4));let requests=0;
 const store=createPinnedGgufFiles({getDirectory:fs.getDirectory,createSHA256,fetcher:async()=>{requests++;return new Response(data,{status:200})}});
 await assert.rejects(store.save(url,vision.files[0]),/未重新下载/);assert.deepEqual(fs.files.get(key),data.slice(0,4));assert.equal(requests,1);
});
test('invalid complete weights retain bytes and do not call network',async()=>{
 const fs=fakeOPFS(),url=ggufSource(vision).url,key=await ggufCacheKey(url);fs.files.set(key,new Uint8Array(data.length));let requests=0;
 const store=createPinnedGgufFiles({getDirectory:fs.getDirectory,createSHA256,fetcher:async()=>{requests++;throw Error('unexpected')}});
 await assert.rejects(store.save(url,vision.files[0]),/校验失败/);assert.equal(requests,0);assert.equal(fs.files.get(key).length,data.length);
});
test('interrupted multi-file download preserves bytes and resumes exact prefix on next attempt',async()=>{
 const fs=fakeOPFS(),url=ggufSource(vision).url,key=await ggufCacheKey(url);let calls=[];
 const store=createPinnedGgufFiles({getDirectory:fs.getDirectory,createSHA256,fetcher:async(_,o)=>{
  calls.push(o.headers?.Range||null);
  if(calls.length===1){let i=0;return new Response(new ReadableStream({pull(c){if(i++===0)c.enqueue(data.slice(0,6));else c.error(Error('connection interrupted'))}}),{status:200})}
  return new Response(data.slice(3),{status:206,headers:{'content-range':'bytes 3-'+(data.length-1)+'/'+data.length}});
 }});
 await assert.rejects(store.save(url,vision.files[0]),/connection interrupted/);assert.equal(fs.files.get(key).length,6);
 await store.save(url,vision.files[0]);assert.deepEqual(calls,[null,'bytes=3-'+(data.length-1)]);assert.deepEqual(fs.files.get(key),data);
});

test('WebKit hidden Content-Range still safely resumes after exact 206 length and local overlap match',async()=>{
 const fs=fakeOPFS(),url=ggufSource(vision).url,key=await ggufCacheKey(url);fs.files.set(key,data.slice(0,10));let calls=0;
 const store=createPinnedGgufFiles({getDirectory:fs.getDirectory,createSHA256,fetcher:async(_,o)=>{calls++;assert.equal(o.headers.Range,'bytes=5-'+(data.length-1));return new Response(data.slice(5),{status:206,headers:{'content-length':String(data.length-5)}})}});
 await store.save(url,vision.files[0]);assert.equal(calls,1);assert.deepEqual(fs.files.get(key),data);
});
test('hidden header with incorrect overlap stops before appending any bytes',async()=>{
 const fs=fakeOPFS(),url=ggufSource(vision).url,key=await ggufCacheKey(url);const previous=data.slice(0,10);fs.files.set(key,previous);
 const store=createPinnedGgufFiles({getDirectory:fs.getDirectory,createSHA256,fetcher:async()=>new Response(new Uint8Array(data.length-5),{status:206,headers:{'content-length':String(data.length-5)}})});
 await assert.rejects(store.save(url,vision.files[0]),/断点内容不匹配/);assert.deepEqual(fs.files.get(key),previous);
});
test('a visible inconsistent Content-Range or missing length cannot be ignored',async()=>{
 const fs=fakeOPFS(),url=ggufSource(vision).url,key=await ggufCacheKey(url);const previous=data.slice(0,10);fs.files.set(key,previous);
 for(const headers of [{'content-range':'bytes 0-2/'+data.length,'content-length':String(data.length-5)},{}]){
  const store=createPinnedGgufFiles({getDirectory:fs.getDirectory,createSHA256,fetcher:async()=>new Response(data.slice(5),{status:206,headers})});
  await assert.rejects(store.save(url,vision.files[0]),/未重新下载/);assert.deepEqual(fs.files.get(key),previous);
 }
});
