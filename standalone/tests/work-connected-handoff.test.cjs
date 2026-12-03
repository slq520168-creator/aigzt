const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const s=fs.readFileSync(require.resolve("../worker.js"),"utf8");
const workDispatchPolicy=fs.readFileSync(require.resolve("../work/work-dispatch-policy.js"),"utf8");
const openai="gpt-4.1-mini",groq="openai/gpt-oss-20b",chat="11111111-1111-4111-8111-111111111111",message="22222222-2222-4222-8222-222222222222",request="33333333-3333-4333-8333-333333333333";
const form={allowPaid:true,chatMode:"personal",chatId:chat,continueFrom:message,requestId:request,attachments:[],deepWork:{consent:true,autoRepo:true,links:[],handoff:"connected-work"}};
function runtime(overrides={}){
 const a=s.indexOf("const CONNECTED_WORK_MODELS="),b=s.indexOf("function verifiedHandoffEndpoint",a);assert(a>=0&&b>a);
 return vm.runInNewContext(workDispatchPolicy+"\n"+s.slice(s.indexOf("function requireIndependentModelKey"),s.indexOf("async function loadUserProvider"))+s.slice(a,b)+";({deepConnectedWorkRequested,prepareConnectedWorkRoute,deepHandoffScope,deepHandoffPendingRepoPlan,deepConnectedOutput})",{
  Response,AbortSignal,DEEP_UUID:/^[a-f0-9-]{36}$/,handoffError:(code,message,status)=>Object.assign(Error(message),{code,status}),
  loadUserProvider:async()=>({verified:1,consent:1,iv:"sealed",ciphertext:"sealed"}),
  revealKey:async()=> "model-key",deepRepoList:ctx=>ctx.repos,dbGet:async()=>null,
  deepRepoKey:async()=> "ghp_never-send-this-key",fetch:async()=>new Response("{}"),...overrides
 });
}
test("full handoff requires explicit paid-use acknowledgement, exact supported route and no new resources",()=>{
 const {deepConnectedWorkRequested:r}=runtime();
 assert.ok(r(form,"openai",openai));assert.ok(r(form,"groq",groq));assert.ok(r(form,"groq","openai/gpt-oss-120b"));
 for(const b of [{...form,allowPaid:false},{...form,apiKey:"injected"},{...form,attachments:["doc"]},{...form,repositoryId:"foreign"},{...form,deepWork:{...form.deepWork,links:["db"]}}])
  assert.throws(()=>r(b,"openai",openai),e=>e.code==="WORK_HANDOFF_SCOPE");
 assert.throws(()=>r(form,"openrouter","paid"),e=>e.code==="WORK_HANDOFF_SCOPE");
});
test("metered route uses owner saved permission, exact endpoint, and redacts current GitHub credentials everywhere",async()=>{
 const calls=[],authCalls=[];
 const {prepareConnectedWorkRoute}=runtime({
  loadUserProvider:async(_,u,p)=>{authCalls.push([u,p]);return {verified:1,consent:1,iv:"old",ciphertext:"sealed"}},
  fetch:async(u,o)=>{calls.push([u,o]);return Response.json({})}
 });
 const route=await prepareConnectedWorkRoute({}, {id:"owner"},"groq",groq,{repos:[{private:1,ciphertext:"encrypted"}]});
 await route.request({messages:[{role:"user",content:"source ghp_never-send-this-key and trail",name:"test"}],tools:[{type:"function",function:{name:"repo_tree"}}],maxTokens:10000,timeout:1000});
 assert.deepEqual(authCalls,[["owner","groq"]]);
 assert.equal(calls[0][0],"https://api.groq.com/openai/v1/chat/completions");
 assert.equal(calls[0][1].headers.authorization,"Bearer model-key");
 assert.doesNotMatch(calls[0][1].body,/ghp_never-send-this-key|model-key/);
 const payload=JSON.parse(calls[0][1].body);assert.equal(payload.model,groq);assert.equal(payload.tool_choice,"auto");assert.equal(payload.max_completion_tokens,8192);
 const denied=runtime({loadUserProvider:async()=>({verified:1,consent:0})});
 await assert.rejects(denied.prepareConnectedWorkRoute({}, {id:"owner"},"openai",openai,{repos:[]}),e=>e.code==="WORK_HANDOFF_PERMISSION");
});
test("private scope stays bound to existing token and owner, and confirmed/pending plans are not overwritten",async()=>{
 const {deepHandoffScope,deepHandoffPendingRepoPlan}=runtime({
  dbGet:async(_,sql,...params)=>{assert.match(sql,/user_id=\? AND chat_id=\? AND id=\?/); assert.deepEqual(params,["owner",chat,request]);return {state:"pending",payload:JSON.stringify({id:"known",kind:"repo_commit_plan"})}}
 });
 assert.equal(deepHandoffScope({repos:[{private:1,ciphertext:"saved"}],links:[]}),true);
 assert.equal(deepHandoffScope({repos:[{private:1,ciphertext:""}],links:[]}),false);
 assert.equal(deepHandoffScope({repos:[{private:0}],links:[{}]}),false);
 assert.equal(await deepHandoffPendingRepoPlan({}, {id:"owner"},chat,"发送以下完整指令确认：\n确认执行 "+request,{repos:[{id:"known"}]}),true);
});
test("new Groq models are manual only and require account-specific active catalogue before any prompt is sent",async()=>{
 const calls=[],routeModel="meta-models/muse-spark-open";
 let active=false;
 const {prepareConnectedWorkRoute:prep,deepConnectedWorkRequested:eligible}=runtime({
  fetch:async(u,o)=>{calls.push([u,o]);return Response.json({data:[{id:routeModel,active}]})}
 });
 assert.equal(eligible(form,"groq",routeModel),true);
 assert.throws(()=>eligible({...form,allowPaid:false},"groq",routeModel),{code:"WORK_HANDOFF_SCOPE"});
 await assert.rejects(prep({}, {id:"owner"},"groq",routeModel,{repos:[]}),{code:"WORK_HANDOFF_NOT_READY"});
 assert.equal(calls[0][0],"https://api.groq.com/openai/v1/models");assert.equal(calls[0][1].body,undefined);
 active=true;
 const route=await prep({}, {id:"owner"},"groq",routeModel,{repos:[]});assert.equal(route.provider,"groq");
 assert.equal(calls.every(([,o])=>!o.body),true);
});
