import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {normalizeLocalChannels, validLocalAudio} from '../local-models/media.mjs';

test('local audio rejects short and silent clips before downloading a model',()=>{
 for(const audio of [new Float32Array(100),new Float32Array(16000),new Float32Array(480001)])assert.throws(()=>validLocalAudio(audio),/录音|声音/);
 const pcm=new Float32Array(16000);pcm[100]=0.6;assert.equal(validLocalAudio(pcm),pcm);
});
test('mono downmix retains same 16k samples and does not amplify stereo',()=>{
 const one=new Float32Array([.5,-.25]), second=new Float32Array([.5,.25]);
 assert.deepEqual(normalizeLocalChannels([one,second]),new Float32Array([.5,0]));
 assert.equal(normalizeLocalChannels([one]),one);
});
test('explicit local voice returns before paid/remote audio transport',async()=>{
 const js=await readFile(new URL('../client.js',import.meta.url),'utf8');
 const start=js.indexOf('async function transcribeRecordedAudio');
 const end=js.indexOf('async function startRecordedDictation',start);
 const fn=js.slice(start,end);
 assert.ok(fn.indexOf('route==="local"')>=0);
 assert.ok(fn.indexOf('recognizeFile(audio')<fn.indexOf('fetch("/api/voice/transcribe"'));
 assert.match(js,/local-ocr.*\/tools\/local\/ocr/);
});

test('OCR permission and public model files do not leak into site-wide loading',async()=>{
 const src=await readFile(new URL('../worker.js',import.meta.url),'utf8');
 const build=await readFile(new URL('../build.mjs',import.meta.url),'utf8');
 assert.match(src,/const ocrWorker=!ggufWorker&&workerSource&&\["ocr","chat-ocr"\].includes/);
 assert.match(src,/const ggufWorker=key==="gguf-worker.mjs"/);
 assert.match(src,/const engineEval=ocrWorker\?.*'unsafe-eval'/);
 assert.match(src,/const fetchBase=page\?\.privateProcessing\?"'none'":ocrWorker\?new URL\(path.startsWith\("\/local-models\/v4\/"\)/);
 assert.ok(src.indexOf('return publicLocalModel(req,path)')<src.indexOf('if(path==="/api/meta/unified-admin-routing"'));
 assert.match(build,/mandarin:\{files:mandarinAssets\},ocr:ocrManifest/);
});
