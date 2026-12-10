const test=require("node:test"), assert=require("node:assert/strict"), fs=require("node:fs");
const source=fs.readFileSync("standalone/worker.js","utf8");
const part=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
const fixture=(rows=[])=>{
 const writes=[];
 const dbRun=async(...args)=>{writes.push(args.slice(1));return {meta:{changes:1}}};
 const {freeRouteStates,mark,visionAttemptRoutes,modelFailureFromPayload}=new Function("sha","dbRun",
  part("const visionRoutePerformance=","async function autoFreeAttachmentReply")
  +part("function classifyModelFailure","async function readChatCompletionStream")
  +part("async function freeRouteStates","async function freeRouteRecover")
  +";return {freeRouteStates,mark:typeof rememberAutoOpenRouterPool==='function'?rememberAutoOpenRouterPool:async()=>false,visionAttemptRoutes,modelFailureFromPayload}"
 )(async x=>"fingerprint-"+x,dbRun);
 const env={OPENROUTER_FREE_KEY:"site-key",DB:{prepare(){return {all:async()=>({results:rows})}}}};
 return {env,writes,freeRouteStates,mark,visionAttemptRoutes,modelFailureFromPayload};
};
const now=1_795_000_000_000;
const daily={upstreamStatus:429,limitKind:"openrouter_free_tier_daily"};
test("shared account cooldown from authenticated platform credentials skips all OpenRouter vision routes, but not Groq",async()=>{
 const rows=[{provider:"auto:openrouter:pool:fingerprint-site-key",cool_until:now+10000}];
 const f=fixture(rows),state=await f.freeRouteStates(f.env);
 const plan={candidates:["vendor/a:free","vendor/b:free"],visionOnly:true,groqCandidate:true,parts:[{type:"image_url"}]};
 assert.deepEqual(f.visionAttemptRoutes(plan,state,now,()=>0).map(x=>x.provider),["groq"]);
 assert.deepEqual(f.visionAttemptRoutes(plan,state,now+10001,()=>0).map(x=>x.provider),["groq","openrouter","openrouter"]);
 const other=await f.freeRouteStates({...f.env,OPENROUTER_FREE_KEY:"replacement"});
 assert.deepEqual(f.visionAttemptRoutes(plan,other,now,()=>0).map(x=>x.provider),["groq","openrouter","openrouter"]);
});
test("only confirmed OpenRouter account limits write shared state; honor known reset and use bounded local cooldown otherwise",async()=>{
 const f=fixture(),until=now+3600000;
 assert.equal(await f.mark(f.env,"openrouter",{...daily,providerRetryAt:until},now),true);
 assert.ok(f.writes[0].includes("auto:openrouter:pool:fingerprint-site-key"));
 assert.ok(f.writes[0].includes(until));
 for(const [p,e] of [["groq",daily],["openrouter",{upstreamStatus:429,limitKind:"upstream_provider_shared_pool"}],["openrouter",{...daily,upstreamStatus:402}],["openrouter",{upstreamStatus:429}]])assert.equal(await f.mark(f.env,p,e,now),false);
 assert.equal(f.writes.length,1);
 await f.mark(f.env,"openrouter",daily,now);
 assert.ok(f.writes[1].some(x=>Number.isSafeInteger(x)&&x>now&&x<=now+60000));
});
test("OpenRouter limit errors never claim unverified mode isolation; confirmed reset comes from provider headers only",()=>{
 const f=fixture(),payload={error:{metadata:{limit_source:daily.limitKind}}};
 const error=f.modelFailureFromPayload(429,payload,"openrouter",new Headers(),now);
 assert.equal(error.code,"SHARED_QUOTA");
 assert.match(error.message,/请求|调用|当前/);
 assert.doesNotMatch(error.message,/不占用|自动模式/);
 assert.equal(error.providerRetryAt,undefined);
});
