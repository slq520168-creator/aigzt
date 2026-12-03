const assert=require("node:assert/strict"),{test}=require("node:test"),fs=require("node:fs"),vm=require("node:vm");
const src=fs.readFileSync(require.resolve("../worker.js"),"utf8");
const workDispatchPolicy=fs.readFileSync(require.resolve("../work/work-dispatch-policy.js"),"utf8");
const model="particle-ai/particle-1:free",tag="particle-ai/us";
const user={id:"owner"};
const endpoint={tag,pricing:{prompt:"0",completion:"0",discount:0},supported_parameters:["tools","tool_choice"]};
const fixture={data:{id:model,endpoints:[endpoint]}};
const form={chatMode:"personal",chatId:"chat",continueFrom:"reply",requestId:"request",attachments:[],deepWork:{consent:true,autoRepo:true,links:[],handoff:"openrouter-free"}};
function stage(stubs={}){
 const a=src.indexOf("const WORK_HANDOFF_MODEL="),b=src.indexOf("async function deepWorkModelAdapter(",a);assert.ok(a>=0&&b>a);
 const c={DEEP_UUID:/^(chat|reply|request)$/,workSensitive:s=>s.includes("SEC_SECRET"),workError:(s,status=400)=>Object.assign(Error(s),{status}),Response,AbortSignal,fetch:async()=>{throw Error("unexpected I/O")},...stubs};
 return vm.runInNewContext(workDispatchPolicy+"\n"+src.slice(a,b)+";({deepHandoffRequested,verifiedHandoffEndpoint,deepHandoffPayload,deepHandoffQuota,checkDeepHandoffOutput,deepHandoffEvidence,prepareDeepHandoffRoute})",c);
}
test("manual intent is exact, original chat/reply only, without injected key, repo, connector, or file",()=>{
 const {deepHandoffRequested}=stage();
 assert.equal(deepHandoffRequested(form,"openrouter",model),true);
 for(const b of [{...form,repositoryId:"other"},{...form,apiKey:"private"},{...form,attachments:["file"]},{...form,continueFrom:null},{...form,deepWork:{...form.deepWork,links:["private"]}}])
  assert.throws(()=>deepHandoffRequested(b,"openrouter",model),e=>e.code==="WORK_HANDOFF_SCOPE");
 assert.throws(()=>deepHandoffRequested(form,"openrouter","paid"),e=>e.code==="WORK_HANDOFF_SCOPE");
});
test("route locks precise zero-price endpoints and rejects changed prices or tool contract",()=>{
 const s=stage(),request=s.deepHandoffPayload([], [{type:"function"}],2048);
 assert.deepEqual(JSON.parse(JSON.stringify(request.provider)),{only:[tag],allow_fallbacks:false,require_parameters:true,max_price:{prompt:0,completion:0,request:0,image:0}});
 assert.equal(request.model,model);assert.equal(request.stream,false);assert.equal(request.plugins,undefined);
 assert.equal(s.verifiedHandoffEndpoint(fixture),true);
 for(const row of [{...endpoint,pricing:{prompt:"0",completion:"0.01"}},{...endpoint,pricing:{prompt:"0"}},{...endpoint,tag:"other"},{...endpoint,pricing:{prompt:"0",completion:"0",internal_reasoning:"0.0001"}},{...endpoint,supported_parameters:["tools"]}])
  assert.equal(s.verifiedHandoffEndpoint({data:{id:model,endpoints:[row]}}),false);
});
test("account quota is a free-request count, never key currency; output and transfer fail closed",()=>{
 const s=stage();
 assert.equal(s.deepHandoffQuota({data:{free_model_daily_requests:{limit:50,remaining:44,used:6}}}),44);
 assert.equal(s.deepHandoffQuota({data:{limit_remaining:999}}),null);
 assert.equal(s.deepHandoffQuota({data:{free_model_daily_requests:{limit:50,remaining:0,used:50}}}),0);
 assert.throws(()=>s.checkDeepHandoffOutput({model:"different",usage:{cost:0}}));
 assert.throws(()=>s.checkDeepHandoffOutput({model,usage:{cost:0.001}}));
 assert.throws(()=>s.deepHandoffEvidence("private /api/files/1",[]),e=>e.code==="WORK_HANDOFF_SCOPE");
 assert.throws(()=>s.deepHandoffEvidence("SEC_SECRET",[]),e=>e.code==="WORK_HANDOFF_SCOPE");
 const evidence=s.deepHandoffEvidence("original instruction",[["repo_read:a","public text"],["private_write","not allowed"]]);
 assert.match(evidence,/public text/);assert.doesNotMatch(evidence,/not allowed/);
});
test("preflight calls fixed account and model metadata endpoints, no prompt or model call until admitted",async()=>{
 const calls=[];
 const s=stage({loadUserProvider:async(_,id,provider)=>{assert.equal(id,user.id);assert.equal(provider,"openrouter");return {verified:1,iv:"i",ciphertext:"c"}},
 revealKey:async()=> "only-test-key",fetch:async(url,options)=>{
  assert.equal(options.method,"GET");assert.equal(options.body,undefined);calls.push([url,options.headers?.authorization]);
  return Response.json(url.endsWith("/key")?{data:{free_model_daily_requests:{limit:50,remaining:0,used:50}}}:fixture);
 }});
 await assert.rejects(s.prepareDeepHandoffRoute({},user),e=>e.code==="WORK_HANDOFF_NO_QUOTA");
 assert.equal(calls.length,2);assert.equal(calls.find(x=>x[0].endsWith("/key"))[1],"Bearer only-test-key");
 assert.equal(calls.find(x=>x[0].endsWith("/endpoints"))[1],undefined);
});
test("the existing agent loop reuses completed repo reads and blocks writes when dispatched to the alternate model",async()=>{
 const a=src.indexOf("async function deepAgent("),b=src.indexOf("async function chat(",a),sent=[],called=[],usage=[];
 const read={type:"function",function:{name:"repo_read",arguments:'{"path":"README.md"}'},id:"read"},write={type:"function",function:{name:"repo_commit_plan",arguments:"{}",},id:"write"};
 const c={
  Response,Date,workTraceStep:()=>()=>{},workAutoHandoffReason:()=>false,WORK_TRACE_TOOLS:{},deepTargetContext:ctx=>ctx,deepRepoLabel:()=> "owner/repo@main",
  selectDeepWorkRoute:async(_e,_u,_m,ctx)=>ctx.handoffRoute,
  deepDefs:()=>[{function:{name:"repo_read"}},{function:{name:"repo_commit_plan"}}],
  attachNativeChatParts:x=>x,chatProviderHistory:x=>x,deepToolOutputBudget:()=>256,
  checkDeepHandoffOutput:()=>{},WORK_HANDOFF_MODEL:model,
  verifiedTokenUsage:()=>null,mergeMeasuredUsage:()=>null,replyWasLimited:()=>false,
  deepReadCallKey:(name,args)=>name+":"+args.path,assertDeepGithub:async()=>{},
  deepRun:async(_e,_u,_ctx,_c,name)=>called.push(name),deepData:JSON.stringify,
  deepCheckpointEntries:entry=>[...entry],truncate:x=>x,CHAT_REPLY_CHARS:50000,workError:s=>Error(s)
 };
 const agent=vm.runInNewContext(src.slice(a,b)+";deepAgent",c);
 const request=async opts=>{
  sent.push({tools:opts.tools,note:JSON.stringify(opts.messages)});
  const message=sent.length===1?{tool_calls:[read,write]}:{content:"read-only result"};
  return Response.json({model,choices:[{message,finish_reason:"stop"}]});
 };
 const answer=await agent({},user,model,[{role:"user",content:"original"}],{repo:{full_name:"owner/repo",branch:"main"},links:[],manualHandoff:true,handoffRoute:{provider:"openrouter",remaining:8,request},resumeReads:[["repo_read:README.md",'"checked source"']]}, "chat","short",[],(...items)=>usage.push(items));
 assert.equal(sent.length,2);
 assert.deepEqual(sent[0].tools.map(t=>t.function.name),["repo_read"]);
 assert.match(sent[1].note,/checked source/);
 assert.equal(called.length,0);
 assert.ok(usage.every(u=>u[0]==="openrouter"));
 assert.equal(answer.actualModel,model);
});
