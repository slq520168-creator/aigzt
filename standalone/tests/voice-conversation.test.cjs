const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const c=fs.readFileSync("standalone/client.js","utf8"),h=fs.readFileSync("standalone/index.html","utf8"),w=fs.readFileSync("standalone/worker.js","utf8");
test("voice entry exists and both features are enabled",()=>{
 assert.match(c,/const VOICE_CHAT_ENABLED=true/);assert.match(c,/const MESSAGE_READ_ALOUD_ENABLED=true/);
 assert.equal((h.match(/id="voiceChatOpen"/g)||[]).length,1);
 assert.doesNotMatch(h,/id="voiceDialog"[^>]*\bhidden\b/);
 assert.match(c,/voiceReplay"\),true\)/);
});
test("recorder keeps real audio and pins owner, chat, mode and independently authorized speech route",async()=>{
 const slice=(a,b)=>c.slice(c.indexOf(a),c.indexOf(b,c.indexOf(a)+a.length));
 const route=slice("function recordedVoiceRoute(","function voiceWav16(");
 const recorder=slice("function voiceRecorder(","function voiceRouteFailed(");
 const asr=slice("async function transcribeRecordedAudio(","async function startRecordedDictation(");
 const S={user:{id:"owner"},chatId:"chat",voiceTranscriptionConfigured:true},prefs={asr:"auto"};
 let calls=[],converted,allowMiMo=false;
 const f=new Function("S","voiceRoutes","fetch","mimoVoiceAllowed","voiceAsWav","invalidateUsageOverview","window","voiceRecordSupported",
  'let selectedChatMode="personal",preferNativeVoice=false;'+route+recorder+asr+"return {useRecordedVoice,voiceCaptureScope,voiceRecorder,transcribeRecordedAudio,mode:v=>selectedChatMode=v};")(
  S,prefs,async (url,req)=>{calls.push({url,req});return Response.json({ok:true,text:" record "})},()=>allowMiMo,
  ()=>new Promise(r=>{converted=r}),()=>{},
  {MediaRecorder:class {static isTypeSupported(t){return t==="audio/mp4"}constructor(stream,config){this.stream=stream;this.config=config}}},()=>true);
 assert.deepEqual(f.voiceRecorder("stream").config,{mimeType:"audio/mp4",audioBitsPerSecond:64000});
 const audio=new Blob([Uint8Array.of(1,2,3)],{type:"audio/mp4"});
 for(const mode of ["personal","free"]){f.mode(mode);assert.equal(f.useRecordedVoice(),false);await assert.rejects(f.transcribeRecordedAudio(audio,"zh"),{name:"AbortError"});}
 f.mode("auto");assert.equal(f.useRecordedVoice(),true);
 const auto=f.voiceCaptureScope();assert.equal(await f.transcribeRecordedAudio(audio,"zh"),"record");
 assert.equal(calls[0].url,"/api/voice/transcribe");assert.equal(calls[0].req.body,audio);assert.equal(calls[0].req.credentials,"same-origin");
 assert.equal(calls[0].req.headers["x-chat-mode"],"auto");
 f.mode("personal");await assert.rejects(f.transcribeRecordedAudio(audio,"zh",null,auto),{name:"AbortError"});
 prefs.asr="xiaomi";assert.equal(f.useRecordedVoice(),false);allowMiMo=true;assert.equal(f.useRecordedVoice(),true);
 const wav=new Blob([Uint8Array.of(1,2,3)],{type:"audio/wav"});
 const pending=f.transcribeRecordedAudio(audio,"zh");S.chatId="replacement";converted(wav);
 await assert.rejects(pending,{name:"AbortError"});assert.equal(calls.length,1);
 assert.equal(await f.transcribeRecordedAudio(wav,"zh"),"record");
 assert.equal(calls[1].req.headers["x-chat-mode"],"personal");assert.equal(calls[1].req.headers["x-voice-provider"],"xiaomi");
 assert.equal(calls[1].req.body,wav);
 assert.match(c,/voiceSession\.turn\+\+/);assert.match(c,/track\.stop\(\)/);
 assert.match(c,/voiceSession\.utterance=u/);assert.match(c,/u\.onstart=/);assert.match(c,/setTimeout\(fail,10000\)/);
});
test("voice text is split without losing Chinese characters",()=>{
 const chunks=new Function(c.slice(c.indexOf("const speechContextWords="),c.indexOf("function voiceLanguage("))+";return voiceChunks")();
 const text="这是一段中文语音。".repeat(100);assert.equal(chunks(text).join(""),text);assert.ok(chunks(text).every(x=>x.length<=131));
});
test("voice handler authenticates and enforces recording bounds, MIME and private/public routes",async()=>{
 const voice=w.slice(w.indexOf("async function transcribeVoice("),w.indexOf("const WORK_CONNECT_JS",w.indexOf("async function transcribeVoice(")));
 const f=new Function("requireUser","fail","response","fetch","keyForProvider","toB64",voice+"return transcribeVoice")(
  user=>{if(!user)throw Object.assign(Error("not logged in"),{status:401})},
  (message,status)=>({message,status}),obj=>({status:200,...obj}),
  async()=>assert.fail("rejected requests must not reach any provider"),
  async()=>({key:"fixture",consent:false}),()=>assert.fail());
 const hit=(provider,mode,mime="audio/wav",size=96,user={id:"u"})=>f(new Request("https://fixture.invalid/api/voice/transcribe",{method:"POST",headers:{"x-voice-provider":provider,"x-chat-mode":mode,"content-type":mime},body:new Uint8Array(size)}),{GROQ_FREE_KEY:"fixture-only"},user,()=>assert.fail(),()=>assert.fail());
 await assert.rejects(hit("groq","auto","audio/wav",96,null),{status:401});
 for(const mode of ["free","personal","work"])assert.equal((await hit("groq",mode)).status,403);
 assert.equal((await hit("groq","auto","audio/wav",2_000_001)).status,413);
 assert.equal((await hit("groq","auto","text/html")).status,415);
 assert.equal((await hit("xiaomi","personal")).status,403);
 assert.equal((await hit("xiaomi","personal","audio/mp4")).status,415);
 assert.match(w,/whisper-large-v3-turbo/);assert.match(w,/path==="\/api\/voice\/transcribe"/);
 assert.doesNotThrow(()=>new Function(c));assert.doesNotThrow(()=>new Function(w.replace("export default {","return {")));
});
test("voice silence detector sends only after actual speech and avoids silent requests",()=>{
 const f=new Function(c.slice(c.indexOf("function voiceSilenceStep("),c.indexOf("function voiceAutoNext("))+";return voiceSilenceStep")();
 const a={started:1,speechSince:0,lastLoud:0,heard:false};assert.equal(f(a,0,1000),"");assert.equal(f(a,0,15002),"idle");
 const b={started:1,speechSince:0,lastLoud:0,heard:false};assert.equal(f(b,.04,100),"");assert.equal(f(b,.04,300),"");assert.equal(f(b,0,1000),"");assert.equal(f(b,0,1400),"send");
});
test("voice session reuses chat persistence and resumes without a click",()=>{
 assert.match(c,/sendMessage\(null,false,turn\)/);assert.match(c,/voiceTurn===voiceSession.turn/);assert.match(c,/voiceAutoNext\(\)/);assert.match(c,/voiceTranscript\("assistant",result.reply\)/);assert.match(h,/id="voiceTranscript"/);assert.match(w,/INSERT INTO messages/);
});

function nativeFixture(){
 const elements={},errors=[],sent=[],engines=[],timers=new Map();
 const $=id=>elements[id]??={value:"",classList:{toggle(){}},setAttribute(){},dispatchEvent(){this.edits=(this.edits||0)+1}};
 const S={user:{id:"owner"},chatId:"chat"};
 const voiceSession={turn:1,active:true,captureScope:{owner:"owner",chat:"chat",mode:"free"}};
 class Speech{
  constructor(){engines.push(this)}
  start(){} abort(){}
  stop(){this.onend?.()}
  result(text,final=false){this.onresult?.({results:[Object.assign([{transcript:text}],{isFinal:final})]})}
 }
 const extract=(first,last)=>c.slice(c.indexOf(first),c.indexOf(last,c.indexOf(first)+1));
 const code=[
  'let dictationRecognition=null,dictationCapture=null,preferNativeVoice=0,selectedChatMode="free";const voiceRoutes={asr:"device"};',
  extract("function voiceNativeError(","function voiceNormalizedGain("),
  extract("function sameVoiceCapture(","function voiceWav16("),
  extract("function dictationButton(","function insertDictation("),
  extract("function settingsDictationLanguage(","function wireDictation("),
  extract("function voiceReady(","function voiceCancel("),
  extract("function voiceNativeListen(","function voiceChatModelIssue("),
  'return {dictate:()=>startNativeDictation(window.SpeechRecognition,voiceSession.captureScope),stop:stopDictation,talk:()=>voiceNativeListen(1)}'
 ].join("\n");
 const api=new Function("window","navigator","document","$","S","voiceSession","voiceNativeCaptureSession","flashError","sayStatus","voiceSendTranscript","setTimeout","clearTimeout",code)(
  {SpeechRecognition:Speech},{language:"zh-CN"},{hidden:false},$,S,voiceSession,()=>{},v=>errors.push(v),v=>$("voiceStatus").textContent=v,
  value=>sent.push(value),(fn,ms)=>{timers.set(fn,ms);return fn},fn=>timers.delete(fn));
 return {...api,engines,errors,sent,$,S,voiceSession,run(ms){for(const [fn,n] of [...timers])if(ms===n){timers.delete(fn);fn()}}};
}
test("dictation updates one draft, preserves typing, and ignores stale results",()=>{
 const f=nativeFixture(),input=f.$("prompt");input.value="草稿";
 f.dictate();const r=f.engines[0];r.result("语");r.result("语音");r.result("语音",true);
 assert.equal(input.value,"草稿 语音");assert.equal(input.edits,2);f.stop();r.result("过期");
 f.dictate();const r2=f.engines[1];r2.result("输入");input.value+="修改";r2.result("覆盖");
 assert.equal(input.value,"草稿 语音 输入修改");assert.deepEqual(f.sent,[]);
 f.dictate();f.S.chatId="other";f.engines[2].result("其他");assert.equal(input.value,"草稿 语音 输入修改");
});
test("interim-only dictation survives interruption and retries only an empty capture once",()=>{
 const f=nativeFixture();f.dictate();f.engines[0].result("保留");f.engines[0].onerror({error:"network"});
 assert.equal(f.$("prompt").value,"保留");f.dictate();f.engines[1].onerror({error:"aborted"});f.run(300);
 assert.equal(f.engines.length,3);f.engines[2].onerror({error:"network"});f.run(300);assert.equal(f.engines.length,3);
});
test("voice end and manual stop send recognized text once, never send aborted partial speech",()=>{
 for(const manual of [true,false]){
  const f=nativeFixture();f.talk();const rec=f.engines[0],end=rec.onend;
  rec.result("我在");rec.result("我在这里");if(manual)rec._endSentence();else end();end();
  assert.deepEqual(f.sent,["我在这里"]);
 }
 const f=nativeFixture();f.talk();f.engines[0].result("未说完");f.engines[0].onerror({error:"aborted"});
 assert.equal(f.$("voiceHeard").textContent,"未说完");assert.deepEqual(f.sent,[]);
});
test("a stopped voice session cannot retry, permission denial never reopens the mic",()=>{
 for(const error of ["aborted","not-allowed"]){
  const f=nativeFixture();f.talk();f.engines[0].onerror({error});
  if(error==="aborted")f.voiceSession.turn++;
  f.run(300);assert.equal(f.engines.length,1);assert.deepEqual(f.sent,[]);
 }
});

test("final recognition without an end event still releases the mic and completes once",()=>{
 const f=nativeFixture();f.talk();f.engines[0].result("完整句子",true);f.run(800);f.run(4000);
 assert.deepEqual(f.sent,["完整句子"]);assert.equal(f.voiceSession.listening,false);
});
