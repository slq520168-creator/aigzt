const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../worker.js'),'utf8'),client=fs.readFileSync(require.resolve('../client.js'),'utf8');
const segment=source.slice(source.indexOf('const AETHER_PROBE_UNTIL'),source.indexOf('async function ownerEvaluationStatus'));
const models=['glm-5.3-flash','mimo-2.6-flash','deepseek-v4.1-flash'];
const siteAetherModel=id=>models.includes(id)?{id}:null;
const aetherVerifiedRows=new Function('siteAetherModel',source.slice(source.indexOf('function aetherVerifiedRows'),source.indexOf('async function siteAetherProofRows'))+';return aetherVerifiedRows')(siteAetherModel);
const prior={model:models[0],verified:true,freeTier:true,transport:'plain',chatStatus:200,secondStatus:200,revision:2};
function setup({statuses=[200,200,200,200],answers=['说明星河','星河','说明星河','星河'],tiers={},already={revision:3,lastVerified:[prior]}}={}){
 const posts=[],records=[],leases=[],config={id:'aether',candidates:models.slice(0,2),base:'https://api.aethercomputee.com/v1',revision:4};
 class FixedDate extends Date{static now(){return Date.parse('2026-12-22T17:10:00Z')}}
 const names={Date:FixedDate,aetherRawKey:()=> 'test-key',AETHER_EVALUATION:config,evaluationScope:async()=> 'owner-test',evaluationRecord:async()=>already,aetherVerifiedRows,claimUsageMaintenance:async(_e,scope)=>{leases.push(scope);return true},evaluationGet:async()=>({status:200,data:{data:models.map(id=>({id,tier:tiers[id]||'Free / Unmetered Allowance'}))}}),callExternal:async(_provider,model,_key,messages,_consent,_timeout,max,onDelta,_images,_imageOnly,_parts,_deadline,_zero,policy)=>{posts.push({model,messages,max,onDelta,fast:policy.aetherFastText});const i=posts.length-1;policy.recordTransport(statuses[i]);if(statuses[i]!==200)throw Object.assign(Error('upstream'),{code:'UPSTREAM_ERROR',upstreamStatus:statuses[i]});return {content:answers[i],incomplete:false,usage:null}},saveQuotaSnapshot:async(_e,_s,_p,_m,r)=>records.push(r),aetherProof:new Map()};
 const run=new Function(...Object.keys(names),segment+';return verifyAetherOnce')(...Object.values(names));
 return{run,posts,records,leases};
}
test('two independent model checks, one lease, production native ordinary text settings',async()=>{
 const x=setup();await x.run({});await x.run({});
 assert.deepEqual(x.leases,['verify-aether:v4:owner-test']);assert.deepEqual(x.posts.map(p=>p.model),[models[0],models[0],models[1],models[1]]);
 assert.ok(x.posts.every(p=>p.max===null&&p.onDelta===null&&p.fast===true));
 assert.equal(x.posts[1].messages.length,3);assert.deepEqual(x.records[0].lastVerified.map(m=>m.model),models.slice(0,2));
});
test('one failed known model remains available; a new model requires both actual successful turns',async()=>{
 const x=setup({statuses:[503,200,200],answers:['','说明星河','星河']});await x.run({});
 assert.equal(x.records[0].results[0].verified,false);assert.equal(x.records[0].results[1].verified,true);assert.deepEqual(x.records[0].lastVerified.map(m=>m.model),models.slice(0,2));assert.equal(x.records[0].lastVerified[0].revision,2);
 const y=setup({statuses:[503,200,503],answers:['','说明星河','']});await y.run({});assert.deepEqual(y.records[0].lastVerified,[prior]);
});
test('account quota stops batch and preserves historical evidence; paid model never called',async()=>{
 const x=setup({statuses:[429]});await x.run({});assert.equal(x.posts.length,1);assert.deepEqual(x.records[0].lastVerified,[prior]);
 const y=setup({tiers:{[models[0]]:'Paid'},statuses:[200,200]});await y.run({});assert.ok(y.posts.every(p=>p.model===models[1]));
});
test('proof refuses untested or unsafe route and stays scoped to exact model',()=>{
 assert.deepEqual(aetherVerifiedRows({lastVerified:[prior,{...prior,model:'paid-unlisted'},{...prior,model:models[1],verified:false}]}),[prior]);
 assert.ok(source.includes('siteAetherKey(env,body.model)'));assert.ok(source.includes('siteAetherModels:await verifiedSiteAetherModels(env)'));
 const check=new Function('siteAetherModel','workError',source.slice(source.indexOf('function checkChatResourceMode'),source.indexOf('function validDirectiveMode'))+';return checkChatResourceMode')(siteAetherModel,m=>Error(m));
 const body={chatMode:'free',model:models[0],aetherFreeConsent:'aether-free-text-v1'};assert.equal(check(body,'site-aether'),'free');
 for(const change of [{chatMode:'auto'},{chatMode:'personal'},{apiKey:'x'},{allowPaid:true},{aetherFreeConsent:undefined},{attachments:['x']},{projectId:'x'},{model:'paid-unlisted'}])assert.throws(()=>check({...body,...change},'site-aether'));
});
test('Aether uses successful nonstream setting, does not cap ordinary output, and enables explicit retry',()=>{
 const route=source.slice(source.indexOf('}else if(siteAether){'),source.indexOf('}else if(siteAion){',source.indexOf('}else if(siteAether){')));
 assert.ok(route.includes('history,true,15000,null,null,false,false'));assert.ok(route.includes('aetherFastText'));
 assert.ok(source.includes('if(provider==="site-aether"&&policy?.aetherFastText===true)body.reasoning_effort="none"'));
 assert.ok(source.includes('(siteGemini||siteZai||siteAion||siteOvh||siteAether)&&!emitted&&["UPSTREAM_NETWORK","UPSTREAM_EMPTY","UPSTREAM_ERROR"]'));
 assert.ok(client.includes('exhausted&&requestProvider!=="site-aether"'));
 assert.ok(client.includes('payload.provider==="site-aether"&&error?.code==="UPSTREAM_NETWORK"&&!chatRetryState(error)'));
});

test('Existing SSE parser emits visible text only and preserves terminal usage',async()=>{
 const begin=source.indexOf('async function readChatCompletionStream'),end=source.indexOf('async function callExternal',begin);
 const parse=new Function('CHAT_REPLY_CHARS','verifiedTokenUsage','measuredUsageBilling','confirmedWebSearch','replyWasLimited',source.slice(begin,end)+';return readChatCompletionStream')(100000,e=>e.usage||null,()=>null,()=>false,r=>r==="length");
 const data=[{choices:[{delta:{reasoning_content:"hidden"}}]},{choices:[{delta:{content:"星"}}]},{choices:[{delta:{content:"河"},finish_reason:"stop"}],usage:{total:7}}].map(x=>'data: '+JSON.stringify(x)+'\n\n').join('')+'data: [DONE]\n\n';
 const visible=[];const result=await parse(new Response(data,{headers:{"content-type":"text/event-stream"}}),"glm-5.3-flash",p=>visible.push(p),"site-aether");
 assert.deepEqual(visible,["星","河"]);assert.equal(result.content,"星河");assert.equal(result.incomplete,false);assert.equal(result.usage.total,7);
});
