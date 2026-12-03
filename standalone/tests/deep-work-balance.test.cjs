const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const src=fs.readFileSync(require.resolve('../worker.js'),'utf8');
const first=src.indexOf('function deepSeekBalanceSnapshot(');
const last=src.indexOf('async function openRouterQuota(',first);
const code=first<0?'':src.slice(first,last);
const fixture={is_available:true,balance_infos:[{currency:'CNY',granted_balance:'1.01',topped_up_balance:'2.00',total_balance:'3.01'}]};
function harness(overrides={}) {
 const c={AbortSignal, Date,TextDecoder,fetch:async()=>new Response(JSON.stringify(fixture),{headers:{'content-type':'application/json'}}),sha:async key=>'hash:'+key,quotaKeyScope:(owner,key)=>owner+':'+key,claimUsageMaintenance:async()=>true,saveQuotaSnapshot:async()=>{},...overrides};
 return vm.runInNewContext(code+';({deepSeekBalanceSnapshot,refreshDeepSeekWorkBalance})',c);
}
test('official grant, top-up, and total stay separate; no invented daily quota or recovery time',()=>{
 const snap=harness().deepSeekBalanceSnapshot(fixture,123);
 assert.deepEqual(JSON.parse(JSON.stringify(snap)),{at:123,source:'deepseek-balance',fields:[],available:true,balances:[{currency:'CNY',granted:'1.01',toppedUp:'2.00',total:'3.01'}]});
});
test('does not turn missing, malformed, duplicate or unknown currency values into a known balance',()=>{
 const parse=harness().deepSeekBalanceSnapshot;
 for(const rows of [[{...fixture.balance_infos[0],granted_balance:null}],[{...fixture.balance_infos[0],currency:'XXX'}],[fixture.balance_infos[0],fixture.balance_infos[0]], [{...fixture.balance_infos[0],total_balance:'-1'}]])assert.equal(parse({is_available:true,balance_infos:rows},123),null);
 assert.equal(parse({is_available:false,balance_infos:[]},123).available,false);
});
test('only reads official balance with the current account key, then stores in that account scope',async()=>{
 let calls=0,writes=0;
 const {refreshDeepSeekWorkBalance}=harness({fetch:async(url,o)=>{
  assert.equal(url,'https://api.deepseek.com/user/balance');assert.equal(o.method,'GET');assert.equal(o.redirect,'manual');assert.equal(o.headers.authorization,'Bearer private-test-placeholder');assert.equal(o.body,undefined);calls++;
  return new Response(JSON.stringify(fixture),{headers:{'content-type':'application/json'}});
 },saveQuotaSnapshot:async(_,scope,p,m,s)=>{
  writes++;assert.equal(scope,'owner:hash:private-test-placeholder');assert.equal(p,'deepseek');assert.equal(m,'account');assert.equal(s.balances[0].granted,'1.01');
 }});
 await refreshDeepSeekWorkBalance({},'owner','private-test-placeholder');assert.equal(calls,1);assert.equal(writes,1);
});
test('lease refusal or invalid/oversized responses leave prior evidence untouched',async()=>{
 let calls=0,writes=0;
 await harness({claimUsageMaintenance:async()=>false,fetch:async()=>{calls++}}).refreshDeepSeekWorkBalance({},'owner','placeholder');
 for(const response of [
  new Response('insufficient scope',{status:403}),
  new Response('x'.repeat(18000),{headers:{'content-type':'application/json'}}),
  new Response('{}',{headers:{'content-type':'application/json'}})
 ])await harness({fetch:async()=>response,saveQuotaSnapshot:async()=>{writes++}}).refreshDeepSeekWorkBalance({},'owner','placeholder');
 assert.equal(calls,0);assert.equal(writes,0);
});
