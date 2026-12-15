const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const source=fs.readFileSync("standalone/worker.js","utf8");
const cut=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)+a.length));
function autoFixture(groqReply){
 const calls=[],networkStates=new Map();
 const deps={
  chatProviderHistory:x=>x,freeRouteStates:async()=>networkStates,
  automaticFreeSources:async()=>{calls.push("catalogue");return []},groqReasoning:()=>({}),chatOutputBudget:()=>2048,
  freeRouteFailure:async()=>{},freeRouteRecover:async()=>{},
  async fetch(url,options){
   const data=JSON.parse(options.body);
   calls.push(data.model);
   if(data.model==="openrouter/free")assert.deepEqual(data.provider.max_price,{prompt:0,completion:0,request:0,image:0});
   return url.includes("groq")?new Response("",{status:groqReply==="http-error"?503:200}):new Response("{}",{status:200});
  },
  async readChatCompletionStream(_resp,model,emit){
   if(model==="openai/gpt-oss-20b"){
    if(groqReply==="empty")throw Object.assign(Error("empty"),{code:"UPSTREAM_EMPTY"});
    emit("已发送");return {content:"已发送",interrupted:true};
   }
   emit("备用已回复");return {content:"备用已回复"};
  }
 };
 const load=new Function(...Object.keys(deps),cut("function freeSources(","// Automatic chat retains")+cut("const SITE_AUTO_TEXT=","/* Reuse the site")+";return {freeText,SITE_AUTO_TEXT}");
 const {freeText,SITE_AUTO_TEXT}=load(...Object.values(deps));
 return {calls,run:()=>freeText({GROQ_FREE_KEY:"fake-groq-key",OPENROUTER_FREE_KEY:"fake-openrouter-key"},[{role:"user",content:"你好"}],"general","free:auto",50000,false,"standard",false,true,true,()=>{},null,null,null,null,SITE_AUTO_TEXT)};
}
for(const failure of ["http-error","empty"])test("auto: "+failure+" reaches the zero-price fallback without waiting for the catalogue",async()=>{
 const f=autoFixture(failure);assert.equal((await f.run()).content,"备用已回复");assert.deepEqual(f.calls,["openai/gpt-oss-20b","openrouter/free"]);
});
test("auto: never switches after visible output",async()=>{
 const f=autoFixture("partial");assert.equal((await f.run()).incomplete,true);assert.deepEqual(f.calls,["openai/gpt-oss-20b"]);
});
test("free: Aion fallback only attempts the verified text-only free Z.ai model",async()=>{
 const seen=[];
 const get=new Function("verifiedSiteZaiModels","siteZaiKey","callExternal",cut("function recoverableFreeRoute(","async function requireSiteZai(")+";return dedicatedBackup");
 const run=get(async()=>[{id:"glm-4.6v-flash",inputImages:true},{id:"glm-4.7-flash",inputImages:false}],()=>"isolated-test",async(p,m,k)=>{seen.push([p,m,k]);return {content:"已回复"}});
 const params=[{}, {},{provider:"site-aion",model:"aion-labs/aion-2.0",chatMode:"free"},[{role:"user",body:"你好"}],[],"standard",()=>15000,null,{code:"UPSTREAM_EMPTY"},null];
 assert.equal((await run(...params)).content,"已回复");
 assert.deepEqual(seen,[["site-zai","glm-4.7-flash","isolated-test"]]);
 params[2].chatMode="personal";await assert.rejects(run(...params),{code:"UPSTREAM_EMPTY"});assert.equal(seen.length,1);
});
