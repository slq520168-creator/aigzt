import test from 'node:test';
import assert from 'node:assert/strict';
import {createRuntime} from '../local-models/runtime.mjs';
test('a loaded local model reports real incremental generated text per turn',async()=>{
 const model={backends:['wasm'],validate:x=>x,open:async()=>({async run(input,progress){progress({phase:'delta',text:input.text});return {text:input.text}}})};
 const runtime=createRuntime({models:{qwen:model},hasGPU:()=>false});
 const events=[];
 assert.deepEqual(await runtime.run('qwen',{text:'你好'},e=>events.push(e)),{text:'你好'});
 assert.deepEqual(events,[{phase:'delta',text:'你好'}]);
});
test('local chat accepts multi-turn text and rejects remote image URLs or unsupported roles',async()=>{
 const mod=await import('../local-models/chat-inference.mjs').catch(()=>null);
 assert.ok(mod,'missing local inference adapter');
 const m=[{role:'user',content:'记住苹果'},{role:'assistant',content:'已记住'},{role:'user',content:'是什么？'}];
 assert.deepEqual(mod.validateLocalChat({messages:m}).messages,m);
 assert.throws(()=>mod.validateLocalChat({messages:m,image:new Blob(['x'],{type:'image/png'})}),/文本/);
 assert.throws(()=>mod.validateLocalChat({messages:[{role:'tool',content:'x'}]}),/角色/);
 assert.throws(()=>mod.validateLocalChat({messages:m,image:'https://a.example/a.png'},true),/本机图片/);
});
