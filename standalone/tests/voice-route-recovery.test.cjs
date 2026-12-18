const assert=require("node:assert/strict");
const test=require("node:test");
const {readFileSync}=require("node:fs");
const {join}=require("node:path");
const client=readFileSync(join(__dirname,"../client.js"),"utf8");
function slice(a,b){
 const from=client.indexOf(a),to=client.indexOf(b,from+1);
 assert.ok(from>=0&&to>from);
 return client.slice(from,to);
}
function routes({asr="auto",tts="melo",melo=false,groq=true,xiaomi=false,native=true}={}){
 const S={user:{id:"u"},chatId:"chat",voiceMeloConfigured:melo,voiceTranscriptionConfigured:groq};
 const voiceRoutes={asr,tts};
 const snap=slice("function voicePlaybackRoute(","function voicePlaybackSession(")
  +slice("function recordedVoiceRoute(","function voiceWav16(")
  +slice("function voiceRouteFailed(","function dictationButton(");
 const run=new Function("S","voiceRoutes","mimoVoiceAllowed","nativeVoiceAvailable","voiceRecordSupported","Date",
  'let selectedChatMode="auto",preferNativeVoice=0;' + snap +
  'return {voicePlaybackRoute,voiceSelectedCloud,recordedVoiceRoute,voiceCaptureScope,voiceRouteFailed,mode:v=>selectedChatMode=v};');
 let now=100000;
 return {...run(S,voiceRoutes,()=>xiaomi,()=>native,()=>true,{now:()=>now}),S,voiceRoutes,tick:ms=>now+=ms};
}
test("selected cloud playback resolves to device when disabled and preserves saved choice",()=>{
 const r=routes();assert.equal(r.voicePlaybackRoute(),"device");
 assert.equal(r.voiceSelectedCloud(),"");assert.equal(r.voiceRoutes.tts,"melo");
 r.S.voiceMeloConfigured=true;
 assert.equal(r.voiceSelectedCloud(),"melo");
 for(const mode of ["free","personal"]){r.mode(mode);assert.equal(r.voicePlaybackRoute(),"device");assert.equal(r.voiceSelectedCloud(),"")}
});
test("revoked Xiaomi playback never requests cloud audio",()=>{
 const revoked=routes({tts:"xiaomi"}),valid=routes({tts:"xiaomi",xiaomi:true});
 assert.equal(revoked.voicePlaybackRoute(),"device");assert.equal(revoked.voiceSelectedCloud(),"");
 assert.equal(valid.voiceSelectedCloud(),"xiaomi");
});
test("automatic Groq recording gives the next recording a native fallback, then recovers without a page reload",()=>{
 const r=routes();assert.equal(r.recordedVoiceRoute(),"groq");
 const scope=r.voiceCaptureScope();assert.equal(r.voiceRouteFailed({status:429},scope),true);
 r.tick(59999);assert.equal(r.recordedVoiceRoute(),null);
 r.tick(1);assert.equal(r.recordedVoiceRoute(),"groq");
});
test("offline recognition, unsupported engines and stale or cross-mode failures cannot alter cloud fallback",()=>{
 const local=routes({asr:"local"}),r=routes(),unsupported=routes({native:false});
 assert.equal(local.recordedVoiceRoute(),"local");assert.equal(local.voiceRouteFailed({status:503},local.voiceCaptureScope()),false);
 assert.equal(unsupported.voiceRouteFailed({status:503},unsupported.voiceCaptureScope()),false);
 assert.equal(unsupported.recordedVoiceRoute(),"groq");
 const scope=r.voiceCaptureScope();r.mode("free");
 assert.equal(r.recordedVoiceRoute(),null);assert.equal(r.voiceRouteFailed({status:502},scope),false);
 r.mode("personal");assert.equal(r.recordedVoiceRoute(),null);r.mode("auto");
 r.S.chatId="newChat";assert.equal(r.voiceRouteFailed({status:503},scope),false);
 assert.equal(r.recordedVoiceRoute(),"groq");
});
