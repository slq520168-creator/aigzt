const {test}=require("node:test"),a=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const s=fs.readFileSync(require.resolve("../worker.js"),"utf8");
function piece(x,y){const i=s.indexOf(x),j=s.indexOf(y,i+1);a.ok(i>=0&&j>i,x);return s.slice(i,j)}
function runtime(){
 return vm.runInNewContext(piece("function classifyModelFailure","async function readChatCompletionStream")+piece("function freeRetrySeconds","async function freeRouteRecover")+";({classifyModelFailure,externalModelFailure,checkModelCooldown,rememberModelLimit,modelLimitDetails,freeRetrySeconds,freeRouteFailure})",{TextDecoder,Response,Date,dbRun:async()=>{}});
}
const fixture=(status,error,headers={})=>Response.json({error},{status,headers});
test("OpenRouter trusted limit reasons distinguish quota, account frequency, vendor pool, and unknown",async()=>{
 const f=runtime().externalModelFailure;
 for(const [up,source,code] of [[429,"openrouter_free_tier_daily","SHARED_QUOTA"],[429,"openrouter_free_tier_per_minute","RATE_LIMIT"],[429,"upstream_provider_shared_pool","SHARED_QUOTA"],[402,"openrouter_in_flight_budget","UPSTREAM_CONCURRENCY"],[402,"openrouter_credits","BILLING"],[429,"unrecognized","LIMIT_UNKNOWN"]]){
  const out=await f(fixture(up,{metadata:{limit_source:source}}),"openrouter");
  a.equal(out.code,code);a.equal(out.providerRetryAt,undefined);a.equal(out.upstreamStatus,up);
 }
});
test("actual retry timestamp is never manufactured from missing, malformed or past headers",async()=>{
 const {externalModelFailure:f,freeRetrySeconds}=runtime();
 const neg=await f(fixture(429,{code:"rate_limit_exceeded"},{"retry-after":"-200"}),"groq");
 a.equal(neg.providerRetryAt,undefined);
 a.equal(freeRetrySeconds("garbage"),null);a.equal(freeRetrySeconds("1.5"),2);
 const known=await f(fixture(429,{metadata:{limit_source:"openrouter_free_tier_per_minute"}},{"x-ratelimit-reset":String(Date.now()+20000)}),"openrouter");
 a.ok(known.providerRetryAt>Date.now());a.equal(known.retrySource,"provider");
});
test("private cooldown is scoped to owner, key, mode and model; openrouter daily limit may cover just that free pool",()=>{
 const {checkModelCooldown:check,rememberModelLimit:write,modelLimitDetails:details}=runtime(),now=1_700_000_000_000,scope=["owner","digest","free","openrouter","a:free"];
 const rate=Object.assign(Error("rate"),{code:"RATE_LIMIT",upstreamStatus:429});
 write(scope,rate,now);
 a.throws(()=>check(scope,now+1),e=>e.code==="MODEL_COOLDOWN"&&!e.providerRetryAt&&e.cooldownUntil>now&&details(e,now).retrySource==="internal");
 for(const k of [["owner","digest","free","openrouter","b:free"],["owner2","digest","free","openrouter","a:free"],["owner","new-key","free","openrouter","a:free"],["owner","digest","personal","openrouter","a:free"]])a.doesNotThrow(()=>check(k,now+1));
 a.doesNotThrow(()=>check(scope,now+180000));
 write(scope,{code:"SHARED_QUOTA",upstreamStatus:429,limitKind:"openrouter_free_tier_daily"},now+180000);
 a.throws(()=>check(["owner","digest","free","openrouter","b:free"],now+180001),{code:"MODEL_COOLDOWN"});
 a.doesNotThrow(()=>check(["owner2","digest","free","openrouter","b:free"],now+180001));
});
test("public route backoff does not invent a provider reset or hold unrelated healthy routes for minutes",async()=>{
 const r=await runtime().freeRouteFailure({},"route",429,null,new Headers());
 a.ok(r.cool_until>Date.now()&&r.cool_until<Date.now()+60000);
 a.equal(r.providerRetryAt,undefined);
});
test("explicit text-only model IDs cannot enter native vision on OpenAI",()=>{
 const f=vm.runInNewContext(piece("function openAIVisionModel","async function planNativeChatAttachments")+";openAIVisionModel");
 for(const id of ["gpt-4o","gpt-4.1-mini-2025-04-14","gpt-5.5","gpt-6.2-sol","o3"])a.equal(f(id),true,id);
 for(const id of ["gpt-3.5-turbo","gpt-4o-mini-transcribe","gpt-4o-mini-tts","gpt-random","text-embedding-3-small","gpt-4"])a.equal(f(id),false,id);
});
