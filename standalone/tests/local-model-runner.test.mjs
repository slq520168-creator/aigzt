import test from 'node:test';
import assert from 'node:assert/strict';
import { createLocalRunner } from '../local-models/runner.mjs';

function setup(options={}) {
 const workers = [];
 const runner = createLocalRunner({idleMs:100000,timeoutMs:20000, allowed:['whisper','florence'], ...options,
  makeWorker() {
   const w={sent:[], terminated:0, postMessage(data,transfer){this.sent.push({data,transfer})},terminate(){this.terminated++},
    emit(type,fields={}){this.onmessage?.({data:{id:this.sent.at(-1)?.data.id,type,...fields}})}};
   workers.push(w);return w;
  }});
 return {runner,workers};
}
test('lazy and allowlisted; unknown models never spawn a worker',async()=>{
 const {runner,workers}=setup();
 await assert.rejects(runner.run('unverified',{}),/未开放/);
 assert.equal(workers.length,0);
});
test('reuses one warm worker; matches message IDs; transfers PCM without copying',async()=>{
 const {runner,workers}=setup(), pcm=new Float32Array(400);
 let progress=0;
 const task=runner.run('whisper',{pcm},{transfer:[pcm.buffer],onProgress:()=>progress++});
 const w=workers[0];w.onmessage({data:{id:0,type:'progress',value:{progress:99}}});w.emit('progress',{value:{progress:50}});
 assert.equal(progress,1); assert.deepEqual(w.sent[0].transfer,[pcm.buffer]);
 w.emit('result',{value:{text:'你好'}}); assert.deepEqual(await task,{text:'你好'});
 const next=runner.run('whisper',{});assert.equal(workers.length,1);w.emit('result',{value:'two'});assert.equal(await next,'two');
 runner.release(); assert.equal(w.terminated,1);
});
test('pre-abort is inert and in-flight abort terminates without taking another request down',async()=>{
 const {runner,workers}=setup(), stop=new AbortController();stop.abort();
 await assert.rejects(runner.run('whisper',{},{signal:stop.signal}),{name:'AbortError'});assert.equal(workers.length,0);
 const c=new AbortController(),p=runner.run('whisper',{},{signal:c.signal});c.abort();await assert.rejects(p,{name:'AbortError'});assert.equal(workers[0].terminated,1);
 const next=runner.run('whisper',{});workers[1].emit('result',{value:'fresh'});assert.equal(await next,'fresh');runner.release();
});
test('one active job; switch releases previous weights instead of holding two models',async()=>{
 const {runner,workers}=setup();
 const p=runner.run('whisper',{});await assert.rejects(runner.run('florence',{}),/已有任务/);
 workers[0].emit('result',{value:1});await p;
 const next=runner.run('florence',{});assert.equal(workers[0].terminated,1);
 workers[1].emit('result',{value:2});assert.equal(await next,2);runner.release();
});
test('idle release, worker failure, and timeouts leave runtime restartable',async()=>{
 const {runner,workers}=setup({idleMs:5,timeoutMs:30});
 const p=runner.run('whisper',{});workers[0].emit('result',{value:'x'});await p;
 await new Promise(r=>setTimeout(r,15));assert.equal(workers[0].terminated,1);
 const q=runner.run('whisper',{});workers[1].onerror({preventDefault(){}});await assert.rejects(q,/后台线程/);
 await assert.rejects(runner.run('whisper',{}),/超时/);
 assert.equal(workers[2].terminated,1);
});
