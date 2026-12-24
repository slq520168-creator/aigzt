const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const w=fs.readFileSync('standalone/worker.js','utf8'),c=fs.readFileSync('standalone/client.js','utf8');
const cut=(a,b)=>w.slice(w.indexOf(a),w.indexOf(b,w.indexOf(a)));
const route=new Function('freeSources','listModels','catalogOutputCapacity',cut('async function automaticFreeSources(','async function freeRouteStates(')+';return automaticFreeSources')(()=>[],async()=>({}),()=>null);
const key='ork_'+'x'.repeat(32);
test('new routes only appear when configured; Sleepy model IDs are zero-price verified',async()=>{
 assert.deepEqual(await route({},'general','standard'),[]);
 const rows=await route({AIGZT_SLEEPY_FREE_KEY:key,AIGZT_APISFREELLM_PUBLIC:'1'},'general','standard');
 assert.deepEqual(rows.map(r=>r.model),['auto:free','deepseek-v4.1-flash:free','free-ai']);
 assert.ok(rows.every(r=>r.chatOnly));
 assert.equal(rows[0].endpoint,'https://www.sleepyai.org/api/v1/chat/completions');
 assert.equal(rows[0].key,key);assert.equal(rows[2].key,undefined);assert.equal(rows[2].publicText,true);
 assert.doesNotMatch(cut('function freeSources(','// Automatic chat retains'),/sleepyai|apisfreellm/);
});
test('anonymous public relay requires explicit consent and excludes sensitive text and attachments',()=>{
 assert.match(w,/publicTextAllowed=autoTextOptions\?\.publicRelay===true&&history\.every/);
 assert.match(w,/!s\.chatOnly\|\|isAuto&&!taskPolicy/);
 assert.match(w,/!s\.publicText\|\|publicTextAllowed/);
 assert.match(w,/body\.publicTextConsent==="public-text-v1"&&!body\.attachments\?\.length&&!body\.projectId&&!body\.repositoryId/);
 assert.match(c,/item\.autoService==="apisfreellm"/);assert.match(c,/sessionStorage\.getItem\("aigzt:public-text-consent:/);
});
test('new routes use normal streaming and account-aware relay',()=>{
 assert.match(w,/\["groq","openrouter","site-zai","sleepyai","apisfreellm"\]\.includes\(source\.id\)/);
 assert.match(w,/source\.id==="sleepyai"&&status===429\)blockedProviders\.add\(source\.id\)/);
 assert.match(w,/\["groq","sleepyai"\]\.includes\(source\.id\)\)payload\.stream_options/);
});
function dispatchFixture(){
 const calls=[];
 const deps={chatProviderHistory:items=>items.map(x=>({role:x.role,content:x.body})),freeRouteStates:async()=>new Map(),freeSources:()=>[],automaticFreeSources:()=>[{id:'sleepyai',routeKey:'sleepyai:auto:free',model:'auto:free',key,ms:10000,chatOnly:true,endpoint:'https://sleepy'},{id:'apisfreellm',model:'free-ai',ms:10000,publicText:true,chatOnly:true,endpoint:'https://public'}],workSensitive:s=>/password/i.test(s),chatOutputBudget:()=>500,freeRouteFailure:async()=>{},freeRouteRecover:async()=>{},async fetch(url,opts){calls.push({url,body:JSON.parse(opts.body),auth:opts.headers.authorization});return new Response('',{status:url.includes('sleepy')?503:200});},readChatCompletionStream:async(_r,model,emit)=>{emit('接力成功');return {content:'接力成功',actualModel:model}},providerPoolRejected:()=>false};
 const {freeText,SITE_AUTO_TEXT}=new Function(...Object.keys(deps),cut('const SITE_AUTO_TEXT=','/* Reuse the site')+';return {freeText,SITE_AUTO_TEXT}')(...Object.values(deps));
 return {calls,run:(body,publicRelay,taskPolicy=null)=>freeText({},[{role:'user',body}], 'general','free:auto',40000,false,'standard',false,true,true,undefined,null,null,taskPolicy,null,SITE_AUTO_TEXT,{publicRelay})};
}
test('real automatic dispatch relays only consented ordinary text and never passes a key to the public host',async()=>{
 const ok=dispatchFixture();assert.equal((await ok.run('请介绍春天',true)).content,'接力成功');assert.equal(ok.calls.length,2);assert.equal(ok.calls[0].auth,'Bearer '+key);assert.equal(ok.calls[1].auth,undefined);
 for(const [input,consent,task] of [['请介绍春天',false,null],['我的邮箱 test@example.com',true,null],['介绍春天',true,{routeMs:1000}]]){
  const f=dispatchFixture();await assert.rejects(f.run(input,consent,task));assert.equal(f.calls.some(x=>x.url==='https://public'),false);if(task)assert.equal(f.calls.length,0);
 }
});
