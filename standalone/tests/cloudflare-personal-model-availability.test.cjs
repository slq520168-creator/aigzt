const test=require("node:test"),assert=require("node:assert/strict");
const client=require("node:fs").readFileSync(require("node:path").join(__dirname,"../client.js"),"utf8");
const snippet=(start,end)=>client.slice(client.indexOf(start),client.indexOf(end,client.indexOf(start)));
const provider="custom-fixture",model="@cf/openai/gpt-oss-120b";
const saved={custom:true,verified:true,baseUrl:"https://api.cloudflare.com/client/v4/accounts/fixture/ai/v1",updatedAt:1};
const scope=()=>({user:{id:"owner"},savedProviders:{[provider]:{...saved}},connected:{}});
const kind=row=>row?.verified&&row.baseUrl.startsWith("https://api.cloudflare.com/")?"cloudflare":"";

test("Cloudflare directory access failure does not disable the separately saved model connection",async()=>{
 const S=scope(),original=S.savedProviders[provider];
 const refresh=new Function("S","api","fixedPersonalCatalogKind","customProviderId","VIDEO_ONLY_PROVIDERS","humanError","$","renderModels",
 snippet("const providerCatalogRefresh=new Map()","const PUBLIC_MODEL_CACHE=")+";return refreshConnectedModelCatalog")(
 S,async()=>{throw Object.assign(Error("catalog permission"),{code:"AUTH"})},kind,()=>true,new Set(),e=>e.message,()=>({open:false}),()=>{});
 assert.deepEqual(await refresh(provider,true),{error:"catalog permission"});
 assert.equal(S.savedProviders[provider],original);
 assert.equal(S.savedProviders[provider].verified,true);
});

test("a temporary Cloudflare model/task rejection does not disable selection; confirmed retirement still does",()=>{
 const S=scope(),key=(p,m)=>p+"\\0"+m,keyed=new Map();
 const current=new Function("S","fixedPersonalCatalogKind","chatModelKey","unavailableChatModels",
 snippet("function unavailableChatModel(","let catalogRefreshAt=")+";return unavailableChatModel")(S,kind,key,keyed);
 keyed.set(key(provider,model),{code:"MODEL_UNAVAILABLE",at:Date.now()});
 assert.equal(current(provider,model),null);
 keyed.set(key(provider,model),{code:"MODEL_RETIRED",at:Date.now()});
 assert.equal(current(provider,model).code,"MODEL_RETIRED");
 keyed.set(key("other",model),{code:"MODEL_UNAVAILABLE",at:Date.now()});
 assert.equal(current("other",model).code,"MODEL_UNAVAILABLE");
});
