const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const src=fs.readFileSync('standalone/worker.js','utf8');
const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b));
const load=fetch=>new Function('personalModelFetch',cut('const CUSTOM_MODEL_ORIGINS=','const CUSTOM_MODELS_SCHEMA=')+cut('async function customUpstream(','// Workers AI chat templates')+';return {customModelEndpoint,customUpstream}')(fetch);
const configs=[['api.xkiro.com','qwen/qwen3.5-flash:free'],['api.sea-lion.ai','aisingapore/Qwen-SEA-LION-v4.5-27B-IT']];
test('only the exact official endpoints accept the verified personal free model',async()=>{
 const calls=[];
 const h=load(async (url,init)=>{calls.push([url,JSON.parse(init.body).model]);return Response.json({choices:[{message:{content:'OK'}}]})});
 for(const [host,model] of configs){
  const base_url=h.customModelEndpoint('https://'+host+'/v1/chat/completions','openai');
  assert.throws(()=>h.customModelEndpoint('https://'+host+'.invalid/v1','openai'));
  await assert.rejects(h.customUpstream({base_url,protocol:'openai',model_id:'other'},'fake',{model:'other'}),{code:'MODEL_PAID_PLAN'});
  await assert.rejects(h.customUpstream({base_url,protocol:'openai',model_id:model},'fake',{model:'other'}),{code:'MODEL_PAID_PLAN'});
  await h.customUpstream({base_url,protocol:'openai',model_id:model},'fake',{model});
 }
 assert.deepEqual(calls,configs.map(([host,model])=>['https://'+host+'/v1/chat/completions',model]));
});
