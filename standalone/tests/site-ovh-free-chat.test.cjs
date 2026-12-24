const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const src=fs.readFileSync("standalone/worker.js","utf8"),client=fs.readFileSync("standalone/client.js","utf8");
const cut=(a,b)=>src.split(a)[1].split(b)[0];
const model="Olala-v1.0-mini-7A1B",provider="site-ovh";
const valid={chatMode:"free",model,ovhFreeConsent:"ovh-free-text-v1"};
const scope={
 SITE_OVH:{id:model},workError:(msg,status)=>Object.assign(Error(msg),{status}),requireModelId(){},HOSTS:{},providerModelIsFree(){return false},
 verifiedTokenUsage:()=>null,measuredUsageBilling:()=>null,confirmedWebSearch:()=>false,replyMedia:text=>({content:text,images:[]}),replyWasLimited:()=>false,
 truncate:t=>t, CHAT_REPLY_CHARS:2000,AbortSignal,Response,externalModelFailure:async r=>Object.assign(Error("upstream limit"),{status:r.status}),
};
vm.createContext(scope);
vm.runInContext("function checkChatResourceMode("+cut("function checkChatResourceMode(","\n}")+"\n}\nasync function callExternal("+cut("async function callExternal(","\n}\n// Storage uploads")+"\n}",scope);
test("only a consented Free-mode plain-text request can use Olala",()=>{
 assert.equal(scope.checkChatResourceMode(valid,provider),"free");
 for(const changes of [{chatMode:"auto"},{chatMode:"personal"},{chatMode:"work"},{deepWork:{}},{allowPaid:true},{freeFallback:true},{apiKey:"personal-value"},{model:"other-model"},{ovhFreeConsent:undefined}]){
  assert.throws(()=>scope.checkChatResourceMode({...valid,...changes},provider),{code:"MODEL_RESOURCE_ISOLATION"});
 }
 for(const changes of [{attachments:["some-id"]},{videoEvidence:{}},{outputImages:true},{imageOnly:true},{continueFrom:"previous"}]){
  assert.throws(()=>scope.checkChatResourceMode({...valid,...changes},provider),{code:"ATTACHMENT_UNSUPPORTED"});
 }
 assert.doesNotMatch(cut("async function dedicatedBackup(","\n}"),/site-ovh/);
 assert.doesNotMatch(cut("function freeSources(","\n}"),/site-ovh/);
});
test("only the pinned anonymous API is called, once; return visible text, not reasoning",async()=>{
 const wire=[];
 scope.fetch=async (url,opts)=>{wire.push([url,opts]);return Response.json({model,choices:[{message:{content:"你好",reasoning:"hidden"},finish_reason:"stop"}]})};
 const chat=(id,key)=>scope.callExternal(provider,id,key,[{role:"user",body:"你好"}],true,15000,1024,null);
 const result=await chat(model,null);
 assert.equal(result.content,"你好");assert.equal(result.actualModel,model);
 assert.equal(wire[0][0],"https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions");
 assert.equal(wire[0][1].headers.authorization,undefined);assert.equal(wire[0][1].redirect,"manual");assert.ok(!("max_tokens" in JSON.parse(wire[0][1].body)));
 assert.deepEqual(JSON.parse(wire[0][1].body).messages,[{role:"user",content:"你好"}]);
 await assert.rejects(chat("other-model",null));await assert.rejects(chat(model,"private-credential"));
 assert.equal(wire.length,1);
 let errors=0;scope.fetch=async ()=>{errors++;return new Response("",{status:429})};
 await assert.rejects(chat(model,null),{status:429});assert.equal(errors,1);
 assert.match(src,/callExternal\("site-ovh",model,null,\[\{role:"user",body:typed\}\]/);
 assert.match(client,/site-ovh"&&model==="Olala-v1\.0-mini-7A1B"/);
 assert.match(client,/ovhFreeConsent\?\{ovhFreeConsent\}/);
});
