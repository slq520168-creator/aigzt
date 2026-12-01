const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const c=fs.readFileSync("standalone/client.js","utf8");
test("Voice resume cannot toggle off a current capture or start during transcription",()=>{
 const state={active:true,listening:false,opening:false,reading:false,pending:false,request:null,resumePending:false};let calls=0;const S={busy:false};
 const f=new Function("voiceSession","S","$","voiceListen",c.slice(c.indexOf("function voiceAutoNext("),c.indexOf("function voiceAudioContext("))+";return voiceAutoNext")(state,S,()=>({open:true}),()=>calls++);
 for(const flag of ["listening","opening","reading"]){state[flag]=true;f();state[flag]=false}
 assert.equal(calls,0);state.request={};f();assert.equal(state.resumePending,true);assert.equal(calls,0);state.request=null;f();assert.equal(calls,1);
});
test("Message reader rejects silent start/end and preserves single audio owner",()=>{
 const reader=c.slice(c.indexOf("let messageReader=null;"),c.indexOf("function voiceReleaseMic(){"));
 assert.match(reader,/!began\|\|\(!progress/);assert.match(reader,/messageReader!==p/);assert.match(reader,/p\.source\?\.stop\(\)/);
 assert.match(reader,/p\.context\.close\(\)/);
});
test("Recorded dictation and voice session share authenticated STT; microphone is released and obsolete capture ignored",()=>{
 assert.match(c,/async function transcribeRecordedAudio/);assert.match(c,/async function startRecordedDictation/);assert.match(c,/state\.stream\?\.getTracks\(\)\.forEach\(t=>t\.stop\(\)\)/);assert.match(c,/state\.owner===S\.user\?\.id&&state\.chat===S\.chatId/);assert.match(c,/function newChat\(keepDrawer=false\)\{\s*stopDictation\(true\)/);assert.doesNotThrow(()=>new Function(c));
});