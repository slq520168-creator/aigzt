const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const client=fs.readFileSync(require("node:path").join(__dirname,"../client.js"),"utf8");
const section=(a,b)=>client.slice(client.indexOf(a),client.indexOf(b,client.indexOf(a)+a.length));
function deviceHarness(){
 const spoke=[],events=[],results=[];
 const session={token:0,rate:1,voice:"saved",lang:"zh-CN",active:true};
 class Utterance{constructor(text){this.text=text}}
 const selected={voiceURI:"saved",lang:"zh-CN",localService:true};
 const synth={getVoices:()=>[selected],speak(u){spoke.push(u);events.push("speak")}};
 const ctx=vm.createContext({window:{speechSynthesis:synth,SpeechSynthesisUtterance:Utterance},performance,voiceSession:session,stopMessageReader(){},voicePlaybackRoute:()=>"device",voiceCancel(){session.token++;session.reading=false},speechContent:s=>s,voiceLanguage:()=>"zh-CN",voiceChunks:s=>[s],voicePlaybackSession:()=>events.push("playback"),voicePlaybackButton(){},sayStatus(){},voiceReady(){},$:()=>({}),setTimeout:()=>1,clearTimeout(){}});
 const helper=client.includes("function deviceSpeechUtterance(")?section("function deviceSpeechUtterance(","function voiceSpeak("):"";
 vm.runInContext(helper+section("function voiceSpeak(","function voiceCloudSpeak(")+section("function readerLocal(","function readerAudioHasSignal(")+"\nthis.run=(done)=>voiceSpeak('测试播报',null,false,done);this.read=p=>{messageReader=p;readerLocal(p)};",ctx);
 return {spoke,events,results,ctx};
}
test("voice chat activates playback and retries a missing saved voice with system default",()=>{
 const h=deviceHarness();h.ctx.run(ok=>h.results.push(ok));
 assert.deepEqual(h.events.slice(0,2),["playback","speak"]);
 assert.equal(h.spoke[0].voice.voiceURI,"saved");
 h.spoke[0].onerror({error:"voice-unavailable"});
 assert.equal(h.spoke.length,2);assert.equal(h.spoke[1].voice,undefined);
 h.spoke[1].onstart();h.spoke[1].onend();
 assert.deepEqual(h.results,[true]);
});
test("does not repeat a chunk that already started or retry browser permission failures",()=>{
 const a=deviceHarness();a.ctx.run(ok=>a.results.push(ok));a.spoke[0].onstart();a.spoke[0].onerror({error:"voice-unavailable"});assert.equal(a.spoke.length,1);assert.deepEqual(a.results,[false]);
 const b=deviceHarness();b.ctx.run(ok=>b.results.push(ok));b.spoke[0].onerror({error:"not-allowed"});assert.equal(b.spoke.length,1);assert.deepEqual(b.results,[false]);
});
test("reply reader retries missing saved voice without advancing to the next chunk",()=>{
 const h=deviceHarness(),p={text:"测试播报"};
 let done=0,failed=0;
 Object.assign(h.ctx,{messageReader:null,readerStatus(){},readerDone(){done++},readerFail(){failed++}});
 h.ctx.read(p);assert.equal(h.spoke[0].voice.voiceURI,"saved");
 h.spoke[0].onerror({error:"voice-unavailable"});
 assert.equal(h.spoke.length,2);assert.equal(h.spoke[1].text,h.spoke[0].text);assert.equal(h.spoke[1].voice,undefined);
 h.spoke[1].onstart();h.spoke[1].onend();assert.equal(done,1);assert.equal(failed,0);
});
test("automatic voice conversation ignores dormant personal model, but personal mode retains the authorization gate",()=>{
 const ctx=vm.createContext({S:{provider:"deepseek",model:"model",allowPaid:false},selectedChatMode:"auto",connected:()=>false,personalFreeChoice:()=>false,isFreeModel:()=>false});
 assert.match(client,/function voiceChatModelIssue\(/);
 vm.runInContext(section("function voiceChatModelIssue(","function voiceListen(")+"\nthis.issue=voiceChatModelIssue",ctx);
 assert.equal(ctx.issue(),"");
 ctx.selectedChatMode="personal";assert.match(ctx.issue(),/未连接/);
 ctx.connected=()=>true;assert.match(ctx.issue(),/未授权/);
 ctx.selectedChatMode="free";assert.match(ctx.issue(),/自由模式/);
});
test("native recognition returns the audio session to media playback before sending",()=>{
 const s=section("function voiceNativeListen(","function voiceListen(");
 assert.match(s,/voiceSession\.listening=false;voicePlaybackSession\(\);clearTimeout/);
});
