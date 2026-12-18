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
test("free route pins the trimmed Cloudflare key and requires the dedicated free project and never uses the legacy key",async()=>{
 const env={AIGZT_GEMINI_DEDICATED_API_KEY:"  "+key+"\r\n",AIGZT_GEMINI_DEDICATED_KEY_SHA256:await sha(key),AIGZT_GEMINI_FREE_PROJECT:"gen-lang-client-0220039064",AIGZT_GEMINI_FREE_VERIFIED_UNTIL:"2020-01-01"};
 assert.equal(await requireSiteGemini(kh,env,body),key);
 assert.equal(await requireSiteGemini(kh,env,{...body,projectId:"project-container"}),key);
 for(const e of [{AIGZT_GEMINI_DEDICATED_API_KEY:key+"x"},{AIGZT_GEMINI_DEDICATED_KEY_SHA256:null},{AIGZT_GEMINI_FREE_PROJECT:"default"},{AIGZT_GEMINI_DEDICATED_API_KEY:null,GEMINI_API_KEY:key}])await assert.rejects(requireSiteGemini(kh,{...env,...e},body),{code:"MODEL_UNAVAILABLE"});
});
test("direct requests cannot bypass mode, region, consent or attachment limits",async()=>{
 assert.equal(checkChatResourceMode(body,provider),"free");
 for(const b of [{chatMode:"auto"},{chatMode:"personal"},{chatMode:"work"},{apiKey:key},{allowPaid:true},{agent:"manus"},{deepWork:{}},{model:"gemini-pro"}])assert.throws(()=>checkChatResourceMode({...body,...b},provider),{code:"MODEL_RESOURCE_ISOLATION"});
 for(const req of [{},{cf:{country:"GB"}},{headers:new Headers({"cf-ipcountry":"KH"})}])await assert.rejects(requireSiteGemini(req,{},body),{code:"CONSENT_REQUIRED"});
 await assert.rejects(requireSiteGemini(kh,{}, {...body,geminiFreeConsent:false}),{code:"CONSENT_REQUIRED"});
 for(const b of [{outputImages:true},{continueFrom:"test"}])await assert.rejects(requireSiteGemini(kh,{}, {...body,...b}),{code:"ATTACHMENT_UNSUPPORTED"});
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
 assert.match(call,/siteGeminiTurn\?\[\]:ovh.*:chatProviderHistory\(messages\)/);
 assert.match(call,/body=siteGeminiTurn\?siteGeminiWireBody\(messages,inputParts,maxTokens,policy\?\.recognitionImages>1\)/);
 assert.doesNotMatch(call,/Gemini 站点附件只接受本轮请求/);
});
test("Gemini consent uses a choice in the existing list, never a send-time confirmation dialog",()=>{
 const c=fs.readFileSync(p.join(__dirname,"../client.js"),"utf8");
 const send=c.slice(c.indexOf("let geminiFreeConsent;"),c.indexOf('geminiFreeConsent="18plus-media-v2";',c.indexOf('if(!geminiRouteAccepted()){openModels(false,"free");return}')));
 assert.match(send,/if\(!geminiRouteAccepted\(\)\)\{openModels\(false,"free"\);return\}/);
 assert.doesNotMatch(send,/confirm\(/);
 assert.doesNotMatch(send,/S\.activeProjectId/);
 assert.match(c,/geminiConsentPending&&!acceptGeminiRoute\(\)/);
});
test("free mode does not pin an unpublished model or take an automatic or personal model",()=>{
 const c=fs.readFileSync(p.join(__dirname,"../client.js"),"utf8"), S={siteGeminiModels:[],siteZaiModels:[]};
 const code=c.slice(c.indexOf("function dedicatedFreeChoice("),c.indexOf("function pinDedicatedFreeModel("));
 const pick=new Function("S","connected","quickModelRouteSelectable","unavailableChatModel",code+";return dedicatedFreeCandidate")(S,()=>true,()=>true,()=>false);
 const gemini={provider:"site-gemini",model:"gemini-3.5-flash-lite"};
 assert.equal(pick(gemini),null);
 S.siteZaiModels=[{provider:"groq",id:"other"},{provider:"site-zai",id:"glm-4.6v-flash",name:"Z.ai Vision",type:"text"}];
 assert.deepEqual(pick(gemini),{provider:"site-zai",model:"glm-4.6v-flash",title:"Z.ai Vision"});
 S.siteGeminiModels=[{provider:gemini.provider,id:gemini.model,name:"Gemini",type:"text"}];
 assert.equal(pick(gemini).provider,"site-gemini");
});
test("Gemini provider safety response remains a terminal policy result and preserves the output limit",async()=>{
 const code=block("async function callExternal(","// Storage uploads retain bounded protection");
 const wire=new Function(block("function geminiInlineParts(","async function planNativeChatAttachments(")+";return siteGeminiWireBody")();
 let request;
 const call=new Function("utf","GEMINI_INLINE_REQUEST_BYTES","requireModelId","HOSTS","siteGeminiModel","currentTimeContext","providerModelIsFree","siteGeminiWireBody","fetch","replyMedia","verifiedTokenUsage","measuredUsageBilling","confirmedWebSearch","truncate","CHAT_REPLY_CHARS",code+";return callExternal")(
  s=>new TextEncoder().encode(s),20000000,  ()=>{},{gemini:{host:"example.invalid"}},m=>m===body.model,()=>"fixture clock",()=>true,wire,async(_url,init)=>{request=JSON.parse(init.body);return Response.json({promptFeedback:{blockReason:"SAFETY"}})},()=>({content:"",images:[]}),()=>null,()=>null,()=>false,x=>x,240000);
 const result=await call("gemini",body.model,key,[{role:"user",body:"fixture"}],true,15000,150,null,false,false,[],1000,false,{siteGeminiMedia:true});
 assert.match(result.content,/内容安全规则/);
 assert.equal(result.incomplete,false);
 assert.equal(request.generationConfig.maxOutputTokens,150);
});


test("only live-verified models are selectable and all share one dedicated project",()=>{
 const catalog=new Function(block("const SITE_GEMINI_MODEL","const SITE_GEMINI_FREE_REGIONS")+";return SITE_GEMINI_CATALOG")();
 assert.deepEqual(catalog.map(x=>x.id),["gemini-3.5-flash-lite","gemini-3.1-flash-lite","gemini-helium","gemini-3-flash-preview"]);
 assert.equal(new Set(catalog.map(x=>x.quotaPool)).size,1);
 for(const row of catalog){assert.equal(row.inputImages,true);assert.equal(checkChatResourceMode({...body,model:row.id},"site-gemini"),"free")}
 assert.throws(()=>checkChatResourceMode({...body,model:"gemini-3.8-flash"},"site-gemini"),{code:"MODEL_RESOURCE_ISOLATION"});
});
test("automatic Gemini sends only the opted-in current turn and never retries after a visible reply",()=>{
 const admission=block("const autoGemini=","const typed=");
 assert.match(admission,/resourceMode==="auto".*geminiFreeConsent==="18plus-media-v2".*siteGeminiFreeRegion/);
 assert.match(admission,/!body.allowPaid/);
 const lane=block("if(autoGemini&&!activeProjectId){","}else if(siteGemini){");
 assert.match(lane,/SITE_GEMINI_CATALOG/);
 assert.match(lane,/callExternal\("gemini",candidate.id,autoGemini,\[\{role:"user",body:thisTurn\}\]/);
 assert.match(lane,/if\(emitted\|\|!recoverableFreeRoute/);
 assert.match(lane,/One Google request per automatic turn[^\n]*\n\s*break;/);
 assert.match(lane,/if\(!result\)\{[\s\S]*freeText\(env,selectedMessages/);
});
