const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const client=fs.readFileSync("standalone/client.js","utf8");
const code=client.slice(client.indexOf("function dedicatedFreeChoice"),client.indexOf("function pinDedicatedFreeModel"));
const aion={provider:"site-aion",id:"aion-labs/aion-2.0",name:"Aion 2.0",type:"text"};
const glm={provider:"site-zai",id:"glm-4.6v-flash",name:"GLM-4.6V-Flash",type:"text",inputImages:true};
const gemini={provider:"site-gemini",id:"gemini-3.5-flash-lite",type:"text"};
function picker(S,{connected=()=>true,allowed=()=>true,blocked=()=>null}={}){
 return Function("S","connected","quickModelRouteSelectable","unavailableChatModel",code+";return {dedicatedFreeAvailableModels,dedicatedFreeCandidate}")(S,connected,allowed,blocked);
}
test("Free choices come from the active dedicated catalog, not history or shared pools",()=>{
 const p=picker({siteModel:null,siteAionModels:[aion],siteZaiModels:[glm],siteOvhModels:[],freeModels:[gemini]});
 assert.deepEqual(p.dedicatedFreeAvailableModels(),[aion,glm]);
 assert.equal(p.dedicatedFreeCandidate({provider:gemini.provider,model:gemini.id}).model,aion.id);
 assert.equal(p.dedicatedFreeCandidate({provider:glm.provider,model:glm.id}).model,glm.id);
});
test("unlinked, retired, unlisted or unauthorized models cannot be restored or shown",()=>{
 const p=picker({siteModel:gemini,siteAionModels:[{...aion,unlisted:true}],siteZaiModels:[glm]},
  {allowed:p=>p!=="site-gemini",blocked:p=>p==="site-zai"?{code:"MODEL_RETIRED"}:null});
 assert.deepEqual(p.dedicatedFreeAvailableModels(),[]);
 assert.equal(p.dedicatedFreeCandidate({provider:glm.provider,model:glm.id}),null);
 assert.deepEqual(picker({siteAionModels:[aion]},{connected:()=>false}).dedicatedFreeAvailableModels(),[]);
});
test("quick picker keeps its filters but no longer invents the Free history rows or family categories",()=>{
 assert.match(client,/for\(const m of scope==="free"\?catalog:modelsWithUsageHistory\(scope,catalog\)\)/);
 assert.match(client,/QUICK_MODEL_FAMILIES\.filter\(\(\[id\]\)=>scope==="auto"\|\|ranked\.some/);
 assert.match(client,/\["current","当前模型"\],\["favorites","收藏模型"\],\["recent","使用历史"\],\["connected","已连接模型"\],\["all","全部模型"\]/);
});
