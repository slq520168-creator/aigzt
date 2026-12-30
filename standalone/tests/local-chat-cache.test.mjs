import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const moduleLoader=()=>import('../local-models/chat-model-cache.mjs').catch(()=>null);
function fakeCacheStorage(){
 const stores=new Map();
 return {async open(name){if(!stores.has(name))stores.set(name,new Map());const entries=stores.get(name);return {async match(k){return entries.get(String(k))?.clone()},async put(k,v){entries.set(String(k),v.clone())},async keys(){return [...entries.keys()].map(url=>({url}))}}},async has(n){return stores.has(n)},async delete(n){return stores.delete(n)}};
}
const bytes=new Uint8Array([1,2,3]);
const asset={url:'https://huggingface.co/test/resolve/abc/model.onnx',path:'model.onnx',size:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
const manifest={runtime:[],models:{a:{files:[asset]},b:{files:[{...asset,url:asset.url+'?b'}]}}};
test('separate downloads persist verified files; deleting one never deletes other',async()=>{
 const m=await moduleLoader();assert.ok(m,'local per-model caching is required');
 const storage=fakeCacheStorage(),requests=[];
 const manager=m.createChatModelCache({manifest,storage,fetcher:async(url,options)=>{requests.push([url,options]);return new Response(bytes)},estimate:async()=>({quota:1000,usage:0})});
 await manager.download('a');await manager.download('b');
 assert.equal((await manager.status('a')).ready,true);
 assert.equal((await manager.status('b')).ready,true);
 await manager.download('a');assert.equal(requests.length,2);
 await manager.remove('a');
 assert.equal((await manager.status('a')).ready,false);
 assert.equal((await manager.status('b')).ready,true);
});
test('capacity check fails before downloading',async()=>{
 const m=await moduleLoader();assert.ok(m);
 let calls=0;const manager=m.createChatModelCache({manifest,storage:fakeCacheStorage(),estimate:async()=>({quota:1,usage:0}),fetcher:async()=>{calls++}});
 await assert.rejects(manager.download('a'),/空间/);assert.equal(calls,0);
});
test('an aborted download never marks an incomplete file installed',async()=>{
 const m=await moduleLoader();assert.ok(m);
 const c=new AbortController(),storage=fakeCacheStorage();
 const manager=m.createChatModelCache({manifest,storage,estimate:async()=>({quota:1000,usage:0}),fetcher:async()=>{c.abort();return new Response(bytes)}});
 await assert.rejects(manager.download('a',{signal:c.signal}),{name:'AbortError'});
 assert.equal((await manager.status('a')).ready,false);
});
test('inference reads only a completed local cache, never a network fallback',async()=>{
 const m=await moduleLoader();assert.ok(m);
 const storage=fakeCacheStorage(),manager=m.createChatModelCache({manifest,storage,estimate:async()=>({quota:1000,usage:0}),fetcher:async()=>new Response(bytes)});
 await assert.rejects(manager.inferenceStore('a'),/下载/);
 await manager.download('a');
 const offline=await manager.inferenceStore('a');
 const response=await offline.get(asset);
 assert.deepEqual(new Uint8Array(await response.arrayBuffer()),bytes);
 await assert.rejects(offline.get({...asset,url:'https://huggingface.co/foreign'}),/模型文件/);
});
