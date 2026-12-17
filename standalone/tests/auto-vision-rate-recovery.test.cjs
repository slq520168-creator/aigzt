const assert=require('node:assert/strict'),{test}=require('node:test'),fs=require('node:fs');
const w=fs.readFileSync(require.resolve('../worker.js'),'utf8'),cut=(a,b)=>w.slice(w.indexOf(a),w.indexOf(b,w.indexOf(a)+a.length));
test('exact Groq token-window header can drive recovery, but an unqualified 429 cannot',()=>{
 const f=new Function('classifyModelFailure',cut('function quotaResetAt','function quotaHeaderSnapshot')+cut('function freeRetrySeconds','function modelLimitDetails')+cut('function modelFailureFromPayload','async function readChatCompletionStream')+';return modelFailureFromPayload')(()=>({code:'RATE_LIMIT',message:'limit'}));
 const h=new Headers({'x-ratelimit-reset-tokens':'7.66s'}); const now=1_700_000_000_000;
 assert.equal(f(429,{error:{message:'Rate limit reached on tokens per minute (TPM).'}},'groq',h,now,true).providerRetryAt,now+7660);
 assert.equal(f(429,{error:{message:'Service busy.'}},'groq',h,now,true).providerRetryAt,undefined);
 assert.equal(f(429,{error:{message:'Rate limit reached on tokens per minute (TPM).'}},'groq',h,now,false).providerRetryAt,undefined);
});
test('automatic vision tries alternates before one confirmed retry, retaining original inputs, and emits one final answer',async()=>{
 const before=Date.now(),calls=[],emitted=[],env={GROQ_FREE_KEY:'platform-groq',OPENROUTER_FREE_KEY:'platform-router',AIGZT_ZAI_FREE_API_KEY:'platform-zai'},parts=[{type:'image_url',image_url:{url:'fixture'}}],messages=[{role:'user',body:'识图'}];
 const deps={freeRouteStates:async()=>new Map(),adminRoutingAllowed:async()=>true,siteZaiKey:e=>e.AIGZT_ZAI_FREE_API_KEY,chatOutputBudget:()=>null,quotaKeyScope:()=>'',sha:async()=>'',freeRouteFailure:async()=>{},freeRouteRecover:async()=>{},callExternal:async(...x)=>{
  assert.equal(x[3],messages);assert.equal(x[10],parts);calls.push(x[0]);
  if(calls.length===1)throw Object.assign(Error('429'),{code:'RATE_LIMIT',upstreamStatus:429,providerRetryAt:Date.now()+10});
  if(calls.length===2)throw Object.assign(Error('429'),{code:'LIMIT_UNKNOWN',upstreamStatus:429});
  return {content:'成功识图'};
 },setTimeout};
 const route=new Function(...Object.keys(deps),cut('const visionRoutePerformance=','function legacyQueryPrompt')+';return autoFreeAttachmentReply')(...Object.values(deps));
 const r=await route(env,{parts,visionOnly:true,groqCandidate:true,candidates:["openrouter/free"],zaiCandidate:{provider:'site-zai',model:'glm-4.6v-flash',key:'zai'}},messages,'standard',s=>emitted.push(s),()=>30000-(Date.now()-before));
 assert.deepEqual(calls,['groq','openrouter','groq']);assert.deepEqual(emitted,['成功识图']);assert.equal(r.content,'成功识图');
});
