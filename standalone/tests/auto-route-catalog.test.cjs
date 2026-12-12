const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const w=fs.readFileSync("standalone/worker.js","utf8"),c=fs.readFileSync("standalone/client.js","utf8");
const part=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
test("automatic inventory derives only text and recognition routes, omits secrets and retired routes",async()=>{
 const fn=new Function("FREE_MODELS","SHARED_FREE_PREFIX","listModels","automaticFreeSources","verifiedAutoVisionIds","freeVisionModelIds","imageStages","AUTO_IMAGE_SPACES",part(w,"async function freeRouteCatalog(","const SITE_AUTO_TEXT")+";return freeRouteCatalog")(
 [{id:"free:auto"}],"free:or/",()=>{},async()=>[{id:"groq",model:"qwen/qwen3.8-27b",key:"secret-groq"},{id:"openrouter",model:"openrouter/free",key:"secret-router"}],()=>["org/vision:free"],()=>[],ref=>ref.v===11?["zimage","krea","rio","glm","vexa"]:["qwen-edit","qwen-edit-lightning"],{"qwen-edit":{model:"Qwen Image Edit"},"qwen-edit-lightning":{model:"Qwen Image Edit"}});
 const rows=await fn({}, {models:[{id:"org/vision:free",name:"Vision"}]});
 assert.equal(rows.length,4);
 assert.equal(rows.find(m=>m.sharedModel==="qwen/qwen3.8-27b").inputImages,true);
 assert.equal(rows.find(m=>m.sharedModel==="org/vision:free").visionOnly,true);
 assert.ok(rows.every(m=>m.type!=="image"));
 assert.match(c,/return out.filter\(item=>!isSiteImageBackend\(item.url\)\)/);
 assert.match(c,/m.id.startsWith\("free:image\/"\)/);
 assert.ok(rows.every(m=>!m.autoRoute||m.provider==="free"&&m.autoService));
 assert.doesNotMatch(JSON.stringify(rows),/secret-|flux-schnell|klein-4b/);
 assert.match(w,/freeModels:await freeRouteCatalog\(env,catalog\)/);
});
test("auto provider selection filters display only and all automatic routes remain non-selectable",()=>{
 const fn=new Function(part(c,"function autoServiceLabel(","function modelListStatus(")+";return autoServiceLabel")();
 assert.equal(fn({autoService:"groq"}),"Groq");assert.equal(fn({shared:true}),"OpenRouter");
 assert.match(c,/sourceSelect\.hidden=scope==="free"/);
 assert.match(c,/m\.autoService\|\|\(m\.shared\?"openrouter":""\)\)!==S\.source\.slice\(13\)/);
 assert.match(c,/autoPool=scope==="auto"&&item\.id!=="free:auto"/);
 assert.match(c,/if\(row\.autoRoute\|\|/);
});

test("personal mode includes independently authorized free models without borrowing platform keys",()=>{
 const fn=new Function("modelRoute","dedicatedFreeChoice",part(c,"function modelCatalogScope(","function catalogModeRestriction(")+";return modelCatalogScope")(m=>m.provider,p=>p.startsWith("site-"));
 assert.equal(fn({provider:"groq",id:"openai/gpt-oss-120b"}),"personal");
 assert.equal(fn({provider:"openrouter",id:"org/model:free"}),"personal");
 assert.equal(fn({provider:"site-gemini",id:"gemini-3.5-flash-lite"}),"free");
 const check=new Function("workError","SITE_GEMINI_MODEL","siteZaiModel",part(w,"function checkChatResourceMode(","function validDirectiveMode(")+";return checkChatResourceMode")((m,status)=>Object.assign(Error(m),{status}),"gemini-3.5-flash-lite",()=>true);
 assert.equal(check({chatMode:"personal",model:"org/model:free"},"openrouter"),"personal");
 assert.throws(()=>check({chatMode:"personal",model:"free:auto"},"free"),{code:"MODEL_RESOURCE_ISOLATION"});
 assert.throws(()=>check({chatMode:"personal",model:"gemini-3.5-flash-lite"},"site-gemini"),{code:"MODEL_RESOURCE_ISOLATION"});
 assert.match(w,/resourceMode==="personal"&&\(!connected.consent\|\|!connected.verified\)/);
 assert.match(w,/resourceMode==="personal"&&provider==="openrouter"&&isPersonalFreeChoice\(provider,model\),\{scope/);
 assert.match(c,/selectedChatMode=dedicatedFreeChoice\(via,row.id\)\?"free":"personal"/);
});
