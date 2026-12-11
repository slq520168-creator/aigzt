const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const c=fs.readFileSync("standalone/client.js","utf8"),h=fs.readFileSync("standalone/index.html","utf8");
test("catalog scopes are exclusive and free lists only the dedicated site provider",()=>{
 const code=c.slice(c.indexOf("function modelCatalogScope("),c.indexOf("function modelMatches("));
 const scope=new Function("modelRoute","personalFreeChoice","dedicatedFreeChoice","composerCatalogMode","selectedChatMode",code+";return {modelCatalogScope,catalogModeRestriction}")(
  m=>m.provider,(p,id)=>id==="free",(p,id)=>p==="site-gemini"&&id==="gemini-3.5-flash-lite","free","free");
 const auto={provider:"free",id:"auto"},groq={provider:"groq",id:"free"},site={provider:"site-gemini",id:"gemini-3.5-flash-lite"},personal={provider:"openai",id:"paid"};
 assert.deepEqual([auto,groq,site,personal].map(scope.modelCatalogScope),["auto","disabled-free","free","personal"]);
 assert.equal(scope.catalogModeRestriction(auto),"自动模式");
 assert.equal(scope.catalogModeRestriction(site),"");
 assert.notEqual(scope.catalogModeRestriction(groq),"");
 assert.match(c,/models=allModels\(\)\.filter\(m=>modelCatalogScope\(m\)===scope\)/);
});
test("composer quick models do not navigate to the hall",()=>{assert.match(h,/button[^>]+id="composerModelName"/);assert.match(h,/id="composerQuickModels"/);assert.match(c,/closeQuickModels\(\);composerCatalogMode=scope;setModel\(m\)/);assert.match(c,/composerCatalogMode=modeScope\|\|selectedChatMode/);assert.match(c,/modeStorageKey\(S.user.id\)\+":"+selectedChatMode/);assert.doesNotThrow(()=>new Function(c));});
test("compact names retain identity instead of blindly slicing",()=>{const fn=new Function(c.slice(c.indexOf("function compactModelName("),c.indexOf("function closeQuickModels("))+";return compactModelName")();assert.equal(fn("Google: Gemini 2.5 Flash Preview","google/gemini-2.5-flash","gemini"),"Gemini 2.5 Flash");assert.equal(fn("Meta: Llama 3.3 70B Instruct","meta-llama/llama-3.3-70b-instruct","openrouter"),"Llama 3.3 70B");});
