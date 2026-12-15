const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const s=fs.readFileSync(require("node:path").join(__dirname,"../worker.js"),"utf8");
const extract=s.slice(s.indexOf("const visionRoutePerformance="),s.indexOf("function legacyQueryPrompt("));
const image={type:"image_url",image_url:{url:"data:image/png;base64,ORIGINAL"}};
const input=[{role:"user",body:"按原图写作图提示词"}],backup="nvidia/nemotron-3.5-super-vl:free";
const env={GROQ_FREE_KEY:"site-groq",OPENROUTER_FREE_KEY:"site-openrouter"};
function simulate(upstream){
 const pauses=[];
 const run=new Function("callExternal","freeRouteStates","freeRouteRecover","freeRouteFailure","chatOutputBudget","rememberAutoOpenRouterPool","sha","quotaKeyScope",extract+";return autoFreeAttachmentReply")(upstream,async()=>new Map(),async()=>{},async(...data)=>pauses.push(data),()=>1000,async()=>false,async()=>0,()=>0);
 return {run,pauses};
}
function plan(candidates=[backup]){return {candidates,parts:[image],visionOnly:true,groqCandidate:true,recognitionImages:1};}
test("no first byte moves to an independent free backup with the original image and without cooling the whole first provider",async()=>{
 const calls=[],shown=[];
 const {run,pauses}=simulate(async(provider,model,key,messages,consent,timeout,budget,onDelta,_output,_only,parts,deadline,zero,policy)=>{
  calls.push(provider);assert.equal(messages,input);assert.equal(parts[0],image);
  if(provider==="groq"){assert.ok(policy.firstResponseMs>0&&policy.firstResponseMs<deadline);policy.onFirstResponseTimeout();throw Object.assign(Error("timed out"),{code:"UPSTREAM_NETWORK"});}
  assert.equal(zero,true);assert.equal(key,env.OPENROUTER_FREE_KEY);onDelta("识图结果");return {content:"识图结果"};
 });
 assert.equal((await run(env,plan(),input,"standard",p=>shown.push(p),()=>72000)).source,"openrouter");
 assert.deepEqual(calls,["groq","openrouter"]);assert.deepEqual(shown,["识图结果"]);assert.equal(pauses.length,0);
});
test("429 goes to the backup; real partial text is never followed by a different provider",async()=>{
 for(const partial of [false,true]){
  const providers=[],shown=[];
  const {run}=simulate(async(provider,model,key,messages,consent,timeout,budget,onDelta)=>{
   providers.push(provider);
   if(provider==="groq"){if(partial){onDelta("已开始");return {content:"已开始",interrupted:true}}throw Object.assign(Error("429"),{code:"RATE_LIMIT",upstreamStatus:429});}
   onDelta("备用成功");return {content:"备用成功"};
  });
  const result=await run(env,plan(),input,"standard",p=>shown.push(p),()=>72000);
  assert.equal(result.source,partial?"groq":"openrouter");
  assert.deepEqual(providers,partial?["groq"]:["groq","openrouter"]);
  assert.deepEqual(shown,partial?["已开始"]:["备用成功"]);
 }
});
test("no backup means no early first-byte cutoff",async()=>{
 const {run}=simulate(async(provider,model,key,messages,consent,timeout,budget,onDelta,a,b,parts,deadline,zero,policy)=>{
  assert.equal(provider,"groq");assert.equal(policy.firstResponseMs,0);return {content:"结果"};
 });
 await run(env,plan([]),input,"standard",null,()=>72000);
});
