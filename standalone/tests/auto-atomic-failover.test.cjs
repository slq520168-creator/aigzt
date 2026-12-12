const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const w=fs.readFileSync("standalone/worker.js","utf8");
const part=(a,b)=>w.slice(w.indexOf(a),w.indexOf(b,w.indexOf(a)));
const sse=(text,finish,done=false)=>new Response(
 "data: "+JSON.stringify({choices:[{delta:{content:text},finish_reason:finish}]})+"\n\n"+(done?"data: [DONE]\n\n":""),
 {headers:{"content-type":"text/event-stream"}});
function routes(respond,states=new Map()){
 const calls=[],health=[],attempts=[],quota=[],exposed=[];
 const key={groq:"fixture-groq",openrouter:"fixture-router"};
 const env={GROQ_FREE_KEY:key.groq,OPENROUTER_FREE_KEY:key.openrouter};
 const base=Object.keys(key).map(id=>({id,key:key[id],model:id==="groq"?"groq-test":"vision/test-a:free",endpoint:"https://"+id+".example.test",ms:18000}));
 const scoped=Symbol("site"),value=()=>600;
 const reader=new Function("CHAT_REPLY_CHARS","verifiedTokenUsage","measuredUsageBilling","confirmedWebSearch","replyWasLimited","modelFailureFromPayload",part("async function readChatCompletionStream","async function callExternal")+";return readChatCompletionStream")(240000,()=>null,()=>null,()=>false,x=>x==="length",(status)=>Object.assign(Error("synthetic limit"),{upstreamStatus:status,code:"RATE_LIMIT",limitKind:"openrouter_free_tier_daily"}));
 const fetch=async(url,req)=>{const provider=new URL(url).hostname.split(".")[0];calls.push({provider,body:JSON.parse(req.body)});return respond(provider,req)};
 const write=async(...a)=>health.push(a.slice(1,3));
 const attempt=async(...a)=>attempts.push(a);
 const quotaRecord=(...a)=>quota.push(a);
 const text=new Function("SITE_AUTO_TEXT","freeRouteStates","freeSources","automaticFreeSources","chatProviderHistory","chatOutputBudget","groqRequestPlan","groqTotalBudget","groqReasoning","fetch","readChatCompletionStream","freeRouteRecover","freeRouteFailure","CHAT_REPLY_CHARS","externalModelFailure","providerPoolRejected","rememberAutoOpenRouterPool",
  part("async function freeText","/* Reuse the site's existing free text providers")+";return freeText"
 )(scoped,async()=>states,()=>base,async()=>base,x=>x,value,messages=>({messages,maxTokens:600}),value,()=>({}),fetch,reader,async()=>{},write,240000,async()=>Object.assign(Error("raw 429"),{upstreamStatus:429,limitKind:"openrouter_free_tier_daily"}),()=>true,async()=>true);
 const vision=new Function("freeRouteStates","callExternal","chatOutputBudget","freeRouteRecover","freeRouteFailure","sha","rememberAutoOpenRouterPool",
  part("const visionRoutePerformance=","function legacyQueryPrompt")+";return autoFreeAttachmentReply"
 )(async()=>states,async(p,m,k,msg,_c,_t,_n,delta,_o,_i,parts,_d,_z,policy)=>{
  calls.push({provider:p,model:m,key:k,messages:msg,parts});
  try{
   const r=await respond(p);
   if(!r.ok)throw Object.assign(Error("raw"),{code:"LIMIT_UNKNOWN",upstreamStatus:r.status});
   const out=await reader(r,m,delta,p,policy.autoAttempt);await policy.recordAttempt(p,m,1,out);return out;
  }catch(e){await policy.recordAttempt(p,m,1,e.observedUsage||null);throw e}
 },value,async()=>{},write,async()=>"test-key",async()=>true);
 const messages=[{role:"system",content:"user context"},{role:"user",content:"analyze this"}];
 const sink=x=>exposed.push(x);
 return {text:()=>text(env,messages,"general","free:auto",50000,false,"standard",false,true,true,sink,quotaRecord,null,null,attempt,scoped),
  vision:parts=>vision(env,{visionOnly:parts.every(p=>p.type==="image_url"),groqCandidate:parts.every(p=>p.type==="image_url"),candidates:["vision/test-a:free","vision/test-b:free"],parts},messages,"standard",sink,()=>50000,quotaRecord,attempt),
  messages,calls,health,attempts,quota,exposed};
}
test("automatic chat discards interrupted output before handing original context to a different provider",async()=>{
 const f=routes(p=>p==="groq"?sse("partial Groq reply",null):sse("backup is complete","stop",true));
 assert.equal((await f.text()).content,"backup is complete");
 assert.deepEqual(f.calls.map(c=>c.provider),["groq","openrouter"]);
 assert.deepEqual(f.calls[0].body.messages,f.calls[1].body.messages);
 assert.doesNotMatch(f.exposed.join(""),/partial/);
 assert.equal(f.attempts[0][3].failed,true);
});
test("429, abort/timeout, and empty reply each switch to the other provider exactly once",async()=>{
 for(const fault of [()=>new Response("429",{status:429}),()=>{throw new DOMException("timeout","AbortError")},()=>sse("","stop",true)]){
  const f=routes(p=>p==="groq"?fault():sse("backup","stop",true));
  assert.equal((await f.text()).content,"backup");
  assert.deepEqual(f.calls.map(c=>c.provider),["groq","openrouter"]);
 }
});
test("automatic text leaves enough time for another model when one model returns 403",async()=>{
 const groq={id:"groq",key:"fixture-key",model:"first",endpoint:"https://example.invalid",ms:65000};
 const router={id:"openrouter",key:"shared-router",model:"free",endpoint:"https://router.invalid",ms:65000,zeroOnly:true};
 const fallback={...groq,model:"second",routeKey:"groq:second"};
 const grant=Symbol(),attempts=[],timers=[];
 const fn=new Function("SITE_AUTO_TEXT","freeSources","automaticFreeSources","freeRouteStates","chatProviderHistory","chatOutputBudget","groqReasoning","fetch","freeRouteFailure","freeRouteRecover","readChatCompletionStream","setTimeout","clearTimeout",
  part("async function freeText","/* Reuse the site's existing free text providers")+";return freeText")(
  grant,()=>[groq,router],async()=>[groq,router,fallback],async()=>new Map(),m=>m,()=>600,()=>({}),
  async(_url,init)=>{const payload=JSON.parse(init.body);attempts.push(payload);return new Response(null,{status:payload.model==="second"?200:403})},
  async()=>{},async()=>{},async()=>({content:"接力完成"}),(_handler,ms)=>timers.push(ms),()=>{});
 const messages=[{role:"user",content:"同一份完整上下文"}];
 const answer=await fn({},messages,"general","free:auto",50000,false,"long",false,true,true,null,null,null,null,null,grant);
 assert.equal(answer.content,"接力完成");
 assert.deepEqual(attempts.map(x=>x.model),["first","free","second"]);
 assert.ok(timers[0]<=38000);
 for(const p of attempts)assert.deepEqual(p.messages,messages);
});
test("partial two-image response is not shown; both routes receive the same exact originals and context",async()=>{
 const f=routes(p=>p==="openrouter"?sse("abandoned image result",null):sse("two images recognized","stop",true));
 const parts=[{type:"image_url",image_url:{url:"data:image/png;base64,AA=="}},{type:"image_url",image_url:{url:"data:image/png;base64,AQ=="}}];
 assert.equal((await f.vision(parts)).content,"two images recognized");
 assert.deepEqual(f.calls.map(c=>c.provider),["openrouter","groq"]);
 for(const c of f.calls){assert.equal(c.parts,parts);assert.equal(c.messages,f.messages)}
 assert.doesNotMatch(f.exposed.join(""),/abandoned/);
});
test("native PDFs stay on compatible models and exhaustion returns no partial reply",async()=>{
 const f=routes(()=>sse("partial PDF",null));
 const parts=[{type:"file",file:{filename:"file.pdf",file_data:"data:application/pdf;base64,AA=="}}];
 await assert.rejects(f.vision(parts),{code:"FREE_FALLBACK_FAILED"});
 assert.deepEqual(f.calls.map(c=>c.model),["vision/test-a:free","vision/test-b:free"]);
 assert.equal(f.exposed.length,0);
});
test("legitimate output budget and moderation results do not cause retries",async()=>{
 for(const [first,reply,incomplete] of [[sse("bounded reply","length",true),"bounded reply",true],[sse("","content_filter",true),"无法提供该内容。",false]]){
  const f=routes(()=>first),r=await f.text();
  assert.equal(r.content,reply);assert.equal(r.incomplete,incomplete);assert.equal(f.calls.length,1);
 }
});
test("exhaustion cannot publish any tentative text and respects existing route cooldown",async()=>{
 const f=routes(()=>sse("incomplete",null),new Map([["groq",{cool_until:Date.now()+30000}]]));
 await assert.rejects(f.text(),{code:"FREE_FALLBACK_FAILED"});
 assert.deepEqual(f.calls.map(c=>c.provider),["openrouter"]);
 assert.deepEqual(f.exposed,[]);
});

test("429 after partial output cools the confirmed pool and uses the other vision provider",async()=>{
 const f=routes(p=>p==="openrouter"?new Response(
  'data: {"choices":[{"delta":{"content":"partial"}}]}\n\ndata: {"error":{"code":429}}\n\n',
  {headers:{"content-type":"text/event-stream"}}):sse("complete","stop",true));
 const parts=Array.from({length:2},()=>({type:"image_url",image_url:{url:"data:image/png;base64,AA=="}}));
 assert.equal((await f.vision(parts)).content,"complete");
 assert.deepEqual(f.calls.map(x=>x.provider),["openrouter","groq"]);
 assert.deepEqual(f.exposed,["complete"]);
 assert.equal(f.health.length,0); // pool hold, not conflicting per-model cooldown
});

test("ordinary automatic chat adds no second router prompt and retains the exact original user turn",async()=>{
 const f=routes(()=>sse("normal model reply","stop",true));
 await f.text();
 assert.equal(f.calls.length,1);
 assert.deepEqual(f.calls[0].body.messages,f.messages);
 assert.match(w,/const history=chatProviderHistory\(messages\)/);
 assert.match(w,/model:source\.model,messages:history,max_tokens:/);
 assert.doesNotMatch(w,/levelHint|你正在普通聊天界面|你是中文 AI 助手/);
});

test("automatic attachment exhaustion exposes confirmed generic reasons instead of a vague error or provider internals",async()=>{
 const f=routes(p=>p==="groq"?sse("","stop",true):sse("partial PDF",null));
 await assert.rejects(f.vision([{type:"image_url",image_url:{url:"data:image/png;base64,AA=="}}]),e=>e.code==="FREE_FALLBACK_FAILED"&&/识图未完成/.test(e.message)&&/模型连接超时或中断|模型未返回有效内容/.test(e.message)&&!/(Groq|OpenRouter|fixture)/i.test(e.message));
 assert.equal(f.exposed.length,0);
});

test("confirmed upstream 429 cooldown is named without sending another vision request",async()=>{
 const future=Date.now()+30000;
 const f=routes(()=>assert.fail("no inference during the existing hold"),new Map([["vision:groq:qwen/qwen3.8-27b",{cool_until:future,last_status:429}],["auto:openrouter:pool",{cool_until:future,last_status:429}]]));
 await assert.rejects(f.vision([{type:"image_url",image_url:{url:"data:image/png;base64,AA=="}}]),e=>e.code==="MODEL_COOLDOWN"&&/此前上游返回429/.test(e.message)&&/本轮未发起模型请求/.test(e.message));
 assert.equal(f.calls.length,0);
});
