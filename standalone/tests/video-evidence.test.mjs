import assert from 'node:assert/strict';
import test from 'node:test';
import {captionCues, videoChatSource, videoSampleTimes, validateVideoEvidence, videoEvidenceContext} from '../local-models/video-evidence.mjs';
test('only direct authenticated-free HTTPS media or known page URLs are handled; unrelated text stays normal',()=>{
 assert.equal(videoChatSource('https://example.com/a.mp4').kind,'media');
 assert.equal(videoChatSource('总结 https://b23.tv/test').kind,'platform');
 assert.equal(videoChatSource('https://www.youtube.com/watch?v=abc').kind,'platform');
 assert.equal(videoChatSource('什么是 https://www.youtube.com/watch?v=abc'),null);
 assert.equal(videoChatSource('https://127.0.0.1/a.mp4').kind,'blocked');
 assert.equal(videoChatSource('https://name:pass@example.com/a.mp4').kind,'blocked');
});
test('timestamped existing text is parsed in order and supplementary audio is distinguished',()=>{
 const cues=captionCues('WEBVTT\n\n00:01.250 --> 00:02.500\n<v Ana><b>Hola</b>\n\n2\n00:00:03,000 --> 00:00:04,000\n你好\n');
 assert.deepEqual(cues,[{start:1.25,end:2.5,text:'Hola'},{start:3,end:4,text:'你好'}]);
 assert.deepEqual(captionCues('no captions'),[]);
 assert.deepEqual(videoSampleTimes(10),[1,5,9]);
});
test('validate real JPEG bytes and reject external proof, fabricated clocks and mixed send structure',()=>{
 const jpeg='data:image/jpeg;base64,/9j/4P/Z';
 const b={duration:10,frames:[{at:1,jpeg}],audio:'captions',cues:[{start:1,end:2,text:'bonjour'}]};
 assert.match(videoEvidenceContext(validateVideoEvidence(b)),/bonjour/);
 assert.throws(()=>validateVideoEvidence({...b,frames:[{at:11,jpeg}]}));
 assert.throws(()=>validateVideoEvidence({...b,frames:[{at:1,jpeg:'https://evil.example/abc.jpg'}]}));
 assert.throws(()=>validateVideoEvidence({...b,audio:'unavailable'}));
 assert.throws(()=>validateVideoEvidence({...b,frames:[]}));
});

test('video evidence is media consent scoped, never queued for text fallback, and not sent as a stored attachment', async()=>{
 const {readFile}=await import('node:fs/promises');
 const [client,worker]=await Promise.all(['client.js','worker.js'].map(p=>readFile(new URL('../'+p,import.meta.url),'utf8')));
 assert.match(worker,/const media=Boolean\(body\.videoEvidence\)/);
 assert.match(worker,/function autoQueueable\(b,e\)\{\s*if\(b\.videoEvidence\|\|/);
 assert.match(worker,/if\(file\.inline\)return \{type:"image_url",image_url:\{url:file\.inline\}\}/);
 assert.match(worker,/if\(!video&&!attachments\.length&&!continuation/);
 assert.match(client,/attached=videoTurn\?\[\]:sourceAttachments/);
 assert.match(client,/allowPaid:!videoTurn/);
});
