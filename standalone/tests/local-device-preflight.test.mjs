import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createArtifactStore} from '../local-models/remote.mjs';
import {localCapability,fileToLocalPCM} from '../local-models/media.mjs';
import {localTightMemory,localPartitionMap} from '../local-models/runtime.mjs';
const env={isSecureContext:true,Worker:function(){},WebAssembly};
test('admit by actual task capabilities, not navigator or installation mode',()=>{
 const Os=class{getContext(){return {}} convertToBlob(){}};
 for(const navigator of [{userAgent:'iPhone',standalone:true},{userAgent:'Android'},{platform:'MacIntel',maxTouchPoints:5}]){
  const scope={...env,navigator};
  assert.equal(localCapability('bge',scope),true);
  assert.equal(localCapability('swin2sr',scope),false);
  assert.equal(localCapability('ocr',{...scope,OffscreenCanvas:Os,createImageBitmap(){}}),true);
  assert.equal(localCapability('mandarin',{...scope,OfflineAudioContext:function(){}}),true);
  assert.equal(localCapability('bge',{...scope,isSecureContext:false}),false);
  assert.equal(localCapability('unpublished',scope),false);
 }
});
test('recorded audio decodes offline without a hardware audio session',async()=>{
 const AC=globalThis.AudioContext,Offline=globalThis.OfflineAudioContext;let decoded=0;
 globalThis.AudioContext=class{constructor(){assert.fail('opened hardware context')}};
 globalThis.OfflineAudioContext=class{
  constructor(channels,length,rate){assert.deepEqual([channels,length,rate],[1,1,16000]);}
  async decodeAudioData(buffer){decoded++;assert.equal(buffer.byteLength,3);
   return {duration:.2,numberOfChannels:1,sampleRate:16000,getChannelData:()=>new Float32Array(3200).fill(.1)};}
 };
 try{assert.equal((await fileToLocalPCM(new Blob(['wav']))).length,3200);assert.equal(decoded,1)}
 finally{globalThis.AudioContext=AC;globalThis.OfflineAudioContext=Offline}
});
const asset={url:'https://cdn.jsdelivr.net/file',size:3,sha256:'a'.repeat(64)};
test('an incomplete asset is never cached or reported ready',async()=>{
 let saved=0,ready=0;
 const store=createArtifactStore({cache:{async put(){saved++}},fetcher:async()=>new Response('truncated data'),onReady:()=>ready++});
 await assert.rejects(store.get(asset),/length/);assert.equal(saved,0);assert.equal(ready,0);
});
test('same artifact download coalesces and both readers work if Cache Storage denies writes',async()=>{
 let downloads=0;
 const store=createArtifactStore({cache:{async put(_,r){await r.blob();throw Error('quota');}},fetcher:async()=>{downloads++;return new Response('abc')}});
 const [a,b]=await Promise.all([store.get(asset),store.get(asset)]);
 assert.deepEqual(await Promise.all([a.text(),b.text()]),['abc','abc']);assert.equal(downloads,1);
});
test('phones use bounded serial preparation, without becoming ineligible',async()=>{
 assert.equal(localTightMemory({userAgent:'Android'}),true);
 assert.equal(localTightMemory({deviceMemory:4}),true);
 assert.equal(localTightMemory({deviceMemory:8}),false);
 let active=0,peak=0;
 const ordered=await localPartitionMap([1,2,3],async v=>{
  peak=Math.max(peak,++active);await new Promise(resolve=>setTimeout(resolve,1));active--;return v*10;
 },true);
 assert.deepEqual(ordered,[10,20,30]);assert.equal(peak,1);
});
test('browser voice errors release native state without sending stale transcripts',async()=>{
 const client=await readFile(new URL('../client.js',import.meta.url),'utf8');
 const fn=client.slice(client.indexOf('function voiceNativeListen('),client.indexOf('function voiceChatModelIssue('));
 const session={turn:3,listening:false,lang:'zh-CN'};let capture,release=0,timer,run=0;
 const ui={voiceStart:{},voiceHeard:{}},notes=[];
 const start=new Function('voiceSession','window','voiceReady','sayStatus','voicePlaybackSession','voiceSendTranscript','$','setTimeout','clearTimeout','preferNativeVoice',fn+';return voiceNativeListen;')(
   session,{SpeechRecognition:class{constructor(){capture=this} start(){} abort(){this.onend?.()}}},
   ()=>{},v=>notes.push(v),()=>release++,()=>run++,id=>ui[id],cb=>(timer=cb,1),()=>{timer=null},true);
 start(3);assert.equal(session.listening,true);
 const late=capture.onend;capture.onerror({error:'not-allowed'});
 assert.equal(session.listening,false);assert.equal(session.recognition,null);
 assert.equal(release,1);assert.equal(timer,null);assert.match(notes.at(-1),/麦克风权限/);
 late();assert.equal(run,0);
});
test('playback does not split contextual pronunciations or mutate chat text',async()=>{
 const client=await readFile(new URL('../client.js',import.meta.url),'utf8');
 const fn=client.slice(client.indexOf('const speechContextWords='),client.indexOf('function voiceLanguage('));
 const cut=new Function(fn+';return voiceChunks;')();
 const text='先'.repeat(129)+'银行行长和重庆音乐。';
 assert.deepEqual(cut(text),['先'.repeat(129),'银行行长和重庆音乐。']);
 assert.equal(cut(text).join(''),text);
});
