import test from 'node:test';
import assert from 'node:assert/strict';
import {openMandarin, mandarinAssets} from './asr.mjs';

test('the Mandarin adapter pins only the five static assets it needs', () => {
 assert.equal(mandarinAssets.length,5);
 for(const file of mandarinAssets) {
  assert.match(file.sha256,/^[a-f0-9]{64}$/);
  assert.ok(file.size>0&&file.size<25*1024*1024);
  const u=new URL(file.url);
  assert.equal(u.protocol,'https:');
  assert.equal(u.search,'');
  assert.equal(u.hash,'');
  assert.match(u.pathname,/(?:1\.1\.6|204ad334e2e683fd295359930cc16fc0432a23ac)\//);
 }
});

test('unsupported hardware is rejected before starting any asset request', async () => {
 await assert.rejects(openMandarin('webgpu',()=>{},()=>assert.fail('started download')),/WASM/);
});

test('the adapter refuses a truncated response before instantiating WebAssembly', async () => {
 const progress=[];
 await assert.rejects(openMandarin('wasm',p=>progress.push(p),async ()=>new Response(new Uint8Array([1]))),/大小/);
 assert.ok(!progress.some(p=>p.phase==='ready'));
});
