import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createArtifactStore, modelCacheFor} from '../local-models/remote.mjs';

const blob=Uint8Array.from([1,2,3]);
const digest=createHash('sha256').update(blob).digest('hex');
const asset={path:'file.onnx',url:'https://huggingface.co/test/resolve/version/file.onnx',sha256:digest,size:3};
const response=()=>new Response(blob,{headers:{'content-length':'3'}});
test('static artifact succeeds with pinned hash, without credentials or referrer, then reuses browser cache',async()=>{
 let requests=0;const saved=new Map();
 const cache={async match(k){return saved.get(k)?.clone()},async put(k,v){saved.set(k,v.clone())}};
 const opts={cache,async fetcher(u,i){requests++;assert.equal(u,asset.url);assert.equal(i.credentials,'omit');assert.equal(i.referrerPolicy,'no-referrer');assert.equal(i.integrity,'sha256-'+Buffer.from(digest,'hex').toString('base64'));return response()}};
 assert.deepEqual(new Uint8Array(await (await createArtifactStore(opts).get(asset)).arrayBuffer()),blob);
 assert.deepEqual(new Uint8Array(await (await createArtifactStore(opts).get(asset)).arrayBuffer()),blob);
 assert.equal(requests,1);
});
test('model file access is allowlisted and library remote fallback has no data path',async()=>{
 let count=0;const c=modelCacheFor('/local-models/v1/model-files/',[{...asset,path:'models/model/file.onnx'}],{async get(){count++;return response()}});
 assert.equal((await c.match('/local-models/v1/model-files/other/secret.onnx')).status,404);
 assert.equal(count,0);
 assert.equal((await c.match('/local-models/v1/model-files/model/file.onnx')).status,200);
 assert.equal(count,1);
});
test('bad provider responses do not poison the persistent cache',async()=>{
 let written=0;
 const store=createArtifactStore({fetcher:async()=>new Response(null,{status:429}),cache:{async match(){},async put(){written++}}});
 await assert.rejects(store.get(asset),/429/);assert.equal(written,0);
});
test('model run diagnostics are not exposed to users',async()=>{
 const worker=await readFile(new URL('../local-models/worker.mjs',import.meta.url),'utf8');
 assert.match(worker,/DEPLOYED\?publicFailure\(e\)/);
});
