import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cacheOverview, clearLocalModels, MODEL_CACHE } from '../local-models/model-cache.mjs';
const keys=['https://huggingface.co/a','https://cdn.jsdelivr.net/b','https://huggingface.co/c'];
test('do not create a browser model cache just by looking at it',async()=>{
 const storage={has:async()=>false,open:async()=>assert.fail("cache opened")};
 assert.deepEqual(await cacheOverview(storage),{entries:0,bytes:0,unknown:0});
});
test('only verified cached assets are measured by stored headers, without reading asset bytes',async()=>{
 const storage={has:async name=>name===MODEL_CACHE,open:async name=>({
  keys:async()=>keys,match:async key=>({headers:new Headers(key===keys[2]?{}:{"content-length":key===keys[0]?"1024":"2048"})})
 })};
 assert.deepEqual(await cacheOverview(storage),{entries:3,bytes:3072,unknown:1});
});
test('clearing affects only the model cache, not chats, raw media, or unrelated caches',async()=>{
 const deleted=[];
 assert.equal(await clearLocalModels({delete:async name=>{deleted.push(name);return true;}}),true);
 assert.deepEqual(deleted,[MODEL_CACHE]);
});
