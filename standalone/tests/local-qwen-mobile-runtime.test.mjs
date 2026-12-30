import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createChatModelCache,selectMobileQwenRuntime} from '../local-models/chat-model-cache.mjs';
import {createLocalChatDefinitions} from '../local-models/chat-inference.mjs';
const bytes=Uint8Array.of(1,2,3),sha256=createHash('sha256').update(bytes).digest('hex');
const asset=p=>({path:p,url:'https://cdn.jsdelivr.net/'+p,size:3,sha256});
const common=[asset('transformers.min.js'),asset('jsep.wasm')],mobile=[common[0],asset('ort.wasm.min.mjs'),asset('plain.wasm')],weight=asset('qwen.onnx');
const model={files:[weight],revision:'old'};
function cacheStorage(){const names=new Map();return {async has(n){return names.has(n)},async open(n){if(!names.has(n))names.set(n,new Map());const c=names.get(n);return {async match(k){return c.get(k)?.clone()},async put(k,v){c.set(k,v.clone())}}},async delete(n){return names.delete(n)}}}
const saved=()=>new Response(bytes,{headers:{'content-length':'3','x-aigzt-digest':sha256}});
test('iOS switches only Qwen to CPU runtime and keeps model revision intact',()=>{
 const spec={runtime:common,qwenMobileRuntime:mobile,models:{qwen3_06b:model,smolvlm256:model}};
 const ios=selectMobileQwenRuntime(spec,{userAgent:'iPhone'});
 assert.deepEqual(ios.models.qwen3_06b,{...model,runtime:mobile});
 assert.equal(ios.models.smolvlm256,model);
 assert.equal(selectMobileQwenRuntime(spec,{userAgent:'Android'}).models.qwen3_06b,model);
 assert.deepEqual(selectMobileQwenRuntime(spec,{platform:'MacIntel',maxTouchPoints:5}).models.qwen3_06b.runtime,mobile);
});
test('cached model remains; new engine update downloads only missing CPU runtime files',async()=>{
 const storage=cacheStorage(),calls=[];
 const old=await storage.open('aigzt-local-v1');for(const a of common)await old.put(a.url,saved());
 const weights=await storage.open('aigzt-local-chat-v1:qwen3_06b:old');await weights.put(weight.url,saved());
 const manifest=selectMobileQwenRuntime({runtime:common,qwenMobileRuntime:mobile,models:{qwen3_06b:model}},{userAgent:'iPhone'});
 const manager=createChatModelCache({manifest,storage,estimate:async()=>({usage:0,quota:100}),fetcher:async url=>{calls.push(url);return new Response(bytes)}});
 const state=await manager.status('qwen3_06b');assert.equal(state.modelReady,true);assert.equal(state.engineMissingBytes,6);assert.equal(state.ready,false);
 await manager.download('qwen3_06b');
 assert.deepEqual(calls,mobile.slice(1).map(a=>a.url));
 const store=await manager.inferenceStore('qwen3_06b');
 assert.deepEqual(new Uint8Array(await (await store.get(weight)).arrayBuffer()),bytes);
 assert.equal((await manager.status('qwen3_06b')).ready,true);
});
test('Qwen low-memory profile disables CPU arena and expensive graph optimizations, with same weights',async()=>{
 let options;
 const defs=createLocalChatDefinitions({lowMemoryQwen:true,load:async()=>({pipeline:async(_task,_repo,o)=>{options=o;return {}},TextStreamer:class{}}),report:()=>()=>{}});
 await defs.qwen3_06b.open('wasm',()=>{});
 assert.equal(options.dtype,'q8');assert.equal(options.session_options.enableCpuMemArena,false);assert.equal(options.session_options.enableMemPattern,false);assert.equal(options.session_options.graphOptimizationLevel,'basic');
});
test('the PWA caches both actual chat worker profiles and all versioned engine dependencies',async()=>{
 const {mkdtemp,rm,readFile}=await import('node:fs/promises'),{tmpdir}=await import('node:os'),{join}=await import('node:path'),{spawnSync}=await import('node:child_process');
 const dir=await mkdtemp(join(tmpdir(),'aigzt-mobile-route-')),output=join(dir,'worker.mjs');
 try {
  const build=spawnSync(process.execPath,['standalone/build.mjs',output],{encoding:'utf8'});assert.equal(build.status,0,build.stderr);
  const {default:worker}=await import(output);
  const sw=await worker.fetch(new Request('https://fixture.invalid/local-offline-sw.js'),{});
  const shell=await sw.text();
  for(const name of ['worker.mjs?tool=chat&rev=cpu1','worker.mjs?tool=chat&rev=cpu1&profile=apple-mobile','chat-model-cache.mjs?v=cpu1','remote.mjs?v=cpu1','chat-inference.mjs?v=cpu1','manifest.json?v=cpu1']){
   assert.ok(shell.includes(name),name);
   const res=await worker.fetch(new Request('https://fixture.invalid/local-models/v4/'+name),{});
   assert.equal(res.status,200,name);
   if(name.startsWith('manifest')){const manifest=await res.json();assert.equal(manifest.qwenMobileRuntime.length,3);assert.equal(manifest.qwenMobileRuntime.filter(x=>x.path.includes('simd-threaded')).reduce((n,x)=>n+x.size,0),11154263)}
   else assert.match(res.headers.get('content-type'),/application\/javascript/);
  }
 }finally{await rm(dir,{recursive:true,force:true})}
});
