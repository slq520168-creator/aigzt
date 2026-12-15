const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const s=fs.readFileSync(require("node:path").join(__dirname,"../worker.js"),"utf8");
const cut=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+a.length));
const qwen="aisingapore/Qwen-SEA-LION-v4.5-27B-IT",gemma="aisingapore/Gemma-SEA-LION-v4-27B-IT",v5="aisingapore/Qwen-SEA-LION-v5-27B";
const row={base_url:"https://api.sea-lion.ai/v1",protocol:"openai",model_id:qwen};
function harness(entries,dataStatus=200){
 const hits=[];
 const call=new Function("sha","cacheCloudflareImage","customModelEndpoint","customModelError","personalModelFetch","externalModelFailure","fixedProviderDraftKind","validModelIdentifier",
 cut("const seaLionCatalogCache=","function fixedConnectionModel(")+cut("async function customUpstream(","// Workers AI chat templates")+";return {seaLionPersonalCatalog,customUpstream}")(
 async key=>key,(map,k,v)=>map.set(k,v),endpoint=>endpoint,(message,status,code)=>Object.assign(Error(message),{status,code}),
 async (url,init)=>{hits.push([url,init]);return url.endsWith("/models")?Response.json({data:entries.map(id=>({id}))},{status:dataStatus}):Response.json({choices:[{message:{content:"回复"}}]})},
 async res=>Object.assign(Error("upstream"),{status:res.status}),()=>null,id=>typeof id==="string"&&/^[A-Za-z0-9_./-]+$/.test(id));
 return {...call,hits};
}
test("the actual bound account catalog admits Gemma and new SEA-LION chat IDs but excludes non-chat IDs",async()=>{
 const api=harness([v5,gemma,v5,"aisingapore/SEA-Guard-v2","aisingapore/SEA-LION-ModernBERT-Embedding-600M","aisingapore/Qwen-SEA-LION-v4.5-27B-IT-SpecDecoder"]);
 assert.deepEqual((await api.seaLionPersonalCatalog(row,"account-a")).map(m=>m.id),[v5,gemma]);
 await api.customUpstream({...row,model_id:gemma},"account-a",{model:gemma,messages:[{role:"user",content:"你好"}]});
 assert.deepEqual(api.hits.map(([url])=>url.split("/v1/")[1]),["models","chat/completions"]);
});
test("missing legacy Qwen must not be sent to the generation API",async()=>{
 const api=harness([v5]);
 await assert.rejects(()=>api.customUpstream(row,"account-a",{model:qwen}),{code:"MODEL_UNAVAILABLE"});
 assert.deepEqual(api.hits.map(([url])=>url.split("/v1/")[1]),["models"]);
});
test("failed catalog lookup does not guess model availability or send a chat request",async()=>{
 const api=harness([],503);
 await assert.rejects(()=>api.customUpstream(row,"account-a",{model:qwen}),{code:"SEA_LION_CATALOG_UNVERIFIED"});
 assert.equal(api.hits.length,1);
});
