const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const src=fs.readFileSync(require.resolve("../worker.js"),"utf8");
const start=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)+a.length));
const environment={GROQ_FREE_KEY:"only-automatic-groq",OPENROUTER_FREE_KEY:"only-automatic-openrouter"};
const err=(msg,status)=>Object.assign(Error(msg),{status});
function boundary(){
 return vm.runInNewContext(start("function requireIndependentModelKey","async function loadUserProvider")+";({requireIndependentModelKey,checkChatResourceMode})",{siteGeminiModel:m=>m==="gemini-3.5-flash-lite",workError:err,isPersonalFreeChoice:(p,m)=>p==="openrouter"&&m.endsWith(":free")});
}
test("no personal/work adapter may reuse an exact shared key even under different provider",()=>{
 const {requireIndependentModelKey:key}=boundary();
 const configured={...environment,AIGZT_GEMINI_DEDICATED_API_KEY:"only-site-gemini",AGNES_FREE_API_KEY:"site-agnes-key",SAMBANOVA_API_KEY:"site-sambanova-key",CEREBRAS_API_KEY:"site-cerebras-key",ANYAPI_API_KEY:"site-anyapi-key",HF_IMAGE_EDIT_TOKEN:"site-image-edit-token"};
 for(const shared of Object.values(configured))for(const supplied of [shared," "+shared+" "])assert.throws(()=>key(configured,supplied),{code:"MODEL_RESOURCE_ISOLATION"});
 assert.equal(key(environment,"my-independent-provider-key"),"my-independent-provider-key");
});
test("retired xKiro and SEA-LION test variables do not reject already saved personal bindings",()=>{
 const {requireIndependentModelKey:key}=boundary();
 const first="saved-personal-xkiro",second="saved-personal-sea-lion";
 const env={...environment,XKIRO_API_KEY:first,SEALION_API_KEY:second};
 assert.equal(key(env," "+first+" "),first);
 assert.equal(key(env,second),second);
 assert.throws(()=>key({...env,OPENROUTER_FREE_KEY:first},first),{code:"MODEL_RESOURCE_ISOLATION"});
});
test("automatic admission only accepts original router, never a personal, legacy shared or work request",()=>{
 const {checkChatResourceMode:admit}=boundary();
 assert.equal(admit({chatMode:"auto",model:"free:auto"},"free"),"auto");
 for(const [b,p] of [[{chatMode:"personal",model:"free:auto"},"free"],[{model:"free:auto"},"free"],[{chatMode:"auto",model:"free:openrouter"},"free"],[{chatMode:"auto",model:"free:auto",deepWork:{}},"free"],[{chatMode:"auto",model:"deepseek-v4-flash"},"deepseek"],[{chatMode:"personal",deepWork:{handoff:"openrouter-free"}},"openrouter"]])assert.throws(()=>admit(b,p));
 assert.equal(admit({chatMode:"personal",model:"deepseek-v4-flash",deepWork:{autoFreeHandoff:42}},"deepseek"),"work");
 assert.throws(()=>admit({chatMode:"free",model:"example:free"},"openrouter"),{code:"MODEL_RESOURCE_ISOLATION"});
 assert.equal(admit({chatMode:"free",model:"gemini-3.5-flash-lite"},"site-gemini"),"free");
});
test("a genuine work 402 leaves the existing checkpoint paused; explicit auto still uses its own router",async()=>{
 const calls=[],checkpoint=[["README.md","prior evidence"]],work=vm.runInNewContext(start("async function deepAgent","async function chat(req")+";deepAgent",{
  selectDeepWorkRoute:async()=>({provider:"deepseek",request:async()=>{calls.push("personal");return new Response("{}",{status:402})}}),
  allowIndependentWorkFailover:()=>false,workAutoHandoffReason:()=>{calls.push("automatic-handoff");return true},prepareDeepHandoffRoute:()=>{calls.push("openrouter-handoff");throw Error("must not happen")},
  deepDefs:()=>[],chatProviderHistory:v=>v,attachNativeChatParts:v=>v,workTraceStep:()=>()=>{},deepToolOutputBudget:()=>100,externalModelFailure:async()=>Object.assign(Error("account balance exhausted"),{code:"BILLING",upstreamStatus:402}),deepWorkRateError:e=>e,
  deepCheckpointEntries:x=>[...x],mergeMeasuredUsage:()=>null,truncate:x=>x,CHAT_REPLY_CHARS:60000
 });
 const ctx={repo:null,links:[],resumeReads:checkpoint,autoHandoff:{revision:1,original:"check README"}};
 const r=await work(environment,{id:"u"},"deepseek-v4-flash",[],ctx,"chat","standard",[],async()=>{});
 assert.equal(r.incomplete,true);assert.deepEqual(JSON.parse(JSON.stringify(r.checkpoint)),checkpoint);
 assert.deepEqual(calls,["personal"]);
 const {checkChatResourceMode}=boundary();
 const free=vm.runInNewContext(start("function freeSources","// Automatic chat") .replace(/async function automaticFreeSources[\s\S]*$/,"")+";freeSources");
 assert.equal(checkChatResourceMode({chatMode:"auto",model:"free:auto"},"free"),"auto");
 assert.deepEqual(Array.from(free(environment),x=>x.key),Object.values(environment));
});
test("shared text router refuses unscoped callers before any database access or upstream request",async()=>{
 const fn=vm.runInNewContext(start("const SITE_AUTO_TEXT=","/* Reuse the site's existing free text providers")+";freeText",{workError:err});
 let touched=false;const env={get DB(){touched=true;throw Error("unexpected access")}};
 await assert.rejects(fn(env,[],"code","free:auto",50000,false,"standard",true,true,true),{code:"MODEL_RESOURCE_ISOLATION"});
 assert.equal(touched,false);
});
test("legacy work review is rejected before allocation and private work history stays readable",async()=>{
 const fn=vm.runInNewContext(start("async function workRoutes(req","// Version-pinned same-origin")+";workRoutes",{
  URL,requireUser:()=>{},workSchema:async()=>{},parseJSON:r=>r.json(),
  fail:(message,status)=>({message,status}),response:x=>x,dbGet:async()=>({id:"kept",provider:"freepool"})
 });
 for(const path of ["/api/work/create","/api/work/review/continue","/api/work/preferences"]){
  const r=await fn(new Request("https://test.invalid"+path,{method:"POST",body:JSON.stringify({provider:"freepool:groq"})}),environment,{id:"u"},path);
  assert.equal(r.status,403);
 }
 const path="/api/work/task",r=await fn(new Request("https://test.invalid"+path+"?id=11111111-1111-4111-8111-111111111111"),environment,{id:"u"},path);
 assert.equal(r.task.id,"kept");
});

test("site Gemini is Free-only, even for clients still sending the old auto opt-in",()=>{
 const {checkChatResourceMode:admit}=boundary();
 assert.throws(()=>admit({chatMode:"auto",model:"gemini-3.5-flash-lite",geminiFreeConsent:"18plus-media-v2"},"site-gemini"),{code:"MODEL_RESOURCE_ISOLATION"});
 assert.equal(admit({chatMode:"free",model:"gemini-3.5-flash-lite",geminiFreeConsent:"18plus-media-v2"},"site-gemini"),"free");
 assert.equal(admit({chatMode:"personal",model:"gemini-3.5-flash-lite"},"gemini"),"personal");
 assert.equal(admit({chatMode:"auto",model:"free:auto",geminiFreeConsent:"18plus-media-v2"},"free"),"auto");
 const readers=src.split("\n").filter(line=>line.includes("siteGeminiKey("));
 assert.equal(readers.length,3);
 assert.match(readers[1],/const key=await siteGeminiKey/);
 assert.match(readers[2],/const google=siteGeminiFreeRegion/);
 assert.match(src,/if\(body\.outputImages\|\|body\.imageOnly\|\|body\.chatMode!=="free"/);
 assert.match(src,/siteGeminiAuto:false/);
 assert.doesNotMatch(src,/\bautoGemini\b/);
});
