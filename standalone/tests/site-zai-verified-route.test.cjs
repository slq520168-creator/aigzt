const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),{createHash}=require("node:crypto");
const w=fs.readFileSync("standalone/worker.js","utf8"),c=fs.readFileSync("standalone/client.js","utf8");
const cut=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+a.length));
test("only verified exact Z.ai zero-price model and matching server key become selectable",async()=>{
 const rows=new Map(),sha=async x=>createHash("sha256").update(x).digest("hex");
 const f=new Function("sha","dbGet","adminRoutingAllowed","workError",cut(w,"const SITE_ZAI_MODELS=","const HOSTS=")+cut(w,"function checkChatResourceMode(","function validDirectiveMode(")+";return {siteZaiVerificationKey,verifiedSiteZaiModels,requireSiteZai,checkChatResourceMode}")(sha,async(db,sql,key)=>rows.get(key),async()=>true,(m,status)=>Object.assign(Error(m),{status}));
 const env={AIGZT_ZAI_FREE_API_KEY:"test-ZAI-free-key-12345"},model="glm-4.6v-flash";
 assert.deepEqual(await f.verifiedSiteZaiModels(env),[]);
 await assert.rejects(f.requireSiteZai(env,{model}),{code:"MODEL_UNAVAILABLE"});
 rows.set(await f.siteZaiVerificationKey(env.AIGZT_ZAI_FREE_API_KEY,model),{last_status:200});
 for(const retired of ["glm-4.5-flash","glm-4.7-flash"])rows.set(await f.siteZaiVerificationKey(env.AIGZT_ZAI_FREE_API_KEY,retired),{last_status:200});
 assert.deepEqual((await f.verifiedSiteZaiModels(env)).map(m=>m.id),[model]);
 assert.equal(await f.requireSiteZai(env,{model}),env.AIGZT_ZAI_FREE_API_KEY);
 assert.equal(f.checkChatResourceMode({chatMode:"free",model},"site-zai"),"free");
 for(const b of [{chatMode:"auto",model},{chatMode:"personal",model},{chatMode:"free",model:"glm-4.7-flash"},{chatMode:"free",model:"glm-4.5-flash"},{chatMode:"free",model,allowPaid:true},{chatMode:"free",model,apiKey:"x"}])assert.throws(()=>f.checkChatResourceMode(b,"site-zai"),{code:"MODEL_RESOURCE_ISOLATION"});
 assert.deepEqual(await f.verifiedSiteZaiModels({...env,AIGZT_ZAI_FREE_API_KEY:"different-credential"}),[]);
});
test("provider rejection matches actual upstream status, never guesses visitor country",()=>{
 const f=new Function(cut(w,"function classifyModelFailure(","async function externalModelFailure(")+"return classifyModelFailure")();
 assert.match(f(400,{error:{status:"FAILED_PRECONDITION",message:"User location is not supported for the API use."}},"site-gemini").message,/HTTP 400.*FAILED_PRECONDITION.*User location is not supported/);
 assert.doesNotMatch(f(400,{error:{status:"FAILED_PRECONDITION",message:"other problem"}},"site-gemini").message,/location/);
 assert.match(c,/geminiUnavailable\?humanError\(e\)/);
});
test("the sole site GLM vision model are exclusive to Free mode at dispatch and transport",()=>{
 const models=["glm-4.6v-flash"];
 const guard=Function("siteZaiModel","workError",cut(w,"function checkChatResourceMode(","function validDirectiveMode(")+";return checkChatResourceMode")(m=>models.includes(m),(m,status)=>Object.assign(Error(m),{status}));
 for(const model of models){
  assert.equal(guard({chatMode:"free",model},"site-zai"),"free");
  for(const chatMode of ["auto","personal","work"])assert.throws(()=>guard({chatMode,model},"site-zai"),{code:"MODEL_RESOURCE_ISOLATION"});
 }
 assert.doesNotMatch(cut(w,"async function autoFreeAttachmentReply(","function legacyQueryPrompt("),/siteZaiKey|site-zai/);
 assert.match(w,/provider==="site-zai"&&\(!siteZaiModel\(model\)\|\|policy\?\.siteZaiFree!==true\)/);
 assert.match(w,/requireIndependentModelKey[\s\S]{0,500}env\.AIGZT_ZAI_FREE_API_KEY/);
 assert.match(w,/b\?\.action==="verify-site-zai"/);
 assert.match(c,/S.siteZaiModels=validCatalogRows\(d.siteZaiModels\)/);
});
