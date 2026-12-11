const assert=require("node:assert/strict");
const {test}=require("node:test");
const {createHash}=require("node:crypto");
const fs=require("node:fs");
const p=require("node:path");
const source=fs.readFileSync(p.join(__dirname,"../worker.js"),"utf8");
const block=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
const sha=async key=>createHash("sha256").update(key).digest("hex");
const {checkChatResourceMode,requireSiteGemini}=new Function("sha","workError",block("const SITE_GEMINI_MODEL=","const HOSTS=")+block("function checkChatResourceMode","async function loadUserProvider")+";return {checkChatResourceMode,requireSiteGemini}")(sha,(m,status)=>Object.assign(Error(m),{status}));
const provider="site-gemini",key="AQ.test-key-AZ_0123456789",body={chatMode:"free",model:"gemini-3.5-flash-lite",geminiFreeConsent:"18plus-media-v2"},kh={cf:{country:"KH"}};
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
 for(const b of [{outputImages:true},{projectId:"test"},{continueFrom:"test"}])await assert.rejects(requireSiteGemini(kh,{}, {...body,...b}),{code:"ATTACHMENT_UNSUPPORTED"});
 await assert.rejects(requireSiteGemini(kh,{}, {...body,attachments:["test"],geminiFreeConsent:"18plus-text-v1"}),{code:"CONSENT_REQUIRED"});
 await assert.rejects(requireSiteGemini(kh,{}, {...body,attachments:["test"]}),{code:"MODEL_UNAVAILABLE"});
 const lane=block("}else if(siteGemini){","}else if(siteZai){");
 assert.match(lane,/\[\{role:"user",body:thisTurn\}\]/);
 assert.doesNotMatch(lane,/selectedMessages|chatProviderHistory/);
});

test("Gemini keeps whole image order, and sends PDF inline without URLs or filenames",()=>{
 const convert=new Function(block("function geminiInlineParts","async function planNativeChatAttachments")+";return geminiInlineParts")();
 const parts=convert([{type:"image_url",image_url:{url:"data:image/png;base64,YQ=="}},{type:"image_url",image_url:{url:"data:image/webp;base64,Yg=="}},{type:"file",file:{filename:"sample.pdf",file_data:"data:application/pdf;base64,Yw=="}}]);
 assert.deepEqual(parts,[{inlineData:{mimeType:"image/png",data:"YQ=="}},{inlineData:{mimeType:"image/webp",data:"Yg=="}},{inlineData:{mimeType:"application/pdf",data:"Yw=="}}]);
 assert.throws(()=>convert([{type:"image_url",image_url:{url:"https://example.com/secret.png"}}]),{code:"ATTACHMENT_UNSUPPORTED"});
 assert.throws(()=>convert([{type:"file",file:{file_data:"data:image/png;base64,YQ=="}}]),{code:"ATTACHMENT_UNSUPPORTED"});
});

test("site Gemini wire uses exactly one user content even though common history prepends a clock context",()=>{
 const build=new Function(block("function geminiInlineParts","async function planNativeChatAttachments")+";return siteGeminiWireBody")();
 const pic={type:"image_url",image_url:{url:"data:image/png;base64,YQ=="}},pdf={type:"file",file:{file_data:"data:application/pdf;base64,Yg=="}};
 const input=[{role:"user",body:"Current turn, including the current CSV text only."}];
 const body=build(input,[pic,pdf],256);
 assert.equal(body.contents.length,1);
 assert.deepEqual(body.contents[0],{role:"user",parts:[{text:input[0].body},{inlineData:{mimeType:"image/png",data:"YQ=="}},{inlineData:{mimeType:"application/pdf",data:"Yg=="}}]});
 assert.throws(()=>build([{role:"system",body:"private"},...input],[pic],256),{code:"MODEL_UNAVAILABLE"});
 const call=block("async function callExternal","const FREE_ROUTER_SOURCE_IDS");
 assert.match(call,/siteGeminiTurn\?\[\]:chatProviderHistory\(messages,policy\?\.nativePersonal===true\)/);
 assert.match(call,/body=siteGeminiTurn\?siteGeminiWireBody\(messages,inputParts,maxTokens\)/);
 assert.doesNotMatch(call,/Gemini 站点附件只接受本轮请求/);
});
test("Gemini consent uses a choice in the existing list, never a send-time confirmation dialog",()=>{
 const c=fs.readFileSync(p.join(__dirname,"../client.js"),"utf8");
 const send=c.slice(c.indexOf("let geminiFreeConsent;"),c.indexOf("if(submittedMode===\"text\"&&requestChatMode!==\"auto\"&&imageAttachments",c.indexOf("let geminiFreeConsent;")));
 assert.match(send,/if\(!geminiRouteAccepted\(\)\)\{openModels\(false,"free"\);return\}/);
 assert.doesNotMatch(send,/confirm\(/);
 assert.match(c,/geminiConsentPending&&!acceptGeminiRoute\(\)/);
});
