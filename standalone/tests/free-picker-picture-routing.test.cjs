const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const c=fs.readFileSync("standalone/client.js","utf8");
const cut=(a,b)=>c.slice(c.indexOf(a),c.indexOf(b,c.indexOf(a)));
const aion={provider:"site-aion",id:"aion-labs/aion-2.0",type:"text",siteProvided:true,free:true,inputImages:false};
const vision={provider:"site-zai",id:"glm-4.6v-flash",type:"text",siteProvided:true,free:true,inputImages:true};
test("free picker opens on the complete list instead of hiding other services",()=>{
 assert.match(c,/selectSource\(scope==="free"\?"all":S\.provider&&S\.model\?"current":"all"\)/);
 const status=Function("modelRoute","S","modelHealth","connected","quickModelRouteSelectable","dedicatedFreeChoice",cut("function modelListStatus(","function modelsWithUsageHistory")+";return modelListStatus")(m=>m.provider,{savedProviders:{}},()=>({}),()=>true,()=>true,()=>true);
 assert.equal(status(aion).linked,true);
 assert.equal(status(vision).linked,true);
});
test("image-only free turns select only a verified free vision model and preserve the default Aion preference",()=>{
 const S={provider:aion.provider,model:aion.id,siteZaiModels:[vision],siteModel:null};
 const pick=Function("S","dedicatedFreeChoice","modelAcceptsNativeImage","quickModelRouteSelectable","unavailableChatModel",cut("function dedicatedFreeVisionTurn(","function arrangeModelsByCapability")+";return dedicatedFreeVisionTurn")(S,(p,m)=>p===vision.provider&&m===vision.id,(p,m)=>p===vision.provider&&m===vision.id,()=>true,()=>null);
 const opts={chatMode:"free",provider:aion.provider,model:aion.id,attachments:[{type:"image/png"},{type:"image/jpeg"}]};
 assert.equal(pick(opts),vision);
 for(const v of [{chatMode:"personal"},{chatMode:"auto"},{attachments:[]},{attachments:[{type:"application/pdf"}]},{retry:true},{continuation:true},{video:true}])assert.equal(pick({...opts,...v}),null);
 assert.equal(S.provider,aion.provider);
 assert.equal(S.model,aion.id);
 S.siteZaiModels=[];
 assert.equal(pick(opts),null);
});
test("the dedicated free route never enters the personal key or paid path",()=>{
 assert.match(c,/const siteFreeTurn=requestChatMode==="free"&&dedicatedFreeChoice\(requestProvider,requestModel\)/);
 assert.match(c,/requestChatMode!=="auto"&&!siteFreeTurn/);
 assert.match(c,/allowPaid:!siteFreeTurn&&!videoTurn/);
});
