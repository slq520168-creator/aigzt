import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
test('Qwen Q4 is an explicit separate low-memory GGUF option, not replacement of cached ONNX',async()=>{
 const data=JSON.parse(await read('local-models/assets.json'));
 assert.equal(data.models.qwen3_06b.files.at(-1).size,617687575);
 const spec=data.gguf.models.qwen3_06b_q4;
 assert.equal(spec.license,'apache-2.0');assert.equal(spec.files[0].size,396705472);
 assert.equal(spec.revision,'50968a4468ef4233ed78cd7c3de230dd1d61a56b');
 const c=await read('client.js');
 assert.match(c,/id:"qwen3_06b_q4",name:"Qwen3 0.6B Q4",bytes:396705472/);
 assert.match(c,/localQwenRecoveryRequired\(m.id\)/);
 assert.match(c,/本机加载失败 · 文件保留/);
});
test('GGUF low-memory Q4 constrains context only on mobile and reuses PWA original runtime',async()=>{
 const g=await read('local-models/gguf-worker.mjs'),sw=await read('local-models/local-offline-sw.mjs');
 assert.match(g,/mobile&&key==='qwen3_06b_q4'\?1024:/);
 assert.match(g,/manifest\.json\?v=mobileq4/);
 assert.match(sw,/gguf-worker\.mjs\?rev=mobileq4&profile=apple-mobile/);
 assert.match(sw,/manifest\.json\?v=mobileq4/);
});
