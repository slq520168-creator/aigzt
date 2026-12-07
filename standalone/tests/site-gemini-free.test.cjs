const assert=require("node:assert/strict");
const {test}=require("node:test");
const {createHash}=require("node:crypto");
const fs=require("node:fs");
const p=require("node:path");
const source=fs.readFileSync(p.join(__dirname,"../worker.js"),"utf8");
const block=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
const sha=async key=>createHash("sha256").update(key).digest("hex");
const {checkChatResourceMode,requireSiteGemini}=new Function("sha","workError",block("const SITE_GEMINI_MODEL=","const HOSTS=")+block("function checkChatResourceMode","async function loadUserProvider")+";return {checkChatResourceMode,requireSiteGemini}")(sha,(m,status)=>Object.assign(Error(m),{status}));
const provider="site-gemini",key="AQ.test-key-AZ_0123456789",body={chatMode:"free",model:"gemini-3.5-flash-lite",geminiFreeConsent:"18plus-text-v1"},kh={cf:{country:"KH"}};
test("free route pins the trimmed Cloudflare key and requires current attestation",async()=>{
 const env={GEMINI_API_KEY:"  "+key+"\r\n",AIGZT_GEMINI_FREE_KEY_SHA256:await sha(key),AIGZT_GEMINI_FREE_VERIFIED_UNTIL:"3999-01-01"};
 assert.equal(await requireSiteGemini(kh,env,body),key);
 for(const e of [{GEMINI_API_KEY:key+"x"},{AIGZT_GEMINI_FREE_KEY_SHA256:null},{AIGZT_GEMINI_FREE_VERIFIED_UNTIL:"2020-01-01"}])await assert.rejects(requireSiteGemini(kh,{...env,...e},body),{code:"MODEL_UNAVAILABLE"});
});
test("direct requests cannot bypass mode, region, consent or attachment limits",async()=>{
 assert.equal(checkChatResourceMode(body,provider),"free");
 for(const b of [{chatMode:"auto"},{chatMode:"personal"},{chatMode:"work"},{apiKey:key},{allowPaid:true},{agent:"manus"},{deepWork:{}},{model:"gemini-pro"}])assert.throws(()=>checkChatResourceMode({...body,...b},provider),{code:"MODEL_RESOURCE_ISOLATION"});
 for(const req of [{},{cf:{country:"GB"}},{headers:new Headers({"cf-ipcountry":"KH"})}])await assert.rejects(requireSiteGemini(req,{},body),{code:"CONSENT_REQUIRED"});
 await assert.rejects(requireSiteGemini(kh,{}, {...body,geminiFreeConsent:false}),{code:"CONSENT_REQUIRED"});
 for(const b of [{attachments:["test"]},{outputImages:true},{projectId:"test"},{continueFrom:"test"}])await assert.rejects(requireSiteGemini(kh,{}, {...body,...b}),{code:"ATTACHMENT_UNSUPPORTED"});
 assert.match(block("}else if(siteGemini){","}else if(customConnection){"),/\[\{role:"user",body:typed\}\]/);
});
