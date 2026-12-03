const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const src=fs.readFileSync(require.resolve("../worker.js"),"utf8"),policy=fs.readFileSync(require.resolve("../work/work-dispatch-policy.js"),"utf8");
const start=src.indexOf("function workAutoHandoffReason"),end=src.indexOf("async function selectDeepWorkRoute",start);
const now=1700000000000,model="particle-ai/particle-1:free",owner="user",grant="g1",repo={private:0,ciphertext:null};
const base={repo,links:[],autoHandoff:{original:"只读检查 README.md，不要修改"}};
const error={code:"RATE_LIMIT",upstreamStatus:429};
function runtime(){assert.ok(start>=0&&end>start);return vm.runInNewContext(src.slice(start,end)+";({workAutoHandoffReason, verifyAutomaticWorkCall})",{deepPublicReadScope:c=>!c.links.length&&!c.repo.private&&!c.repo.ciphertext,workSensitive:s=>s.includes("secret"),WORK_HANDOFF_MODEL:model,checkDeepHandoffOutput:d=>assert.equal(d.model,model),crypto,AbortSignal,Response})}
test("only an opted-in, public read task may switch once on model quota rejection, never on GitHub or writes",()=>{
 const {workAutoHandoffReason:f}=runtime();assert.equal(f(base,error,0,0,false),true);
 for(const c of [{...base,autoHandoff:null},{...base,repo:{private:1}},{...base,links:[{}]},{...base,pendingHandoffPlan:true},{...base,autoHandoff:{original:"修改并部署"}},{...base,autoHandoff:{original:"只读检查 secret"}}])assert.equal(f(c,error,0,0,false),false);
 assert.equal(f(base,{...error,code:"REPO_RATE_LIMIT"},0,0,false),false);
 assert.equal(f(base,error,1,0,false),false);assert.equal(f(base,error,0,1,false),false);assert.equal(f(base,error,0,0,true),false);
});
test("live proof requires the exact zero-priced provider's native tool call, not chat prose",async()=>{
 const {verifyAutomaticWorkCall}=runtime(),calls=[];
 const fixture=async args=>{calls.push(args);const n=args.tools[0].function.name;return Response.json({model,provider:"Particle AI",usage:{cost:0},choices:[{finish_reason:"tool_calls",message:{tool_calls:[{id:"t1",type:"function",function:{name:n,arguments:"{}"}}]}}]})};
 assert.equal(await verifyAutomaticWorkCall(fixture),true);
 assert.equal(calls.length,1);assert.doesNotMatch(JSON.stringify(calls),/README|private|repo_read/);
 assert.equal(await verifyAutomaticWorkCall(async()=>Response.json({model,choices:[{message:{content:"success"}}]})),false);
});
test("fresh, authoritative OpenRouter request quota can admit read-only work without inventing tokens or reset",()=>{
 const decide=vm.runInNewContext(policy+";decideWorkDispatch"),r={id:model,provider:"openrouter",owner,grant,billing:"zero",authorized:true,liveAccepted:true,automaticAuthorized:true,capabilities:["read"],quota:{owner,grant,source:"openrouter:/api/v1/key",basis:"daily_requests",remainingRequests:3,observedAt:now}};
 const q={mode:"automatic",owner,required:["read"]};
 assert.ok(decide([r],q,now).selected);
 assert.equal(decide([{...r,quota:{...r.quota,remainingRequests:0}}],q,now).selected,null);
 assert.equal(decide([{...r,quota:{...r.quota,observedAt:now-300001}}],q,now).selected,null);
 assert.equal(decide([r],{...q,minimumTokens:5},now).selected,null);
 assert.equal(decide([r],{...q,required:["commitPlan"]},now).selected,null);
});
test("actual work loop switches once, carries read evidence, and never repeats a known read or enables writes",async()=>{
 const a=src.indexOf("async function deepAgent"),b=src.indexOf("async function chat(req",a),out=[],queries=[],evidence=[];
 const tools=["repo_read","repo_commit_plan","repo_deploy_plan"].map(name=>({function:{name}}));
 const modelRequest=async data=>{
  out.push(data);
  assert.ok(data.tools.every(x=>x.function.name==="repo_read"));
  assert.ok(JSON.stringify(data.messages).includes("cached README evidence"));
  return Response.json({model,choices:[{finish_reason:"stop",message:out.length===1?
   {tool_calls:[{id:"tool1",function:{name:"repo_read",arguments:'{"path":"README.md"}'}},{id:"tool2",function:{name:"repo_commit_plan",arguments:"{}"}}]}:{content:"已核对 README"}}]});
 };
 const agent=vm.runInNewContext(src.slice(a,b)+";deepAgent",{
  Date,workTraceStep:(_,op,label)=>status=>evidence.push([label,status]),workAutoHandoffReason:runtime().workAutoHandoffReason,
  selectDeepWorkRoute:async()=>({provider:"deepseek",request:async()=>new Response("{}",{status:429})}),
  deepDefs:()=>tools,chatProviderHistory:x=>x,attachNativeChatParts:x=>x,deepToolOutputBudget:()=>500,
  externalModelFailure:async()=>Object.assign(Error("rate"),error),deepWorkRateError:e=>e,
  prepareDeepHandoffRoute:async(_e,_u,o)=>{assert.equal(o.automatic,true);assert.equal(o.revision,4);return {provider:"openrouter",remaining:4,request:modelRequest}},
  confirmedFreeWorkOutput:()=>true,checkDeepHandoffOutput:()=>{},WORK_HANDOFF_MODEL:model,
  deepHandoffEvidence:(_prompt,values)=>[...values.values()].join(" "),
  deepTargetContext:c=>c,deepReadCallKey:(_n,args)=>args.path,assertDeepGithub:async()=>{},deepRun:(...x)=>queries.push(x),deepRepoLabel:()=>"",
  WORK_TRACE_TOOLS:{},deepData:JSON.stringify,deepCheckpointEntries:x=>[...x],verifiedTokenUsage:()=>null,mergeMeasuredUsage:()=>null,replyWasLimited:()=>false,
  workError:s=>Error(s),truncate:x=>x,CHAT_REPLY_CHARS:60000
 });
 const result=await agent({}, {id:owner},"deepseek-flash",[],{...base,autoHandoff:{...base.autoHandoff,revision:4},resumeReads:[["README.md","cached README evidence"]]},"chat","normal",[],async()=>{},()=>{});
 assert.equal(result.actualModel,model);assert.equal(result.automaticHandoff,true);assert.equal(result.incomplete,false);
 assert.equal(out.length,2);assert.deepEqual(queries,[]);assert.ok(evidence.some(([label,status])=>label==="核实免费自动接替"&&status==="done"));
});
test("automatic preflight selects a proven alternate with identical owner scope, charges zero and stops on authority or quota errors",async()=>{
 const i=src.indexOf('function verifiedHandoffEndpoint'),j=src.indexOf('async function selectDeepWorkRoute',i),calls=[];
 const registry=src.slice(src.indexOf("const WORK_HANDOFF_MODEL"),src.indexOf("function handoffError"));
 const alt="google/gemma-4-31b-it:free";
 const endpoints=(m,tag,provider)=>({data:{id:m,endpoints:[{tag,provider_name:provider,pricing:{prompt:"0",completion:"0",request:"0",image:"0"},supported_parameters:["tools","tool_choice"]}]}});
 let deny=false,providerLimit=false,quota=4;
 const fixture=vm.runInNewContext(policy+"\n"+registry+"\n"+src.slice(i,j)+";prepareDeepHandoffRoute",{
  WORK_HANDOFF_MODEL:model,WORK_HANDOFF_ENDPOINT:"particle-ai/us",AbortSignal,crypto,Response,
  loadUserProvider:async()=>({verified:true,updated_at:15,iv:grant,ciphertext:"sealed"}),revealKey:async()=>"personally-authorized-key",
  handoffError:(code,s)=>Object.assign(Error(s),{code}),
  fetch:async (url,options)=>{
   calls.push(url);
   if(url.endsWith("/endpoints")){
    assert.equal(options.headers.authorization,undefined);
    if(url.includes(model))return Response.json(endpoints(model,"particle-ai/us","Particle AI"));
    if(url.includes(alt))return Response.json(endpoints(alt,"google-ai-studio","Google AI Studio"));
    return new Response("{}",{status:404});
   }
   assert.equal(options.headers.authorization,"Bearer personally-authorized-key");
   if(url.endsWith("/key"))return Response.json({data:{free_model_daily_requests:{limit:50,used:50-quota,remaining:quota}}});
   const b=JSON.parse(options.body);
   assert.equal(b.provider.allow_fallbacks,false);assert.equal(b.provider.max_price.prompt,0);assert.equal(b.tool_choice,"required");
   if(b.model===model)return deny?new Response("{}",{status:429}):providerLimit?Response.json({error:{metadata:{limit_source:"upstream_provider_shared_pool"}}},{status:429}):Response.json({model,provider:"Particle AI",usage:{cost:0},choices:[{finish_reason:"stop",message:{content:"not a tool call"}}]});
   assert.equal(b.model,alt);
   return Response.json({model:alt,provider:"Google AI Studio",usage:{cost:0},choices:[{finish_reason:"tool_calls",message:{tool_calls:[{type:"function",function:{name:b.tools[0].function.name,arguments:"{}"}}]}}]});
  }
 });
 await assert.rejects(fixture({}, {id:owner},{automatic:true,revision:14}),{code:"WORK_HANDOFF_PERMISSION"});
 assert.equal(calls.length,0);
 const accepted=await fixture({}, {id:owner},{automatic:true,revision:15});
 assert.equal(accepted.model,alt);assert.equal(accepted.remaining,2);
 assert.equal(calls.filter(x=>x.endsWith("/chat/completions")).length,2);
 deny=true;calls.length=0;
 await assert.rejects(fixture({}, {id:owner},{automatic:true,revision:15}),{code:"WORK_HANDOFF_NO_QUOTA"});
 assert.equal(calls.filter(x=>x.endsWith("/chat/completions")).length,1);
 deny=false;providerLimit=true;calls.length=0;
 assert.equal((await fixture({}, {id:owner},{automatic:true,revision:15})).model,alt);
 assert.equal(calls.filter(x=>x.endsWith("/chat/completions")).length,2);
 providerLimit=false;quota=2;calls.length=0;
 await assert.rejects(fixture({}, {id:owner},{automatic:true,revision:15,minWorkRounds:2}),{code:"WORK_HANDOFF_NO_QUOTA"});
 assert.deepEqual(calls,["https://openrouter.ai/api/v1/key"]);
});
