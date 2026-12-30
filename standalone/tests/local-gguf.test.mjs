import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const createSHA256=async()=>{let h;return {init(){h=createHash('sha256')},update(b){h.update(b)},digest(){return h.digest('hex')}}};
import {ggufSource,verifyGgufBlob,createGgufManager} from '../local-models/gguf-inference.mjs';
const payload=new Blob(['GGUF-test']);
const spec={id:'fixture',repo:'owner/model',revision:'a'.repeat(40),vision:false,files:[{name:'model.gguf',size:payload.size,sha256:createHash('sha256').update('GGUF-test').digest('hex')}]};
test('pinned source and streamed digest',async()=>{
 assert.match(ggufSource(spec).url,/resolve\/a{40}\/model\.gguf$/);
 await verifyGgufBlob(payload,spec.files[0],{createSHA256});
 await assert.rejects(verifyGgufBlob(payload,{...spec.files[0],sha256:'0'.repeat(64)},{createSHA256}),/校验失败/);
 assert.throws(()=>ggufSource({...spec,revision:'main'}));
});
test('download verifies, inference uses cache, deletes only selected model',async()=>{
 let models=[],calls=0,inputs;
 class ModelManager{async getModels(){return models}async downloadModel(source){
   calls++;const model={...source,size:payload.size,validate:()=> 'valid',open:async()=>[payload],remove:async()=>{models=models.filter(m=>m!==model)}};models.push(model);return model;}}
 class Wllama{setCompat(){}async loadModel(model){assert.equal(model,models[0])}async createChatCompletion(input){inputs=input;return (async function*(){yield {choices:[{delta:{content:'真'}}]};yield {choices:[{delta:{content:'实'}}]}})()}async exit(){}}
 const markers=new Set(),manager=createGgufManager({ModelManager,Wllama,wasm:'blob:1',compatWasm:'blob:2',createSHA256,markerStore:markers,estimate:async()=>({quota:1e9,usage:0})});
 await assert.rejects(manager.open(spec),/先完整/);
 await manager.download(spec);assert.equal((await manager.status(spec)).ready,true);
 const engine=await manager.open(spec);const result=await engine.run({messages:[{role:'user',content:'测试'}]});
 assert.equal(result.text,'真实');assert.equal(inputs.messages[0].content,'测试');assert.equal(calls,1);
 await engine.release();assert.equal((await manager.remove(spec)).ready,false);
});
