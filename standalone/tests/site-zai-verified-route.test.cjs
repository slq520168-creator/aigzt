const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),{createHash}=require("node:crypto");
const w=fs.readFileSync("standalone/worker.js","utf8"),c=fs.readFileSync("standalone/client.js","utf8");
const cut=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+a.length));
test("only verified exact Z.ai zero-price model and matching server key become selectable",async()=>{
 const rows=new Map(),sha=async x=>createHash("sha256").update(x).digest("hex");
 const f=new Function("sha","dbGet","adminRoutingAllowed","workError",cut(w,"const SITE_ZAI_MODELS=","const HOSTS=")+cut(w,"function checkChatResourceMode(","function validDirectiveMode(")+";return {siteZaiVerificationKey,verifiedSiteZaiModels,requireSiteZai,checkChatResourceMode}")(sha,async(db,sql,key)=>rows.get(key),async()=>true,(m,status)=>Object.assign(Error(m),{status}));
 const env={AIGZT_ZAI_FREE_API_KEY:"test-ZAI-free-key-12345"},model="glm-4.7-flash";
 assert.deepEqual(await f.verifiedSiteZaiModels(env),[]);
 await assert.rejects(f.requireSiteZai(env,{model}),{code:"MODEL_UNAVAILABLE"});
 rows.set(await f.siteZaiVerificationKey(env.AIGZT_ZAI_FREE_API_KEY,model),{last_status:200});
 assert.deepEqual((await f.verifiedSiteZaiModels(env)).map(m=>m.id),[model]);
 assert.equal(await f.requireSiteZai(env,{model}),env.AIGZT_ZAI_FREE_API_KEY);
 assert.equal(f.checkChatResourceMode({chatMode:"free",model},"site-zai"),"free");
 for(const b of [{chatMode:"auto",model},{chatMode:"personal",model},{chatMode:"free",model:"glm-4.7-flashx"},{chatMode:"free",model,allowPaid:true},{chatMode:"free",model,apiKey:"x"}])assert.throws(()=>f.checkChatResourceMode(b,"site-zai"),{code:"MODEL_RESOURCE_ISOLATION"});
 assert.deepEqual(await f.verifiedSiteZaiModels({...env,AIGZT_ZAI_FREE_API_KEY:"different-credential"}),[]);
});
test("provider rejection matches actual upstream status, never guesses visitor country",()=>{
 const f=new Function(cut(w,"function classifyModelFailure(","async function externalModelFailure(")+"return classifyModelFailure")();
 assert.match(f(400,{error:{status:"FAILED_PRECONDITION",message:"User location is not supported for the API use."}},"site-gemini").message,/HTTP 400.*FAILED_PRECONDITION.*User location is not supported/);
 assert.doesNotMatch(f(400,{error:{status:"FAILED_PRECONDITION",message:"other problem"}},"site-gemini").message,/location/);
 assert.match(c,/geminiUnavailable\?humanError\(e\)/);
});
test("site Z.ai requires verification before automatic use and stays isolated from personal credentials",()=>{
 assert.match(w,/result=await callExternal\("site-zai",model,zaiCredential/);
 assert.match(w,/await verifiedSiteZaiModels\(env\)/);
 assert.match(w,/entry.inputImages\?\/红\|\\bred\\b/);
 assert.match(w,/b\?\.action==="verify-site-zai"/);
 assert.match(c,/S.siteZaiModels=validCatalogRows\(d.siteZaiModels\)/);
 assert.match(c,/if\(dedicatedFreeChoice\(S.provider,S.model\)\)\{pinDedicatedFreeModel\(pref\)/);assert.match(w,/for\(const item of await verifiedSiteZaiModels\(env\)\)/);
});
