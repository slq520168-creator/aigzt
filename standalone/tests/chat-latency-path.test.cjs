const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const worker=fs.readFileSync(require("node:path").join(__dirname,"../worker.js"),"utf8");
const text=(a,b)=>worker.slice(worker.indexOf(a),worker.indexOf(b,worker.indexOf(a)+a.length));
test("account-wide quota in an HTTP-200 stream skips same-account candidates",async()=>{
 const calls=[],failures=[];
 const route=(id,model)=>({id,model,key:id+"-test-key",routeKey:id+":"+model,endpoint:"https://example.test/"+model,ms:1000,zeroOnly:id==="openrouter"});
 const routes=[route("openrouter","first:free"),route("openrouter","second:free"),route("groq","compatible")];
 const ctx=vm.createContext({AbortController,TextDecoder,Date,setTimeout,clearTimeout,
  CHAT_REPLY_CHARS:10000,verifiedTokenUsage:()=>null,measuredUsageBilling:()=>null,confirmedWebSearch:()=>false,replyWasLimited:()=>false,
  chatProviderHistory:m=>m,freeRouteStates:async()=>new Map(),freeSources:()=>[],automaticFreeSources:async()=>routes,
  chatOutputBudget:()=>100,groqRequestPlan:m=>({messages:m,maxTokens:100}),groqTotalBudget:()=>1000,groqReasoning:()=>({}),freeRouteRecover:async()=>{},
  freeRouteFailure:async(_env,key,status,_old,headers)=>failures.push([key,status,headers?.get("retry-after")]),
  modelFailureFromPayload:(status,event)=>Object.assign(new Error("quota"),{code:"SHARED_QUOTA",upstreamStatus:status,limitKind:event.error.type,retrySeconds:80}),
  fetch:async url=>{calls.push(url);
   const rate='data: '+JSON.stringify({error:{code:429,type:"openrouter_free_tier_daily"}})+'\n\n';
   const ok='data: '+JSON.stringify({choices:[{delta:{content:"ok"},finish_reason:"stop"}]})+'\n\ndata: [DONE]\n\n';
   return new Response(url.endsWith("/first:free")?rate:ok,{headers:{"content-type":"text/event-stream"}});
  }});
 vm.runInContext(text("async function readChatCompletionStream","async function callExternal")+text("function providerPoolRejected","async function freeRouteFailure")+text("const SITE_AUTO_TEXT","/* Reuse the site")+ "\nthis.invoke=()=>freeText({},[],'code','free:auto',20000,false,'standard',true,true,true,()=>{},null,null,null,null,SITE_AUTO_TEXT);",ctx);
 const result=await ctx.invoke();
 assert.equal(result.content,"ok");
 assert.deepEqual(calls,["https://example.test/first:free","https://example.test/compatible"]);
 assert.deepEqual(failures,[["openrouter:first:free",429,"80"]]);
});
test("quota refresh stays alive without blocking delivery; work/tests without ctx still wait",async()=>{
 const snippet=text("// Quota snapshots are optional freshness data","async function chat(req");
 const ctx=vm.createContext({});
 vm.runInContext(snippet+"\nthis.settle=typeof settleChatQuotaWrites==='function'?settleChatQuotaWrites:null;",ctx);
 assert.equal(typeof ctx.settle,"function");
 let finish,background;
 const job=new Promise(r=>{finish=r});
 assert.equal(ctx.settle([job],{waitUntil:p=>{background=p}}),undefined);
 assert.equal(typeof background?.then,"function");
 let completed=false;
 const blocking=ctx.settle([job],null).then(()=>{completed=true});
 await Promise.resolve();
 assert.equal(completed,false);
 finish();await Promise.all([blocking,background]);
 assert.equal(completed,true);
});
test("only chat delivery defers optional quota work; receipt persistence stays awaited",()=>{
 const source=text("async function chat(req","function chatStream(req");
 assert.equal((source.match(/await settleChatQuotaWrites\(quotaWrites,deepCtx\?null:ctx\)/g)||[]).length,2);
 assert.match(source,/const tracked=await recordModelUsage\(/);
 assert.match(worker,/activity=>send\(\{type:"activity",\.\.\.activity\}\),reservation,ctx\)/);
 assert.match(worker,/chat\(req,env,user,null,mark,saved,b,null,reservation,ctx\)/);
});
