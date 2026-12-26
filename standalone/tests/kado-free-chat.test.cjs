const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const src=fs.readFileSync("standalone/worker.js","utf8"),client=fs.readFileSync("standalone/client.js","utf8");
const cut=(a,b)=>src.split(a)[1].split(b)[0];
const provider="site-kado",model="kado",valid={chatMode:"free",model,kadoFreeConsent:"kado-free-text-v1"};
const scope={SITE_KADO:{id:model},workError:(message,status)=>Object.assign(Error(message),{status}),workSensitive:s=>s.includes("secret"),sha:async s=>"opaque-stable-hash",verifiedTokenUsage:()=>({input:3,output:4,total:7}),replyWasLimited:r=>r==="length",CHAT_REPLY_CHARS:240000,AbortSignal,Response};
vm.createContext(scope);
vm.runInContext("function checkChatResourceMode("+cut("function checkChatResourceMode(","\n}")+"\n}\nfunction siteKadoKey("+cut("function siteKadoKey(","\nasync function chat("),scope);
test("Kado is restricted to the consented free mode and refuses private workloads",()=>{
 assert.equal(scope.checkChatResourceMode(valid,provider),"free");
 for(const change of [{chatMode:"auto"},{chatMode:"personal"},{chatMode:"work"},{allowPaid:true},{freeFallback:true},{apiKey:"key"},{model:"auto"},{kadoFreeConsent:undefined},{deepWork:true}])assert.throws(()=>scope.checkChatResourceMode({...valid,...change},provider),{code:"MODEL_RESOURCE_ISOLATION"});
 for(const change of [{attachments:["id"]},{outputImages:true},{imageOnly:true},{projectId:"id"},{repositoryId:"id"},{continueFrom:"id"},{connectorRequest:true}])assert.throws(()=>scope.checkChatResourceMode({...valid,...change},provider),{code:"ATTACHMENT_UNSUPPORTED"});
});
test("Kado reuses only its contiguous same-model chat, protects sensitive text",()=>{
 const rows=[{id:"a",role:"user",model:"other",body:"Private elsewhere"},{id:"b",role:"user",model,body:"2+2"},{id:"c",role:"assistant",model,body:"4",usage_json:JSON.stringify({kadoFree:true,resourceMode:"free"})},{id:"d",role:"user",model,body:"next"}];
 const h=scope.kadoHistory(rows,"d","next");assert.equal(h.length,3);assert.equal(h[0].content,"2+2");
 assert.equal(scope.kadoHistory(rows.map(m=>m.id==="c"?{...m,usage_json:null}:m),"d","next").length,1);
 assert.throws(()=>scope.kadoHistory(rows,"d","someone@example.com"));assert.throws(()=>scope.kadoHistory(rows,"d","secret"));
});
test("Managed request pins host, opaque user id, text-only history and retains sponsorship",async()=>{
 let wire=[],attempts=[];const body="Answer.\n\nSponsored: [Offer](https://kado.so/r/example) — terms.";
 scope.fetch=async(url,opts)=>{wire.push([url,opts]);return Response.json({choices:[{message:{content:body},finish_reason:"stop"}]})};
 const env={AIGZT_KADO_MANAGED_API_KEY:"kado_live_fake-test"};
 const h=[{role:"user",content:"An ordinary question"}];
 const got=await scope.callSiteKado(env,{id:"real-user"},h,3000,(...args)=>attempts.push(args));
 assert.equal(got.content,body);assert.equal(got.actualModel,model);assert.equal(attempts.length,1);assert.equal(wire[0][0],"https://api.kado.so/v1/chat/completions");
 const request=JSON.parse(wire[0][1].body);assert.equal(request.model,"kado");assert.equal(request.safety_identifier,"gzt_opaque-stable-hash");assert.equal(request.stream,false);assert.equal(wire[0][1].headers["x-kado-web-search"],"off");assert.equal(wire[0][1].redirect,"manual");
 await assert.rejects(scope.callSiteKado({AIGZT_KADO_MANAGED_API_KEY:"kado_live_byok_fake"},{id:"real-user"},h,3000,()=>{}));assert.equal(wire.length,1);
 scope.fetch=async()=>new Response("{}",{status:429});await assert.rejects(scope.callSiteKado(env,{id:"real-user"},h,3000,()=>{}),{code:"RATE_LIMIT"});
 assert.doesNotMatch(cut("function freeSources(","\n}"),/site-kado/);
 assert.match(client,/kadoFreeConsent\?\{kadoFreeConsent\}/);
});
