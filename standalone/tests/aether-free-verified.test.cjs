const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../worker.js'),'utf8'),client=fs.readFileSync(require.resolve('../client.js'),'utf8');
const segment=source.slice(source.indexOf('const AETHER_PROBE_UNTIL'),source.indexOf('async function ownerEvaluationStatus'));
function setup({statuses=[200,200],tier='Free / Unmetered Allowance',answers=['星河','星河'],stream=true}={}){
 const posts=[],records=[],leases=[],config={id:'aether',preferred:'glm-5.3-flash',base:'https://api.aethercomputee.com/v1',revision:3};
 class FixedDate extends Date {static now(){return Date.parse('2026-12-22T16:45:00Z')}}
 const names={Date:FixedDate,aetherRawKey:()=> 'test-key',AETHER_EVALUATION:config,evaluationScope:async()=> 'owner-test',evaluationRecord:async()=>null,claimUsageMaintenance:async(_e,scope)=>{leases.push(scope);return true},evaluationGet:async()=>({status:200,data:{data:[{id:config.preferred,tier}]}}),callExternal:async(_provider,model,_key,messages,_consent,_timeout,_max,onDelta,_images,_imageOnly,_parts,_deadline,_zero,policy)=>{posts.push({model,messages});let i=posts.length-1;policy.recordTransport(statuses[i],stream?"text/event-stream":"application/json");if(statuses[i]!==200)throw Object.assign(Error("upstream"),{code:"UPSTREAM_ERROR",upstreamStatus:statuses[i]});onDelta(answers[i]);return {content:answers[i],incomplete:false,usage:null}},saveQuotaSnapshot:async(_env,_s,_p,_m,r)=>records.push(r),aetherProof:new Map()};
 const run=new Function(...Object.keys(names),segment+';return verifyAetherOnce')(...Object.values(names));
 return{run,posts,records,leases};
}
test('only documented free model; successful two turn verification, no repeat',async()=>{
 const x=setup();await x.run({});await x.run({});
 assert.deepEqual(x.leases,['verify-aether:v3:owner-test']);assert.equal(x.posts.length,2);assert.equal(x.posts[0].model,'glm-5.3-flash');assert.equal(x.posts[1].messages.length,3);
 assert.equal(x.records[0].verified,true);assert.equal(x.records[0].secondStatus,200);assert.equal(x.records[0].streamVerified,true);assert.equal(x.records[0].firstTextMs,0);
});
test('missing free tier, 429, or incorrect first/second answer never verifies',async()=>{
 for(const cfg of [{tier:'Paid'},{statuses:[429,200]},{answers:['错误','星河']},{answers:['星河','错误']},{stream:false}]){const x=setup(cfg);await x.run({});assert.equal(x.records[0].verified,false);assert.ok(x.posts.length<=2);}
});
test('server denies Aether crossing modes or lacking explicit consent',()=>{
 const f=new Function('SITE_AETHER','workError',source.slice(source.indexOf('function checkChatResourceMode'),source.indexOf('function validDirectiveMode'))+';return checkChatResourceMode')({id:'glm-5.3-flash'},(m)=>Error(m));
 const base={chatMode:'free',model:'glm-5.3-flash',aetherFreeConsent:'aether-free-text-v1'};
 assert.equal(f(base,'site-aether'),'free');
 for(const change of [{chatMode:'auto'},{chatMode:'personal'},{apiKey:'x'},{allowPaid:true},{aetherFreeConsent:undefined},{attachments:['x']},{projectId:'x'}])assert.throws(()=>f({...base,...change},'site-aether'));
 assert.match(source,/siteAetherModels:await siteAetherKey\(env\)/);assert.match(client,/aetherFreeConsent\?\{aetherFreeConsent\}/);
});

test('alternate model is selected consistently and proof must match the new model',()=>{assert.match(source,/const SITE_AETHER=Object\.freeze\(\{id:"glm-5\.3-flash"/);assert.match(source,/evidence\?\.revision===AETHER_EVALUATION\.revision/);assert.match(client,/provider==="site-aether"&&model==="glm-5\.3-flash"/);});
test('Aether uses native streaming and preserves no-output failures for explicit retry',()=>{
 const route=source.slice(source.indexOf('}else if(siteAether){'),source.indexOf('}else if(siteAion){',source.indexOf('}else if(siteAether){')));
 assert.ok(route.includes('history,true,15000,null,forward,false,false'));
 const streaming=source.match(/const streaming=!outputImages[^\n]+/)[0];
 assert.ok(streaming.includes('"site-aether"'));
 assert.ok(source.includes('(siteGemini||siteZai||siteAion||siteOvh||siteAether)&&!emitted&&["UPSTREAM_NETWORK","UPSTREAM_EMPTY","UPSTREAM_ERROR"]'));
});
test('operator probe uses actual streaming transport, measures first text, and does not accept JSON as native stream',()=>{
 assert.ok(segment.includes('await callExternal("site-aether"'));
 assert.ok(segment.includes('firstTextMs'));
 assert.ok(segment.includes('streamVerified'));
});

test('Aether real SSE parser emits visible text only and preserves terminal usage',async()=>{
 const begin=source.indexOf('async function readChatCompletionStream'),end=source.indexOf('async function callExternal',begin);
 const parse=new Function('CHAT_REPLY_CHARS','verifiedTokenUsage','measuredUsageBilling','confirmedWebSearch','replyWasLimited',source.slice(begin,end)+';return readChatCompletionStream')(100000,e=>e.usage||null,()=>null,()=>false,r=>r==="length");
 const data=[{choices:[{delta:{reasoning_content:"hidden"}}]},{choices:[{delta:{content:"星"}}]},{choices:[{delta:{content:"河"},finish_reason:"stop"}],usage:{total:7}}].map(x=>'data: '+JSON.stringify(x)+'\n\n').join('')+'data: [DONE]\n\n';
 const visible=[];const result=await parse(new Response(data,{headers:{"content-type":"text/event-stream"}}),"glm-5.3-flash",p=>visible.push(p),"site-aether");
 assert.deepEqual(visible,["星","河"]);assert.equal(result.content,"星河");assert.equal(result.incomplete,false);assert.equal(result.usage.total,7);
});
test('Aether error details visible, unknown network only queries prior receipt',()=>{
 assert.ok(client.includes('exhausted&&requestProvider!=="site-aether"'));
 assert.ok(client.includes('payload.provider==="site-aether"&&error?.code==="UPSTREAM_NETWORK"&&!chatRetryState(error)'));
});
