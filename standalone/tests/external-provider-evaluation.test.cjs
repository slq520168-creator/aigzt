const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const src=fs.readFileSync(path.join(__dirname,'../worker.js'),'utf8');
const block=src.slice(src.indexOf('const EXTERNAL_EVALUATION='),src.indexOf('const SITE_AUTO_TEXT='));
const stub=async()=>{};
function setup() {
  const marks=new Set(),records=new Map(),calls=[];
  const db=async(_,__,scope)=>records.has(scope)?{snapshot_json:JSON.stringify(records.get(scope))}:null;
  const cfg=new Function('dbGet','sha','claimUsageMaintenance','saveQuotaSnapshot','fetch','validModelIdentifier','verifiedTokenUsage','quotaNumber','utcUsageDay','Date',
    block+';return {verifyExternalProvidersOnce,evaluationModels,evaluationChatBody,EXTERNAL_EVALUATION};')(
    db,async s=>s,async(_,k)=>{if(marks.has(k))return false;marks.add(k);return true;},
    async(_,k,__,___,obj)=>records.set(k,obj),async (url,options={})=>{
      calls.push({url,body:options.body&&JSON.parse(options.body)});
      if(url.endsWith('/models'))return new Response(JSON.stringify({data:[
        {id:'aisingapore/Qwen-SEA-LION-v4.5-27B-IT'},{id:'aion-labs/aion-2.0'},
        {id:'google/gemma-4-26b-a4b-it:free',pricing:{input:0,output:1}}]}));
      return new Response(JSON.stringify({choices:[{finish_reason:'stop',message:{content:'OK'}}]}));
    },()=>true,stub,()=>null,()=>'2026-12-12',{now:()=>1797088500000,parse:Date.parse});
  return {...cfg,calls,records};
}
test('catalog cannot admit a paid AnyAPI model even when ID says free',()=>{
  const {evaluationModels,EXTERNAL_EVALUATION}=setup();
  const config=EXTERNAL_EVALUATION.find(x=>x.id==='anyapi');
  assert.deepEqual(evaluationModels(config,{data:[{id:config.preferred,pricing:{input:0,output:1}}]}),[]);
});
test('evaluation uses existing successful xKiro record, runs each remaining check once and keeps all results private',async()=>{
  const {verifyExternalProvidersOnce,calls,records}=setup();
  records.set('owner-evaluation:xkiro:x',{verified:true});
  const env={DB:{},XKIRO_API_KEY:'x',AION_API_KEY:'a',SEALION_API_KEY:'s',ANYAPI_API_KEY:'b'};
  await verifyExternalProvidersOnce(env);
  await verifyExternalProvidersOnce(env);
  assert.equal(calls.length,5);
  assert.equal(calls.find(x=>x.body?.model.startsWith('aisingapore/')).body.max_tokens,undefined);
  assert.equal(calls.find(x=>x.body?.model.startsWith('aion-labs/')).body.reasoning_effort,'none');
  assert.equal(records.get('owner-evaluation:aion:a').production,false);
  assert.equal(records.get('owner-evaluation:anyapi:b').chatStatus,null);
});
