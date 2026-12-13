const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const w=fs.readFileSync('standalone/worker.js','utf8');
const source=w.slice(w.indexOf('const visionRoutePerformance='),w.indexOf('function legacyQueryPrompt('));
const names=['nvidia/nemotron-3.5-super-vl:free','nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free'];
const routeKey='vision:groq:qwen/qwen3.8-27b';
const images=n=>Array.from({length:n},(_,i)=>({type:'image_url',image_url:{url:'fixture-original-'+i}}));
const plan=n=>({visionOnly:true,groqCandidate:true,candidates:[...names,'openrouter/free'],parts:images(n)});
function fixture(call,state){
 let writes=[];
 const fn=new Function('callExternal','freeRouteStates','freeRouteFailure','freeRouteRecover','sha','chatOutputBudget',source+'\nreturn autoFreeAttachmentReply')(
  call,async()=>state||new Map(),async(_e,key,status)=>writes.push([key,status]),async()=>{},async()=>'local',()=>600);
 return {go:n=>fn({GROQ_FREE_KEY:'auto-groq',OPENROUTER_FREE_KEY:'auto-router'},plan(n),[], 'short',null,()=>60000),writes};
}
test('named existing visual endpoints alone receive ordered whole originals',async()=>{
 const calls=[],f=fixture(async(provider,model,key,_m,_c,_t,_o,_s,_i,_n,parts,_d,zeroOnly)=>{
  calls.push({provider,model,key,parts,zeroOnly});
  if(calls.length===1)throw Object.assign(Error('empty'),{code:'UPSTREAM_EMPTY'});
  return {content:'valid result'};
 },new Map([[routeKey,{cool_until:Date.now()+30000}]]));
 assert.equal((await f.go(2)).content,'valid result');
 assert.deepEqual(calls.map(x=>x.model),names);
 assert.ok(calls.every(x=>x.provider==='openrouter'&&x.zeroOnly&&x.key==='auto-router'));
 assert.deepEqual(calls[1].parts,images(2));
 assert.deepEqual(f.writes,[],'an empty stream must not be stored as a provider outage');
});
test('all visual routes on site cooldown are not called or reported as upstream',async()=>{
 const state=new Map([routeKey,'vision:openrouter/free',...names.map(x=>'vision:'+x)].map(k=>[k,{cool_until:Date.now()+30000}]));
 const f=fixture(()=>assert.fail('no calls during local cooldown'),state);
 await assert.rejects(f.go(1),e=>e.code==='MODEL_COOLDOWN'&&e.retrySource==='internal'&&!e.providerRetryAt);
});
test('non-retryable image error never consumes another route',async()=>{
 let count=0;
 const f=fixture(()=>{count++;throw Object.assign(Error('bad image'),{code:'ATTACHMENT_UNSUPPORTED',status:415});});
 await assert.rejects(f.go(1),{code:'ATTACHMENT_UNSUPPORTED'});
 assert.equal(count,1);assert.deepEqual(f.writes,[]);
});
test('provider 429 remains internal evidence and exhaustion has a neutral result',async()=>{
 let calls=0;
 const f=fixture(()=>{calls++;throw Object.assign(Error('shared upstream queue'),{code:'SHARED_QUOTA',status:429,upstreamStatus:429,retrySource:'provider',limitKind:'upstream_provider_shared_pool'});});
 await assert.rejects(f.go(1),e=>e.code==='FREE_FALLBACK_FAILED'&&e.upstreamStatus===undefined&&!e.providerRetryAt&&e.cause.code==='SHARED_QUOTA'&&e.cause.upstreamStatus===429&&e.cause.retrySource==='provider');
 assert.equal(calls,plan(1).candidates.length+1);
});

test('image format errors stay distinct from vendor rate limits only on free vision path',()=>{
 const code=w.slice(w.indexOf('function classifyModelFailure('),w.indexOf('async function readChatCompletionStream('));
 const classify=new Function('freeRetrySeconds',code+'\nreturn modelFailureFromPayload')(()=>null);
 const format=classify(400,{error:{code:'invalid_image'}},'groq',new Headers(),Date.now(),true);
 assert.equal(format.code,'ATTACHMENT_UNSUPPORTED');assert.equal(format.status,415);
 assert.equal(classify(400,{error:{code:'invalid_image'}},'groq',new Headers()).code,'UPSTREAM_ERROR');
 const quota=classify(429,{error:{metadata:{limit_source:'openrouter_free_tier_daily'}}},'openrouter',new Headers());
 assert.equal(quota.code,'SHARED_QUOTA');assert.equal(quota.retrySource,'provider');assert.equal(quota.providerRetryAt,undefined);
});

test('recent fast models lead while all healthy alternatives remain available',()=>{
 const choose=new Function(source+';return visionAttemptRoutes')();
 const p={...plan(2),zaiCandidate:{provider:'site-zai',model:'vision',key:'zai'}};
 const ranked=choose(p,new Map(),Date.now(),r=>r.provider==='site-zai'?250:r.provider==='groq'?600:3500);
 assert.deepEqual(ranked.map(r=>r.provider),['site-zai','groq','openrouter','openrouter','openrouter']);
});
test('a provider-specific decoding rejection relays the same originals',async()=>{
 const calls=[];
 const f=fixture(async(provider,m,k,msg,c,t,o,s,i,n,parts)=>{
  calls.push(parts);
  if(calls.length===1)throw Object.assign(Error('provider format'),{code:'ATTACHMENT_UNSUPPORTED',upstreamStatus:415});
  return {content:'ok'};
 });
 assert.equal((await f.go(1)).content,'ok');
 assert.equal(calls.length,2);assert.equal(calls[0],calls[1]);
});

test('expired 429 with an explicit provider reset does not demote the fast image route for another half hour',async()=>{
 const now=Date.now(),state=new Map([[routeKey,{cool_until:now-100,updated_at:now-6000,last_status:429,failures:5}]]);
 const calls=[],f=fixture(async provider=>{calls.push(provider);return {content:'ok'}},state);
 await f.go(1);
 assert.deepEqual(calls,['groq']);
});
