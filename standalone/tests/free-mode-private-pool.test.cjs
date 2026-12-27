const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const worker=fs.readFileSync("standalone/worker.js","utf8"),client=fs.readFileSync("standalone/client.js","utf8");
const cut=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const MODEL="gemini-3.5-flash-lite";
const error=(m,status)=>Object.assign(Error(m),{status});
test("only the dedicated Gemini endpoint accepts free mode; automatic and personal keep their own routes",()=>{
 const run=new Function("siteGeminiModel","workError","isPersonalFreeChoice",cut(worker,"function checkChatResourceMode(","function validDirectiveMode(")+";return checkChatResourceMode")(m=>m===MODEL,error,()=>true);
 assert.equal(run({chatMode:"free",model:MODEL},"site-gemini"),"free");
 for(const [p,model] of [["groq","openai/gpt-oss-120b"],["openrouter","meta/muse-ember-1.1:free"],["gemini",MODEL],["free","free:auto"]])
  assert.throws(()=>run({chatMode:"free",model},p),{code:"MODEL_RESOURCE_ISOLATION"});
 assert.throws(()=>run({chatMode:"auto",model:MODEL},"site-gemini"),{code:"MODEL_RESOURCE_ISOLATION"});
 assert.equal(run({chatMode:"auto",model:"free:auto"},"free"),"auto");
 assert.equal(run({chatMode:"personal",deepWork:{}},"openai"),"work");
});
test("free composer keeps text models isolated and forbids all free-mode media except explicitly selected Prexzy",()=>{
 const run=new Function("modelRoute","personalFreeChoice",cut(client,"function dedicatedFreeChoice(","function personalFreeChoice(")+cut(client,"function modelCatalogScope(","function modelMatches(")+";return modelCatalogScope")(m=>m.provider,()=>true);
 assert.equal(run({provider:"site-gemini",id:MODEL}),"free");
 assert.equal(run({provider:"free",id:"free:auto"}),"auto");
 for(const p of ["groq","gemini","openrouter"])assert.notEqual(run({provider:p,id:MODEL}),"free");
 assert.match(client,/if\(selectedChatMode==="free"&&\(forceFreeOnce\|\|/);
 assert.match(client,/selectedChatMode==="free"&&submittedMode!=="text"/);
 assert.match(worker,/if\(b\.chatMode==="free"&&!prexzy\)throw[\s\S]{0,160}MODEL_RESOURCE_ISOLATION/);
});
test("restoring an old Groq preference keeps free mode and uses Gemini only when published",()=>{
 const start=client.indexOf("function restoreChatModelSelection("),rest=client.slice(start),end=rest.indexOf("\nfunction ",1),selection=rest.slice(0,end);
 const restore=new Function("S","readModelPref","modeStorageKey","updateModelTitle","localStorage","connected","quickModelRouteSelectable","unavailableChatModel",
  "let selectedChatMode='auto',restoredChatModelOwner=null;"+cut(client,"function dedicatedFreeChoice(","function personalFreeChoice(")+selection+";return ()=>{restoreChatModelSelection();return selectedChatMode}");
 for(const siteModel of [null,{provider:"site-gemini",id:MODEL,name:"Gemini",type:"text"}]){
  const S={user:{id:"owner"},provider:"groq",model:"openai/gpt-oss-120b",allowPaid:true,siteGeminiModels:siteModel?[siteModel]:[]};
  const run=restore(S,()=>({mode:"free",provider:"groq",model:"openai/gpt-oss-120b"}),x=>x,()=>{},null,()=>true,()=>true,()=>false);
  assert.equal(run(),"free");assert.equal(S.provider,siteModel?.provider||"");assert.equal(S.model,siteModel?.id||"");assert.equal(S.allowPaid,false);
 }
});
