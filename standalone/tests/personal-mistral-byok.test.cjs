const assert=require("node:assert/strict"),{test}=require("node:test"),fs=require("node:fs");
const w=fs.readFileSync(require.resolve("../worker.js"),"utf8");
const c=fs.readFileSync(require.resolve("../client.js"),"utf8");
const html=fs.readFileSync(require.resolve("../index.html"),"utf8");
const catalog=w.slice(w.indexOf("function mistralChatCatalog"),w.indexOf("async function exchangeOpenRouter"));
const id="mistral-small-2511";
const row={id,name:"Small",capabilities:{completion_chat:true,reasoning:true,vision:true},max_context_length:32768};
function fixture(status,payload){
 const calls=[];
 const HOSTS={mistral:{host:"api.mistral.ai",path:"/v1/chat/completions",models:"/v1/models"}};
 const inspect=new Function("HOSTS","validModelIdentifier","fetchProviderCatalog","externalModelFailure",catalog+";return providerModels;")(
  HOSTS,id=>typeof id==="string"&&/^[A-Za-z0-9_./:-]+$/.test(id),async(...args)=>{calls.push(args);return new Response(JSON.stringify(payload),{status})},async r=>Object.assign(Error("upstream"),{status:r.status}));
 return {calls,bind:model=>inspect({provider:"mistral",apiKey:"fixture-key-only-567",model}),HOSTS};
}
test("personal Mistral binds through listed chat rows without issuing generation, not a free plan",async()=>{
 const f=fixture(200,{data:[row,{...row,id:"gone",archived:true},{...row,id:"embed",capabilities:{embedding:true}},{...row,id:"internal",internal:true}]});
 const bind=await f.bind();
 assert.deepEqual(bind,{ok:true,verified:true,models:[{id,name:"Small",type:"text",free:false,reasoning:true,contextLength:32768}]});
 assert.deepEqual(f.calls,[["mistral",f.HOSTS.mistral,{Authorization:"Bearer fixture-key-only-567"}]]);
 assert.match(c,/https:\/\/console\.mistral\.ai\/api-keys/);
 assert.match(html,/<option value="mistral">Mistral AI<\/option>/);
 assert.doesNotMatch(w.slice(w.indexOf("function freeSources("),w.indexOf("async function automaticFreeSources(")),/mistral/);
});
test("Mistral authorization failure cannot become a manually verified model",async()=>{
 await assert.rejects(fixture(404,{}).bind("fake-id"),{status:404});
 await assert.rejects(fixture(200,{data:[]}).bind("fake-id"),{status:502});
});
