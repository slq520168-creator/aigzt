const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const src=fs.readFileSync("standalone/worker.js","utf8"),client=fs.readFileSync("standalone/client.js","utf8");
const cut=(a,b)=>src.split(a)[1].split(b)[0];
const model="auto:free",provider="site-grex";
const valid={chatMode:"free",model,grexFreeConsent:"grex-free-text-v1"};
const scope={SITE_GREX:{id:model},workError:(msg,status)=>Object.assign(Error(msg),{status}),requireModelId(){},HOSTS:{},providerModelIsFree(){return false},chatProviderHistory:m=>m.map(x=>({role:x.role,content:x.body})),verifiedTokenUsage:()=>null,measuredUsageBilling:()=>null,confirmedWebSearch:()=>false,replyMedia:text=>({content:text,images:[]}),replyWasLimited:()=>false,truncate:t=>t,CHAT_REPLY_CHARS:2000,AbortSignal,Response,externalModelFailure:async r=>Object.assign(Error("upstream limit"),{status:r.status})};
vm.createContext(scope);
vm.runInContext("function checkChatResourceMode("+cut("function checkChatResourceMode(","\n}")+"\n}\nasync function callExternal("+cut("async function callExternal(","\n}\n// Storage uploads")+"\n}",scope);
test("Grex is an explicitly consented free text model, not an automatic or paid route",()=>{
 assert.equal(scope.checkChatResourceMode(valid,provider),"free");
 for(const changes of [{chatMode:"auto"},{chatMode:"personal"},{allowPaid:true},{freeFallback:true},{apiKey:"private-key"},{model:"paid"},{grexFreeConsent:undefined}])assert.throws(()=>scope.checkChatResourceMode({...valid,...changes},provider),{code:"MODEL_RESOURCE_ISOLATION"});
 for(const changes of [{attachments:["id"]},{outputImages:true},{imageOnly:true},{projectId:"id"},{continueFrom:"id"}])assert.throws(()=>scope.checkChatResourceMode({...valid,...changes},provider),{code:"ATTACHMENT_UNSUPPORTED"});
});
test("pinned keyless endpoint sends conversation and only the free model",async()=>{
 let wire=[];scope.fetch=async(url,opts)=>{wire.push([url,opts]);return Response.json({model,choices:[{message:{content:"330"},finish_reason:"stop"}]})};
 const messages=[{role:"user",body:"323加7"},{role:"assistant",body:"330"},{role:"user",body:"重复上个答案"}];
 const call=(m,k)=>scope.callExternal(provider,m,k,messages,true,15000,1024,null,false,false,[],30000,false,{siteGrexFree:true});
 assert.equal((await call(model,null)).content,"330");assert.equal(wire[0][0],"https://www.grexlabs.in/api/v1/chat/completions");assert.equal(wire[0][1].headers.authorization,undefined);assert.equal(wire[0][1].redirect,"manual");assert.ok(!("max_tokens" in JSON.parse(wire[0][1].body)));assert.equal(JSON.parse(wire[0][1].body).model,model);assert.equal(JSON.parse(wire[0][1].body).messages.length,3);
 await assert.rejects(call("paid",null));await assert.rejects(call(model,"private-credential"));assert.equal(wire.length,1);
 assert.doesNotMatch(cut("function freeSources(","\n}"),/site-grex/);
 assert.match(client,/grexFreeConsent\?\{grexFreeConsent\}/);
});
