const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../worker.js'),'utf8'),client=fs.readFileSync(require.resolve('../client.js'),'utf8');
const segment=source.slice(source.indexOf('const AETHER_PROBE_UNTIL'),source.indexOf('async function ownerEvaluationStatus'));
function setup({statuses=[200,200],tier='Free / Unmetered Allowance',answers=['星河','星河']}={}){
 const posts=[],records=[],config={id:'aether',preferred:'deepseek-v4.1-flash',base:'https://api.aethercomputee.com/v1',revision:1};
 class FixedDate extends Date {static now(){return Date.parse('2026-12-22T15:45:00Z')}}
 const names={Date:FixedDate,aetherRawKey:()=> 'test-key',AETHER_EVALUATION:config,evaluationScope:async()=> 'owner-test',evaluationRecord:async()=>null,claimUsageMaintenance:async()=>true,evaluationGet:async()=>({status:200,data:{data:[{id:config.preferred,tier}]}}),fetch:async(_url,opt)=>{posts.push(JSON.parse(opt.body));let i=posts.length-1;return {status:statuses[i],ok:statuses[i]===200,json:async()=>({choices:[{message:{content:answers[i]},finish_reason:'stop'}]})}},verifiedTokenUsage:()=>null,saveQuotaSnapshot:async(_env,_s,_p,_m,r)=>records.push(r),aetherProof:new Map()};
 const run=new Function(...Object.keys(names),segment+';return verifyAetherOnce')(...Object.values(names));
 return{run,posts,records};
}
test('only documented free model; successful two turn verification, no repeat',async()=>{
 const x=setup();await x.run({});await x.run({});
 assert.equal(x.posts.length,2);assert.equal(x.posts[0].model,'deepseek-v4.1-flash');assert.equal(x.posts[1].messages.length,3);
 assert.equal(x.records[0].verified,true);assert.equal(x.records[0].secondStatus,200);
});
test('missing free tier, 429, or incorrect first/second answer never verifies',async()=>{
 for(const cfg of [{tier:'Paid'},{statuses:[429,200]},{answers:['错误','星河']},{answers:['星河','错误']}]){const x=setup(cfg);await x.run({});assert.equal(x.records[0].verified,false);assert.ok(x.posts.length<=2);}
});
test('server denies Aether crossing modes or lacking explicit consent',()=>{
 const f=new Function('SITE_AETHER','workError',source.slice(source.indexOf('function checkChatResourceMode'),source.indexOf('function validDirectiveMode'))+';return checkChatResourceMode')({id:'deepseek-v4.1-flash'},(m)=>Error(m));
 const base={chatMode:'free',model:'deepseek-v4.1-flash',aetherFreeConsent:'aether-free-text-v1'};
 assert.equal(f(base,'site-aether'),'free');
 for(const change of [{chatMode:'auto'},{chatMode:'personal'},{apiKey:'x'},{allowPaid:true},{aetherFreeConsent:undefined},{attachments:['x']},{projectId:'x'}])assert.throws(()=>f({...base,...change},'site-aether'));
 assert.match(source,/siteAetherModels:await siteAetherKey\(env\)/);assert.match(client,/aetherFreeConsent\?\{aetherFreeConsent\}/);
});
