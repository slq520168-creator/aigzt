const fs=require("node:fs"),test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm");
const src=fs.readFileSync(require.resolve("../worker.js"),"utf8"),ui=fs.readFileSync(require.resolve("../client.js"),"utf8");
function pick(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+1);assert.ok(i>=0&&j>i,a);return s.slice(i,j)}
test("stale local free-work settings cannot prompt or request replacement",()=>{
 assert.doesNotMatch(ui,/autoFreeHandoff|auto-free-work|公开只读任务限额时允许/);
 assert.doesNotMatch(ui,/额度不足时保存断点，不占用自动模式公共额度/);
 assert.doesNotMatch(src,/await prepareDeepHandoffRoute\(env,user/);
});
test("additional free targets pin exact endpoint, prohibit alternate paid routes, and require actual zero cost",()=>{
 const rt=vm.runInNewContext(pick(src,"const WORK_HANDOFF_MODEL","function handoffError")+pick(src,"function verifiedHandoffEndpoint","function deepHandoffEvidence")+pick(src,"function confirmedFreeWorkOutput","async function verifyAutomaticWorkCall")+";({WORK_FREE_ROUTES,verifiedHandoffEndpoint,deepHandoffPayload,confirmedFreeWorkOutput})");
 const x=rt.WORK_FREE_ROUTES.find(x=>x.model==="google/gemma-4-31b-it:free");assert.ok(x);
 const endpoint={tag:x.endpoint,provider_name:x.provider,pricing:{prompt:"0",completion:"0",request:"0"},supported_parameters:["tools","tool_choice"]};
 assert.ok(rt.verifiedHandoffEndpoint({data:{id:x.model,endpoints:[endpoint]}},x));
 assert.equal(rt.verifiedHandoffEndpoint({data:{id:x.model,endpoints:[{...endpoint,pricing:{...endpoint.pricing,image:"1"}}]}},x),false);
 const req=rt.deepHandoffPayload([],[],512,"auto",x);
 assert.equal(req.model,x.model);assert.equal(req.provider.only[0],x.endpoint);assert.equal(req.provider.allow_fallbacks,false);assert.equal(req.provider.max_price.request,0);
 assert.equal(rt.confirmedFreeWorkOutput({model:x.model,provider:x.provider,usage:{cost:0}},x),true);
 for(const bad of [{model:"unexpected",provider:x.provider,usage:{cost:0}},{model:x.model,provider:"other",usage:{cost:0}},{model:x.model,provider:x.provider,usage:{cost:1}},{model:x.model,provider:x.provider,usage:{}}])assert.equal(rt.confirmedFreeWorkOutput(bad,x),false);
});
