const assert=require('node:assert/strict'),fs=require('node:fs'),{test}=require('node:test');
const w=fs.readFileSync(require.resolve('../worker.js'),'utf8'), c=fs.readFileSync(require.resolve('../client.js'),'utf8');
const chunk=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+a.length));
test('official xKiro catalog admits all free chat IDs with zero prices, not merely suffixes or one selected model',()=>{
 assert.match(w,/function xkiroPublicChatRows\(/);
 const pick=new Function('validModelIdentifier',chunk(w,'function xkiroPublicChatRows','let xkiroCatalogSnapshot')+';return xkiroPublicChatRows')(x=>typeof x==='string');
 const free={id:'a/plain',modality:'chat',access_tier:'free',pricing:{currency:'USD',unit:'per_1m_tokens',input:0,output:'0'},capabilities:{vision:true}};
 assert.deepEqual(pick({data:[free,{...free,id:'b/second',capabilities:{}},{...free,id:'c/fee',pricing:{input:0,output:0,image:0.01}},{...free,id:'c/paid:free',access_tier:'paid'},{...free,id:'c/emb',modality:'embedding'},{...free,id:'c/no-proof',pricing:{input:0}},{...free,id:'c/retired',active:false}]}).map(x=>[x.id,x.inputImages]),[['a/plain',true],['b/second',false]]);
});
test('connected xKiro shows secondary catalog models using the exact same personal binding',()=>{
 const id='custom-'+'1'.repeat(28), entry={provider:id,model:'x/known',baseUrl:'https://api.xkiro.com/v1',catalog:[{id:'x/known',name:'One',free:true},{id:'x/second',name:'Two',free:true,inputImages:true}]};
 const S={savedProviders:{},connected:{}};
 const fn=new Function('S',chunk(c,'function rememberCustomConnection','function closeCustomModelEditor')+';return rememberCustomConnection')(S);
 fn(S.savedProviders,entry);
 assert.deepEqual(S.connected[id].map(m=>[m.id,m.inputImages,m.catalogOnly]),[['x/known',false,false],['x/second',true,true]]);
 assert.equal(Object.keys(S.savedProviders).length,1);
});
test('SEA-LION sends the official minimal wire and preserves every message',async()=>{
 const sent=[];
 const source=chunk(w,'function cloudflareTextHistory','function fixedProviderDraftId');
 const deps={chatProviderHistory:x=>x,customUpstream:async(_row,_key,body)=>{sent.push(body);return {choices:[{message:{content:'ok'}}]}},truncate:x=>x,CHAT_REPLY_CHARS:20000,verifiedTokenUsage:()=>null,validModelIdentifier:()=>true,measuredUsageBilling:()=>null};
 const invoke=new Function(...Object.keys(deps),source+';return callCustomModel')(...Object.values(deps));
 const row={base_url:'https://api.sea-lion.ai/v1',model_id:'aisingapore/Qwen-SEA-LION-v4.5-27B-IT',protocol:'openai'};
 const h=[{role:'system',content:'指令'},{role:'user',content:'原问题'},{role:'assistant',content:'历史回复'},{role:'user',content:'新问题'}];
 await invoke(row,'private-key',h,750,2000,true);
 assert.deepEqual(sent[0],{model:row.model_id,messages:h});
});
test('paid xKiro IDs and SEA-LION models not in the current account directory never hit inference',async()=>{
 const sent=[], deps={customModelEndpoint:s=>s,xkiroPublicChatCatalog:async()=>[{id:'x/free'}],seaLionChatId:id=>id==='aisingapore/Llama-SEA-LION-v3.5-70B-R',seaLionPersonalCatalog:async()=>[],personalModelFetch:async(url,init)=>{sent.push([url,init.headers.authorization,JSON.parse(init.body)]);return Response.json({choices:[]})},customModelError:(msg,status,code)=>Object.assign(Error(msg),{status,code})};
 const source=chunk(w,'async function customUpstream(','// Workers AI chat templates');
 const call=new Function(...Object.keys(deps),source+';return customUpstream')(...Object.values(deps));
 const x={base_url:'https://api.xkiro.com/v1',protocol:'openai'};
 await assert.rejects(call({...x,model_id:'x/paid'},'owner-key',{model:'x/paid'}),{code:'MODEL_PAID_PLAN'});
 await assert.rejects(call({...x,model_id:'x/free'},'owner-key',{model:'x/paid'}),{code:'MODEL_PAID_PLAN'});
 const sea={base_url:'https://api.sea-lion.ai/v1',protocol:'openai',model_id:'aisingapore/Llama-SEA-LION-v3.5-70B-R'};
 await assert.rejects(call(sea,'owner-key',{model:sea.model_id}),{code:'MODEL_UNAVAILABLE'});
 await call({...x,model_id:'x/free'},'owner-key',{model:'x/free'});
 assert.deepEqual(sent,[['https://api.xkiro.com/v1/chat/completions','Bearer owner-key',{model:'x/free'}]]);
});
