const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const js=fs.readFileSync('standalone/client.js','utf8'),w=fs.readFileSync('standalone/worker.js','utf8');
test('one speaker control with real audio and no extra control panel',()=>{
 assert.match(js,/messageTool\("volume-2","朗读回复",b=>startMessageReader\(row,text,b\)\)/);
 const reader=js.slice(js.indexOf('let messageReader=null;'),js.indexOf('function voiceReleaseMic(){'));
 assert.doesNotMatch(reader,/node\("div","message-reader"/);
 assert.match(reader,/ctx\.decodeAudioData\(bytes\)/);assert.match(reader,/voiceConnectOutput\(ctx,source,buffer\)/);assert.match(reader,/source\.start\(\)/);
 assert.match(reader,/p\.context\.resume\(\)/);assert.match(reader,/old\.context\.suspend\(\)/);assert.match(reader,/old\.context\.resume\(\)/);
 assert.match(reader,/p\.abort\?\.abort\(\)/);assert.doesNotThrow(()=>new Function(js));
});
test('real signal validation rejects silent or empty decoded audio',()=>{
 const check=new Function(js.slice(js.indexOf('function readerAudioHasSignal('),js.indexOf('function readerCloudChunks('))+';return readerAudioHasSignal')();
 const make=a=>({length:a.length,duration:a.length/16000,numberOfChannels:1,getChannelData:()=>Float32Array.from(a)});
 assert.equal(check(make([])),false);assert.equal(check(make([0,0,0])),false);assert.equal(check(make([0,0.2,0])),true);
});
test('cloud audio requires explicit consent and authenticates saved MiMo key',()=>{
 assert.match(w,/if\(body.confirmed!==true\)return fail/);assert.match(w,/keyForProvider\(env,user,"xiaomi"\)/);
 assert.match(w,/content-type":"audio\/wav"/);assert.match(js,/voiceCloudAllowed\(provider\)/);assert.match(js,/mimoVoiceAllowed\(\)/);
 const fn=new Function(w.slice(w.indexOf('function speechWav('),w.indexOf('async function readAloudAudio('))+';return speechWav')();const bytes=fn(new Uint8Array([0,0,1,0]));assert.equal(Buffer.from(bytes.subarray(0,4)).toString(),'RIFF');assert.equal(new DataView(bytes.buffer).getUint32(40,true),4);
});