import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {createArtifactStore} from '../local-models/remote.mjs';
const createSHA256=async()=>{let h;return {init(){h=createHash('sha256')},update(b){h.update(b)},digest(){return h.digest('hex')}}};
const bytes=Uint8Array.of(1,2,3,4),asset={url:'https://huggingface.co/test/resolve/a/model.onnx',path:'model.onnx',size:4,sha256:createHash('sha256').update(bytes).digest('hex')};
test('pinned SHA256 download reports first chunk before the response finishes and verifies digest before caching',async()=>{
 let controller,options,put=0,progress=[];
 const response=new Response(new ReadableStream({start(c){controller=c;c.enqueue(bytes.slice(0,2))}}));
 const store=createArtifactStore({cache:{async match(){},async put(){put++}},createSHA256,fetcher:async(_,o)=>{options=o;return response},onBytes:(_,n)=>progress.push(n)});
 const task=store.get(asset);
 await new Promise(r=>setTimeout(r,25));
 assert.equal(options.integrity,undefined,'SRI buffers the body before JS can report progress');
 assert.deepEqual(progress,[2]);assert.equal(put,0);
 controller.enqueue(bytes.slice(2));controller.close();
 const out=await task;assert.equal(out.headers.get('x-aigzt-digest'),asset.sha256);assert.equal(put,1);assert.deepEqual(progress,[2,4]);
});
test('wrong streaming digest cannot be persisted',async()=>{
 let put=0;
 const store=createArtifactStore({cache:{async match(){},async put(){put++}},createSHA256,fetcher:async()=>new Response(Uint8Array.of(9,9,9,9)),onBytes:()=>{}});
 await assert.rejects(store.get(asset),/fingerprint/);assert.equal(put,0);
});
test('original local model cards have real progress bars and no simulated percentage',()=>{
 const c=fs.readFileSync(new URL('../client.js',import.meta.url),'utf8');
 const part=c.slice(c.indexOf('async function renderLocalModels(){'),c.indexOf('function renderLocalHistory(){'));
 assert.match(part,/node\("progress","local-download-progress"\)/);assert.match(part,/p\.loaded/);assert.match(part,/p\.total/);assert.match(part,/progress\.value=/);assert.match(part,/progress\.removeAttribute\("value"\)/);
});

test('SmolVLM supports full-size phone images and separates download vs inference errors',()=>{
 const c=fs.readFileSync(new URL('../local-models/worker.mjs',import.meta.url),'utf8');
 const v=fs.readFileSync(new URL('../local-models/chat-inference.mjs',import.meta.url),'utf8');
 assert.match(c,/decodeImage:decodeChatVision/);assert.match(c,/1024\/Math.max\(bitmap.width,bitmap.height\)/);
 assert.match(c,/chatMode\?localChatFailure\(e,stage\)/);
 assert.match(v,/emit\(\{phase:"vision-inference"\}\)/);
});

test('OCR download reads its real nested manifest rather than an undefined root property',()=>{
 const c=fs.readFileSync(new URL('../local-models/worker.mjs',import.meta.url),'utf8');
 assert.match(c,/models\.ocr=\{\.\.\.manifest\.models\.ocr,revision:manifest\.models\.ocr\.runtime/);
});
