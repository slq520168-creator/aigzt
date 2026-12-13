const {test}=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs');
const w=fs.readFileSync(require.resolve('../worker.js'),'utf8');
const cut=(a,b)=>w.slice(w.indexOf(a),w.indexOf(b,w.indexOf(a)+a.length));
const vision={id:'glm-4.6v-flash',inputImages:true}, model=vision.id;
const history=[{role:'user',body:'请比较两张图'}], parts=['image1','image2'].map(url=>({type:'image_url',image_url:{url}}));
const glMode={provider:'site-zai',model,chatMode:'free',chatId:'existing'};
const tryLater={code:'LIMIT_UNKNOWN',upstreamStatus:429,zaiTemporaryOverload:true};
function load(replies,eligible=[vision],start=100000){
 const calls=[],waits=[];let now=start;
 const deps={
  verifiedSiteZaiModels:async()=>eligible,adminRoutingAllowed:async()=>true,requireSiteGemini:async()=> 'site-google-key',readSiteGeminiState:async()=>null,
  SITE_GEMINI_MODEL:'gemini-test',siteZaiKey:()=> 'site-zai-key',
  callExternal:async(...args)=>{calls.push(args);const r=replies.shift();if(r?.code)throw r;return r||{content:'完整识图回复'}},
  Date:{now:()=>now},setTimeout:(resolve,ms)=>{waits.push(ms);now+=ms;resolve()}, Math
 };
 const relay=new Function(...Object.keys(deps),cut('function recoverableFreeRoute(','async function requireSiteZai(')+';return dedicatedBackup')(...Object.values(deps));
 return {calls,waits,run:(failure=tryLater,body=glMode,limit=10000)=>relay({}, {},body,history,parts,'standard',()=>start+limit-now,()=>{},failure,'本轮',2)};
}
test('after explicit 1305 an isolated free GLM vision request can recover with one background attempt, without changing the original request',async()=>{
 const t=load([{content:'已恢复'}]);assert.equal((await t.run({...tryLater,providerRetryAt:103000})).content,'已恢复');
 assert.deepEqual(t.waits,[3000]);assert.equal(t.calls.length,1);
 assert.deepEqual(t.calls[0].slice(0,4),['site-zai',model,'site-zai-key',history]);
 assert.equal(t.calls[0][10],parts);assert.equal(t.calls[0][11],7000);
 assert.equal(t.calls[0][13].recognitionImages,2);
});
test('an already available isolated fallback wins without a second attempt',async()=>{
 const t=load([{content:'Gemini 接力'}]);
 assert.equal((await t.run(tryLater,{...glMode,chatId:undefined,geminiFreeConsent:'18plus-media-v2',geminiFreeBackupConsent:true})).content,'Gemini 接力');
 assert.equal(t.calls.length,1);assert.equal(t.calls[0][0],'gemini');assert.deepEqual(t.calls[0][3],[{role:'user',body:'本轮'}]);assert.deepEqual(t.waits,[]);
});
test('the Z.ai recovery works after Gemini fails, but never loops',async()=>{
 const t=load([tryLater,tryLater]);await assert.rejects(t.run({code:'GEMINI_PRECONDITION',upstreamStatus:400},{provider:'site-gemini',chatMode:'free'}),{code:'FREE_FALLBACK_FAILED'});
 assert.equal(t.calls.length,2);assert.ok(t.calls.every(c=>c[0]==='site-zai'&&c[10]===parts));assert.equal(t.waits.length,1);
});
test('unknown 429, quota, exhausted request window, unverified model or other mode do not trigger a retry',async()=>{
 for(const [failure,body,limit,verified] of [
  [{code:'LIMIT_UNKNOWN',upstreamStatus:429},glMode,10000,[vision]],
  [{code:'QUOTA',upstreamStatus:429},glMode,10000,[vision]],
  [{...tryLater,providerRetryAt:110000},glMode,10000,[vision]],
  [tryLater,glMode,10000,[]],
  [tryLater,{...glMode,chatMode:'auto'},10000,[vision]],
  [tryLater,{...glMode,chatMode:'personal'},10000,[vision]]
 ]){
  const t=load([],verified);await assert.rejects(t.run(failure,body,limit));
  assert.equal(t.calls.length,0);assert.deepEqual(t.waits,[]);
 }
});
test('mark only the exact documented Z.ai 1305 refusal, including a numeric business code',()=>{
 const f=new Function('classifyModelFailure','freeRetrySeconds',cut('function modelFailureFromPayload(','async function readChatCompletionStream(')+';return modelFailureFromPayload')(()=>({code:'LIMIT_UNKNOWN',message:'busy'}),()=>null);
 for(const code of [1305,'1305'])assert.equal(f(429,{error:{code}},'site-zai',null).zaiTemporaryOverload,true);
 for(const code of ['1302','1308','1113','13050',undefined])assert.equal(f(429,{error:{code}},'site-zai',null).zaiTemporaryOverload,undefined);
 assert.equal(f(400,{error:{code:'1305'}},'site-zai',null).zaiTemporaryOverload,undefined);
 assert.equal(f(429,{error:{code:'1305'}},'gemini',null).zaiTemporaryOverload,undefined);
});
